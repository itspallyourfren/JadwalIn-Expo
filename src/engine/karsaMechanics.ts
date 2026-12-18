// src/engine/karsaMechanics.ts - Pure Mechanics Engine for CHR-15 Karsa (Seven Deadly Sins & Finale Performance)
import {
  HIGH_STRESS_THRESHOLD,
  KARSA_EGO_FP_PENALTY,
  KARSA_FP_THRESHOLD,
  KARSA_GREED_HAND_SIZE,
  KARSA_LUST_PER_JOY_RATE,
  KARSA_MASK_BASE_CHANCE,
  KARSA_MASK_BOOSTED_CHANCE,
  KARSA_MASK_BOOST_WEIGHT,
  KARSA_PRIDE_FLAT_BONUS,
  KARSA_PRIDE_OVERLOAD_STRESS,
  KARSA_SINS_ORDER,
  KARSA_SLOTH_PROGRESS_MULT,
  KARSA_WRATH_ENERGY_PENALTY,
  UNDERSTANDING_CAP,
} from '../data/constants'
import { isFallacyCard } from '../data/fallacyCards'
import { isKarsaSinCard, KARSA_SINS_META } from '../data/karsaCards'
import { isSenjaNegativeThoughtCard } from '../data/senjaCards'
import teknikJson from '../data/teknik.json'
import type {
  ActiveRunState,
  CourseName,
  KarsaFreudDominance,
  KarsaSinId,
  TaskRunState,
  TechniqueData,
  TechniqueId,
} from '../data/types'
import { clampStat } from './formula'
import { calcEnergyReserveAddition } from './expertMechanics'

export function calcKarsaFpCounter(
  idStacks: number = 0,
  superegoStacks: number = 0,
  egoStacks: number = 0
): number {
  return Math.max(0, superegoStacks + idStacks + egoStacks - KARSA_EGO_FP_PENALTY * egoStacks)
}

export function getKarsaFreudDominance(
  idStacks: number = 0,
  superegoStacks: number = 0,
  egoStacks: number = 0
): KarsaFreudDominance {
  if (idStacks >= superegoStacks && idStacks >= egoStacks) return 'id'
  if (superegoStacks >= egoStacks) return 'superego'
  return 'ego'
}

export function getKarsaPinnedActiveTasks(
  activeTasks: readonly TaskRunState[] = [],
  pinnedTaskIds: readonly string[] = []
): TaskRunState[] {
  const pinSet = new Set(pinnedTaskIds)
  return activeTasks.filter(
    (t) => t.status === 'ACTIVE' && !t.isCourseStudyTask && pinSet.has(t.id)
  )
}

export function getTriggeredKarsaSins(
  run: Partial<ActiveRunState>,
  isReroll: boolean = false
): KarsaSinId[] {
  const triggered: KarsaSinId[] = []
  const stress = run.stats?.stress ?? 0
  const joy = run.stats?.joy ?? 0
  const energy = run.stats?.energy ?? 0
  const activeMandatoryOrNormal = (run.activeTasks ?? []).filter(
    (t) => t.status === 'ACTIVE' && !t.isCourseStudyTask
  )
  const pinnedSet = new Set(run.pinnedTaskIds ?? [])

  if (stress >= 10) triggered.push('wrath')
  if (run.karsaJustSubmittedTask) triggered.push('pride')
  if (joy >= 8) triggered.push('greed')
  if (energy <= 3) triggered.push('sloth')
  if (isReroll || run.karsaJustRerolledHand) triggered.push('gluttony')
  if (activeMandatoryOrNormal.some((t) => t.progress <= 0)) triggered.push('envy')
  if (
    activeMandatoryOrNormal.length > 0 &&
    activeMandatoryOrNormal.every((t) => pinnedSet.has(t.id))
  ) {
    triggered.push('lust')
  }

  return triggered
}

export function rollKarsaHandMasks(
  hand: readonly TechniqueId[],
  run: Partial<ActiveRunState>,
  rng: () => number,
  isReroll: boolean = false
): Array<KarsaSinId | null> {
  if (run.characterId !== 'CHR-15' || run.karsaIsInFinale) {
    return hand.map(() => null)
  }

  const triggered = new Set(getTriggeredKarsaSins(run, isReroll))
  const chance = triggered.size > 0 ? KARSA_MASK_BOOSTED_CHANCE : KARSA_MASK_BASE_CHANCE
  const tekMap = new Map((teknikJson as TechniqueData[]).map((t) => [t.id, t]))

  const totalWeight = KARSA_SINS_ORDER.reduce(
    (sum, sin) => sum + (triggered.has(sin) ? KARSA_MASK_BOOST_WEIGHT : 1),
    0
  )

  return hand.map((cardId) => {
    if (isFallacyCard(cardId) || isSenjaNegativeThoughtCard(cardId) || isKarsaSinCard(cardId)) {
      return null
    }
    const tek = tekMap.get(cardId)
    if (tek && tek.isPlayable === false) {
      return null
    }
    if (rng() >= chance) {
      return null
    }
    const roll = rng() * totalWeight
    let cumulative = 0
    for (const sin of KARSA_SINS_ORDER) {
      cumulative += triggered.has(sin) ? KARSA_MASK_BOOST_WEIGHT : 1
      if (roll <= cumulative) {
        return sin
      }
    }
    return KARSA_SINS_ORDER[KARSA_SINS_ORDER.length - 1]
  })
}

export function calcKarsaHandSizeOverride(run?: Partial<ActiveRunState>): number | null {
  if (run?.characterId === 'CHR-15' && run.karsaActiveMask === 'greed') {
    return KARSA_GREED_HAND_SIZE
  }
  return null
}

export function canKarsaReroll(
  run: Partial<ActiveRunState>,
  hasPlayableCard: boolean = true
): { allowed: boolean; reason?: string } {
  if (run.characterId !== 'CHR-15' || run.karsaIsInFinale) {
    return { allowed: true }
  }
  // Anti-softlock: if no card in hand can be played (e.g. only Fallacies or unaffordable cards), allow emergency redraw
  const allUnplayableInHand =
    !hasPlayableCard ||
    (Array.isArray(run.hand) &&
      run.hand.length > 0 &&
      run.hand.every((id) => isFallacyCard(id) || isSenjaNegativeThoughtCard(id)))
  if (allUnplayableInHand) {
    return { allowed: true }
  }
  if (run.karsaActiveMask === 'pride') {
    return { allowed: false, reason: 'pride' }
  }
  if (run.karsaActiveMask === 'greed') {
    const isVitalityCrisis =
      (run.stats?.stress ?? 0) >= HIGH_STRESS_THRESHOLD || (run.stats?.joy ?? 10) <= 2
    if (isVitalityCrisis) return { allowed: true }
    return { allowed: false, reason: 'greed' }
  }
  return { allowed: true }
}

export function canKarsaRest(
  run: Partial<ActiveRunState>,
  hasPlayableCard: boolean = true
): { allowed: boolean; reason?: string } {
  if (run.characterId !== 'CHR-15' || run.karsaIsInFinale) {
    return { allowed: true }
  }
  // Anti-softlock: if hand has 0 playable cards (and rerolls exhausted or blocked), allow emergency Rest
  const allUnplayableInHand =
    !hasPlayableCard ||
    (Array.isArray(run.hand) &&
      run.hand.length > 0 &&
      run.hand.every((id) => isFallacyCard(id) || isSenjaNegativeThoughtCard(id)))
  if (allUnplayableInHand) {
    return { allowed: true }
  }
  if (run.karsaActiveMask === 'greed') {
    const isVitalityCrisis =
      (run.stats?.stress ?? 0) >= HIGH_STRESS_THRESHOLD || (run.stats?.joy ?? 10) <= 2
    if (isVitalityCrisis) return { allowed: true }
    return { allowed: false, reason: 'greed' }
  }
  return { allowed: true }
}

export function getKarsaEnvyMultiplier(
  targetTask: TaskRunState | undefined,
  isFinaleBuffOnly: boolean
): number {
  if (isFinaleBuffOnly) return 2.2
  if (!targetTask || targetTask.targetProgress <= 0) return 2.2
  const pct = (targetTask.progress / targetTask.targetProgress) * 100
  if (pct <= 25) return 2.2
  if (pct <= 50) return 1.6
  if (pct <= 75) return 0.6
  return 0.2
}

export function applyKarsaMaskAdjustments(
  run: Pick<
    ActiveRunState,
    | 'characterId'
    | 'stats'
    | 'activeTasks'
    | 'pinnedTaskIds'
    | 'karsaActiveMask'
    | 'karsaIsInFinale'
  >,
  targetTask: TaskRunState | undefined,
  res: {
    energyCost: number
    progressGain: number
    extraUnderstanding: number
    nextJoy: number
    nextStress: number
  },
  options?: { isFreeEnergy?: boolean }
): {
  energyCost: number
  progressGain: number
  extraUnderstanding: number
  nextJoy: number
  nextStress: number
} {
  if (run.characterId !== 'CHR-15' || !run.karsaActiveMask) {
    return res
  }

  const mask = run.karsaActiveMask
  const isFinaleBuffOnly = Boolean(run.karsaIsInFinale)
  const curStats = run.stats ?? { energy: 7, joy: 7, stress: 7 }
  let energyCost = res.energyCost
  let progressGain = res.progressGain
  let extraUnderstanding = res.extraUnderstanding
  let nextJoy = res.nextJoy
  let nextStress = res.nextStress

  switch (mask) {
    case 'wrath': {
      progressGain = Math.round(progressGain * 2)
      extraUnderstanding = Math.round(extraUnderstanding * 1.25)
      if (!isFinaleBuffOnly) {
        const stressDelta = nextStress - curStats.stress
        if (stressDelta > 0) {
          nextStress = clampStat(curStats.stress + stressDelta * 2)
        }
        if (!options?.isFreeEnergy) {
          energyCost -= KARSA_WRATH_ENERGY_PENALTY
        }
      }
      break
    }
    case 'pride': {
      const pinnedActive = getKarsaPinnedActiveTasks(run.activeTasks, run.pinnedTaskIds)
      if (pinnedActive.length === 1) {
        progressGain += KARSA_PRIDE_FLAT_BONUS
        extraUnderstanding += KARSA_PRIDE_FLAT_BONUS
      } else if (!isFinaleBuffOnly && pinnedActive.length > 1) {
        nextStress = clampStat(nextStress + KARSA_PRIDE_OVERLOAD_STRESS)
      }
      break
    }
    case 'greed': {
      extraUnderstanding = Math.round(extraUnderstanding * 2)
      nextJoy = clampStat(nextJoy + 1)
      nextStress = clampStat(nextStress - 1)
      break
    }
    case 'sloth': {
      if (energyCost < 0) {
        energyCost = 0
      }
      nextStress = clampStat(nextStress - 1)
      if (!isFinaleBuffOnly) {
        progressGain = Math.round(progressGain * KARSA_SLOTH_PROGRESS_MULT)
      }
      break
    }
    case 'envy': {
      const mult = getKarsaEnvyMultiplier(targetTask, isFinaleBuffOnly)
      progressGain = Math.round(progressGain * mult)
      const pct =
        !targetTask || targetTask.targetProgress <= 0
          ? 0
          : (targetTask.progress / targetTask.targetProgress) * 100
      if (isFinaleBuffOnly || pct <= 50) {
        extraUnderstanding += 10
      }
      break
    }
    case 'lust': {
      const lustMult = 1 + Math.max(0, curStats.joy) * KARSA_LUST_PER_JOY_RATE
      progressGain = Math.round(progressGain * lustMult)
      extraUnderstanding = Math.round(extraUnderstanding * lustMult)
      nextJoy = clampStat(nextJoy + 1)
      break
    }
    case 'gluttony':
    default:
      break
  }

  return {
    energyCost,
    progressGain,
    extraUnderstanding,
    nextJoy,
    nextStress,
  }
}

export type KarsaGluttonyCardSnapshot = {
  energy: number
  joy: number
  stress: number
  understanding: number
  progress: number
}

export function resolveKarsaGluttonyAggregate(
  cardStats: readonly KarsaGluttonyCardSnapshot[],
  isFinaleBuffOnly: boolean
): KarsaGluttonyCardSnapshot {
  if (cardStats.length === 0) {
    return { energy: 0, joy: 0, stress: 0, understanding: 0, progress: 0 }
  }
  const understanding = cardStats.reduce((sum, s) => sum + s.understanding, 0)
  const progress = cardStats.reduce((sum, s) => sum + s.progress, 0)
  const energies = cardStats.map((s) => s.energy)
  const joys = cardStats.map((s) => s.joy)
  const stresses = cardStats.map((s) => s.stress)

  if (isFinaleBuffOnly) {
    return {
      energy: Math.max(...energies),
      joy: Math.max(...joys),
      stress: Math.min(...stresses),
      understanding,
      progress,
    }
  }

  return {
    energy: Math.min(...energies),
    joy: Math.min(...joys),
    stress: Math.max(...stresses),
    understanding,
    progress,
  }
}

export function evaluateKarsaCycleFinaleTrigger(
  run: Partial<ActiveRunState>,
  _nextCycle: number = 1
): boolean {
  if (run.characterId !== 'CHR-15') return false
  if (run.karsaFpTriggered || run.karsaIsInFinale) return false
  const fp = calcKarsaFpCounter(
    run.karsaIdStacks ?? 0,
    run.karsaSuperegoStacks ?? 0,
    run.karsaEgoStacks ?? 0
  )
  return fp >= KARSA_FP_THRESHOLD
}

export function distributeKarsaFinaleBurst(
  tasks: readonly TaskRunState[],
  courseUnderstanding: Record<CourseName, number>,
  poolProgress: number,
  poolUnderstanding: number,
  rng: () => number
): {
  tasks: TaskRunState[]
  courseUnderstanding: Record<CourseName, number>
  grantedByTask: Array<{ taskId: string; taskName: string; course: string; progressDelta: number; understandingDelta: number }>
} {
  const mandatoryActive = tasks.filter(
    (t) => t.status === 'ACTIVE' && !t.isOptionalTask && !t.isCourseStudyTask
  )
  if (mandatoryActive.length === 0 || (poolProgress <= 0 && poolUnderstanding <= 0)) {
    return {
      tasks: [...tasks],
      courseUnderstanding: { ...courseUnderstanding },
      grantedByTask: [],
    }
  }

  const splitIntegerPool = (total: number, count: number): number[] => {
    if (total <= 0 || count <= 0) return Array.from({ length: count }, () => 0)
    const weights = Array.from({ length: count }, () => 0.35 + rng())
    const sumW = weights.reduce((a, b) => a + b, 0)
    const shares = weights.map((w) => Math.floor((total * w) / sumW))
    let rem = total - shares.reduce((a, b) => a + b, 0)
    while (rem > 0) {
      const idx = Math.floor(rng() * count) % count
      shares[idx] += 1
      rem -= 1
    }
    return shares
  }

  const totalAcademic = Math.max(0, Math.round(poolProgress)) + Math.max(0, Math.round(poolUnderstanding))
  const progRatio = 0.35 + rng() * 0.3
  const progTotal = Math.round(totalAcademic * progRatio)
  const undTotal = Math.max(0, totalAcademic - progTotal)

  const progShares = splitIntegerPool(progTotal, mandatoryActive.length)
  const undShares = splitIntegerPool(undTotal, mandatoryActive.length)

  const progById = new Map<string, number>()
  const undByCourse = new Map<CourseName, number>()
  const grantedByTask: Array<{
    taskId: string
    taskName: string
    course: string
    progressDelta: number
    understandingDelta: number
  }> = []

  mandatoryActive.forEach((task, idx) => {
    const pDelta = progShares[idx] ?? 0
    const uDelta = undShares[idx] ?? 0
    progById.set(task.id, pDelta)
    if (uDelta > 0) {
      undByCourse.set(task.course, (undByCourse.get(task.course) ?? 0) + uDelta)
    }
    grantedByTask.push({
      taskId: task.id,
      taskName: task.name,
      course: task.course,
      progressDelta: pDelta,
      understandingDelta: uDelta,
    })
  })

  const nextTasks = tasks.map((t) => {
    const addP = progById.get(t.id) ?? 0
    if (addP <= 0) return t
    return {
      ...t,
      progress: Math.min(t.targetProgress, t.progress + addP),
    }
  })

  const nextCourseUnd = { ...courseUnderstanding }
  for (const [course, addU] of undByCourse.entries()) {
    const cur = nextCourseUnd[course] ?? 0
    nextCourseUnd[course] = Math.min(UNDERSTANDING_CAP, cur + addU)
  }

  return {
    tasks: nextTasks,
    courseUnderstanding: nextCourseUnd,
    grantedByTask,
  }
}

/**
 * Splits Karsa's unified Vitality Pool (Energy + Joy) randomly via seeded RNG,
 * allowing both Energy and Joy to overcharge into energyReserve / joyReserve.
 */
export function distributeKarsaVitalityBurst(
  currentEnergy: number,
  currentJoy: number,
  currentEnergyReserve: number,
  currentJoyReserve: number,
  vitalityPool: number,
  rng: () => number
): {
  nextEnergy: number
  nextJoy: number
  nextEnergyReserve: number
  nextJoyReserve: number
  energyAdded: number
  joyAdded: number
} {
  const total = Math.max(0, Math.round(vitalityPool))
  if (total <= 0) {
    return {
      nextEnergy: currentEnergy,
      nextJoy: currentJoy,
      nextEnergyReserve: currentEnergyReserve,
      nextJoyReserve: currentJoyReserve,
      energyAdded: 0,
      joyAdded: 0,
    }
  }
  const eRatio = 0.35 + rng() * 0.3
  const energyAdded = Math.round(total * eRatio)
  const joyAdded = Math.max(0, total - energyAdded)

  const energyRes = calcEnergyReserveAddition(currentEnergy, energyAdded, currentEnergyReserve)
  const joyRes = calcEnergyReserveAddition(currentJoy, joyAdded, currentJoyReserve)

  return {
    nextEnergy: energyRes.energy,
    nextJoy: joyRes.energy,
    nextEnergyReserve: energyRes.reserve,
    nextJoyReserve: joyRes.reserve,
    energyAdded,
    joyAdded,
  }
}

/**
 * Absorbs Joy losses using joyReserve (overcharge shield) before dropping base Joy below 10.
 */
export function applyJoyReserveProtection(
  prevJoy: number,
  nextJoy: number,
  joyReserve: number = 0
): { nextJoy: number; nextJoyReserve: number } {
  if (joyReserve <= 0 || nextJoy >= prevJoy) {
    return { nextJoy, nextJoyReserve: Math.max(0, joyReserve) }
  }
  const loss = prevJoy - nextJoy
  const absorbed = Math.min(joyReserve, loss)
  return {
    nextJoy: clampStat(nextJoy + absorbed),
    nextJoyReserve: Math.max(0, joyReserve - absorbed),
  }
}

export function getKarsaMaskMeta(sin: KarsaSinId | null | undefined) {
  if (!sin) return null
  return KARSA_SINS_META[sin] ?? null
}
