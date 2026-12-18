// src/store/seruniActionsHelper.ts - Store orchestration helpers for CHR-13 Seruni (Magical Melody)
import {
  SERUNI_LECTURE_DISPENSATION_UNDERSTANDING,
  SERUNI_NADA_HANGUS_JOY_PENALTY,
  SERUNI_NADA_HANGUS_STRESS_PENALTY,
  SERUNI_OVERCHARGE_JOY_CAP,
  SERUNI_POST_CONCERT_FATIGUE_TURNS,
  SERUNI_SARASVATI_EXPLOSION_STACK,
  SERUNI_SARASVATI_NOTE_STACK,
} from '../data/constants'
import type { ActionLogEntry, ActiveRunState, Phase, SeruniCascadeStep, SeruniScoreSlot, TaskId } from '../data/types'
import { clampStat, getCourseUnderstandingCap } from '../engine/formula'
import { createRng } from '../engine/rng'
import {
  appendNoteToSeruniScore,
  consumeJoyWithOvercharge,
  isSeruniGugupPanggung,
  resolveSeruniBurnedNotes,
  resolveSeruniScoreExplosion,
} from '../engine/seruniMechanics'

type FloatingAlert = { text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info'; staggerMs?: number }

function formatCascadeStepAlert(step: SeruniCascadeStep): { text: string; type: FloatingAlert['type'] } {
  const num = step.slotIndex + 1
  const multTag = step.resonanceMult && step.resonanceMult > 1 ? ` (${step.resonanceMult}x)` : ''
  if (step.siOutcome === 'NADA_FALS') {
    return { text: `💢 #${num} Si: Nada Fals (+3 Stres)`, type: 'stress' }
  }
  const siTag = step.siOutcome && step.siTargetNote ? `→${step.siTargetNote}` : ''
  if (step.deltaUnderstanding && step.deltaUnderstanding > 0) {
    return { text: `🎵 #${num} ${step.note}${siTag}: +${step.deltaUnderstanding} Pemahaman${multTag}`, type: 'gain' }
  }
  if (step.deltaProgress && step.deltaProgress > 0) {
    return { text: `🎵 #${num} ${step.note}${siTag}: +${step.deltaProgress} Progres${multTag}`, type: 'progress' }
  }
  if (step.splashProgress && step.splashProgress > 0) {
    return { text: `🎵 #${num} ${step.note}${siTag}: +${step.splashProgress}% Ciprat Progres${multTag}`, type: 'progress' }
  }
  if (step.deltaEnergy && step.deltaEnergy > 0) {
    return { text: `🎵 #${num} ${step.note}${siTag}: +${step.deltaEnergy} Energi${multTag}`, type: 'gain' }
  }
  if (step.deltaJoy && step.deltaJoy > 0) {
    return { text: `🎵 #${num} ${step.note}${siTag}: +${step.deltaJoy} Joy${multTag}`, type: 'gain' }
  }
  if (step.deltaStress && step.deltaStress < 0) {
    return { text: `🎵 #${num} ${step.note}${siTag}: ${step.deltaStress} Stres${multTag}`, type: 'stress' }
  }
  return { text: `🎵 #${num} ${step.note}${siTag} beresonansi`, type: 'info' }
}

function applyExplosionOutcome(params: {
  prevRun: ActiveRunState
  nextRun: ActiveRunState
  slots: readonly SeruniScoreSlot[]
  targetTaskId: TaskId | null
  studiedCourse: string
  isSkipNextPhase: boolean
  nextStats: ActiveRunState['stats']
  nextOverchargeJoy: number
  nextHandNotes: Array<NonNullable<ActiveRunState['seruniHandNotes']>[number]>
  floatingAlerts: FloatingAlert[]
  extraEffects: string[]
  bonusDeltaEnergy?: number
  bonusDeltaJoy?: number
  nextSarasvatiStacks?: number
  rng: () => number
}): ActiveRunState {
  const {
    prevRun,
    nextRun,
    slots,
    targetTaskId,
    studiedCourse,
    isSkipNextPhase,
    nextHandNotes,
    floatingAlerts,
    extraEffects,
    bonusDeltaEnergy = 0,
    bonusDeltaJoy = 0,
    rng,
  } = params

  const nextSarasvatiStacks =
    (params.nextSarasvatiStacks ?? prevRun.seruniSarasvatiStacks ?? 0) +
    SERUNI_SARASVATI_EXPLOSION_STACK

  let nextStats = { ...params.nextStats }
  let nextOverchargeJoy = params.nextOverchargeJoy
  let nextTasks = [...nextRun.activeTasks]
  const nextCourseUnderstanding = { ...nextRun.courseUnderstanding }

  const activeTarget =
    (targetTaskId
      ? nextTasks.find((t) => t.id === targetTaskId && t.status === 'ACTIVE')
      : undefined) ?? nextTasks.find((t) => t.status === 'ACTIVE' && !t.isCourseStudyTask)
  const otherActiveTasks = nextTasks.filter(
    (t) => t.status === 'ACTIVE' && !t.isCourseStudyTask && t.id !== activeTarget?.id
  )

  const { summary, allCoursesUnderstandingBonus, cascadeSteps } = resolveSeruniScoreExplosion(
    slots,
    Boolean(activeTarget),
    otherActiveTasks.length,
    rng
  )

  if (summary.deltaUnderstanding !== 0 && studiedCourse) {
    const cap = getCourseUnderstandingCap('CHR-13', studiedCourse)
    nextCourseUnderstanding[studiedCourse] = Math.min(
      cap,
      (nextCourseUnderstanding[studiedCourse] ?? 0) + summary.deltaUnderstanding
    )
  }

  if (allCoursesUnderstandingBonus > 0) {
    for (const c of Object.keys(nextCourseUnderstanding)) {
      const cap = getCourseUnderstandingCap('CHR-13', c)
      nextCourseUnderstanding[c] = Math.min(cap, (nextCourseUnderstanding[c] ?? 0) + allCoursesUnderstandingBonus)
    }
  }

  if (summary.deltaProgress > 0 && activeTarget) {
    nextTasks = nextTasks.map((t) =>
      t.id === activeTarget.id
        ? { ...t, progress: Math.min(t.targetProgress, t.progress + summary.deltaProgress) }
        : t
    )
  }

  if (summary.splashProgress > 0 && otherActiveTasks.length > 0) {
    const otherIds = new Set(otherActiveTasks.map((t) => t.id))
    nextTasks = nextTasks.map((t) => {
      if (!otherIds.has(t.id)) return t
      const gain = Math.max(1, Math.round((t.targetProgress * summary.splashProgress) / 100))
      return { ...t, progress: Math.min(t.targetProgress, t.progress + gain) }
    })
  }

  nextTasks = nextTasks.map((t) =>
    t.requiresScoreExplosion ? { ...t, isScoreExplosionMet: true } : t
  )

  const joyOutcome = consumeJoyWithOvercharge(nextStats.joy, nextOverchargeJoy, summary.deltaJoy)
  nextStats = {
    energy: clampStat(nextStats.energy + summary.deltaEnergy),
    joy: joyOutcome.nextJoy,
    stress: clampStat(nextStats.stress + summary.deltaStress),
  }
  nextOverchargeJoy = Math.min(
    SERUNI_OVERCHARGE_JOY_CAP,
    joyOutcome.nextOverchargeJoy + summary.overchargeJoyGained
  )

  const fatigueTurnsWithPhaseTick =
    SERUNI_POST_CONCERT_FATIGUE_TURNS + (isSkipNextPhase ? 2 : 1)

  // Sequential one-by-one floating badges from slot 7 down to slot 1 (synced with 7 -> 1 harp notes)
  const STEP_GAP_MS = 210
  for (let idx = cascadeSteps.length - 1, order = 0; idx >= 0; idx--, order++) {
    const formatted = formatCascadeStepAlert(cascadeSteps[idx])
    floatingAlerts.push({ ...formatted, staggerMs: order * STEP_GAP_MS })
  }
  const tailDelay = cascadeSteps.length * STEP_GAP_MS
  if (summary.isPerfectScale) {
    floatingAlerts.push({
      text: '🎼 TANGGA NADA SEMPURNA! Ledakan Harmoni 7 Nada!',
      type: 'gain',
      staggerMs: tailDelay,
    })
  }
  floatingAlerts.push({
    text: '✨ Adrenalin Panggung: +10 Joy, +10 Cadangan Joy, -4⚡, +2⚠️',
    type: 'info',
    staggerMs: tailDelay + (summary.isPerfectScale ? STEP_GAP_MS : 0),
  })
  floatingAlerts.push({
    text: `🪷 Sarasvati +${SERUNI_SARASVATI_EXPLOSION_STACK} Stack (Total: ${nextSarasvatiStacks})`,
    type: 'gain',
    staggerMs: tailDelay + (summary.isPerfectScale ? STEP_GAP_MS * 2 : STEP_GAP_MS),
  })

  extraEffects.push(
    summary.isPerfectScale
      ? `🎼 Ledakan Partitur (Tangga Nada Sempurna): +${summary.deltaUnderstanding} Paham (+25 Semua Matkul), +${summary.deltaProgress} Progres, +${summary.deltaJoy} Joy (+${summary.overchargeJoyGained} Cadangan Joy)`
      : `🎼 Ledakan Partitur: +${summary.deltaUnderstanding} Paham, +${summary.deltaProgress} Progres, ${summary.splashProgress > 0 ? `${summary.splashProgress}% Ciprat Progres, ` : ''}${summary.deltaEnergy >= 0 ? '+' : ''}${summary.deltaEnergy}⚡, +${summary.deltaJoy} Joy (+${summary.overchargeJoyGained} Cadangan Joy), ${summary.deltaStress >= 0 ? '+' : ''}${summary.deltaStress}⚠️`
  )
  extraEffects.push(`🪷 Pasif Sarasvati: +${SERUNI_SARASVATI_EXPLOSION_STACK} Stack (Total ${nextSarasvatiStacks} Stack)`)
  if (summary.siOutcomes.length > 0) {
    extraEffects.push(`🎺 Improvisasi Si: ${summary.siOutcomes.join(', ')}`)
  }
  extraEffects.push('🎵 Pasca-Konser Lelah (4 Babak): Pilihan kartu -1 & Energi istirahat maks +1')

  const updatedHistory = [...(nextRun.actionHistory ?? [])]
  if (updatedHistory.length > 0) {
    const prevDelta = updatedHistory[0].deltaStats
    updatedHistory[0] = {
      ...updatedHistory[0],
      ...(prevDelta || bonusDeltaEnergy !== 0 || bonusDeltaJoy !== 0
        ? {
            deltaStats: {
              energy: (prevDelta?.energy ?? 0) + bonusDeltaEnergy,
              joy: (prevDelta?.joy ?? 0) + bonusDeltaJoy,
              stress: prevDelta?.stress ?? 0,
            },
          }
        : {}),
      specialEffects: [...(updatedHistory[0].specialEffects ?? []), ...extraEffects],
    }
  }

  return {
    ...nextRun,
    stats: nextStats,
    activeTasks: nextTasks,
    courseUnderstanding: nextCourseUnderstanding,
    seruniScoreSlots: [],
    seruniHandNotes: nextHandNotes,
    seruniIsScoreReady: false,
    seruniOverchargeJoy: nextOverchargeJoy,
    seruniPostConcertFatigueTurns: fatigueTurnsWithPhaseTick,
    seruniScoreExplosionsCount: (prevRun.seruniScoreExplosionsCount ?? 0) + 1,
    seruniExplosionSeq: (prevRun.seruniExplosionSeq ?? 0) + 1,
    seruniLastExplosion: summary,
    seruniSarasvatiStacks: nextSarasvatiStacks,
    actionHistory: updatedHistory,
    pendingFloatingAlerts: floatingAlerts,
  }
}

export function applySeruniPostCardPlay(
  prevRun: ActiveRunState,
  nextRun: ActiveRunState,
  targetTaskId: TaskId | null,
  studiedCourse: string,
  handIndex?: number | null,
  isSkipNextPhase: boolean = false
): ActiveRunState {
  if (prevRun.characterId !== 'CHR-13') return nextRun

  const rng = createRng(
    prevRun.seed +
      prevRun.cycle * 131 +
      (prevRun.seruniNoteAddedSeq ?? 0) * 19 +
      (prevRun.seruniExplosionSeq ?? 0) * 37 +
      (prevRun.hand?.length ?? 0) * 7
  )

  const floatingAlerts: FloatingAlert[] = [...(nextRun.pendingFloatingAlerts ?? [])]
  const extraEffects: string[] = []
  let nextStats = { ...nextRun.stats }
  let nextOverchargeJoy = prevRun.seruniOverchargeJoy ?? nextRun.seruniOverchargeJoy ?? 0

  // Shield any negative Joy change from the card itself using Overcharge Joy
  const rawCardDeltaJoy = nextStats.joy - prevRun.stats.joy
  if (rawCardDeltaJoy < 0 && nextOverchargeJoy > 0) {
    const joyShield = consumeJoyWithOvercharge(prevRun.stats.joy, nextOverchargeJoy, rawCardDeltaJoy)
    nextStats.joy = joyShield.nextJoy
    nextOverchargeJoy = joyShield.nextOverchargeJoy
    if (joyShield.absorbedByOvercharge > 0) {
      floatingAlerts.push({
        text: `🛡️ Cadangan Joy menahan -${joyShield.absorbedByOvercharge} Joy`,
        type: 'info',
      })
    }
  }

  // Case A: Legacy fallback if seruniIsScoreReady was true
  if (prevRun.seruniIsScoreReady) {
    return applyExplosionOutcome({
      prevRun,
      nextRun,
      slots: prevRun.seruniScoreSlots ?? [],
      targetTaskId,
      studiedCourse,
      isSkipNextPhase,
      nextStats,
      nextOverchargeJoy,
      nextHandNotes: [],
      floatingAlerts,
      extraEffects,
      rng,
    })
  }

  // Case B: Filling 0/7 -> 6/7 (7th note triggers IMMEDIATE 7 -> 1 cascade explosion!)
  const resolvedIdx =
    handIndex !== undefined && handIndex !== null && handIndex >= 0
      ? handIndex
      : prevRun.hand.indexOf(nextRun.actionHistory?.[0]?.techniqueId ?? prevRun.hand[0])
  const cardNote = resolvedIdx >= 0 ? (prevRun.seruniHandNotes?.[resolvedIdx] ?? null) : null
  const nextHandNotes = [...(prevRun.seruniHandNotes ?? [])]
  if (resolvedIdx >= 0 && resolvedIdx < nextHandNotes.length) {
    nextHandNotes.splice(resolvedIdx, 1)
  }

  let nextSlots = [...(prevRun.seruniScoreSlots ?? [])]
  let isCompletedSeven = false
  let nextNoteSeq = prevRun.seruniNoteAddedSeq ?? 0
  let nextSarasvatiStacks = prevRun.seruniSarasvatiStacks ?? 0
  let bonusDeltaEnergy = 0
  let bonusDeltaJoy = 0

  if (cardNote && !isSeruniGugupPanggung(prevRun.stats.stress)) {
    const prevValidNotes = new Set(nextSlots.filter((s) => !s.isDiscordant).map((s) => s.note))
    const appended = appendNoteToSeruniScore(nextSlots, cardNote, rng)
    nextSlots = appended.nextSlots
    isCompletedSeven = appended.isNowReady
    nextSarasvatiStacks += SERUNI_SARASVATI_NOTE_STACK

    if (!prevValidNotes.has(cardNote)) {
      const prevE = nextStats.energy
      const prevJ = nextStats.joy
      nextStats = {
        ...nextStats,
        energy: clampStat(nextStats.energy + 1),
        joy: clampStat(nextStats.joy + 1),
      }
      bonusDeltaEnergy = nextStats.energy - prevE
      bonusDeltaJoy = nextStats.joy - prevJ
      floatingAlerts.push({
        text: `🎵 Nada Baru (${cardNote}): +1⚡ & +1 Joy!`,
        type: 'gain',
      })
      extraEffects.push(`🎵 Nada Baru (${cardNote}): +1⚡ & +1 Joy (Partitur)`)
    }

    if (isCompletedSeven) {
      extraEffects.push(`🎵 Not ke-7 (${appended.addedSlot.note}) melengkapi partitur — Ledakan 7→1 langsung aktif!`)
      return applyExplosionOutcome({
        prevRun,
        nextRun,
        slots: nextSlots,
        targetTaskId,
        studiedCourse,
        isSkipNextPhase,
        nextStats,
        nextOverchargeJoy,
        nextHandNotes,
        floatingAlerts,
        extraEffects,
        bonusDeltaEnergy,
        bonusDeltaJoy,
        nextSarasvatiStacks,
        rng,
      })
    }

    nextNoteSeq += 1
    floatingAlerts.push({
      text: `🎵 Not ${appended.addedSlot.note} masuk partitur (${nextSlots.length}/7) · 🪷 +1 Sarasvati`,
      type: 'gain',
    })
    extraEffects.push(`🎵 Not ${appended.addedSlot.note} masuk partitur (${nextSlots.length}/7) & 🪷 Sarasvati +1 Stack (${nextSarasvatiStacks})`)
  } else if (isSeruniGugupPanggung(prevRun.stats.stress)) {
    floatingAlerts.push({
      text: '😰 Gugup Panggung (Stres 10): Kartu tidak memunculkan not!',
      type: 'stress',
    })
  }

  const updatedHistory = [...(nextRun.actionHistory ?? [])]
  if (updatedHistory.length > 0 && (extraEffects.length > 0 || bonusDeltaEnergy !== 0 || bonusDeltaJoy !== 0)) {
    const prevDelta = updatedHistory[0].deltaStats
    updatedHistory[0] = {
      ...updatedHistory[0],
      ...(prevDelta || bonusDeltaEnergy !== 0 || bonusDeltaJoy !== 0
        ? {
            deltaStats: {
              energy: (prevDelta?.energy ?? 0) + bonusDeltaEnergy,
              joy: (prevDelta?.joy ?? 0) + bonusDeltaJoy,
              stress: prevDelta?.stress ?? 0,
            },
          }
        : {}),
      specialEffects: [...(updatedHistory[0].specialEffects ?? []), ...extraEffects],
    }
  }

  return {
    ...nextRun,
    stats: nextStats,
    seruniScoreSlots: nextSlots,
    seruniHandNotes: nextHandNotes,
    seruniIsScoreReady: false,
    seruniOverchargeJoy: nextOverchargeJoy,
    seruniNoteAddedSeq: nextNoteSeq,
    seruniSarasvatiStacks: nextSarasvatiStacks,
    actionHistory: updatedHistory,
    pendingFloatingAlerts: floatingAlerts,
  }
}

export function applySeruniLectureDispensation(
  run: ActiveRunState,
  course?: string
): ActiveRunState {
  if (run.characterId !== 'CHR-13' || !run.seruniIsScoreReady) return run
  const targetCourse = course ?? (run.activeTasks[0]?.course || 'Komposisi & Orkestrasi Modern')
  const curUnd = run.courseUnderstanding[targetCourse] ?? 0
  const cap = getCourseUnderstandingCap('CHR-13')
  const nextUndVal = Math.min(cap, curUnd + SERUNI_LECTURE_DISPENSATION_UNDERSTANDING)
  const gained = nextUndVal - curUnd

  const logEntry: ActionLogEntry = {
    id: `act-disp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'LECTURE',
    title: `Dispensasi Resital: ${targetCourse}`,
    description: `Partitur 7/7 penuh membuka dispensasi kuliah ${targetCourse}: hadir otomatis (+${gained} Pemahaman, 0 biaya Energi/Joy/Stres).`,
    decisionTimeMs: 0,
    deltaUnderstanding: [
      {
        course: targetCourse,
        delta: gained,
        prevUnderstanding: curUnd,
        newUnderstanding: nextUndVal,
      },
    ],
    specialEffects: ['🎼 Dispensasi Kuliah Aktif: Presensi aman & bebas biaya energi/stres!'],
  }

  return {
    ...run,
    lectureActive: false,
    scheduledLectureCourse: null,
    courseUnderstanding: {
      ...run.courseUnderstanding,
      [targetCourse]: nextUndVal,
    },
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [
      ...(run.pendingFloatingAlerts ?? []),
      {
        text: `🎼 Dispensasi Kuliah: +${gained} Pemahaman (${targetCourse}) tanpa biaya!`,
        type: 'gain',
      },
    ],
  }
}

export function applySeruniPhaseAdvance(
  run: ActiveRunState,
  step: number,
  targetPhase: Phase,
  keepSeruniScore: boolean = false
): ActiveRunState {
  if (run.characterId !== 'CHR-13') return run

  const nextFatigue = Math.max(0, (run.seruniPostConcertFatigueTurns ?? 0) - step)
  let nextRun: ActiveRunState = {
    ...run,
    seruniPostConcertFatigueTurns: nextFatigue,
  }

  // Nada Hangus: Partitur sudah 7/7 tetapi pemain melewati babak aktivasi tanpa meledakkannya (kecuali kuliah gratis)
  if (run.seruniIsScoreReady && !keepSeruniScore) {
    const rng = createRng(run.seed + run.cycle * 89 + targetPhase.charCodeAt(0))
    const remainingSlots = resolveSeruniBurnedNotes(run.seruniScoreSlots ?? [], rng)
    const joyOutcome = consumeJoyWithOvercharge(
      run.stats.joy,
      run.seruniOverchargeJoy ?? 0,
      -SERUNI_NADA_HANGUS_JOY_PENALTY
    )
    const nextStats = {
      ...run.stats,
      joy: joyOutcome.nextJoy,
      stress: clampStat(run.stats.stress + SERUNI_NADA_HANGUS_STRESS_PENALTY),
    }

    const burnLog: ActionLogEntry = {
      id: `act-burn-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      cycle: run.cycle,
      phase: run.phase,
      type: 'TASK',
      title: 'Nada Hangus! Partitur 7/7 Terlewat',
      description: `Partitur 7/7 tidak dimainkan pada babak aktivasi. 4 not terbakar (tersisa ${remainingSlots.length}/7), -5 Joy, +3 Stres.`,
      deltaStats: {
        energy: 0,
        joy: joyOutcome.effectiveDeltaJoy,
        stress: SERUNI_NADA_HANGUS_STRESS_PENALTY,
      },
      specialEffects: ['🔥 Nada Hangus: 4 not partitur hangus terbakar'],
    }

    nextRun = {
      ...nextRun,
      stats: nextStats,
      seruniScoreSlots: remainingSlots,
      seruniIsScoreReady: false,
      seruniOverchargeJoy: joyOutcome.nextOverchargeJoy,
      actionHistory: [burnLog, ...(nextRun.actionHistory ?? [])],
      pendingFloatingAlerts: [
        ...(nextRun.pendingFloatingAlerts ?? []),
        {
          text: `🔥 Nada Hangus! 4 not terbakar (${remainingSlots.length}/7), -5 Joy, +3 Stres`,
          type: 'loss',
        },
      ],
    }
  }

  return nextRun
}
