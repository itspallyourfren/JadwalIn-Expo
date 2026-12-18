// src/engine/expoRun.ts — Pure deterministic logic for Jadwal-In! Expo Version
import {
  EXPO_CHARACTER_UI_OVERRIDES,
  EXPO_MAX_CYCLES,
  EXPO_SCRIPTS,
  EXPO_TASKS_BY_CHARACTER,
  isExpoCharacterId,
  type ExpoCharacterId,
} from '../data/expoConfig'
import type { ActiveRunState, CharacterId, RestId, TaskRunState, TechniqueId } from '../data/types'
import { isFallacyCard } from '../data/fallacyCards'

export type ExpoPredicateId = 'mantap' | 'santai' | 'napas'

export type ExpoRunSummary = {
  predicate: ExpoPredicateId
  score: number
  completedCount: number
  totalTasks: number
  phasesPlayed: number
  usedTechniques: TechniqueId[]
  seenFallacyId: TechniqueId | null
}

const EXPO_FALLBACK_CARDS: readonly TechniqueId[] = ['TEK_01', 'TEK_08', 'TEK_16']

export const resolveExpoCharacterId = (characterId: CharacterId | string): ExpoCharacterId =>
  isExpoCharacterId(characterId) ? characterId : 'CHR-01'

export const createExpoRunState = (rawCharacterId: CharacterId): ActiveRunState => {
  const characterId = resolveExpoCharacterId(rawCharacterId)
  const script = EXPO_SCRIPTS[characterId]
  const taskTemplates = EXPO_TASKS_BY_CHARACTER[characterId]
  const uiOverride = EXPO_CHARACTER_UI_OVERRIDES[characterId]

  const firstTask: TaskRunState = {
    id: taskTemplates[0].id,
    characterId,
    course: taskTemplates[0].course,
    name: taskTemplates[0].nameId,
    scale: taskTemplates[0].scale,
    targetUnderstanding: taskTemplates[0].targetUnderstanding,
    targetProgress: taskTemplates[0].targetProgress,
    progress: 0,
    lifespanBabak: taskTemplates[0].lifespanBabak,
    remainingBabak: taskTemplates[0].lifespanBabak,
    status: 'ACTIVE',
    spawnRange: { minCycle: 1, maxCycle: 1 },
    probability: 'Pasti',
  }

  const courseUnderstanding: Record<string, number> = {}
  for (const tpl of taskTemplates) {
    // Beri modal awal pemahaman (4 poin) agar tugas pertama langsung siap kumpul setelah 1x Pomodoro
    courseUnderstanding[tpl.course] = 4
  }

  const initialHand = [...script.initialHand]
  const drawPile = [...script.drawQueue]
  const deck = [...initialHand, ...drawPile.slice(0, 6)]

  return {
    seed: 2026,
    rngState: 2026,
    gameState: 'STATE_SEMESTER_INIT',
    activeStoryId: uiOverride.prologueStoryId,
    characterId,
    cycle: 1,
    phase: 'Pagi',
    stats: { ...script.initialStats },
    activeTasks: [firstTask],
    pinnedTaskIds: [firstTask.id],
    modalQueue: [],
    pendingPinSwapTaskId: null,
    courseUnderstanding,
    deck,
    drawPile,
    hand: initialHand,
    discardPile: [],
    exhaustPile: [],
    rerollsLeft: 2,
    thinningUsed: true, // Nonaktifkan deck thinning di versi Expo
    absenceCount: 0,
    burnoutStreak: 0,
    apathyStreak: 0,
    sleepDebtNights: 0,
    activeConditions: [],
    selectedTaskId: firstTask.id,
    lectureActive: false,
    scheduledLectureCourse: null,
    pendingEventId: null,
    pendingTaskArrival: null,
    actionHistory: [],
    finalEndingId: null,
    finalGpa: 0,
    finalScore: 0,
    isClutchSubmitted: false,
    lastRestResult: null,
    decisionStartedAt: Date.now(),
    runStartedAt: Date.now(),

    // --- CHR-07 Bhumi (autentik versi mahir) ---
    energyReserve: 0,
    burdenStacks: 0,
    isOverwhelmed: false,
    overwhelmedCyclesLeft: 0,
    adaptUsedThisCycle: false,
    adaptOutcome: null,

    // --- Card V2 defaults ---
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

    // --- Expo flags & cursors ---
    isExpoMode: true,
    expoDrawCursor: 0,
    expoRerollCursor: 0,
    expoRestCursor: 0,
    expoEventTriggered: false,
    expoFallacyTriggered: false,
    expoDraftTriggered: false,
    expoSeenFallacyId: null,
    expoPendingDraftOptions: null,
    expoSpawnedTaskCount: 1,
    expoPendingTaskAfterDraft: false,
  }
}

export const buildNextExpoArrivalTask = (run: ActiveRunState): TaskRunState | null => {
  if (!run.isExpoMode) return null
  const characterId = resolveExpoCharacterId(run.characterId)
  const templates = EXPO_TASKS_BY_CHARACTER[characterId]
  const nextTpl = templates.find((tpl) => !run.activeTasks.some((t) => t.id === tpl.id))
  if (!nextTpl) return null

  const elapsedPhases = (run.cycle - 1) * 4 + ['Pagi', 'Siang', 'Sore', 'Malam'].indexOf(run.phase)
  const remaining = Math.max(1, EXPO_MAX_CYCLES * 4 - elapsedPhases)

  return {
    id: nextTpl.id,
    characterId,
    course: nextTpl.course,
    name: nextTpl.nameId,
    scale: nextTpl.scale,
    targetUnderstanding: nextTpl.targetUnderstanding,
    targetProgress: nextTpl.targetProgress,
    progress: 0,
    lifespanBabak: nextTpl.lifespanBabak,
    remainingBabak: remaining,
    status: 'ACTIVE',
    spawnRange: { minCycle: run.cycle, maxCycle: run.cycle },
    probability: 'Pasti',
  }
}

export const drawFromExpoQueue = (
  characterId: CharacterId,
  cursor: number,
  count: number,
  existingHand: readonly TechniqueId[] = []
): { drawn: TechniqueId[]; nextCursor: number } => {
  const script = EXPO_SCRIPTS[resolveExpoCharacterId(characterId)]
  const queue = script.drawQueue.length > 0 ? script.drawQueue : EXPO_FALLBACK_CARDS
  const drawn: TechniqueId[] = []
  let idx = cursor
  let guard = 0
  const maxGuard = queue.length * 3 + count

  while (drawn.length < count && guard < maxGuard) {
    const candidate = queue[idx % queue.length]
    idx += 1
    guard += 1
    if (!drawn.includes(candidate) && !existingHand.includes(candidate)) {
      drawn.push(candidate)
    }
  }

  while (drawn.length < count) {
    drawn.push(queue[idx % queue.length])
    idx += 1
  }

  return { drawn, nextCursor: idx }
}

export const rerollFromExpoQueue = (
  characterId: CharacterId,
  cursor: number,
  count: number
): { hand: TechniqueId[]; nextCursor: number } => {
  const script = EXPO_SCRIPTS[resolveExpoCharacterId(characterId)]
  const queue = script.rerollQueue.length > 0 ? script.rerollQueue : EXPO_FALLBACK_CARDS
  const hand: TechniqueId[] = []
  let idx = cursor

  for (let i = 0; i < count; i += 1) {
    hand.push(queue[idx % queue.length])
    idx += 1
  }

  return { hand, nextCursor: idx }
}

export const nextExpoRestId = (
  characterId: CharacterId,
  cursor: number
): { restId: RestId; nextCursor: number } => {
  const script = EXPO_SCRIPTS[resolveExpoCharacterId(characterId)]
  const queue = script.restQueue
  const restId = queue[cursor % queue.length] ?? 'IST_01'
  return { restId, nextCursor: cursor + 1 }
}

export const getExpoDraftOptions = (characterId: CharacterId): TechniqueId[] => [
  ...EXPO_SCRIPTS[resolveExpoCharacterId(characterId)].draftOptions,
]

export const shouldEndExpoRun = (run: ActiveRunState): boolean => {
  if (!run.isExpoMode) return false
  const templates = EXPO_TASKS_BY_CHARACTER[resolveExpoCharacterId(run.characterId)]
  const allCompleted =
    run.activeTasks.length >= templates.length && run.activeTasks.every((t) => t.status === 'COMPLETED')
  return allCompleted || run.cycle > EXPO_MAX_CYCLES
}

export const evaluateExpoResult = (run: ActiveRunState): ExpoRunSummary => {
  const templates = EXPO_TASKS_BY_CHARACTER[resolveExpoCharacterId(run.characterId)]
  const totalTasks = Math.max(templates.length, run.activeTasks.length)
  const completedCount = run.activeTasks.filter((t) => t.status === 'COMPLETED').length
  const phasesPlayed = Math.max(1, run.actionHistory.length)

  // Kumpulkan teknik belajar unik yang sempat dipakai (tidak termasuk fallacy & rest)
  const usedSet = new Set<TechniqueId>()
  for (const entry of run.actionHistory) {
    const id = entry.techniqueId
    if (id && id.startsWith('TEK_') && !isFallacyCard(id)) {
      usedSet.add(id)
    }
  }

  // Hitung skor ringkas ramah booth (0–1000+)
  const taskScore = completedCount * 400
  const partialScore = run.activeTasks
    .filter((t) => t.status !== 'COMPLETED')
    .reduce((acc, t) => acc + Math.round((t.progress / Math.max(1, t.targetProgress)) * 150), 0)
  const balanceBonus = Math.max(0, (run.stats.energy + run.stats.joy) * 10 - run.stats.stress * 8)
  const earlyBonus = completedCount === totalTasks && run.cycle <= EXPO_MAX_CYCLES ? 100 : 0
  const score = Math.max(100, taskScore + partialScore + balanceBonus + earlyBonus)

  let predicate: ExpoPredicateId = 'napas'
  if (completedCount >= totalTasks && run.stats.stress <= 7 && run.stats.joy >= 3) {
    predicate = 'mantap'
  } else if (completedCount >= 2 || (completedCount >= 1 && partialScore >= 50)) {
    predicate = 'santai'
  }

  return {
    predicate,
    score,
    completedCount,
    totalTasks,
    phasesPlayed,
    usedTechniques: Array.from(usedSet),
    seenFallacyId: run.expoSeenFallacyId ?? null,
  }
}
