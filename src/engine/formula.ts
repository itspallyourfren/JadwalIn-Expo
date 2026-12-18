import {
  BURNOUT_STREAK,
  CLUTCH_SUBMIT_THRESHOLD,
  CYCLES_PER_CHAPTER,
  MAHIKA_BURNOUT_STREAK,
  MAHIKA_CODE_BLUE_MAX_PHASES,
  MENTAL_BURDEN_BY_SCALE,
  PHASES,
  STAT_MAX,
  STAT_MIN,
  SERUNI_TA_COURSE,
  TOTAL_CYCLES,
  UNDERSTANDING_CAP,
  UNDERSTANDING_CAP_RENDRA,
  UNDERSTANDING_CAP_RASHEED,
  UNDERSTANDING_CAP_SENJA,
  UNDERSTANDING_CAP_SERUNI,
  SENJA_TA_COURSE,
} from '../data/constants'
import type { CharacterId, ConditionState, Phase, PlayerStats, TaskId, TaskRunState } from '../data/types'

export const calcSemesterRemainingBabak = (cycle: number, phase: Phase): number => {
  const phaseIdx = PHASES.indexOf(phase)
  if (phaseIdx === -1 || cycle > TOTAL_CYCLES) return 0
  const phasesLeftInCurrentCycle = 4 - phaseIdx
  const fullCyclesLeft = Math.max(0, TOTAL_CYCLES - cycle)
  return fullCyclesLeft * 4 + phasesLeftInCurrentCycle
}

export const getTaskEffectiveRemainingBabak = (
  task: Pick<TaskRunState, 'scale' | 'remainingBabak' | 'isCourseStudyTask' | 'hardDeadlineCycle' | 'hardDeadlinePhase'>,
  cycle: number,
  phase: Phase
): number => {
  if (task.isCourseStudyTask) return 99
  const semBabak = calcSemesterRemainingBabak(cycle, phase)
  if (task.hardDeadlineCycle) {
    const phaseIdx = Math.max(0, PHASES.indexOf(phase))
    const dlPhaseIdx = Math.max(0, PHASES.indexOf(task.hardDeadlinePhase ?? 'Malam'))
    const curBabak = (cycle - 1) * 4 + phaseIdx
    const endBabak = (task.hardDeadlineCycle - 1) * 4 + dlPhaseIdx
    return Math.max(0, Math.min(semBabak, endBabak - curBabak + 1))
  }
  if (task.scale === 'Tugas Akhir') {
    return semBabak
  }
  return Math.min(task.remainingBabak, semBabak)
}

export const calcStageBoundDeadline = (
  startCycle: number,
  startPhase: Phase,
  durationBabak: number,
  minEndCycle?: number,
  minEndPhase?: Phase,
  phaseOffset: number = 0
): { deadlineCycle: number; deadlinePhase: Phase } => {
  const maxAbs = TOTAL_CYCLES * 4 - 1
  const startAbs = (Math.max(1, startCycle) - 1) * 4 + Math.max(0, PHASES.indexOf(startPhase))
  const windowEndAbs =
    minEndCycle !== undefined
      ? (Math.max(1, minEndCycle) - 1) * 4 + Math.max(0, PHASES.indexOf(minEndPhase ?? 'Malam')) + 8
      : 0
  const targetAbs = Math.min(maxAbs, Math.max(windowEndAbs, startAbs + Math.max(1, durationBabak) - 1 + phaseOffset))
  return {
    deadlineCycle: Math.floor(targetAbs / 4) + 1,
    deadlinePhase: PHASES[targetAbs % 4],
  }
}

export type TaskDeadlineInfo = {
  deadlineCycle: number
  deadlinePhase: Phase
  effectiveRemainingBabak: number
  label: string
  shortLabel: string
}

export const calcTaskDeadlineInfo = (
  task: Pick<TaskRunState, 'scale' | 'remainingBabak' | 'isCourseStudyTask' | 'hardDeadlineCycle' | 'hardDeadlinePhase'>,
  cycle: number,
  phase: Phase
): TaskDeadlineInfo => {
  if (task.isCourseStudyTask) {
    return {
      deadlineCycle: TOTAL_CYCLES,
      deadlinePhase: 'Malam',
      effectiveRemainingBabak: 99,
      label: 'Tanpa Tenggat',
      shortLabel: 'Santai',
    }
  }
  const effectiveRemaining = getTaskEffectiveRemainingBabak(task, cycle, phase)

  if (task.hardDeadlineCycle) {
    const dlPhase = task.hardDeadlinePhase ?? 'Malam'
    return {
      deadlineCycle: task.hardDeadlineCycle,
      deadlinePhase: dlPhase,
      effectiveRemainingBabak: effectiveRemaining,
      label: `Hari ${task.hardDeadlineCycle} (${dlPhase})`,
      shortLabel: `H${task.hardDeadlineCycle} ${dlPhase}`,
    }
  }

  if (task.scale === 'Tugas Akhir') {
    return {
      deadlineCycle: TOTAL_CYCLES,
      deadlinePhase: 'Malam',
      effectiveRemainingBabak: effectiveRemaining,
      label: `Hari ${TOTAL_CYCLES} (Malam)`,
      shortLabel: `H${TOTAL_CYCLES} Malam`,
    }
  }

  const phaseIdx = Math.max(0, PHASES.indexOf(phase))
  const curBabak = (cycle - 1) * 4 + phaseIdx
  const remaining = Math.max(1, effectiveRemaining)
  const targetBabak = Math.min(TOTAL_CYCLES * 4 - 1, curBabak + remaining - 1)

  const targetCycle = Math.floor(targetBabak / 4) + 1
  const targetPhase = PHASES[targetBabak % 4]

  return {
    deadlineCycle: targetCycle,
    deadlinePhase: targetPhase,
    effectiveRemainingBabak: effectiveRemaining,
    label: `Hari ${targetCycle} (${targetPhase})`,
    shortLabel: `H${targetCycle} ${targetPhase}`,
  }
}

export const clampStat = (
  val: number,
  min: number = STAT_MIN,
  max: number = STAT_MAX
): number => {
  return Math.max(min, Math.min(max, val))
}

export const getChapter = (cycle: number): number => {
  return Math.min(4, Math.max(1, Math.ceil(cycle / CYCLES_PER_CHAPTER)))
}

export const calcMentalBurden = (
  tasks: TaskRunState[],
  conditions?: ConditionState[],
  pinnedTaskIds?: TaskId[] | string | null,
  excludedTaskId?: string | null,
  extraBurden?: number,
  characterId?: CharacterId | string
): number => {
  let deskTaskIds: Set<TaskId> | null = null
  let excluded: string | null = excludedTaskId ?? null

  if (Array.isArray(pinnedTaskIds)) {
    deskTaskIds = new Set(pinnedTaskIds)
  } else if (typeof pinnedTaskIds === 'string') {
    excluded = pinnedTaskIds
  }

  const base = tasks
    .filter((t) => {
      if (t.status !== 'ACTIVE') return false
      if (t.isCourseStudyTask || t.isOptionalTask) return false
      if (deskTaskIds && !deskTaskIds.has(t.id)) return false
      if (excluded && t.id === excluded) return false
      return true
    })
    .reduce((acc, t) => {
      const scaleBurden = MENTAL_BURDEN_BY_SCALE[t.scale] ?? 1
      const initiationBurden = t.progress === 0 && (t.unstartedBabakCount ?? 0) >= 4 ? 1 : 0
      const easyRasheedExtra = characterId === 'CHR-23' ? 1 : 0
      return acc + scaleBurden + initiationBurden + easyRasheedExtra
    }, 0)
  const discount = conditions?.some((c) => c.key === 'buff_side_hustle') ? 1 : 0
  const rawBurden = Math.max(0, base - discount + (extraBurden ?? 0))
  const flooredBurden = conditions?.some((c) => c.key === 'senja_title_bodoh')
    ? Math.max(6, rawBurden)
    : rawBurden
  if (conditions?.some((c) => c.key === 'buff_sleep_clarity')) {
    return Math.min(1, flooredBurden)
  }
  return flooredBurden
}

export const calcProgressMultiplier = (
  understanding: number,
  stress: number,
  characterId?: CharacterId | string
): number => {
  const understandingMult = Math.min(2.0, 1 + Math.max(0, understanding) / 100)
  if (characterId === 'CHR-14') {
    return understandingMult
  }
  let stressMult = 1.0
  if (stress >= 10) {
    stressMult = 0.65
  } else if (stress >= 8) {
    stressMult = 0.85
  }
  return understandingMult * stressMult
}

export const calcProgressPercent = (
  progress: number,
  targetProgress: number
): number => {
  if (targetProgress <= 0) return 100
  const pct = (progress / targetProgress) * 100
  return Math.min(100.0, Math.round(pct * 10) / 10)
}

export const calcDailyTransition = (
  stats: PlayerStats,
  burden: number,
  tookSleepRest: boolean
): PlayerStats => {
  const nextEnergy = tookSleepRest
    ? 10
    : clampStat(stats.energy + 3, STAT_MIN, STAT_MAX)
  const nextJoy = stats.joy
  const stressDelta = burden >= 8 ? 1 : burden <= 5 ? -1 : 0
  const nextStress = clampStat(stats.stress + stressDelta, STAT_MIN, STAT_MAX)

  return {
    energy: nextEnergy,
    joy: nextJoy,
    stress: nextStress,
  }
}

export interface TensionMetrics {
  stressFactor: number
  burdenFactor: number
  deadlineFactor: number
  tensionIndex: number
  dimOpacity: number
  vignetteSpread: number
  vignetteOpacity: number
  heartbeatIntervalMs: number
}

export const calcTensionMetrics = (
  stress: number,
  mentalBurden: number,
  minRemainingBabak: number
): TensionMetrics => {
  const stressFactor = Math.min(1.0, Math.max(0, (stress - 4) / 6))
  const burdenFactor = Math.min(1.0, Math.max(0, (mentalBurden - 4) / 6))

  let deadlineFactor = 0
  if (minRemainingBabak <= 1) {
    deadlineFactor = 1.0
  } else if (minRemainingBabak <= 2) {
    deadlineFactor = 0.75
  } else if (minRemainingBabak <= 3) {
    deadlineFactor = 0.45
  } else if (minRemainingBabak <= 4) {
    deadlineFactor = 0.2
  }

  const tensionIndex = Math.min(
    1.0,
    stressFactor * 0.5 + burdenFactor * 0.25 + deadlineFactor * 0.35
  )

  const dimOpacity = tensionIndex > 0.08 ? Math.min(0.48, Math.round(tensionIndex * 0.52 * 100) / 100) : 0
  const vignetteSpread = Math.round(60 + tensionIndex * 140)
  const vignetteOpacity = tensionIndex > 0.08 ? Math.min(0.92, Math.round((0.2 + tensionIndex * 0.75) * 100) / 100) : 0
  const heartbeatIntervalMs = Math.max(680, Math.round(1180 - tensionIndex * 460))

  return {
    stressFactor,
    burdenFactor,
    deadlineFactor,
    tensionIndex,
    dimOpacity,
    vignetteSpread,
    vignetteOpacity,
    heartbeatIntervalMs,
  }
}

export const getCourseUnderstandingCap = (characterId?: CharacterId | string, courseName?: string): number => {
  if (characterId === 'CHR-09') return UNDERSTANDING_CAP_RENDRA
  if (characterId === 'CHR-10') return UNDERSTANDING_CAP_RASHEED
  if (characterId === 'CHR-13') {
    if (!courseName || courseName === SERUNI_TA_COURSE) return UNDERSTANDING_CAP_SERUNI
  }
  if (characterId === 'CHR-14') {
    if (!courseName || courseName === SENJA_TA_COURSE) return UNDERSTANDING_CAP_SENJA
  }
  return UNDERSTANDING_CAP
}

export const clampCourseUnderstanding = (
  val: number,
  characterId?: CharacterId | string,
  courseName?: string
): number => {
  return Math.max(0, Math.min(getCourseUnderstandingCap(characterId, courseName), val))
}

export const getBurnoutStreakThreshold = (characterId?: CharacterId | string): number => {
  return characterId === 'CHR-08' ? MAHIKA_BURNOUT_STREAK : BURNOUT_STREAK
}

export const checkBurnoutTrigger = (
  burnoutStreak: number,
  characterId?: CharacterId | string,
  isCodeBlue?: boolean
): boolean => {
  if (characterId === 'CHR-08') return false // Mahika never triggers standard Burnout directly; she enters Code Blue instead
  if (isCodeBlue) return false
  return burnoutStreak >= getBurnoutStreakThreshold(characterId)
}

export const checkMahikaCodeBlueRelapse = (codeBluePhasesCount: number): boolean => {
  return codeBluePhasesCount >= MAHIKA_CODE_BLUE_MAX_PHASES
}

export const getSkippedPhasesBetween = (
  prev: { cycle: number; phase: Phase },
  curr: { cycle: number; phase: Phase }
): Array<{ cycle: number; phase: Phase }> => {
  const prevIdx = (prev.cycle - 1) * 4 + PHASES.indexOf(prev.phase)
  const currIdx = (curr.cycle - 1) * 4 + PHASES.indexOf(curr.phase)
  const diff = currIdx - prevIdx

  if (diff <= 1) return []

  const skipped: Array<{ cycle: number; phase: Phase }> = []
  for (let i = prevIdx + 1; i < currIdx; i++) {
    const cycle = Math.floor(i / 4) + 1
    const phase = PHASES[i % 4] as Phase
    skipped.push({ cycle, phase })
  }
  return skipped
}

/**
 * Single source of truth for whether a Tugas Akhir qualifies for the 85% Clutch Submit button.
 */
export const canClutchSubmitTask = (
  run: { characterId?: CharacterId | string; cycle?: number } | null | undefined,
  task: Pick<TaskRunState, 'scale' | 'status' | 'progress' | 'targetProgress' | 'isAccApproved' | 'requiresScoreExplosion' | 'isScoreExplosionMet' | 'requiresFinalPerformance' | 'isFinalPerformanceMet'> | null | undefined
): boolean => {
  if (!run || !task) return false
  if (task.scale !== 'Tugas Akhir' || task.status !== 'ACTIVE') return false
  if (run.characterId === 'CHR-03' || run.characterId === 'CHR-08' || run.characterId === 'CHR-14') return false
  if (run.characterId === 'CHR-11' && !task.isAccApproved) return false
  if (task.requiresScoreExplosion && !task.isScoreExplosionMet) return false
  if (task.requiresFinalPerformance && !task.isFinalPerformanceMet) return false
  if (task.targetProgress <= 0 || task.progress >= task.targetProgress) return false
  return task.progress * 100 >= task.targetProgress * CLUTCH_SUBMIT_THRESHOLD
}

