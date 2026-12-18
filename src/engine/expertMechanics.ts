// game/src/engine/expertMechanics.ts
// Pure Deterministic Engine Logic for Expert Characters (CHR-07 .. CHR-12)
import {
  BHUMI_ADAPT_BURDEN_MAX, BHUMI_ADAPT_BURDEN_MIN, BHUMI_CONSCIOUS_STRESS_THRESHOLD, BHUMI_CONSCIOUS_UNDERSTANDING_BONUS,
  BHUMI_OVERWHELMED_BURDEN_CHANCE, BHUMI_OVERWHELMED_MAX_ENERGY, BHUMI_OVERWHELMED_MAX_JOY, BHUMI_OVERWHELMED_MIN_STRESS,
  BHUMI_OVERWHELMED_STAT_PENALTY_MULTIPLIER, BHUMI_SUBCONSCIOUS_EFFECT_BONUS, BURNOUT_STREAK, MAHIKA_BURNOUT_STREAK,
  MAHIKA_CODE_BLUE_MAX_PHASES, MAHIKA_CRITICAL_MAX_STACKS, MAHIKA_CRITICAL_REST_PENALTY_PER_STACK, MAHIKA_PRIME_REST_ENERGY_BONUS,
  MAHIKA_REVIVAL_DRAW_CHANCE, MAHIKA_TRIAGE_1ST_BONUS, MAHIKA_TRIAGE_2ND_BONUS, MAHIKA_TRIAGE_3RD_BONUS,
  MAHIKA_VENI_VIDI_VICI_PROGRESS_PER_TASK, MAHIKA_VENI_VIDI_VICI_UNDERSTANDING_PER_TASK, NINDYA_ASSISTANCE_BASE_ACC,
  NINDYA_ASSISTANCE_MAX_ACC, NINDYA_ASSISTANCE_PROGRESS_THRESHOLD, NINDYA_ASSISTANCE_REJECTION_PROGRESS_PENALTY,
  NINDYA_ASSISTANCE_REJECTION_STRESS_PENALTY, NINDYA_ASSISTANCE_UNDERSTANDING_FACTOR, NINDYA_DRAFTING_FATIGUE_STRESS_THRESHOLD,
  NINDYA_PRESTRESSED_BURDEN_TIER1, NINDYA_PRESTRESSED_BURDEN_TIER2, NINDYA_PRESTRESSED_TIER1_PROGRESS_BONUS,
  NINDYA_PRESTRESSED_TIER2_ENERGY_DISCOUNT, NINDYA_PRESTRESSED_TIER2_PROGRESS_BONUS, NINDYA_STUDIO_CYCLES,
  NINDYA_STUDIO_HANGOVER_MAX_ENERGY, NINDYA_STUDIO_HANGOVER_MAX_JOY, NINDYA_STUDIO_HANGOVER_MIN_STRESS,
  RASHEED_AI_CRASH_CHANCE, RASHEED_AI_DRIFT_RISK_PER_PHASE,
  RASHEED_AI_HALLUCINATION_CHANCE, RASHEED_AI_HALLUCINATION_PROGRESS_LOSS, RASHEED_AI_HALLUCINATION_STRESS_PENALTY,
  RASHEED_AI_OUT_OF_CONTEXT_CHANCE, RASHEED_AI_PROGRESS_CAP_RATIO, RASHEED_AI_PROGRESS_MAX, RASHEED_AI_PROGRESS_MIN, RASHEED_AI_SPLASH_MAX, RASHEED_AI_SPLASH_MIN,
  RASHEED_AI_UNDERSTANDING_ACTIVE_MAX, RASHEED_AI_UNDERSTANDING_ACTIVE_MIN, RASHEED_AI_UNDERSTANDING_IDLE_MAX, RASHEED_AI_UNDERSTANDING_IDLE_MIN,
  RASHEED_SUDOKU_MAX_HINTS, RENDRA_COURT_CHANCE_PER_STACK, RENDRA_DEVIL_DISGUISE_CHANCE, RENDRA_DEVIL_REAL_CHANCE,
  RENDRA_EMPEROR_PROGRESS_PER_UNDERSTANDING, UNDERSTANDING_CAP, UNDERSTANDING_CAP_RENDRA, UNDERSTANDING_CAP_RASHEED, UNDERSTANDING_CAP_SERUNI,
} from '../data/constants'
import type { ActiveRunState, AdaptRollDetail, CharacterId, Phase, PlayerStats, TaskRunState, TechniqueId } from '../data/types'
import { shufflePile } from './deck'
import { calcMentalBurden, clampStat } from './formula'
import { calcSeruniSarasvatiBonus } from './seruniMechanics'
import {
  calcSenjaCardStressDelta,
  calcSenjaIcebergFlatBonus,
} from './senjaMechanics'
import { applyKarsaMaskAdjustments } from './karsaMechanics'

// CHR-07 Bhumi (Adaptive Mind, Energize, Overwhelmed)

export type AdaptGachaResult = {
  initialStress: number; finalStress: number; energyGained: number; joyGained: number
  consciousBuff: boolean; subconsciousBuff: boolean; burdenAdded: number; rolls: AdaptRollDetail[]
}

export const rollAdaptGacha = (stress: number, rng: () => number): AdaptGachaResult => {
  if (stress <= 0) throw new Error('Adapt card cannot be played with 0 Stress')

  let finalStress = 0
  let energyGained = 0
  let joyGainedRaw = 0
  const rolls: AdaptRollDetail[] = []

  for (let i = 0; i < stress; i++) {
    const roll = rng()
    const dieIndex = i + 1
    if (roll < 0.30) { finalStress += 1; rolls.push({ dieIndex, roll, outcome: 'STRESS_STAY', label: 'Tetap 1:1 (Stres Tertahan)', deltaEnergy: 0, deltaJoy: 0, deltaStress: 1 }) }
    else if (roll < 0.55) { energyGained += 1; rolls.push({ dieIndex, roll, outcome: 'ENERGY_1', label: 'Fokus Adaptif (+1⚡ Energi)', deltaEnergy: 1, deltaJoy: 0, deltaStress: 0 }) }
    else if (roll < 0.75) { joyGainedRaw += 1; rolls.push({ dieIndex, roll, outcome: 'JOY_1', label: 'Katarsis Emosi (+1😊 Joy)', deltaEnergy: 0, deltaJoy: 1, deltaStress: 0 }) }
    else if (roll < 0.85) { energyGained += 2; rolls.push({ dieIndex, roll, outcome: 'ENERGY_2', label: 'Terobosan Mental (+2⚡ Energi)', deltaEnergy: 2, deltaJoy: 0, deltaStress: 0 }) }
    else if (roll < 0.90) { joyGainedRaw += 0.5; rolls.push({ dieIndex, roll, outcome: 'JOY_HALF', label: 'Ketenangan Batin (+0.5😊 Joy)', deltaEnergy: 0, deltaJoy: 0.5, deltaStress: 0 }) }
    else if (roll < 0.95) { finalStress += 1; rolls.push({ dieIndex, roll, outcome: 'STRESS_STAY', label: 'Tetap 1:1 (Stres Tertahan)', deltaEnergy: 0, deltaJoy: 0, deltaStress: 1 }) }
    else { energyGained += 6; rolls.push({ dieIndex, roll, outcome: 'JACKPOT_ENERGY_6', label: 'Eureka Euphoria! (+6⚡ Energi)', deltaEnergy: 6, deltaJoy: 0, deltaStress: 0 }) }
  }

  finalStress = Math.min(10, finalStress)
  const joyGained = Math.floor(joyGainedRaw)
  const consciousBuff = finalStress > 0 && finalStress < BHUMI_CONSCIOUS_STRESS_THRESHOLD
  const subconsciousBuff = finalStress === 0
  const burdenAdded = BHUMI_ADAPT_BURDEN_MIN + Math.floor(rng() * (BHUMI_ADAPT_BURDEN_MAX - BHUMI_ADAPT_BURDEN_MIN + 1))

  return { initialStress: stress, finalStress, energyGained, joyGained, consciousBuff, subconsciousBuff, burdenAdded, rolls }
}

export const calcEnergyReserveAddition = (
  currentEnergy: number,
  energyGained: number,
  currentReserve: number
): { energy: number; reserve: number } => {
  const total = currentEnergy + energyGained
  return total > 10
    ? { energy: 10, reserve: currentReserve + (total - 10) }
    : { energy: total, reserve: currentReserve }
}

export const consumeEnergyHierarchical = (
  cost: number,
  energy: number,
  reserve: number
): { energy: number; reserve: number; success: boolean } => {
  if (energy + reserve < cost) return { energy, reserve, success: false }
  if (reserve >= cost) return { energy, reserve: reserve - cost, success: true }
  return { energy: energy - (cost - reserve), reserve: 0, success: true }
}

export const consumeEnergyWithReserve = consumeEnergyHierarchical

export const checkOverwhelmedTrigger = (burdenStacks: number, rng: () => number): boolean => {
  return rng() < burdenStacks * BHUMI_OVERWHELMED_BURDEN_CHANCE
}

export const applyOverwhelmedStatClamps = (stats: PlayerStats): PlayerStats => ({
  stress: Math.max(BHUMI_OVERWHELMED_MIN_STRESS, stats.stress),
  energy: Math.min(BHUMI_OVERWHELMED_MAX_ENERGY, stats.energy),
  joy: Math.min(BHUMI_OVERWHELMED_MAX_JOY, stats.joy),
})

export const calcOverwhelmedPenalty = (
  understanding: number,
  progress: number
): { understanding: number; progress: number } => ({
  understanding: Math.floor(understanding * BHUMI_OVERWHELMED_STAT_PENALTY_MULTIPLIER),
  progress: Math.floor(progress * BHUMI_OVERWHELMED_STAT_PENALTY_MULTIPLIER),
})

export const calcBhumiBuffMultipliers = (conscious: boolean, subconscious: boolean) => ({
  understandingMultiplier: (conscious ? 1 + BHUMI_CONSCIOUS_UNDERSTANDING_BONUS : 1.0) * (subconscious ? 1 + BHUMI_SUBCONSCIOUS_EFFECT_BONUS : 1.0),
  progressMultiplier: subconscious ? 1 + BHUMI_SUBCONSCIOUS_EFFECT_BONUS : 1.0,
  vitalityMultiplier: subconscious ? 1 + BHUMI_SUBCONSCIOUS_EFFECT_BONUS : 1.0,
})

// CHR-08 Mahika (Triage, Veni Vidi Vici, Code Blue, Revival)

export const calcTriageProgressBonus = (remainingBabak: number, totalLifespanBabak: number): number => {
  if (totalLifespanBabak <= 0) return MAHIKA_TRIAGE_1ST_BONUS
  const ratio = remainingBabak / totalLifespanBabak
  return ratio > 2 / 3 ? MAHIKA_TRIAGE_1ST_BONUS : ratio > 1 / 3 ? MAHIKA_TRIAGE_2ND_BONUS : MAHIKA_TRIAGE_3RD_BONUS
}

export type MahikaTriageTier = {
  tier: 'STABIL' | 'PRIORITAS' | 'DARURAT'
  bonusPercent: number
  label: string
  shortLabel: string
  ratio: number
}

export const getMahikaTaskTriageInfo = (remainingBabak: number, totalLifespanBabak: number): MahikaTriageTier => {
  const ratio = remainingBabak / (totalLifespanBabak > 0 ? totalLifespanBabak : 28)
  if (ratio > 2 / 3) return { tier: 'STABIL', bonusPercent: Math.round(MAHIKA_TRIAGE_1ST_BONUS * 100), label: 'Triase: Stabil (+15%)', shortLabel: 'Stabil +15%', ratio }
  if (ratio > 1 / 3) return { tier: 'PRIORITAS', bonusPercent: Math.round(MAHIKA_TRIAGE_2ND_BONUS * 100), label: 'Triase: Prioritas (+30%)', shortLabel: 'Prioritas +30%', ratio }
  return { tier: 'DARURAT', bonusPercent: Math.round(MAHIKA_TRIAGE_3RD_BONUS * 100), label: 'Triase: Gawat Darurat (+45%)', shortLabel: 'Darurat +45%', ratio }
}

export const calcVeniVidiViciBonus = (
  completedTasks: number
): { understandingBonus: number; progressBonus: number; understandingMult: number; progressMult: number } => {
  const uBonus = completedTasks * MAHIKA_VENI_VIDI_VICI_UNDERSTANDING_PER_TASK
  const pBonus = completedTasks * MAHIKA_VENI_VIDI_VICI_PROGRESS_PER_TASK
  return { understandingBonus: uBonus, progressBonus: pBonus, understandingMult: 1 + uBonus, progressMult: 1 + pBonus }
}

export const RASHEED_PREREQUISITE_ALTERNATIVES: Record<string, readonly string[]> = {
  'TSK-1002': ['TSK-1014', 'TSK-1023'],
  'TSK-1011': ['TSK-1017', 'TSK-1021'],
}

export const checkPrerequisitesMet = (
  prerequisiteIds: readonly string[],
  completedTaskIds: readonly string[]
): boolean =>
  prerequisiteIds.every(
    (req) =>
      completedTaskIds.includes(req) ||
      (RASHEED_PREREQUISITE_ALTERNATIVES[req]?.some((alt) => completedTaskIds.includes(alt)) ?? false)
  )

export const filterTasksByPrerequisites = <T extends { prerequisiteTaskIds?: string[] }>(
  tasks: readonly T[],
  completedTaskIds: readonly string[]
): T[] => tasks.filter((t) => !t.prerequisiteTaskIds?.length || checkPrerequisitesMet(t.prerequisiteTaskIds, completedTaskIds))

export const canMahikaClutchSubmit = (): boolean => false

export const calcMahikaRestEnergy = (baseEnergy: number, criticalStacks: number): number => {
  if (criticalStacks <= 0) return Math.round(baseEnergy * (1 + MAHIKA_PRIME_REST_ENERGY_BONUS))
  if (criticalStacks >= MAHIKA_CRITICAL_MAX_STACKS) return 0
  return Math.max(0, Math.round(baseEnergy * (1 - criticalStacks * MAHIKA_CRITICAL_REST_PENALTY_PER_STACK)))
}

export const calcMahikaRestRecovery = (
  baseEnergy: number,
  baseJoy: number,
  criticalStacks: number
): { energy: number; joy: number; isSpacedOut: boolean } => {
  if (criticalStacks <= 0) return { energy: Math.round(baseEnergy * (1 + MAHIKA_PRIME_REST_ENERGY_BONUS)), joy: baseJoy, isSpacedOut: false }
  if (criticalStacks >= MAHIKA_CRITICAL_MAX_STACKS) return { energy: 0, joy: 0, isSpacedOut: true }
  const pen = criticalStacks * MAHIKA_CRITICAL_REST_PENALTY_PER_STACK
  return { energy: Math.max(0, Math.round(baseEnergy * (1 - pen))), joy: Math.max(0, Math.round(baseJoy * (1 - pen))), isSpacedOut: false }
}

export const checkCodeBlueTrigger = (criticalStacks: number): boolean => criticalStacks >= MAHIKA_CRITICAL_MAX_STACKS

export const rollRevivalDraw = (rng: () => number): boolean => rng() < MAHIKA_REVIVAL_DRAW_CHANCE

export const executeRevival = (
  currentStress: number,
  currentJoy: number
): { newStress: number; newJoy: number; newEnergy: number; criticalStacks: number; exitCodeBlue: boolean } => ({
  newStress: Math.max(0, currentStress - 6),
  newJoy: Math.max(0, currentJoy - 1),
  newEnergy: 0,
  criticalStacks: 0,
  exitCodeBlue: true,
})

// CHR-09 Rendra (Devil Himself, Disguise, The Court, 200 Cap)

export type TarotVariant = 'The Fool' | 'The High Priestess' | 'Wheel of Fortune' | 'Justice' | 'The Hanged Man' | 'The Hermit' | 'Death'
export type DevilEffectType = 'POSITIF' | 'NETRAL' | 'NEGATIF'

export type DevilEffect = {
  id: number
  type: DevilEffectType
  isCourtOnly: boolean
  desc: string
  delta: { stress?: number; understanding?: number; joy?: number; energy?: number; reroll?: number; burden?: number; resetMatkul?: boolean }
}

export const DEVIL_EFFECTS_SPEC: readonly DevilEffect[] = [
  { id: 1, type: 'POSITIF', isCourtOnly: false, desc: '-3 Stres', delta: { stress: -3 } },
  { id: 2, type: 'POSITIF', isCourtOnly: false, desc: '+10 Pemahaman Acak', delta: { understanding: 10 } },
  { id: 3, type: 'POSITIF', isCourtOnly: false, desc: '+5 Pemahaman Acak', delta: { understanding: 5 } },
  { id: 4, type: 'POSITIF', isCourtOnly: false, desc: '+2 Joy', delta: { joy: 2 } },
  { id: 5, type: 'POSITIF', isCourtOnly: false, desc: '+3 Energi', delta: { energy: 3 } },
  { id: 6, type: 'POSITIF', isCourtOnly: false, desc: '+2 Energi', delta: { energy: 2 } },
  { id: 7, type: 'POSITIF', isCourtOnly: true, desc: '+15 Pemahaman Acak', delta: { understanding: 15 } },
  { id: 8, type: 'POSITIF', isCourtOnly: true, desc: '+2 Kuota Reroll', delta: { reroll: 2 } },
  { id: 9, type: 'POSITIF', isCourtOnly: true, desc: '-2 Beban Mental', delta: { burden: -2 } },
  { id: 10, type: 'POSITIF', isCourtOnly: true, desc: '+20 Pemahaman 2 Matkul', delta: { understanding: 40 } },
  { id: 11, type: 'POSITIF', isCourtOnly: true, desc: '+10 Pemahaman 4 Matkul', delta: { understanding: 40 } },
  { id: 12, type: 'NETRAL', isCourtOnly: false, desc: '-10 Pemahaman, +2 Energi', delta: { understanding: -10, energy: 2 } },
  { id: 13, type: 'NETRAL', isCourtOnly: false, desc: '-5 Energi, +6 Joy', delta: { energy: -5, joy: 6 } },
  { id: 14, type: 'NETRAL', isCourtOnly: false, desc: '+5 Pemahaman 2 Matkul, -10 Pemahaman 1 Matkul', delta: { understanding: 0 } },
  { id: 15, type: 'NETRAL', isCourtOnly: false, desc: '+2 Energi, +2 Joy, +4 Stres', delta: { energy: 2, joy: 2, stress: 4 } },
  { id: 16, type: 'NETRAL', isCourtOnly: false, desc: '+4 Stres', delta: { stress: 4 } },
  { id: 17, type: 'NETRAL', isCourtOnly: true, desc: '+5 Energi, -5 Pemahaman', delta: { energy: 5, understanding: -5 } },
  { id: 18, type: 'NETRAL', isCourtOnly: true, desc: '+2 Stres, -2 Pemahaman, +3 Joy', delta: { stress: 2, understanding: -2, joy: 3 } },
  { id: 19, type: 'NETRAL', isCourtOnly: true, desc: '+12 Pemahaman 1 Matkul, -4 Pemahaman 3 Matkul', delta: { understanding: 0 } },
  { id: 20, type: 'NETRAL', isCourtOnly: true, desc: '+20 Pemahaman 2 Matkul, -20 Pemahaman 1 Matkul', delta: { understanding: 20 } },
  { id: 21, type: 'NEGATIF', isCourtOnly: false, desc: '-3 Joy', delta: { joy: -3 } },
  { id: 22, type: 'NEGATIF', isCourtOnly: false, desc: '+4 Stres', delta: { stress: 4 } },
  { id: 23, type: 'NEGATIF', isCourtOnly: false, desc: '-6 Energi', delta: { energy: -6 } },
  { id: 24, type: 'NEGATIF', isCourtOnly: false, desc: '-8 Pemahaman', delta: { understanding: -8 } },
  { id: 25, type: 'NEGATIF', isCourtOnly: false, desc: '-10 Pemahaman Matkul Pinned', delta: { understanding: -10 } },
  { id: 26, type: 'NEGATIF', isCourtOnly: true, desc: 'Reset 1 Matkul ke 0', delta: { resetMatkul: true } },
  { id: 27, type: 'NEGATIF', isCourtOnly: true, desc: '-10 Pemahaman 4 Matkul', delta: { understanding: -40 } },
  { id: 28, type: 'NEGATIF', isCourtOnly: true, desc: '-3 Pemahaman Seluruh Matkul Aktif', delta: { understanding: -12 } },
] as const

export const getCourseUnderstandingCap = (characterId?: CharacterId | string): number =>
  characterId === 'CHR-09'
    ? UNDERSTANDING_CAP_RENDRA
    : characterId === 'CHR-10'
      ? UNDERSTANDING_CAP_RASHEED
      : characterId === 'CHR-13'
        ? UNDERSTANDING_CAP_SERUNI
        : UNDERSTANDING_CAP

export const clampCourseUnderstanding = (val: number, characterId?: CharacterId | string): number =>
  Math.max(0, Math.min(getCourseUnderstandingCap(characterId), val))

export const checkDevilDisguise = (rng: () => number): boolean => rng() < RENDRA_DEVIL_DISGUISE_CHANCE
export const checkTheJokerDisguise = checkDevilDisguise

export type DevilHandDisguiseResult = {
  triggered: boolean
  disguisedSlot: number
  isRealDevil: boolean
  devilEffect: DevilEffect | null
}
export type JokerHandDisguiseResult = DevilHandDisguiseResult

export const rollDevilEffect = (isCourt: boolean, rng: () => number): DevilEffect => {
  const roll = rng()
  const targetType: DevilEffectType = roll < 1 / 3 ? 'POSITIF' : roll < 2 / 3 ? 'NETRAL' : 'NEGATIF'
  const eligible = DEVIL_EFFECTS_SPEC.filter((e) => e.type === targetType && (isCourt || !e.isCourtOnly))
  return eligible[Math.floor(rng() * eligible.length)]
}

export const rollDevilHandDisguise = (
  hand: readonly TechniqueId[],
  rng: () => number
): DevilHandDisguiseResult => {
  if (hand.length === 0 || !checkDevilDisguise(rng)) {
    return { triggered: false, disguisedSlot: -1, isRealDevil: false, devilEffect: null }
  }
  const disguisedSlot = Math.floor(rng() * hand.length)
  const isRealDevil = rng() < RENDRA_DEVIL_REAL_CHANCE
  return { triggered: true, disguisedSlot, isRealDevil, devilEffect: isRealDevil ? rollDevilEffect(false, rng) : null }
}
export const rollTheJokerHandDisguise = rollDevilHandDisguise

export const checkTheCourtTrigger = (
  devilStacks: number,
  cycle: number,
  phase: string,
  hasCarpeDiemOrJudgement: boolean,
  rng: () => number
): boolean => {
  if (cycle === 16 || phase !== 'Malam' || hasCarpeDiemOrJudgement) return false
  return rng() < devilStacks * RENDRA_COURT_CHANCE_PER_STACK
}

export const rollTheCourtTrigger = checkTheCourtTrigger

export const rollTarotVariant = (rng: () => number): TarotVariant => {
  const variants: TarotVariant[] = [
    'The Fool', 'The High Priestess', 'Wheel of Fortune', 'Justice', 'The Hanged Man', 'The Hermit', 'Death',
  ]
  return variants[Math.floor(rng() * variants.length)]
}

export type CourtCardType = 'TECHNIQUE' | 'DEVIL_POSITIF' | 'DEVIL_NETRAL' | 'DEVIL_NEGATIF' | 'DEVIL_KOSONG'

export type CourtCard = {
  cardType: CourtCardType
  multiplier: number
  outcome: 'CARPE_DIEM' | 'JUDGEMENT' | 'NEUTRAL'
  devilEffect?: DevilEffect
}

export const rollTheCourtCards = (variant: TarotVariant, rng: () => number): CourtCard[] => {
  const pick = (type: DevilEffectType): DevilEffect => {
    const list = DEVIL_EFFECTS_SPEC.filter((e) => e.type === type)
    return list[Math.floor(rng() * list.length)]
  }

  const raw: CourtCard[] = []
  if (variant === 'The Fool') {
    raw.push({ cardType: 'TECHNIQUE', multiplier: 3, outcome: 'CARPE_DIEM' })
    for (let i = 0; i < 4; i++) raw.push({ cardType: 'DEVIL_NEGATIF', multiplier: 3, outcome: 'JUDGEMENT', devilEffect: pick('NEGATIF') })
  } else if (variant === 'The High Priestess') {
    raw.push({ cardType: 'TECHNIQUE', multiplier: 2, outcome: 'CARPE_DIEM' }, { cardType: 'DEVIL_POSITIF', multiplier: 3, outcome: 'CARPE_DIEM', devilEffect: pick('POSITIF') })
    for (let i = 0; i < 3; i++) raw.push({ cardType: 'DEVIL_NEGATIF', multiplier: 2, outcome: 'JUDGEMENT', devilEffect: pick('NEGATIF') })
  } else if (variant === 'Wheel of Fortune') {
    raw.push({ cardType: 'TECHNIQUE', multiplier: 4, outcome: 'CARPE_DIEM' })
    for (let i = 0; i < 4; i++) raw.push({ cardType: 'DEVIL_KOSONG', multiplier: 1, outcome: 'JUDGEMENT' })
  } else if (variant === 'Justice') {
    for (let i = 0; i < 3; i++) raw.push({ cardType: 'TECHNIQUE', multiplier: 1 + Math.floor(rng() * 4), outcome: 'NEUTRAL' })
    for (let i = 0; i < 2; i++) raw.push({ cardType: 'DEVIL_NETRAL', multiplier: 1 + Math.floor(rng() * 4), outcome: 'NEUTRAL', devilEffect: pick('NETRAL') })
  } else if (variant === 'The Hanged Man') {
    raw.push({ cardType: 'TECHNIQUE', multiplier: 2, outcome: 'CARPE_DIEM' })
    for (let i = 0; i < 4; i++) raw.push({ cardType: 'DEVIL_NETRAL', multiplier: 2, outcome: 'NEUTRAL', devilEffect: pick('NETRAL') })
  } else if (variant === 'The Hermit') {
    raw.push({ cardType: 'TECHNIQUE', multiplier: 2, outcome: 'CARPE_DIEM' })
    for (let i = 0; i < 3; i++) raw.push({ cardType: 'DEVIL_POSITIF', multiplier: 2, outcome: 'NEUTRAL', devilEffect: pick('POSITIF') })
    raw.push({ cardType: 'DEVIL_NEGATIF', multiplier: 2, outcome: 'JUDGEMENT', devilEffect: pick('NEGATIF') })
  } else if (variant === 'Death') {
    for (let i = 0; i < 5; i++) raw.push({ cardType: 'DEVIL_NEGATIF', multiplier: 2, outcome: 'JUDGEMENT', devilEffect: pick('NEGATIF') })
  }

  return shufflePile(raw, rng)
}

export type CourtVariantInfo = {
  name: TarotVariant
  label: string
  multiplierText: string
  compositionText: string
  blessingChancePercent: number
  hazardChancePercent: number
  tacticalHint: string
}

export const COURT_VARIANT_INFO: Record<TarotVariant, CourtVariantInfo> = {
  'The Fool': { name: 'The Fool', label: 'THE FOOL (0)', multiplierText: '3× Pengali Semua Efek', compositionText: '1 Kartu Carpe Diem (Teknik 3×) & 4 Kartu Judgement (Devil Negatif 3×)', blessingChancePercent: 20, hazardChancePercent: 80, tacticalHint: 'Pertaruhan ekstrem serba 3×! 1 kartu berkah Carpe Diem vs 4 kartu malapetaka Judgement.' },
  'The High Priestess': { name: 'The High Priestess', label: 'THE HIGH PRIESTESS (II)', multiplierText: '2× – 3× Pengali', compositionText: '2 Kartu Carpe Diem (1 Teknik 2× + 1 Devil Positif 3×) & 3 Kartu Judgement (Devil Negatif 2×)', blessingChancePercent: 40, hazardChancePercent: 60, tacticalHint: 'Peluang berkah 40%. Dua kartu Carpe Diem dengan potensi pengali hingga 3×.' },
  'Wheel of Fortune': { name: 'Wheel of Fortune', label: 'WHEEL OF FORTUNE (X)', multiplierText: '4× Pengali Jackpot', compositionText: '1 Kartu Carpe Diem (Teknik 4×) & 4 Kartu Judgement (Devil Kosong 1×)', blessingChancePercent: 20, hazardChancePercent: 80, tacticalHint: 'Roda nasib murni! Jackpot Carpe Diem 4×, atau Judgement standar 1×.' },
  'Justice': { name: 'Justice', label: 'JUSTICE (XI)', multiplierText: '1× – 4× Acak', compositionText: '3 Kartu Teknik (Netral 1–4×) & 2 Kartu Devil Netral (1–4×)', blessingChancePercent: 100, hazardChancePercent: 0, tacticalHint: 'Sidang paling adil! 100% bebas Carpe Diem & Judgement. Semua kartu memberikan efek bermanfaat acak.' },
  'The Hanged Man': { name: 'The Hanged Man', label: 'THE HANGED MAN (XII)', multiplierText: '2× Pengali Semua Efek', compositionText: '1 Kartu Carpe Diem (Teknik 2×) & 4 Kartu Devil Netral (2×)', blessingChancePercent: 100, hazardChancePercent: 0, tacticalHint: 'Aman tanpa risiko! 0% peluang Judgement. 20% Carpe Diem 2× dan 80% Devil Netral 2×.' },
  'The Hermit': { name: 'The Hermit', label: 'THE HERMIT (IX)', multiplierText: '2× Pengali Semua Efek', compositionText: '1 Carpe Diem (Teknik 2×), 3 Devil Positif (Netral 2×), & 1 Devil Negatif (Judgement 2×)', blessingChancePercent: 80, hazardChancePercent: 20, tacticalHint: 'Sidang paling bersahabat! 80% kartu menguntungkan, hanya 1 kartu Judgement.' },
  'Death': { name: 'Death', label: 'DEATH (XIII)', multiplierText: '2× Pengali Hukuman', compositionText: '5 Kartu Judgement (Devil Negatif 2×)', blessingChancePercent: 0, hazardChancePercent: 100, tacticalHint: 'Mahkamah mutlak! Seluruh kartu membawa Judgement 2×. Pilih kartu yang paling minim dampaknya terhadap energimu.' },
}

export const getCourtVariantInfo = (variant?: string | null): CourtVariantInfo => {
  if (variant && variant in COURT_VARIANT_INFO) {
    return COURT_VARIANT_INFO[variant as TarotVariant]
  }
  return COURT_VARIANT_INFO['Justice']
}


export const applyCarpeDiemModifiers = (stats: PlayerStats) => ({
  ...stats, energy: 10, joy: Math.min(10, stats.joy * 2), infiniteEnergy: true, zeroMentalBurden: true, joyMultiplier: 2, joyGainMultiplier: 2.0,
})

export const applyJudgementModifiers = (stats: PlayerStats) => ({
  ...stats, energy: 0, joy: Math.floor(stats.joy * 0.5), stress: Math.min(10, stats.stress * 2), energyRegenMult: 0.5, progressMult: 0.3, understandingMult: 0.3, stressGainMultiplier: 2.0, joyGainMultiplier: 0.5,
})

// Pasif The Emperor Rendra (CHR-09)
export const calcRendraEmperorSplash = (totalUnderstanding: number, courtMultiplier: number = 1): number => {
  if (totalUnderstanding <= 0) return 0
  return Math.floor(totalUnderstanding * RENDRA_EMPEROR_PROGRESS_PER_UNDERSTANDING * (courtMultiplier || 1))
}

export const distributeEmperorSplash = (
  tasks: TaskRunState[],
  splashAmount: number,
  rng: () => number
): { updatedTasks: TaskRunState[]; distributedMap: Record<string, number> } => {
  const distributedMap: Record<string, number> = {}
  if (splashAmount <= 0) return { updatedTasks: tasks, distributedMap }

  const eligible = tasks.filter((t) => t.status === 'ACTIVE' && t.progress < t.targetProgress)
  if (eligible.length === 0) return { updatedTasks: tasks, distributedMap }

  const basePerTask = Math.floor(splashAmount / eligible.length)
  const remainder = splashAmount % eligible.length
  for (const t of eligible) distributedMap[t.id] = basePerTask

  const shuffled = [...eligible].sort(() => rng() - 0.5)
  for (let i = 0; i < remainder; i++) {
    const targetId = shuffled[i % shuffled.length].id
    distributedMap[targetId] = (distributedMap[targetId] ?? 0) + 1
  }

  const updatedTasks = tasks.map((t) => {
    const add = distributedMap[t.id] ?? 0
    if (add <= 0) return t
    const newProg = Math.min(t.targetProgress, t.progress + add)
    const touchedDelay = t.progress === 0 && newProg > 0 ? (t.firstTouchedDelayBabak ?? t.unstartedBabakCount ?? 0) : t.firstTouchedDelayBabak
    return { ...t, progress: newProg, firstTouchedDelayBabak: touchedDelay }
  })

  return { updatedTasks, distributedMap }
}

// CHR-10 Rasheed (Autonomous Sub-Agent AI & Sudoku 6x6)

export const validateRasheedSlotAssignment = (
  slot: 1 | 2,
  isAiTagged: boolean
): { allowed: boolean; reason?: string } => {
  if (slot === 1) return { allowed: true }
  if (slot === 2) {
    return isAiTagged ? { allowed: true } : { allowed: false, reason: 'Slot 2 Autonomous AI hanya menerima tugas berlabel [AI]' }
  }
  return { allowed: false, reason: 'Rasheed hanya memiliki 2 slot pengerjaan' }
}

export const calcRasheedAiAutonomousProgress = (rng: () => number): number => {
  return RASHEED_AI_PROGRESS_MIN + Math.floor(rng() * (RASHEED_AI_PROGRESS_MAX - RASHEED_AI_PROGRESS_MIN + 1))
}

export const calcAiAutonomousProgress = calcRasheedAiAutonomousProgress

export const calcRasheedSplashProgress = (parentTarget: number, rng: () => number): number => {
  const ratio = RASHEED_AI_SPLASH_MIN + rng() * (RASHEED_AI_SPLASH_MAX - RASHEED_AI_SPLASH_MIN)
  return Math.round(parentTarget * ratio)
}

export const calcAiSplashProgress = calcRasheedSplashProgress

export const calcRasheedAiCappedProgress = (
  currentProgress: number,
  targetProgress: number,
  progGain: number,
  isFinalProject: boolean = true
): { nextProgress: number; actualGain: number; isCapped: boolean } => {
  if (!isFinalProject) {
    const nextProgress = Math.min(targetProgress, currentProgress + progGain)
    return { nextProgress, actualGain: nextProgress - currentProgress, isCapped: nextProgress >= targetProgress }
  }

  const maxAiProgress = Math.floor(targetProgress * RASHEED_AI_PROGRESS_CAP_RATIO)
  if (currentProgress >= maxAiProgress) {
    return { nextProgress: currentProgress, actualGain: 0, isCapped: true }
  }
  const actualGain = Math.max(0, Math.min(progGain, maxAiProgress - currentProgress))
  const nextProgress = currentProgress + actualGain
  return { nextProgress, actualGain, isCapped: nextProgress >= maxAiProgress }
}

export const checkRasheedAiCrash = (driftRisk: number, roll: number): boolean => {
  if (driftRisk >= 100) return true
  if (driftRisk < 40) return false
  const crashChance = ((driftRisk - 35) / 100) * 0.35
  return roll < crashChance
}

export const isRasheedEventImmune = (eventId: string): boolean => eventId === 'EVT_01' || eventId === 'EVT_04'

export const calcRasheedAiContinuousUnderstanding = (
  hasActiveAiTask: boolean,
  rng: () => number
): number => {
  const [min, max] = hasActiveAiTask
    ? [RASHEED_AI_UNDERSTANDING_ACTIVE_MIN, RASHEED_AI_UNDERSTANDING_ACTIVE_MAX]
    : [RASHEED_AI_UNDERSTANDING_IDLE_MIN, RASHEED_AI_UNDERSTANDING_IDLE_MAX]
  return min + Math.floor(rng() * (max - min + 1))
}

export type AiIssueType = 'HALLUCINATION' | 'API_ERROR' | 'LOW_PERFORM' | 'DISCONNECT'
export type AiIssueDetail = { type: AiIssueType; label: string; debuffKey: string; blanksAdded: number; desc: string }

export const AI_ISSUES_META: Record<AiIssueType, AiIssueDetail> = {
  HALLUCINATION: {
    type: 'HALLUCINATION',
    label: 'Halusinasi AI',
    debuffKey: 'ai_issue_hallucination',
    blanksAdded: 1,
    desc: 'Bobot model AI terdistorsi: Output tugas di Slot 2 berisiko cacat (-2~4 Progres) dan menambah +1 sel kosong Sudoku.',
  },
  API_ERROR: {
    type: 'API_ERROR',
    label: 'API Error Overload',
    debuffKey: 'ai_issue_api_error',
    blanksAdded: 1,
    desc: 'Koneksi gateway API cloud timeout: AI Co-Pilot berhenti bekerja selama babak berjalan dan menambah +1 sel kosong Sudoku.',
  },
  LOW_PERFORM: {
    type: 'LOW_PERFORM',
    label: 'AI Low Performance',
    debuffKey: 'ai_issue_low_perform',
    blanksAdded: 1,
    desc: 'Thermal throttling GPU lab: Kecepatan pengerjaan AI dipotong 50% dan menambah +1 sel kosong Sudoku.',
  },
  DISCONNECT: {
    type: 'DISCONNECT',
    label: 'Socket Disconnect',
    debuffKey: 'ai_issue_disconnect',
    blanksAdded: 2,
    desc: 'Koneksi sub-agent ke server putus: Pasif continuous pemahaman AI tidak masuk (0 pemahaman) dan menambah +2 sel kosong Sudoku.',
  },
}

export const rollRandomAiIssue = (rng: () => number): AiIssueType => {
  const issues: AiIssueType[] = ['HALLUCINATION', 'API_ERROR', 'LOW_PERFORM', 'DISCONNECT']
  return issues[Math.floor(rng() * issues.length)]
}

export type AiDriftOutcome = 'NORMAL' | 'HALLUCINATION' | 'API_ERROR' | 'LOW_PERFORM' | 'DISCONNECT' | 'OUT_OF_CONTEXT' | 'CATASTROPHIC_CRASH'

export type AiDriftResult = {
  newDriftRisk: number
  outcome: AiDriftOutcome
  issueType: AiIssueType | null
  progressDelta: number
  stressDelta: number
}

export const rollRasheedAiDrift = (
  currentDriftRisk: number,
  rng: () => number,
  driftDelta?: number
): AiDriftResult => {
  const delta = driftDelta ?? RASHEED_AI_DRIFT_RISK_PER_PHASE
  const newDriftRisk = Math.min(100, currentDriftRisk + delta)
  const roll = rng()
  if (driftDelta !== undefined) {
    if (newDriftRisk >= 100 || currentDriftRisk >= 100) {
      return { newDriftRisk, outcome: 'CATASTROPHIC_CRASH', issueType: rollRandomAiIssue(rng), progressDelta: 0, stressDelta: 1 }
    }
    if (roll < newDriftRisk / 100) {
      const issue = rollRandomAiIssue(rng)
      return {
        newDriftRisk, outcome: issue, issueType: issue,
        progressDelta: issue === 'HALLUCINATION' ? -RASHEED_AI_HALLUCINATION_PROGRESS_LOSS : 0,
        stressDelta: 1,
      }
    }
    return { newDriftRisk, outcome: 'NORMAL', issueType: null, progressDelta: 0, stressDelta: 0 }
  }
  if (newDriftRisk >= 100 || currentDriftRisk >= 100 || roll < RASHEED_AI_CRASH_CHANCE) {
    return { newDriftRisk, outcome: 'CATASTROPHIC_CRASH', issueType: rollRandomAiIssue(rng), progressDelta: 0, stressDelta: 1 }
  }
  if (roll < RASHEED_AI_CRASH_CHANCE + RASHEED_AI_HALLUCINATION_CHANCE) {
    return {
      newDriftRisk, outcome: 'HALLUCINATION', issueType: 'HALLUCINATION',
      progressDelta: -RASHEED_AI_HALLUCINATION_PROGRESS_LOSS,
      stressDelta: RASHEED_AI_HALLUCINATION_STRESS_PENALTY,
    }
  }
  if (roll < RASHEED_AI_CRASH_CHANCE + RASHEED_AI_HALLUCINATION_CHANCE + RASHEED_AI_OUT_OF_CONTEXT_CHANCE) {
    return { newDriftRisk, outcome: 'OUT_OF_CONTEXT', issueType: rollRandomAiIssue(rng), progressDelta: 0, stressDelta: 0 }
  }
  return { newDriftRisk, outcome: 'NORMAL', issueType: null, progressDelta: 0, stressDelta: 0 }
}

export const evalAiDegradation = rollRasheedAiDrift

export const calcSudokuBlanks = (
  driftRisk: number,
  activeIssues: readonly (AiIssueType | string)[] = [],
  hintsUsed: number = 0
): number => {
  const baseBlanks = driftRisk >= 100 ? 18 : driftRisk >= 80 ? 14 : driftRisk >= 40 ? 10 : 6
  const issueBlanks = activeIssues.reduce((acc, issue) => acc + (AI_ISSUES_META[issue as AiIssueType]?.blanksAdded ?? 1), 0)
  return Math.max(2, Math.min(20, baseBlanks + issueBlanks - hintsUsed))
}

export type SudokuDifficulty = 'RINGAN' | 'SEDANG' | 'BERAT'

export const getSudokuDifficultyFromDrift = (driftRisk: number, crashCount: number = 1): SudokuDifficulty => {
  if (crashCount <= 1 || driftRisk < 60) return 'RINGAN'
  if (driftRisk < 90) return 'SEDANG'
  return 'BERAT'
}

export const generateSudoku6x6 = (
  rng: () => number,
  difficultyOrBlanks?: SudokuDifficulty | number
): { puzzle: number[][]; solution: number[][]; difficulty: SudokuDifficulty; blankCount: number } => {
  const baseSolution = [
    [1, 2, 3, 4, 5, 6], [4, 5, 6, 1, 2, 3],
    [2, 3, 1, 5, 6, 4], [5, 6, 4, 2, 3, 1],
    [3, 1, 2, 6, 4, 5], [6, 4, 5, 3, 1, 2],
  ]
  const solution = baseSolution.map((r) => [...r])
  const puzzle = solution.map((r) => [...r])
  let targetBlanks: number
  let diff: SudokuDifficulty = 'RINGAN'
  if (typeof difficultyOrBlanks === 'number') {
    targetBlanks = Math.max(2, Math.min(20, difficultyOrBlanks))
    diff = targetBlanks <= 8 ? 'RINGAN' : targetBlanks <= 14 ? 'SEDANG' : 'BERAT'
  } else {
    diff = difficultyOrBlanks ?? 'RINGAN'
    targetBlanks = diff === 'RINGAN' ? 2 + Math.floor(rng() * 2) : diff === 'SEDANG' ? 5 + Math.floor(rng() * 3) : 10 + Math.floor(rng() * 3)
  }
  const cells: [number, number][] = []
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) cells.push([r, c])
  cells.sort(() => rng() - 0.5)
  for (let i = 0; i < targetBlanks; i++) puzzle[cells[i][0]][cells[i][1]] = 0
  return { puzzle, solution, difficulty: diff, blankCount: targetBlanks }
}

export const validateSudoku6x6 = (grid: number[][]): boolean => {
  if (grid.length !== 6) return false
  for (let r = 0; r < 6; r++) {
    const row = grid[r]
    if (row.length !== 6 || new Set(row).size !== 6 || row.some((v) => v < 1 || v > 6)) return false
  }
  for (let c = 0; c < 6; c++) {
    const col = [0, 1, 2, 3, 4, 5].map((r) => grid[r][c])
    if (new Set(col).size !== 6 || col.some((v) => v < 1 || v > 6)) return false
  }
  for (let bR = 0; bR < 3; bR++) {
    for (let bC = 0; bC < 2; bC++) {
      const block = [0, 1].flatMap((r) => [0, 1, 2].map((c) => grid[bR * 2 + r][bC * 3 + c]))
      if (new Set(block).size !== 6 || block.some((v) => v < 1 || v > 6)) return false
    }
  }
  return true
}

export const getSudokuHint = (
  puzzle: number[][],
  solution: number[][],
  hintsUsed: number
): { puzzle: number[][]; hintsUsed: number; success: boolean } => {
  if (hintsUsed >= RASHEED_SUDOKU_MAX_HINTS) return { puzzle, hintsUsed, success: false }
  const emptyCoords: [number, number][] = []
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (puzzle[r][c] === 0) emptyCoords.push([r, c])
  if (emptyCoords.length === 0) return { puzzle, hintsUsed, success: false }
  const [tR, tC] = emptyCoords[0]
  const nextPuzzle = puzzle.map((r) => [...r])
  nextPuzzle[tR][tC] = solution[tR][tC]
  return { puzzle: nextPuzzle, hintsUsed: hintsUsed + 1, success: true }
}

export const applyDebuggerHint = getSudokuHint

export const generateSudoku4x4 = (
  rng: () => number,
  blankCount?: number
): { puzzle: number[][]; solution: number[][]; blankCount: number } => {
  const base = [
    [1, 2, 3, 4],
    [3, 4, 1, 2],
    [2, 1, 4, 3],
    [4, 3, 2, 1],
  ]
  const nums = [1, 2, 3, 4]
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const temp = nums[i]
    nums[i] = nums[j]
    nums[j] = temp
  }
  const mapping: Record<number, number> = { 1: nums[0], 2: nums[1], 3: nums[2], 4: nums[3] }

  let solution = base.map((row) => row.map((val) => mapping[val]))
  if (rng() < 0.5) {
    const temp = solution[0]
    solution[0] = solution[1]
    solution[1] = temp
  }
  if (rng() < 0.5) {
    const temp = solution[2]
    solution[2] = solution[3]
    solution[3] = temp
  }
  if (rng() < 0.5) {
    for (let r = 0; r < 4; r++) {
      const temp = solution[r][0]
      solution[r][0] = solution[r][1]
      solution[r][1] = temp
    }
  }
  if (rng() < 0.5) {
    for (let r = 0; r < 4; r++) {
      const temp = solution[r][2]
      solution[r][2] = solution[r][3]
      solution[r][3] = temp
    }
  }

  const puzzle = solution.map((row) => [...row])
  const targetBlanks = blankCount !== undefined
    ? Math.max(2, Math.min(12, blankCount))
    : 4 + Math.floor(rng() * 3) // 4, 5, or 6 blanks

  const cells: [number, number][] = []
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      cells.push([r, c])
    }
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const temp = cells[i]
    cells[i] = cells[j]
    cells[j] = temp
  }
  for (let i = 0; i < targetBlanks; i++) {
    puzzle[cells[i][0]][cells[i][1]] = 0
  }

  return { puzzle, solution, blankCount: targetBlanks }
}

export const validateSudoku4x4 = (grid: number[][]): boolean => {
  if (grid.length !== 4) return false
  for (let r = 0; r < 4; r++) {
    const row = grid[r]
    if (row.length !== 4 || new Set(row).size !== 4 || row.some((v) => v < 1 || v > 4)) return false
  }
  for (let c = 0; c < 4; c++) {
    const col = [0, 1, 2, 3].map((r) => grid[r][c])
    if (new Set(col).size !== 4 || col.some((v) => v < 1 || v > 4)) return false
  }
  for (let bR = 0; bR < 2; bR++) {
    for (let bC = 0; bC < 2; bC++) {
      const block = [0, 1].flatMap((r) => [0, 1].map((c) => grid[bR * 2 + r][bC * 2 + c]))
      if (new Set(block).size !== 4 || block.some((v) => v < 1 || v > 4)) return false
    }
  }
  return true
}

export const getSudoku4x4Hint = (
  puzzle: number[][],
  solution: number[][],
  hintsUsed: number
): { puzzle: number[][]; hintsUsed: number; success: boolean } => {
  if (hintsUsed >= RASHEED_SUDOKU_MAX_HINTS) return { puzzle, hintsUsed, success: false }
  const emptyCoords: [number, number][] = []
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (puzzle[r][c] === 0) emptyCoords.push([r, c])
    }
  }
  if (emptyCoords.length === 0) return { puzzle, hintsUsed, success: false }
  const [tR, tC] = emptyCoords[0]
  const nextPuzzle = puzzle.map((r) => [...r])
  nextPuzzle[tR][tC] = solution[tR][tC]
  return { puzzle: nextPuzzle, hintsUsed: hintsUsed + 1, success: true }
}

export const calcRasheedDriftReduction = (driftRisk: number, rng: () => number): number => {
  const reductionFactor = 0.5 + rng() * 0.5
  return Math.max(0, Math.round(driftRisk * (1 - reductionFactor)))
}

export const calcRasheedDriftBurden = (driftRisk: number, isBroken: boolean = false): number => {
  if (isBroken || driftRisk < 25) return 0
  return Math.min(4, Math.floor(driftRisk / 25))
}

// CHR-11 Nindya (Scale Lock, Prestressed Resilience, Lecturer Assistance)

export const NINDYA_SMALL_TASKS: readonly string[] = ['TSK-1101', 'TSK-1102', 'TSK-1103'] as const

export const isNindyaScaleLocked = (
  completedTasksOrIds: readonly (string | { id: string; isCompleted?: boolean; status?: string })[]
): boolean => {
  if (completedTasksOrIds.length === 0) return true
  if (typeof completedTasksOrIds[0] === 'string') {
    const ids = completedTasksOrIds as readonly string[]
    return !NINDYA_SMALL_TASKS.every((req) => ids.includes(req))
  }
  const tasks = completedTasksOrIds as readonly { id: string; isCompleted?: boolean; status?: string }[]
  return NINDYA_SMALL_TASKS.some((reqId) => {
    const t = tasks.find((item) => item.id === reqId)
    if (!t) return true
    return t.isCompleted !== true && t.status !== 'COMPLETED'
  })
}

export const checkScaleLockActive = isNindyaScaleLocked

export const calcPrestressedMentalResilience = (mentalBurden: number): { progressMultiplier: number; costDiscount: number } => {
  if (mentalBurden >= NINDYA_PRESTRESSED_BURDEN_TIER2) return { progressMultiplier: 1 + NINDYA_PRESTRESSED_TIER2_PROGRESS_BONUS, costDiscount: NINDYA_PRESTRESSED_TIER2_ENERGY_DISCOUNT }
  if (mentalBurden >= NINDYA_PRESTRESSED_BURDEN_TIER1) return { progressMultiplier: 1 + NINDYA_PRESTRESSED_TIER1_PROGRESS_BONUS, costDiscount: 0 }
  return { progressMultiplier: 1.0, costDiscount: 0 }
}

export const calcPrestressedResilience = calcPrestressedMentalResilience
export const isDraftingFatigued = (stress: number, mentalBurden: number): boolean =>
  stress >= NINDYA_DRAFTING_FATIGUE_STRESS_THRESHOLD && mentalBurden >= NINDYA_PRESTRESSED_BURDEN_TIER2
export const checkDraftingFatigue = isDraftingFatigued

export const calcLecturerAssistanceOdds = (courseUnderstanding: number): number => {
  const clampedU = Math.max(0, courseUnderstanding)
  return Math.min(NINDYA_ASSISTANCE_MAX_ACC, Math.max(NINDYA_ASSISTANCE_BASE_ACC, NINDYA_ASSISTANCE_BASE_ACC + NINDYA_ASSISTANCE_UNDERSTANDING_FACTOR * clampedU))
}

export const rollLecturerAssistance = (
  courseUnderstanding: number,
  currentProgress: number,
  rng: () => number
): { acc: boolean; progressDelta: number; stressDelta: number } => {
  if (currentProgress < NINDYA_ASSISTANCE_PROGRESS_THRESHOLD) throw new Error('Asistensi dosen hanya dapat diajukan jika progres >= 70%')
  const odds = calcLecturerAssistanceOdds(courseUnderstanding)
  if (rng() < odds) return { acc: true, progressDelta: 0, stressDelta: 0 }
  return { acc: false, progressDelta: -Math.round(NINDYA_ASSISTANCE_REJECTION_PROGRESS_PENALTY * 100), stressDelta: NINDYA_ASSISTANCE_REJECTION_STRESS_PENALTY }
}

export const isStudioCharretteCycle = (cycle: number): boolean => NINDYA_STUDIO_CYCLES.includes(cycle)

export const applyNindyaStudioClamps = (_stats?: PlayerStats): PlayerStats => ({
  energy: 10,
  joy: 1,
  stress: 9,
})

export const isNindyaHangoverCycle = (cycle: number): boolean => [5, 9, 13].includes(cycle)

export const applyStudioHangoverClamps = (cycle: number, _phase: Phase, stats: PlayerStats): PlayerStats =>
  [5, 9, 13].includes(cycle)
    ? {
        energy: Math.min(NINDYA_STUDIO_HANGOVER_MAX_ENERGY, stats.energy),
        joy: Math.min(NINDYA_STUDIO_HANGOVER_MAX_JOY, stats.joy),
        stress: Math.max(NINDYA_STUDIO_HANGOVER_MIN_STRESS, stats.stress),
      }
    : stats

export const applyStudioHangover = applyStudioHangoverClamps

// CHR-12 Pia (10 Real Chemical Reactions — Invoker Trifecta)

export type ReagentType = 'H+' | 'OH-' | 'Cat'

export type ChemicalReactionResult = {
  name: string
  positiveEffect: string
  negativeEffect: string
  key: string
}

export const REACTION_DEFINITIONS: Record<string, ChemicalReactionResult> = {
  'H+,H+,H+': { name: 'Piranha Solution', positiveEffect: '+50% Progres Pengerjaan pada seluruh kartu teknik belajar', negativeEffect: '+1 Stres setiap kali memainkan kartu teknik belajar', key: 'piranhaSolution' },
  'OH-,OH-,OH-': { name: 'Phosphate-Buffered Saline', positiveEffect: 'Stres tidak bisa melebihi angka 5; pemulihan istirahat +50%; +35% Pemahaman', negativeEffect: 'Progres dipotong -5%', key: 'phosphateBufferedSaline' },
  'Cat,Cat,Cat': { name: 'Ziegler-Natta Polymerization', positiveEffect: 'Selalu menarik 4 kartu di tangan tiap babak (Hand Size 4); +20% Progres & +35% Pemahaman; +1 Joy setiap Pagi', negativeEffect: 'Biaya kartu teknik pada babak Malam bertambah +1 Energi', key: 'zieglerNattaPolymerization' },
  'H+,H+,OH-': { name: 'Acidic Titration Curve', positiveEffect: '+35% Progres, +15% Pemahaman, dan diskon -1 Biaya Energi pada babak Pagi & Siang', negativeEffect: '-1 Joy setiap babak Malam', key: 'acidicTitrationCurve' },
  'Cat,H+,H+': { name: 'Fischer Esterification', positiveEffect: 'Surplus progres tugas tuntas menciprat +15% ke seluruh tugas di meja', negativeEffect: '+1 Stres saat efek splash terpicu (maks 1x per babak)', key: 'fischerEsterification' },
  'H+,OH-,OH-': { name: 'Alkaline Buffer Salt', positiveEffect: 'Biaya Energi kartu teknik tidak pernah melebihi 1 Energi (cap 1 E)', negativeEffect: 'Poin pemahaman maksimal tertahan dan dikunci di angka 70 per matkul selama Chapter aktif', key: 'alkalineBufferSalt' },
  'Cat,OH-,OH-': { name: 'Hydroxide Flocculation', positiveEffect: 'Aksi istirahat memulihkan stat 2x lipat (+100%) dan mereduksi -3 Stres', negativeEffect: 'Opsi kartu di tangan dibatasi hanya 2 kartu pada babak Pagi', key: 'hydroxideFlocculation' },
  'Cat,Cat,H+': { name: 'Grignard Reagent Synthesis', positiveEffect: 'Setiap tugas tuntas memberi +1 Cari Ide permanen & +20 Pemahaman; +15% Progres & +15% Pemahaman', negativeEffect: 'Jika ada deadline <= 4 babak, Joy dibatasi maksimal 4', key: 'grignardReagentSynthesis' },
  'Cat,Cat,OH-': { name: 'Fractional Crystallization', positiveEffect: 'Setiap Pemahaman naik, otomatis menambah +7 Progres gratis ke tugas terkait', negativeEffect: 'Tidak dapat memainkan kartu teknik pada babak Malam', key: 'fractionalCrystallization' },
  'Cat,H+,OH-': { name: "Le Chatelier's Dynamic Equilibrium", positiveEffect: '+15% Progres, +15% Pemahaman, dan +1 Cadangan Energi tiap Pagi', negativeEffect: 'Jika Stres menyentuh angka 8, seluruh buff padam sementara hingga Stres turun < 8', key: 'leChatelierEquilibrium' },
}

export const synthesizePiaReagents = (
  reagents: readonly [ReagentType, ReagentType, ReagentType]
): ChemicalReactionResult => {
  const sortedKey = [...reagents].sort().join(',')
  const match = REACTION_DEFINITIONS[sortedKey]
  if (!match) throw new Error(`Kombinasi reagen tidak valid: ${sortedKey}`)
  return match
}

export const resolveChemicalReaction = synthesizePiaReagents
export const isLeChatelierExtinguished = (stress: number): boolean => stress >= 8
export const checkLeChatelierExtinction = isLeChatelierExtinguished

// Training Session & Burnout Helpers
export const checkTrainingSessionLock = (
  characterId: string,
  isTrainingActive: boolean
): { isLocked: boolean; reason?: string } => {
  const expertIds = ['CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12']
  if (isTrainingActive && expertIds.includes(characterId)) {
    return { isLocked: true, reason: 'Karakter Mahir (CHR-07 s.d. CHR-12) dikunci selama sesi pelatihan intervensi psikologis.' }
  }
  return { isLocked: false }
}

export const getBurnoutStreakThreshold = (characterId?: CharacterId | string): number =>
  characterId === 'CHR-08' ? MAHIKA_BURNOUT_STREAK : BURNOUT_STREAK

export const checkBurnoutTrigger = (
  burnoutStreak: number,
  characterId?: CharacterId | string,
  isCodeBlue?: boolean
): boolean => {
  if (characterId === 'CHR-08' || isCodeBlue) return false
  return burnoutStreak >= getBurnoutStreakThreshold(characterId)
}

export const checkMahikaCodeBlueRelapse = (codeBluePhasesCount: number): boolean =>
  codeBluePhasesCount >= MAHIKA_CODE_BLUE_MAX_PHASES

export type ExpertAdjustmentOutcome = {
  energyCost: number
  progressGain: number
  extraUnderstanding: number
  nextJoy: number
  nextStress: number
}

export type ExpertAdjustmentRun = Pick<
  ActiveRunState,
  'characterId' | 'phase' | 'stats' | 'activeTasks' | 'activeConditions'
> &
  Partial<
    Pick<
      ActiveRunState,
      | 'pinnedTaskIds'
      | 'isStudioCharrette'
      | 'isStudioHangover'
      | 'cycle'
      | 'isOverwhelmed'
      | 'judgementCyclesLeft'
      | 'piaActiveReaction'
      | 'seruniSarasvatiStacks'
      | 'exhaustPile'
      | 'senjaResilienceBonusPct'
      | 'senjaIcebergStacks'
      | 'senjaRuminationTurnsLeft'
      | 'senjaMemoryTaggedActive'
      | 'senjaTitledFlatOnlyTurns'
      | 'senjaPermanentTitles'
      | 'karsaActiveMask'
      | 'karsaIsInFinale'
    >
  >

/**
 * Shared pure expert-character & Pia chemical-reaction technique adjustments.
 * Used identically by `gameTurn.ts` execution and `techniqueStats.ts` WYSIWYG card preview.
 */
export const applyExpertTechniqueAdjustments = (
  run: ExpertAdjustmentRun,
  targetTask: TaskRunState | undefined,
  input: ExpertAdjustmentOutcome,
  options?: { isFreeEnergy?: boolean }
): ExpertAdjustmentOutcome => {
  const res = { ...input }
  const curStats = run.stats ?? { energy: 5, joy: 5, stress: 0 }

  if (run.characterId === 'CHR-08') {
    if (targetTask) {
      const triageBonus = calcTriageProgressBonus(targetTask.remainingBabak, targetTask.lifespanBabak || 28)
      res.progressGain = Math.round(res.progressGain * (1 + triageBonus))
    }
    const completedTasksCount = run.activeTasks?.filter((t) => t.status === 'COMPLETED').length ?? 0
    const vvv = calcVeniVidiViciBonus(completedTasksCount)
    res.progressGain = Math.round(res.progressGain * vvv.progressMult)
    res.extraUnderstanding = Math.round(res.extraUnderstanding * vvv.understandingMult)
  }

  if (run.characterId === 'CHR-11') {
    const burden = calcMentalBurden(run.activeTasks ?? [], run.activeConditions ?? [], run.pinnedTaskIds)
    const pres = calcPrestressedMentalResilience(burden)
    res.progressGain = Math.round(res.progressGain * pres.progressMultiplier)
    if (!options?.isFreeEnergy && res.energyCost < 0 && pres.costDiscount > 0) {
      res.energyCost = Math.min(0, res.energyCost + pres.costDiscount)
    }
    if (run.isStudioCharrette) {
      res.energyCost = 0
      res.progressGain = Math.round(res.progressGain * 1.4)
      res.nextJoy = 1
      res.nextStress = 9
    } else if ((run.cycle !== undefined && [5, 9, 13].includes(run.cycle)) || run.isStudioHangover) {
      res.nextJoy = Math.min(5, res.nextJoy)
      res.nextStress = Math.max(5, res.nextStress)
    }
  }

  if (run.characterId === 'CHR-07') {
    if (run.isOverwhelmed) {
      const pen = calcOverwhelmedPenalty(res.extraUnderstanding, res.progressGain)
      res.extraUnderstanding = pen.understanding
      res.progressGain = pen.progress
    } else {
      const hasConscious = run.activeConditions?.some((c) => c.key === 'buff_conscious') ?? false
      const hasSubconscious = run.activeConditions?.some((c) => c.key === 'buff_subconscious') ?? false
      if (hasConscious || hasSubconscious) {
        const bMult = calcBhumiBuffMultipliers(hasConscious, hasSubconscious)
        res.extraUnderstanding = Math.round(res.extraUnderstanding * bMult.understandingMultiplier)
        res.progressGain = Math.round(res.progressGain * bMult.progressMultiplier)
      }
    }
  }

  if (run.characterId === 'CHR-09' && (run.judgementCyclesLeft ?? 0) > 0) {
    res.progressGain = Math.round(res.progressGain * 0.3)
    res.extraUnderstanding = Math.round(res.extraUnderstanding * 0.3)
    if (res.nextJoy > curStats.joy) res.nextJoy = clampStat(curStats.joy + Math.round((res.nextJoy - curStats.joy) * 0.5))
    if (res.nextStress > curStats.stress) res.nextStress = clampStat(curStats.stress + (res.nextStress - curStats.stress) * 2)
  }

  if (run.characterId === 'CHR-12') {
    if (run.piaActiveReaction === 'piranhaSolution') {
      res.progressGain = Math.round(res.progressGain * 1.5)
      res.nextStress = clampStat(res.nextStress + 1)
    } else if (run.piaActiveReaction === 'phosphateBufferedSaline') {
      res.progressGain = Math.round(res.progressGain * 0.95)
      res.extraUnderstanding = Math.round(res.extraUnderstanding * 1.35)
      res.nextStress = Math.min(5, res.nextStress)
    } else if (run.piaActiveReaction === 'zieglerNattaPolymerization') {
      res.progressGain = Math.round(res.progressGain * 1.2)
      res.extraUnderstanding = Math.round(res.extraUnderstanding * 1.35)
      if (!options?.isFreeEnergy && run.phase === 'Malam' && res.energyCost < 0) {
        res.energyCost = res.energyCost - 1
      }
    } else if (run.piaActiveReaction === 'acidicTitrationCurve') {
      if (run.phase === 'Pagi' || run.phase === 'Siang') {
        res.progressGain = Math.round(res.progressGain * 1.35)
        res.extraUnderstanding = Math.round(res.extraUnderstanding * 1.15)
        if (!options?.isFreeEnergy && res.energyCost < 0) res.energyCost = Math.min(0, res.energyCost + 1)
      } else if (run.phase === 'Malam') {
        res.nextJoy = clampStat(res.nextJoy - 1)
      }
    } else if (run.piaActiveReaction === 'fischerEsterification') {
      // Splash +15% desk tasks handled on completion without flat card progress buff
    } else if (run.piaActiveReaction === 'alkalineBufferSalt') {
      if (!options?.isFreeEnergy && res.energyCost < -1) res.energyCost = -1
    } else if (run.piaActiveReaction === 'hydroxideFlocculation') {
      // Rest x2 + -3 Stress & morning hand cap handled natively in rest & handPipeline
    } else if (run.piaActiveReaction === 'grignardReagentSynthesis') {
      res.progressGain = Math.round(res.progressGain * 1.15)
      res.extraUnderstanding = Math.round(res.extraUnderstanding * 1.15)
      if (run.activeTasks?.some((t) => t.status === 'ACTIVE' && t.remainingBabak <= 4)) {
        res.nextJoy = Math.min(4, res.nextJoy)
      }
    } else if (run.piaActiveReaction === 'fractionalCrystallization') {
      if (res.extraUnderstanding > 0 && targetTask) {
        res.progressGain += 7
      }
    } else if (run.piaActiveReaction === 'leChatelierEquilibrium' || run.piaActiveReaction === 'leChatelierDynamicEquilibrium') {
      if (curStats.stress < 8) {
        res.progressGain = Math.round(res.progressGain * 1.15)
        res.extraUnderstanding = Math.round(res.extraUnderstanding * 1.15)
      }
    }
  }

  if (run.characterId === 'CHR-13') {
    const sarasvati = calcSeruniSarasvatiBonus(run.seruniSarasvatiStacks ?? 0, curStats.stress)
    if (sarasvati.perCardBonus > 0) {
      if (res.extraUnderstanding > 0) res.extraUnderstanding += sarasvati.perCardBonus
      if (res.progressGain > 0) res.progressGain += sarasvati.perCardBonus
    }
  }

  if (run.characterId === 'CHR-14') {
    // 1. Memorabilia Rumination "Memori" (BOTH Positif & Cursed Negatif give 3x) + 2. Pasif Resiliensi (additive on base: +100% rate Progress, +50% rate Understanding, capped at 80%)
    const isMemoriActive = (run.senjaRuminationTurnsLeft ?? 0) > 0 && Boolean(run.senjaMemoryTaggedActive)
    const resiliencePct = run.senjaResilienceBonusPct ?? 0

    if (isMemoriActive) {
      if (res.nextJoy > curStats.joy) {
        res.nextJoy = clampStat(curStats.joy + (res.nextJoy - curStats.joy) * 3)
      }
      if (res.nextStress < curStats.stress) {
        res.nextStress = clampStat(curStats.stress - (curStats.stress - res.nextStress) * 3)
      }
      if (res.energyCost > 0) {
        res.energyCost *= 3
      }
    }

    const memFactor = isMemoriActive ? 3 : 1
    const resFactor = resiliencePct > 0 ? resiliencePct / 100 : 0
    if (res.progressGain > 0 && (isMemoriActive || resFactor > 0)) {
      res.progressGain = Math.round(res.progressGain * (memFactor + resFactor))
    }
    if (res.extraUnderstanding > 0 && (isMemoriActive || resFactor > 0)) {
      res.extraUnderstanding = Math.round(res.extraUnderstanding * (memFactor + resFactor * 0.5))
    }

    // 3. Pasif Iceberg: +2 FLAT Pemahaman & Progres per kartu Exhaust (tidak dikali persentase)
    const icebergStacks = Math.max(run.senjaIcebergStacks ?? 0, run.exhaustPile?.length ?? 0)
    const icebergFlat = icebergStacks > 0 ? calcSenjaIcebergFlatBonus(Array.from({ length: icebergStacks }, () => 'TEK_01' as const)) : 0
    if (icebergFlat > 0) {
      if (res.progressGain > 0) res.progressGain += icebergFlat
      if (res.extraUnderstanding > 0) res.extraUnderstanding += icebergFlat
    }

    // 4. Titled Ruminasi Gelar Permanen (Anak Nakal -3U, Anak Tidak Berguna -5P)
    const titles = run.senjaPermanentTitles ?? []
    if (titles.includes('anak_nakal') && res.extraUnderstanding > 0) {
      res.extraUnderstanding = Math.max(0, res.extraUnderstanding - 3)
    }
    if (titles.includes('anak_tidak_berguna') && res.progressGain > 0) {
      res.progressGain = Math.max(0, res.progressGain - 5)
    }

    // 5. Pasif Mudah Stres Senja (Sore/Malam +1 Stres & pereduksi Stres berkurang 1)
    const rawStressDelta = res.nextStress - curStats.stress
    if (rawStressDelta !== 0) {
      const adjDelta = calcSenjaCardStressDelta(rawStressDelta, run.phase)
      res.nextStress = clampStat(curStats.stress + adjDelta)
    }
  }

  if (run.characterId === 'CHR-22') {
    if (targetTask && (targetTask.scale === 'Besar' || targetTask.scale === 'Tugas Akhir')) {
      res.progressGain = Math.round(res.progressGain * 0.8)
    }
    const rawJoyDelta = res.nextJoy - curStats.joy
    const adjustedJoyDelta = applyBhumiMindfulnessJoyModifier(rawJoyDelta)
    const rawStressDelta = res.nextStress - curStats.stress
    const conv = applyBhumiMindfulnessStressCap(rawStressDelta, curStats.energy, curStats.joy)
    res.nextStress = clampStat(curStats.stress + conv.cappedStressDelta)
    res.nextJoy = clampStat(curStats.joy + adjustedJoyDelta + conv.bonusJoy)
    res.energyCost += conv.bonusEnergy
  }

  if (run.characterId === 'CHR-23') {
    res.extraUnderstanding = Math.round(res.extraUnderstanding * 0.7)
  }

  if (run.characterId === 'CHR-24') {
    const pinnedCount = (run.pinnedTaskIds ?? []).filter((id) =>
      run.activeTasks?.some((t) => t.id === id && t.status === 'ACTIVE')
    ).length
    if (!options?.isFreeEnergy && pinnedCount < 2) {
      res.energyCost -= 2
    }
    if (res.progressGain > 0) {
      res.progressGain += calcNindyaEasyUncollectedBonus(run.activeTasks ?? [])
    }
  }

  if (run.characterId === 'CHR-15') {
    return applyKarsaMaskAdjustments(run, targetTask, res, options)
  }

  return res
}

// --- Easy Variants (CHR-22 Bhumi, CHR-23 Rasheed, CHR-24 Nindya) ---

export const applyBhumiMindfulnessStressCap = (
  rawStressDelta: number,
  currentEnergy: number,
  _currentJoy: number
): { cappedStressDelta: number; bonusEnergy: number; bonusJoy: number } => {
  if (rawStressDelta <= 3) {
    return { cappedStressDelta: rawStressDelta, bonusEnergy: 0, bonusJoy: 0 }
  }
  const excess = rawStressDelta - 3
  const rawBonusEnergy = Math.ceil(excess / 2)
  const rawBonusJoy = Math.floor(excess / 2)
  const energyRoom = Math.max(0, 10 - currentEnergy)
  const bonusEnergy = Math.min(rawBonusEnergy, energyRoom)
  const redirectedToJoy = rawBonusEnergy - bonusEnergy
  return {
    cappedStressDelta: 3,
    bonusEnergy,
    bonusJoy: rawBonusJoy + redirectedToJoy,
  }
}

export const applyBhumiMindfulnessJoyModifier = (rawJoyDelta: number): number => {
  if (rawJoyDelta <= 0) return rawJoyDelta
  return Math.max(0, rawJoyDelta - 1)
}

export const calcRasheedEasyAiProgress = (courseUnderstanding: number): number => {
  return 1 + Math.floor(Math.max(0, courseUnderstanding) / 25)
}

export const calcNindyaEasyUncollectedBonus = (activeTasks: readonly TaskRunState[]): number => {
  return activeTasks.filter((t) => t.status === 'ACTIVE' && !t.isCourseStudyTask).length
}

export const getNindyaEasyNextCheckpointCap = (
  task: Pick<TaskRunState, 'scale' | 'progress' | 'targetProgress'>
): number | null => {
  if (task.scale === 'Kecil' || task.targetProgress <= 0) return null
  const ratios =
    task.scale === 'Tugas Akhir'
      ? [0.25, 0.5, 0.75, 0.9]
      : [0.5, 0.75]
  for (const r of ratios) {
    const threshold = Math.ceil(task.targetProgress * r)
    if (task.progress < threshold) {
      return threshold
    }
  }
  return null
}
