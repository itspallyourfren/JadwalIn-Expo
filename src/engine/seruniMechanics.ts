// src/engine/seruniMechanics.ts - Pure deterministic engine for CHR-13 Seruni (Magical Melody)
import {
  PHASES,
  SERUNI_BASE_NOTES,
  SERUNI_DISCORDANT_CHANCE,
  SERUNI_EXPLOSION_ADRENALIN_ENERGY,
  SERUNI_EXPLOSION_ADRENALIN_STRESS,
  SERUNI_EXPLOSION_JOY_BONUS,
  SERUNI_EXPLOSION_OVERCHARGE_BONUS,
  SERUNI_GUGUP_PANGGUNG_STRESS,
  SERUNI_HAND_NOTE_CHANCE,
  SERUNI_NADA_HANGUS_KEEP_COUNT,
  SERUNI_NOTE_BASE_EFFECTS,
  SERUNI_NOTES,
  SERUNI_PERFECT_SCALE_BONUS,
  SERUNI_POST_CONCERT_REST_ENERGY_CAP,
  SERUNI_SARASVATI_PER_STACK,
  SERUNI_SCORE_MAX_SLOTS,
  SERUNI_TA1_DEADLINE_CYCLE,
  SERUNI_TA1_TASK_ID,
  getSeruniResonanceMultiplier,
} from '../data/constants'
import type {
  Phase,
  SeruniCascadeStep,
  SeruniLastExplosionSummary,
  SeruniNoteType,
  SeruniScoreSlot,
  SiImprovisationOutcome,
  TaskRunState,
  TechniqueId,
} from '../data/types'
import { isFallacyCard } from '../data/fallacyCards'
import { clampStat } from './formula'

export type SeruniBaseNote = (typeof SERUNI_BASE_NOTES)[number]

const SI_RANK: Record<SiImprovisationOutcome, number> = {
  SOLO_VIRTUOSO: 5,
  NADA_KEMBAR: 4,
  NADA_EMAS: 3,
  SALIN_BIASA: 2,
  NADA_FALS: 1,
}

export function isSeruniGugupPanggung(stress: number): boolean {
  return stress >= SERUNI_GUGUP_PANGGUNG_STRESS
}

export function generateSeruniHandNotes(
  handLength: number,
  isScoreReady: boolean,
  stress: number,
  rng: () => number,
  handIds?: readonly TechniqueId[]
): Array<SeruniNoteType | null> {
  if (handLength <= 0) return []
  if (isScoreReady || isSeruniGugupPanggung(stress)) {
    return Array.from({ length: handLength }, () => null)
  }
  return Array.from({ length: handLength }, (_, i) => {
    const cardId = handIds?.[i]
    if (cardId && isFallacyCard(cardId)) return null
    if (rng() >= SERUNI_HAND_NOTE_CHANCE) return null
    const idx = Math.floor(rng() * SERUNI_NOTES.length)
    return SERUNI_NOTES[Math.min(SERUNI_NOTES.length - 1, Math.max(0, idx))]
  })
}

export function appendNoteToSeruniScore(
  slots: readonly SeruniScoreSlot[],
  note: SeruniNoteType,
  rng: () => number
): {
  nextSlots: SeruniScoreSlot[]
  addedSlot: SeruniScoreSlot
  isNowReady: boolean
} {
  if (slots.length >= SERUNI_SCORE_MAX_SLOTS) {
    const truncated = slots.slice(0, SERUNI_SCORE_MAX_SLOTS)
    return {
      nextSlots: truncated,
      addedSlot: truncated[truncated.length - 1],
      isNowReady: true,
    }
  }
  const isDiscordant = SERUNI_DISCORDANT_CHANCE > 0 && rng() < SERUNI_DISCORDANT_CHANCE
  const addedSlot: SeruniScoreSlot = { note, isDiscordant }
  const nextSlots = [...slots, addedSlot]
  return {
    nextSlots,
    addedSlot,
    isNowReady: nextSlots.length >= SERUNI_SCORE_MAX_SLOTS,
  }
}

export function rollSingleSiOutcome(
  siCount: number,
  rng: () => number
): SiImprovisationOutcome {
  const r = rng()
  if (siCount >= 4) {
    // Orkestra Terlatih: Nada Fals = 0%, Nada Emas = 25%, sisanya dinormalisasi (0.75 total)
    // Proporsi asli: Salin 55 / (55+10+5) = 0.785714 * 0.75 = 0.589286
    // Nada Kembar: 10/70 * 0.75 = 0.107143
    // Solo Virtuoso: 5/70 * 0.75 = 0.053571
    if (r < 0.589286) return 'SALIN_BIASA'
    if (r < 0.839286) return 'NADA_EMAS'
    if (r < 0.946429) return 'NADA_KEMBAR'
    return 'SOLO_VIRTUOSO'
  }

  // Standard weights (2 Si or 3 Si): 55% Salin Biasa, 15% Nada Emas, 10% Nada Kembar, 15% Nada Fals, 5% Solo Virtuoso
  if (r < 0.55) return 'SALIN_BIASA'
  if (r < 0.70) return 'NADA_EMAS'
  if (r < 0.80) return 'NADA_KEMBAR'
  if (r < 0.95) return 'NADA_FALS'
  return 'SOLO_VIRTUOSO'
}

export function rollSiImprovisation(
  siCount: number,
  rng: () => number
): SiImprovisationOutcome {
  if (siCount <= 1) return 'SALIN_BIASA'
  if (siCount === 3) {
    // Trio Si: 2 rolls, take best (highest rank)
    const first = rollSingleSiOutcome(siCount, rng)
    const second = rollSingleSiOutcome(siCount, rng)
    return SI_RANK[first] >= SI_RANK[second] ? first : second
  }
  return rollSingleSiOutcome(siCount, rng)
}

function pickRandomBaseNote(rng: () => number): SeruniBaseNote {
  const idx = Math.floor(rng() * SERUNI_BASE_NOTES.length)
  return SERUNI_BASE_NOTES[Math.min(SERUNI_BASE_NOTES.length - 1, Math.max(0, idx))]
}

function pickMostFrequentBaseNote(
  baseCounts: Record<SeruniBaseNote, number>,
  rng: () => number
): SeruniBaseNote {
  let maxVal = 0
  for (const n of SERUNI_BASE_NOTES) {
    if (baseCounts[n] > maxVal) maxVal = baseCounts[n]
  }
  if (maxVal === 0) return pickRandomBaseNote(rng)
  const topNotes = SERUNI_BASE_NOTES.filter((n) => baseCounts[n] === maxVal)
  return topNotes[Math.min(topNotes.length - 1, Math.floor(rng() * topNotes.length))]
}

export function checkIsPerfectScale(slots: readonly SeruniScoreSlot[]): boolean {
  if (slots.length !== SERUNI_SCORE_MAX_SLOTS) return false
  if (slots.some((s) => s.isDiscordant)) return false
  const unique = new Set(slots.map((s) => s.note))
  return unique.size === SERUNI_NOTES.length
}

export type SeruniExplosionResolution = {
  summary: SeruniLastExplosionSummary
  allCoursesUnderstandingBonus: number
  cascadeSteps: SeruniCascadeStep[]
}

function distributeAcrossContributors(
  totalAmount: number,
  contributors: Array<{ slotIndex: number; weight: number }>
): Map<number, number> {
  const allocated = new Map<number, number>()
  if (totalAmount === 0 || contributors.length === 0) return allocated
  const totalWeight = contributors.reduce((acc, c) => acc + c.weight, 0)
  if (totalWeight <= 0) return allocated
  let remaining = totalAmount
  for (let i = 0; i < contributors.length; i++) {
    const c = contributors[i]
    const share =
      i === contributors.length - 1
        ? remaining
        : Math.trunc((totalAmount * c.weight) / totalWeight)
    remaining -= share
    allocated.set(c.slotIndex, (allocated.get(c.slotIndex) ?? 0) + share)
  }
  return allocated
}

export function resolveSeruniScoreExplosion(
  slots: readonly SeruniScoreSlot[],
  hasTargetTask: boolean,
  otherActiveTaskCount: number,
  rng: () => number
): SeruniExplosionResolution {
  const discordantCount = slots.filter((s) => s.isDiscordant).length
  const isPerfectScale = checkIsPerfectScale(slots)

  const cascadeSteps: SeruniCascadeStep[] = slots.map((s, slotIndex) => ({
    slotIndex,
    note: s.note,
    ...(s.isDiscordant ? { isDiscordant: true } : {}),
  }))

  const baseCounts: Record<SeruniBaseNote, number> = {
    Do: 0,
    Re: 0,
    Mi: 0,
    Fa: 0,
    Sol: 0,
    La: 0,
  }
  const noteContributors: Record<SeruniBaseNote, Array<{ slotIndex: number; weight: number }>> = {
    Do: [],
    Re: [],
    Mi: [],
    Fa: [],
    Sol: [],
    La: [],
  }
  const validSiSlotIndices: number[] = []

  slots.forEach((s, slotIndex) => {
    if (s.isDiscordant) return
    if (s.note === 'Si') {
      validSiSlotIndices.push(slotIndex)
    } else {
      baseCounts[s.note]++
      noteContributors[s.note].push({ slotIndex, weight: 1 })
    }
  })

  // Snapshot original base counts before Si mutations for Solo Virtuoso lookup
  const originalBaseCounts = { ...baseCounts }
  const soloVirtuosoExtras: Record<SeruniBaseNote, number> = {
    Do: 0,
    Re: 0,
    Mi: 0,
    Fa: 0,
    Sol: 0,
    La: 0,
  }
  const siOutcomes: SiImprovisationOutcome[] = []
  let falsPenaltyStress = 0

  for (const siSlotIdx of validSiSlotIndices) {
    const outcome = rollSiImprovisation(validSiSlotIndices.length, rng)
    siOutcomes.push(outcome)
    cascadeSteps[siSlotIdx].siOutcome = outcome
    if (outcome === 'SALIN_BIASA') {
      const target = pickRandomBaseNote(rng)
      baseCounts[target]++
      cascadeSteps[siSlotIdx].siTargetNote = target
      noteContributors[target].push({ slotIndex: siSlotIdx, weight: 1 })
    } else if (outcome === 'NADA_EMAS' || outcome === 'NADA_KEMBAR') {
      const target = pickRandomBaseNote(rng)
      baseCounts[target] += 2
      cascadeSteps[siSlotIdx].siTargetNote = target
      noteContributors[target].push({ slotIndex: siSlotIdx, weight: 2 })
    } else if (outcome === 'NADA_FALS') {
      falsPenaltyStress += 3
      cascadeSteps[siSlotIdx].deltaStress = 3
    } else if (outcome === 'SOLO_VIRTUOSO') {
      const target = pickMostFrequentBaseNote(originalBaseCounts, rng)
      baseCounts[target]++
      soloVirtuosoExtras[target] += 0.5
      cascadeSteps[siSlotIdx].siTargetNote = target
      noteContributors[target].push({ slotIndex: siSlotIdx, weight: 1.5 })
    }
  }

  let deltaUnderstanding = 0
  let deltaJoy = 0
  let deltaStress = 0
  let splashProgress = 0
  let deltaProgress = 0
  let deltaEnergy = 0

  for (const n of SERUNI_BASE_NOTES) {
    const count = baseCounts[n]
    if (count <= 0) continue
    const baseMult = isPerfectScale ? count : getSeruniResonanceMultiplier(count)
    const mult = baseMult + soloVirtuosoExtras[n]
    const contributors = noteContributors[n]
    for (const c of contributors) {
      if (cascadeSteps[c.slotIndex].note === n) {
        cascadeSteps[c.slotIndex].resonanceMult = isPerfectScale ? 1 : getSeruniResonanceMultiplier(count)
      }
    }

    if (n === 'Do') {
      const amt = Math.round(SERUNI_NOTE_BASE_EFFECTS.Do * mult)
      deltaUnderstanding += amt
      for (const [idx, share] of distributeAcrossContributors(amt, contributors)) {
        cascadeSteps[idx].deltaUnderstanding = (cascadeSteps[idx].deltaUnderstanding ?? 0) + share
      }
    } else if (n === 'Re') {
      const amt = Math.round(SERUNI_NOTE_BASE_EFFECTS.Re * mult)
      deltaJoy += amt
      for (const [idx, share] of distributeAcrossContributors(amt, contributors)) {
        cascadeSteps[idx].deltaJoy = (cascadeSteps[idx].deltaJoy ?? 0) + share
      }
    } else if (n === 'Mi') {
      const amt = Math.round(SERUNI_NOTE_BASE_EFFECTS.Mi * mult)
      deltaStress -= amt
      for (const [idx, share] of distributeAcrossContributors(-amt, contributors)) {
        cascadeSteps[idx].deltaStress = (cascadeSteps[idx].deltaStress ?? 0) + share
      }
    } else if (n === 'Fa' && otherActiveTaskCount > 0) {
      const amt = Math.round(SERUNI_NOTE_BASE_EFFECTS.Fa * mult)
      splashProgress += amt
      for (const [idx, share] of distributeAcrossContributors(amt, contributors)) {
        cascadeSteps[idx].splashProgress = (cascadeSteps[idx].splashProgress ?? 0) + share
      }
    } else if (n === 'Sol' && hasTargetTask) {
      const amt = Math.round(SERUNI_NOTE_BASE_EFFECTS.Sol * mult)
      deltaProgress += amt
      for (const [idx, share] of distributeAcrossContributors(amt, contributors)) {
        cascadeSteps[idx].deltaProgress = (cascadeSteps[idx].deltaProgress ?? 0) + share
      }
    } else if (n === 'La') {
      const amt = Math.round(SERUNI_NOTE_BASE_EFFECTS.La * mult)
      deltaEnergy += amt
      for (const [idx, share] of distributeAcrossContributors(amt, contributors)) {
        cascadeSteps[idx].deltaEnergy = (cascadeSteps[idx].deltaEnergy ?? 0) + share
      }
    }
  }

  let allCoursesUnderstandingBonus = 0
  if (isPerfectScale) {
    deltaJoy += SERUNI_PERFECT_SCALE_BONUS.joy
    deltaStress += SERUNI_PERFECT_SCALE_BONUS.stress
    allCoursesUnderstandingBonus = SERUNI_PERFECT_SCALE_BONUS.allCoursesUnderstanding
  }

  deltaStress += falsPenaltyStress + SERUNI_EXPLOSION_ADRENALIN_STRESS
  deltaEnergy += SERUNI_EXPLOSION_ADRENALIN_ENERGY
  deltaJoy += SERUNI_EXPLOSION_JOY_BONUS

  const triggeredNotes = slots.map((s) => s.note)

  return {
    summary: {
      isPerfectScale,
      discordantCount,
      siOutcomes,
      triggeredNotes,
      cascadeSteps,
      deltaEnergy,
      deltaJoy,
      overchargeJoyGained: SERUNI_EXPLOSION_OVERCHARGE_BONUS,
      deltaStress,
      deltaUnderstanding,
      deltaProgress,
      splashProgress,
    },
    allCoursesUnderstandingBonus,
    cascadeSteps,
  }
}

export function consumeJoyWithOvercharge(
  currentJoy: number,
  currentOverchargeJoy: number,
  deltaJoy: number
): {
  nextJoy: number
  nextOverchargeJoy: number
  absorbedByOvercharge: number
  effectiveDeltaJoy: number
} {
  if (deltaJoy >= 0) {
    const nextJoy = clampStat(currentJoy + deltaJoy)
    return {
      nextJoy,
      nextOverchargeJoy: currentOverchargeJoy,
      absorbedByOvercharge: 0,
      effectiveDeltaJoy: nextJoy - currentJoy,
    }
  }
  const loss = Math.abs(deltaJoy)
  const absorbedByOvercharge = Math.min(Math.max(0, currentOverchargeJoy), loss)
  const remainingLoss = loss - absorbedByOvercharge
  const nextOverchargeJoy = Math.max(0, currentOverchargeJoy - absorbedByOvercharge)
  const nextJoy = clampStat(currentJoy - remainingLoss)
  return {
    nextJoy,
    nextOverchargeJoy,
    absorbedByOvercharge,
    effectiveDeltaJoy: nextJoy - currentJoy,
  }
}

export function resolveSeruniBurnedNotes(
  slots: readonly SeruniScoreSlot[],
  rng: () => number
): SeruniScoreSlot[] {
  if (slots.length <= SERUNI_NADA_HANGUS_KEEP_COUNT) {
    return [...slots]
  }
  const indices = slots.map((_, i) => i)
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = indices[i]
    indices[i] = indices[j]
    indices[j] = tmp
  }
  const keepSet = new Set(indices.slice(0, SERUNI_NADA_HANGUS_KEEP_COUNT))
  return slots.filter((_, idx) => keepSet.has(idx))
}

export function applySeruniPostConcertRestCap(
  deltaEnergy: number,
  fatigueTurns: number
): number {
  if (fatigueTurns > 0 && deltaEnergy > SERUNI_POST_CONCERT_REST_ENERGY_CAP) {
    return SERUNI_POST_CONCERT_REST_ENERGY_CAP
  }
  return deltaEnergy
}

export function calcHardDeadlineRemainingBabak(
  currentCycle: number,
  currentPhase: Phase,
  deadlineCycle: number,
  deadlinePhase: Phase = 'Malam'
): number {
  const curIdx = (currentCycle - 1) * 4 + Math.max(0, PHASES.indexOf(currentPhase))
  const endIdx = (deadlineCycle - 1) * 4 + Math.max(0, PHASES.indexOf(deadlinePhase))
  return Math.max(0, endIdx - curIdx + 1)
}

export function isSeruniTa1MissedDeadline(
  characterId: string,
  tasks: readonly TaskRunState[],
  nextCycle: number
): boolean {
  if (characterId !== 'CHR-13') return false
  if (nextCycle <= SERUNI_TA1_DEADLINE_CYCLE) return false
  const ta1 = tasks.find((t) => t.id === SERUNI_TA1_TASK_ID)
  return Boolean(ta1 && ta1.status !== 'COMPLETED')
}

export function calcSeruniSarasvatiBonus(
  stacks: number,
  stress: number
): { effectivenessPct: number; perCardBonus: number } {
  const effectivenessPct =
    stress >= 10 ? 25 : stress >= 7 ? 50 : stress >= 4 ? 75 : 100
  if (stacks <= 0) {
    return { effectivenessPct, perCardBonus: 0 }
  }
  const perCardBonus = Math.max(
    1,
    Math.round(stacks * SERUNI_SARASVATI_PER_STACK * (effectivenessPct / 100))
  )
  return { effectivenessPct, perCardBonus }
}
