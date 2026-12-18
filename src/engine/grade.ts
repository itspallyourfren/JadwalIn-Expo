// src/engine/grade.ts - Weighted Grade Rolling, GPA & Score Computation
import {
  CANONICAL_ACTIVE_COURSES,
  CANONICAL_CURRICULUM_SCORE_CAP,
  CLOSING_STUDY_COMPLETION_SCORE_BONUS,
  EARLY_COMPLETION_PHASE_BONUS,
  GRADE_HIERARCHY,
  GRADE_POINT_MAP,
  OPTIONAL_TASK_COMPLETION_SCORE_BONUS,
  OVERCAP_SCORE_PER_10,
  UNDERSTANDING_CAP_RENDRA,
} from '../data/constants'
import type { CharacterId, CourseName, Grade, RunSummary, TaskRunState } from '../data/types'
import { getCourseUnderstandingCap } from './formula'

type GradeWeightEntry = {
  min: number
  max: number
  lowest: Grade
  weights: { grade: Grade; weight: number }[]
}

const GRADE_TABLE: GradeWeightEntry[] = [
  { min: 0, max: 10, lowest: 'E', weights: [{ grade: 'E', weight: 1.0 }] },
  {
    min: 11,
    max: 25,
    lowest: 'D',
    weights: [
      { grade: 'D', weight: 0.45 },
      { grade: 'C-', weight: 0.35 },
      { grade: 'C', weight: 0.20 },
    ],
  },
  {
    min: 26,
    max: 35,
    lowest: 'C',
    weights: [
      { grade: 'C', weight: 0.35 },
      { grade: 'C+', weight: 0.40 },
      { grade: 'B-', weight: 0.20 },
      { grade: 'B', weight: 0.05 },
    ],
  },
  {
    min: 36,
    max: 45,
    lowest: 'C',
    weights: [
      { grade: 'C', weight: 0.15 },
      { grade: 'C+', weight: 0.30 },
      { grade: 'B-', weight: 0.35 },
      { grade: 'B', weight: 0.20 },
    ],
  },
  {
    min: 46,
    max: 58,
    lowest: 'B-',
    weights: [
      { grade: 'B-', weight: 0.20 },
      { grade: 'B', weight: 0.40 },
      { grade: 'B+', weight: 0.30 },
      { grade: 'A-', weight: 0.10 },
    ],
  },
  {
    min: 59,
    max: 70,
    lowest: 'B-',
    weights: [
      { grade: 'B-', weight: 0.05 },
      { grade: 'B', weight: 0.20 },
      { grade: 'B+', weight: 0.45 },
      { grade: 'A-', weight: 0.30 },
    ],
  },
  {
    min: 71,
    max: 80,
    lowest: 'B+',
    weights: [
      { grade: 'B+', weight: 0.30 },
      { grade: 'A-', weight: 0.50 },
      { grade: 'A', weight: 0.20 },
    ],
  },
  {
    min: 81,
    max: 90,
    lowest: 'B+',
    weights: [
      { grade: 'B+', weight: 0.10 },
      { grade: 'A-', weight: 0.40 },
      { grade: 'A', weight: 0.50 },
    ],
  },
  {
    min: 91,
    max: 100,
    lowest: 'A-',
    weights: [
      { grade: 'A-', weight: 0.20 },
      { grade: 'A', weight: 0.80 },
    ],
  },
  {
    min: 101,
    max: 119,
    lowest: 'A-',
    weights: [
      { grade: 'A-', weight: 0.25 },
      { grade: 'A', weight: 0.75 },
    ],
  },
  {
    min: 120,
    max: 120,
    lowest: 'A',
    weights: [
      { grade: 'A', weight: 1.0 },
    ],
  },
]

const sampleWeightedGrade = (
  entry: GradeWeightEntry,
  rng: () => number
): Grade => {
  const r = rng()
  let cumulative = 0
  for (const item of entry.weights) {
    cumulative += item.weight
    if (r <= cumulative) return item.grade
  }
  return entry.weights[entry.weights.length - 1].grade
}

const downgradeGrade = (grade: Grade, steps: number): Grade => {
  const idx = GRADE_HIERARCHY.indexOf(grade)
  if (idx === -1) return 'E'
  const newIdx = Math.min(GRADE_HIERARCHY.length - 1, idx + steps)
  return GRADE_HIERARCHY[newIdx]
}

export const rollGrade = (
  understanding: number,
  isClutch: boolean,
  joy: number,
  stress: number,
  rng: () => number,
  passiveTargetUnderstanding?: number,
  characterId?: CharacterId | string
): Grade => {
  const effectiveUnd =
    passiveTargetUnderstanding && passiveTargetUnderstanding > 120
      ? Math.min(120, Math.round((Math.max(0, understanding) / passiveTargetUnderstanding) * 120))
      : passiveTargetUnderstanding && passiveTargetUnderstanding > 0
        ? Math.min(120, Math.round((Math.max(0, understanding) / passiveTargetUnderstanding) * 100))
        : understanding
  let u = Math.max(0, Math.min(120, effectiveUnd))

  const isHighStressImmune = characterId === 'CHR-14'

  // Stres >= 8 mengunci bonus pemahaman over-cap (maksimal 100%), kecuali Senja (imun)
  if (!isHighStressImmune && stress >= 8 && u > 100) {
    u = 100
  }

  // Over-Cap Mastery: Jika mencapai 120% (dan bukan clutch submit darurat), fix nilai A
  if (u >= 120 && !isClutch) {
    return 'A'
  }

  const entry =
    GRADE_TABLE.find((e) => u >= e.min && u <= e.max) ?? GRADE_TABLE[0]

  let grade = sampleWeightedGrade(entry, rng)

  // Confidence Boost (Joy > 7): 1x reroll if lowest tier grade
  if (joy > 7 && grade === entry.lowest && entry.weights.length > 1) {
    grade = sampleWeightedGrade(entry, rng)
  }

  // Stress Penalty (stress >= 8): 25% chance downgrade 1 step, kecuali Senja (imun)
  if (!isHighStressImmune && stress >= 8 && rng() < 0.25) {
    grade = downgradeGrade(grade, 1)
  }

  // The 85% Rule: downgrade 1 tier (2 hierarchy steps)
  if (isClutch) {
    grade = downgradeGrade(grade, 2)
  }

  return grade
}

export const pointsToGrade = (pts: number): Grade => {
  if (pts >= 3.85) return 'A'
  if (pts >= 3.5) return 'A-'
  if (pts >= 3.15) return 'B+'
  if (pts >= 2.85) return 'B'
  if (pts >= 2.5) return 'B-'
  if (pts >= 2.15) return 'C+'
  if (pts >= 1.85) return 'C'
  if (pts >= 1.35) return 'C-'
  if (pts >= 0.85) return 'D'
  return 'E'
}

export const getProjectedGrade = (
  understanding: number,
  isPassive = false,
  taskCount = 1,
  passiveTargetUnderstanding?: number,
  activeCourseGrades?: Record<CourseName, Grade>
): Grade => {
  if (isPassive && taskCount === 0) {
    if (activeCourseGrades && Object.keys(activeCourseGrades).length > 0) {
      return calcPassiveCourseGrade(activeCourseGrades)
    }
    return 'A-'
  }
  const effectiveUnd =
    passiveTargetUnderstanding && passiveTargetUnderstanding > 120
      ? Math.min(120, Math.round((Math.max(0, understanding) / passiveTargetUnderstanding) * 120))
      : isPassive && passiveTargetUnderstanding && passiveTargetUnderstanding > 0
        ? Math.min(120, Math.round((Math.max(0, understanding) / passiveTargetUnderstanding) * 100))
        : understanding
  const u = Math.max(0, Math.min(120, effectiveUnd))
  if (u >= 120) return 'A'
  const entry = GRADE_TABLE.find((e) => u >= e.min && u <= e.max) ?? GRADE_TABLE[0]
  let bestGrade = entry.weights[0].grade
  let maxWeight = -1
  for (const w of entry.weights) {
    if (w.weight > maxWeight) {
      maxWeight = w.weight
      bestGrade = w.grade
    }
  }
  return bestGrade
}

export const calcPartialGrade = (
  progress: number,
  targetProgress: number,
  understanding: number,
  targetUnderstanding = 40
): Grade => {
  const safeTargetProg = Math.max(1, targetProgress)
  const progRatio = Math.max(0, Math.min(1.0, progress / safeTargetProg))

  // E tuh berarti emang ga diapa-apain atau cuma dikit banget (< 20% progres)
  if (progRatio < 0.20) {
    return 'E'
  }

  const safeTargetUnd = Math.max(1, targetUnderstanding)
  const undRatio = Math.max(0, Math.min(1.0, understanding / safeTargetUnd))

  // Fokus utama liat di progres (karena mungkin aja pemahaman full tapi progres ga kekejar)
  // Progres membatasi tier capaian maksimum:
  // >= 75% progres -> plafon toleransi maksimal C (2.0)
  // >= 50% progres -> C- (1.7)
  // >= 20% progres -> D (1.0)
  const composite = progRatio * 0.75 + undRatio * 0.25

  if (progRatio >= 0.75 || composite >= 0.80) {
    return 'C'
  }
  if (progRatio >= 0.50 || composite >= 0.55) {
    return 'C-'
  }
  if (progRatio >= 0.20 || composite >= 0.25) {
    return 'D'
  }
  return 'E'
}


export type CourseEvaluationResult = {
  gpa: number
  courseGrades: Record<CourseName, Grade>
}

export const calcPassiveCourseGrade = (
  activeGrades: Record<CourseName, Grade>
): Grade => {
  const grades = Object.values(activeGrades)
  if (grades.length === 0) return 'E'
  const totalPts = grades.reduce((sum, g) => sum + (GRADE_POINT_MAP[g] ?? 0.0), 0)
  return pointsToGrade(totalPts / grades.length)
}

export const evaluateCourseGradesAndGpa = (
  tasks: TaskRunState[],
  courseSks: Record<CourseName, number>,
  courseUnderstanding?: Record<CourseName, number>,
  passiveCourses?: CourseName[],
  _rng?: () => number,
  competitionIpkBonus: number = 0
): CourseEvaluationResult => {
  const passiveSet = new Set(passiveCourses ?? [])
  // Group mandatory tasks by course (exclude optional & closing study tasks) to prevent SKS duplication
  const courseTasksMap: Record<CourseName, TaskRunState[]> = {}
  for (const t of tasks) {
    if (t.isOptionalTask || t.isCourseStudyTask) continue
    if (!courseTasksMap[t.course]) courseTasksMap[t.course] = []
    courseTasksMap[t.course].push(t)
  }

  const allCourses = Array.from(
    new Set([...Object.keys(courseTasksMap), ...Object.keys(courseSks)])
  )

  const evaluatedCourses: { course: CourseName; grade: Grade; pts: number; sks: number }[] = []
  const needsInterpolation: { course: CourseName; sks: number }[] = []

  for (const course of allCourses) {
    const sks = courseSks[course] ?? 2
    const courseTasks = courseTasksMap[course] ?? []
    const completedTasks = courseTasks.filter((t) => t.status === 'COMPLETED')
    const failedCount = courseTasks.filter(
      (t) => t.status === 'DROPPED' || t.status === 'EXPIRED'
    ).length
    const understanding = courseUnderstanding?.[course] ?? 0
    const isPassive = passiveSet.has(course)

    if (courseTasks.length === 1) {
      // 1 Tugas: matkul mengadopsi nilai predikat tugas satu-satunya tersebut
      const t = courseTasks[0]
      let pts = 0
      let grade: Grade
      if (t.finalGrade && t.status === 'COMPLETED') {
        grade = t.finalGrade
        pts = GRADE_POINT_MAP[grade] ?? 0.0
      } else if (t.status === 'COMPLETED') {
        grade = 'B'
        pts = 3.0
      } else {
        const taskGrade = t.finalGrade ?? calcPartialGrade(
          t.progress ?? 0,
          t.targetProgress ?? 100,
          understanding,
          t.targetUnderstanding ?? 40
        )
        const taskPts = GRADE_POINT_MAP[taskGrade] ?? 0.0
        if (!isPassive && understanding > 0) {
          const baseUndPts =
            understanding >= 80 ? 3.0 :
            understanding >= 60 ? 2.7 :
            understanding >= 40 ? 2.3 :
            understanding >= 20 ? 2.0 :
            understanding >= 10 ? 1.0 : 0.0
          const lecturePts = Math.max(0.0, baseUndPts - 0.3)
          pts = Math.max(taskPts, lecturePts)
          grade = pointsToGrade(pts)
        } else {
          pts = taskPts
          grade = taskGrade
        }
      }
      evaluatedCourses.push({ course, grade, pts, sks })
    } else if (courseTasks.length > 1) {
      // > 1 Tugas: nilai matkul dihitung dari rata-rata predikat/poin tugas-tugasnya
      const taskPointsList = courseTasks.map((t) => {
        if (t.finalGrade) {
          return GRADE_POINT_MAP[t.finalGrade] ?? 0.0
        }
        if (t.status === 'COMPLETED') {
          return 2.0
        }
        const partialGrade = calcPartialGrade(
          t.progress ?? 0,
          t.targetProgress ?? 100,
          understanding,
          t.targetUnderstanding ?? 40
        )
        return GRADE_POINT_MAP[partialGrade] ?? 0.0
      })

      const taskAvg = taskPointsList.reduce((acc, p) => acc + p, 0) / taskPointsList.length
      let coursePts = 0

      if (completedTasks.length > 0) {
        const maxTargetUnd = completedTasks.reduce((m, t) => Math.max(m, t.targetUnderstanding ?? 0), 0)
        const refTargetUnd = completedTasks[0].targetUnderstanding
        const effectiveUnd =
          maxTargetUnd > 120
            ? Math.min(120, Math.round((Math.max(0, understanding) / maxTargetUnd) * 120))
            : isPassive && refTargetUnd && refTargetUnd > 0
              ? Math.min(120, Math.round((Math.max(0, understanding) / refTargetUnd) * 100))
              : understanding
        const undBonus = effectiveUnd >= 80 ? 0.2 : effectiveUnd >= 50 ? 0.1 : 0.0
        coursePts = Math.max(0.0, Math.min(4.0, taskAvg + undBonus - failedCount * 0.15))
      } else {
        const baseUndPts =
          understanding >= 80 ? 3.0 :
          understanding >= 60 ? 2.7 :
          understanding >= 40 ? 2.3 :
          understanding >= 20 ? 2.0 :
          understanding >= 10 ? 1.0 : 0.0
        const lecturePts = Math.max(0.0, baseUndPts - courseTasks.length * 0.3)
        coursePts = Math.max(taskAvg, lecturePts)
      }

      const grade = pointsToGrade(coursePts)
      evaluatedCourses.push({ course, grade, pts: coursePts, sks })
    } else if (!isPassive && understanding > 0) {
      // Mata kuliah aktif tanpa penugasan di jadwal, tapi dihadiri kuliahnya
      const coursePts =
        understanding >= 80 ? 3.3 :
        understanding >= 65 ? 3.0 :
        understanding >= 50 ? 2.7 :
        understanding >= 35 ? 2.0 :
        understanding >= 20 ? 1.0 : 0.0
      const grade = pointsToGrade(coursePts)
      evaluatedCourses.push({ course, grade, pts: coursePts, sks })
    } else if (!isPassive && understanding === 0) {
      // Mata kuliah aktif tapi bolos total / pemahaman 0
      evaluatedCourses.push({ course, grade: 'E', pts: 0.0, sks })
    } else {
      // isPassive && courseTasks.length === 0 -> Mata kuliah pasif / story-through tanpa sesi kuliah & tugas
      needsInterpolation.push({ course, sks })
    }
  }

  // Tahap Interpolasi Mata Kuliah Kosong
  const courseGrades: Record<CourseName, Grade> = {}
  let totalWeighted = 0
  let totalSks = 0

  for (const c of evaluatedCourses) {
    courseGrades[c.course] = c.grade
    totalWeighted += c.pts * c.sks
    totalSks += c.sks
  }

  if (needsInterpolation.length > 0) {
    if (evaluatedCourses.length > 0) {
      const activeGradeMap: Record<CourseName, Grade> = {}
      for (const c of evaluatedCourses) {
        activeGradeMap[c.course] = c.grade
      }
      const derivedGrade = calcPassiveCourseGrade(activeGradeMap)
      const derivedPts = GRADE_POINT_MAP[derivedGrade] ?? 0.0

      for (const emptyCourse of needsInterpolation) {
        courseGrades[emptyCourse.course] = derivedGrade
        totalWeighted += derivedPts * emptyCourse.sks
        totalSks += emptyCourse.sks
      }
    } else {
      for (const emptyCourse of needsInterpolation) {
        courseGrades[emptyCourse.course] = 'E'
        totalSks += emptyCourse.sks
      }
    }
  }

  const baseGpa = totalSks > 0 ? totalWeighted / totalSks : 0
  const gpa = Math.min(4.0, Math.round((baseGpa + Math.max(0, competitionIpkBonus)) * 100) / 100)
  return { gpa, courseGrades }
}

export const calcGpa = (
  tasks: TaskRunState[],
  courseSks: Record<CourseName, number>,
  courseUnderstanding?: Record<CourseName, number>,
  passiveCourses?: CourseName[],
  rng?: () => number,
  competitionIpkBonus: number = 0
): number => {
  return evaluateCourseGradesAndGpa(
    tasks,
    courseSks,
    courseUnderstanding,
    passiveCourses,
    rng,
    competitionIpkBonus
  ).gpa
}


const normalizeCourseUnderstandingForScore = (
  rawVal: number,
  courseName: CourseName,
  characterId: CharacterId | string | undefined,
  mandatoryTasks: TaskRunState[]
): number => {
  const baseCap = getCourseUnderstandingCap(characterId, courseName)
  const taskTargetUnd = mandatoryTasks
    .filter((t) => t.course === courseName)
    .reduce((m, t) => Math.max(m, t.targetUnderstanding ?? 0), 0)
  const inferredCap = !characterId && rawVal > 120 ? Math.max(baseCap, UNDERSTANDING_CAP_RENDRA) : baseCap
  const effectiveCap = Math.max(inferredCap, taskTargetUnd)
  const v = Math.max(0, Math.min(effectiveCap, rawVal))

  if (effectiveCap <= 120) {
    return v
  }
  // Courses whose 100%/120% mastery target scales up to effectiveCap (Seruni 250, Senja 300)
  if (taskTargetUnd > 120 || characterId === 'CHR-13' || characterId === 'CHR-14') {
    return (v / effectiveCap) * 120
  }
  // Expanded overcap pool characters (Rendra 200, Rasheed 160): 0..100 is base, 100..cap maps to 100..120
  if (v <= 100) {
    return v
  }
  return 100 + ((v - 100) / (effectiveCap - 100)) * 20
}

export const calcFinalScore = (
  gpa: number,
  tasks: TaskRunState[],
  courseUnderstanding: Record<CourseName, number>,
  joy: number,
  stress: number,
  remainingCycles: number,
  isClutch: boolean,
  isVictory: boolean,
  earlyCompletionBonusPoints: number = 0,
  completedClosingStudyCount: number = 0,
  characterId?: CharacterId | string,
  completedOptionalTasksCount?: number
): number => {
  const mandatoryTasks = tasks.filter((t) => !t.isCourseStudyTask && !t.isOptionalTask)
  const inferredCharId = characterId ?? mandatoryTasks[0]?.characterId ?? tasks[0]?.characterId

  let curriculumScore = 0
  if (mandatoryTasks.length > 0) {
    const totalTarget = mandatoryTasks.reduce(
      (acc, t) => acc + (t.targetProgress && t.targetProgress > 0 ? t.targetProgress : Math.max(1, t.progress || 100)),
      0
    )
    const totalEarned = mandatoryTasks
      .filter((t) => t.status === 'COMPLETED')
      .reduce((acc, t) => {
        const target = t.targetProgress && t.targetProgress > 0 ? t.targetProgress : Math.max(1, t.progress || 100)
        const rawProg = Math.max(0, t.submittedProgress ?? t.progress ?? target)
        return acc + Math.min(target, rawProg)
      }, 0)
    const completionRatio = totalTarget > 0 ? Math.min(1, totalEarned / totalTarget) : 0
    curriculumScore = Math.round(completionRatio * CANONICAL_CURRICULUM_SCORE_CAP)
  }

  const academicBase = gpa * 1000 + curriculumScore

  const courseEntries = Object.entries(courseUnderstanding ?? {})
  let understandingScore = 0
  if (courseEntries.length > 0) {
    let sumNormU = 0
    let sumNormOvercap = 0
    for (const [courseName, rawVal] of courseEntries) {
      const normU = normalizeCourseUnderstandingForScore(rawVal, courseName, inferredCharId, mandatoryTasks)
      sumNormU += normU
      sumNormOvercap += Math.max(0, normU - 100)
    }
    const canonicalTotalUnderstanding = (sumNormU / courseEntries.length) * CANONICAL_ACTIVE_COURSES
    const canonicalTotalOvercap = (sumNormOvercap / courseEntries.length) * CANONICAL_ACTIVE_COURSES
    const overcapScoreBonus = Math.floor((canonicalTotalOvercap + 1e-9) / 10) * OVERCAP_SCORE_PER_10
    understandingScore = Math.round(canonicalTotalUnderstanding * 5) + overcapScoreBonus
  }

  const derivedOptionalCount =
    completedOptionalTasksCount ??
    tasks.filter((t) => t.isOptionalTask && t.status === 'COMPLETED').length
  const optionalTaskBonus = Math.max(0, derivedOptionalCount) * OPTIONAL_TASK_COMPLETION_SCORE_BONUS
  const closingStudyBonus = Math.max(0, completedClosingStudyCount) * CLOSING_STUDY_COMPLETION_SCORE_BONUS
  const timeBonus =
    earlyCompletionBonusPoints > 0
      ? earlyCompletionBonusPoints
      : Math.max(0, remainingCycles) * 100
  const efficiencyBonus =
    understandingScore + joy * 50 + timeBonus + closingStudyBonus + optionalTaskBonus

  const failedCount = mandatoryTasks.filter(
    (t) => t.status === 'DROPPED' || t.status === 'EXPIRED'
  ).length
  const crisisPenalty =
    stress * 30 + failedCount * 250 + (isClutch ? 200 : 0)

  const mult = isVictory ? 1.25 : 0.75
  const raw = (academicBase + efficiencyBonus - crisisPenalty) * mult
  return Math.max(0, Math.round(raw))
}

export const reconcileArchiveRunScore = (run: RunSummary): RunSummary => {
  if (!run.activeTasks || run.activeTasks.length === 0 || !run.courseUnderstanding) {
    return run
  }
  const rawEarlyBonus = run.earlyCompletionBonusPoints ?? 0
  // Migrate legacy 850-per-phase early bonus to 250-per-phase if divisible by 850
  const normalizedEarlyBonus =
    rawEarlyBonus > 0 && rawEarlyBonus % 850 === 0
      ? (rawEarlyBonus / 850) * EARLY_COMPLETION_PHASE_BONUS
      : rawEarlyBonus
  const isVictory =
    run.isVictory ?? !['END_07', 'END_08', 'END_09', 'END_10'].includes(run.endingId)
  const isClutch = run.endingId === 'END_05'
  const remainingCycles =
    normalizedEarlyBonus > 0 ? 0 : Math.max(0, 16 - (run.finalCycle ?? 16))
  const closingCount = run.activeTasks.filter(
    (t) => t.isCourseStudyTask && t.status === 'COMPLETED'
  ).length
  const optionalCount = run.activeTasks.filter(
    (t) => t.isOptionalTask && t.status === 'COMPLETED'
  ).length

  const recalculatedScore = calcFinalScore(
    run.finalGpa,
    run.activeTasks,
    run.courseUnderstanding,
    run.finalJoy ?? 5,
    run.finalStress ?? 2,
    remainingCycles,
    isClutch,
    isVictory,
    normalizedEarlyBonus,
    closingCount,
    run.characterId,
    optionalCount
  )

  return {
    ...run,
    earlyCompletionBonusPoints: normalizedEarlyBonus || run.earlyCompletionBonusPoints,
    finalScore: recalculatedScore,
  }
}
