// src/store/gameInit.ts - Run Initialization Helper
import { EXPERT_CHARACTERS } from '../data/expertCharacters'
import karakterJson from '../data/karakter.json'
import type {
  ActiveRunState,
  CharacterData,
  CharacterId,
  CourseName,
} from '../data/types'
import { generateStarterDeck, shufflePile } from '../engine/deck'
import { isNindyaScaleLocked } from '../engine/expertMechanics'
import { createRng } from '../engine/rng'
import { selectRunTaskPool } from '../engine/taskSpawn'
import { SENJA_FILM_ROLLS_INIT } from '../data/constants'

export const createInitialRunState = (
  characterId: CharacterId,
  seed: number = Date.now()
): ActiveRunState => {
  const rng = createRng(seed)
  const char =
    (karakterJson as CharacterData[]).find((c) => c.id === characterId) ??
    EXPERT_CHARACTERS.find((c) => c.id === characterId) ??
    karakterJson[0]

  // Task Pool with Progressive Spawning
  const activeTasks = selectRunTaskPool(characterId, rng)
  const firstActive = activeTasks.find((t) => t.status === 'ACTIVE')

  // Starter Deck (Weighted random from pool based on Kemungkinan Muncul; Fabian CHR-04 has 7 + TEK_23 = 8 cards)
  const starterDeck = generateStarterDeck(characterId, rng)
  const shuffledDraw = shufflePile(starterDeck, rng)

  // Initial Course Understanding
  const initialUnderstanding: Record<CourseName, number> = {}
  const uniqueCourses = Array.from(new Set(activeTasks.map((t) => t.course)))
  for (const c of uniqueCourses) {
    // Catch-up balancing for Nirmala (CHR-02) & Sheva (CHR-06): +10 Poin Pemahaman acak
    if (characterId === 'CHR-02' || characterId === 'CHR-06') {
      initialUnderstanding[c] = Math.floor(rng() * 10) + 5
    } else {
      initialUnderstanding[c] = 0
    }
  }

  return {
    seed,
    rngState: seed,
    gameState: 'STATE_PHASE_DRAW',
    characterId,
    cycle: 1,
    phase: 'Pagi',
    stats: {
      energy: char.initialEnergy,
      joy: char.initialJoy,
      stress: char.initialStress,
    },
    activeTasks,
    pinnedTaskIds: activeTasks
      .filter((t) => t.status === 'ACTIVE')
      .slice(0, characterId === 'CHR-10' ? 1 : 3)
      .map((t) => t.id),
    modalQueue: characterId === 'CHR-12' ? ['PIA_REAGENT'] : [],
    pendingPinSwapTaskId: null,
    courseUnderstanding: initialUnderstanding,
    deck: starterDeck,
    drawPile: shuffledDraw,
    hand: [],
    discardPile: [],
    exhaustPile: [],
    rerollsLeft: 2,
    thinningUsed: false,
    absenceCount: 0,
    burnoutStreak: 0,
    apathyStreak: 0,
    activeConditions: [],
    selectedTaskId: firstActive?.id ?? null,
    lectureActive: false,
    pendingEventId: null,
    pendingTaskArrival: null,
    actionHistory: [],
    finalEndingId: null,
    finalGpa: 0,
    finalScore: 0,
    isClutchSubmitted: false,
    lastRestResult: null,
    nirmalaInAMoodCycleTriggered: undefined,
    fabianRestsThisCycle: 0,
    fabianJokiUsed: false,
    decisionStartedAt: Date.now(),
    runStartedAt: Date.now(),

    // --- CHR-07 Bhumi ---
    energyReserve: 0,
    burdenStacks: 0,
    isOverwhelmed: false,
    overwhelmedCyclesLeft: 0,
    adaptUsedThisCycle: false,
    adaptOutcome: null,

    // --- CHR-08 Mahika ---
    criticalStacks: 0,
    isCodeBlue: false,

    // --- CHR-09 Rendra ---
    devilStacks: 0,
    carpeDiemCyclesLeft: 0,
    judgementCyclesLeft: 0,

    // --- CHR-10 Rasheed ---
    aiSlotTaskId: characterId === 'CHR-10'
      ? (activeTasks.find((t) => t.status === 'ACTIVE' && t.id !== activeTasks[0]?.id && (t.isAiCompatible || t.name.includes('[AI]')) )?.id ?? null)
      : null,
    aiDriftRisk: 0,
    isAiCatastrophicCrash: false,
    isSudokuDebugOpen: false,

    // --- CHR-11 Nindya ---
    scaleLockActive: characterId === 'CHR-11' ? isNindyaScaleLocked(activeTasks) : false,
    isStudioCharrette: false,
    isStudioHangover: false,

    // --- CHR-12 Pia ---
    piaActiveReaction: null,
    piaActiveChapter: 1,

    // --- CHR-13 Seruni ---
    seruniScoreSlots: [],
    seruniHandNotes: [],
    seruniIsScoreReady: false,
    seruniOverchargeJoy: 0,
    seruniPostConcertFatigueTurns: 0,
    seruniScoreExplosionsCount: 0,
    seruniNoteAddedSeq: 0,
    seruniExplosionSeq: 0,
    seruniLastExplosion: null,

    // --- CHR-14 Senja ---
    senjaFilmRollsLeft: characterId === 'CHR-14' ? SENJA_FILM_ROLLS_INIT : 0,
    senjaAlbum: [],
    senjaVisitedPhases: characterId === 'CHR-14' ? { '1-Pagi': 1 } : undefined,
    senjaResilienceBonusPct: 0,
    senjaIcebergStacks: 0,
    senjaRuminationTurnsLeft: 0,
    senjaRuminationSeenNegatives: [],
    senjaMemoryTaggedActive: false,
    senjaClaustrumActiveThisTurn: false,
    senjaHelplessnessLockTurns: 0,
    senjaHelplessnessForcedCardIdx: null,
    senjaHelplessnessRuminationPending: false,
    senjaFightBackPenaltyNextTurn: false,
    senjaNextTurnSingleTechOnly: false,
    senjaNextTurnNoTechCards: false,
    senjaMemorabiliaLockedHand: null,
    senjaTitledFlatOnlyTurns: 0,
    senjaPermanentTitles: [],
    senjaLastCaptureFlashSeq: 0,
    senjaNostalgiaCutsceneSeq: 0,
    senjaNostalgiaLeapCount: 0,

    // --- CHR-15 Karsa ---
    karsaActiveMask: null,
    karsaPreviousMask: null,
    karsaHandMasks: [],
    karsaIdStacks: 0,
    karsaEgoStacks: 0,
    karsaSuperegoStacks: 0,
    karsaFpTriggered: false,
    karsaIsInFinale: false,
    karsaFinaleTurnsLeft: 0,
    karsaFinalePoolProgress: 0,
    karsaFinalePoolUnderstanding: 0,
    karsaPendingFinaleBeforeCycle: false,
    karsaPendingChapterStory: null,
    karsaJustSubmittedTask: false,
    karsaJustRerolledHand: false,

    // --- Card V2 System ---
    pendingEffects: [],
    longTermMemoryPile: [],
    pendingHandMods: null,
    reservedHandCards: [],
    riskFailStreak: 0,
    deferredReturnCards: [],
    echoStages: {},
    studyActionsToday: 0,
    recentOfficeHoursCycle: null,
    activeTechniqueChoice: null,

    // --- Sistem Tugas V2 & Fase Penutup ---
    activeMandatoryTasks: activeTasks,
    pendingMandatoryTasks: activeTasks.filter((t) => t.status === 'QUEUED').map((t) => t.id),
    allMandatoryTasksCompleted: false,
    activeOptionalTasks: [],
    offeredOptionalDefinitionIds: [],
    pendingOptionalTaskOffer: null,
    pendingCompetitionContinue: null,
    competitionIpkBonus: 0,
    endgamePhase: null,
    pendingEndgameChoice: false,
  }
}
