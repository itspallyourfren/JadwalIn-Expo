// src/store/gameTurn.ts - Turn Logic, Card Actions & Lecture Checks
import { CLOSING_STUDY_TARGET_UNDERSTANDING, CYCLES_PER_CHAPTER, HAND_SIZE, MAHIKA_CRITICAL_MAX_STACKS, MENTAL_BURDEN_PENALTY_CAP, MENTAL_BURDEN_PENALTY_PER_POINT, MENTAL_BURDEN_THRESHOLD, PER_CHAPTER_COOLDOWN_CARDS, UNDERSTANDING_CAP } from '../data/constants'
import jadwalJson from '../data/jadwal_kuliah.json'
import type {
  RestId, ActionLogEntry, ActiveRunState, CharacterId, ConditionState, CourseName, Phase, PlayerStats, TaskId, TaskRunState, TechniqueId } from '../data/types'
import { applyEventRestModifiers } from '../engine/campusEvent'
import { resolveCardPlayed } from '../engine/deck'
import { resolveCardEffects, type CardEffectOutcome } from '../engine/cardEffects'
import { calcHandFallacyModifiers } from '../engine/fallacy'
import { isFallacyCard } from '../data/fallacyCards'
import {
  applyBhumiMindfulnessJoyModifier,
  applyBhumiMindfulnessStressCap,
  applyExpertTechniqueAdjustments,
  applyOverwhelmedStatClamps,
  calcMahikaRestRecovery,
  calcNindyaEasyUncollectedBonus,
  calcRendraEmperorSplash,
  calcTriageProgressBonus,
  consumeEnergyHierarchical,
  distributeEmperorSplash,
  getNindyaEasyNextCheckpointCap,
  isDraftingFatigued,
  isNindyaScaleLocked,
} from '../engine/expertMechanics'
import { calcMentalBurden, clampStat, getChapter, getCourseUnderstandingCap } from '../engine/formula'
import { resolveRestMbtiAffinity } from '../engine/mbtiAffinity'
import { rollRandomRest } from '../engine/rest'
import { createRng } from '../engine/rng'
import { consumeJoyWithOvercharge, calcHardDeadlineRemainingBabak } from '../engine/seruniMechanics'
import { applyJoyReserveProtection } from '../engine/karsaMechanics'
import { calculateTechniqueEffect, getTechniqueData, type TechniqueResolution } from '../engine/technique'
import { applySharedV2Modifiers } from '../engine/techniqueStats'
import { applySeruniPostCardPlay } from './seruniActionsHelper'
import { applySenjaPostAction } from './senjaActionsHelper'
import { applyKarsaPostCardPlay, applyKarsaRestOrLecture, prepareKarsaCardPlayContext } from './karsaActionsHelper'

export const checkLectureScheduled = (characterId: CharacterId, cycle: number, phase: Phase) => {
  const match = (jadwalJson as Array<{ characterId: string; course: string; activeCycles: string; phase: string; sessionType: string }>).find(
    (j) =>
      j.characterId === characterId &&
      j.phase === phase &&
      j.sessionType.includes('Playable') &&
      Boolean(j.activeCycles?.match(/\d+/g)?.includes(String(cycle)))
  )
  return { isScheduled: !!match, course: match?.course }
}

export const getHandSizeForPhase = (
  characterId: CharacterId,
  phase: Phase,
  run?: ActiveRunState
): number => {
  if (characterId === 'CHR-08' && run?.isCodeBlue) return 0
  if (characterId === 'CHR-11' && run) {
    const burden = calcMentalBurden(run.activeTasks, run.activeConditions, run.pinnedTaskIds)
    if (isDraftingFatigued(run.stats.stress, burden)) return 2
  }
  if (characterId === 'CHR-12' && run?.piaActiveReaction === 'hydroxideFlocculation' && phase === 'Pagi') return 2
  if (characterId === 'CHR-12' && run?.piaActiveReaction === 'fractionalCrystallization' && phase === 'Malam') return 0
  if (characterId === 'CHR-12' && run?.piaActiveReaction === 'zieglerNattaPolymerization') return 4
  if (characterId === 'CHR-13' && (run?.seruniPostConcertFatigueTurns ?? 0) > 0) return Math.max(1, HAND_SIZE - 1)
  if (characterId === 'CHR-14') {
    if (run?.senjaNextTurnNoTechCards) return 0
    if (run?.senjaNextTurnSingleTechOnly) return 1
    if ((run?.senjaRuminationTurnsLeft ?? 0) > 0) return HAND_SIZE + 2
  }

  if (phase === 'Pagi') {
    if (characterId === 'CHR-02') return 2
    if (characterId === 'CHR-04') return 4
  }
  return HAND_SIZE
}

export const applyTechniqueToRun = (
  run: ActiveRunState,
  techniqueId: TechniqueId,
  targetTaskId: TaskId | null,
  isFreeEnergy?: boolean,
  options?: { skipDevilStack?: boolean; skipHandRemoval?: boolean; handIndex?: number; choiceOptionId?: string }
): { nextRun: ActiveRunState; skipNextPhase: boolean } => {
  const tek = getTechniqueData(techniqueId)
  if (!tek) return { nextRun: run, skipNextPhase: false }

  const rng = createRng(run.seed + run.cycle * 13 + run.stats.energy * 3)
  const effectiveTargetTaskId =
    run.characterId === 'CHR-10'
      ? (run.pinnedTaskIds?.[0] ?? null)
      : (targetTaskId && targetTaskId === run.aiSlotTaskId ? run.pinnedTaskIds?.[0] ?? null : targetTaskId)

  const karsaPre = prepareKarsaCardPlayContext(run, techniqueId, effectiveTargetTaskId, options?.handIndex, isFreeEnergy)
  const effectiveRun = karsaPre.effectiveRun

  const tekNum = parseInt(techniqueId.replace('TEK_', ''), 10)
  const isV2 = tekNum >= 39
  let v2Run = run
  let v2Outcome: CardEffectOutcome | null = null
  let res: TechniqueResolution

  const primaryTask = effectiveTargetTaskId
    ? run.activeTasks.find((t) => t.id === effectiveTargetTaskId)
    : run.activeTasks.find((t) => t.status === 'ACTIVE')
  const course = primaryTask?.course ?? (Object.keys(run.courseUnderstanding)[0] || 'Kognisi')

  if (techniqueId === 'TEK_56' && primaryTask?.scale === 'Kecil') {
    return { nextRun: run, skipNextPhase: false }
  }
  if (techniqueId === 'TEK_58') {
    const undCap = getCourseUnderstandingCap(run.characterId, course)
    if ((run.courseUnderstanding[course] ?? 0) < Math.ceil(undCap * 0.5)) {
      return { nextRun: run, skipNextPhase: false }
    }
  }

  if (isV2) {
    const isSenjaTitledFlatOnly =
      run.characterId === 'CHR-14' && (run.senjaTitledFlatOnlyTurns ?? 0) > 0
    if (isSenjaTitledFlatOnly) {
      v2Run = run
      v2Outcome = {
        run,
        deltaStats: {
          energy: tek.energy,
          joy: tek.joy,
          stress: tek.stress,
        },
        deltaUnderstanding: tek.understanding,
        deltaProgress: tek.progress,
        logMessage: `${tek.name} dieksekusi (efek khusus dinonaktifkan oleh Titled).`,
      }
    } else {
      v2Outcome = resolveCardEffects(effectiveRun, techniqueId, {
        targetTaskId: effectiveTargetTaskId ?? undefined,
        choiceOptionId: options?.choiceOptionId,
        rng,
      })
      v2Run = v2Outcome.run
    }
    const modV2 = applySharedV2Modifiers(
      tek,
      effectiveRun,
      effectiveTargetTaskId,
      {
        energy: v2Outcome.deltaStats.energy,
        joy: v2Outcome.deltaStats.joy,
        stress: v2Outcome.deltaStats.stress,
        understanding: v2Outcome.deltaUnderstanding,
        progress: v2Outcome.deltaProgress,
      },
      isFreeEnergy
    )

    res = {
      energyCost: modV2.energy,
      nextJoy: clampStat(run.stats.joy + modV2.joy),
      nextStress: clampStat(run.stats.stress + modV2.stress),
      progressGain: modV2.progress,
      extraUnderstanding: modV2.understanding,
      course,
      newConditions: v2Run.activeConditions || [],
      splashCourse: v2Outcome.secondaryTaskProgress
        ? { course: v2Outcome.secondaryTaskProgress.courseName, amount: v2Outcome.secondaryTaskProgress.understanding }
        : undefined,
      otherTasksBonus: v2Outcome.secondaryTaskProgress
        ? [{ taskId: v2Outcome.secondaryTaskProgress.taskId, progressDelta: v2Outcome.secondaryTaskProgress.progress }]
        : undefined,
    }

    const fMods = calcHandFallacyModifiers(run.hand)
    if (fMods.hasAnyFallacy && !isFallacyCard(techniqueId)) {
      if (!isFreeEnergy) res.energyCost -= fMods.extraEnergyCost
      if (fMods.zeroUnderstanding) {
        res.extraUnderstanding = 0
        res.splashCourse = undefined
      }
      res.progressGain = Math.floor(res.progressGain * fMods.progressMultiplier)
      res.nextStress = clampStat(res.nextStress + fMods.extraStressCost)
      res.nextJoy = clampStat(res.nextJoy - fMods.extraJoyDrain)
    }
  } else {
    res = calculateTechniqueEffect(effectiveRun, techniqueId, effectiveTargetTaskId, rng)
    if (isFreeEnergy) res.energyCost = 0
  }
  const targetTask =
    effectiveTargetTaskId
      ? (run.activeTasks.find((t) => t.id === effectiveTargetTaskId && (run.characterId !== 'CHR-10' || t.id !== run.aiSlotTaskId)) ??
         (run.characterId === 'CHR-10' ? (run.pinnedTaskIds?.[0] ? run.activeTasks.find((t) => t.id === run.pinnedTaskIds?.[0]) : undefined) : run.activeTasks.find((t) => t.status === 'ACTIVE')))
      : run.activeTasks.find((t) => t.status === 'ACTIVE')

  // --- Expert Character Technique Adjustments ---
  res = {
    ...res,
    ...applyExpertTechniqueAdjustments(effectiveRun, targetTask, res, { isFreeEnergy }),
  }

  if (karsaPre.gluttonyAggregate) {
    res.energyCost = karsaPre.gluttonyAggregate.energyCost
    res.nextJoy = karsaPre.gluttonyAggregate.nextJoy
    res.nextStress = karsaPre.gluttonyAggregate.nextStress
    res.progressGain = karsaPre.gluttonyAggregate.progressGain
    res.extraUnderstanding = karsaPre.gluttonyAggregate.extraUnderstanding
  }

  const handFallacyMods = calcHandFallacyModifiers(run.hand)
  if (handFallacyMods.hasAnyFallacy && !isFallacyCard(techniqueId)) {
    if (handFallacyMods.zeroUnderstanding) {
      res.extraUnderstanding = 0
      res.splashCourse = undefined
    }
  }

  const bonusMap = res.otherTasksBonus
    ? new Map(res.otherTasksBonus.map((b) => [b.taskId, b.progressDelta]))
    : null

  const getNindyaCap = (t: TaskRunState): number | null =>
    run.characterId === 'CHR-11' && t.scale !== 'Kecil' && !t.isAccApproved
      ? Math.ceil(t.targetProgress * 0.70)
      : null

  let nindyaEasyCheckpointPct: number | null = null
  const getNindyaEasyCap = (t: TaskRunState): number | null =>
    run.characterId === 'CHR-24' ? getNindyaEasyNextCheckpointCap(t) : null

  let updatedTasks: TaskRunState[] = []
  if (res.chunkedTasks) {
    for (const t of run.activeTasks) {
      if (t.id === targetTask?.id) updatedTasks.push(...res.chunkedTasks)
      else updatedTasks.push(t)
    }
  } else {
    updatedTasks = run.activeTasks.map((t) => {
      if (t.id === targetTask?.id) {
        let newProg = res.targetCompletedInstant
          ? Math.max(t.targetProgress, t.progress + res.progressGain)
          : t.progress + res.progressGain
        // Nindya (CHR-11): Tugas studio non-kecil tertahan di 70% sampai disetujui ACC Dosen
        const nindyaCap = getNindyaCap(t)
        if (nindyaCap !== null) {
          newProg = Math.min(nindyaCap, newProg)
        }
        // Nindya Easy (CHR-24): Checkpoint asistensi otomatis (50%/75% atau 25%/50%/75%/90%)
        const easyCap = !res.targetCompletedInstant ? getNindyaEasyCap(t) : null
        if (easyCap !== null && newProg >= easyCap && t.progress < easyCap) {
          newProg = easyCap
          nindyaEasyCheckpointPct = Math.round((easyCap / Math.max(1, t.targetProgress)) * 100)
        }
        const touchedDelay = t.progress === 0 && newProg > 0 ? (t.firstTouchedDelayBabak ?? t.unstartedBabakCount ?? 0) : t.firstTouchedDelayBabak
        return { ...t, progress: newProg, firstTouchedDelayBabak: touchedDelay }
      }
      let extra = 0
      if (res.splashProgress && t.status === 'ACTIVE') extra += res.splashProgress
      if (bonusMap?.has(t.id) && t.status === 'ACTIVE') extra += bonusMap.get(t.id)!
      if (extra > 0) {
        const nindyaCap = getNindyaCap(t)
        let newProg = nindyaCap !== null ? Math.min(nindyaCap, t.progress + extra) : t.progress + extra
        const easyCap = getNindyaEasyCap(t)
        if (easyCap !== null && newProg >= easyCap && t.progress < easyCap) {
          newProg = easyCap
        }
        const touchedDelay = t.progress === 0 && newProg > 0 ? (t.firstTouchedDelayBabak ?? t.unstartedBabakCount ?? 0) : t.firstTouchedDelayBabak
        return { ...t, progress: newProg, firstTouchedDelayBabak: touchedDelay }
      }
      return t
    })
  }

  const isTargetClosingStudy = Boolean(targetTask?.isCourseStudyTask)
  const isTargetCompetitionOpt = Boolean(
    targetTask?.isOptionalTask && targetTask.optionalCategory === 'Perlombaan'
  )

  let curCap = getCourseUnderstandingCap(run.characterId, res.course)
  if (run.characterId === 'CHR-12' && run.piaActiveReaction === 'alkalineBufferSalt') curCap = Math.min(curCap, 70)
  const curUnd = isTargetCompetitionOpt
    ? (targetTask?.optionalUnderstanding ?? 0)
    : (run.courseUnderstanding[res.course] ?? 0)
  const nextUnderstanding = { ...run.courseUnderstanding }
  if (isTargetCompetitionOpt && targetTask) {
    updatedTasks = updatedTasks.map((t) =>
      t.id === targetTask.id
        ? { ...t, optionalUnderstanding: Math.max(0, (t.optionalUnderstanding ?? 0) + res.extraUnderstanding) }
        : t
    )
  } else {
    nextUnderstanding[res.course] = Math.max(0, Math.min(curCap, curUnd + res.extraUnderstanding))
  }
  if (res.splashCourse) {
    const oldSplash = nextUnderstanding[res.splashCourse.course] ?? 0
    nextUnderstanding[res.splashCourse.course] = Math.min(curCap, oldSplash + res.splashCourse.amount)
  }

  let piaGrignardRerolls = 0
  let piaCardFischerTriggered = false
  let piaCardGrignardCourse: string | null = null
  const targetCompletedNow = Boolean(targetTask && targetTask.progress < targetTask.targetProgress && updatedTasks.some((t) => t.id === targetTask.id && (t.progress >= t.targetProgress || t.status === 'COMPLETED')))
  if (targetCompletedNow && run.characterId === 'CHR-12') {
    if (run.piaActiveReaction === 'fischerEsterification') {
      const pinnedDesk = run.pinnedTaskIds ?? []
      const alreadySplashedPhase = (run.actionHistory ?? []).some(
        (a) => a.cycle === run.cycle && a.phase === run.phase && a.specialEffects?.some((s) => s.includes('Fischer'))
      )
      updatedTasks = updatedTasks.map((t) =>
        t.id !== targetTask!.id && t.status === 'ACTIVE' && pinnedDesk.includes(t.id)
          ? { ...t, progress: Math.min(t.targetProgress, t.progress + Math.round(t.targetProgress * 0.15)) }
          : t
      )
      if (!alreadySplashedPhase) {
        res.nextStress = clampStat(res.nextStress + 1)
      }
      piaCardFischerTriggered = true
    } else if (run.piaActiveReaction === 'grignardReagentSynthesis') {
      piaGrignardRerolls = 1
      if (!handFallacyMods.zeroUnderstanding) {
        nextUnderstanding[targetTask!.course] = Math.min(curCap, (nextUnderstanding[targetTask!.course] ?? 0) + 20)
      }
      piaCardGrignardCourse = targetTask!.course
    }
  }

  if ((run.carpeDiemCyclesLeft ?? 0) > 0) {
    if (res.progressGain > 0) {
      const otherActive = updatedTasks.filter((t) => t.id !== targetTask?.id && t.status === 'ACTIVE')
      for (let i = 0; i < Math.min(2, otherActive.length); i++) {
        otherActive[i].progress = Math.min(otherActive[i].targetProgress, otherActive[i].progress + Math.round(res.progressGain * 0.3))
      }
    }
    if (res.extraUnderstanding > 0) {
      const otherCourses = Object.keys(run.courseUnderstanding).filter((c) => c !== res.course).slice(0, 4)
      for (const c of otherCourses) nextUnderstanding[c] = Math.min(curCap, (nextUnderstanding[c] ?? 0) + Math.round(res.extraUnderstanding * 0.5))
    }
  }

  let emperorSplashInfo: { splash: number; totalU: number } | null = null
  if (run.characterId === 'CHR-09') {
    const totalU = Object.values(nextUnderstanding).reduce((sum, v) => sum + (v ?? 0), 0)
    const emperorSplash = calcRendraEmperorSplash(totalU, 1)
    if (emperorSplash > 0) {
      const splashRng = createRng(run.seed + run.cycle * 13 + run.stats.energy * 7 + (techniqueId.charCodeAt(0) || 0))
      const splashRes = distributeEmperorSplash(updatedTasks, emperorSplash, splashRng)
      updatedTasks = splashRes.updatedTasks
      emperorSplashInfo = { splash: emperorSplash, totalU }
    }
  }

  if (res.fabianSideHustleResult) {
    const fRes = res.fabianSideHustleResult
    if (fRes.type === 'UNDERSTANDING') {
      const cur = nextUnderstanding[fRes.course] ?? 0
      nextUnderstanding[fRes.course] = Math.min(UNDERSTANDING_CAP, cur + fRes.amount)
    } else if (fRes.type === 'PROGRESS') {
      updatedTasks = updatedTasks.map((t) => (t.id === fRes.taskId ? { ...t, progress: t.progress + fRes.amount } : t))
    }
  }

  const { discardPile, exhaustPile, longTermMemoryPile } = resolveCardPlayed(
    techniqueId,
    v2Run.discardPile,
    v2Run.exhaustPile,
    v2Run.longTermMemoryPile
  )
  const isPerChapterCooldown = (PER_CHAPTER_COOLDOWN_CARDS as readonly string[]).includes(techniqueId)
  const nextDeferredReturnCards = isPerChapterCooldown
    ? [
        ...(v2Run.deferredReturnCards || []).filter((d) => d.techniqueId !== techniqueId),
        {
          techniqueId,
          returnAtCycle: getChapter(run.cycle) * CYCLES_PER_CHAPTER + 1,
          returnAtPhase: 'Pagi' as const,
        },
      ]
    : v2Run.deferredReturnCards
  let combinedConditions = isV2 ? [...(v2Run.activeConditions ?? [])] : [...(run.activeConditions ?? [])]
  if (!isV2) {
    for (const nc of res.newConditions) {
      const idx = combinedConditions.findIndex((c) => c.key === nc.key)
      idx >= 0 ? (combinedConditions[idx] = nc) : combinedConditions.push(nc)
    }
  }
  if (res.consumeIvyLee) combinedConditions = combinedConditions.filter((c) => c.key !== 'buff_ivy_lee')
  if (res.consumeInterleaving) combinedConditions = combinedConditions.filter((c) => c.key !== 'buff_interleaving')
  if (!combinedConditions.some((c) => c.key === 'buff_interleaving')) {
    combinedConditions = combinedConditions.filter((c) => c.key !== 'interleaving_switch_count')
  }
  if (res.nextJoy >= 7 && res.nextStress <= 4) {
    const zoneTurns = run.characterId === 'CHR-06' ? 3 : 2
    const zIdx = combinedConditions.findIndex((c) => c.key === 'theZone')
    const zoneCond = { key: 'theZone', name: 'The Zone (+5 Progres, -1 Biaya Energi)', durationTurns: zoneTurns }
    if (zIdx >= 0) combinedConditions[zIdx] = zoneCond
    else combinedConditions.push(zoneCond)
  } else {
    combinedConditions = combinedConditions.filter((c) => c.key !== 'theZone')
  }

  // Handle pinned task replacement when task chunking occurs
  let nextPinnedIds = run.pinnedTaskIds ?? []
  if (res.chunkedTasks && targetTask && nextPinnedIds.includes(targetTask.id)) {
    const remainingPins = nextPinnedIds.filter((id) => id !== targetTask.id)
    const chunkIds = res.chunkedTasks.map((c) => c.id)
    nextPinnedIds = [...remainingPins, ...chunkIds].slice(0, 3)
  }

  // Closing Phase: auto-complete "Lanjut Mempelajari" tasks once course understanding hits 120
  const closingStudyAlerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
  let nextEndgamePhase = run.endgamePhase ?? null
  if (nextEndgamePhase?.isActive && nextEndgamePhase.choiceMode === 'CONTINUE') {
    updatedTasks = updatedTasks.map((t) => {
      if (!t.isCourseStudyTask || t.status !== 'ACTIVE') return t
      const u = nextUnderstanding[t.course] ?? 0
      if (u >= CLOSING_STUDY_TARGET_UNDERSTANDING) {
        nextPinnedIds = nextPinnedIds.filter((pid) => pid !== t.id)
        closingStudyAlerts.push({
          text: `🎓 Pemahaman ${t.course} Tuntas (120/120)!`,
          type: 'gain',
        })
        return { ...t, status: 'COMPLETED' as const, submittedUnderstanding: u }
      }
      return t
    })
    if (nextEndgamePhase.closingStudyTasks) {
      nextEndgamePhase = {
        ...nextEndgamePhase,
        closingStudyTasks: nextEndgamePhase.closingStudyTasks.map((ct) => {
          const u = nextUnderstanding[ct.courseName] ?? ct.understanding
          return {
            ...ct,
            understanding: u,
            isCompleted: u >= ct.targetUnderstanding,
          }
        }),
      }
    }
  }

  // Sync optional tasks progress & understanding
  const nextActiveOptionalTasks = (run.activeOptionalTasks ?? []).map((opt) => {
    const linked = updatedTasks.find((t) => t.id === opt.id)
    if (!linked) return opt
    return {
      ...opt,
      progress: linked.progress,
      understanding: linked.optionalUnderstanding ?? opt.understanding,
      status: linked.status,
    }
  })

  let finalStress = combinedConditions.some((c) => c.key === 'buff_premortem') ? 9 : res.nextStress
  if (run.characterId === 'CHR-12' && run.piaActiveReaction === 'phosphateBufferedSaline') finalStress = Math.min(5, finalStress)

  const undStr = res.extraUnderstanding >= 0 ? `+${res.extraUnderstanding}` : `${res.extraUnderstanding}`
  const engStr = res.energyCost > 0 ? `+${res.energyCost}` : `${res.energyCost}`
  const desc = v2Outcome?.logMessage
    ? v2Outcome.logMessage
    : res.chunkedTasks
    ? `Memecah ${targetTask?.name} menjadi 3 sub-tugas [Chunk-1..3]`
    : `Target: ${targetTask?.name ?? 'Tugas'} (+${res.progressGain} Progres, ${undStr} Paham, ${engStr}⚡)`

  const deltaProgress: Array<{ taskName: string; delta: number; prevProgress: number; newProgress: number; targetProgress: number; remainingBabak?: number }> = []
  if (targetTask && res.progressGain !== 0) {
    const updatedTarget = updatedTasks.find((t) => t.id === targetTask.id)
    if (updatedTarget) deltaProgress.push({ taskName: targetTask.name, delta: res.progressGain, prevProgress: targetTask.progress, newProgress: updatedTarget.progress, targetProgress: targetTask.targetProgress, remainingBabak: targetTask.remainingBabak })
  }
  if (bonusMap) {
    bonusMap.forEach((gain, taskId) => {
      const orig = run.activeTasks.find((t) => t.id === taskId)
      const upd = updatedTasks.find((t) => t.id === taskId)
      if (orig && upd && gain !== 0) deltaProgress.push({ taskName: orig.name, delta: gain, prevProgress: orig.progress, newProgress: upd.progress, targetProgress: orig.targetProgress, remainingBabak: orig.remainingBabak })
    })
  }
  updatedTasks.forEach((t) => {
    const orig = run.activeTasks.find((o) => o.id === t.id)
    if (orig && t.progress > orig.progress) {
      const ex = deltaProgress.find((d) => d.taskName === t.name)
      if (ex) {
        ex.newProgress = t.progress
        ex.delta = t.progress - ex.prevProgress
      } else {
        deltaProgress.push({
          taskName: t.name,
          delta: t.progress - orig.progress,
          prevProgress: orig.progress,
          newProgress: t.progress,
          targetProgress: t.targetProgress,
          remainingBabak: t.remainingBabak,
        })
      }
    }
  })

  const deltaUnderstanding = []
  if (res.extraUnderstanding !== 0) {
    deltaUnderstanding.push({
      course: isTargetCompetitionOpt ? (targetTask?.name ?? res.course) : res.course,
      delta: res.extraUnderstanding,
      prevUnderstanding: curUnd,
      newUnderstanding: isTargetCompetitionOpt
        ? curUnd + res.extraUnderstanding
        : (nextUnderstanding[res.course] ?? Math.max(0, curUnd + res.extraUnderstanding)),
    })
  }
  if (res.splashCourse && res.splashCourse.amount > 0) {
    const oldSplash = run.courseUnderstanding[res.splashCourse.course] ?? 0
    deltaUnderstanding.push({ course: res.splashCourse.course, delta: res.splashCourse.amount, prevUnderstanding: oldSplash, newUnderstanding: nextUnderstanding[res.splashCourse.course] ?? oldSplash + res.splashCourse.amount })
  }

  const specialEffects: string[] = []
  if (emperorSplashInfo) specialEffects.push(`👑 The Emperor: Splash +${emperorSplashInfo.splash} progres (${emperorSplashInfo.totalU} pemahaman)`)
  if (run.characterId === 'CHR-08' && targetTask) specialEffects.push(`🩺 Triase Medis Mahika: +${Math.round(calcTriageProgressBonus(targetTask.remainingBabak, targetTask.lifespanBabak || 28) * 100)}% Progres`)
  if (res.chunkedTasks) specialEffects.push(`Task Chunking: Memecah tugas menjadi 3 sub-tugas [Chunk-1..3]`)
  if (res.targetCompletedInstant) specialEffects.push('Tugas langsung terselesaikan seketika!')
  if (res.skipNextPhase) specialEffects.push('Begadang / Kelelahan: Melewati 1 babak berikutnya')
  if (res.consumeIvyLee) specialEffects.push('Diskon Ivy Lee: Hemat 1 Energi & +6 Progres')
  if (res.consumeInterleaving) specialEffects.push('Interleaving: Konsumsi buff rotasi mata kuliah')
  for (const nc of res.newConditions) specialEffects.push(`+ Kondisi: ${nc.name}${nc.durationTurns > 0 ? ` (${nc.durationTurns} babak)` : ''}`)
  const condFlags: [string, string][] = [
    ['buff_woop', 'WOOP: Kenaikan stres diredam menjadi +1'], ['buff_flow_state', 'Flow State: Kenaikan stres dibatalkan'],
    ['buff_eisenhower', 'Eisenhower: Bonus flat +8 progres'], ['buff_mind_mapping', 'Mind Mapping: Pengganda progres +33% aktif'],
    ['buff_time_blocking', 'Time Blocking: Pengganda progres +25% & diskon -1⚡ aktif'], ['buff_premortem', 'Pre-Mortem: Pengganda progres +75% aktif, stres terkunci di 9'],
    ['in_a_mood', 'In A Mood Nirmala: Suasana hati pas memicu bonus +15% Progres & Pemahaman'], ['debuff_doomscrolling', 'Doomscrolling: Efektivitas pemahaman materi berkurang -20%'],
    ['debuff_late_hangout', 'Nongkrong Kemaleman: Konsumsi energi kartu berlipat 2x'], ['debuff_binge_watch', 'Binge Watch: Konsumsi energi kartu bertambah +1⚡'],
    ['debuff_food_coma', 'Food Coma: Efisiensi progres pengerjaan turun -10%'],
  ]
  for (const [k, msg] of condFlags) if (run.activeConditions?.some((c) => c.key === k)) specialEffects.push(msg)
  if (run.activeConditions?.some((c) => c.key === 'buff_feynman') && res.extraUnderstanding > 0) specialEffects.push('Teknik Feynman: Bonus pemahaman +25% aktif')
  if (run.characterId === 'CHR-02' && run.phase === 'Malam') specialEffects.push('Sinergi Malam Nirmala: Progres & Pemahaman 1.5x (+50%)')
  if (run.characterId === 'CHR-02' && run.phase === 'Siang') specialEffects.push('Kelesuan Siang Nirmala: Pemahaman materi siang -10%')
  if (run.characterId === 'CHR-01' && run.phase === 'Malam') specialEffects.push('Kelelahan Malam Raden: Konsumsi energi kartu bertambah +1⚡')
  if (run.characterId === 'CHR-03' && tek.progress >= 10) specialEffects.push('Karya Celyn: Bonus +10% Pemahaman dari kartu progres besar')
  if (run.characterId === 'CHR-03' && tek.progress > 10) specialEffects.push('Perfeksionis Celyn: Beban kartu progres besar memicu +1 Stres')
  if (run.characterId === 'CHR-03' && targetTask?.scale === 'Tugas Akhir') specialEffects.push('Keraguan Skripsi Celyn: Kecepatan pengerjaan Tugas Akhir berkurang -5%')
  if (run.characterId === 'CHR-05' && tek.understanding === 0) specialEffects.push('Reflective Learner Divan: Penalti -20% progres pada teknik tanpa pemahaman')
  if (run.activeConditions?.some((c) => c.key === 'theZone')) {
    specialEffects.push('The Zone: Bonus +5 progres, pengurangan biaya energi -1⚡')
    if (run.characterId === 'CHR-06') specialEffects.push('Deep Architect Sheva: Sinergi The Zone +30% Progres & diskon energi total -2⚡')
  }
  if (run.characterId === 'CHR-06' && targetTask?.scale === 'Kecil') specialEffects.push('Deep Architect Sheva: Efisiensi tugas kecil bertambah +10% Progres')
  if (res.fabianSideHustleResult) {
    const f = res.fabianSideHustleResult
    if (f.type === 'ENERGY') specialEffects.push('Pragmatic Hustler: Side Hustle menghasilkan bonus +3 Energi⚡!')
    else if (f.type === 'JOY') specialEffects.push(f.amount < 0 ? 'Pragmatic Hustler: Proyek sampingan agak molor (-1 Joy)' : 'Pragmatic Hustler: Side Hustle menghasilkan bonus +3 Joy!')
    else if (f.type === 'STRESS') specialEffects.push('Pragmatic Hustler: Side Hustle meredakan -3 Stres!')
    else if (f.type === 'UNDERSTANDING') specialEffects.push(`Pragmatic Hustler: Side Hustle memberi +6 Pemahaman pada matkul ${f.course}!`)
    else if (f.type === 'PROGRESS') specialEffects.push(`Pragmatic Hustler: Side Hustle menyumbang +10 Progres ke tugas ${f.taskName}!`)
  }
  if (piaCardFischerTriggered) {
    specialEffects.push('🧪 Fischer Esterification: Surplus tuntas menciprat +15% Progres ke tugas meja lainnya (+1 Stres maks 1x/babak)!')
  }
  if (piaCardGrignardCourse) {
    specialEffects.push(`🧪 Grignard Reagent: +1 Reroll permanen & +20 Pemahaman (${piaCardGrignardCourse})!`)
  }
  if (run.activeConditions?.some((c) => c.key === 'adrenalineRush') && run.phase === 'Malam') specialEffects.push('Adrenaline Rush: Kecepatan pengerjaan tugas 2x lipat di babak Malam')
  if (run.activeConditions?.some((c) => c.key === 'calmNoon' || c.key === 'buff_calm_noon') && run.phase === 'Malam') specialEffects.push('Calm Noon: Bonus +4 progres ke 2 tugas acak di babak Malam')
  if (targetTask && updatedTasks.find((t) => t.id === targetTask.id)?.status === 'COMPLETED') {
    specialEffects.push(`🎉 Tugas Rampung: ${targetTask.name} mencapai target 100%!`)
  }

  if (handFallacyMods.hasAnyFallacy && !isFallacyCard(techniqueId)) {
    if (handFallacyMods.zeroUnderstanding) specialEffects.push('⚠️ Straw Man: Seluruh perolehan Pemahaman dipotong menjadi 0')
    if (handFallacyMods.progressMultiplier < 1) specialEffects.push('⚠️ Survivorship Bias: Perolehan Progres tugas dipotong 50%')
    if (handFallacyMods.extraStressCost > 0) specialEffects.push('⚠️ Ad Hominem: Penambahan Stres membengkak +2')
    if (handFallacyMods.extraEnergyCost > 0) specialEffects.push('⚠️ Appeal to Authority: Biaya Energi kartu membengkak +2⚡')
    if (handFallacyMods.extraJoyDrain > 0) specialEffects.push('⚠️ False Dilemma: Joy anjlok -2')
  }

  const fallacyFloatingAlerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
  if (handFallacyMods.hasAnyFallacy && !isFallacyCard(techniqueId)) {
    if (handFallacyMods.zeroUnderstanding) {
      fallacyFloatingAlerts.push({ text: '⚠️ Pemahaman Nol (Straw Man)', type: 'loss' })
    }
    if (handFallacyMods.progressMultiplier < 1) {
      fallacyFloatingAlerts.push({ text: '⚠️ Progres -50% (Survivorship Bias)', type: 'loss' })
    }
    if (handFallacyMods.extraStressCost > 0) {
      fallacyFloatingAlerts.push({ text: '⚠️ +2 Stres (Ad Hominem)', type: 'stress' })
    }
    if (handFallacyMods.extraEnergyCost > 0) {
      fallacyFloatingAlerts.push({ text: '⚠️ +2 Biaya Energi (Appeal to Authority)', type: 'loss' })
    }
    if (handFallacyMods.extraJoyDrain > 0) {
      fallacyFloatingAlerts.push({ text: '⚠️ -2 Joy (False Dilemma)', type: 'loss' })
    }
  }

  let newlyLockedNindyaTask: TaskRunState | undefined
  if (run.characterId === 'CHR-11') {
    newlyLockedNindyaTask = updatedTasks.find((t) => {
      if (t.status !== 'ACTIVE' || t.scale === 'Kecil' || t.isAccApproved) return false
      const cap70 = Math.ceil(t.targetProgress * 0.70)
      const prevTask = run.activeTasks.find((o) => o.id === t.id)
      const wasBelow70 = !prevTask || prevTask.progress < cap70
      return t.progress >= cap70 && (wasBelow70 || t.id === targetTask?.id)
    })
    if (newlyLockedNindyaTask) {
      specialEffects.push(`📐 Tertahan di 70%: Tugas "${newlyLockedNindyaTask.name}" wajib Asistensi Dosen (ACC) untuk lanjut ke 100%!`)
    }
  }

  const techniqueFloatingAlerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
  if (res.chunkedTasks) {
    techniqueFloatingAlerts.push({ text: '✂️ Task Chunking: Tugas Dipecah 3 Sub-Tugas', type: 'info' })
  }
  if (res.targetCompletedInstant) {
    techniqueFloatingAlerts.push({ text: '⚡ Kumpul Nekat: Tugas Langsung Selesai!', type: 'gain' })
  }
  if (res.skipNextPhase) {
    techniqueFloatingAlerts.push({ text: '⏰ Melewati 1 Babak Berikutnya', type: 'loss' })
  }
  if (res.consumeIvyLee) {
    techniqueFloatingAlerts.push({ text: '📋 Diskon Ivy Lee: Hemat 1 Energi & +6 Progres', type: 'gain' })
  }
  if (res.consumeInterleaving) {
    techniqueFloatingAlerts.push({ text: '🔄 Interleaving: Bonus Rotasi Matkul', type: 'gain' })
  }
  if (isPerChapterCooldown) {
    techniqueFloatingAlerts.push({ text: '📦 Kartu Kembali di Awal Chapter', type: 'info' })
  }
  if (techniqueId === 'TEK_24') {
    techniqueFloatingAlerts.push({ text: `🔥 Kartu Keluar (Exhaust): ${tek.name}`, type: 'loss' })
  }
  for (const nc of res.newConditions) {
    techniqueFloatingAlerts.push({ text: `✨ + Kondisi: ${nc.name}`, type: 'gain' })
  }
  if (emperorSplashInfo) {
    techniqueFloatingAlerts.push({ text: `👑 The Emperor: +${emperorSplashInfo.splash} Progres`, type: 'gain' })
  }
  if (run.characterId === 'CHR-08' && targetTask) {
    techniqueFloatingAlerts.push({ text: `🩺 Triase Medis (+${Math.round(calcTriageProgressBonus(targetTask.remainingBabak, targetTask.lifespanBabak || 28) * 100)}% Progres)`, type: 'gain' })
  }
  if (run.characterId === 'CHR-02' && run.phase === 'Malam') {
    techniqueFloatingAlerts.push({ text: '🌙 Sinergi Malam Nirmala (1.5x Progres & Paham)', type: 'gain' })
  }
  if (run.characterId === 'CHR-02' && run.phase === 'Siang') {
    techniqueFloatingAlerts.push({ text: '☀️ Kelesuan Siang (-10% Pemahaman)', type: 'loss' })
  }
  if (run.characterId === 'CHR-01' && run.phase === 'Malam') {
    techniqueFloatingAlerts.push({ text: '🌙 Kelelahan Malam (+1 Biaya Energi)', type: 'loss' })
  }
  if (run.characterId === 'CHR-03' && tek.progress >= 10) {
    techniqueFloatingAlerts.push({ text: '🎨 Karya Celyn (+10% Pemahaman)', type: 'gain' })
  }
  if (run.characterId === 'CHR-03' && tek.progress > 10) {
    techniqueFloatingAlerts.push({ text: '💎 Perfeksionis Celyn (+1 Stres)', type: 'stress' })
  }
  if (run.characterId === 'CHR-03' && targetTask?.scale === 'Tugas Akhir') {
    techniqueFloatingAlerts.push({ text: '📝 Keraguan Skripsi Celyn (-5% Progres)', type: 'loss' })
  }
  if (run.characterId === 'CHR-05' && tek.understanding === 0) {
    techniqueFloatingAlerts.push({ text: '📖 Reflective Learner (-20% Progres)', type: 'loss' })
  }
  if (run.activeConditions?.some((c) => c.key === 'theZone')) {
    techniqueFloatingAlerts.push({ text: '🔥 The Zone: +5 Progres & Hemat Energi', type: 'gain' })
    if (run.characterId === 'CHR-06') {
      techniqueFloatingAlerts.push({ text: '📐 Deep Architect: +30% Progres The Zone', type: 'gain' })
    }
  }
  if (res.fabianSideHustleResult) {
    const f = res.fabianSideHustleResult
    if (f.type === 'ENERGY') techniqueFloatingAlerts.push({ text: '💼 Side Hustle: +3 Energi', type: 'gain' })
    else if (f.type === 'JOY') techniqueFloatingAlerts.push(f.amount < 0 ? { text: '💼 Side Hustle: -1 Joy (Molor)', type: 'loss' } : { text: '💼 Side Hustle: +3 Joy', type: 'gain' })
    else if (f.type === 'STRESS') techniqueFloatingAlerts.push({ text: '💼 Side Hustle: -3 Stres', type: 'gain' })
    else if (f.type === 'UNDERSTANDING') techniqueFloatingAlerts.push({ text: '💼 Side Hustle: +6 Pemahaman', type: 'gain' })
    else if (f.type === 'PROGRESS') techniqueFloatingAlerts.push({ text: '💼 Side Hustle: +10 Progres', type: 'gain' })
  }
  const activeBurdenForAlert = calcMentalBurden(run.activeTasks ?? [], run.activeConditions, run.pinnedTaskIds, undefined, undefined, run.characterId)
  if (activeBurdenForAlert > MENTAL_BURDEN_THRESHOLD && run.characterId !== 'CHR-11' && tek.progress > 0 && !isFallacyCard(techniqueId)) {
    const burdenPenaltyPct = Math.round(Math.min(MENTAL_BURDEN_PENALTY_CAP, (activeBurdenForAlert - MENTAL_BURDEN_THRESHOLD) * MENTAL_BURDEN_PENALTY_PER_POINT) * 100)
    if (burdenPenaltyPct > 0) {
      techniqueFloatingAlerts.push({ text: `🧠 Beban Mental > 6 (-${burdenPenaltyPct}% Progres)`, type: 'loss' })
    }
  }
  if (piaCardFischerTriggered) {
    techniqueFloatingAlerts.push({ text: '🧪 Fischer: +15% Splash Meja (+1 Stres)', type: 'gain' })
  }
  if (piaCardGrignardCourse) {
    techniqueFloatingAlerts.push({ text: '🧪 Grignard: +1 Cari Ide & +20 Pemahaman', type: 'gain' })
  }
  if (newlyLockedNindyaTask) {
    techniqueFloatingAlerts.push({ text: '📐 Tertahan di 70% (Perlu ACC Dosen)', type: 'info' })
  }
  if (nindyaEasyCheckpointPct !== null) {
    specialEffects.push(`📐 Resilient Builder: Asistensi tahap ${nindyaEasyCheckpointPct}% selesai (Auto-ACC babak berikutnya)`)
    techniqueFloatingAlerts.push({ text: `📐 Asistensi Tahap ${nindyaEasyCheckpointPct}% Tuntas (Auto-ACC!)`, type: 'info' })
  }
  if (run.characterId === 'CHR-24') {
    const pinnedCount = (run.pinnedTaskIds ?? []).filter((id) =>
      run.activeTasks?.some((t) => t.id === id && t.status === 'ACTIVE')
    ).length
    if (!isFreeEnergy && pinnedCount < 2) {
      specialEffects.push('📐 Resilient Builder: Meja < 2 tugas (+2 Biaya Energi)')
      techniqueFloatingAlerts.push({ text: '📐 Meja Sepi (+2 Biaya Energi)', type: 'loss' })
    }
    if (res.progressGain > 0) {
      const uncollected = calcNindyaEasyUncollectedBonus(run.activeTasks)
      if (uncollected > 0) {
        specialEffects.push(`📐 Resilient Builder: +${uncollected} Progres dari tugas aktif belum dikumpul`)
      }
    }
  }
  if (run.characterId === 'CHR-22') {
    if (targetTask && (targetTask.scale === 'Besar' || targetTask.scale === 'Tugas Akhir')) {
      specialEffects.push('🧘 Mindfulness: Efisiensi tugas Besar/Tugas Akhir -20%')
    }
    if (tek.stress > 3 && res.nextStress - run.stats.stress === 3) {
      specialEffects.push('🧘 Mindfulness: Stres berlebih (>+3) dikonversi ke Energi & Joy!')
      techniqueFloatingAlerts.push({ text: '🧘 Mindfulness: Stres Berlebih Dikonversi!', type: 'gain' })
    }
  }
  if (run.characterId === 'CHR-23' && tek.understanding > 0) {
    specialEffects.push('🤖 Friendly Companion: Perolehan Pemahaman -30%')
  }
  if (targetTask && updatedTasks.find((t) => t.id === targetTask.id)?.status === 'COMPLETED') {
    techniqueFloatingAlerts.push({ text: '🎉 Tugas Rampung (100%)', type: 'gain' })
  }

  let effectiveEnergy = run.stats.energy
  let nextReserve = run.energyReserve ?? 0
  const reqCost = Math.abs(res.energyCost)

  if ((run.carpeDiemCyclesLeft ?? 0) > 0) {
    effectiveEnergy = 10
  } else if ((run.characterId === 'CHR-07' || run.characterId === 'CHR-12' || run.characterId === 'CHR-15') && nextReserve > 0 && res.energyCost < 0) {
    const hRes = consumeEnergyHierarchical(reqCost, effectiveEnergy, nextReserve)
    effectiveEnergy = hRes.energy
    nextReserve = hRes.reserve
  } else if (res.energyCost !== 0) {
    effectiveEnergy = clampStat(effectiveEnergy + res.energyCost)
  }

  const joyShield = applyJoyReserveProtection(run.stats.joy, res.nextJoy, run.joyReserve ?? 0)
  const finalJoy = joyShield.nextJoy
  const nextJoyReserve = joyShield.nextJoyReserve

  let nextDevilStacks = run.devilStacks ?? 0
  if (
    run.characterId === 'CHR-09' &&
    !options?.skipDevilStack &&
    techniqueId !== 'TEK_38' &&
    (run.carpeDiemCyclesLeft ?? 0) <= 0 &&
    (run.judgementCyclesLeft ?? 0) <= 0
  ) {
    nextDevilStacks += 1
  }

  const nextScaleLockActive = run.characterId === 'CHR-11' ? isNindyaScaleLocked(updatedTasks) : run.scaleLockActive
  const nextLeChatelierExtinguished = run.characterId === 'CHR-12' && (run.piaActiveReaction === 'leChatelierEquilibrium' || run.piaActiveReaction === 'leChatelierDynamicEquilibrium') && finalStress >= 8

  const decisionTimeMs = run.decisionStartedAt ? Math.max(100, Date.now() - run.decisionStartedAt) : undefined
  const logEntry = {
    id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`, cycle: run.cycle, phase: run.phase, type: 'CARD' as const, techniqueId,
    title: `Mainkan: ${tek.name}`, description: desc, decisionTimeMs,
    deltaStats: { energy: effectiveEnergy - run.stats.energy, joy: res.nextJoy - run.stats.joy, stress: finalStress - run.stats.stress },
    deltaProgress: deltaProgress.length > 0 ? deltaProgress : undefined,
    deltaUnderstanding: deltaUnderstanding.length > 0 ? deltaUnderstanding : undefined,
    specialEffects: specialEffects.length > 0 ? specialEffects : undefined,
  }

  const nextModalQueue = newlyLockedNindyaTask
    ? ((run.modalQueue ?? []).includes('LECTURER_ASSISTANCE')
      ? (run.modalQueue ?? [])
      : [...(run.modalQueue ?? []), 'LECTURER_ASSISTANCE' as const])
    : run.modalQueue

  const rawNextRun: ActiveRunState = {
    ...v2Run,
    stats: { energy: effectiveEnergy, joy: finalJoy, stress: finalStress },
    energyReserve: nextReserve,
    joyReserve: nextJoyReserve,
    rerollsLeft: (v2Run.rerollsLeft ?? 0) + piaGrignardRerolls,
    devilStacks: nextDevilStacks,
    scaleLockActive: nextScaleLockActive,
    isLeChatelierExtinguished: nextLeChatelierExtinguished,
    activeTasks: updatedTasks,
    activeOptionalTasks: nextActiveOptionalTasks,
    endgamePhase: nextEndgamePhase,
    pinnedTaskIds: nextPinnedIds,
    courseUnderstanding: nextUnderstanding,
    activeConditions: combinedConditions,
    modalQueue: nextModalQueue,
    selectedTaskId: newlyLockedNindyaTask
      ? newlyLockedNindyaTask.id
      : run.characterId === 'CHR-10'
        ? (nextPinnedIds[0] ?? null)
        : (res.chunkedTasks && run.selectedTaskId === targetTask?.id ? res.chunkedTasks[0].id : run.selectedTaskId),
    hand: (() => {
      if (options?.skipHandRemoval) return run.hand
      const nextHand = [...run.hand]
      if (options?.handIndex !== undefined && options.handIndex !== null && options.handIndex >= 0 && options.handIndex < nextHand.length) {
        nextHand.splice(options.handIndex, 1)
        return nextHand
      }
      const idx = nextHand.indexOf(techniqueId)
      if (idx >= 0) {
        nextHand.splice(idx, 1)
      } else {
        const dIdx = nextHand.indexOf('TEK_38')
        if (dIdx >= 0) nextHand.splice(dIdx, 1)
      }
      return nextHand
    })(),
    discardPile,
    exhaustPile,
    longTermMemoryPile,
    deferredReturnCards: nextDeferredReturnCards,
    isClutchSubmitted: run.isClutchSubmitted,
    lastRestResult: null,
    lastStudiedCourse: isTargetClosingStudy || !isTargetCompetitionOpt ? (res.studiedCourse ?? run.lastStudiedCourse) : run.lastStudiedCourse,
    fabianJokiUsed: run.fabianJokiUsed,
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [
      ...(v2Run.pendingFloatingAlerts ?? run.pendingFloatingAlerts ?? []),
      ...fallacyFloatingAlerts,
      ...closingStudyAlerts,
      ...techniqueFloatingAlerts,
    ],
  }

  const seruniHandledRun = applySeruniPostCardPlay(
    run,
    rawNextRun,
    targetTask?.id ?? effectiveTargetTaskId ?? null,
    res.course,
    options?.handIndex,
    !!res.skipNextPhase
  )

  const senjaHandledRun = applySenjaPostAction(run, seruniHandledRun, 'CARD', {
    playedCardId: techniqueId,
    playedHandIndex: options?.handIndex,
    effectiveEnergyCost: res.energyCost,
  })

  const finalNextRun = applyKarsaPostCardPlay(run, senjaHandledRun, {
    handMask: karsaPre.handMask,
    effectiveMask: karsaPre.effectiveMask,
    playedHandIndex: options?.handIndex,
    companionIndices: karsaPre.gluttonyAggregate?.companionIndices ?? [],
    companionCards: karsaPre.gluttonyAggregate?.companionCards ?? [],
    progressDelta: res.progressGain,
    understandingDelta: res.extraUnderstanding,
    studiedCourse: res.course,
  })

  return {
    nextRun: finalNextRun,
    skipNextPhase: !!res.skipNextPhase,
  }
}

export const applyRestToRun = (
  run: ActiveRunState,
  forcedRestId?: RestId
): { nextRun: ActiveRunState; tookSleepRest: boolean; skipNextPhase: boolean } => {
  if (run.characterId === 'CHR-11' && run.isStudioCharrette) {
    const restLog: ActionLogEntry = {
      id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      cycle: run.cycle,
      phase: run.phase,
      type: 'REST',
      title: 'Istirahat Sejenak di Studio',
      description: 'Nindya mengambil napas sejenak di tengah padatnya studio maket. Tidak ada kartu yang terbuang, fokus tetap terjaga.',
    }
    return {
      nextRun: {
        ...run,
        stats: { energy: 10, joy: 1, stress: 9 },
        actionHistory: [restLog, ...(run.actionHistory ?? [])],
      },
      tookSleepRest: false,
      skipNextPhase: false,
    }
  }

  const isTimeBlocking = run.activeConditions?.some((c) => c.key === 'buff_time_blocking')
  const isClosingPhase = Boolean(run.endgamePhase?.isActive && run.endgamePhase.choiceMode === 'CONTINUE')
  const hasSub50Task = run.characterId === 'CHR-24' && run.activeTasks.some(
    (t) => t.status === 'ACTIVE' && !t.isCourseStudyTask && t.targetProgress > 0 && t.progress / t.targetProgress < 0.5
  )
  const rng = createRng(run.seed + run.cycle * 50 + run.stats.energy * 7)
  const roll = rollRandomRest(
    run.phase,
    rng,
    run.characterId,
    run.stats.stress,
    isClosingPhase,
    hasSub50Task,
    run.seruniPostConcertFatigueTurns ?? 0,
    run.karsaActiveMask,
    Boolean(run.karsaIsInFinale),
    run.stats.energy,
    run.stats.joy,
    forcedRestId
  )
  const is135 = run.activeConditions?.some((c) => c.key === 'buff_135_rule')
  const isDeepSleep = run.activeConditions?.some((c) => c.key === 'buff_deep_sleep')
  let deltaEnergy = is135 ? roll.deltaEnergy * 2 : roll.deltaEnergy
  let deltaStress = roll.deltaStress
  if (isDeepSleep) {
    if (deltaEnergy > 0) deltaEnergy = Math.round(deltaEnergy * 1.5)
    if (deltaStress < 0) deltaStress = Math.round(deltaStress * 1.5)
  }
  const hasActiveTasks = run.activeTasks.some((t) => t.status === 'ACTIVE')
  if (roll.rest.id === 'IST_09' && hasActiveTasks) {
    deltaStress += 1
  }
  if (run.stats.stress >= 8 && deltaStress > -2) {
    deltaStress = -2
  }

  // Calm Noon: Terpicu jika pemain menyempatkan aksi istirahat di babak Sore setelah belajar di babak Siang (cooldown 1 cycle)
  const isCalmNoonCooling = run.activeConditions?.some((c) => c.key === 'calm_noon_cooldown')
  const studiedAtSiang = !isCalmNoonCooling && run.phase === 'Sore' && (run.actionHistory ?? []).some(
    (a) => a.cycle === run.cycle && a.phase === 'Siang' && (
      a.type === 'LECTURE' ||
      (a.type === 'CARD' && (
        (a.deltaUnderstanding && a.deltaUnderstanding.length > 0) ||
        (a.deltaProgress && a.deltaProgress.length > 0)
      ))
    )
  )

  let deltaJoy = roll.deltaJoy
  if (studiedAtSiang) {
    deltaStress = -3
    deltaJoy = Math.max(2, roll.deltaJoy + 2)
  }

  const isTaskFreeze = run.activeConditions?.some((c) => c.key === 'taskFreeze')
  if (isTaskFreeze && deltaJoy > 0) deltaJoy = Math.max(2, Math.floor(deltaJoy * 0.75))

  const evtRest = applyEventRestModifiers(run.activeConditions, { deltaJoy, deltaStress })
  deltaJoy = evtRest.deltaJoy
  deltaStress = evtRest.deltaStress

  if (run.characterId === 'CHR-08') {
    const mRest = calcMahikaRestRecovery(deltaEnergy, deltaJoy, run.criticalStacks ?? 0)
    deltaEnergy = mRest.energy
    deltaJoy = mRest.joy
  }
  if (run.characterId === 'CHR-12') {
    if (run.piaActiveReaction === 'hydroxideFlocculation') {
      deltaEnergy = Math.round(deltaEnergy * 2)
      deltaJoy = Math.round(deltaJoy * 2)
      deltaStress = Math.min(deltaStress - 3, -3)
    } else if (run.piaActiveReaction === 'phosphateBufferedSaline') {
      deltaEnergy = Math.round(deltaEnergy * 1.5)
      deltaJoy = Math.round(deltaJoy * 1.5)
    }
  }

  if (isTimeBlocking) {
    if (deltaEnergy > 0) deltaEnergy = Math.max(1, Math.round(deltaEnergy * 0.75))
    if (deltaJoy > 0) deltaJoy = Math.round(deltaJoy * 0.75)
    if (deltaStress < 0) deltaStress = Math.round(deltaStress * 0.75)
  }

  const mbtiRest = resolveRestMbtiAffinity(
    run.characterId,
    roll.rest.id,
    clampStat(run.stats.joy + deltaJoy),
    clampStat(run.stats.stress + deltaStress)
  )
  deltaJoy += mbtiRest.deltaJoy
  deltaStress += mbtiRest.deltaStress

  let bhumiRestConvNote = ''
  if (run.characterId === 'CHR-22') {
    deltaJoy = applyBhumiMindfulnessJoyModifier(deltaJoy)
    if (deltaStress > 3) {
      const conv = applyBhumiMindfulnessStressCap(deltaStress, run.stats.energy + deltaEnergy, run.stats.joy + deltaJoy)
      deltaStress = conv.cappedStressDelta
      deltaEnergy += conv.bonusEnergy
      deltaJoy += conv.bonusJoy
      bhumiRestConvNote = `🧘 Mindfulness: Stres Diredam (+${conv.bonusEnergy}⚡, +${conv.bonusJoy}😊)`
    }
  }

  const nextJoy = roll.rest.id === 'IST_06' && run.stats.joy < 5 && !isTimeBlocking
    ? (isTaskFreeze ? Math.min(8, run.stats.joy + Math.max(2, Math.floor((8 - run.stats.joy) * 0.75))) : 8)
    : clampStat(run.stats.joy + deltaJoy)

  const activeCourses = Array.from(new Set(run.activeTasks.map((t) => t.course)))
  const nextUnderstanding = { ...run.courseUnderstanding }
  let restUndAmount = 0
  let restUndCourse = ''
  let prevUnd = 0
  const isRadenNongkrong = run.characterId === 'CHR-01' && (roll.rest.id === 'IST_06' || roll.rest.id === 'IST_07')
  if ((roll.rest.understanding > 0 || isRadenNongkrong) && activeCourses.length > 0) {
    const targetCourse = activeCourses[Math.floor(rng() * activeCourses.length)]
    const curUnd = nextUnderstanding[targetCourse] ?? 0
    const bonus = roll.rest.id === 'IST_04' && curUnd < 40 ? 5 : 0
    let restUnd = roll.rest.understanding + bonus
    if (run.characterId === 'CHR-05' && restUnd > 0) restUnd = Math.round(restUnd * 2.5)
    if (run.characterId === 'CHR-23' && restUnd > 0) restUnd = Math.round(restUnd * 0.7)
    if (isRadenNongkrong) restUnd += 7
    nextUnderstanding[targetCourse] = Math.min(getCourseUnderstandingCap(run.characterId, targetCourse), curUnd + restUnd)
    restUndAmount = restUnd
    restUndCourse = targetCourse
    prevUnd = curUnd
  }

  let restConditions = [...(run.activeConditions ?? [])]
  if (is135) restConditions = restConditions.filter((c) => c.key !== 'buff_135_rule')
  const setRestCond = (key: string, name: string, durationTurns: number) => {
    const idx = restConditions.findIndex((c) => c.key === key)
    const cond = { key, name, durationTurns }
    if (idx >= 0) restConditions[idx] = cond; else restConditions.push(cond)
  }
  if (studiedAtSiang) {
    setRestCond('calmNoon', 'Calm Noon (+4 Progres Malam ke 2 Tugas)', 2)
    setRestCond('calm_noon_cooldown', 'Jeda Calm Noon (Cooldown 1 Hari)', 5)
  }
  if (roll.rest.id === 'IST_02' && run.phase === 'Malam') setRestCond('buff_deep_sleep', 'Tidur Nyenyak (Pemulihan 1.5x)', 5)
  if (roll.rest.id === 'IST_08') setRestCond('buff_novel_reading', 'Membaca Novel (+10% Paham)', 2)
  if (roll.rest.id === 'IST_13' && (run.phase === 'Pagi' || run.phase === 'Sore')) setRestCond('exercise_snack_focus', 'Fokus Olahraga (+10% Progres)', 2)
  if (roll.rest.id === 'IST_05') setRestCond('debuff_doomscrolling', 'Doomscrolling (-20% Paham)', 3)
  if (roll.rest.id === 'IST_07') setRestCond('debuff_late_hangout', 'Nongkrong Kemaleman (Biaya Energi 2x)', 2)
  if (roll.rest.id === 'IST_10') setRestCond('debuff_binge_watch', 'Binge Watch (Biaya Energi +1)', 2)
  if (roll.rest.id === 'IST_11') setRestCond('debuff_food_coma', 'Food Coma (-10% Progres)', 2)
  const urgentTasksCount = run.activeTasks.filter((t) => t.status === 'ACTIVE' && t.remainingBabak <= 4).length
  if (nextJoy >= 2 && urgentTasksCount <= 3) restConditions = restConditions.filter((c) => c.key !== 'taskFreeze')

  let finalRestStress = restConditions.some((c) => c.key === 'buff_premortem') ? 9 : clampStat(run.stats.stress + deltaStress)
  if (run.characterId === 'CHR-12' && run.piaActiveReaction === 'phosphateBufferedSaline') finalRestStress = Math.min(5, finalRestStress)
  if (nextJoy >= 7 && finalRestStress <= 4) {
    setRestCond('theZone', 'The Zone (+5 Progres, -1 Biaya Energi)', run.characterId === 'CHR-06' ? 3 : 2)
  } else {
    restConditions = restConditions.filter((c) => c.key !== 'theZone')
  }

  const specialEffects: string[] = []
  const restEffects: [boolean, string][] = [
    [isTaskFreeze, 'Task Freeze: Pemulihan Joy dari istirahat menjadi 75% (min +2)'],
    [isTimeBlocking, 'Time Blocking: Efisiensi pemulihan istirahat berkurang 25% (75% normal)'],
    [studiedAtSiang, 'Calm Noon: Istirahat di babak Sore meredam -3 Stres dan memulihkan +2 Joy! Bonus +4 Progres aktif di babak Malam.'],
    [is135, 'Metode 1-3-5: Pemulihan energi digandakan 2x (Buff dikonsumsi)'],
    [isDeepSleep, 'Tidur Nyenyak: Efek pemulihan dikalikan 1.5x lipat'],
    [roll.rest.id === 'IST_02' && run.phase === 'Malam', '+ Kondisi: Tidur Nyenyak (Pemulihan 1.5x selama 5 babak)'],
    [roll.rest.id === 'IST_08', '+ Kondisi: Membaca Novel (+10% Pemahaman selama 2 babak)'],
    [roll.rest.id === 'IST_13' && (run.phase === 'Pagi' || run.phase === 'Sore'), 'Olahraga Ringan: Aliran darah segar meningkatkan +10% Progres belajar babak berikutnya'],
    [roll.rest.id === 'IST_05', 'Doomscrolling: Efektivitas pemahaman belajar berkurang -20% selama 2 babak'],
    [roll.rest.id === 'IST_07', 'Nongkrong Kemaleman: Konsumsi energi aksi belajar babak berikutnya jadi 2x lipat'],
    [roll.rest.id === 'IST_09' && hasActiveTasks, 'Guilt Trip: Memikirkan tugas aktif menambah +1 Stres ekstra'],
    [roll.rest.id === 'IST_10', 'Binge Watch Maraton: Konsumsi energi aksi belajar babak berikutnya bertambah +1⚡'],
    [roll.rest.id === 'IST_11', 'Food Coma: Kantuk berat menurunkan efisiensi progres belajar babak berikutnya -10%'],
    [roll.rest.id === 'IST_12', 'Prokrastinasi Produktif: Energi habis terkuras untuk beres-beres kamar'],
    [roll.tookSleepRest, 'Tidur Cukup: Terhindar dari penalti Begadang saat malam'],
    [roll.skipNextPhase, 'Tidur Pulas: Melewati 1 babak berikutnya'],
    [run.characterId === 'CHR-05', 'Fokus Akademik Divan: Istirahat memberi +2 Energi dan +150% efisiensi pemahaman'],
    [isRadenNongkrong, 'Rehat Nongkrong Raden: Bonus +7 Pemahaman & +2 Joy sosial'],
    [run.characterId === 'CHR-02' && run.phase === 'Pagi', 'Kelelahan Pagi Nirmala: Pemulihan energi pagi -50%'],
    [run.characterId === 'CHR-06' && roll.rest.id === 'IST_06', 'Deep Architect Sheva: Nongkrong menguras -1 Energi bukannya memulihkan'],
    [run.characterId === 'CHR-06' && roll.rest.id === 'IST_03', 'Deep Architect Sheva: Tidur lelap kebablasan memulihkan +3 Joy'],
    [run.characterId === 'CHR-08' && (run.criticalStacks ?? 0) >= MAHIKA_CRITICAL_MAX_STACKS, 'Spaced Out Mahika: Kelelahan biologis ekstrem membuat rehat tidak memulihkan apa pun.'],
    [run.characterId === 'CHR-12' && run.piaActiveReaction === 'hydroxideFlocculation', 'Hydroxide Flocculation: Pemulihan istirahat 2x lipat dan -3 Stres ekstra'],
    [Boolean(bhumiRestConvNote), bhumiRestConvNote],
    [Boolean(mbtiRest.label), mbtiRest.label ?? ''],
  ]
  for (const [cond, msg] of restEffects) if (cond) specialEffects.push(msg)

  const deltaUnderstanding = restUndAmount > 0 ? [{ course: restUndCourse, delta: restUndAmount, prevUnderstanding: prevUnd, newUnderstanding: nextUnderstanding[restUndCourse] ?? prevUnd + restUndAmount }] : []
  const restResult = {
    id: roll.rest.id, name: roll.rest.name, valence: roll.rest.valence, energy: deltaEnergy, joy: deltaJoy, stress: deltaStress,
    description: roll.bonusNote ? `${roll.rest.description} (${roll.bonusNote})` : roll.rest.description,
    understandingBonus: restUndAmount > 0 ? { course: restUndCourse, amount: restUndAmount } : undefined,
    conditionAdded: studiedAtSiang ? 'Calm Noon (+4 Progres Malam)' : roll.rest.id === 'IST_02' && run.phase === 'Malam' ? 'Tidur Nyenyak (1.5x pemulihan)' : roll.rest.id === 'IST_08' ? 'Membaca Novel (+10% Paham)' : roll.rest.id === 'IST_13' && (run.phase === 'Pagi' || run.phase === 'Sore') ? 'Fokus Olahraga (+10% Progres)' : undefined,
    specialEffects: specialEffects.length > 0 ? specialEffects : undefined,
  }
  const decisionTimeMs = run.decisionStartedAt ? Math.max(100, Date.now() - run.decisionStartedAt) : undefined
  const logEntry = {
    id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`, cycle: run.cycle, phase: run.phase, type: 'REST' as const,
    title: `Istirahat: ${roll.rest.name}`, description: roll.bonusNote ? `${roll.rest.description} — ${roll.bonusNote}` : roll.rest.description,
    decisionTimeMs, deltaStats: { energy: deltaEnergy, joy: deltaJoy, stress: deltaStress },
    deltaUnderstanding: deltaUnderstanding.length > 0 ? deltaUnderstanding : undefined,
    specialEffects: specialEffects.length > 0 ? specialEffects : undefined,
  }

  let nextRestStats = run.characterId === 'CHR-07' && run.isOverwhelmed
    ? applyOverwhelmedStatClamps({ energy: clampStat(run.stats.energy + deltaEnergy), joy: nextJoy, stress: finalRestStress })
    : { energy: clampStat(run.stats.energy + deltaEnergy), joy: nextJoy, stress: finalRestStress }

  if (run.characterId === 'CHR-11' && ([5, 9, 13].includes(run.cycle) || run.isStudioHangover)) {
    nextRestStats = {
      energy: Math.min(5, nextRestStats.energy),
      joy: Math.min(5, nextRestStats.joy),
      stress: Math.max(5, nextRestStats.stress),
    }
  }

  const restFloatingAlerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
  let nextSeruniOverchargeJoy = run.seruniOverchargeJoy ?? 0
  if (run.characterId === 'CHR-13' && nextRestStats.joy < run.stats.joy && nextSeruniOverchargeJoy > 0) {
    const joyShield = consumeJoyWithOvercharge(run.stats.joy, nextSeruniOverchargeJoy, nextRestStats.joy - run.stats.joy)
    nextRestStats = { ...nextRestStats, joy: joyShield.nextJoy }
    nextSeruniOverchargeJoy = joyShield.nextOverchargeJoy
    if (joyShield.absorbedByOvercharge > 0) {
      restFloatingAlerts.push({
        text: `🛡️ Cadangan Joy menahan -${joyShield.absorbedByOvercharge} Joy`,
        type: 'info',
      })
    }
  }
  if (bhumiRestConvNote) {
    restFloatingAlerts.push({ text: bhumiRestConvNote, type: 'gain' })
  }
  if (mbtiRest.label) {
    restFloatingAlerts.push({ text: mbtiRest.label, type: 'gain' })
  }
  if (restUndAmount > 0) {
    restFloatingAlerts.push({ text: `+${restUndAmount} Pemahaman (${restUndCourse})`, type: 'gain' })
  }
  if (studiedAtSiang) {
    restFloatingAlerts.push({ text: '✨ Calm Noon (+4 Progres Malam)', type: 'gain' })
  }
  if (roll.rest.id === 'IST_02' && run.phase === 'Malam') {
    restFloatingAlerts.push({ text: '😴 Tidur Nyenyak (Pemulihan 1.5x)', type: 'gain' })
  }
  if (roll.rest.id === 'IST_08') {
    restFloatingAlerts.push({ text: '📖 Membaca Novel (+10% Pemahaman)', type: 'gain' })
  }
  if (roll.rest.id === 'IST_13' && (run.phase === 'Pagi' || run.phase === 'Sore')) {
    restFloatingAlerts.push({ text: '🏃 Fokus Olahraga (+10% Progres)', type: 'gain' })
  }
  if (roll.rest.id === 'IST_05') {
    restFloatingAlerts.push({ text: '📱 Doomscrolling (-20% Pemahaman)', type: 'loss' })
  }
  if (roll.rest.id === 'IST_07') {
    restFloatingAlerts.push({ text: '☕ Nongkrong Kemaleman (Biaya Energi 2x)', type: 'loss' })
  }
  if (roll.rest.id === 'IST_10') {
    restFloatingAlerts.push({ text: '📺 Binge Watch (+1 Biaya Energi)', type: 'loss' })
  }
  if (roll.rest.id === 'IST_11') {
    restFloatingAlerts.push({ text: '🍔 Food Coma (-10% Progres)', type: 'loss' })
  }
  if (roll.skipNextPhase) {
    restFloatingAlerts.push({ text: '💤 Tidur Pulas (Lewati 1 Babak)', type: 'info' })
  }

  const rawRestReturnRun: ActiveRunState = {
    ...run,
    fabianRestsThisCycle: run.characterId === 'CHR-04' ? (run.fabianRestsThisCycle ?? 0) + 1 : run.fabianRestsThisCycle,
    stats: nextRestStats,
    courseUnderstanding: nextUnderstanding,
    activeConditions: restConditions,
    isLeChatelierExtinguished: run.characterId === 'CHR-12' && (run.piaActiveReaction === 'leChatelierEquilibrium' || run.piaActiveReaction === 'leChatelierDynamicEquilibrium') && finalRestStress >= 8,
    ...(run.characterId === 'CHR-13' ? { seruniOverchargeJoy: nextSeruniOverchargeJoy } : {}),
    lastRestResult: restResult,
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [
      ...(run.pendingFloatingAlerts ?? []),
      ...restFloatingAlerts,
    ],
  }

  const senjaRestRun = run.characterId === 'CHR-14' ? applySenjaPostAction(run, rawRestReturnRun, 'REST') : rawRestReturnRun
  return {
    nextRun: applyKarsaRestOrLecture(run, senjaRestRun, 'REST', restUndAmount),
    tookSleepRest: roll.tookSleepRest,
    skipNextPhase: roll.skipNextPhase,
  }
}

export const decrementTasksCountdown = (
  tasks: TaskRunState[],
  step: number = 1,
  semesterRemaining?: number,
  currentCycle?: number,
  currentPhase?: Phase
): TaskRunState[] => {
  return tasks.map((t) => {
    if (t.status !== 'ACTIVE' || t.isCourseStudyTask) return t
    let remaining = Math.max(0, t.remainingBabak - step)
    if (t.hardDeadlineCycle && currentCycle !== undefined && currentPhase !== undefined) {
      remaining = calcHardDeadlineRemainingBabak(
        currentCycle,
        currentPhase,
        t.hardDeadlineCycle,
        t.hardDeadlinePhase ?? 'Malam'
      )
    } else if (semesterRemaining !== undefined && !t.isOptionalTask && !t.hardDeadlineCycle) {
      remaining = t.scale === 'Tugas Akhir' ? semesterRemaining : Math.min(remaining, semesterRemaining)
    }
    const unstarted = t.progress === 0 ? (t.unstartedBabakCount ?? 0) + step : (t.unstartedBabakCount ?? 0)
    if (remaining <= 0) {
      if (t.progress >= t.targetProgress && (!t.isOptionalTask || t.optionalCategory !== 'Perlombaan' || (t.optionalUnderstanding ?? 0) >= t.targetUnderstanding)) {
        return { ...t, remainingBabak: 0, status: 'COMPLETED' as const, submittedProgress: t.progress, unstartedBabakCount: unstarted }
      }
      return { ...t, remainingBabak: 0, status: 'EXPIRED' as const, unstartedBabakCount: unstarted }
    }
    return { ...t, remainingBabak: remaining, unstartedBabakCount: unstarted }
  })
}

export const decrementConditionsCountdown = (conditions: ConditionState[], step: number = 1): ConditionState[] => {
  return (conditions ?? [])
    .map((c) => (c.durationTurns === -1 ? c : { ...c, durationTurns: c.durationTurns - step }))
    .filter((c) => c.durationTurns === -1 || c.durationTurns > 0)
}

export const evaluatePhaseConditions = (
  stats: PlayerStats,
  phase: Phase,
  tasks: TaskRunState[],
  conditions: ConditionState[],
  courseUnderstanding?: Record<CourseName, number>,
  characterId?: CharacterId
): ConditionState[] => {
  let result = [...conditions]

  // The Zone: Joy >= 7 && Stress <= 4 -> aktif (2 babak standar, 3 babak untuk Sheva CHR-06)
  if (stats.joy >= 7 && stats.stress <= 4) {
    const idx = result.findIndex((c) => c.key === 'theZone')
    const cond = {
      key: 'theZone',
      name: 'The Zone (+5 Progres, -1 Biaya Energi)',
      durationTurns: characterId === 'CHR-06' ? 3 : 2,
    }
    if (idx >= 0) result[idx] = cond; else result.push(cond)
  } else {
    result = result.filter((c) => c.key !== 'theZone')
  }

  // Adrenaline Rush: Malam & active task <= 4 babak remaining -> duration 1
  if (phase === 'Malam' && tasks.some((t) => t.status === 'ACTIVE' && t.remainingBabak <= 4)) {
    const idx = result.findIndex((c) => c.key === 'adrenalineRush')
    const cond = { key: 'adrenalineRush', name: 'Adrenaline Rush (2x Progres Malam)', durationTurns: 1 }
    if (idx >= 0) result[idx] = cond; else result.push(cond)
  }

  // Task Freeze: Joy <= 0 OR > 3 active tasks deadline <= 4 babak. Bertahan sampai Joy >= 2.
  const hasTaskFreeze = result.some((c) => c.key === 'taskFreeze')
  const urgentCount = tasks.filter((t) => t.status === 'ACTIVE' && t.remainingBabak <= 4).length
  if (hasTaskFreeze) {
    if (stats.joy >= 2 && urgentCount <= 3) result = result.filter((c) => c.key !== 'taskFreeze')
  } else if (stats.joy <= 0 || urgentCount > 3) {
    result.push({ key: 'taskFreeze', name: 'Task Freeze (Pemulihan Joy Rest 75%)', durationTurns: -1 })
  }

  // Chronic Burnout: Peringatan jika stres mencapai 10
  if (stats.stress >= 10) {
    const idx = result.findIndex((c) => c.key === 'chronicBurnout')
    const cond = { key: 'chronicBurnout' as const, name: 'Burnout Kronis (Stres 10: DO jika 3 babak)', durationTurns: 1 }
    if (idx >= 0) result[idx] = cond; else result.push(cond)
  } else {
    result = result.filter((c) => c.key !== 'chronicBurnout')
  }

  // Over-Cap Mastery: Course understanding >= 101%
  if (courseUnderstanding && Object.values(courseUnderstanding).some((v) => v >= 101)) {
    const isMax = Object.values(courseUnderstanding).some((v) => v >= 120)
    const idx = result.findIndex((c) => c.key === 'overCapMastery')
    const cond = { key: 'overCapMastery' as const, name: isMax ? 'Mastery Sempurna (Fix Nilai A)' : 'Over-Cap Mastery (Range A-/A)', durationTurns: -1 }
    if (idx >= 0) result[idx] = cond; else result.push(cond)
  } else {
    result = result.filter((c) => c.key !== 'overCapMastery')
  }

  if (stats.stress >= 8) result = result.filter((c) => c.key !== 'leChatelierEquilibrium')
  if (!result.some((c) => c.key === 'buff_interleaving')) result = result.filter((c) => c.key !== 'interleaving_switch_count')

  return result
}

