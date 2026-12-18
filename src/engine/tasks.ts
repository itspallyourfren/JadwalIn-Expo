// src/engine/tasks.ts - Sistem Tugas V2: Window Kemunculan, Matkul Pasif, Tugas Opsional Universal, & Fase Penutup
import {
  CLOSING_STUDY_TARGET_UNDERSTANDING,
  COMPETITION_IPK_MODIFIERS,
  COMPETITION_TARGETS,
  COMPETITION_TIER_ORDER,
  EARLY_COMPLETION_PHASE_BONUS,
  EARLY_COMPLETION_UNDERSTANDING_PER_PHASE,
  OPTIONAL_RESEARCH_SPLASH_PROGRESS,
  OPTIONAL_RESEARCH_SPLASH_UNDERSTANDING,
  PHASES,
  SOFT_CAP_ACTIVE_MANDATORY_TASKS,
} from '../data/constants'
import jadwalJson from '../data/jadwal_kuliah.json'
import { OPTIONAL_TASK_POOL } from '../data/optionalTasksData'
import type {
  CharacterId,
  ClosingStudyTask,
  CompetitionTier,
  CourseName,
  OptionalTaskDefinition,
  OptionalTaskState,
  Phase,
  RawTaskData,
  TaskId,
  TaskRunState,
} from '../data/types'
import { calcSemesterRemainingBabak, getCourseUnderstandingCap } from './formula'
import { calcPassiveCourseGrade } from './grade'
import { calcHardDeadlineRemainingBabak } from './seruniMechanics'

export { calcPassiveCourseGrade }

export function rollMandatoryTaskAppearance(
  task: Pick<RawTaskData, 'appearanceWindow' | 'spawnRange' | 'probability' | 'scale'>,
  currentCycle: number,
  currentPhase: Phase,
  rng: () => number
): { shouldAppear: boolean; isGuaranteed: boolean } {
  const win = task.appearanceWindow ?? {
    startCycle: Math.max(1, task.spawnRange?.minCycle ?? 1),
    endCycle:
      task.scale === 'Tugas Akhir'
        ? Math.max(1, task.spawnRange?.minCycle ?? 1)
        : Math.min(13, Math.max(1, task.spawnRange?.maxCycle ?? 13)),
    endPhase: task.scale === 'Tugas Akhir' ? ('Pagi' as Phase) : ('Malam' as Phase),
    appearChance:
      task.scale === 'Tugas Akhir' || String(task.probability).includes('Pasti')
        ? 1.0
        : task.probability === 'Sedang'
          ? 0.35
          : 0.25,
  }

  if (currentCycle < win.startCycle) {
    return { shouldAppear: false, isGuaranteed: false }
  }

  const curPhaseIdx = PHASES.indexOf(currentPhase)
  const endPhaseIdx = PHASES.indexOf(win.endPhase)
  const isGuaranteedBeat =
    currentCycle > win.endCycle ||
    (currentCycle === win.endCycle && curPhaseIdx >= endPhaseIdx)

  if (isGuaranteedBeat) {
    return { shouldAppear: true, isGuaranteed: true }
  }

  // Freeze random (non-guaranteed) arrivals from cycle 14 onwards
  if (currentCycle >= 14) {
    return { shouldAppear: false, isGuaranteed: false }
  }

  return { shouldAppear: rng() < win.appearChance, isGuaranteed: false }
}

export function processMandatoryTaskRolls(
  tasks: TaskRunState[],
  currentCycle: number,
  currentPhase: Phase,
  rng: () => number
): {
  newlyAppeared: TaskRunState[]
  guaranteedIds: TaskId[]
  stillPending: TaskRunState[]
} {
  let activeMandatoryCount = tasks.filter(
    (t) => t.status === 'ACTIVE' && !t.isOptionalTask && !t.isCourseStudyTask
  ).length

  const newlyAppeared: TaskRunState[] = []
  const guaranteedIds: TaskId[] = []
  const stillPending: TaskRunState[] = []

  for (const t of tasks) {
    if (t.status !== 'QUEUED' || t.isOptionalTask || t.isCourseStudyTask) continue

    if (
      t.scale === 'Tugas Akhir' &&
      t.prerequisiteTaskIds?.some((pId) => tasks.find((pt) => pt.id === pId)?.status !== 'COMPLETED')
    ) {
      stillPending.push(t)
      continue
    }

    const { shouldAppear, isGuaranteed } = rollMandatoryTaskAppearance(
      t,
      currentCycle,
      currentPhase,
      rng
    )

    if (!shouldAppear) {
      stillPending.push(t)
      continue
    }

    // Soft cap 4 active mandatory tasks applies only to non-guaranteed rolls (Ch1 C1-2 Seruni capped lightly at 2)
    if (
      (t.characterId === 'CHR-13' && currentCycle <= 2 && activeMandatoryCount >= 2 && t.scale !== 'Tugas Akhir') ||
      (!isGuaranteed && activeMandatoryCount >= (t.characterId === 'CHR-14' ? SOFT_CAP_ACTIVE_MANDATORY_TASKS + 1 : SOFT_CAP_ACTIVE_MANDATORY_TASKS))
    ) {
      stillPending.push(t)
      continue
    }

    const semBabak = t.hardDeadlineCycle
      ? calcHardDeadlineRemainingBabak(currentCycle, currentPhase, t.hardDeadlineCycle, t.hardDeadlinePhase ?? 'Malam')
      : calcSemesterRemainingBabak(currentCycle, currentPhase)
    const appearedTask: TaskRunState = {
      ...t,
      status: 'ACTIVE',
      hasAppeared: true,
      appearedAtCycle: currentCycle,
      appearedAtPhase: currentPhase,
      remainingBabak:
        t.scale === 'Tugas Akhir' || Boolean(t.hardDeadlineCycle) ? semBabak : Math.min(t.remainingBabak, semBabak),
      lifespanBabak: t.scale === 'Tugas Akhir' || Boolean(t.hardDeadlineCycle) ? semBabak : t.lifespanBabak,
    }

    newlyAppeared.push(appearedTask)
    if (isGuaranteed) guaranteedIds.push(t.id)
    activeMandatoryCount++
  }

  return { newlyAppeared, guaranteedIds, stillPending }
}

export function getGuaranteedArrivalTasks(
  tasks: TaskRunState[],
  currentCycle: number,
  currentPhase: Phase,
  rng: () => number
): TaskRunState[] {
  return processMandatoryTaskRolls(tasks, currentCycle, currentPhase, rng).newlyAppeared
}

export function checkAllMandatoryTasksCompleted(activeTasks: TaskRunState[]): boolean {
  const mandatory = activeTasks.filter((t) => !t.isOptionalTask && !t.isCourseStudyTask)
  if (mandatory.length === 0) return false
  const hasTa = mandatory.some((t) => t.scale === 'Tugas Akhir')
  const taCompleted =
    !hasTa || mandatory.every((t) => t.scale !== 'Tugas Akhir' || t.status === 'COMPLETED')
  const noneOpen = mandatory.every((t) => t.status !== 'ACTIVE' && t.status !== 'QUEUED')
  return taCompleted && noneOpen
}

export function splashResearchReward(
  activeMandatoryTasks: TaskRunState[],
  totalUnderstanding: number = OPTIONAL_RESEARCH_SPLASH_UNDERSTANDING,
  totalProgress: number = OPTIONAL_RESEARCH_SPLASH_PROGRESS,
  rng: () => number
): Record<TaskId, { understanding: number; progress: number }> {
  const eligible = activeMandatoryTasks.filter(
    (t) => t.status === 'ACTIVE' && !t.isOptionalTask && !t.isCourseStudyTask
  )
  const result: Record<TaskId, { understanding: number; progress: number }> = {}
  if (eligible.length === 0) return result

  // Uneven random weights for both understanding and progress
  const uWeights = eligible.map(() => 0.25 + rng())
  const pWeights = eligible.map(() => 0.25 + rng())
  const uSum = uWeights.reduce((a, b) => a + b, 0)
  const pSum = pWeights.reduce((a, b) => a + b, 0)

  let uAllocated = 0
  let pAllocated = 0
  for (let i = 0; i < eligible.length; i++) {
    const isLast = i === eligible.length - 1
    const uShare = isLast
      ? Math.max(0, totalUnderstanding - uAllocated)
      : Math.floor((uWeights[i] / uSum) * totalUnderstanding)
    const pShare = isLast
      ? Math.max(0, totalProgress - pAllocated)
      : Math.floor((pWeights[i] / pSum) * totalProgress)
    uAllocated += uShare
    pAllocated += pShare
    result[eligible[i].id] = { understanding: uShare, progress: pShare }
  }

  return result
}

export function rollOptionalTaskOffer(
  cycle: number,
  offeredDefinitionIds: string[],
  activeOptionalTasks: OptionalTaskState[],
  isTutorialMode: boolean,
  isClosingPhase: boolean,
  rng: () => number,
  pool: readonly OptionalTaskDefinition[] = OPTIONAL_TASK_POOL,
  hasActiveMandatoryTasks: boolean = !isClosingPhase
): OptionalTaskState | null {
  if (isTutorialMode || cycle < 2 || cycle > 15) return null
  const activeCount = activeOptionalTasks.filter((t) => t.status === 'ACTIVE').length
  if (activeCount >= 2) return null

  const offeredSet = new Set(offeredDefinitionIds)
  const activeDefIds = new Set(activeOptionalTasks.map((t) => t.definitionId).filter(Boolean))
  const candidates = pool.filter(
    (def) =>
      def.minCycle <= cycle &&
      !offeredSet.has(def.id) &&
      !activeDefIds.has(def.id) &&
      // Jangan tawarkan Penelitian di Fase Penutup / saat 0 tugas wajib tersisa agar tidak kosong hadiah splash
      !(def.category === 'Penelitian' && (isClosingPhase || !hasActiveMandatoryTasks))
  )
  if (candidates.length === 0) return null

  const chance = isClosingPhase ? 0.35 : 0.24
  if (rng() >= chance) return null

  const chosen = candidates[Math.floor(rng() * candidates.length)]
  const isComp = chosen.category === 'Perlombaan'
  const compTarget = isComp ? COMPETITION_TARGETS.Universitas : null
  const lifespan = isComp ? 16 : 12

  return {
    id: `TSK-OPT-${chosen.id}` as TaskId,
    definitionId: chosen.id,
    category: chosen.category,
    name: chosen.name,
    description: chosen.description,
    status: 'ACTIVE',
    progress: 0,
    targetProgress: compTarget ? compTarget.progress : chosen.targetProgress,
    understanding: isComp ? 0 : undefined,
    targetUnderstanding: compTarget ? compTarget.understanding : undefined,
    currentTier: isComp ? 'Universitas' : undefined,
    completedTiers: isComp ? [] : undefined,
    ipaBoostAccumulated: isComp ? 0 : undefined,
    remainingBabak: lifespan,
    lifespanBabak: lifespan,
  }
}

export function getNextCompetitionTier(currentTier?: CompetitionTier): CompetitionTier | null {
  if (!currentTier) return 'Universitas'
  const idx = COMPETITION_TIER_ORDER.indexOf(currentTier)
  if (idx === -1 || idx >= COMPETITION_TIER_ORDER.length - 1) return null
  return COMPETITION_TIER_ORDER[idx + 1]
}

export function advanceOptionalCompetitionTier(
  optTask: OptionalTaskState
): OptionalTaskState | null {
  if (optTask.category !== 'Perlombaan') return null
  const currentTier = optTask.currentTier ?? 'Universitas'
  const nextTier = getNextCompetitionTier(currentTier)
  if (!nextTier) return null

  const nextTargets = COMPETITION_TARGETS[nextTier]
  return {
    ...optTask,
    status: 'ACTIVE',
    progress: 0,
    understanding: 0,
    targetProgress: nextTargets.progress,
    targetUnderstanding: nextTargets.understanding,
    currentTier: nextTier,
    remainingBabak: 16,
    lifespanBabak: 16,
  }
}

export function getCompetitionTierIpkDelta(tier: CompetitionTier): number {
  return COMPETITION_IPK_MODIFIERS[tier] ?? 0
}

export function calcRemainingPhasesUntilEnd(cycle: number, phase: Phase): number {
  return Math.max(0, calcSemesterRemainingBabak(cycle, phase) - 1)
}

export function getActiveCoursesForCharacter(characterId: CharacterId): CourseName[] {
  const matched = (
    jadwalJson as Array<{
      characterId?: string
      course?: string
      sessionType?: string
      totalActiveSessions?: number
    }>
  ).filter(
    (j) =>
      j.characterId === characterId &&
      j.course &&
      ((j.totalActiveSessions ?? 0) > 0 || Boolean(j.sessionType?.includes('Playable')))
  )
  return Array.from(new Set(matched.map((j) => j.course as CourseName)))
}

export function resolveEarlyCompletion(
  activeCourses: CourseName[],
  currentCourseUnderstanding: Record<CourseName, number>,
  cycle: number,
  phase: Phase,
  characterId: CharacterId,
  rng: () => number
): {
  remainingPhases: number
  bonusPoints: number
  bonusUnderstandingTotal: number
  distributedByCourse: Record<CourseName, number>
  nextCourseUnderstanding: Record<CourseName, number>
} {
  const remainingPhases = calcRemainingPhasesUntilEnd(cycle, phase)
  const bonusPoints = remainingPhases * EARLY_COMPLETION_PHASE_BONUS
  const bonusUnderstandingTotal = remainingPhases * EARLY_COMPLETION_UNDERSTANDING_PER_PHASE

  const nextCourseUnderstanding = { ...currentCourseUnderstanding }
  const distributedByCourse: Record<CourseName, number> = {}
  const targetCourses =
    activeCourses.length > 0 ? activeCourses : Object.keys(currentCourseUnderstanding)
  const cap = getCourseUnderstandingCap(characterId)

  if (targetCourses.length > 0) {
    for (let i = 0; i < remainingPhases; i++) {
      const picked = targetCourses[Math.floor(rng() * targetCourses.length)]
      const cur = nextCourseUnderstanding[picked] ?? 0
      const updated = Math.min(cap, cur + EARLY_COMPLETION_UNDERSTANDING_PER_PHASE)
      const actualGain = updated - cur
      nextCourseUnderstanding[picked] = updated
      if (actualGain > 0) {
        distributedByCourse[picked] = (distributedByCourse[picked] ?? 0) + actualGain
      }
    }
  }

  return {
    remainingPhases,
    bonusPoints,
    bonusUnderstandingTotal,
    distributedByCourse,
    nextCourseUnderstanding,
  }
}

export function createClosingStudyTasks(
  characterId: CharacterId,
  courseUnderstanding: Record<CourseName, number>
): { closingStudyTasks: ClosingStudyTask[]; taskRunStates: TaskRunState[] } {
  const activeCourses = getActiveCoursesForCharacter(characterId)
  const closingStudyTasks: ClosingStudyTask[] = []
  const taskRunStates: TaskRunState[] = []

  activeCourses.forEach((courseName, idx) => {
    const curUnd = courseUnderstanding[courseName] ?? 0
    if (curUnd >= CLOSING_STUDY_TARGET_UNDERSTANDING) return
    const id = `TSK-STUDY-${idx + 1}` as TaskId
    closingStudyTasks.push({
      id,
      courseName,
      understanding: curUnd,
      targetUnderstanding: CLOSING_STUDY_TARGET_UNDERSTANDING,
      isCompleted: false,
    })
    taskRunStates.push({
      id,
      characterId,
      course: courseName,
      courseId: courseName,
      name: `Lanjut Mempelajari ${courseName}`,
      scale: 'Kecil',
      targetUnderstanding: CLOSING_STUDY_TARGET_UNDERSTANDING,
      targetProgress: 0,
      progress: 0,
      lifespanBabak: 99,
      remainingBabak: 99,
      status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 16 },
      probability: 'Pasti',
      isCourseStudyTask: true,
    })
  })

  return { closingStudyTasks, taskRunStates }
}
