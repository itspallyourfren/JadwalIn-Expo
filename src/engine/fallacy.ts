// src/engine/fallacy.ts - Pure Engine for Logical Fallacy Passive Hand Modifiers & Deck Inflow
import { getFallacyCard, isFallacyCard } from '../data/fallacyCards'
import type { ActiveRunState, PlayerStats, TaskRunState, TechniqueData, TechniqueId } from '../data/types'

export type FallacyModifiers = {
  extraEnergyCost: number
  extraStressCost: number
  extraJoyDrain: number
  zeroUnderstanding: boolean
  progressMultiplier: number
  hasAnyFallacy: boolean
}

export const calcHandFallacyModifiers = (
  handIds?: readonly TechniqueId[] | null
): FallacyModifiers => {
  if (!handIds || handIds.length === 0) {
    return {
      extraEnergyCost: 0,
      extraStressCost: 0,
      extraJoyDrain: 0,
      zeroUnderstanding: false,
      progressMultiplier: 1,
      hasAnyFallacy: false,
    }
  }

  let extraEnergyCost = 0
  let extraStressCost = 0
  let extraJoyDrain = 0
  let zeroUnderstanding = false
  let progressMultiplier = 1
  let hasAnyFallacy = false

  for (const id of handIds) {
    if (!isFallacyCard(id)) continue
    hasAnyFallacy = true
    switch (id) {
      case 'FAL_01': // Ad Hominem: +2 Stres ekstra saat mengeksekusi kartu belajar
        extraStressCost += 2
        break
      case 'FAL_02': // Straw Man: Seluruh perolehan Poin Pemahaman menjadi 0
        zeroUnderstanding = true
        break
      case 'FAL_03': // Survivorship Bias: Perolehan Progres dipotong 50%
        progressMultiplier *= 0.5
        break
      case 'FAL_04': // Appeal to Authority: Biaya Energi kartu lain membengkak +2 Energi
        extraEnergyCost += 2
        break
      case 'FAL_05': // False Dilemma: Joy seketika anjlok -2 saat mengeksekusi kartu belajar
        extraJoyDrain += 2
        break
    }
  }

  return {
    extraEnergyCost,
    extraStressCost,
    extraJoyDrain,
    zeroUnderstanding,
    progressMultiplier,
    hasAnyFallacy,
  }
}

export const addFallacyToDeck = (
  run: ActiveRunState,
  fallacyId: TechniqueId
): ActiveRunState => {
  if (!isFallacyCard(fallacyId)) return run
  const currentDeck = run.deck ?? []
  const currentDiscard = run.discardPile ?? []
  if (currentDeck.includes(fallacyId)) return run
  return {
    ...run,
    deck: [...currentDeck, fallacyId],
    discardPile: [...currentDiscard, fallacyId],
  }
}

export const evaluateNightFallacyInflow = (
  run: ActiveRunState,
  updatedTasks: TaskRunState[],
  nextStats: PlayerStats,
  tookSleepRest: boolean
): { run: ActiveRunState; addedFallacy?: TechniqueData } => {
  const currentDeck = run.deck ?? []
  const currentStats = run.stats ?? { energy: 5, joy: 5, stress: 0 }
  const currentUnderstanding = run.courseUnderstanding ?? {}
  const activeTasks = (updatedTasks ?? []).filter((t) => t.status === 'ACTIVE')
  let candidateId: TechniqueId | null = null

  // 1. FAL_01 Ad Hominem: Stres >= 8 saat ada tugas aktif yang terlantar (>= 4 babak belum disentuh)
  if (
    !currentDeck.includes('FAL_01') &&
    currentStats.stress >= 8 &&
    activeTasks.some((t) => t.progress === 0 && (t.unstartedBabakCount ?? 0) >= 4)
  ) {
    candidateId = 'FAL_01'
  }
  // 2. FAL_04 Appeal to Authority: Begadang dalam kondisi energi kritis (<= 2)
  else if (
    !currentDeck.includes('FAL_04') &&
    !tookSleepRest &&
    currentStats.energy <= 2
  ) {
    candidateId = 'FAL_04'
  }
  // 3. FAL_03 Survivorship Bias: Tugas Besar/TA mendekati tenggat (<= 6 babak) dengan progres < 30%
  else if (
    !currentDeck.includes('FAL_03') &&
    activeTasks.some(
      (t) =>
        (t.scale === 'Besar' || t.scale === 'Tugas Akhir') &&
        t.remainingBabak <= 6 &&
        t.targetProgress > 0 &&
        t.progress / t.targetProgress < 0.3
    )
  ) {
    candidateId = 'FAL_03'
  }
  // 4. FAL_02 Straw Man: Tugas aktif ditelantarkan (>= 4 babak) dengan Pemahaman matkul masih 0
  else if (
    !currentDeck.includes('FAL_02') &&
    activeTasks.some(
      (t) =>
        (currentUnderstanding[t.course] ?? 0) === 0 &&
        (t.unstartedBabakCount ?? 0) >= 4
    )
  ) {
    candidateId = 'FAL_02'
  }
  // 5. FAL_05 False Dilemma: Stres tinggi (>= 8) atau Joy kritis (<= 2) saat tugas hampir deadline (<= 4 babak)
  else if (
    !currentDeck.includes('FAL_05') &&
    (nextStats.stress >= 8 || nextStats.joy <= 2) &&
    activeTasks.some((t) => t.remainingBabak <= 4 && t.progress < t.targetProgress)
  ) {
    candidateId = 'FAL_05'
  }

  if (!candidateId) {
    return { run }
  }

  const nextRun = addFallacyToDeck(run, candidateId)
  return {
    run: nextRun,
    addedFallacy: getFallacyCard(candidateId),
  }
}
