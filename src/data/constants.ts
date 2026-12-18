// src/data/constants.ts - Balancing Constants & Thresholds
import type { CompetitionTier, Grade, KarsaSinId, Phase, SenjaNegativeThoughtId, TaskScale, TechniqueId } from './types'

export const TOTAL_CYCLES = 16
export const CYCLES_PER_CHAPTER = 4
export const PHASES: readonly Phase[] = ['Pagi', 'Siang', 'Sore', 'Malam'] as const

export const STAT_MIN = 0
export const STAT_MAX = 10
export const UNDERSTANDING_CAP = 120
export const UNDERSTANDING_CAP_SERUNI = 250
export const UNDERSTANDING_CAP_SENJA = 300
export const SERUNI_TA_COURSE = 'Komposisi & Orkestrasi Modern'
export const SENJA_TA_COURSE = 'Sinematografi & Tata Kamera Analog'

export const STARTER_DECK_SIZE = 7
export const HAND_SIZE = 3
export const HAND_SIZE_CAP = 5
export const REROLLS_PER_CYCLE = 2
export const DRAFT_OPTION_COUNT = 3
export const THINNING_PER_CHAPTER = 1
export const PER_CHAPTER_COOLDOWN_CARDS = ['TEK_06', 'TEK_23', 'TEK_33', 'TEK_53'] as const
export const RADEN_NONGKRONG_WEIGHT_MULT = 2
export const OVERCAP_SCORE_PER_10 = 50

export const MENTAL_BURDEN_BY_SCALE: Record<TaskScale, number> = {
  Kecil: 1,
  Sedang: 2,
  Besar: 3,
  'Tugas Akhir': 4,
}

export const BASE_PROGRESS_BY_SCALE: Record<TaskScale, number> = {
  Kecil: 30,
  Sedang: 50,
  Besar: 75,
  'Tugas Akhir': 100,
}

export const LIFESPAN_BABAK_BY_SCALE: Record<TaskScale, number> = {
  Kecil: 20,      // 5 Cycle (20 Babak)
  Sedang: 28,     // 7 Cycle (28 Babak)
  Besar: 40,      // 10 Cycle (40 Babak)
  'Tugas Akhir': 64, // s/d Cycle 16 Malam
}

export const MENTAL_BURDEN_THRESHOLD = 6
export const MENTAL_BURDEN_PENALTY_PER_POINT = 0.10
export const MENTAL_BURDEN_PENALTY_CAP = 0.40
export const HIGH_STRESS_THRESHOLD = 8
export const CLUTCH_SUBMIT_THRESHOLD = 85
export const ABSENCE_TOLERANCE = 1
export const BURNOUT_STREAK = 3
export const APATHY_STREAK = 4
export const ARCHIVE_RECENT_LIMIT = 15
export const ARCHIVE_PINNED_LIMIT = 5
export const IMPULSIVE_DECISION_MS = 2500
export const HESITATION_DECISION_MS = 15000

export const GRADE_POINT_MAP: Record<Grade, number> = {
  A: 4.0,
  'A-': 3.7,
  'B+': 3.3,
  B: 3.0,
  'B-': 2.7,
  'C+': 2.3,
  C: 2.0,
  'C-': 1.7,
  D: 1.0,
  E: 0.0,
}

export const GRADE_HIERARCHY: readonly Grade[] = [
  'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'E'
] as const

// ============================================================================
// EXPERT CHARACTERS BALANCING CONSTANTS & THRESHOLDS (CHR-07 .. CHR-12)
// ============================================================================

// --- CHR-07 Bhumi (Psikologi) ---
export const BHUMI_ADAPT_DRAW_CHANCE = 0.55 // 55% chance to draw Adapt as extra 4th card per phase
export const BHUMI_ADAPT_BURDEN_MIN = 1
export const BHUMI_ADAPT_BURDEN_MAX = 5
export const BHUMI_OVERWHELMED_BURDEN_CHANCE = 0.0075 // +0.75% per burden stack
export const BHUMI_OVERWHELMED_DURATION_CYCLES = 1 // 1 cycle (4 babak)
export const BHUMI_OVERWHELMED_MIN_STRESS = 4 // Stres minimum direlaksasi dari 6 menjadi 4
export const BHUMI_OVERWHELMED_MAX_ENERGY = 4
export const BHUMI_OVERWHELMED_MAX_JOY = 1
export const BHUMI_OVERWHELMED_STAT_PENALTY_MULTIPLIER = 0.50 // -50% understanding & progress
export const BHUMI_CONSCIOUS_STRESS_THRESHOLD = 3 // Stress < 3 (1 or 2)
export const BHUMI_CONSCIOUS_UNDERSTANDING_BONUS = 0.15 // +15% understanding
export const BHUMI_SUBCONSCIOUS_EFFECT_BONUS = 0.20 // +20% to all effects

// --- CHR-08 Mahika (Kedokteran) ---
export const MAHIKA_CRITICAL_MAX_STACKS = 3 // 3x akumulasi stres penuh (10), non-consecutive
export const MAHIKA_CRITICAL_REST_PENALTY_PER_STACK = 0.33 // -33% energy/joy regen per stack (stack 3 = Code Blue)
export const MAHIKA_PRIME_REST_ENERGY_BONUS = 0.50 // +50% energy regen when criticalStacks === 0
export const MAHIKA_CODE_BLUE_LOCKED_ENERGY = 1
export const MAHIKA_CODE_BLUE_LOCKED_JOY = 1
export const MAHIKA_CODE_BLUE_EXTRA_STRESS_PER_PHASE = 1
export const MAHIKA_CODE_BLUE_MAX_PHASES = 8 // 8 phases (2 cycles) without Revival triggers Burnout Ending (END_07)
export const MAHIKA_REVIVAL_DRAW_CHANCE = 0.33 // 33% chance to draw Revival during Code Blue
export const MAHIKA_BURNOUT_STREAK = 5 // Relaxed from 3 to 5 in standard phases
export const MAHIKA_VENI_VIDI_VICI_UNDERSTANDING_PER_TASK = 0.03 // +3% understanding per task
export const MAHIKA_VENI_VIDI_VICI_PROGRESS_PER_TASK = 0.04 // +4% progress per task
export const MAHIKA_TRIAGE_1ST_BONUS = 0.15 // +15% in 1st 1/3 lifespan
export const MAHIKA_TRIAGE_2ND_BONUS = 0.30 // +30% in 2nd 1/3 lifespan
export const MAHIKA_TRIAGE_3RD_BONUS = 0.45 // +45% in final 1/3 lifespan

// --- CHR-09 Rendra (Hukum) ---
export const UNDERSTANDING_CAP_RENDRA = 200 // Expanded from standard 120
export const RENDRA_DEVIL_DISGUISE_CHANCE = 0.30 // 30% card appears as Devil in hand
export const RENDRA_DEVIL_REAL_CHANCE = 0.50 // 50:50 real Devil vs disguised technique
export const RENDRA_COURT_CHANCE_PER_STACK = 0.015 // +1.5% chance per devil stack at Night
export const RENDRA_COURT_HAND_SIZE = 5
export const RENDRA_CARPE_DIEM_DURATION_CYCLES = 1
export const RENDRA_JUDGEMENT_DURATION_CYCLES = 1
export const RENDRA_EMPEROR_PROGRESS_PER_UNDERSTANDING = 0.1 // The Emperor: +0.1 progres splash per 1 poin pemahaman total

// --- CHR-10 Rasheed (Robotika & AI) ---
export const UNDERSTANDING_CAP_RASHEED = 160 // Expanded to accommodate continuous AI pretraining understanding
export const RASHEED_AI_PROGRESS_MIN = 8
export const RASHEED_AI_PROGRESS_MAX = 15
export const RASHEED_AI_UNDERSTANDING_ACTIVE_MIN = 8
export const RASHEED_AI_UNDERSTANDING_ACTIVE_MAX = 20
export const RASHEED_AI_UNDERSTANDING_IDLE_MIN = 5
export const RASHEED_AI_UNDERSTANDING_IDLE_MAX = 15
export const RASHEED_AI_SPLASH_MIN = 0.10 // +10% splash
export const RASHEED_AI_SPLASH_MAX = 0.15 // +15% splash
export const RASHEED_AI_DRIFT_RISK_PER_PHASE = 5 // Legacy fallback / reference
export const RASHEED_AI_DRIFT_MIN_PER_PHASE = 1 // +1% per phase min
export const RASHEED_AI_DRIFT_MAX_PER_PHASE = 5 // +5% per phase max
export const RASHEED_AI_HALLUCINATION_CHANCE = 0.15 // 15%
export const RASHEED_AI_HALLUCINATION_PROGRESS_LOSS = 10 // -10 progress
export const RASHEED_AI_HALLUCINATION_STRESS_PENALTY = 1 // +1 stress
export const RASHEED_AI_OUT_OF_CONTEXT_CHANCE = 0.10 // 10%
export const RASHEED_AI_OUT_OF_CONTEXT_DURATION_PHASES = 2
export const RASHEED_AI_CRASH_CHANCE = 0.05 // 5%
export const RASHEED_AI_PROGRESS_CAP_RATIO = 0.75 // Autonomous AI can only progress up to 75%
export const RASHEED_SUDOKU_MAX_HINTS = 3
export const RASHEED_SUDOKU_4X4_MIN_BLANKS = 4
export const RASHEED_SUDOKU_4X4_MAX_BLANKS = 6

// --- CHR-11 Nindya (Arsitektur) ---
export const NINDYA_PRESTRESSED_BURDEN_TIER1 = 4 // Burden >= 4: +25% progress
export const NINDYA_PRESTRESSED_TIER1_PROGRESS_BONUS = 0.25
export const NINDYA_PRESTRESSED_BURDEN_TIER2 = 6 // Burden >= 6: -1 Energy, +50% progress
export const NINDYA_PRESTRESSED_TIER2_ENERGY_DISCOUNT = 1
export const NINDYA_PRESTRESSED_TIER2_PROGRESS_BONUS = 0.50
export const NINDYA_DRAFTING_FATIGUE_STRESS_THRESHOLD = 8
export const NINDYA_DRAFTING_FATIGUE_HAND_SIZE = 2
export const NINDYA_DRAFTING_FATIGUE_DURATION_PHASES = 2
export const NINDYA_ASSISTANCE_PROGRESS_THRESHOLD = 70 // >= 70% progress to request assistance
export const NINDYA_ASSISTANCE_BASE_ACC = 0.40 // 40% base ACC
export const NINDYA_ASSISTANCE_MAX_ACC = 0.95 // 95% cap ACC
export const NINDYA_ASSISTANCE_UNDERSTANDING_FACTOR = 0.005 // 0.5 * Pemahaman
export const NINDYA_ASSISTANCE_REJECTION_PROGRESS_PENALTY = 0.20 // -20% progress on Coret Merah
export const NINDYA_ASSISTANCE_REJECTION_STRESS_PENALTY = 2 // +2 stress
export const NINDYA_STUDIO_CYCLES: readonly number[] = [4, 8, 12, 16] as const
export const NINDYA_STUDIO_PROGRESS_BONUS = 0.40 // +40% progress
export const NINDYA_STUDIO_HANGOVER_CYCLES: readonly number[] = [5, 9, 13] as const
export const NINDYA_STUDIO_HANGOVER_ENERGY = 2
export const NINDYA_STUDIO_HANGOVER_JOY_PENALTY = 2
export const NINDYA_STUDIO_HANGOVER_MAX_ENERGY = 5
export const NINDYA_STUDIO_HANGOVER_MAX_JOY = 5
export const NINDYA_STUDIO_HANGOVER_MIN_STRESS = 5

// --- CHR-12 Pia (Kimia Murni) ---
export const PIA_CHAPTER_CYCLES: readonly number[] = [1, 5, 9, 13] as const
export const PIA_REACTION_DURATION_CYCLES = 4

// --- CHR-13 Seruni (Seni Musik) ---
export const SERUNI_NOTES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'] as const
export const SERUNI_BASE_NOTES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La'] as const
export const SERUNI_SCORE_MAX_SLOTS = 7
export const SERUNI_HAND_NOTE_CHANCE = 0.60
export const SERUNI_DISCORDANT_CHANCE = 0
export const SERUNI_OVERCHARGE_JOY_CAP = 10
export const SERUNI_EXPLOSION_ADRENALIN_STRESS = 2
export const SERUNI_EXPLOSION_ADRENALIN_ENERGY = -4
export const SERUNI_EXPLOSION_JOY_BONUS = 10
export const SERUNI_EXPLOSION_OVERCHARGE_BONUS = 10
export const SERUNI_POST_CONCERT_FATIGUE_TURNS = 4
export const SERUNI_POST_CONCERT_REST_ENERGY_CAP = 1
export const SERUNI_GUGUP_PANGGUNG_STRESS = 10
export const SERUNI_NADA_HANGUS_KEEP_COUNT = 3
export const SERUNI_NADA_HANGUS_JOY_PENALTY = 5
export const SERUNI_NADA_HANGUS_STRESS_PENALTY = 3
export const SERUNI_LECTURE_DISPENSATION_UNDERSTANDING = 20
export const SERUNI_TA1_DEADLINE_CYCLE = 12
export const SERUNI_TA1_TASK_ID = 'TSK-1319'
export const SERUNI_TA2_TASK_ID = 'TSK-1320'
export const SERUNI_SARASVATI_NOTE_STACK = 1
export const SERUNI_SARASVATI_EXPLOSION_STACK = 3
export const SERUNI_SARASVATI_PER_STACK = 1

export const SERUNI_NOTE_BASE_EFFECTS = {
  Do: 14, // +14 Understanding (active course)
  Re: 2, // +2 Joy
  Mi: 2, // -2 Stress
  Fa: 25, // 25% Splash Progress to other active tasks
  Sol: 16, // +16 Progress (target task)
  La: 3, // +3 Energy
} as const

export const SERUNI_PERFECT_SCALE_BONUS = {
  joy: 6,
  stress: -4,
  allCoursesUnderstanding: 25,
} as const

export function getSeruniResonanceMultiplier(count: number): number {
  if (count <= 0) return 0
  if (count === 1) return 1.0
  if (count === 2) return 2.0
  if (count === 3) return 3.5
  if (count === 4) return 5.0
  return 7.0
}

// --- CHR-14 Senja (Film & Fotografi Analog) ---
export const SENJA_TA_TASK_ID = 'TSK-1426'
export const SENJA_FILM_ROLLS_INIT = 5
export const SENJA_ALBUM_MAX_SLOTS = 3
export const SENJA_RESILIENCE_BASE_PCT = 1
export const SENJA_RESILIENCE_REPEAT_EXTRA_PCT = 0.5
export const SENJA_RESILIENCE_MAX_PCT = 80
export const SENJA_ICEBERG_FLAT_BONUS = 2
export const SENJA_RUMINATION_TURNS = 4
export const SENJA_NEGATIVE_THOUGHT_NORMAL_CHANCE = 0.20
export const SENJA_MEMORABILIA_LOCK_TURNS = 2
export const SENJA_HELPLESSNESS_LOCK_TURNS = 2
export const SENJA_TITLED_NORMAL_TURNS = 2
export const SENJA_LIFESPAN_BONUS_BABAK = 12
export const SENJA_BANNED_CARDS: readonly TechniqueId[] = [
  'TEK_02',
  'TEK_06',
  'TEK_15',
  'TEK_19',
  'TEK_24',
] as const
export const SENJA_NEGATIVE_THOUGHT_IDS: readonly SenjaNegativeThoughtId[] = [
  'NEG_01',
  'NEG_02',
  'NEG_03',
  'NEG_04',
  'NEG_05',
] as const

// ============================================================================
// SISTEM TUGAS V2 & FASE PENUTUP CONSTANTS (SPEC_SISTEM_TUGAS_V2)
// ============================================================================

export const SOFT_CAP_ACTIVE_MANDATORY_TASKS = 4
export const EARLY_COMPLETION_PHASE_BONUS = 250
export const EARLY_COMPLETION_UNDERSTANDING_PER_PHASE = 2
export const CLOSING_PHASE_UNDERSTANDING_MULT = 0.7
export const CLOSING_PHASE_ENERGY_COST_MULT = 0.5
export const CLOSING_STUDY_TARGET_UNDERSTANDING = 120
export const CLOSING_STUDY_COMPLETION_SCORE_BONUS = 500
export const OPTIONAL_TASK_COMPLETION_SCORE_BONUS = 250
export const CANONICAL_CURRICULUM_SCORE_CAP = 8000
export const CANONICAL_ACTIVE_COURSES = 4
export const HOMECOMING_SKIP_CYCLES = 2
export const CLOSING_PHASE_LIFE_QUALITY_CARDS = ['TEK_59', 'TEK_60'] as const

export const OPTIONAL_ORG_REWARD_JOY = 2
export const OPTIONAL_ORG_REWARD_STRESS = -2
export const OPTIONAL_RESEARCH_SPLASH_UNDERSTANDING = 20
export const OPTIONAL_RESEARCH_SPLASH_PROGRESS = 15
export const OPTIONAL_RESEARCH_FALLBACK_UNDERSTANDING = 10
export const OPTIONAL_COMPETITION_FAIL_STRESS_AMOUNT = 1
export const OPTIONAL_COMPETITION_FAIL_STRESS_PHASES = 8

export const COMPETITION_TIER_ORDER: readonly CompetitionTier[] = [
  'Universitas',
  'Kota',
  'Provinsi',
  'Nasional',
  'Internasional',
] as const

export const COMPETITION_IPK_MODIFIERS: Record<CompetitionTier, number> = {
  Universitas: 0.03,
  Kota: 0.05,
  Provinsi: 0.07,
  Nasional: 0.10,
  Internasional: 0.15,
}

export const COMPETITION_TARGETS: Record<CompetitionTier, { understanding: number; progress: number }> = {
  Universitas: { understanding: 25, progress: 40 },
  Kota: { understanding: 35, progress: 55 },
  Provinsi: { understanding: 45, progress: 70 },
  Nasional: { understanding: 60, progress: 85 },
  Internasional: { understanding: 80, progress: 100 },
}

// --- CHR-15 Karsa (Seni Teater · Seven Deadly Sins) ---
export const KARSA_MASK_BASE_CHANCE = 0.21
export const KARSA_MASK_BOOSTED_CHANCE = 0.35
export const KARSA_MASK_BOOST_WEIGHT = 3
export const KARSA_FP_THRESHOLD = 60
export const KARSA_EGO_FP_PENALTY = 0
export const KARSA_FINALE_TURNS = 7
export const KARSA_FINALE_ID_DOM_MULT = 1.8
export const KARSA_FINALE_SUPEREGO_BONUS_PER_TURN = 8
export const KARSA_FINALE_EGO_INITIAL_VITALITY = 8
export const KARSA_FINALE_ACADEMIC_VISUAL_CAP = 100
export const KARSA_FINALE_VITALITY_VISUAL_CAP = 15
export const KARSA_GREED_ENERGY_LOCK = 4
export const KARSA_GREED_HAND_SIZE = 5
export const KARSA_SLOTH_PROGRESS_MULT = 0.55
export const KARSA_LUST_PER_JOY_RATE = 0.25
export const KARSA_PRIDE_FLAT_BONUS = 25
export const KARSA_PRIDE_SOLO_SPLASH_RATE = 0.2
export const KARSA_PRIDE_OVERLOAD_STRESS = 3
export const KARSA_WRATH_ENERGY_PENALTY = 2
export const KARSA_SINS_ORDER: readonly KarsaSinId[] = [
  'wrath',
  'pride',
  'greed',
  'sloth',
  'gluttony',
  'envy',
  'lust',
] as const



