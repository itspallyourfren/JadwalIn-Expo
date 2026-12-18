import { ABSENCE_TOLERANCE } from '../data/constants'
import type {
  ActionLogEntry, ActiveRunState, CampusEventChoice, CharacterId,
  RunCommitmentPlan, RunSummary, TaskId, TaskRunState, TrainingRunBackup,
} from '../data/types'
import { calcSemesterRemainingBabak, canClutchSubmitTask, clampStat, getCourseUnderstandingCap } from '../engine/formula'
import { resolveTurnInMbtiAffinity } from '../engine/mbtiAffinity'
import {
  applyBhumiMindfulnessJoyModifier,
  applyBhumiMindfulnessStressCap,
  calcRasheedSplashProgress,
  getNindyaEasyNextCheckpointCap,
  isNindyaScaleLocked,
} from '../engine/expertMechanics'
import { createRng } from '../engine/rng'
import { calcHardDeadlineRemainingBabak, consumeJoyWithOvercharge } from '../engine/seruniMechanics'
import { parseSpecialStatus, resolveEventTargetTask } from '../engine/campusEvent'
import { checkLectureScheduled } from './gameTurn'
import { applyKarsaRestOrLecture } from './karsaActionsHelper'
import { getNextEligibleArrivalTask } from '../engine/taskSpawn'
import {
  applyOptionalTaskTurnIn,
  syncClosingTasksAfterUnderstandingChange,
  syncEndgameTrigger,
} from './taskV2ActionsHelper'

export { parseSpecialStatus, resolveEventTargetTask }

export const calcDecisionTimeMs = (run: ActiveRunState): number | undefined => {
  if (!run.decisionStartedAt) return undefined
  return Math.max(100, Date.now() - run.decisionStartedAt)
}

export const sanitizePinsAndSelected = (
  tasks: TaskRunState[],
  pinnedIds: TaskId[] = [],
  selectedId: TaskId | null,
  aiSlotTaskId?: TaskId | null,
  characterId?: string
) => {
  const activeIds = new Set(tasks.filter((t) => t.status === 'ACTIVE').map((t) => t.id))
  const maxPins = characterId === 'CHR-10' ? 1 : 3
  const cleanedPins = Array.from(new Set(pinnedIds.filter((id) => activeIds.has(id)))).slice(0, maxPins)
  let cleanedSelected = selectedId
  const cleanedAiSlot = aiSlotTaskId && activeIds.has(aiSlotTaskId) ? aiSlotTaskId : null

  if (characterId === 'CHR-10') {
    // Rasheed (CHR-10): Auto-lock Meja Manual Slot 1
    // Meja manual Slot 1 SELALU terkunci sebagai tugas aktif manual jika terisi
    cleanedSelected = cleanedPins[0] ?? null
  } else {
    if (!cleanedSelected || !cleanedPins.includes(cleanedSelected)) {
      cleanedSelected = cleanedPins[0] ?? null
    }
  }

  return { pinnedTaskIds: cleanedPins, selectedTaskId: cleanedSelected, aiSlotTaskId: cleanedAiSlot }
}

export const applySelectTask = (run: ActiveRunState, id: TaskId | null): ActiveRunState => {
  if (!id) {
    if (run.characterId === 'CHR-10' && run.pinnedTaskIds?.[0]) return run
    return { ...run, selectedTaskId: null }
  }
  // Rasheed (CHR-10): Slot AI otonom tidak boleh dipilih sebagai target pengerjaan manual
  if (run.characterId === 'CHR-10' && id === run.aiSlotTaskId) return run

  const targetTask = run.activeTasks.find((t) => t.id === id)
  if (!targetTask || targetTask.status !== 'ACTIVE') return run

  if (run.characterId === 'CHR-10') {
    return { ...run, pinnedTaskIds: [id], selectedTaskId: id }
  }

  const { pinnedTaskIds: currentPins } = sanitizePinsAndSelected(
    run.activeTasks,
    run.pinnedTaskIds,
    run.selectedTaskId,
    run.aiSlotTaskId,
    run.characterId
  )
  if (currentPins.includes(id)) {
    return { ...run, pinnedTaskIds: currentPins, selectedTaskId: id }
  }

  let nextPins: TaskId[]
  if (currentPins.length < 3) {
    nextPins = [...currentPins, id]
  } else {
    const replaceIdx = currentPins.findIndex((pid) => pid !== run.selectedTaskId)
    const slotToSwap = replaceIdx >= 0 ? replaceIdx : 2
    nextPins = [...currentPins]
    nextPins[slotToSwap] = id
  }
  return { ...run, selectedTaskId: id, pinnedTaskIds: nextPins.slice(0, 3) }
}

export const applyPinTask = (
  run: ActiveRunState,
  taskId: TaskId
): { nextRun: ActiveRunState; pinned: boolean } => {
  if (run.characterId === 'CHR-15' && run.karsaIsInFinale) return { nextRun: run, pinned: false }
  const targetTask = run.activeTasks.find((t) => t.id === taskId)
  if (!targetTask || targetTask.status !== 'ACTIVE') return { nextRun: run, pinned: false }

  const { pinnedTaskIds: currentPins } = sanitizePinsAndSelected(
    run.activeTasks,
    run.pinnedTaskIds,
    run.selectedTaskId,
    run.aiSlotTaskId,
    run.characterId
  )
  if (currentPins.includes(taskId)) return { nextRun: run, pinned: true }
  if (currentPins.length < 3) {
    const nextSelected =
      run.selectedTaskId && currentPins.includes(run.selectedTaskId) ? run.selectedTaskId : taskId
    return {
      nextRun: { ...run, pinnedTaskIds: [...currentPins, taskId], selectedTaskId: nextSelected },
      pinned: true,
    }
  }
  return {
    nextRun: {
      ...run,
      pinnedTaskIds: currentPins,
      pendingPinSwapTaskId: taskId,
      modalQueue: [...(run.modalQueue ?? []).filter((m) => m !== 'PIN_REPLACE'), 'PIN_REPLACE'],
    },
    pinned: false,
  }
}

export const applyUnpinTask = (run: ActiveRunState, taskId: TaskId): ActiveRunState => {
  if (run.characterId === 'CHR-15' && run.karsaIsInFinale) return run
  const remainingPins = (run.pinnedTaskIds ?? []).filter((id) => id !== taskId)
  const nextAiSlotTaskId = run.aiSlotTaskId === taskId ? null : (run.aiSlotTaskId ?? null)
  let nextSelectedId =
    run.selectedTaskId === taskId ? (remainingPins.length > 0 ? remainingPins[0] : null) : run.selectedTaskId
  const sanitized = sanitizePinsAndSelected(run.activeTasks, remainingPins, nextSelectedId, nextAiSlotTaskId, run.characterId)
  return { ...run, pinnedTaskIds: sanitized.pinnedTaskIds, aiSlotTaskId: sanitized.aiSlotTaskId, selectedTaskId: sanitized.selectedTaskId }
}

export const applySwapPinnedSlot = (
  run: ActiveRunState,
  indexToReplace: number,
  newTaskId: TaskId
): ActiveRunState => {
  const targetTask = run.activeTasks.find((t) => t.id === newTaskId)
  if (!targetTask || targetTask.status !== 'ACTIVE') return run

  const { pinnedTaskIds: currentPins } = sanitizePinsAndSelected(
    run.activeTasks,
    run.pinnedTaskIds,
    run.selectedTaskId
  )
  const nextPins = [...currentPins]
  if (indexToReplace >= 0 && indexToReplace < 3) nextPins[indexToReplace] = newTaskId
  else nextPins.push(newTaskId)

  return {
    ...run,
    pinnedTaskIds: nextPins.slice(0, 3),
    selectedTaskId: newTaskId,
    pendingPinSwapTaskId: null,
    modalQueue: (run.modalQueue ?? []).filter((m) => m !== 'PIN_REPLACE'),
  }
}

export const applyLectureAttendance = (
  run: ActiveRunState,
  attended: boolean
): { nextRun: ActiveRunState; isGameOver: boolean } => {
  const entryId = `act-${Date.now()}`
  const decisionTimeMs = calcDecisionTimeMs(run)
  const { course } = checkLectureScheduled(run.characterId, run.cycle, run.phase)
  const targetCourse = course ?? (run.activeTasks[0]?.course || 'Umum')

  if (attended) {
    const isSeruniFreeLecture = run.characterId === 'CHR-13' && Boolean(run.seruniIsScoreReady)
    const curUnd = run.courseUnderstanding[targetCourse] ?? 0
    const rawBonusUnd = run.characterId === 'CHR-03' ? 25 : 20
    const bonusUnd = run.characterId === 'CHR-23' ? Math.round(rawBonusUnd * 0.7) : rawBonusUnd
    const nextUnderstanding = {
      ...run.courseUnderstanding,
      [targetCourse]: Math.min(getCourseUnderstandingCap(run.characterId, targetCourse), curUnd + bonusUnd),
    }

    const hasIvyLee = !isSeruniFreeLecture && run.phase === 'Pagi' && (run.activeConditions ?? []).some((c) => c.key === 'buff_ivy_lee')
    const energyDelta = isSeruniFreeLecture ? 0 : (hasIvyLee ? -2 : -3)
    const updatedConditions = hasIvyLee
      ? (run.activeConditions ?? []).filter((c) => c.key !== 'buff_ivy_lee')
      : run.activeConditions

    const hasPremortem = (run.activeConditions ?? []).some((c) => c.key === 'buff_premortem')
    const finalStress = hasPremortem ? 9 : (isSeruniFreeLecture ? run.stats.stress : clampStat(run.stats.stress + 1))

    let nextTasks = run.activeTasks
    let ivyDeltaProg: Array<{ taskName: string; delta: number; prevProgress: number; newProgress: number; targetProgress: number }> = []
    if (hasIvyLee) {
      const targetTask =
        run.activeTasks.find((t) => t.id === run.selectedTaskId && t.status === 'ACTIVE') ??
        run.activeTasks.find((t) => t.status === 'ACTIVE')
      if (targetTask) {
        const cap =
          run.characterId === 'CHR-11' && targetTask.scale !== 'Kecil' && !targetTask.isAccApproved
            ? Math.ceil(targetTask.targetProgress * 0.70)
            : targetTask.targetProgress
        const newProgress = Math.min(cap, targetTask.progress + 6)
        const delta = newProgress - targetTask.progress
        nextTasks = run.activeTasks.map((t) =>
          t.id === targetTask.id ? { ...t, progress: newProgress } : t
        )
        if (delta > 0) {
          ivyDeltaProg = [{
            taskName: targetTask.name,
            delta,
            prevProgress: targetTask.progress,
            newProgress,
            targetProgress: targetTask.targetProgress,
          }]
        }
      }
    }

    const specialEffects: string[] = [
      isSeruniFreeLecture
        ? '🎼 Dispensasi Partitur 7/7: Kuliah gratis (0⚡, 0⚠️) & partitur tetap aman!'
        : 'Hadir terverifikasi (Absensi kuliah aman)',
    ]
    if (hasIvyLee) specialEffects.push('Diskon Ivy Lee: Hemat 1 Energi & +6 Progres')
    if (run.characterId === 'CHR-03') specialEffects.push('Bonus Celyn: +5 Paham Tambahan')
    if (run.characterId === 'CHR-23') specialEffects.push('🤖 Friendly Companion: Pemahaman kuliah -30%')

    const logEntry = {
      id: entryId,
      cycle: run.cycle,
      phase: run.phase,
      type: 'LECTURE' as const,
      title: isSeruniFreeLecture ? `Kuliah Gratis: ${targetCourse}` : `Hadir Kuliah: ${targetCourse}`,
      description: isSeruniFreeLecture
        ? `Dispensasi partitur 7/7 pada ${targetCourse} (+${bonusUnd} Paham, 0⚡, 0⚠️)`
        : `Hadir perkuliahan ${targetCourse} (+${bonusUnd} Paham, ${energyDelta}⚡, +1⚠)`,
      decisionTimeMs,
      deltaStats: { energy: energyDelta, joy: 0, stress: finalStress - run.stats.stress },
      deltaUnderstanding: [{
        course: targetCourse,
        delta: bonusUnd,
        prevUnderstanding: curUnd,
        newUnderstanding: nextUnderstanding[targetCourse] ?? curUnd + bonusUnd,
      }],
      ...(ivyDeltaProg.length > 0 ? { deltaProgress: ivyDeltaProg } : {}),
      specialEffects,
    }
    const nextPendingAlerts = isSeruniFreeLecture
      ? [...(run.pendingFloatingAlerts ?? []), { text: `🎼 Kuliah Gratis (Partitur 7/7): +${bonusUnd} Pemahaman (${targetCourse}), 0 Biaya!`, type: 'gain' as const }]
      : hasIvyLee
        ? [...(run.pendingFloatingAlerts ?? []), { text: '📋 Diskon Ivy Lee: Hemat 1 Energi & +6 Progres', type: 'gain' as const }]
        : run.pendingFloatingAlerts
    return {
      nextRun: applyKarsaRestOrLecture(
        run,
        syncClosingTasksAfterUnderstandingChange({
          ...run,
          activeTasks: nextTasks,
          stats: {
            ...run.stats,
            energy: clampStat(run.stats.energy + energyDelta),
            joy: run.stats.joy,
            stress: finalStress,
          },
          courseUnderstanding: nextUnderstanding,
          activeConditions: updatedConditions,
          lectureActive: false,
          decisionStartedAt: Date.now(),
          pendingFloatingAlerts: nextPendingAlerts,
          actionHistory: [logEntry, ...(run.actionHistory ?? [])],
        }),
        'LECTURE',
        bonusUnd
      ),
      isGameOver: false,
    }
  }

  const nextAbsence = run.absenceCount + 1
  const logEntry = {
    id: entryId,
    cycle: run.cycle,
    phase: run.phase,
    type: 'LECTURE' as const,
    title: `Bolos Kuliah: ${targetCourse}`,
    description: `Membolos sesi kuliah (${nextAbsence}/${ABSENCE_TOLERANCE} toleransi)`,
    decisionTimeMs,
    specialEffects: [`Peringatan Absensi: Bolos ke-${nextAbsence} (Batas Toleransi: ${ABSENCE_TOLERANCE})`],
  }

  if (nextAbsence > ABSENCE_TOLERANCE) {
    return {
      nextRun: {
        ...run,
        absenceCount: nextAbsence,
        lectureActive: false,
        gameState: 'STATE_GAME_OVER',
        finalEndingId: 'END_09',
        actionHistory: [logEntry, ...(run.actionHistory ?? [])],
      },
      isGameOver: true,
    }
  }

  return {
    nextRun: {
      ...run,
      absenceCount: nextAbsence,
      lectureActive: false,
      decisionStartedAt: Date.now(),
      actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    },
    isGameOver: false,
  }
}

export const checkForcedLectureSkip = (
  run: ActiveRunState,
  isTutorial: boolean
): { isForcedSkip: boolean; nextRun: ActiveRunState; isGameOver: boolean } => {
  if (isTutorial) return { isForcedSkip: false, nextRun: run, isGameOver: false }

  // 1. Mahika (CHR-08) in Code Blue cannot attend lectures
  if (run.characterId === 'CHR-08' && run.isCodeBlue) {
    const { isScheduled, course } = checkLectureScheduled(run.characterId, run.cycle, run.phase)
    if (isScheduled) {
      const targetCourse = course ?? 'Kuliah'
      const nextAbsence = (run.absenceCount ?? 0) + 1
      const logEntry: ActionLogEntry = {
        id: `act-${Date.now()}`,
        cycle: run.cycle,
        phase: run.phase,
        type: 'LECTURE',
        title: `Bolos Paksa (Code Blue): ${targetCourse}`,
        description: `Kondisi kritis Code Blue menghalangi kehadiran kuliah (${nextAbsence}/${ABSENCE_TOLERANCE} toleransi)`,
        decisionTimeMs: 0,
        specialEffects: [`Darurat Medis: Mahika kolaps (Code Blue), otomatis membolos kuliah ${targetCourse}`],
      }
      if (nextAbsence > ABSENCE_TOLERANCE) {
        return {
          isForcedSkip: true,
          nextRun: {
            ...run,
            absenceCount: nextAbsence,
            lectureActive: false,
            gameState: 'STATE_GAME_OVER',
            finalEndingId: 'END_09',
            actionHistory: [logEntry, ...(run.actionHistory ?? [])],
          },
          isGameOver: true,
        }
      }
      return {
        isForcedSkip: true,
        nextRun: {
          ...run,
          absenceCount: nextAbsence,
          lectureActive: false,
          actionHistory: [logEntry, ...(run.actionHistory ?? [])],
        },
        isGameOver: false,
      }
    }
  }

  return { isForcedSkip: false, nextRun: run, isGameOver: false }
}

export const applyAcceptArrivalTask = (run: ActiveRunState): ActiveRunState => {
  if (!run.pendingTaskArrival) return run
  const arrival = run.pendingTaskArrival
  const decisionTimeMs = calcDecisionTimeMs(run)
  const semBabak = calcSemesterRemainingBabak(run.cycle, run.phase)
  const actualRemaining = arrival.hardDeadlineCycle
    ? calcHardDeadlineRemainingBabak(run.cycle, run.phase, arrival.hardDeadlineCycle, arrival.hardDeadlinePhase ?? 'Malam')
    : arrival.scale === 'Tugas Akhir'
      ? semBabak
      : Math.min(arrival.remainingBabak, semBabak)
  const exists = run.activeTasks.some((t) => t.id === arrival.id)
  const tasks = exists
    ? run.activeTasks.map((t) =>
        t.id === arrival.id
          ? {
              ...t,
              status: 'ACTIVE' as const,
              remainingBabak: run.isExpoMode ? arrival.remainingBabak : actualRemaining,
            }
          : t
      )
    : [...run.activeTasks, { ...arrival, status: 'ACTIVE' as const }]
  const logEntry = {
    id: `act-${Date.now()}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'TASK' as const,
    title: `Tugas Masuk: ${arrival.name}`,
    description: `Menerima tugas kuliah resmi dari dosen pengampu: ${arrival.course} (Skala: ${arrival.scale})`,
    decisionTimeMs,
    specialEffects: [
      `Mata Kuliah: ${arrival.course}`,
      `Skala: ${arrival.scale}`,
      `Target: ${arrival.targetProgress} Progres`,
      `Tenggat Waktu: ${actualRemaining} Babak`,
    ],
  }
  const followUpArrival = run.isExpoMode
    ? null
    : run.cycle <= 13
    ? getNextEligibleArrivalTask(tasks, run.characterId, run.cycle)
    : null
  const isBhumiEasy = run.characterId === 'CHR-22'
  const validPins = (run.pinnedTaskIds ?? []).filter((pid) => tasks.some((t) => t.id === pid && t.status === 'ACTIVE'))
  const nextSelectedId = run.selectedTaskId && validPins.includes(run.selectedTaskId) ? run.selectedTaskId : (validPins[0] ?? null)
  return {
    ...run,
    stats: isBhumiEasy ? { ...run.stats, stress: clampStat(run.stats.stress + 1) } : run.stats,
    activeTasks: tasks,
    selectedTaskId: nextSelectedId,
    pendingTaskArrival: followUpArrival,
    decisionStartedAt: Date.now(),
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: isBhumiEasy
      ? [...(run.pendingFloatingAlerts ?? []), { text: '🧘 Beban Tugas Baru: +1 Stres', type: 'stress' as const }]
      : run.pendingFloatingAlerts,
  }
}

export const applyTurnInTask = (run: ActiveRunState, taskId: TaskId): ActiveRunState => {
  const target = run.activeTasks.find((t) => t.id === taskId)
  if (!target) return run
  if (target.isOptionalTask) {
    return applyOptionalTaskTurnIn(run, target)
  }

  const decisionTimeMs = calcDecisionTimeMs(run)
  const isTA = target.scale === 'Tugas Akhir'
  // Tugas Akhir HANYA bisa dikumpulkan manual jika 100% tuntas.
  // Mekanik 85% HANYA bisa terjadi via kartu SKS/Exhaust saat dimainkan.
  const isReady = target.progress >= target.targetProgress
  if (isTA && !isReady) return run
  if (target.requiresScoreExplosion && !target.isScoreExplosionMet) return run
  if (target.requiresFinalPerformance && !target.isFinalPerformanceMet) return run

  // Nindya (CHR-11): Tugas studio non-kecil wajib lolos Asistensi Dosen (ACC) sebelum dikumpulkan
  if (run.characterId === 'CHR-11' && target.scale !== 'Kecil' && !target.isAccApproved) {
    return run
  }

  const curUnd = run.courseUnderstanding[target.course] ?? 0
  let tasks = run.activeTasks.map((t) => {
    if (t.id !== taskId) return t
    if (isReady) {
      const isCelynOvercap = run.characterId === 'CHR-03' && (t.progress >= 120 || (t.targetProgress > 0 && t.progress / t.targetProgress >= 1.2))
      return {
        ...t,
        status: 'COMPLETED' as const,
        submittedProgress: t.progress,
        submittedUnderstanding: curUnd,
        isSubmittedInvalid: false,
        finalGrade: isCelynOvercap ? ('A' as const) : t.finalGrade,
      }
    } else {
      return {
        ...t,
        status: 'DROPPED' as const,
        submittedProgress: t.progress,
        submittedUnderstanding: curUnd,
        isSubmittedInvalid: true,
      }
    }
  })

  const specialEffects: string[] = [
    isReady
      ? 'Status: DITERIMA / RAMPUNG (Tersimpan untuk evaluasi IPK semester)'
      : 'Status: DITOLAK / INVALID (Tugas dikumpulkan sebelum rampung)',
  ]

  const turnInAlerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
  if (isReady) {
    turnInAlerts.push({ text: `🎉 Tugas Selesai: ${target.name}`, type: 'gain' })
  } else {
    turnInAlerts.push({ text: '⚠️ Tugas Ditolak (Belum Rampung)', type: 'loss' })
  }

  // Rasheed (CHR-10): Tugas yang tuntas menyumbangkan Splash Progress (+10%~15%) ke tugas induknya
  if (isReady && run.characterId === 'CHR-10' && target.parentId) {
    const pIdx = tasks.findIndex((t) => t.id === target.parentId)
    if (pIdx >= 0) {
      const parent = tasks[pIdx]
      const rng = createRng(run.seed + run.cycle * 83 + target.progress)
      const splash = calcRasheedSplashProgress(parent.targetProgress, rng)
      tasks[pIdx] = {
        ...parent,
        progress: Math.min(parent.targetProgress, parent.progress + splash),
      }
      specialEffects.push(`🌊 Splash Progress: +${splash} Progres ke tugas induk (${parent.name})!`)
      turnInAlerts.push({ text: `🌊 Splash Progres: +${splash} (${parent.name})`, type: 'gain' })
    }
  }

  let nextRerolls = run.rerollsLeft ?? 0
  let nextEnergy = run.stats.energy
  let nextJoy = run.stats.joy
  let nextStress = run.stats.stress
  let nextUnderstanding = { ...(run.courseUnderstanding ?? {}) }

  if (isReady && run.characterId === 'CHR-24') {
    nextEnergy = clampStat(nextEnergy + 1)
    specialEffects.push('⚡ Resilient Builder: Mengumpulkan tugas memulihkan +1 Energi')
    turnInAlerts.push({ text: '⚡ Resilient Builder: +1 Energi', type: 'gain' })
  }

  if (isReady) {
    const mbtiTurnIn = resolveTurnInMbtiAffinity(run.characterId, target.remainingBabak, false)
    if (mbtiTurnIn.label) {
      const mbtiJoy = run.characterId === 'CHR-22' ? applyBhumiMindfulnessJoyModifier(mbtiTurnIn.deltaJoy) : mbtiTurnIn.deltaJoy
      nextJoy = clampStat(nextJoy + mbtiJoy)
      nextStress = clampStat(nextStress + mbtiTurnIn.deltaStress)
      specialEffects.push(mbtiTurnIn.label)
      turnInAlerts.push({ text: mbtiTurnIn.label, type: 'gain' })
    }
  }

  // Pia (CHR-12): Fischer Esterification (+40% splash to other desk tasks + 1 stress, max 1x per phase; skip if card completion already splashed)
  if (isReady && run.characterId === 'CHR-12' && run.piaActiveReaction === 'fischerEsterification') {
    const alreadySplashedThisTask = (run.actionHistory ?? []).some(
      (a) => a.type === 'CARD' && a.deltaProgress?.some((d) => d.taskName === target.name && d.newProgress >= target.targetProgress)
    )
    if (!alreadySplashedThisTask) {
      const pinnedDesk = run.pinnedTaskIds ?? []
      tasks = tasks.map((t) => {
        if (t.id !== taskId && t.status === 'ACTIVE' && pinnedDesk.includes(t.id)) {
          const splashAmt = Math.round(t.targetProgress * 0.15)
          return { ...t, progress: Math.min(t.targetProgress, t.progress + splashAmt) }
        }
        return t
      })
      const alreadySplashedThisPhase = (run.actionHistory ?? []).some(
        (a) => a.cycle === run.cycle && a.phase === run.phase && a.specialEffects?.some((s) => s.includes('Fischer'))
      )
      if (!alreadySplashedThisPhase) {
        nextStress = clampStat(nextStress + 1)
      }
      specialEffects.push('🧪 Fischer Esterification: Surplus tuntas menciprat +15% Progres ke tugas meja lainnya (+1 Stres maks 1x/babak)!')
      turnInAlerts.push({ text: '🧪 Fischer: +15% Splash Meja (+1 Stres)', type: 'gain' })
    }
  }

  // Pia (CHR-12): Grignard Reagent Synthesis (+1 reroll permanen & +20 pemahaman; skip if card completion already granted)
  if (isReady && run.characterId === 'CHR-12' && run.piaActiveReaction === 'grignardReagentSynthesis') {
    const alreadyGrantedThisTask = (run.actionHistory ?? []).some(
      (a) => a.type === 'CARD' && a.deltaProgress?.some((d) => d.taskName === target.name && d.newProgress >= target.targetProgress)
    )
    if (!alreadyGrantedThisTask) {
      nextRerolls += 1
      const curU = nextUnderstanding[target.course] ?? 0
      const cap = getCourseUnderstandingCap(run.characterId)
      nextUnderstanding[target.course] = Math.min(cap, curU + 20)
      specialEffects.push(`🧪 Grignard Reagent: +1 Reroll permanen & +20 Pemahaman (${target.course})!`)
      turnInAlerts.push({ text: '🧪 Grignard: +1 Cari Ide & +20 Pemahaman', type: 'gain' })
    }
  }

  const nextPinned = (run.pinnedTaskIds ?? []).filter((id) => id !== taskId)
  const nextAiSlotTaskId = run.aiSlotTaskId === taskId ? null : (run.aiSlotTaskId ?? null)
  let nextSelectedId = run.selectedTaskId
  if (run.selectedTaskId === taskId || !nextPinned.includes(run.selectedTaskId as TaskId)) {
    nextSelectedId = nextPinned[0] ?? null
  }
  const sanitized = sanitizePinsAndSelected(tasks, nextPinned, nextSelectedId, nextAiSlotTaskId, run.characterId)

  const logEntry = {
    id: `act-${Date.now()}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'TURN_IN' as const,
    title: isReady ? `Kumpulkan: ${target.name}` : `Kumpulkan Dini (Invalid): ${target.name}`,
    description: isReady
      ? `Tugas ${target.name} berhasil dikumpulkan (${target.progress}/${target.targetProgress} progres, ${curUnd} pemahaman).`
      : `Tugas ${target.name} dikumpulkan sebelum rampung (${target.progress}/${target.targetProgress} progres). Tugas dinyatakan ditolak/invalid.`,
    decisionTimeMs,
    deltaProgress: [{
      taskName: target.name,
      delta: 0,
      prevProgress: target.progress,
      newProgress: target.progress,
      targetProgress: target.targetProgress,
    }],
    deltaUnderstanding: [{
      course: target.course,
      delta: 0,
      prevUnderstanding: curUnd,
      newUnderstanding: curUnd,
    }],
    specialEffects,
  }

  if (run.characterId === 'CHR-15' && run.karsaIsInFinale) {
    return run
  }
  const followUpArrival = isReady && run.cycle <= 13 ? getNextEligibleArrivalTask(tasks, run.characterId, run.cycle) : null

  return syncEndgameTrigger({
    ...run,
    stats: { ...run.stats, energy: nextEnergy, joy: nextJoy, stress: nextStress },
    rerollsLeft: nextRerolls,
    courseUnderstanding: nextUnderstanding,
    activeTasks: tasks,
    pinnedTaskIds: sanitized.pinnedTaskIds,
    aiSlotTaskId: sanitized.aiSlotTaskId,
    selectedTaskId: sanitized.selectedTaskId,
    scaleLockActive: run.characterId === 'CHR-11' ? isNindyaScaleLocked(tasks) : run.scaleLockActive,
    isClutchSubmitted: run.isClutchSubmitted,
    pendingTaskArrival: followUpArrival ?? run.pendingTaskArrival,
    ...(run.characterId === 'CHR-15' && isReady ? { karsaJustSubmittedTask: true } : {}),
    decisionStartedAt: Date.now(),
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [
      ...(run.pendingFloatingAlerts ?? []),
      ...turnInAlerts,
    ],
  })
}

export const applyDropTask = (run: ActiveRunState, taskId: TaskId): ActiveRunState => {
  if (run.characterId === 'CHR-15' && run.karsaIsInFinale) return run
  const target = run.activeTasks.find((t) => t.id === taskId)
  if (!target || target.scale === 'Tugas Akhir') return run
  return applyTurnInTask(run, taskId)
}

export const applySubmitClutch = (run: ActiveRunState): ActiveRunState => {
  if (run.characterId === 'CHR-15' && run.karsaIsInFinale) return run
  const taTask = run.activeTasks.find((t) => t.scale === 'Tugas Akhir' && t.status === 'ACTIVE')
  if (!taTask || !canClutchSubmitTask(run, taTask)) return run
  const curUnd = run.courseUnderstanding[taTask.course] ?? 0
  const tasks = run.activeTasks.map((t) => {
    if (t.id !== taTask.id) return t
    return {
      ...t,
      status: 'COMPLETED' as const,
      submittedProgress: t.progress,
      submittedUnderstanding: curUnd,
      isSubmittedInvalid: false,
    }
  })
  const decisionTimeMs = calcDecisionTimeMs(run)
  const pct = Math.floor((taTask.progress * 100) / taTask.targetProgress)
  const logEntry = {
    id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'TURN_IN' as const,
    title: 'Kumpul Nekat TA (Aturan 85%)',
    description: `Mengumpulkan Tugas Akhir sebelum 100% tuntas (${pct}% progres)`,
    decisionTimeMs,
  }
  const mbtiClutch = resolveTurnInMbtiAffinity(run.characterId, taTask.remainingBabak, true)
  let clutchEnergy = run.stats.energy
  let clutchJoy = run.stats.joy
  let clutchStress = run.stats.stress
  const clutchAlerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = [
    { text: '⚠️ Aturan 85%: Tugas Akhir Dikumpulkan!', type: 'info' },
  ]
  if (run.characterId === 'CHR-24') {
    clutchEnergy = clampStat(clutchEnergy + 1)
    clutchAlerts.push({ text: '⚡ Resilient Builder: +1 Energi', type: 'gain' })
  }
  if (mbtiClutch.label) {
    const mbtiJoy = run.characterId === 'CHR-22' ? applyBhumiMindfulnessJoyModifier(mbtiClutch.deltaJoy) : mbtiClutch.deltaJoy
    clutchJoy = clampStat(clutchJoy + mbtiJoy)
    clutchStress = clampStat(clutchStress + mbtiClutch.deltaStress)
    clutchAlerts.push({ text: mbtiClutch.label, type: 'gain' })
  }
  const clutchStats = { energy: clutchEnergy, joy: clutchJoy, stress: clutchStress }
  return syncEndgameTrigger({
    ...run,
    stats: clutchStats,
    activeTasks: tasks,
    isClutchSubmitted: true,
    pinnedTaskIds: (run.pinnedTaskIds ?? []).filter((id) => id !== taTask.id),
    aiSlotTaskId: run.aiSlotTaskId === taTask.id ? null : (run.aiSlotTaskId ?? null),
    selectedTaskId: run.selectedTaskId === taTask.id ? null : run.selectedTaskId,
    ...(run.characterId === 'CHR-15' ? { karsaJustSubmittedTask: true } : {}),
    decisionStartedAt: Date.now(),
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [
      ...(run.pendingFloatingAlerts ?? []),
      ...clutchAlerts,
    ],
  })
}

export const applyCampusEventChoice = (
  run: ActiveRunState,
  choice: CampusEventChoice,
  eventTitle: string
): ActiveRunState => {
  const decisionTimeMs = calcDecisionTimeMs(run)
  const targetTask = resolveEventTargetTask(
    run.activeTasks,
    run.selectedTaskId,
    choice.targetScope ?? 'Acak (Semua Tugas Aktif)'
  )

  let effEnergy = choice.energy
  let effJoy = choice.joy
  let effStress = choice.stress
  let effUnderstanding = choice.understanding
  let effProgress = choice.progress
  let randomNote: { text: string; isSuccess: boolean } | null = null
  let condBonusNote: string | null = null

  if (choice.randomOutcome) {
    const evtRng = createRng(run.seed + run.cycle * 131 + run.phase.length * 17 + (run.actionHistory?.length ?? 0))
    const isSuccess = evtRng() < choice.randomOutcome.winRate
    const picked = isSuccess ? choice.randomOutcome.success : choice.randomOutcome.fail
    effEnergy = picked.energy
    effJoy = picked.joy
    effStress = picked.stress
    effUnderstanding = picked.understanding
    effProgress = picked.progress
    randomNote = isSuccess
      ? { text: '🎲 Adaptasi Sukses! (+8 Paham, +6 Progres, -2 Energi)', isSuccess: true }
      : { text: '🎲 Adaptasi Terhambat (-3 Paham, -4 Progres, +3 Stres)', isSuccess: false }
  }

  if (choice.conditionalUnderstandingBonus && targetTask) {
    const curCourseU = run.courseUnderstanding[targetTask.course] ?? 0
    if (curCourseU >= choice.conditionalUnderstandingBonus.minCourseUnderstanding) {
      effUnderstanding += choice.conditionalUnderstandingBonus.extraUnderstanding
      effJoy += choice.conditionalUnderstandingBonus.extraJoy
      condBonusNote = `📚 Penguasaan Matkul >= 50%: +${choice.conditionalUnderstandingBonus.extraUnderstanding} Pemahaman & +${choice.conditionalUnderstandingBonus.extraJoy} Joy`
    }
  }

  const hasPremortem = (run.activeConditions ?? []).some((c) => c.key === 'buff_premortem')
  const hasFlowState = (run.activeConditions ?? []).some((c) => c.key === 'buff_flow_state')
  const hasWoop = (run.activeConditions ?? []).some((c) => c.key === 'buff_woop')
  let stressGain = effStress
  if (hasWoop && stressGain > 1) {
    stressGain = 1
  }
  let bhumiEventConvNote: string | null = null
  if (run.characterId === 'CHR-22') {
    effJoy = applyBhumiMindfulnessJoyModifier(effJoy)
    if (stressGain > 3) {
      const conv = applyBhumiMindfulnessStressCap(stressGain, run.stats.energy + effEnergy, run.stats.joy + effJoy)
      stressGain = conv.cappedStressDelta
      effEnergy += conv.bonusEnergy
      effJoy += conv.bonusJoy
      bhumiEventConvNote = `🧘 Mindfulness: Stres Diredam (+${conv.bonusEnergy}⚡, +${conv.bonusJoy}😊)`
    }
  }
  if (run.characterId === 'CHR-23' && effUnderstanding > 0) {
    effUnderstanding = Math.round(effUnderstanding * 0.7)
  }
  let nextStress = clampStat(run.stats.stress + stressGain)
  if (hasFlowState && nextStress > run.stats.stress) nextStress = run.stats.stress
  if (hasPremortem) nextStress = 9

  let nextOverchargeJoy = run.seruniOverchargeJoy ?? 0
  let resolvedJoy = clampStat(run.stats.joy + effJoy)
  if (run.characterId === 'CHR-13' && effJoy < 0 && nextOverchargeJoy > 0) {
    const joyShield = consumeJoyWithOvercharge(run.stats.joy, nextOverchargeJoy, effJoy)
    resolvedJoy = joyShield.nextJoy
    nextOverchargeJoy = joyShield.nextOverchargeJoy
  }

  const nextStats = {
    energy: clampStat(run.stats.energy + effEnergy),
    joy: resolvedJoy,
    stress: nextStress,
  }

  const extendBabak = choice.deadlineExtendBabak ?? 0
  let updatedTasks = run.activeTasks
  let nindyaLockedByEvent = false
  if (targetTask && (effProgress !== 0 || extendBabak > 0)) {
    const isCelyn = run.characterId === 'CHR-03'
    const isNindyaUnapproved = run.characterId === 'CHR-11' && targetTask.scale !== 'Kecil' && !targetTask.isAccApproved
    const maxCap = isNindyaUnapproved
      ? Math.ceil(targetTask.targetProgress * 0.70)
      : isCelyn
        ? Math.round(targetTask.targetProgress * 1.2)
        : targetTask.targetProgress
    updatedTasks = run.activeTasks.map((t) => {
      if (t.id === targetTask.id) {
        let nextProg = Math.max(0, Math.min(maxCap, t.progress + effProgress))
        if (run.characterId === 'CHR-24' && effProgress > 0) {
          const easyCap = getNindyaEasyNextCheckpointCap(t)
          if (easyCap !== null && nextProg >= easyCap && t.progress < easyCap) {
            nextProg = easyCap
          }
        }
        if (isNindyaUnapproved && nextProg >= maxCap && effProgress > 0) {
          nindyaLockedByEvent = true
        }
        const touchedDelay =
          t.progress === 0 && nextProg > 0
            ? t.firstTouchedDelayBabak ?? (t.unstartedBabakCount ?? 0)
            : t.firstTouchedDelayBabak
        return {
          ...t,
          progress: nextProg,
          remainingBabak: t.remainingBabak + extendBabak,
          lifespanBabak: t.lifespanBabak + extendBabak,
          firstTouchedDelayBabak: touchedDelay,
        }
      }
      return t
    })
  }

  const nextUnderstanding = { ...run.courseUnderstanding }
  if (targetTask && effUnderstanding !== 0) {
    const curUnd = nextUnderstanding[targetTask.course] ?? 0
    nextUnderstanding[targetTask.course] = Math.max(0, Math.min(getCourseUnderstandingCap(run.characterId, targetTask.course), curUnd + effUnderstanding))
  }

  const newCondition = parseSpecialStatus(choice.specialStatus, run.cycle)
  let updatedConditions = [...(run.activeConditions ?? [])]
  if (newCondition) {
    updatedConditions = updatedConditions.filter((c) => c.key !== newCondition.key)
    updatedConditions.push(newCondition)
  }

  const specialEffects: string[] = []
  if (newCondition) specialEffects.push(`+ Kondisi: ${newCondition.name} (${newCondition.durationTurns} babak)`)
  if (randomNote) specialEffects.push(randomNote.text)
  if (condBonusNote) specialEffects.push(condBonusNote)
  if (extendBabak > 0 && targetTask) specialEffects.push(`⏳ Perpanjangan Tenggat: ${targetTask.name} +${extendBabak} Babak`)
  if (hasFlowState && effStress > 0) specialEffects.push('Flow State: Kenaikan stres dibatalkan')
  if (hasPremortem) specialEffects.push('Pre-Mortem: Stres dikunci pada nilai aman 9')
  if (nindyaLockedByEvent && targetTask) specialEffects.push(`📐 Tertahan di 70%: Tugas "${targetTask.name}" wajib Asistensi Dosen (ACC)!`)

  const updatedTargetAfterEvent = targetTask ? updatedTasks.find((t) => t.id === targetTask.id) : undefined
  const deltaProgress = targetTask && effProgress !== 0 ? [{
    taskName: targetTask.name,
    delta: effProgress,
    prevProgress: targetTask.progress,
    newProgress: updatedTargetAfterEvent ? updatedTargetAfterEvent.progress : targetTask.progress,
    targetProgress: targetTask.targetProgress,
  }] : undefined

  const deltaUnderstanding = targetTask && effUnderstanding !== 0 ? [{
    course: targetTask.course,
    delta: effUnderstanding,
    prevUnderstanding: nextUnderstanding[targetTask.course] ? (nextUnderstanding[targetTask.course] - effUnderstanding) : 0,
    newUnderstanding: nextUnderstanding[targetTask.course] ?? 0,
  }] : undefined

  const choiceTitle = choice.label || choice.text || 'Pilihan Keputusan'
  const logEntry = {
    id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'EVENT' as const,
    title: `Event: ${eventTitle}`,
    description: `Pilihan: "${choiceTitle}"`,
    decisionTimeMs,
    deltaStats: { energy: effEnergy, joy: effJoy, stress: effStress },
    deltaProgress,
    deltaUnderstanding,
    specialEffects: specialEffects.length > 0 ? specialEffects : undefined,
  }

  const nextModalQueue = nindyaLockedByEvent
    ? ((run.modalQueue ?? []).includes('LECTURER_ASSISTANCE')
      ? (run.modalQueue ?? [])
      : [...(run.modalQueue ?? []), 'LECTURER_ASSISTANCE' as const])
    : run.modalQueue

  const eventAlerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
  if (effProgress !== 0) {
    eventAlerts.push({ text: `${effProgress > 0 ? '+' : ''}${effProgress} Progres`, type: 'progress' })
  }
  if (effUnderstanding !== 0) {
    eventAlerts.push({ text: `${effUnderstanding > 0 ? '+' : ''}${effUnderstanding} Pemahaman`, type: 'gain' })
  }
  const dE = nextStats.energy - run.stats.energy
  if (dE !== 0) {
    eventAlerts.push({ text: `${dE > 0 ? '+' : ''}${dE} Energi`, type: dE > 0 ? 'gain' : 'loss' })
  }
  const dJ = nextStats.joy - run.stats.joy
  if (dJ !== 0) {
    eventAlerts.push({ text: `${dJ > 0 ? '+' : ''}${dJ} Joy`, type: dJ > 0 ? 'gain' : 'loss' })
  }
  const dS = nextStats.stress - run.stats.stress
  if (dS !== 0) {
    eventAlerts.push({ text: `${dS > 0 ? '+' : ''}${dS} Stres`, type: dS < 0 ? 'gain' : 'stress' })
  }
  if (newCondition) {
    eventAlerts.push({ text: `✨ + Kondisi: ${newCondition.name}`, type: 'gain' })
  }
  if (extendBabak > 0) {
    eventAlerts.push({ text: `⏳ Tenggat +${extendBabak} Babak`, type: 'gain' })
  }
  if (condBonusNote) {
    eventAlerts.push({ text: condBonusNote, type: 'gain' })
  }
  if (randomNote) {
    eventAlerts.push({ text: randomNote.text, type: randomNote.isSuccess ? 'gain' : 'loss' })
  }
  if (bhumiEventConvNote) {
    eventAlerts.push({ text: bhumiEventConvNote, type: 'gain' })
  }

  return {
    ...run,
    stats: nextStats,
    ...(run.characterId === 'CHR-13' ? { seruniOverchargeJoy: nextOverchargeJoy } : {}),
    activeTasks: updatedTasks,
    courseUnderstanding: nextUnderstanding,
    activeConditions: updatedConditions,
    modalQueue: nextModalQueue,
    selectedTaskId: nindyaLockedByEvent && targetTask ? targetTask.id : run.selectedTaskId,
    pendingEventId: null,
    gameState: 'STATE_ACTION_SELECT',
    decisionStartedAt: Date.now(),
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [
      ...(run.pendingFloatingAlerts ?? []),
      ...eventAlerts,
    ],
  }
}

export const applyLockGroupCharacter = (
  locks: Record<string, CharacterId> | undefined,
  groupCode: string,
  characterId: CharacterId
): Record<string, CharacterId> => {
  const cleanCode = groupCode.trim().padStart(2, '0')
  return {
    ...(locks ?? {}),
    [cleanCode]: characterId,
  }
}

export const applyUnlockGroupCharacter = (
  locks: Record<string, CharacterId> | undefined,
  trainingArchive: Record<string, TrainingRunBackup> | undefined,
  groupCode: string
): { groupCharacterLocks: Record<string, CharacterId>; trainingArchive: Record<string, TrainingRunBackup> } => {
  const cleanCode = groupCode.trim().padStart(2, '0')
  const rawCode = groupCode.trim()
  const nextLocks = { ...(locks ?? {}) }
  delete nextLocks[cleanCode]
  delete nextLocks[rawCode]
  const nextArchive = { ...(trainingArchive ?? {}) }
  delete nextArchive[cleanCode]
  delete nextArchive[rawCode]
  return {
    groupCharacterLocks: nextLocks,
    trainingArchive: nextArchive,
  }
}

export const applySaveRunCommitmentPlan = (
  trainingArchive: Record<string, TrainingRunBackup> | undefined,
  completedRuns: RunSummary[],
  groupCode: string,
  plan: RunCommitmentPlan
): { trainingArchive: Record<string, TrainingRunBackup>; completedRuns: RunSummary[] } => {
  const cleanGroup = groupCode.trim().toUpperCase() || '01'
  const existingBackup = trainingArchive?.[cleanGroup]
  const nextTrainingArchive = { ...(trainingArchive ?? {}) }

  if (existingBackup) {
    nextTrainingArchive[cleanGroup] = { ...existingBackup, groupCode: cleanGroup, plan }
  } else {
    const latest = completedRuns[0]
    if (latest?.maps15) {
      nextTrainingArchive[cleanGroup] = {
        groupCode: cleanGroup,
        characterId: latest.characterId,
        endingId: latest.endingId,
        finalGpa: latest.finalGpa,
        finalScore: latest.finalScore,
        finalStress: latest.finalStress ?? 5,
        completedTasksCount: latest.completedTasksCount,
        initiationScore: latest.maps15.initiation.score,
        timeScore: latest.maps15.timeManagement.score,
        focusScore: latest.maps15.focusPersistence.score,
        overallScore: latest.maps15.overallSelfRegulation,
        archetypeShortCode: latest.maps15.archetype.shortCode,
        indicators: latest.maps15.indicators,
        plan,
      }
    }
  }

  const nextCompletedRuns = completedRuns.map((r, idx) =>
    idx === 0 ? { ...r, commitmentPlan: plan } : r
  )

  return {
    trainingArchive: nextTrainingArchive,
    completedRuns: nextCompletedRuns,
  }
}

