// src/data/types.ts - Kontrak Tipe Master Jadwal-In!
export type Phase = 'Pagi' | 'Siang' | 'Sore' | 'Malam'
export type TimeRequirement = Phase | 'Bebas'
export type Rarity = 'Sangat Rendah' | 'Rendah' | 'Sedang' | 'Tinggi'
export type CardTier = 'Biasa' | 'Langka' | 'Epik' | 'Paripurna'
export type TaskScale = 'Kecil' | 'Sedang' | 'Besar' | 'Tugas Akhir'
export type TaskStatus = 'ACTIVE' | 'COMPLETED' | 'DROPPED' | 'EXPIRED' | 'QUEUED'
export type Grade = 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'C-' | 'D' | 'E'
export type TierRank = 'S' | 'A' | 'B' | 'C' | 'F'
export type EndingCategory = 'Victory' | 'Defeat'
export type ConditionType = 'Buff' | 'Debuff' | 'Mekanik Khusus'
export type AmbiencePreset = 'Lo-Fi Cozy Study' | 'Kafe Kampus Ramai' | 'Hujan & Perpustakaan' | 'Hening Malam Kamar Kos'

export type CharacterId =
  | 'CHR-01'
  | 'CHR-02'
  | 'CHR-03'
  | 'CHR-04'
  | 'CHR-05'
  | 'CHR-06'
  | 'CHR-07'
  | 'CHR-08'
  | 'CHR-09'
  | 'CHR-10'
  | 'CHR-11'
  | 'CHR-12'
  | 'CHR-13'
  | 'CHR-14'
  | 'CHR-15'
  | 'CHR-16'
  | 'CHR-17'
  | 'CHR-18'
  | 'CHR-19'
  | 'CHR-20'
  | 'CHR-21'
  | 'CHR-22'
  | 'CHR-23'
  | 'CHR-24'
export type TaskId = `TSK-${string}`
export type TechniqueId = `TEK_${string}` | `FAL_${string}` | `NEG_${string}` | `SIN_${string}`
export type KarsaFreudDominance = 'id' | 'superego' | 'ego'
export type KarsaSinId = 'wrath' | 'pride' | 'greed' | 'sloth' | 'gluttony' | 'envy' | 'lust'
export type SenjaNegativeThoughtId = 'NEG_01' | 'NEG_02' | 'NEG_03' | 'NEG_04' | 'NEG_05'
export type SenjaTitleKey = 'anak_nakal' | 'anak_jelek' | 'anak_kotor' | 'anak_tidak_berguna' | 'anak_bodoh'
export type FallacyType =
  | 'AD_HOMINEM'
  | 'STRAW_MAN'
  | 'SURVIVORSHIP_BIAS'
  | 'APPEAL_TO_AUTHORITY'
  | 'FALSE_DILEMMA'
export type RestId = `IST_${string}`
export type ActionId = 'ACT_01' | 'ACT_02'
export type AiIssueType = 'HALLUCINATION' | 'API_ERROR' | 'LOW_PERFORM' | 'DISCONNECT'
export type EventId = `EVT_${string}`
export type EndingId = `END_${string}`
export type CourseName = string

export type AchievementId = `ACH_${string}`
export type AchievementTier = 'Perunggu' | 'Perak' | 'Emas' | 'Paripurna'
export type AchievementCategory =
  | 'Regulasi Diri & Strategi Belajar'
  | 'Kesehatan Mental & Dinamika Kampus'
  | 'Prestasi Akademik & Transkrip Nilai'
  | 'Eksplorasi 12 Karakter & Mekanik Unik'
  | 'Koleksi, Arsip & Momen Unik Kampus'
  | 'Prestasi Bertingkat & Ketahanan Berkelanjutan'
export type AchievementType = 'Milestone (Diskrit)' | 'Bertingkat (Continuous)'
export type AchievementTrigger = 'Runtime (In-Game)' | 'Run-End (KHS)' | 'Arsip Global'

export interface AchievementData {
  no: number
  id: AchievementId
  name: string
  category: AchievementCategory
  sub_category: string
  type: AchievementType
  series: string
  tier: AchievementTier
  rarity: string
  desc: string
  hint: string
  logic: string
  trigger: AchievementTrigger
}

export type GameState =
  | 'STATE_MAIN_MENU' | 'STATE_CHAR_SELECT' | 'STATE_SEMESTER_INIT' | 'STATE_CYCLE_START'
  | 'STATE_PHASE_DRAW' | 'STATE_HAND_REROLL' | 'STATE_ACTION_SELECT' | 'STATE_ACTION_RESOLVE'
  | 'STATE_CAMPUS_EVENT' | 'STATE_TASK_EVAL' | 'STATE_MENTAL_CHECK' | 'STATE_PHASE_ADVANCE'
  | 'STATE_CHAPTER_TRANSITION' | 'STATE_ENDGAME_CHOICE' | 'STATE_CLOSING_PHASE'
  | 'STATE_FINALE_CLIMAX' | 'STATE_EVALUATION_IPK'
  | 'STATE_RUN_COMPLETE' | 'STATE_GAME_OVER'

export type PlayerStats = { energy: number; joy: number; stress: number }
export type ConditionState = { key: string; name: string; durationTurns: number }
export type ProgressChange = {
  taskId?: TaskId
  taskName: string
  delta: number
  prevProgress: number
  newProgress: number
  targetProgress: number
  remainingBabak?: number
}

export type UnderstandingChange = {
  course: string
  delta: number
  prevUnderstanding: number
  newUnderstanding: number
}

export type RestValence = 'Positif' | 'Netral' | 'Negatif'
export type MbtiLetter = 'E' | 'I' | 'S' | 'N' | 'T' | 'F' | 'J' | 'P'
export type RestActivityCategory =
  | 'Sosial & Luar Ruang'
  | 'Reflektif & Imajinatif'
  | 'Teratur & Pemulihan Fisik'
  | 'Spontan & Pelepasan Penat'

export type RestResult = {
  id?: string
  name: string
  valence?: RestValence
  energy: number
  joy: number
  stress: number
  description: string
  understandingBonus?: { course: string; amount: number }
  conditionAdded?: string
  specialEffects?: string[]
}

export type ActionLogEntry = {
  id: string
  cycle: number
  phase: Phase
  type: 'CARD' | 'REST' | 'LECTURE' | 'EVENT' | 'TASK' | 'TURN_IN' | 'NIGHT'
  techniqueId?: TechniqueId
  title: string
  description: string
  decisionTimeMs?: number
  deltaStats?: { energy?: number; joy?: number; stress?: number }
  deltaProgress?: ProgressChange[]
  deltaUnderstanding?: UnderstandingChange[]
  specialEffects?: string[]
}

export type TaskProbability =
  | 'Pasti'
  | 'Sedang'
  | 'Kecil'
  | 'Pool TA (Pasti)'
  | 'Pool TA (Sedang)'
  | 'Pool TA (Kecil)'
  | 'Pasti (Tunggal)'

export type TaskSpawnRange = {
  minCycle: number
  maxCycle: number
}

export type TaskAppearanceWindow = {
  startCycle: number
  endCycle: number
  endPhase: Phase
  appearChance: number
}

export type OptionalTaskCategory = 'Organisasi' | 'Penelitian' | 'Perlombaan'
export type CompetitionTier = 'Universitas' | 'Kota' | 'Provinsi' | 'Nasional' | 'Internasional'

export type OptionalTaskDefinition = {
  id: string
  category: OptionalTaskCategory
  name: string
  description: string
  targetProgress: number
  targetUnderstanding?: number
  minCycle: number
}

export type OptionalTaskState = {
  id: TaskId
  definitionId?: string
  category: OptionalTaskCategory
  name: string
  description?: string
  status: TaskStatus
  progress: number
  targetProgress: number
  understanding?: number
  targetUnderstanding?: number
  currentTier?: CompetitionTier
  completedTiers?: CompetitionTier[]
  ipaBoostAccumulated?: number
  remainingBabak?: number
  lifespanBabak?: number
}

export type ClosingStudyTask = {
  id: TaskId
  courseName: CourseName
  understanding: number
  targetUnderstanding: number
  isCompleted: boolean
}

export type EndgamePhaseState = {
  isActive: boolean
  triggeredAtCycle: number
  triggeredAtPhase: Phase
  choiceMode: 'EARLY_COMPLETE' | 'CONTINUE'
  earlyCompletionBonusPoints?: number
  earlyCompletionBonusUnderstanding?: number
  closingStudyTasks?: ClosingStudyTask[]
}

export type RawTaskData = {
  characterId: CharacterId
  course: CourseName
  courseId?: CourseName
  sks: number
  id: TaskId
  name: string
  scale: TaskScale
  targetUnderstanding: number
  targetProgress: number
  cycleRangeText: string
  spawnRange: TaskSpawnRange
  appearanceWindow?: TaskAppearanceWindow
  probability: TaskProbability
  prerequisiteTaskIds?: TaskId[]
  isAiCompatible?: boolean
  hardDeadlineCycle?: number
  hardDeadlinePhase?: Phase
  requiresScoreExplosion?: boolean
  requiresFinalPerformance?: boolean
}

export type TaskRunState = {
  id: TaskId
  characterId: CharacterId
  course: CourseName
  courseId?: CourseName
  name: string
  scale: TaskScale
  targetUnderstanding: number
  targetProgress: number
  progress: number
  lifespanBabak: number
  remainingBabak: number
  status: TaskStatus
  spawnRange: TaskSpawnRange
  appearanceWindow?: TaskAppearanceWindow
  hasAppeared?: boolean
  appearedAtCycle?: number
  appearedAtPhase?: Phase
  probability: TaskProbability
  finalGrade?: Grade
  submittedProgress?: number
  submittedUnderstanding?: number
  isSubmittedInvalid?: boolean
  unstartedBabakCount?: number
  firstTouchedDelayBabak?: number
  prerequisiteTaskIds?: TaskId[]
  isAiCompatible?: boolean
  isAccApproved?: boolean
  parentId?: TaskId
  spawnCycle?: number
  isOptionalTask?: boolean
  optionalCategory?: OptionalTaskCategory
  optionalTier?: CompetitionTier
  optionalUnderstanding?: number
  isCourseStudyTask?: boolean
  hardDeadlineCycle?: number
  hardDeadlinePhase?: Phase
  requiresScoreExplosion?: boolean
  isScoreExplosionMet?: boolean
  requiresFinalPerformance?: boolean
  isFinalPerformanceMet?: boolean
}

export type ActiveModalType =
  | 'NONE'
  | 'CAMPUS_EVENT'
  | 'CARD_DRAFT'
  | 'DECK_THINNING'
  | 'TASK_ARRIVAL'
  | 'OPTIONAL_TASK_ARRIVAL'
  | 'COMPETITION_CONTINUE'
  | 'ENDGAME_CHOICE'
  | 'PIN_REPLACE'
  | 'ACADEMIC_DOSSIER'
  | 'DECK_VIEWER'
  | 'ACTION_LOG'
  | 'PAUSE_MENU'
  | 'CRITICAL_CONDITION_NOTICE'
  | 'SUDOKU_DEBUG'
  | 'PIA_REAGENT'
  | 'COURT'
  | 'LECTURER_ASSISTANCE'
  | 'TECHNIQUE_CHOICE'
  | 'KARSA_FINALE'

export type ActiveRunState = {
  seed: number
  rngState: number
  gameState: GameState
  characterId: CharacterId
  cycle: number
  phase: Phase
  stats: PlayerStats
  activeTasks: TaskRunState[]
  pinnedTaskIds?: TaskId[]
  modalQueue?: ActiveModalType[]
  pendingPinSwapTaskId?: TaskId | null
  courseUnderstanding: Record<CourseName, number>
  deck: TechniqueId[]
  drawPile: TechniqueId[]
  hand: TechniqueId[]
  discardPile: TechniqueId[]
  exhaustPile: TechniqueId[]
  rerollsLeft: number
  thinningUsed: boolean
  lastDraftCycle?: number
  absenceCount: number
  burnoutStreak: number
  apathyStreak: number
  sleepDebtNights?: number
  activeConditions: ConditionState[]
  selectedTaskId: TaskId | null
  lectureActive: boolean
  scheduledLectureCourse?: CourseName | null
  pendingEventId: EventId | null
  pendingTaskArrival?: TaskRunState | null
  actionHistory: ActionLogEntry[]
  finalEndingId: EndingId | null
  finalGpa: number
  finalScore: number
  courseGrades?: Record<CourseName, Grade>
  isClutchSubmitted?: boolean
  malamRerollCount?: number
  lastRestResult?: RestResult | null
  lastStudiedCourse?: string
  pendingFloatingAlerts?: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info'; staggerMs?: number }>
  nirmalaInAMoodCycleTriggered?: number
  fabianRestsThisCycle?: number
  fabianJokiUsed?: boolean
  decisionStartedAt?: number
  runStartedAt?: number
  activeStoryId?: string | null
  trainingSession?: TrainingSessionState | null

  // --- Sistem Tugas V2 & Fase Penutup ---
  activeMandatoryTasks?: TaskRunState[]
  pendingMandatoryTasks?: TaskId[]
  allMandatoryTasksCompleted?: boolean
  activeOptionalTasks?: OptionalTaskState[]
  offeredOptionalDefinitionIds?: string[]
  pendingOptionalTaskOffer?: OptionalTaskState | null
  pendingCompetitionContinue?: OptionalTaskState | null
  competitionIpkBonus?: number
  endgamePhase?: EndgamePhaseState | null
  pendingEndgameChoice?: boolean

  // --- CHR-07 Bhumi (Psikologi) ---
  energyReserve?: number
  burdenStacks?: number
  isOverwhelmed?: boolean
  overwhelmedCyclesLeft?: number
  adaptUsedThisCycle?: boolean
  adaptOutcome?: AdaptOutcomeData | null

  // --- CHR-08 Mahika (Kedokteran) ---
  criticalStacks?: number
  isCodeBlue?: boolean
  codeBluePhasesCount?: number

  // --- CHR-09 Rendra (Hukum) ---
  devilStacks?: number
  carpeDiemCyclesLeft?: number
  carpeDiemActiveCycle?: number
  judgementCyclesLeft?: number
  judgementActiveCycle?: number
  devilDisguise?: {
    slotIndex: number
    originalTechniqueId: TechniqueId
    isRealDevil: boolean
    devilEffect: any
  } | null
  isTheCourt?: boolean
  courtVariant?: string | null
  courtCards?: any[] | null
  lastDevilOutcome?: DevilOutcome | null

  // --- CHR-10 Rasheed (Robotika & AI) ---
  aiSlotTaskId?: TaskId | null
  aiDriftRisk?: number
  isAiCatastrophicCrash?: boolean
  isSudokuDebugOpen?: boolean
  activeAiIssues?: AiIssueType[]
  currentAiIssue?: AiIssueType | null
  isAiCalibratedPhase?: boolean

  // --- CHR-11 Nindya (Arsitektur) ---
  scaleLockActive?: boolean
  isStudioCharrette?: boolean
  isStudioHangover?: boolean

  // --- CHR-12 Pia (Kimia Murni) ---
  piaActiveReaction?: string | null
  piaActiveChapter?: number
  isLeChatelierExtinguished?: boolean

  // --- CHR-13 Seruni (Seni Musik) ---
  seruniScoreSlots?: SeruniScoreSlot[]
  seruniHandNotes?: Array<SeruniNoteType | null>
  seruniIsScoreReady?: boolean
  seruniOverchargeJoy?: number
  seruniPostConcertFatigueTurns?: number
  seruniScoreExplosionsCount?: number
  seruniNoteAddedSeq?: number
  seruniExplosionSeq?: number
  seruniLastExplosion?: SeruniLastExplosionSummary | null
  seruniSarasvatiStacks?: number

  // --- CHR-14 Senja (Film & Fotografi Analog) ---
  senjaFilmRollsLeft?: number
  senjaAlbum?: SenjaPhotoSnapshot[]
  senjaVisitedPhases?: Record<string, number>
  senjaResilienceBonusPct?: number
  senjaIcebergStacks?: number
  senjaRuminationTurnsLeft?: number
  senjaRuminationSeenNegatives?: SenjaNegativeThoughtId[]
  senjaMemoryTaggedActive?: boolean
  senjaClaustrumActiveThisTurn?: boolean
  senjaHelplessnessLockTurns?: number
  senjaHelplessnessForcedCardIdx?: number | null
  senjaHelplessnessRuminationPending?: boolean
  senjaFightBackPenaltyNextTurn?: boolean
  senjaNextTurnSingleTechOnly?: boolean
  senjaNextTurnNoTechCards?: boolean
  senjaMemorabiliaLockedHand?: { cards: TechniqueId[]; turnsLeft: number } | null
  senjaTitledFlatOnlyTurns?: number
  senjaPermanentTitles?: SenjaTitleKey[]
  senjaLastCaptureFlashSeq?: number
  senjaNostalgiaCutsceneSeq?: number
  senjaNostalgiaLeapCount?: number

  // --- CHR-15 Karsa (Seven Deadly Sins · Topeng Teater) ---
  karsaActiveMask?: KarsaSinId | null
  karsaPreviousMask?: KarsaSinId | null
  karsaHandMasks?: Array<KarsaSinId | null>
  karsaIdStacks?: number
  karsaEgoStacks?: number
  karsaSuperegoStacks?: number
  karsaFpTriggered?: boolean
  karsaIsInFinale?: boolean
  karsaFinaleTurnsLeft?: number
  karsaFinalePoolProgress?: number
  karsaFinalePoolUnderstanding?: number
  karsaFinalePoolVitality?: number
  karsaFinaleDominance?: 'id' | 'superego' | 'ego' | null
  joyReserve?: number
  karsaPendingFinaleBeforeCycle?: boolean
  karsaPendingChapterStory?: string | null
  karsaJustSubmittedTask?: boolean
  karsaJustRerolledHand?: boolean

  // --- Critical Emergency Condition Notice ---
  criticalConditionNotice?: {
    type: CriticalNoticeType
    title?: string
    message?: string
    badge?: string
    severity?: string
  } | null

  // --- Card V2 Hand & Effect Extensions ---
  pendingEffects?: PendingDelayedEffect[]
  longTermMemoryPile?: TechniqueId[]
  pendingHandMods?: PendingHandMods | null
  reservedHandCards?: TechniqueId[]
  riskFailStreak?: number
  deferredReturnCards?: Array<{ techniqueId: TechniqueId; returnAtCycle: number; returnAtPhase: Phase; echoStage?: number }>
  echoStages?: Record<TechniqueId, number>
  studyActionsToday?: number
  recentOfficeHoursCycle?: number | null
  activeTechniqueChoice?: TechniqueChoiceState | null

  // --- Achievement Tracking State ---
  techniqueUsageCount?: Record<TechniqueId, number>
  morningFrogPlayedCount?: Record<TechniqueId, number>
  restUsageCount?: Record<RestId, number>
  peakStress?: number
  consecutivePhaseTechniques?: [TechniqueId, TechniqueId] | null
  consecutiveStudyStreakWithoutRest?: number
  consecutiveJoy10Streak?: number
  eventsResolvedCount?: number
  consecutiveZeroStressEvents?: number
  runDurationMs?: number
  thinnedFallacyCount?: number
  thinnedUniqueFallacies?: TechniqueId[]
  ifThenPlanFulfilledCount?: number

  // --- Expo Mode (2-Day Curated Demo) ---
  isExpoMode?: boolean
  expoDrawCursor?: number
  expoRerollCursor?: number
  expoRestCursor?: number
  expoEventTriggered?: boolean
  expoFallacyTriggered?: boolean
  expoDraftTriggered?: boolean
  expoSeenFallacyId?: TechniqueId | null
  expoPendingDraftOptions?: TechniqueId[] | null
  expoSpawnedTaskCount?: number
  expoPendingTaskAfterDraft?: boolean
  failedIfThenCount?: number
  judgmentOfLearningAccurateCount?: number
  practiceTestHardSuccess?: boolean
  sleepConsolidationPayoutReceived?: number
  freewritingBrokeTaskFreeze?: boolean
  selfCompassionUsedAfterStall?: boolean
  spacedEchoPlayedAcrossChapters?: boolean
  incubationEurekaTriggered?: boolean
  deliberatePracticeRaisedLowestCourse?: boolean
  hasPlayedBrainFitnessTrio?: boolean
  radenSocialRestCount?: number
  radenNightStudyCount?: number
  fabianSideHustleJokiSuccess?: boolean
  divanEducativeRestCount?: number
  bhumiStressConvertedToZero?: boolean
  rendraDrewCarpeDiem?: boolean
  rasheedSolvedSudoku4x4WithoutHint?: boolean
  piaUniqueReactionsSynthesized?: number
  courseHadUnder30InMid?: boolean
  lastTechniquePlayedId?: TechniqueId
  fallaciesInflowCount?: number
  survivedStress9Streak?: number
  absenceInFirstHalf?: number
  nindyaAllLockedDone?: boolean
}

export type Maps15DimensionKey = 'initiation' | 'timeManagement' | 'focusPersistence'

export type Maps15RegulationLabel = 'Kuat' | 'Berkembang' | 'Perlu Dilatih'

export type Maps15IndicatorRatios = {
  startPosition: number
  lateStartRate: number
  neverStartedRate: number
  deadlineClustering: number
  missedRate: number
  overloadNightRate: number
  switchRate: number
  abandonRate: number
  distractionRate: number
}

export type Maps15DimensionScore = {
  score: number // 0 - 100 (semakin tinggi = regulasi diri semakin baik)
  label: Maps15RegulationLabel
  primaryFact: string
  secondaryFact: string
}

export type DecisionLatencyMetrics = {
  avgDecisionSeconds: number
  chapterAvgSeconds: [number, number, number, number]
  impulsiveRate: number
  impulsiveCount: number
  hesitationRate: number
  hesitationCount: number
  deliberationScore: number
  tempoLabel: 'Pengambil Keputusan Spontan & Tanggap' | 'Deliberatif-Seimbang' | 'Perencana Analitis & Teliti'
}

export type ProcrastinationArchetype = {
  id: 'ARCH_STRATEGIC' | 'ARCH_HESITANT' | 'ARCH_DEADLINER' | 'ARCH_SWAPPER'
  shortCode: 'STRATEGIC' | 'HESITANT' | 'DEADLINER' | 'SWAPPER'
  title: string
  subtitle: string
  psychologicalRoot: string
  strengthFact: string
  blindSpotFact: string
  discussionPrompt: string
}

export type Maps15Evaluation = {
  initiation: Maps15DimensionScore
  timeManagement: Maps15DimensionScore
  focusPersistence: Maps15DimensionScore
  overallSelfRegulation: number
  indicators: Maps15IndicatorRatios
  latency: DecisionLatencyMetrics
  actionCounts: { card: number; rest: number; lecture: number }
  topCards: Array<{ id: TechniqueId; count: number }>
  categoryCounts: { init: number; plan: number; shield: number }
  taskSwitchCount: number
  archetype: ProcrastinationArchetype
}

export type TrainingSessionState = {
  code: string
  groupCode: string
  runNumber: 1 | 2
  isAdmin?: boolean
}

export type RunCommitmentPlan = {
  focusDimension: Maps15DimensionKey
  ifCondition: string
  thenAction: string
  committedCardIds: TechniqueId[]
}

export type TrainingRunBackup = {
  groupCode: string
  characterId: CharacterId
  endingId: EndingId
  finalGpa: number
  finalScore: number
  finalStress: number
  completedTasksCount: number
  initiationScore: number
  timeScore: number
  focusScore: number
  overallScore: number
  archetypeShortCode: 'STRATEGIC' | 'HESITANT' | 'DEADLINER' | 'SWAPPER'
  indicators: Maps15IndicatorRatios
  plan?: RunCommitmentPlan
}

export type RunSummary = {
  runId: string
  characterId: CharacterId
  endingId: EndingId
  finalGpa: number
  finalScore: number
  finalStress?: number
  finalEnergy?: number
  finalJoy?: number
  completedTasksCount: number
  date: string
  isVictory?: boolean
  isPinned?: boolean
  isBestRun?: boolean
  isPersonalBest?: boolean
  finalCycle?: number
  finalPhase?: Phase
  absenceCount?: number
  finalDeck?: TechniqueId[]
  avgCardDecisionMs?: number
  avgRestDecisionMs?: number
  runDurationMs?: number
  courseGrades?: Record<CourseName, Grade>
  courseUnderstanding?: Record<CourseName, number>
  activeTasks?: TaskRunState[]
  actionHistory?: ActionLogEntry[]
  maps15?: Maps15Evaluation
  trainingGroupCode?: string
  trainingRunNumber?: 1 | 2
  commitmentPlan?: RunCommitmentPlan
  competitionIpkBonus?: number
  earlyCompletionBonusPoints?: number
  endgameChoiceMode?: 'EARLY_COMPLETE' | 'CONTINUE'
}

export type GameStoreState = {
  currentRun: ActiveRunState | null
  archive: {
    unlockedEndings: EndingId[]
    completedRuns: RunSummary[]
    unlockedAchievements?: AchievementId[]
    achievementUnlockDates?: Record<AchievementId, string>
    lifetimeTechniquesUsed?: TechniqueId[]
    lifetimeUniqueRestsUsed?: RestId[]
    lifetimeUniqueFallaciesExperienced?: TechniqueId[]
    consecutiveTierSStreak?: number
    consecutiveZeroAbsenceStreak?: number
    hasEarnedLegendaryStatus?: boolean
  }
  activeAchievementToast?: AchievementData | null
  dismissAchievementToast?: () => void
  trainingArchive: Record<string, TrainingRunBackup>
  groupCharacterLocks?: Record<string, CharacterId>
  activeTrainingSession: TrainingSessionState | null
  trainingSessionState?: { isActive: boolean }
  isTutorialMode: boolean
  backupRun: ActiveRunState | null
}

export type TechniqueCategory =
  | 'Manajemen Waktu'
  | 'Strategi Eksekusi & Fokus'
  | 'Regulasi Diri & Psikologi'
  | 'Metode Belajar Kognitif'
  | 'Kesehatan & Pemulihan'
  | 'Belajar Bersama & Bantuan'
  | 'Metakognisi & Refleksi'

export type CardExhaustMode = 'permanent' | 'untilChapter' | 'nextCycle'

export type CardLockKind = 'chapter' | 'deferred' | 'permanent'

export type CardLockBadge = {
  techniqueId: TechniqueId
  kind: CardLockKind
  cyclesLeft: number | null
}

export type CardEffect =
  | { kind: 'pullTutor'; category?: TechniqueCategory | TechniqueCategory[] }
  | { kind: 'pullEcho'; filterStudy?: boolean }
  | { kind: 'pullExtra'; amount: number }
  | { kind: 'discardForGain'; bonusMult?: number; lowPoolBonus?: boolean }
  | { kind: 'discardAllRedraw' }
  | { kind: 'discardCondition'; target?: 'whitelistedDebuff' }
  | { kind: 'exhaust'; mode: CardExhaustMode }
  | { kind: 'delayed'; dueIn: 'nextPhase' | 'nextCycle' | 'nextPagi'; type: string; payload?: Record<string, unknown> }
  | { kind: 'popup'; type: 'calibration' | 'ifThen' | 'why' | 'difficulty' }
  | { kind: 'roll'; type: 'retrieval' | 'insight' | 'studyGroup' | 'powerNap' }
  | { kind: 'requires'; type: 'sameCourseStudy' | 'poolMin'; threshold?: number }
  | { kind: 'environment'; durationTurns: number }
  | { kind: 'spacedEcho' }

export type PendingDelayedEffect = {
  id: string
  dueAtCycle: number
  dueAtPhase: Phase
  sourceTechniqueId: TechniqueId
  type: string
  payload?: Record<string, any>
  createdAtCycle: number
  createdAtPhase: Phase
}

export type PendingHandMods = {
  handSizeBonus?: number
  freeRerolls?: number
  reservedCategory?: TechniqueCategory[]
  reservedFromDiscard?: number
  reservedStudyCard?: boolean
  focusCap?: number
  understandingMult?: number
  expiresInPhases: number
}

export type HandLockReason =
  | 'STUDIO_CHARRETTE'
  | 'THE_COURT'
  | 'CODE_BLUE'
  | 'PIA_NIGHT'
  | 'TUTORIAL'

export type TechniqueChoiceOption = {
  id: string
  label: string
  title?: string
  description?: string
  riskLabel?: string
  riskProfile?: 'Aman' | 'Seimbang' | 'Taruhan' | 'Paripurna'
  isSafe?: boolean
}

export type TechniqueChoiceState = {
  techniqueId: TechniqueId
  title?: string
  prompt?: string
  type?: 'calibration' | 'ifThen' | 'why' | 'difficulty'
  targetTaskId: TaskId | null
  courseName?: CourseName | null
  handIndex?: number
  options: TechniqueChoiceOption[]
}

export type TechniqueData = {
  id: TechniqueId
  name: string
  timeRequirement: TimeRequirement
  rarity: Rarity
  understanding: number
  progress: number
  energy: number
  joy: number
  stress: number
  specialEffect: string
  description: string
  category?: TechniqueCategory
  effects?: CardEffect[]
  riskProfile?: 'Aman' | 'Seimbang' | 'Taruhan' | 'Paripurna'
  exhaustMode?: CardExhaustMode
  isPlayable?: boolean
  fallacyType?: FallacyType
}

export type RestData = {
  id: RestId
  name: string
  rarity: Rarity
  valence?: RestValence
  activityCategory?: RestActivityCategory
  mbtiAffinity?: MbtiLetter[]
  understanding: number
  energy: number
  joy: number
  stress: number
  specialEffect: string
  description: string
}

export type CharacterData = {
  id: CharacterId
  name: string
  faculty: string
  major: string
  mbti: string
  totalSks: number
  initialEnergy: number
  initialJoy: number
  initialStress: number
  traitName: string
  finalProjectSpawn: string
  positiveTrait: string
  negativeTrait: string
  description: string
  isComingSoon?: boolean
}

export type EventTargetScope =
  | 'Acak (Semua Tugas Aktif)'
  | 'Khusus Tugas Kecil'
  | 'Khusus Tugas Sedang'
  | 'Khusus Tugas Besar'
  | 'Khusus Tugas Kecil & Sedang'
  | 'Khusus Tugas Besar & Sedang'
  | 'Khusus Tugas Besar & Tugas Akhir'
  | 'Eksklusif Skripsi / TA'
  | 'Tidak Ada'

export type CampusEventChoice = {
  label: string
  thought?: string
  text?: string
  energy: number
  joy: number
  stress: number
  understanding: number
  progress: number
  targetScope: EventTargetScope
  specialStatus: string
  conditionalUnderstandingBonus?: {
    minCourseUnderstanding: number
    extraUnderstanding: number
    extraJoy: number
  }
  deadlineExtendBabak?: number
  randomOutcome?: {
    winRate: number
    success: { energy: number; joy: number; stress: number; understanding: number; progress: number }
    fail: { energy: number; joy: number; stress: number; understanding: number; progress: number }
  }
}

export type CampusEventData = {
  id: EventId
  title: string
  chapter: string
  waktuPemicu: string
  rarity: Rarity
  narrative: string
  choiceA: CampusEventChoice
  choiceB: CampusEventChoice
  description: string
}

export type EndingData = {
  id: EndingId
  title: string
  category: EndingCategory
  finalProjectReq: string
  gpaReq: string
  joyReq: string
  stressReq: string
  specialReq: string
  tierRank: TierRank
  epilogue: string
  reflection: string
}

export type RealWorldCategory = TechniqueCategory

export type RealWorldTechnique = {
  id: TechniqueId
  name: string
  category: RealWorldCategory
  creator: string
  originYear: string
  sourceBookOrPaper: string
  realDefinition: string
  cognitiveMechanism: string
  practicalApplication: string
  gameplayContext: string
}

export type StoryCategory =
  | 'Prologue'
  | 'Chapter_Transition'
  | 'Ending_Universal'
  | 'Ending_Epilogue'

export type StorySpritePosition = 'Kiri' | 'Kanan' | 'Tengah' | 'None'
export type StorySpriteExpression = 'Biasa' | 'Senang' | 'Panik' | 'Lelah' | 'Fokus'

export type StoryDialogueLine = {
  Story_Id: string
  Kategori: StoryCategory
  Character_Id: CharacterId | 'ALL'
  Chapter: string
  Kondisi_Pemicu: string
  Urutan_Dialog: number
  Nama_Pembicara: string
  Posisi_Sprite: StorySpritePosition
  Ekspresi_Sprite: StorySpriteExpression
  Teks_Dialog: string
  Catatan_Konteks: string
}

// --- Expert Mechanics Types ---
export type ExpertTechniqueId = 'TEK_36' | 'TEK_37' | 'TEK_38'

export type CriticalNoticeType =
  | 'OVERWHELMED'
  | 'CODE_BLUE'
  | 'THE_COURT'
  | 'AI_CRASH'
  | 'STUDIO_CHARRETTE'

export type BhumiAdaptConversionType =
  | 'STRESS_1_1'
  | 'ENERGY_1_1'
  | 'JOY_1_1'
  | 'ENERGY_1_2'
  | 'JOY_2_1'
  | 'STRESS_1_3'
  | 'ENERGY_JACKPOT_1_6'

export type BhumiAdaptResult = {
  originalStress: number
  finalStress: number
  deltaEnergy: number
  deltaJoy: number
  addedBurden: number
  activatedConscious: boolean
  activatedSubconscious: boolean
  conversions: BhumiAdaptConversionType[]
}

export type CourtTarotVariant =
  | 'THE_FOOL'
  | 'THE_HIGH_PRIESTESS'
  | 'WHEEL_OF_FORTUNE'
  | 'JUSTICE'
  | 'THE_HANGED_MAN'
  | 'THE_HERMIT'
  | 'DEATH'

export type DevilEffectCategory = 'POSITIF' | 'NETRAL' | 'NEGATIF'
export type DevilEffectScope = 'REGULAR_AND_COURT' | 'COURT_ONLY'

export type DevilCardEffect = {
  id: number
  category: DevilEffectCategory
  scope: DevilEffectScope
  description: string
  deltaEnergy?: number
  deltaJoy?: number
  deltaStress?: number
  deltaUnderstanding?: {
    scope: 'RANDOM_SINGLE' | 'RANDOM_TWO' | 'RANDOM_FOUR' | 'ALL_ACTIVE' | 'PINNED_TASKS'
    amount: number
  }
  deltaProgress?: {
    scope: 'RANDOM_SINGLE' | 'ALL_PINNED'
    amount: number
  }
  deltaRerollQuota?: number
  deltaMentalBurden?: number
  resetRandomCourseUnderstanding?: boolean
}

export type CourtCardType = 'TECHNIQUE' | 'DEVIL_POSITIF' | 'DEVIL_NETRAL' | 'DEVIL_NEGATIF' | 'DEVIL_KOSONG'

export type CourtCard = {
  cardType: CourtCardType
  multiplier: number
  outcome: 'CARPE_DIEM' | 'JUDGEMENT' | 'NEUTRAL'
  devilEffect?: DevilCardEffect
}

export type SudokuCell = {
  row: number
  col: number
  value: number
  isGiven: boolean
}

export type Sudoku4x4Board = {
  grid: number[][]
  solution: number[][]
  initialGrid: number[][]
}

export type Sudoku6x6Board = {
  grid: number[][]
  solution: number[][]
  initialGrid: number[][]
}

export type AiDriftOutcome =
  | 'NORMAL'
  | 'HALLUCINATION'
  | 'OUT_OF_CONTEXT'
  | 'CATASTROPHIC_CRASH'

export type LecturerAssistanceResult = {
  isAcc: boolean
  accChance: number
  deltaProgress: number
  deltaStress: number
}

export type PiaReagent = 'H_PLUS' | 'OH_MINUS' | 'CATALYST'

export type PiaChemicalReactionKey =
  | 'PIRANHA_SOLUTION'
  | 'PHOSPHATE_BUFFERED_SALINE'
  | 'ZIEGLER_NATTA_POLYMERIZATION'
  | 'ACIDIC_TITRATION_CURVE'
  | 'FISCHER_ESTERIFICATION'
  | 'ALKALINE_BUFFER_SALT'
  | 'HYDROXIDE_FLOCCULATION'
  | 'GRIGNARD_REAGENT_SYNTHESIS'
  | 'FRACTIONAL_CRYSTALLIZATION'
  | 'LE_CHATELIER_EQUILIBRIUM'

export type PiaReactionDefinition = {
  key: PiaChemicalReactionKey
  name: string
  reagents: [PiaReagent, PiaReagent, PiaReagent]
  formulaText: string
  buffDescription: string
  debuffDescription: string
}

// --- CHR-07 Bhumi Adapt Mechanics Types ---
export type AdaptRollOutcome =
  | 'STRESS_STAY'
  | 'ENERGY_1'
  | 'JOY_1'
  | 'ENERGY_2'
  | 'JOY_HALF'
  | 'STRESS_3'
  | 'JACKPOT_ENERGY_6'

export type AdaptRollDetail = {
  dieIndex: number
  roll: number
  outcome: AdaptRollOutcome
  label: string
  deltaEnergy: number
  deltaJoy: number
  deltaStress: number
}

export type AdaptOutcomeData = {
  initialStress: number
  finalStress: number
  energyGained: number
  joyGained: number
  reserveGained: number
  burdenAdded: number
  consciousBuff: boolean
  subconsciousBuff: boolean
  rolls: AdaptRollDetail[]
}

export type DevilOutcome = {
  isTheCourt: boolean
  courtVariant?: string | null
  courtOutcome?: 'CARPE_DIEM' | 'JUDGEMENT' | 'NEUTRAL'
  isDisguised: boolean
  originalTechniqueId?: TechniqueId
  originalTechniqueName?: string
  devilDesc?: string
  multiplier?: number
  deltaStats: { energy: number; joy: number; stress: number }
  deltaProgress?: number
  deltaUnderstanding?: number
  taskName?: string
}

// --- CHR-13 Seruni (Seni Musik) Types ---
export type SeruniNoteType = 'Do' | 'Re' | 'Mi' | 'Fa' | 'Sol' | 'La' | 'Si'

export type SeruniScoreSlot = {
  note: SeruniNoteType
  isDiscordant: boolean
}

export type SiImprovisationOutcome =
  | 'SALIN_BIASA'
  | 'NADA_EMAS'
  | 'NADA_KEMBAR'
  | 'NADA_FALS'
  | 'SOLO_VIRTUOSO'

export type SeruniCascadeStep = {
  slotIndex: number
  note: SeruniNoteType
  isDiscordant?: boolean
  resonanceMult?: number
  siOutcome?: SiImprovisationOutcome
  siTargetNote?: 'Do' | 'Re' | 'Mi' | 'Fa' | 'Sol' | 'La'
  deltaUnderstanding?: number
  deltaJoy?: number
  deltaStress?: number
  deltaProgress?: number
  splashProgress?: number
  deltaEnergy?: number
}

export type SeruniLastExplosionSummary = {
  isPerfectScale: boolean
  discordantCount: number
  siOutcomes: SiImprovisationOutcome[]
  triggeredNotes?: SeruniNoteType[]
  cascadeSteps?: SeruniCascadeStep[]
  deltaEnergy: number
  deltaJoy: number
  overchargeJoyGained: number
  deltaStress: number
  deltaUnderstanding: number
  deltaProgress: number
  splashProgress: number
}

// --- CHR-14 Senja (Film & Fotografi Analog) Types ---
export type SenjaPhotoSnapshot = {
  id: string
  cycle: number
  phase: Phase
  hand: TechniqueId[]
  stats: PlayerStats
  activeConditions: ConditionState[]
  lastStudiedCourse?: string
  capturedAtStep: number
}





