// src/store/karsaActionsHelper.ts - Store Orchestration Helpers for CHR-15 Karsa (Seven Deadly Sins)
import {
  KARSA_FINALE_EGO_INITIAL_VITALITY,
  KARSA_FINALE_ID_DOM_MULT,
  KARSA_FINALE_SUPEREGO_BONUS_PER_TURN,
  KARSA_FINALE_TURNS,
  KARSA_FP_THRESHOLD,
  KARSA_GREED_ENERGY_LOCK,
  KARSA_PRIDE_SOLO_SPLASH_RATE,
} from '../data/constants'
import { getClosingPhaseCard } from '../data/closingPhaseCards'
import { getFallacyCard, isFallacyCard } from '../data/fallacyCards'
import { KARSA_SINS_META, isKarsaSinCard } from '../data/karsaCards'
import { isSenjaNegativeThoughtCard } from '../data/senjaCards'
import teknikJson from '../data/teknik.json'
import type {
  ActionLogEntry,
  ActiveRunState,
  KarsaSinId,
  Phase,
  TaskId,
  TechniqueData,
  TechniqueId,
} from '../data/types'
import { clampStat, getChapter } from '../engine/formula'
import { isTechniquePlayable } from '../engine/deck'
import { checkIsPreviousActionStudy } from '../engine/technique'
import { calcEffectiveCardEnergy } from '../engine/techniqueStats'
import {
  calcKarsaFpCounter,
  distributeKarsaFinaleBurst,
  distributeKarsaVitalityBurst,
  evaluateKarsaCycleFinaleTrigger,
  getKarsaFreudDominance,
  getKarsaPinnedActiveTasks,
  resolveKarsaGluttonyAggregate,
} from '../engine/karsaMechanics'
import { createRng } from '../engine/rng'
import { getTechniqueData } from '../engine/technique'
import { calcEffectiveCardStats } from '../engine/techniqueStats'

type FloatingAlert = { text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info'; staggerMs?: number }

/**
 * Resolves Karsa's effective mask for a card play & optional Gluttony 3-card combo before committing deltas.
 */
export function prepareKarsaCardPlayContext(
  run: ActiveRunState,
  techniqueId: TechniqueId,
  targetTaskId: TaskId | null,
  handIndex?: number,
  isFreeEnergy?: boolean
): {
  effectiveRun: ActiveRunState
  handMask: KarsaSinId | null
  effectiveMask: KarsaSinId | null
  gluttonyAggregate: {
    companionIndices: number[]
    companionCards: TechniqueId[]
    energyCost: number
    nextJoy: number
    nextStress: number
    progressGain: number
    extraUnderstanding: number
  } | null
} {
  if (run.characterId !== 'CHR-15') {
    return {
      effectiveRun: run,
      handMask: null,
      effectiveMask: null,
      gluttonyAggregate: null,
    }
  }

  const isFinale = Boolean(run.karsaIsInFinale)
  const rawHandMask =
    !isFinale &&
    handIndex !== undefined &&
    handIndex !== null &&
    run.karsaHandMasks &&
    handIndex >= 0 &&
    handIndex < run.karsaHandMasks.length
      ? (run.karsaHandMasks[handIndex] ?? null)
      : null

  // Active mask effects ONLY depend on the mask Karsa is currently wearing (not unequipped hand masks).
  // The incoming handMask will be equipped AFTER this card finishes executing in applyKarsaPostCardPlay.
  const effectiveMask = run.karsaActiveMask ?? null
  const effectiveRun: ActiveRunState = run

  if (effectiveMask !== 'gluttony') {
    return {
      effectiveRun,
      handMask: rawHandMask,
      effectiveMask,
      gluttonyAggregate: null,
    }
  }

  // Gluttony: collect clicked card + up to 2 other playable non-Fallacy cards in hand
  const clickedIdx =
    handIndex !== undefined && handIndex !== null && handIndex >= 0 && handIndex < run.hand.length
      ? handIndex
      : Math.max(0, run.hand.indexOf(techniqueId))

  const selectedIndices: number[] = [clickedIdx]
  for (let i = 0; i < run.hand.length && selectedIndices.length < 3; i++) {
    if (i === clickedIdx) continue
    const cid = run.hand[i]
    if (!cid || isFallacyCard(cid) || isSenjaNegativeThoughtCard(cid) || isKarsaSinCard(cid)) continue
    const cData = getTechniqueData(cid)
    if (!cData || cData.isPlayable === false) continue
    selectedIndices.push(i)
  }

  if (selectedIndices.length <= 1) {
    return {
      effectiveRun,
      handMask: rawHandMask,
      effectiveMask,
      gluttonyAggregate: null,
    }
  }

  const snapshots = selectedIndices.map((idx) => {
    const cid = run.hand[idx]
    const cData = getTechniqueData(cid)!
    const eff = calcEffectiveCardStats(
      cData,
      effectiveRun,
      targetTaskId,
      isFreeEnergy,
      !isFinale ? (run.karsaHandMasks?.[idx] ?? null) : null
    )
    return {
      energy: eff.energy,
      joy: eff.joy,
      stress: eff.stress,
      understanding: eff.understanding,
      progress: eff.progress,
    }
  })

  const agg = resolveKarsaGluttonyAggregate(snapshots, isFinale)
  const companionIndices = selectedIndices.slice(1)
  const companionCards = companionIndices.map((idx) => run.hand[idx])

  return {
    effectiveRun,
    handMask: rawHandMask,
    effectiveMask,
    gluttonyAggregate: {
      companionIndices,
      companionCards,
      energyCost: agg.energy,
      nextJoy: clampStat(run.stats.joy + agg.joy),
      nextStress: clampStat(run.stats.stress + agg.stress),
      progressGain: agg.progress,
      extraUnderstanding: agg.understanding,
    },
  }
}

/**
 * Applies Karsa (CHR-15) post-card-play state updates:
 * - Mask switching & Id / Superego counters
 * - Gluttony companion cards returned safely to drawPile (never discardPile)
 * - Pride 15% drawer splash when solo desk task
 * - Lust Energy drain -> 0 (outside Finale)
 * - Greed Energy lock = 4 (outside Finale)
 * - Finale Bar Performa open-cap progress & understanding harvesting
 */
export function applyKarsaPostCardPlay(
  prevRun: ActiveRunState,
  nextRun: ActiveRunState,
  context: {
    handMask: KarsaSinId | null
    effectiveMask: KarsaSinId | null
    playedHandIndex?: number
    companionIndices: number[]
    companionCards: TechniqueId[]
    progressDelta: number
    understandingDelta: number
    studiedCourse: string
  }
): ActiveRunState {
  if (prevRun.characterId !== 'CHR-15') {
    return nextRun
  }

  const isFinale = Boolean(prevRun.karsaIsInFinale)
  const alerts: FloatingAlert[] = [...(nextRun.pendingFloatingAlerts ?? [])]
  const extraSpecialEffects: string[] = []
  let nextStats = { ...nextRun.stats }
  let updatedTasks = [...nextRun.activeTasks]
  const nextUnderstanding = { ...nextRun.courseUnderstanding }

  let nextId = prevRun.karsaIdStacks ?? 0
  let nextSuperego = prevRun.karsaSuperegoStacks ?? 0
  const nextEgo = prevRun.karsaEgoStacks ?? 0
  let nextActiveMask = prevRun.karsaActiveMask ?? null
  let nextPrevMask = prevRun.karsaPreviousMask ?? null

  if (!isFinale && context.handMask) {
    nextId += 2
    nextPrevMask = nextActiveMask
    nextActiveMask = context.handMask
    const meta = KARSA_SINS_META[context.handMask]
    alerts.push({ text: `🎭 Topeng ${meta.label} Aktif (+2 Id · ${nextId})`, type: 'info' })
    extraSpecialEffects.push(`Topeng ${meta.label}: Mengenakan topeng dosa (+2 Id)`)
  } else {
    nextSuperego += 1
    alerts.push({ text: `⚖️ Kartu Polos (+1 Superego · ${nextSuperego})`, type: 'info' })
  }

  // Strip played card mask entry and any companion cards
  let nextHand = [...nextRun.hand]
  let nextDrawPile = [...nextRun.drawPile]
  let nextHandMasks = [...(prevRun.karsaHandMasks ?? [])]
  if (
    context.playedHandIndex !== undefined &&
    context.playedHandIndex >= 0 &&
    context.playedHandIndex < nextHandMasks.length
  ) {
    nextHandMasks.splice(context.playedHandIndex, 1)
  }

  if (context.companionCards.length > 0) {
    for (const cId of context.companionCards) {
      const hIdx = nextHand.indexOf(cId)
      if (hIdx >= 0) {
        nextHand.splice(hIdx, 1)
        if (hIdx < nextHandMasks.length) nextHandMasks.splice(hIdx, 1)
        nextDrawPile.push(cId)
      }
    }
    extraSpecialEffects.push(
      `Gluttony: ${context.companionCards.length + 1} kartu dieksekusi serentak; 2 kartu pendamping aman ke dek`
    )
    alerts.push({
      text: `🐺 Gluttony: ${context.companionCards.length + 1} Kartu Aktif (2 Lain Aman ke Dek)`,
      type: 'gain',
    })
  }
  if (nextHandMasks.length > nextHand.length) {
    nextHandMasks = nextHandMasks.slice(0, nextHand.length)
  }

  // Pride: 15% progress splash to active drawer tasks when strictly 1 task pinned on desk
  if (!isFinale && nextActiveMask === 'pride' && context.progressDelta > 0) {
    const pinnedActive = getKarsaPinnedActiveTasks(prevRun.activeTasks, prevRun.pinnedTaskIds)
    if (pinnedActive.length === 1) {
      const pinSet = new Set(prevRun.pinnedTaskIds ?? [])
      const splashAmount = Math.max(1, Math.round(context.progressDelta * KARSA_PRIDE_SOLO_SPLASH_RATE))
      let drawerCount = 0
      updatedTasks = updatedTasks.map((t) => {
        if (t.status === 'ACTIVE' && !t.isCourseStudyTask && !pinSet.has(t.id)) {
          drawerCount += 1
          return { ...t, progress: Math.min(t.targetProgress, t.progress + splashAmount) }
        }
        return t
      })
      if (drawerCount > 0) {
        alerts.push({
          text: `🦁 Pride Solo: +${splashAmount} Progres ke ${drawerCount} Tugas Laci`,
          type: 'progress',
        })
        extraSpecialEffects.push(`Topeng Pride: +${splashAmount} Progres memercik ke ${drawerCount} tugas di laci`)
      }
    }
  }

  // Lust (outside Finale): drain remaining Energy to 0 after card execution
  if (!isFinale && nextActiveMask === 'lust') {
    if (nextStats.energy > 0) {
      alerts.push({ text: `🕊️ Lust: Energi Terkuras (${nextStats.energy}→0⚡)`, type: 'loss' })
    }
    nextStats = { ...nextStats, energy: 0 }
    extraSpecialEffects.push('Topeng Lust: Seluruh sisa Energi langsung terkuras ke 0')
  }

  // Greed (outside Finale): Energy locked at 4
  if (!isFinale && nextActiveMask === 'greed') {
    nextStats = { ...nextStats, energy: KARSA_GREED_ENERGY_LOCK }
    extraSpecialEffects.push(`Topeng Greed: Energi terkunci tetap di ${KARSA_GREED_ENERGY_LOCK}`)
  }

  // Finale Performance: lock tasks from direct work & route Academic + Vitality gains ex-situ into Stage Bars
  let nextPoolProg = prevRun.karsaFinalePoolProgress ?? 0
  let nextPoolUnd = prevRun.karsaFinalePoolUnderstanding ?? 0
  let nextPoolVitality = prevRun.karsaFinalePoolVitality ?? 0
  if (isFinale) {
    const dominance = prevRun.karsaFinaleDominance ?? getKarsaFreudDominance(nextId, nextSuperego, nextEgo)
    const prevCourseVal = prevRun.courseUnderstanding[context.studiedCourse] ?? 0
    const nextCourseVal = nextUnderstanding[context.studiedCourse] ?? prevCourseVal
    let gainedUnd = Math.max(context.understandingDelta, nextCourseVal - prevCourseVal)
    let gainedProg = Math.max(0, context.progressDelta)
    if (dominance === 'id') {
      gainedProg = Math.round(gainedProg * KARSA_FINALE_ID_DOM_MULT)
      gainedUnd = Math.round(gainedUnd * KARSA_FINALE_ID_DOM_MULT)
    } else if (dominance === 'superego') {
      gainedUnd += KARSA_FINALE_SUPEREGO_BONUS_PER_TURN
    }
    nextPoolProg += gainedProg
    nextPoolUnd += gainedUnd

    const gainedEnergy = Math.max(0, nextStats.energy - prevRun.stats.energy)
    const gainedJoy = Math.max(0, nextStats.joy - prevRun.stats.joy)
    const gainedVitality = gainedEnergy + gainedJoy
    nextPoolVitality += gainedVitality
    if (gainedVitality > 0) {
      nextStats = {
        ...nextStats,
        energy: Math.min(nextStats.energy, prevRun.stats.energy),
        joy: Math.min(nextStats.joy, prevRun.stats.joy),
      }
    }

    updatedTasks = prevRun.activeTasks.map((orig) => ({ ...orig }))
    Object.assign(nextUnderstanding, prevRun.courseUnderstanding)

    if (gainedProg > 0 || gainedUnd > 0 || gainedVitality > 0) {
      const vitSuffix = gainedVitality > 0 ? `, +${gainedVitality} Vitalitas` : ''
      alerts.push({
        text: `🎭 Bar Performa Finale: +${gainedProg} Progres, +${gainedUnd} Paham${vitSuffix}`,
        type: 'progress',
      })
      extraSpecialEffects.push(
        `Bar Performa Finale: Menampung +${gainedProg} Progres, +${gainedUnd} Pemahaman${vitSuffix}`
      )
    }
  }

  const nextActionHistory = [...(nextRun.actionHistory ?? [])]
  if (nextActionHistory.length > 0 && extraSpecialEffects.length > 0) {
    const head = nextActionHistory[0]
    nextActionHistory[0] = {
      ...head,
      specialEffects: [...(head.specialEffects ?? []), ...extraSpecialEffects],
    }
  }

  const fpNow = calcKarsaFpCounter(nextId, nextSuperego, nextEgo)
  if (!prevRun.karsaFpTriggered && !isFinale && fpNow >= KARSA_FP_THRESHOLD) {
    alerts.push({
      text: `🔥 ${KARSA_FP_THRESHOLD}/${KARSA_FP_THRESHOLD} Stack Final Performance Siap!`,
      type: 'info',
    })
  }

  return {
    ...nextRun,
    stats: nextStats,
    activeTasks: updatedTasks,
    courseUnderstanding: nextUnderstanding,
    hand: nextHand,
    drawPile: nextDrawPile,
    karsaActiveMask: nextActiveMask,
    karsaPreviousMask: nextPrevMask,
    karsaHandMasks: nextHandMasks,
    karsaIdStacks: nextId,
    karsaSuperegoStacks: nextSuperego,
    karsaEgoStacks: nextEgo,
    karsaFinalePoolProgress: nextPoolProg,
    karsaFinalePoolUnderstanding: nextPoolUnd,
    karsaFinalePoolVitality: nextPoolVitality,
    pendingFloatingAlerts: alerts,
    actionHistory: nextActionHistory,
  }
}

/**
 * Applies Karsa (+1 Ego, Greed Energy Lock, Finale Bar Performa capture) on Rest or Lecture.
 */
export function applyKarsaRestOrLecture(
  prevRun: ActiveRunState,
  nextRun: ActiveRunState,
  actionType: 'REST' | 'LECTURE',
  gainedUnderstanding: number = 0
): ActiveRunState {
  if (prevRun.characterId !== 'CHR-15') return nextRun
  const isFinale = Boolean(prevRun.karsaIsInFinale)
  const nextEgo = (prevRun.karsaEgoStacks ?? 0) + 1
  const alerts: FloatingAlert[] = [
    ...(nextRun.pendingFloatingAlerts ?? []),
    {
      text: actionType === 'LECTURE' ? `🛡️ Hadir Kuliah (+1 Ego · ${nextEgo})` : `🛡️ Istirahat (+1 Ego · ${nextEgo})`,
      type: 'info',
    },
  ]

  let nextStats = { ...nextRun.stats }
  if (!isFinale && prevRun.karsaActiveMask === 'greed') {
    nextStats = { ...nextStats, energy: KARSA_GREED_ENERGY_LOCK }
  }

  let nextPoolUnd = prevRun.karsaFinalePoolUnderstanding ?? 0
  let nextPoolVitality = prevRun.karsaFinalePoolVitality ?? 0
  const nextCourseUnd = { ...nextRun.courseUnderstanding }
  if (isFinale) {
    const dominance = prevRun.karsaFinaleDominance ?? getKarsaFreudDominance(prevRun.karsaIdStacks, prevRun.karsaSuperegoStacks, nextEgo)
    let addUnd = gainedUnderstanding
    if (addUnd > 0 && dominance === 'id') {
      addUnd = Math.round(addUnd * KARSA_FINALE_ID_DOM_MULT)
    }
    if (addUnd > 0) {
      nextPoolUnd += addUnd
      Object.assign(nextCourseUnd, prevRun.courseUnderstanding)
      alerts.push({
        text: `🎭 Bar Performa Finale: +${addUnd} Pemahaman`,
        type: 'gain',
      })
    }
    const gainedVitality =
      Math.max(0, nextStats.energy - prevRun.stats.energy) +
      Math.max(0, nextStats.joy - prevRun.stats.joy)
    if (gainedVitality > 0) {
      nextPoolVitality += gainedVitality
      nextStats = {
        ...nextStats,
        energy: Math.min(nextStats.energy, prevRun.stats.energy),
        joy: Math.min(nextStats.joy, prevRun.stats.joy),
      }
      alerts.push({
        text: `🎭 Bar Performa Finale: +${gainedVitality} Vitalitas`,
        type: 'gain',
      })
    }
  }

  return {
    ...nextRun,
    stats: nextStats,
    courseUnderstanding: nextCourseUnd,
    karsaEgoStacks: nextEgo,
    karsaFinalePoolUnderstanding: nextPoolUnd,
    karsaFinalePoolVitality: nextPoolVitality,
    pendingFloatingAlerts: alerts,
  }
}

/**
 * Enters Finale Performance at night transition OR steps through the 4-phase out-of-time Finale cycle.
 * Returns null if normal cycle/phase progression should continue untouched.
 */
export function handleKarsaFinalePhaseAdvance(params: {
  prevRun: ActiveRunState
  baseRunWithStatsAndTasks: ActiveRunState
  targetPhase: Phase
  step: number
  isNightCrossed: boolean
  nextCycle: number
  chapterStoryId: string | null
  rngSeedOffset?: number
}): ActiveRunState | null {
  const {
    prevRun,
    baseRunWithStatsAndTasks,
    targetPhase,
    step,
    isNightCrossed,
    nextCycle,
    chapterStoryId,
  } = params

  if (prevRun.characterId !== 'CHR-15') return null

  // 1. Already inside Finale Performance (di luar waktu)
  if (prevRun.karsaIsInFinale) {
    const remaining = Math.max(0, (prevRun.karsaFinaleTurnsLeft ?? KARSA_FINALE_TURNS) - step)
    if (remaining > 0) {
      // Advance phase visually inside Finale WITHOUT incrementing cycle or decrementing task deadlines
      return {
        ...baseRunWithStatsAndTasks,
        cycle: prevRun.cycle,
        phase: targetPhase,
        activeTasks: prevRun.activeTasks,
        lectureActive: false,
        scheduledLectureCourse: null,
        karsaIsInFinale: true,
        karsaFinaleTurnsLeft: remaining,
        karsaFinalePoolProgress: prevRun.karsaFinalePoolProgress ?? 0,
        karsaFinalePoolUnderstanding: prevRun.karsaFinalePoolUnderstanding ?? 0,
        karsaFinalePoolVitality: prevRun.karsaFinalePoolVitality ?? 0,
        karsaFinaleDominance: prevRun.karsaFinaleDominance ?? null,
        karsaPendingChapterStory: prevRun.karsaPendingChapterStory ?? null,
        gameState: 'STATE_PHASE_DRAW',
      }
    }

    // 4th phase finished -> Explode Academic & Vitality Finale Pools randomly + Overcharge!
    const poolP = prevRun.karsaFinalePoolProgress ?? 0
    const poolU = prevRun.karsaFinalePoolUnderstanding ?? 0
    const poolV = prevRun.karsaFinalePoolVitality ?? 0
    const burstRng = createRng(prevRun.seed + prevRun.cycle * 97 + poolP + poolU + poolV + 7)
    const dist = distributeKarsaFinaleBurst(
      prevRun.activeTasks,
      baseRunWithStatsAndTasks.courseUnderstanding,
      poolP,
      poolU,
      burstRng
    )
    const vitDist = distributeKarsaVitalityBurst(
      baseRunWithStatsAndTasks.stats.energy,
      baseRunWithStatsAndTasks.stats.joy,
      baseRunWithStatsAndTasks.energyReserve ?? 0,
      baseRunWithStatsAndTasks.joyReserve ?? 0,
      poolV,
      burstRng
    )

    const finaleLog: ActionLogEntry = {
      id: `act-karsa-finale-${Date.now()}`,
      cycle: prevRun.cycle,
      phase: prevRun.phase,
      type: 'TASK',
      title: 'Final Performance: Ledakan Panggung Utama',
      description: `Bar Performa meledakkan ${poolP + poolU} Akademik (acak) & ${poolV} Vitalitas (Energi +${vitDist.energyAdded}, Joy +${vitDist.joyAdded})!`,
      specialEffects: dist.grantedByTask.map(
        (g) => `🎭 ${g.taskName}: +${g.progressDelta} Progres, +${g.understandingDelta} Pemahaman`
      ),
    }

    const alerts: FloatingAlert[] = [
      ...(baseRunWithStatsAndTasks.pendingFloatingAlerts ?? []),
      {
        text: `🎆 LEDAKAN FINALE: +${poolP + poolU} Akademik & +${poolV} Vitalitas!`,
        type: 'gain',
      },
      {
        text: '🎭 Efek Topeng Kembali Normal',
        type: 'info',
      },
    ]

    const resumedCycle = prevRun.cycle + 1
    const deferredStory = prevRun.karsaPendingChapterStory ?? null
    const nextStats = {
      ...baseRunWithStatsAndTasks.stats,
      energy: prevRun.karsaActiveMask === 'greed' ? KARSA_GREED_ENERGY_LOCK : vitDist.nextEnergy,
      joy: vitDist.nextJoy,
    }

    return {
      ...baseRunWithStatsAndTasks,
      cycle: resumedCycle,
      phase: 'Pagi',
      stats: nextStats,
      energyReserve: vitDist.nextEnergyReserve,
      joyReserve: vitDist.nextJoyReserve,
      activeTasks: dist.tasks.map((t) =>
        t.requiresFinalPerformance ? { ...t, isFinalPerformanceMet: true } : t
      ),
      courseUnderstanding: dist.courseUnderstanding,
      karsaIsInFinale: false,
      karsaFinaleTurnsLeft: 0,
      karsaFinalePoolProgress: 0,
      karsaFinalePoolUnderstanding: 0,
      karsaFinalePoolVitality: 0,
      karsaFinaleDominance: null,
      karsaPendingChapterStory: null,
      activeStoryId: deferredStory,
      gameState: deferredStory ? 'STATE_CHAPTER_TRANSITION' : 'STATE_PHASE_DRAW',
      actionHistory: [finaleLog, ...(baseRunWithStatsAndTasks.actionHistory ?? [])],
      pendingFloatingAlerts: alerts,
    }
  }

  // 2. Check entering Final Performance immediately when FP >= 49 (or Day 15 Malam fallback when crossing to Cycle 16)
  if (evaluateKarsaCycleFinaleTrigger(prevRun, isNightCrossed ? nextCycle : prevRun.cycle)) {
    const newChapterDeferred =
      getChapter(nextCycle) !== getChapter(prevRun.cycle) ? chapterStoryId : null
    const dominance = getKarsaFreudDominance(
      prevRun.karsaIdStacks ?? 0,
      prevRun.karsaSuperegoStacks ?? 0,
      prevRun.karsaEgoStacks ?? 0
    )
    const entryStress =
      dominance === 'ego'
        ? clampStat(baseRunWithStatsAndTasks.stats.stress - 3)
        : dominance === 'superego'
        ? clampStat(baseRunWithStatsAndTasks.stats.stress - 2)
        : baseRunWithStatsAndTasks.stats.stress

    const enterAlerts: FloatingAlert[] = [
      ...(baseRunWithStatsAndTasks.pendingFloatingAlerts ?? []),
      {
        text: '🎭 FINALE PERFORMANCE DIMULAI! Pilih 1 Topeng Bebas Penalti',
        type: 'gain',
      },
    ]

    return {
      ...baseRunWithStatsAndTasks,
      cycle: prevRun.cycle,
      phase: 'Pagi',
      stats: { ...baseRunWithStatsAndTasks.stats, stress: entryStress },
      // Do not consume deadline timers during transition into Finale
      activeTasks: prevRun.activeTasks,
      lectureActive: false,
      scheduledLectureCourse: null,
      karsaFpTriggered: true,
      karsaIsInFinale: true,
      karsaFinaleTurnsLeft: KARSA_FINALE_TURNS,
      karsaFinalePoolProgress: 0,
      karsaFinalePoolUnderstanding: 0,
      karsaFinalePoolVitality: dominance === 'ego' ? KARSA_FINALE_EGO_INITIAL_VITALITY : 0,
      karsaFinaleDominance: dominance,
      karsaPendingChapterStory: newChapterDeferred,
      activeStoryId: null,
      gameState: 'STATE_PHASE_DRAW',
      modalQueue: [
        ...((baseRunWithStatsAndTasks.modalQueue ?? []).filter((m) => m !== 'KARSA_FINALE')),
        'KARSA_FINALE',
      ],
      pendingFloatingAlerts: enterAlerts,
    }
  }

  return null
}

/**
 * Picks Karsa's chosen Finale mask (removes KARSA_FINALE modal & applies selected sin buff-only).
 */
export function applySelectKarsaFinaleMask(run: ActiveRunState, sin: KarsaSinId): ActiveRunState {
  if (run.characterId !== 'CHR-15') return run
  const meta = KARSA_SINS_META[sin]
  const nextQueue = (run.modalQueue ?? []).filter((m) => m !== 'KARSA_FINALE')
  return {
    ...run,
    karsaPreviousMask: run.karsaActiveMask ?? null,
    karsaActiveMask: sin,
    karsaIsInFinale: true,
    modalQueue: nextQueue,
    pendingFloatingAlerts: [
      ...(run.pendingFloatingAlerts ?? []),
      { text: `🎭 Topeng Finale: ${meta.label} (Bebas Penalti!)`, type: 'gain' },
    ],
  }
}

/**
 * Checks whether Karsa currently has at least one playable card in hand (accounting for active mask overrides).
 */
export function hasKarsaPlayableCard(run: ActiveRunState): boolean {
  if (!run.hand || run.hand.length === 0) return false
  const allTek = teknikJson as TechniqueData[]
  const hasTa = run.activeTasks.some((t) => t.scale === 'Tugas Akhir' && t.status === 'ACTIVE')
  const activeDeskTasks = (run.pinnedTaskIds ?? [])
    .map((pid) => run.activeTasks.find((t) => t.id === pid && t.status === 'ACTIVE'))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
  const isCourtOrFinale =
    Boolean(run.karsaIsInFinale) ||
    Boolean(run.isTheCourt || (run.courtCards && run.courtCards.length > 0))
  const selectedTask =
    (run.selectedTaskId && (run.pinnedTaskIds ?? []).includes(run.selectedTaskId)
      ? run.activeTasks.find((t) => t.id === run.selectedTaskId && t.status === 'ACTIVE')
      : undefined) ?? activeDeskTasks[0]
  const targetCourseUnderstanding = selectedTask ? (run.courseUnderstanding[selectedTask.course] ?? 0) : undefined
  const hasAnyLowProgress = activeDeskTasks.some((t) => t.targetProgress > 0 && t.progress / t.targetProgress < 0.25)
  const isStudyPrev = checkIsPreviousActionStudy(run)
  return run.hand.some((id, idx) => {
    const c = allTek.find((t) => t.id === id) ?? getFallacyCard(id) ?? getClosingPhaseCard(id)
    if (!c) return false
    const isFree =
      (id === 'TEK_32' && isStudyPrev) ||
      (id === 'TEK_31' && hasAnyLowProgress) ||
      id === 'TEK_36'
    const karsaMaskOverride = run.characterId === 'CHR-15' && !run.karsaIsInFinale ? (run.karsaHandMasks?.[idx] ?? null) : null
    const effE = calcEffectiveCardEnergy(c, run, selectedTask?.id ?? null, isFree, karsaMaskOverride)
    return isTechniquePlayable(c, run.stats.energy, run.phase, hasTa, null, run.characterId, isFree, effE, {
      targetTaskScale: selectedTask?.scale,
      targetCourseUnderstanding,
      targetCourseName: selectedTask?.course,
      hasNoDeskTask: !isCourtOrFinale && activeDeskTasks.length === 0 && id !== 'TEK_38',
    })
  })
}
