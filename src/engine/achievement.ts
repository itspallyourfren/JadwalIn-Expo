// src/engine/achievement.ts - Pure Engine Evaluator for 158 Capaian Mahasiswa Jadwal-In!
import { ACHIEVEMENTS_DATA } from '../data/achievementsData'
import type {
  AchievementId,
  ActiveRunState,
  CharacterId,
  EndingId,
  GameStoreState,
  Grade,
  Maps15Evaluation,
  RestId,
  RunSummary,
  TechniqueId,
  TierRank,
} from '../data/types'

export interface RuntimeAchievementContext {
  actionType?: 'CARD' | 'REST' | 'TASK' | 'EVENT' | 'THINNING' | 'CHOICE' | 'PUZZLE'
  cardId?: TechniqueId
  restId?: RestId
  completedTaskId?: string
  freewritingClearedFreeze?: boolean
  selfCompassionUsed?: boolean
  practiceTestHardSuccess?: boolean
  judgmentAccurate?: boolean
  ifThenFulfilled?: boolean
  sleepConsolidationPaid?: boolean
  powerNapNsdrSuccess?: boolean
  studyGroupProductive?: boolean
  incubationEureka?: boolean
  deliberateRaisedLowest?: boolean
  radenSocialRest?: boolean
  fabianJokiSuccess?: boolean
  divanEducativeRest?: boolean
  bhumiStressZero?: boolean
  rendraCarpeDiem?: boolean
  rasheedSudokuClean?: boolean
  piaReactionCount?: number
  thinnedFallacyId?: TechniqueId
  natureBreakRelieved?: boolean
}

export interface RunEndAchievementContext {
  characterId: CharacterId
  endingId: EndingId
  finalGpa: number
  tierRank: TierRank
  absenceCount: number
  isVictory: boolean
  completedTasksRatio: number
  courseGrades?: Record<string, Grade>
  courseUnderstanding?: Record<string, number>
  maps15?: Maps15Evaluation
  runDurationMs?: number
  isClutchSubmitted?: boolean
  rerollsUsedInRun?: number
  fallaciesInflowCount?: number
  deckContainsFallacy?: boolean
  peakStressEver?: number
  survivedStress9Streak?: number
  absenceInFirstHalf?: number
  hadCourseUnder30InMid?: boolean
  nindyaAllLockedDone?: boolean
  radenSocialRestTotal?: number
  radenNightStudyTotal?: number
  totalUnderstandingSum?: number
  completedRunsArchive?: RunSummary[]
  consecutiveTierSStreak?: number
  consecutiveZeroAbsenceStreak?: number
  bhumiStressConvertedToZero?: boolean
}

const REGULAR_CHARACTERS: readonly CharacterId[] = [
  'CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06'
]

const EXPERT_CHARACTERS: readonly CharacterId[] = [
  'CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12'
]

const ALL_CHARACTERS: readonly CharacterId[] = [...REGULAR_CHARACTERS, ...EXPERT_CHARACTERS]

const VICTORY_ENDINGS: readonly EndingId[] = [
  'END_01', 'END_02', 'END_03', 'END_04', 'END_05', 'END_06'
]

const DEFEAT_ENDINGS: readonly EndingId[] = [
  'END_07', 'END_08', 'END_09', 'END_10'
]

/**
 * Evaluasi capaian saat aksi gameplay berjalan (Runtime)
 */
export const evaluateRuntimeAchievements = (
  run: ActiveRunState,
  unlockedSet: ReadonlySet<AchievementId>,
  ctx: RuntimeAchievementContext = {}
): AchievementId[] => {
  const newlyUnlocked: AchievementId[] = []
  const unlock = (id: AchievementId) => {
    if (!unlockedSet.has(id) && !newlyUnlocked.includes(id)) {
      newlyUnlocked.push(id)
    }
  }

  const techUsage = run.techniqueUsageCount ?? {}
  const stats = run.stats ?? { energy: 5, joy: 5, stress: 0 }
  const hand = run.hand ?? []

  // --- PILAR 1: TEKNIK & REGULASI BELAJAR ---
  if ((techUsage['TEK_01'] ?? 0) >= 5) unlock('ACH_002')
  if ((techUsage['TEK_02'] ?? 0) >= 3) unlock('ACH_003')
  if ((techUsage['TEK_15'] ?? 0) >= 3) unlock('ACH_004')
  if ((techUsage['TEK_16'] ?? 0) >= 3) unlock('ACH_005')
  if ((techUsage['TEK_12'] ?? 0) >= 3) unlock('ACH_006')
  if ((techUsage['TEK_20'] ?? 0) >= 3) unlock('ACH_007')
  if ((techUsage['TEK_21'] ?? 0) >= 3) unlock('ACH_008')
  if ((techUsage['TEK_10'] ?? 0) >= 3) unlock('ACH_009')
  if ((techUsage['TEK_25'] ?? 0) >= 3) unlock('ACH_010')
  if ((run.morningFrogPlayedCount?.['TEK_09'] ?? 0) >= 3) unlock('ACH_011')
  if ((techUsage['TEK_32'] ?? 0) >= 3) unlock('ACH_012')
  if ((techUsage['TEK_31'] ?? 0) >= 4) unlock('ACH_013')
  if ((run.pinnedTaskIds?.length ?? 0) >= 3) unlock('ACH_018')

  // ACH_019: Pomodoro lalu Active Recall pada babak berurutan
  if (
    run.consecutivePhaseTechniques &&
    run.consecutivePhaseTechniques[0] === 'TEK_01' &&
    run.consecutivePhaseTechniques[1] === 'TEK_16'
  ) {
    unlock('ACH_019')
  }

  // --- PILAR 2: KESEHATAN MENTAL & REHAT ---
  if ((run.peakStress ?? 0) >= 8 && stats.stress <= 3 && run.burnoutStreak === 0) unlock('ACH_021')
  if (run.activeConditions?.some((c) => c.key === 'theZone')) unlock('ACH_022')
  if (run.isClutchSubmitted) unlock('ACH_024')
  if ((run.eventsResolvedCount ?? 0) >= 3) unlock('ACH_025')
  if ((run.eventsResolvedCount ?? 0) >= 5) unlock('ACH_034')
  if ((run.consecutiveZeroStressEvents ?? 0) >= 3) unlock('ACH_035')
  if (stats.energy >= 10) unlock('ACH_037')
  if ((run.consecutiveJoy10Streak ?? 0) >= 3) unlock('ACH_038')
  if (ctx.actionType === 'REST' && stats.stress <= 0) unlock('ACH_039')
  if ((run.restUsageCount?.['IST_08'] ?? 0) >= 3) unlock('ACH_033')
  if ((run.restUsageCount?.['IST_01'] ?? 0) >= 3) unlock('ACH_031')
  if ((run.restUsageCount?.['IST_03'] ?? 0) >= 3) unlock('ACH_032')
  if (Object.keys(run.restUsageCount ?? {}).length >= 4) unlock('ACH_023')

  // --- PILAR 3: AKADEMIK RUNTIME ---
  const understandings = Object.values(run.courseUnderstanding ?? {})
  if (understandings.some((val) => val >= 120)) unlock('ACH_042')
  const completedTasks = (run.activeTasks ?? []).filter((t) => t.status === 'COMPLETED')
  if (completedTasks.length >= 1) unlock('ACH_001')
  if (completedTasks.some((t) => t.scale === 'Tugas Akhir')) unlock('ACH_049')
  if (completedTasks.filter((t) => t.scale === 'Sedang').length >= 3) unlock('ACH_053')
  if (completedTasks.filter((t) => t.scale === 'Besar').length >= 2) unlock('ACH_054')

  // --- PILAR 4: KARAKTER FEATS RUNTIME ---
  if (run.characterId === 'CHR-03' && (run.consecutiveJoy10Streak ?? 0) >= 4) unlock('ACH_075')
  if (ctx.fabianJokiSuccess || run.fabianSideHustleJokiSuccess) unlock('ACH_076')
  if ((run.divanEducativeRestCount ?? 0) >= 3) unlock('ACH_077')
  if (ctx.bhumiStressZero || run.bhumiStressConvertedToZero) unlock('ACH_079')
  if (run.characterId === 'CHR-08' && run.activeConditions?.some((c) => c.key === 'theZone') && !run.isCodeBlue) unlock('ACH_080')
  if (ctx.rendraCarpeDiem || run.rendraDrewCarpeDiem) unlock('ACH_081')
  if (ctx.rasheedSudokuClean || run.rasheedSolvedSudoku4x4WithoutHint) unlock('ACH_082')
  if ((run.piaUniqueReactionsSynthesized ?? 0) >= 5 || (ctx.piaReactionCount ?? 0) >= 5) unlock('ACH_084')

  // --- PILAR 5: MOMEN KAMPUS RUNTIME ---
  if ((run.malamRerollCount ?? 0) >= 2) unlock('ACH_098')
  if ((run.consecutiveStudyStreakWithoutRest ?? 0) >= 4 && stats.stress < 7) unlock('ACH_097')

  // --- KLUSTER BARU: FALLACIES (ACH_122 s.d. ACH_126) ---
  if ((run.thinnedFallacyCount ?? 0) >= 1 || Boolean(ctx.thinnedFallacyId)) unlock('ACH_122')
  if (hand.includes('FAL_01') && ctx.actionType === 'TASK' && ctx.completedTaskId) unlock('ACH_123')
  if (hand.includes('FAL_03') && (run.activeTasks ?? []).some((t) => t.progress >= t.targetProgress)) unlock('ACH_124')
  if (hand.includes('FAL_05') && stats.joy >= 6) unlock('ACH_125')
  if ((run.thinnedUniqueFallacies?.length ?? 0) >= 2) unlock('ACH_126')

  // --- KLUSTER BARU: INTERACTIVE CHOICES & V2 CARDS ---
  if ((run.ifThenPlanFulfilledCount ?? 0) >= 1 || ctx.ifThenFulfilled) unlock('ACH_129')
  if ((run.ifThenPlanFulfilledCount ?? 0) >= 3 && (run.failedIfThenCount ?? 0) === 0) unlock('ACH_130')
  if ((run.judgmentOfLearningAccurateCount ?? 0) >= 1 || ctx.judgmentAccurate) unlock('ACH_131')
  if ((run.judgmentOfLearningAccurateCount ?? 0) >= 3) unlock('ACH_132')
  if (run.practiceTestHardSuccess || ctx.practiceTestHardSuccess) unlock('ACH_133')
  if ((techUsage['TEK_47'] ?? 0) >= 3) unlock('ACH_134')
  if ((run.sleepConsolidationPayoutReceived ?? 0) >= 1 || ctx.sleepConsolidationPaid) unlock('ACH_135')
  if ((run.sleepConsolidationPayoutReceived ?? 0) >= 3) unlock('ACH_136')

  if (ctx.powerNapNsdrSuccess) unlock('ACH_137')
  if ((techUsage['TEK_41'] ?? 0) >= 3) unlock('ACH_138')
  if (ctx.natureBreakRelieved) unlock('ACH_139')
  if ((techUsage['TEK_43'] ?? 0) >= 3) unlock('ACH_140')
  if (ctx.studyGroupProductive) unlock('ACH_141')
  if ((techUsage['TEK_45'] ?? 0) >= 2) unlock('ACH_142')
  if ((techUsage['TEK_46'] ?? 0) >= 3) unlock('ACH_143')
  if ((techUsage['TEK_50'] ?? 0) >= 2) unlock('ACH_144')
  if ((techUsage['TEK_51'] ?? 0) >= 3) unlock('ACH_145')
  if (ctx.freewritingClearedFreeze || run.freewritingBrokeTaskFreeze) unlock('ACH_146')
  if (ctx.selfCompassionUsed || run.selfCompassionUsedAfterStall) unlock('ACH_147')
  if (run.spacedEchoPlayedAcrossChapters) unlock('ACH_148')
  if ((techUsage['TEK_55'] ?? 0) >= 2) unlock('ACH_149')
  if (ctx.incubationEureka || run.incubationEurekaTriggered) unlock('ACH_150')
  if ((techUsage['TEK_57'] ?? 0) >= 3) unlock('ACH_151')
  if (ctx.deliberateRaisedLowest || run.deliberatePracticeRaisedLowestCourse) unlock('ACH_152')
  if ((techUsage['TEK_43'] ?? 0) >= 1 && (techUsage['TEK_44'] ?? 0) >= 1) unlock('ACH_153')
  if (
    (techUsage['TEK_41'] ?? 0) >= 1 &&
    (techUsage['TEK_42'] ?? 0) >= 1 &&
    (techUsage['TEK_56'] ?? 0) >= 1
  ) {
    unlock('ACH_154')
  }

  // Hand & LTM Capacity
  if (hand.length >= 5) unlock('ACH_156')
  if ((run.longTermMemoryPile?.length ?? 0) >= 2) unlock('ACH_157')

  return newlyUnlocked
}

/**
 * Evaluasi capaian saat semester berakhir di KHS (Run-End)
 */
export const evaluateRunEndAchievements = (
  ctx: RunEndAchievementContext,
  unlockedSet: ReadonlySet<AchievementId>
): AchievementId[] => {
  const newlyUnlocked: AchievementId[] = []
  const unlock = (id: AchievementId) => {
    if (!unlockedSet.has(id) && !newlyUnlocked.includes(id)) {
      newlyUnlocked.push(id)
    }
  }

  const {
    characterId,
    endingId,
    finalGpa,
    tierRank,
    absenceCount,
    isVictory,
    completedTasksRatio,
    courseGrades = {},
    courseUnderstanding = {},
    maps15,
    runDurationMs = 0,
    isClutchSubmitted = false,
    rerollsUsedInRun = 0,
    fallaciesInflowCount = 0,
    deckContainsFallacy = false,
    survivedStress9Streak = 0,
    absenceInFirstHalf = 0,
    hadCourseUnder30InMid = false,
    nindyaAllLockedDone = false,
    radenSocialRestTotal = 0,
    radenNightStudyTotal = 0,
    totalUnderstandingSum = 0,
    completedRunsArchive = [],
    consecutiveTierSStreak = 0,
    consecutiveZeroAbsenceStreak = 0,
  } = ctx

  const allCompletedRuns = [...completedRunsArchive]
  const completedCharIds = new Set(allCompletedRuns.map((r) => r.characterId))
  completedCharIds.add(characterId)

  // --- PILAR 1: MAPS-15 & BEBAS SKS ---
  if (maps15 && maps15.overallSelfRegulation >= 75) unlock('ACH_020')

  // --- PILAR 2: KESEHATAN MENTAL AKHIR SEMESTER ---
  if (endingId !== 'END_07' && endingId !== 'END_08') unlock('ACH_026')
  if (survivedStress9Streak >= 2) unlock('ACH_040')

  // --- PILAR 3: PRESTASI AKADEMIK ---
  if (absenceCount === 0) unlock('ACH_041')

  const grades = Object.values(courseGrades)
  if (grades.length > 0 && grades.every((g) => ['A', 'A-', 'B+'].includes(g))) {
    unlock('ACH_043')
  }

  if (tierRank === 'S') unlock('ACH_044')
  if (finalGpa >= 4.0) unlock('ACH_045')
  if (completedTasksRatio >= 1.0) unlock('ACH_046')
  if (tierRank === 'A' || tierRank === 'S') unlock('ACH_048')

  const understandings = Object.values(courseUnderstanding)
  if (understandings.length > 0 && understandings.every((u) => u >= 80)) {
    unlock('ACH_050')
  }

  if (hadCourseUnder30InMid && grades.some((g) => ['A', 'A-', 'B+', 'B'].includes(g))) {
    unlock('ACH_051')
  }

  if (absenceInFirstHalf === 0) unlock('ACH_052')

  if (grades.length > 0 && !grades.some((g) => ['C', 'C-', 'D', 'E'].includes(g))) {
    unlock('ACH_055')
  }

  const gradeACount = grades.filter((g) => g === 'A').length
  if (gradeACount >= 4) unlock('ACH_056')

  if (finalGpa >= 3.75 && runDurationMs > 0 && runDurationMs <= 720000) unlock('ACH_058')

  const understandingSum = totalUnderstandingSum > 0
    ? totalUnderstandingSum
    : understandings.reduce((a, b) => a + b, 0)
  if (understandingSum >= 400) unlock('ACH_059')

  // Quadruple Crown
  if (tierRank === 'S' && finalGpa >= 4.0 && absenceCount === 0 && completedTasksRatio >= 1.0) {
    unlock('ACH_060')
  }

  // --- PILAR 4: KELULUSAN KARAKTER ---
  const charAchievementMap: Partial<Record<CharacterId, AchievementId>> = {
    'CHR-01': 'ACH_061',
    'CHR-02': 'ACH_062',
    'CHR-03': 'ACH_063',
    'CHR-04': 'ACH_064',
    'CHR-05': 'ACH_065',
    'CHR-06': 'ACH_066',
    'CHR-07': 'ACH_067',
    'CHR-08': 'ACH_068',
    'CHR-09': 'ACH_069',
    'CHR-10': 'ACH_070',
    'CHR-11': 'ACH_071',
    'CHR-12': 'ACH_072',
  }
  if (charAchievementMap[characterId]) {
    unlock(charAchievementMap[characterId])
  }

  // Karakter Khusus Feat Akhir Run
  if (characterId === 'CHR-01' && radenSocialRestTotal >= 4 && radenNightStudyTotal === 0) {
    unlock('ACH_073')
  }
  if (characterId === 'CHR-07' && ctx.bhumiStressConvertedToZero) {
    unlock('ACH_079')
  }
  if (characterId === 'CHR-11' && nindyaAllLockedDone) {
    unlock('ACH_083')
  }

  // Kelompok Karakter
  if (REGULAR_CHARACTERS.every((c) => completedCharIds.has(c))) unlock('ACH_085')
  if (EXPERT_CHARACTERS.every((c) => completedCharIds.has(c))) unlock('ACH_086')
  if (ALL_CHARACTERS.every((c) => completedCharIds.has(c))) unlock('ACH_087')

  // --- PILAR 5: SPECIAL RUN-END FEATS ---
  if (completedTasksRatio >= 1.0 && !isClutchSubmitted) unlock('ACH_096')
  if (rerollsUsedInRun === 0 && isVictory) unlock('ACH_099')

  // Fallacy Run-End Feats
  if (fallaciesInflowCount === 0 && isVictory) unlock('ACH_121')
  if (['S', 'A'].includes(tierRank) && deckContainsFallacy) unlock('ACH_127')
  if (tierRank === 'S' && fallaciesInflowCount === 0) unlock('ACH_158')

  // --- PILAR 6: SPEEDRUN (CONTINUOUS) ---
  if (isVictory && runDurationMs > 0) {
    if (runDurationMs <= 900000) unlock('ACH_101') // <= 15 min
    if (runDurationMs <= 600000) unlock('ACH_102') // <= 10 min
    if (runDurationMs <= 420000) unlock('ACH_103') // <= 7 min
    if (runDurationMs <= 300000) unlock('ACH_104') // <= 5 min

    if (tierRank === 'S') {
      if (runDurationMs <= 900000) unlock('ACH_105')
      if (runDurationMs <= 600000) unlock('ACH_106')
      if (runDurationMs <= 420000) unlock('ACH_107')
      if (runDurationMs <= 300000) unlock('ACH_108')
    }
  }

  // Streak Tier S
  if (consecutiveTierSStreak >= 2) unlock('ACH_113')
  if (consecutiveTierSStreak >= 3) unlock('ACH_114')
  if (consecutiveTierSStreak >= 4) unlock('ACH_115')
  if (consecutiveTierSStreak >= 5) unlock('ACH_116')

  // Streak Presensi
  if (consecutiveZeroAbsenceStreak >= 2) unlock('ACH_117')
  if (consecutiveZeroAbsenceStreak >= 3) unlock('ACH_118')
  if (consecutiveZeroAbsenceStreak >= 4) unlock('ACH_119')
  if (consecutiveZeroAbsenceStreak >= 5) unlock('ACH_120')

  return newlyUnlocked
}

/**
 * Rekonsiliasi arsip global secara retroaktif membaca riwayat akun pemain
 */
export const reconcileRetroactiveAchievements = (
  archive: GameStoreState['archive']
): AchievementId[] => {
  const currentUnlocked = new Set<AchievementId>(archive.unlockedAchievements ?? [])
  const newlyUnlocked: AchievementId[] = []
  const unlock = (id: AchievementId) => {
    if (!currentUnlocked.has(id) && !newlyUnlocked.includes(id)) {
      newlyUnlocked.push(id)
    }
  }

  const completed = archive.completedRuns ?? []
  const totalCompleted = completed.length

  // Total Semester Diselesaikan (Jam Terbang)
  if (totalCompleted >= 5) unlock('ACH_109')
  if (totalCompleted >= 15) unlock('ACH_110')
  if (totalCompleted >= 30) unlock('ACH_111')
  if (totalCompleted >= 50) unlock('ACH_112')

  // Endings
  const unlockedEndings = new Set<EndingId>(archive.unlockedEndings ?? [])
  for (const r of completed) {
    if (r.endingId) unlockedEndings.add(r.endingId)
  }
  if (unlockedEndings.size >= 10) unlock('ACH_090')
  const victoryCount = Array.from(unlockedEndings).filter((e) => VICTORY_ENDINGS.includes(e)).length
  if (victoryCount >= 6) unlock('ACH_091')
  const defeatCount = Array.from(unlockedEndings).filter((e) => DEFEAT_ENDINGS.includes(e)).length
  if (defeatCount >= 1) unlock('ACH_092')

  // Karakter yang pernah diselesaikan
  const completedCharIds = new Set(completed.map((r) => r.characterId))
  const charAchievementMap: Partial<Record<CharacterId, AchievementId>> = {
    'CHR-01': 'ACH_061',
    'CHR-02': 'ACH_062',
    'CHR-03': 'ACH_063',
    'CHR-04': 'ACH_064',
    'CHR-05': 'ACH_065',
    'CHR-06': 'ACH_066',
    'CHR-07': 'ACH_067',
    'CHR-08': 'ACH_068',
    'CHR-09': 'ACH_069',
    'CHR-10': 'ACH_070',
    'CHR-11': 'ACH_071',
    'CHR-12': 'ACH_072',
  }
  for (const cid of completedCharIds) {
    if (charAchievementMap[cid]) unlock(charAchievementMap[cid])
  }
  if (REGULAR_CHARACTERS.every((c) => completedCharIds.has(c))) unlock('ACH_085')
  if (EXPERT_CHARACTERS.every((c) => completedCharIds.has(c))) unlock('ACH_086')
  if (ALL_CHARACTERS.every((c) => completedCharIds.has(c))) unlock('ACH_087')

  // Lifetime Techniques & Fallacies
  const lifetimeTechCount = archive.lifetimeTechniquesUsed?.length ?? 0
  if (lifetimeTechCount >= 25) unlock('ACH_088')
  if (lifetimeTechCount >= 39) unlock('ACH_089')
  if (lifetimeTechCount >= 58) unlock('ACH_155')

  const lifetimeFallaciesCount = archive.lifetimeUniqueFallaciesExperienced?.length ?? 0
  if (lifetimeFallaciesCount >= 5) unlock('ACH_128')

  const lifetimeRestsCount = archive.lifetimeUniqueRestsUsed?.length ?? 0
  if (lifetimeRestsCount >= 8) unlock('ACH_094')

  // Streaks
  if ((archive.consecutiveTierSStreak ?? 0) >= 2) unlock('ACH_113')
  if ((archive.consecutiveTierSStreak ?? 0) >= 3) unlock('ACH_114')
  if ((archive.consecutiveTierSStreak ?? 0) >= 4) unlock('ACH_115')
  if ((archive.consecutiveTierSStreak ?? 0) >= 5) unlock('ACH_116')

  if ((archive.consecutiveZeroAbsenceStreak ?? 0) >= 2) unlock('ACH_117')
  if ((archive.consecutiveZeroAbsenceStreak ?? 0) >= 3) unlock('ACH_118')
  if ((archive.consecutiveZeroAbsenceStreak ?? 0) >= 4) unlock('ACH_119')
  if ((archive.consecutiveZeroAbsenceStreak ?? 0) >= 5) unlock('ACH_120')

  // ACH_100: Mahasiswa Legendaris Kampus
  // Terbuka jika sudah mengoleksi 157 capaian lainnya atau sudah berstatus legendary
  const totalEffectiveUnlocked = currentUnlocked.size + newlyUnlocked.length
  if (
    archive.hasEarnedLegendaryStatus ||
    totalEffectiveUnlocked >= ACHIEVEMENTS_DATA.length - 1
  ) {
    unlock('ACH_100')
  }

  return newlyUnlocked
}
