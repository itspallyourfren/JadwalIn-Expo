// src/store/gameTutorial.ts - In-Memory Deterministic Tutorial Sandbox
import type { ActiveRunState, GameStoreState, TaskRunState } from '../data/types'

export const createTutorialRunState = (): ActiveRunState => {
  const activeTasks: TaskRunState[] = [
    {
      id: 'TSK-0101',
      characterId: 'CHR-01',
      course: 'Komunikasi Massa',
      name: 'Review Jurnal Media Massa',
      scale: 'Kecil',
      targetUnderstanding: 20,
      targetProgress: 4, // Ditargetkan 4 agar Pomodoro (+3) + 1 aksi lanjutan langsung 100%
      progress: 0,
      lifespanBabak: 12,
      remainingBabak: 12,
      status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 4 },
      probability: 'Pasti',
    },
    {
      id: 'TSK-0102',
      characterId: 'CHR-01',
      course: 'Komunikasi Massa',
      name: 'Analisis Framing Berita TV',
      scale: 'Sedang',
      targetUnderstanding: 35,
      targetProgress: 8,
      progress: 0,
      lifespanBabak: 16,
      remainingBabak: 16,
      status: 'ACTIVE',
      spawnRange: { minCycle: 3, maxCycle: 7 },
      probability: 'Pasti',
    },
    {
      id: 'TSK-0103',
      characterId: 'CHR-01',
      course: 'Manajemen PR & Krisis',
      name: 'Simulasi Konferensi Pers',
      scale: 'Kecil',
      targetUnderstanding: 20,
      targetProgress: 6,
      progress: 0,
      lifespanBabak: 12,
      remainingBabak: 12,
      status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 4 },
      probability: 'Pasti',
    },
  ]

  return {
    seed: 42,
    rngState: 42,
    gameState: 'STATE_ACTION_SELECT',
    characterId: 'CHR-01',
    cycle: 1,
    phase: 'Pagi',
    stats: {
      energy: 8,
      joy: 7,
      stress: 2,
    },
    activeTasks,
    pinnedTaskIds: ['TSK-0101', 'TSK-0102'],
    modalQueue: [],
    pendingPinSwapTaskId: null,
    courseUnderstanding: {
      'Komunikasi Massa': 15,
      'Manajemen PR & Krisis': 0,
      'Riset Terapan': 0,
      'Etika Komunikasi': 0,
      'Tugas Akhir': 0,
    },
    deck: ['TEK_01', 'TEK_08', 'TEK_04', 'TEK_02', 'TEK_09', 'TEK_15', 'TEK_28'],
    drawPile: ['TEK_02', 'TEK_09', 'TEK_15', 'TEK_28'],
    hand: ['TEK_01', 'TEK_08', 'TEK_04'],
    discardPile: [],
    exhaustPile: [],
    rerollsLeft: 2,
    thinningUsed: false,
    absenceCount: 0,
    burnoutStreak: 0,
    apathyStreak: 0,
    activeConditions: [
      {
        key: 'theZone',
        name: 'The Zone',
        durationTurns: 2,
      },
    ],
    selectedTaskId: 'TSK-0101',
    lectureActive: false,
    pendingEventId: null,
    pendingTaskArrival: null,
    actionHistory: [],
    finalEndingId: null,
    finalGpa: 0,
    finalScore: 0,
    isClutchSubmitted: false,
    lastRestResult: null,
  }
}

export const startTutorialState = (state: GameStoreState): Partial<GameStoreState> => ({
  backupRun: state.currentRun,
  currentRun: createTutorialRunState(),
  isTutorialMode: true,
})

export const finishTutorialState = (state: GameStoreState): Partial<GameStoreState> => ({
  currentRun: state.backupRun,
  backupRun: null,
  isTutorialMode: false,
})
