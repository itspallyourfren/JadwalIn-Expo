// src/store/achievementActionsHelper.ts - Achievement Dispatcher & Tracking Helper
import type {
  AchievementId,
  ActiveRunState,
  GameStoreState,
  RestId,
  TaskId,
  TechniqueId,
} from '../data/types'
import { getAchievementById } from '../data/achievementsData'
import {
  evaluateRuntimeAchievements,
  reconcileRetroactiveAchievements,
  type RuntimeAchievementContext,
} from '../engine/achievement'

/**
 * Memperbarui hitungan penggunaan kartu dan mengevaluasi capaian runtime kartu
 */
export const trackCardPlayAchievements = (
  run: ActiveRunState,
  techniqueId: TechniqueId,
  archive: GameStoreState['archive']
): { nextRun: ActiveRunState; newlyUnlocked: AchievementId[] } => {
  const currentUsage = { ...(run.techniqueUsageCount ?? {}) }
  currentUsage[techniqueId] = (currentUsage[techniqueId] ?? 0) + 1

  const currentFrog = { ...(run.morningFrogPlayedCount ?? {}) }
  if (run.phase === 'Pagi' && techniqueId === 'TEK_09') {
    currentFrog['TEK_09'] = (currentFrog['TEK_09'] ?? 0) + 1
  }

  // Tracking peak stress & vitality
  const currentPeakStress = Math.max(run.peakStress ?? 0, run.stats.stress)

  // Tracking consecutive phase techniques (e.g. TEK_01 followed by TEK_16)
  const prevTechnique = run.lastTechniquePlayedId
  const consecutivePhaseTechniques: [TechniqueId, TechniqueId] | null = prevTechnique
    ? [prevTechnique, techniqueId]
    : null

  const nextRun: ActiveRunState = {
    ...run,
    techniqueUsageCount: currentUsage,
    morningFrogPlayedCount: currentFrog,
    peakStress: currentPeakStress,
    lastTechniquePlayedId: techniqueId,
    consecutivePhaseTechniques,
  }

  const unlockedSet = new Set<AchievementId>(archive.unlockedAchievements ?? [])
  const newlyUnlocked = evaluateRuntimeAchievements(nextRun, unlockedSet, {
    actionType: 'CARD',
    cardId: techniqueId,
  })

  return { nextRun, newlyUnlocked }
}

/**
 * Memperbarui hitungan penggunaan istirahat dan mengevaluasi capaian runtime istirahat
 */
export const trackRestAchievements = (
  run: ActiveRunState,
  restId: RestId,
  archive: GameStoreState['archive']
): { nextRun: ActiveRunState; newlyUnlocked: AchievementId[] } => {
  const currentRestUsage = { ...(run.restUsageCount ?? {}) }
  currentRestUsage[restId] = (currentRestUsage[restId] ?? 0) + 1

  const nextRun: ActiveRunState = {
    ...run,
    restUsageCount: currentRestUsage,
    lastTechniquePlayedId: undefined, // reset combo kartu
  }

  const unlockedSet = new Set<AchievementId>(archive.unlockedAchievements ?? [])
  const newlyUnlocked = evaluateRuntimeAchievements(nextRun, unlockedSet, {
    actionType: 'REST',
    restId,
  })

  return { nextRun, newlyUnlocked }
}

/**
 * Evaluasi capaian saat tugas kuliah selesai dikumpulkan (Turn-In)
 */
export const trackTaskTurnInAchievements = (
  run: ActiveRunState,
  taskId: TaskId,
  archive: GameStoreState['archive']
): AchievementId[] => {
  const unlockedSet = new Set<AchievementId>(archive.unlockedAchievements ?? [])
  return evaluateRuntimeAchievements(run, unlockedSet, {
    actionType: 'TASK',
    completedTaskId: taskId,
  })
}

/**
 * Evaluasi capaian saat aksi pilihan kartu interaktif / V2 selesai
 */
export const trackChoiceAchievements = (
  run: ActiveRunState,
  archive: GameStoreState['archive'],
  ctx: RuntimeAchievementContext
): AchievementId[] => {
  const unlockedSet = new Set<AchievementId>(archive.unlockedAchievements ?? [])
  return evaluateRuntimeAchievements(run, unlockedSet, {
    actionType: 'CHOICE',
    ...ctx,
  })
}

/**
 * Menerapkan unlock achievement ke state store, memutar audio, dan memunculkan toast
 */
export const triggerAchievementUnlock = (
  newlyUnlocked: AchievementId[],
  get: () => GameStoreState,
  set: (partial: Partial<GameStoreState> | ((s: GameStoreState) => Partial<GameStoreState>)) => void
): void => {
  if (!newlyUnlocked || newlyUnlocked.length === 0) return

  const state = get()
  const currentArchive = state.archive ?? { unlockedEndings: [], completedRuns: [] }
  const existingSet = new Set<AchievementId>(currentArchive.unlockedAchievements ?? [])
  const actualNew = newlyUnlocked.filter((id) => !existingSet.has(id))

  if (actualNew.length === 0) return

  const updatedUnlocked = [...(currentArchive.unlockedAchievements ?? []), ...actualNew]
  const updatedDates = { ...(currentArchive.achievementUnlockDates ?? {}) }
  const nowIso = new Date().toISOString()
  for (const id of actualNew) {
    if (!updatedDates[id]) updatedDates[id] = nowIso
  }

  // Rekonsiliasi retroaktif tambahan (mis. jika unlock ini menggenapi 157 capaian -> ACH_100)
  const retroArchive = {
    ...currentArchive,
    unlockedAchievements: updatedUnlocked,
    achievementUnlockDates: updatedDates,
  }
  const retroNew = reconcileRetroactiveAchievements(retroArchive)
  for (const id of retroNew) {
    if (!updatedUnlocked.includes(id)) {
      updatedUnlocked.push(id)
      updatedDates[id] = nowIso
      actualNew.push(id)
    }
  }

  const toastItem = getAchievementById(actualNew[0]) ?? null

  set({
    archive: {
      ...currentArchive,
      unlockedAchievements: updatedUnlocked,
      achievementUnlockDates: updatedDates,
    },
    activeAchievementToast: toastItem,
  })
}
