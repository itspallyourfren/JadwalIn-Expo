import jadwalJson from '../data/jadwal_kuliah.json'
import type {
  AchievementId,
  ActiveRunState,
  EndingId,
  GameStoreState,
  Grade,
  RestId,
  RunCommitmentPlan,
  RunSummary,
  TaskRunState,
  TechniqueId,
  TierRank,
} from '../data/types'
import { resolveEnding } from '../engine/ending'
import { calcFinalScore, evaluateCourseGradesAndGpa, calcPartialGrade, rollGrade } from '../engine/grade'
import { calcRunActionTiming, evaluateMaps15, pruneArchiveRuns } from '../engine/mapsReflection'
import { createRng } from '../engine/rng'
import {
  evaluateRunEndAchievements,
  reconcileRetroactiveAchievements,
} from '../engine/achievement'
import { getAchievementById } from '../data/achievementsData'

export const computeRunResolution = (
  run: ActiveRunState
): {
  endingId: EndingId
  gpa: number
  finalScore: number
  summary: RunSummary
  isVictory: boolean
  gradedTasks: TaskRunState[]
  courseGrades: Record<string, Grade>
} => {
  const sksMap: Record<string, number> = {}
  const passiveCourses: string[] = []
  for (const j of jadwalJson as Array<{
    characterId?: string
    course?: string
    sks?: number
    sessionType?: string
    totalActiveSessions?: number
  }>) {
    if (j.characterId === run.characterId && j.course && j.sks) {
      sksMap[j.course] = j.sks
      if (j.totalActiveSessions === 0 || (j.sessionType && j.sessionType.includes('Story-Through'))) {
        passiveCourses.push(j.course)
      }
    }
  }

  const rng = createRng(run.seed + run.cycle * 100 + run.stats.joy * 11)
  const eligibleTasks = run.activeTasks.filter(
    (t) => t.status !== 'QUEUED' && !t.isCourseStudyTask && !t.isOptionalTask
  )
  const gradedTasks = eligibleTasks.map((t) => {
    if (t.status === 'COMPLETED') {
      if (t.finalGrade) {
        return t
      }
      const prog = t.submittedProgress ?? t.progress
      const isCelynOvercap = run.characterId === 'CHR-03' && (prog >= 120 || (t.targetProgress > 0 && prog / t.targetProgress >= 1.2))
      if (isCelynOvercap) {
        return { ...t, finalGrade: 'A' as const }
      }
      const und = Math.max(t.submittedUnderstanding ?? 0, run.courseUnderstanding[t.course] ?? 0)
      const isClutch = !!run.isClutchSubmitted && t.scale === 'Tugas Akhir'
      const passiveTarget =
        t.targetUnderstanding > 120 || passiveCourses.includes(t.course)
          ? t.targetUnderstanding
          : undefined
      const grade = rollGrade(und, isClutch, run.stats.joy, run.stats.stress, rng, passiveTarget, run.characterId)
      return { ...t, finalGrade: grade }
    }
    // Toleransi tugas tidak tuntas / expired / dropped (fokus progres, max C, E jika < 20%)
    const und = run.courseUnderstanding[t.course] ?? 0
    const partialGrade = calcPartialGrade(t.progress, t.targetProgress, und, t.targetUnderstanding)
    return { ...t, finalGrade: partialGrade }
  })


  const celynTaBonus =
    run.characterId === 'CHR-03' &&
    gradedTasks.some(
      (t) =>
        t.scale === 'Tugas Akhir' &&
        t.status === 'COMPLETED' &&
        (t.submittedProgress ?? t.progress) >= t.targetProgress
    )
      ? 0.05
      : 0

  const { gpa, courseGrades } = evaluateCourseGradesAndGpa(
    gradedTasks,
    sksMap,
    run.courseUnderstanding,
    passiveCourses,
    rng,
    (run.competitionIpkBonus ?? 0) + celynTaBonus
  )
  const endingId: EndingId = run.finalEndingId ?? resolveEnding(run, gpa)
  const isVictory = !['END_07', 'END_08', 'END_09', 'END_10'].includes(endingId)

  const earlyCompletionBonusPoints = run.endgamePhase?.earlyCompletionBonusPoints ?? 0
  const completedClosingStudyCount = run.activeTasks.filter(
    (t) => t.isCourseStudyTask && t.status === 'COMPLETED'
  ).length
  const completedOptionalTasksCount = run.activeTasks.filter(
    (t) => t.isOptionalTask && t.status === 'COMPLETED'
  ).length
  const finalScore = calcFinalScore(
    gpa,
    gradedTasks,
    run.courseUnderstanding,
    run.stats.joy,
    run.stats.stress,
    16 - run.cycle,
    !!run.isClutchSubmitted,
    isVictory,
    earlyCompletionBonusPoints,
    completedClosingStudyCount,
    run.characterId,
    completedOptionalTasksCount
  )

  const maps15 = evaluateMaps15({ ...run, activeTasks: gradedTasks })
  const timing = calcRunActionTiming(run.actionHistory ?? [], run.runStartedAt, Date.now(), maps15)

  const summary: RunSummary = {
    runId: `RUN-${Date.now()}`,
    characterId: run.characterId,
    endingId,
    finalGpa: gpa,
    finalScore,
    finalStress: run.stats.stress,
    finalEnergy: run.stats.energy,
    finalJoy: run.stats.joy,
    completedTasksCount: gradedTasks.filter((t) => t.status === 'COMPLETED').length,
    date: new Date().toLocaleDateString('id-ID'),
    isVictory,
    finalCycle: run.cycle,
    finalPhase: run.phase,
    absenceCount: run.absenceCount,
    finalDeck: [...(run.deck ?? [])],
    avgCardDecisionMs: timing.avgCardDecisionMs,
    avgRestDecisionMs: timing.avgRestDecisionMs,
    runDurationMs: timing.runDurationMs,
    courseGrades: { ...courseGrades },
    courseUnderstanding: { ...(run.courseUnderstanding ?? {}) },
    activeTasks: gradedTasks,
    actionHistory: [...(run.actionHistory ?? [])],
    maps15,
    trainingGroupCode: run.trainingSession?.groupCode,
    trainingRunNumber: run.trainingSession?.runNumber,
    competitionIpkBonus: run.competitionIpkBonus,
    earlyCompletionBonusPoints,
    endgameChoiceMode: run.endgamePhase?.choiceMode,
  }

  return { endingId, gpa, finalScore, summary, isVictory, gradedTasks, courseGrades }
}

export const resolveFinalRunState = (stateTree: GameStoreState): Partial<GameStoreState> | null => {
  const run = stateTree.currentRun
  if (!run) return null

  const { endingId, gpa, finalScore, summary, isVictory, gradedTasks, courseGrades } = computeRunResolution(run)
  const nextTrainingArchive = { ...(stateTree.trainingArchive ?? {}) }

  if (run.trainingSession?.runNumber === 1 && summary.maps15) {
    const grp = run.trainingSession.groupCode
    const m = summary.maps15
    const weakest = [
      { k: 'initiation' as const, s: m.initiation.score, ifC: 'Tugas baru diterima dari dosen', thenA: 'Langsung kerjakan minimal 1 babak di hari yang sama' },
      { k: 'timeManagement' as const, s: m.timeManagement.score, ifC: 'Beban pikiran mendekati batas aman (>= 6)', thenA: 'Pecah tugas dengan Task Chunking atau susun prioritas' },
      { k: 'focusPersistence' as const, s: m.focusPersistence.score, ifC: 'Muncul ajakan nongkrong atau dilema kampus mendadak', thenA: 'Pasang kartu komitmen/perisai fokus dan tolak jalan pintas merugikan' },
    ].sort((a, b) => a.s - b.s)[0]
    const defaultPlan: RunCommitmentPlan = nextTrainingArchive[grp]?.plan ?? {
      focusDimension: weakest.k,
      ifCondition: weakest.ifC,
      thenAction: weakest.thenA,
      committedCardIds: ['TEK_31', 'TEK_02', 'TEK_01'],
    }
    summary.commitmentPlan = defaultPlan
    nextTrainingArchive[grp] = {
      groupCode: grp,
      characterId: run.characterId,
      endingId,
      finalGpa: gpa,
      finalScore,
      finalStress: run.stats.stress,
      completedTasksCount: summary.completedTasksCount,
      initiationScore: m.initiation.score,
      timeScore: m.timeManagement.score,
      focusScore: m.focusPersistence.score,
      overallScore: m.overallSelfRegulation,
      archetypeShortCode: m.archetype.shortCode,
      indicators: m.indicators,
      plan: defaultPlan,
    }
  }

  const nextGroupLocks = { ...(stateTree.groupCharacterLocks ?? {}) }
  if (run.trainingSession?.groupCode && !run.trainingSession.isAdmin) {
    nextGroupLocks[run.trainingSession.groupCode] = run.characterId
  }

  const prunedRuns = pruneArchiveRuns([summary, ...(stateTree.archive.completedRuns ?? [])])

  // --- Integrasi Capaian Akhir Semester (Run-End Achievements) ---
  const endingTierMap: Record<EndingId, TierRank> = {
    END_01: 'S',
    END_02: 'A',
    END_03: 'A',
    END_04: 'B',
    END_05: 'B',
    END_06: 'C',
    END_07: 'F',
    END_08: 'F',
    END_09: 'F',
    END_10: 'F',
  }
  const tierRank: TierRank = endingTierMap[endingId] ?? (gpa >= 3.75 ? 'S' : gpa >= 3.5 ? 'A' : gpa >= 3.0 ? 'B' : gpa >= 2.0 ? 'C' : 'F')

  const completedCount = gradedTasks.filter((t) => t.status === 'COMPLETED').length
  const completedRatio = gradedTasks.length > 0 ? completedCount / gradedTasks.length : 0

  const nextTierSStreak = tierRank === 'S' ? (stateTree.archive.consecutiveTierSStreak ?? 0) + 1 : 0
  const nextZeroAbsenceStreak = run.absenceCount === 0 ? (stateTree.archive.consecutiveZeroAbsenceStreak ?? 0) + 1 : 0

  const lifetimeTechs = Array.from(
    new Set([
      ...(stateTree.archive.lifetimeTechniquesUsed ?? []),
      ...(run.deck ?? []),
      ...(Object.keys(run.techniqueUsageCount ?? {}) as TechniqueId[]),
    ])
  )
  const lifetimeRests = Array.from(
    new Set([
      ...(stateTree.archive.lifetimeUniqueRestsUsed ?? []),
      ...(Object.keys(run.restUsageCount ?? {}) as RestId[]),
    ])
  )
  const lifetimeFallacies = Array.from(
    new Set([
      ...(stateTree.archive.lifetimeUniqueFallaciesExperienced ?? []),
      ...((run.deck ?? []).filter((id) => id.startsWith('FAL_')) as TechniqueId[]),
      ...(run.thinnedUniqueFallacies ?? []),
    ])
  )

  const currentUnlockedSet = new Set<AchievementId>(stateTree.archive.unlockedAchievements ?? [])
  const newlyUnlockedEnd = evaluateRunEndAchievements(
    {
      characterId: run.characterId,
      endingId,
      finalGpa: gpa,
      tierRank,
      absenceCount: run.absenceCount,
      isVictory,
      completedTasksRatio: completedRatio,
      courseGrades,
      courseUnderstanding: run.courseUnderstanding,
      maps15: summary.maps15,
      runDurationMs: summary.runDurationMs,
      isClutchSubmitted: !!run.isClutchSubmitted,
      rerollsUsedInRun: Math.max(0, 32 - (run.rerollsLeft ?? 0)),
      fallaciesInflowCount: run.fallaciesInflowCount ?? 0,
      deckContainsFallacy: (run.deck ?? []).some((id) => id.startsWith('FAL_')),
      survivedStress9Streak: run.survivedStress9Streak ?? 0,
      absenceInFirstHalf: run.absenceInFirstHalf ?? 0,
      hadCourseUnder30InMid: run.courseHadUnder30InMid ?? false,
      nindyaAllLockedDone: run.nindyaAllLockedDone ?? false,
      radenSocialRestTotal: run.radenSocialRestCount ?? 0,
      radenNightStudyTotal: run.radenNightStudyCount ?? 0,
      totalUnderstandingSum: Object.values(run.courseUnderstanding ?? {}).reduce((a, b) => a + b, 0),
      completedRunsArchive: stateTree.archive.completedRuns ?? [],
      consecutiveTierSStreak: nextTierSStreak,
      consecutiveZeroAbsenceStreak: nextZeroAbsenceStreak,
      bhumiStressConvertedToZero: run.bhumiStressConvertedToZero ?? false,
    },
    currentUnlockedSet
  )

  const allUnlockedAchievements = Array.from(
    new Set([...(stateTree.archive.unlockedAchievements ?? []), ...newlyUnlockedEnd])
  )
  const achievementDates = { ...(stateTree.archive.achievementUnlockDates ?? {}) }
  const nowIso = new Date().toISOString()
  for (const id of newlyUnlockedEnd) {
    if (!achievementDates[id]) achievementDates[id] = nowIso
  }

  const nextArchive = {
    unlockedEndings: Array.from(new Set([...(stateTree.archive.unlockedEndings ?? []), endingId])),
    completedRuns: prunedRuns,
    unlockedAchievements: allUnlockedAchievements,
    achievementUnlockDates: achievementDates,
    lifetimeTechniquesUsed: lifetimeTechs,
    lifetimeUniqueRestsUsed: lifetimeRests,
    lifetimeUniqueFallaciesExperienced: lifetimeFallacies,
    consecutiveTierSStreak: nextTierSStreak,
    consecutiveZeroAbsenceStreak: nextZeroAbsenceStreak,
    hasEarnedLegendaryStatus: stateTree.archive.hasEarnedLegendaryStatus,
  }

  const retroUnlocked = reconcileRetroactiveAchievements(nextArchive)
  for (const id of retroUnlocked) {
    if (!allUnlockedAchievements.includes(id)) {
      allUnlockedAchievements.push(id)
      achievementDates[id] = nowIso
      newlyUnlockedEnd.push(id)
    }
  }

  if (allUnlockedAchievements.includes('ACH_100')) {
    nextArchive.hasEarnedLegendaryStatus = true
  }

  nextArchive.unlockedAchievements = allUnlockedAchievements
  nextArchive.achievementUnlockDates = achievementDates

  const toastItem = newlyUnlockedEnd.length > 0 ? getAchievementById(newlyUnlockedEnd[0]) ?? null : null

  return {
    currentRun: {
      ...run,
      activeTasks: gradedTasks,
      finalEndingId: endingId,
      finalGpa: gpa,
      finalScore,
      courseGrades,
      gameState: isVictory ? 'STATE_RUN_COMPLETE' : 'STATE_GAME_OVER',
    },
    archive: nextArchive,
    activeAchievementToast: toastItem,
    trainingArchive: nextTrainingArchive,
    groupCharacterLocks: nextGroupLocks,
  }
}
