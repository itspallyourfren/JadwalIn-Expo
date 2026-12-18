// src/store/taskV2ActionsHelper.ts - Optional Tasks V2, Endgame Choice (850 Bonus vs Closing Phase), & Homecoming Skip
import {
  CLOSING_PHASE_LIFE_QUALITY_CARDS,
  CLOSING_STUDY_TARGET_UNDERSTANDING,
  HOMECOMING_SKIP_CYCLES,
  OPTIONAL_COMPETITION_FAIL_STRESS_AMOUNT,
  OPTIONAL_COMPETITION_FAIL_STRESS_PHASES,
  OPTIONAL_ORG_REWARD_JOY,
  OPTIONAL_ORG_REWARD_STRESS,
  OPTIONAL_RESEARCH_FALLBACK_UNDERSTANDING,
  OPTIONAL_RESEARCH_SPLASH_PROGRESS,
  OPTIONAL_RESEARCH_SPLASH_UNDERSTANDING,
  PHASES,
  TOTAL_CYCLES,
} from '../data/constants'
import type {
  ActionLogEntry,
  ActiveRunState,
  OptionalTaskState,
  Phase,
  TaskId,
  TaskRunState,
  TechniqueId,
} from '../data/types'
import { clampStat, getCourseUnderstandingCap } from '../engine/formula'
import { createRng } from '../engine/rng'
import {
  advanceOptionalCompetitionTier,
  checkAllMandatoryTasksCompleted,
  createClosingStudyTasks,
  getActiveCoursesForCharacter,
  getCompetitionTierIpkDelta,
  getNextCompetitionTier,
  resolveEarlyCompletion,
  splashResearchReward,
} from '../engine/tasks'
import { decrementConditionsCountdown } from './gameTurn'

export const syncEndgameTrigger = (run: ActiveRunState): ActiveRunState => {
  if (
    run.isExpoMode ||
    run.endgamePhase ||
    run.pendingEndgameChoice ||
    run.gameState === 'STATE_GAME_OVER' ||
    run.gameState === 'STATE_RUN_COMPLETE' ||
    run.gameState === 'STATE_FINALE_CLIMAX'
  ) {
    return run
  }
  const allDone = checkAllMandatoryTasksCompleted(run.activeTasks)
  if (!allDone) return run
  // At Cycle 16 Malam (final phase), proceed directly to normal ending evaluation
  if (run.cycle >= TOTAL_CYCLES && run.phase === 'Malam') {
    return { ...run, allMandatoryTasksCompleted: true }
  }
  const nextQueue = [...(run.modalQueue ?? []).filter((m) => m !== 'ENDGAME_CHOICE'), 'ENDGAME_CHOICE' as const]
  return {
    ...run,
    allMandatoryTasksCompleted: true,
    pendingEndgameChoice: true,
    modalQueue: nextQueue,
  }
}

export const applyOptionalTaskTurnIn = (
  run: ActiveRunState,
  target: TaskRunState
): ActiveRunState => {
  const category = target.optionalCategory ?? 'Organisasi'
  const isCompetition = category === 'Perlombaan'
  const isReady = isCompetition
    ? target.progress >= target.targetProgress &&
      (target.optionalUnderstanding ?? 0) >= target.targetUnderstanding
    : target.progress >= target.targetProgress

  let nextStats = { ...run.stats }
  let nextUnderstanding = { ...run.courseUnderstanding }
  let nextTasks = run.activeTasks.map((t) =>
    t.id === target.id
      ? {
          ...t,
          status: isReady ? ('COMPLETED' as const) : ('DROPPED' as const),
          submittedProgress: t.progress,
          submittedUnderstanding: t.optionalUnderstanding ?? 0,
        }
      : t
  )
  let nextConditions = [...(run.activeConditions ?? [])]
  let nextIpkBonus = run.competitionIpkBonus ?? 0
  let nextPendingCompContinue = run.pendingCompetitionContinue ?? null
  let nextModalQueue = [...(run.modalQueue ?? [])]
  const alerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
  const specialEffects: string[] = []

  let nextOptTasks = [...(run.activeOptionalTasks ?? [])]
  const optIdx = nextOptTasks.findIndex((o) => o.id === target.id)

  if (isReady) {
    if (category === 'Organisasi') {
      nextStats.joy = clampStat(nextStats.joy + OPTIONAL_ORG_REWARD_JOY)
      nextStats.stress = clampStat(nextStats.stress + OPTIONAL_ORG_REWARD_STRESS)
      alerts.push(
        { text: `🏛️ Organisasi Selesai: ${target.name}`, type: 'gain' },
        { text: `+${OPTIONAL_ORG_REWARD_JOY} Joy`, type: 'gain' },
        { text: `${OPTIONAL_ORG_REWARD_STRESS} Stres`, type: 'gain' }
      )
      specialEffects.push(`Organisasi Tuntas: Joy +${OPTIONAL_ORG_REWARD_JOY}, Stres ${OPTIONAL_ORG_REWARD_STRESS}`)
    } else if (category === 'Penelitian') {
      const rng = createRng(run.seed + run.cycle * 41 + target.progress)
      const splashMap = splashResearchReward(
        nextTasks,
        OPTIONAL_RESEARCH_SPLASH_UNDERSTANDING,
        OPTIONAL_RESEARCH_SPLASH_PROGRESS,
        rng
      )
      const cap = getCourseUnderstandingCap(run.characterId)
      const affectedIds = Object.keys(splashMap) as TaskId[]
      if (affectedIds.length > 0) {
        nextTasks = nextTasks.map((t) => {
          const delta = splashMap[t.id]
          if (!delta) return t
          const curU = nextUnderstanding[t.course] ?? 0
          nextUnderstanding[t.course] = Math.min(cap, curU + delta.understanding)
          return { ...t, progress: t.progress + delta.progress }
        })
        alerts.push({
          text: `🔬 Riset Selesai: +${OPTIONAL_RESEARCH_SPLASH_UNDERSTANDING} Pemahaman & +${OPTIONAL_RESEARCH_SPLASH_PROGRESS} Progres dibagikan!`,
          type: 'gain',
        })
        specialEffects.push(
          `Penelitian Tuntas: +${OPTIONAL_RESEARCH_SPLASH_UNDERSTANDING} Pemahaman & +${OPTIONAL_RESEARCH_SPLASH_PROGRESS} Progres disebar ke ${affectedIds.length} tugas wajib aktif`
        )
      } else {
        // Fallback jika 0 tugas wajib aktif tersisa (mis. di Fase Penutup): +10 Pemahaman matkul aktif terendah
        const activeCourses = getActiveCoursesForCharacter(run.characterId)
        const poolCourses = activeCourses.length > 0 ? activeCourses : Object.keys(nextUnderstanding)
        const lowestCourse = poolCourses
          .filter((c) => (nextUnderstanding[c] ?? 0) < cap)
          .sort((a, b) => (nextUnderstanding[a] ?? 0) - (nextUnderstanding[b] ?? 0))[0]
        if (lowestCourse) {
          const prevU = nextUnderstanding[lowestCourse] ?? 0
          const updatedU = Math.min(cap, prevU + OPTIONAL_RESEARCH_FALLBACK_UNDERSTANDING)
          const gained = updatedU - prevU
          nextUnderstanding[lowestCourse] = updatedU
          alerts.push(
            { text: `+${gained} Pemahaman`, type: 'gain' },
            { text: `🔬 Riset Selesai (Fallback): ${lowestCourse}`, type: 'info' }
          )
          specialEffects.push(`Penelitian Tuntas (Fallback): +${gained} Pemahaman pada ${lowestCourse}`)
        } else {
          alerts.push({ text: `🔬 Riset Selesai: ${target.name}`, type: 'info' })
          specialEffects.push('Penelitian Tuntas (Seluruh mata kuliah aktif sudah maksimal 120 Pemahaman)')
        }
      }
    } else if (isCompetition) {
      const tier = target.optionalTier ?? 'Universitas'
      const ipkDelta = getCompetitionTierIpkDelta(tier)
      nextIpkBonus = Math.round((nextIpkBonus + ipkDelta) * 100) / 100
      alerts.push({
        text: `🏆 Lomba ${tier} Selesai! (+${ipkDelta.toFixed(2)} IPK)`,
        type: 'gain',
      })
      specialEffects.push(`Perlombaan Tingkat ${tier} Tuntas: Bonus IPK +${ipkDelta.toFixed(2)}`)

      if (optIdx >= 0) {
        const curOpt = nextOptTasks[optIdx]
        const updatedOpt: OptionalTaskState = {
          ...curOpt,
          status: 'COMPLETED',
          progress: target.progress,
          understanding: target.optionalUnderstanding ?? curOpt.understanding,
          completedTiers: [...(curOpt.completedTiers ?? []), tier],
          ipaBoostAccumulated: Math.round(((curOpt.ipaBoostAccumulated ?? 0) + ipkDelta) * 100) / 100,
        }
        nextOptTasks[optIdx] = updatedOpt
        if (getNextCompetitionTier(tier)) {
          nextPendingCompContinue = updatedOpt
          if (!nextModalQueue.includes('COMPETITION_CONTINUE')) {
            nextModalQueue.push('COMPETITION_CONTINUE')
          }
        }
      }
    }
  } else {
    // Dropped early: no IPK penalty; Perlombaan gives temporary Stres +1 for 2 cycles (8 phases)
    if (isCompetition) {
      nextStats.stress = clampStat(nextStats.stress + OPTIONAL_COMPETITION_FAIL_STRESS_AMOUNT)
      nextConditions = [
        ...nextConditions.filter((c) => c.key !== 'competition_fail_stress'),
        {
          key: 'competition_fail_stress',
          name: 'Tekanan Pasca-Lomba (+1 Stres selama 2 Siklus)',
          durationTurns: OPTIONAL_COMPETITION_FAIL_STRESS_PHASES,
        },
      ]
      alerts.push({
        text: '⚠️ Lomba Dihentikan: +1 Stres (2 Siklus)',
        type: 'stress',
      })
      specialEffects.push('Gagal/Mundur Lomba: +1 Stres selama 2 siklus (8 babak), tanpa penalti IPK')
    } else {
      alerts.push({ text: `📋 Tugas Opsional Dibatalkan: ${target.name}`, type: 'info' })
      specialEffects.push('Tugas opsional dibatalkan tanpa penalti IPK')
    }
  }

  if (optIdx >= 0 && !isCompetition) {
    nextOptTasks[optIdx] = {
      ...nextOptTasks[optIdx],
      status: isReady ? 'COMPLETED' : 'DROPPED',
      progress: target.progress,
    }
  } else if (optIdx >= 0 && !isReady) {
    nextOptTasks[optIdx] = {
      ...nextOptTasks[optIdx],
      status: 'DROPPED',
      progress: target.progress,
    }
  }

  if (isReady && run.characterId === 'CHR-24') {
    nextStats = { ...nextStats, energy: clampStat(nextStats.energy + 1) }
    specialEffects.push('⚡ Resilient Builder: Mengumpulkan tugas memulihkan +1 Energi')
    alerts.push({ text: '⚡ Resilient Builder: +1 Energi', type: 'gain' })
  }

  const nextPinned = (run.pinnedTaskIds ?? []).filter((id) => id !== target.id)
  const nextSelected =
    run.selectedTaskId === target.id || !nextPinned.includes(run.selectedTaskId as TaskId)
      ? (nextPinned[0] ?? null)
      : run.selectedTaskId

  const logEntry: ActionLogEntry = {
    id: `act-${Date.now()}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'TURN_IN',
    title: isReady ? `Selesai (${category}): ${target.name}` : `Batal (${category}): ${target.name}`,
    description: isReady
      ? `Tugas opsional ${target.name} berhasil diselesaikan.`
      : `Tugas opsional ${target.name} dihentikan tanpa penalti IPK.`,
    specialEffects: specialEffects.length > 0 ? specialEffects : undefined,
  }

  return {
    ...run,
    stats: nextStats,
    courseUnderstanding: nextUnderstanding,
    activeTasks: nextTasks,
    activeOptionalTasks: nextOptTasks,
    activeConditions: nextConditions,
    competitionIpkBonus: nextIpkBonus,
    pendingCompetitionContinue: nextPendingCompContinue,
    modalQueue: nextModalQueue,
    pinnedTaskIds: nextPinned,
    selectedTaskId: nextSelected,
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [...(run.pendingFloatingAlerts ?? []), ...alerts],
  }
}

export const applyAcceptOptionalTask = (run: ActiveRunState): ActiveRunState => {
  const offer = run.pendingOptionalTaskOffer
  if (!offer) return run

  const newTaskRun: TaskRunState = {
    id: offer.id,
    characterId: run.characterId,
    course: 'Kegiatan Mahasiswa',
    courseId: 'Kegiatan Mahasiswa',
    name: offer.name,
    scale: 'Kecil',
    targetUnderstanding: offer.targetUnderstanding ?? 0,
    targetProgress: offer.targetProgress,
    progress: 0,
    lifespanBabak: offer.lifespanBabak ?? 12,
    remainingBabak: offer.remainingBabak ?? 12,
    status: 'ACTIVE',
    spawnRange: { minCycle: run.cycle, maxCycle: 16 },
    probability: 'Sedang',
    isOptionalTask: true,
    optionalCategory: offer.category,
    optionalTier: offer.currentTier,
    optionalUnderstanding: offer.category === 'Perlombaan' ? 0 : undefined,
    isAiCompatible: false,
  }

  const nextTasks = [...run.activeTasks, newTaskRun]
  const currentPins = run.pinnedTaskIds ?? []
  const maxPins = run.characterId === 'CHR-10' ? 1 : 3
  const nextPins =
    currentPins.includes(offer.id) || currentPins.length >= maxPins
      ? currentPins.slice(0, maxPins)
      : [...currentPins, offer.id]

  const logEntry: ActionLogEntry = {
    id: `act-${Date.now()}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'TASK',
    title: `Tugas Opsional (${offer.category}): ${offer.name}`,
    description: `Menerima tawaran tugas opsional kategori ${offer.category}.`,
  }

  const isBhumiEasy = run.characterId === 'CHR-22'
  return {
    ...run,
    stats: isBhumiEasy ? { ...run.stats, stress: clampStat(run.stats.stress + 1) } : run.stats,
    activeTasks: nextTasks,
    activeOptionalTasks: [...(run.activeOptionalTasks ?? []), offer],
    offeredOptionalDefinitionIds: offer.definitionId
      ? Array.from(new Set([...(run.offeredOptionalDefinitionIds ?? []), offer.definitionId]))
      : run.offeredOptionalDefinitionIds,
    pinnedTaskIds: nextPins,
    selectedTaskId: run.selectedTaskId ?? offer.id,
    pendingOptionalTaskOffer: null,
    modalQueue: (run.modalQueue ?? []).filter((m) => m !== 'OPTIONAL_TASK_ARRIVAL'),
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [
      ...(run.pendingFloatingAlerts ?? []),
      { text: `📋 Tugas ${offer.name} diterima!`, type: 'info' },
      ...(isBhumiEasy ? [{ text: '🧘 Beban Tugas Baru: +1 Stres', type: 'stress' as const }] : []),
    ],
  }
}

export const applyRejectOptionalTask = (run: ActiveRunState): ActiveRunState => {
  const offer = run.pendingOptionalTaskOffer
  if (!offer) return run

  const logEntry: ActionLogEntry = {
    id: `act-${Date.now()}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'TASK',
    title: `Tolak Tugas Opsional (${offer.category}): ${offer.name}`,
    description: `Memilih untuk melewati tawaran tugas opsional kategori ${offer.category}.`,
  }

  return {
    ...run,
    offeredOptionalDefinitionIds: offer.definitionId
      ? Array.from(new Set([...(run.offeredOptionalDefinitionIds ?? []), offer.definitionId]))
      : run.offeredOptionalDefinitionIds,
    pendingOptionalTaskOffer: null,
    modalQueue: (run.modalQueue ?? []).filter((m) => m !== 'OPTIONAL_TASK_ARRIVAL'),
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [
      ...(run.pendingFloatingAlerts ?? []),
      { text: `⏭️ Tawaran ${offer.name} dilewati`, type: 'info' },
    ],
  }
}

export const applyResolveCompetitionContinue = (
  run: ActiveRunState,
  shouldContinue: boolean
): ActiveRunState => {
  const comp = run.pendingCompetitionContinue
  const cleanQueue = (run.modalQueue ?? []).filter((m) => m !== 'COMPETITION_CONTINUE')
  if (!comp) {
    return {
      ...run,
      pendingCompetitionContinue: null,
      modalQueue: cleanQueue,
    }
  }
  if (!shouldContinue) {
    const stopLogEntry: ActionLogEntry = {
      id: `act-${Date.now()}`,
      cycle: run.cycle,
      phase: run.phase,
      type: 'TASK',
      title: `Berhenti Lomba (${comp.currentTier ?? 'Lokal'}): ${comp.name}`,
      description: `Memilih untuk mencukupkan hasil perlombaan di tingkat ${comp.currentTier ?? 'Lokal'}.`,
    }
    return {
      ...run,
      pendingCompetitionContinue: null,
      modalQueue: cleanQueue,
      actionHistory: [stopLogEntry, ...(run.actionHistory ?? [])],
    }
  }

  const nextTierState = advanceOptionalCompetitionTier(comp)
  if (!nextTierState) {
    return {
      ...run,
      pendingCompetitionContinue: null,
      modalQueue: cleanQueue,
    }
  }

  const nextTierId = `${comp.id}-${nextTierState.currentTier}` as TaskId
  const nextOptWithId: OptionalTaskState = { ...nextTierState, id: nextTierId }
  const nextTaskRun: TaskRunState = {
    id: nextTierId,
    characterId: run.characterId,
    course: 'Kegiatan Mahasiswa',
    courseId: 'Kegiatan Mahasiswa',
    name: `${comp.name} (${nextTierState.currentTier})`,
    scale: 'Sedang',
    targetUnderstanding: nextTierState.targetUnderstanding ?? 35,
    targetProgress: nextTierState.targetProgress,
    progress: 0,
    lifespanBabak: 16,
    remainingBabak: 16,
    status: 'ACTIVE',
    spawnRange: { minCycle: run.cycle, maxCycle: 16 },
    probability: 'Sedang',
    isOptionalTask: true,
    optionalCategory: 'Perlombaan',
    optionalTier: nextTierState.currentTier,
    optionalUnderstanding: 0,
    isAiCompatible: false,
  }

  const currentPins = run.pinnedTaskIds ?? []
  const maxPins = run.characterId === 'CHR-10' ? 1 : 3
  const nextPins =
    currentPins.includes(nextTierId) || currentPins.length >= maxPins
      ? currentPins.slice(0, maxPins)
      : [...currentPins, nextTierId]

  const continueLogEntry: ActionLogEntry = {
    id: `act-${Date.now()}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'TASK',
    title: `Lanjut Lomba (${nextTierState.currentTier}): ${comp.name}`,
    description: `Memilih untuk melanjutkan perlombaan ke tingkat ${nextTierState.currentTier}.`,
  }

  return {
    ...run,
    activeTasks: [...run.activeTasks, nextTaskRun],
    activeOptionalTasks: [...(run.activeOptionalTasks ?? []), nextOptWithId],
    pinnedTaskIds: nextPins,
    selectedTaskId: nextPins.includes(nextTierId) ? nextTierId : (run.selectedTaskId ?? nextTierId),
    pendingCompetitionContinue: null,
    modalQueue: cleanQueue,
    actionHistory: [continueLogEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [
      ...(run.pendingFloatingAlerts ?? []),
      { text: `🏆 Lanjut Lomba Tingkat ${nextTierState.currentTier}!`, type: 'info' },
    ],
  }
}

export const applyFinishSemesterEarly = (run: ActiveRunState): ActiveRunState => {
  const rng = createRng(run.seed + run.cycle * 97 + PHASES.indexOf(run.phase) * 13)
  const activeCourses = getActiveCoursesForCharacter(run.characterId)
  const early = resolveEarlyCompletion(
    activeCourses,
    run.courseUnderstanding,
    run.cycle,
    run.phase,
    run.characterId,
    rng
  )

  const logEntry: ActionLogEntry = {
    id: `act-${Date.now()}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'TASK',
    title: 'Selesaikan Semester Lebih Awal',
    description: `Seluruh tugas wajib tuntas ${early.remainingPhases} babak lebih cepat (+${early.bonusPoints} Skor Efisiensi & +${early.bonusUnderstandingTotal} Pemahaman bonus).`,
  }

  return {
    ...run,
    courseUnderstanding: early.nextCourseUnderstanding,
    pendingEndgameChoice: false,
    modalQueue: (run.modalQueue ?? []).filter((m) => m !== 'ENDGAME_CHOICE'),
    endgamePhase: {
      isActive: true,
      triggeredAtCycle: run.cycle,
      triggeredAtPhase: run.phase,
      choiceMode: 'EARLY_COMPLETE',
      earlyCompletionBonusPoints: early.bonusPoints,
      earlyCompletionBonusUnderstanding: early.bonusUnderstandingTotal,
    },
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
  }
}

export const applyEnterClosingPhase = (run: ActiveRunState): ActiveRunState => {
  const { closingStudyTasks, taskRunStates } = createClosingStudyTasks(
    run.characterId,
    run.courseUnderstanding
  )

  const existingDeck = new Set<TechniqueId>(run.deck ?? [])
  const injectedCards: TechniqueId[] = []
  for (const cid of CLOSING_PHASE_LIFE_QUALITY_CARDS) {
    if (!existingDeck.has(cid)) {
      injectedCards.push(cid)
    }
  }

  const nextDeck = [...(run.deck ?? []), ...injectedCards]
  // Put injected Life Quality cards near the top of drawPile so player can draw them right away
  const nextDrawPile = [...injectedCards, ...(run.drawPile ?? [])]
  const nextTasks = [...run.activeTasks, ...taskRunStates]
  const maxPins = run.characterId === 'CHR-10' ? 1 : 3
  const nextPins = Array.from(
    new Set([...(run.pinnedTaskIds ?? []), ...taskRunStates.map((t) => t.id)])
  ).slice(0, maxPins)
  const nextSelected =
    run.selectedTaskId && nextTasks.some((t) => t.id === run.selectedTaskId && t.status === 'ACTIVE')
      ? run.selectedTaskId
      : (nextTasks.find((t) => t.status === 'ACTIVE')?.id ?? null)

  const logEntry: ActionLogEntry = {
    id: `act-${Date.now()}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'TASK',
    title: 'Memasuki Fase Penutup Semester',
    description: `Membuka ${taskRunStates.length} tugas pendalaman mata kuliah tanpa beban mental dan menyuntikkan kartu Pulang Kampung & Me Time ke catatan belajar.`,
  }

  return {
    ...run,
    gameState: 'STATE_CLOSING_PHASE',
    activeTasks: nextTasks,
    pinnedTaskIds: nextPins,
    selectedTaskId: nextSelected,
    deck: nextDeck,
    drawPile: nextDrawPile,
    pendingEndgameChoice: false,
    modalQueue: (run.modalQueue ?? []).filter((m) => m !== 'ENDGAME_CHOICE'),
    endgamePhase: {
      isActive: true,
      triggeredAtCycle: run.cycle,
      triggeredAtPhase: run.phase,
      choiceMode: 'CONTINUE',
      closingStudyTasks,
    },
    actionHistory: [logEntry, ...(run.actionHistory ?? [])],
    pendingFloatingAlerts: [
      ...(run.pendingFloatingAlerts ?? []),
      { text: '✨ Fase Penutup Dimulai! Kartu Pulang Kampung & Me Time masuk ke catatan!', type: 'info' },
    ],
  }
}

export const applyHomecomingSkip = (
  run: ActiveRunState
): { nextRun: ActiveRunState; reachedFinale: boolean } => {
  const curPhaseIdx = PHASES.indexOf(run.phase)
  const curGlobalIdx = (run.cycle - 1) * 4 + Math.max(0, curPhaseIdx)
  const maxGlobalIdx = TOTAL_CYCLES * 4 - 1 // Cycle 16 Malam = 63

  if (curGlobalIdx >= maxGlobalIdx) {
    return { nextRun: run, reachedFinale: true }
  }

  const skipPhases = HOMECOMING_SKIP_CYCLES * 4
  const targetGlobalIdx = Math.min(maxGlobalIdx, curGlobalIdx + skipPhases)
  const actualPhasesSkipped = targetGlobalIdx - curGlobalIdx
  const actualCyclesSkipped = Math.max(1, Math.round(actualPhasesSkipped / 4))

  const nextCycle = Math.floor(targetGlobalIdx / 4) + 1
  const nextPhase = PHASES[targetGlobalIdx % 4] as Phase

  const nextConditions = decrementConditionsCountdown(
    run.activeConditions ?? [],
    actualPhasesSkipped
  )

  const logEntry: ActionLogEntry = {
    id: `act-${Date.now()}`,
    cycle: run.cycle,
    phase: run.phase,
    type: 'REST',
    title: `Pulang Kampung (${actualCyclesSkipped} Siklus)`,
    description: `Melompati ${actualCyclesSkipped} siklus ke Hari ${nextCycle} (${nextPhase}) bebas penalti bolos kuliah.`,
    specialEffects: [
      `Lompatan Mudik: Langsung ke Hari ${nextCycle} (${nextPhase})`,
      'Bebas Penalti Absen: Kuliah yang terlewati tidak dihitung bolos',
    ],
  }

  return {
    nextRun: {
      ...run,
      cycle: nextCycle,
      phase: nextPhase,
      rerollsLeft: 2,
      sleepDebtNights: 0,
      burnoutStreak: 0,
      apathyStreak: 0,
      lectureActive: false,
      scheduledLectureCourse: null,
      pendingEventId: null,
      activeConditions: nextConditions,
      actionHistory: [logEntry, ...(run.actionHistory ?? [])],
      pendingFloatingAlerts: [
        ...(run.pendingFloatingAlerts ?? []),
        { text: `🏡 Pulang Kampung! Skip ${actualCyclesSkipped} Siklus (Bebas Absen)`, type: 'gain' },
      ],
    },
    reachedFinale: false,
  }
}

export const syncClosingTasksAfterUnderstandingChange = (
  run: ActiveRunState
): ActiveRunState => {
  if (!run.endgamePhase?.isActive || run.endgamePhase.choiceMode !== 'CONTINUE') {
    return run
  }
  const alerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
  let nextPins = [...(run.pinnedTaskIds ?? [])]
  const nextTasks = run.activeTasks.map((t) => {
    if (!t.isCourseStudyTask || t.status !== 'ACTIVE') return t
    const u = run.courseUnderstanding[t.course] ?? 0
    if (u >= CLOSING_STUDY_TARGET_UNDERSTANDING) {
      nextPins = nextPins.filter((pid) => pid !== t.id)
      alerts.push({ text: `🎓 Pemahaman ${t.course} Tuntas (120/120)!`, type: 'gain' })
      return { ...t, status: 'COMPLETED' as const, submittedUnderstanding: u }
    }
    return t
  })
  const nextClosing = run.endgamePhase.closingStudyTasks?.map((ct) => {
    const u = run.courseUnderstanding[ct.courseName] ?? ct.understanding
    return {
      ...ct,
      understanding: u,
      isCompleted: u >= ct.targetUnderstanding,
    }
  })

  return {
    ...run,
    activeTasks: nextTasks,
    pinnedTaskIds: nextPins,
    endgamePhase: {
      ...run.endgamePhase,
      closingStudyTasks: nextClosing,
    },
    pendingFloatingAlerts:
      alerts.length > 0 ? [...(run.pendingFloatingAlerts ?? []), ...alerts] : run.pendingFloatingAlerts,
  }
}
