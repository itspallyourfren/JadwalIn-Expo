// src/engine/fallacy.test.ts - Unit Tests for Logical Fallacy Passive Modifiers, Deck Thinning & Inflow
import { describe, expect, it } from 'vitest'
import { FALLACY_CARDS, getFallacyCard, isFallacyCard } from '../data/fallacyCards'
import type { ActiveRunState, TaskRunState } from '../data/types'
import { canThinTechnique, isCardEligibleForPhase, isTechniquePlayable, rerollHand } from './deck'
import { addFallacyToDeck, calcHandFallacyModifiers, evaluateNightFallacyInflow } from './fallacy'
import { createRng } from './rng'
import { calcEffectiveCardEnergy, calcEffectiveCardStats, calculateTechniqueEffect, getTechniqueData } from './technique'
import { applyTechniqueToRun } from '../store/gameTurn'

const createMockTask = (overrides: Partial<TaskRunState> = {}): TaskRunState => ({
  id: 'TSK-0101',
  characterId: 'CHR-01',
  course: 'Komunikasi Massa',
  name: 'Makalah Teori Media',
  scale: 'Sedang',
  targetUnderstanding: 40,
  targetProgress: 100,
  progress: 20,
  lifespanBabak: 12,
  remainingBabak: 8,
  status: 'ACTIVE',
  spawnRange: { minCycle: 1, maxCycle: 2 },
  probability: 'Pasti',
  ...overrides,
})

const createMockRun = (overrides: Partial<ActiveRunState> = {}): ActiveRunState => ({
  seed: 12345,
  rngState: 12345,
  gameState: 'STATE_ACTION_SELECT',
  characterId: 'CHR-01',
  cycle: 2,
  phase: 'Pagi',
  stats: { energy: 8, joy: 6, stress: 3 },
  activeTasks: [createMockTask()],
  pinnedTaskIds: ['TSK-0101'],
  courseUnderstanding: { 'Komunikasi Massa': 20 },
  deck: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_05', 'TEK_09'],
  drawPile: ['TEK_05', 'TEK_09'],
  hand: ['TEK_01', 'TEK_02', 'TEK_03'],
  discardPile: [],
  exhaustPile: [],
  rerollsLeft: 2,
  thinningUsed: false,
  absenceCount: 0,
  burnoutStreak: 0,
  apathyStreak: 0,
  activeConditions: [],
  selectedTaskId: 'TSK-0101',
  lectureActive: false,
  pendingEventId: null,
  actionHistory: [],
  finalEndingId: null,
  finalGpa: 0,
  finalScore: 0,
  ...overrides,
})

describe('Logical Fallacy Series (FAL_01 to FAL_05)', () => {
  it('defines 5 distinct unplayable fallacy cards with "Di babak ini..." specialEffect', () => {
    expect(FALLACY_CARDS).toHaveLength(5)
    for (const card of FALLACY_CARDS) {
      expect(isFallacyCard(card.id)).toBe(true)
      expect(card.isPlayable).toBe(false)
      expect(card.specialEffect).toContain('Tidak dapat dimainkan.')
      expect(card.specialEffect).toContain('Di babak ini')
      expect(getFallacyCard(card.id)).toEqual(card)
      expect(getTechniqueData(card.id)).toEqual(card)
    }
  })

  it('marks fallacy cards as unplayable in isTechniquePlayable while eligible to be drawn in any phase', () => {
    for (const card of FALLACY_CARDS) {
      expect(isTechniquePlayable(card, 10, 'Pagi')).toBe(false)
      expect(isTechniquePlayable(card, 10, 'Malam')).toBe(false)
      expect(isCardEligibleForPhase(card.id, 'Pagi')).toBe(true)
      expect(isCardEligibleForPhase(card.id, 'Siang')).toBe(true)
      expect(isCardEligibleForPhase(card.id, 'Sore')).toBe(true)
      expect(isCardEligibleForPhase(card.id, 'Malam')).toBe(true)
    }
  })

  it('allows fallacy cards to be thinned unconditionally in Deck Thinning (PG-06)', () => {
    for (const card of FALLACY_CARDS) {
      expect(canThinTechnique(card.id, ['TEK_01', 'TEK_02', card.id]).canThin).toBe(true)
      expect(canThinTechnique(card.id, [card.id]).canThin).toBe(true)
    }
  })

  it('cycles fallacy cards normally during rerollHand', () => {
    const rng = createRng(999)
    const res = rerollHand(
      ['TEK_01', 'FAL_01', 'TEK_02'],
      ['TEK_03', 'TEK_04', 'TEK_05'],
      [],
      3,
      rng,
      'Pagi'
    )
    expect(res.hand).toEqual(['TEK_03', 'TEK_04', 'TEK_05'])
    expect(res.discardPile).toContain('FAL_01')
  })

  it('FAL_01 Ad Hominem: increases Stress cost by +2 on played study card', () => {
    const baseRun = createMockRun({ hand: ['TEK_01', 'TEK_02', 'TEK_03'] })
    const fallacyRun = createMockRun({ hand: ['TEK_01', 'FAL_01', 'TEK_03'] })
    const tek01 = getTechniqueData('TEK_01')!

    const baseStats = calcEffectiveCardStats(tek01, baseRun, 'TSK-0101')
    const fallacyStats = calcEffectiveCardStats(tek01, fallacyRun, 'TSK-0101')
    expect(fallacyStats.stress).toBe(baseStats.stress + 2)
    expect(fallacyStats.status.stress).toBe('debuff')

    const baseRes = calculateTechniqueEffect(baseRun, 'TEK_01', 'TSK-0101', createRng(1))
    const fallacyRes = calculateTechniqueEffect(fallacyRun, 'TEK_01', 'TSK-0101', createRng(1))
    expect(fallacyRes.nextStress).toBe(baseRes.nextStress + 2)
  })

  it('FAL_02 Straw Man: reduces Understanding gain to 0 on played study card', () => {
    const baseRun = createMockRun({ hand: ['TEK_01', 'TEK_02', 'TEK_03'] })
    const fallacyRun = createMockRun({ hand: ['TEK_01', 'FAL_02', 'TEK_03'] })
    const tek01 = getTechniqueData('TEK_01')!

    const baseStats = calcEffectiveCardStats(tek01, baseRun, 'TSK-0101')
    const fallacyStats = calcEffectiveCardStats(tek01, fallacyRun, 'TSK-0101')
    expect(baseStats.understanding).toBeGreaterThan(0)
    expect(fallacyStats.understanding).toBe(0)
    expect(fallacyStats.status.understanding).toBe('debuff')

    const fallacyRes = calculateTechniqueEffect(fallacyRun, 'TEK_01', 'TSK-0101', createRng(1))
    expect(fallacyRes.extraUnderstanding).toBe(0)
  })

  it('FAL_03 Survivorship Bias: cuts Progress gain by 50% on played study card', () => {
    const baseRun = createMockRun({ hand: ['TEK_01', 'TEK_02', 'TEK_03'] })
    const fallacyRun = createMockRun({ hand: ['TEK_01', 'FAL_03', 'TEK_03'] })
    const tek01 = getTechniqueData('TEK_01')!

    const baseStats = calcEffectiveCardStats(tek01, baseRun, 'TSK-0101')
    const fallacyStats = calcEffectiveCardStats(tek01, fallacyRun, 'TSK-0101')
    expect(fallacyStats.progress).toBe(Math.floor(baseStats.progress * 0.5))
    expect(fallacyStats.status.progress).toBe('debuff')

    const baseRes = calculateTechniqueEffect(baseRun, 'TEK_01', 'TSK-0101', createRng(1))
    const fallacyRes = calculateTechniqueEffect(fallacyRun, 'TEK_01', 'TSK-0101', createRng(1))
    expect(fallacyRes.progressGain).toBe(Math.floor(baseRes.progressGain * 0.5))
  })

  it('FAL_04 Appeal to Authority: increases Energy cost by +2 Energy for other cards in hand', () => {
    const baseRun = createMockRun({ hand: ['TEK_01', 'TEK_02', 'TEK_03'] })
    const fallacyRun = createMockRun({ hand: ['TEK_01', 'FAL_04', 'TEK_03'] })
    const tek01 = getTechniqueData('TEK_01')!

    const baseEnergy = calcEffectiveCardEnergy(tek01, baseRun, 'TSK-0101')
    const fallacyEnergy = calcEffectiveCardEnergy(tek01, fallacyRun, 'TSK-0101')
    expect(fallacyEnergy).toBe(baseEnergy - 2) // -3 -> -5

    const fallacyStats = calcEffectiveCardStats(tek01, fallacyRun, 'TSK-0101')
    expect(fallacyStats.energy).toBe(baseEnergy - 2)
    expect(fallacyStats.status.energy).toBe('debuff')

    const baseRes = calculateTechniqueEffect(baseRun, 'TEK_01', 'TSK-0101', createRng(1))
    const fallacyRes = calculateTechniqueEffect(fallacyRun, 'TEK_01', 'TSK-0101', createRng(1))
    expect(fallacyRes.energyCost).toBe(baseRes.energyCost - 2)
  })

  it('FAL_05 False Dilemma: drains Joy by -2 on played study card', () => {
    const baseRun = createMockRun({ hand: ['TEK_01', 'TEK_02', 'TEK_03'] })
    const fallacyRun = createMockRun({ hand: ['TEK_01', 'FAL_05', 'TEK_03'] })
    const tek01 = getTechniqueData('TEK_01')!

    const baseStats = calcEffectiveCardStats(tek01, baseRun, 'TSK-0101')
    const fallacyStats = calcEffectiveCardStats(tek01, fallacyRun, 'TSK-0101')
    expect(fallacyStats.joy).toBe(baseStats.joy - 2)
    expect(fallacyStats.status.joy).toBe('debuff')

    const baseRes = calculateTechniqueEffect(baseRun, 'TEK_01', 'TSK-0101', createRng(1))
    const fallacyRes = calculateTechniqueEffect(fallacyRun, 'TEK_01', 'TSK-0101', createRng(1))
    expect(fallacyRes.nextJoy).toBe(baseRes.nextJoy - 2)
  })

  it('stacks multiple fallacy modifiers when 2 fallacy cards are held together in hand', () => {
    const mods = calcHandFallacyModifiers(['FAL_01', 'FAL_04', 'TEK_01'])
    expect(mods.extraStressCost).toBe(2)
    expect(mods.extraEnergyCost).toBe(2)
    expect(mods.hasAnyFallacy).toBe(true)
  })

  it('evaluates night fallacy inflow and adds fallacy card to deck and discardPile without duplicates', () => {
    const run = createMockRun({
      stats: { energy: 1, joy: 5, stress: 5 },
    })
    const { run: nextRun, addedFallacy } = evaluateNightFallacyInflow(
      run,
      run.activeTasks,
      { energy: 4, joy: 3, stress: 5 },
      false // begadang with energy <= 2 -> FAL_04
    )
    expect(addedFallacy?.id).toBe('FAL_04')
    expect(nextRun.deck).toContain('FAL_04')
    expect(nextRun.discardPile).toContain('FAL_04')

    // Adding same fallacy again does not duplicate
    const dupRun = addFallacyToDeck(nextRun, 'FAL_04')
    expect(dupRun.deck.filter((id) => id === 'FAL_04')).toHaveLength(1)
  })

  describe('Logical Fallacy Enforcement in applyTechniqueToRun (V1 & V2 Cards)', () => {
    it('guarantees FAL_02 Straw Man zeroes out understanding on V2 cards (e.g. TEK_43 Peer Teaching)', () => {
      const normalRun = createMockRun({
        hand: ['TEK_43', 'TEK_01', 'TEK_02'],
        courseUnderstanding: { 'Komunikasi Massa': 20 },
      })
      const fallacyRun = createMockRun({
        hand: ['TEK_43', 'FAL_02', 'TEK_02'],
        courseUnderstanding: { 'Komunikasi Massa': 20 },
      })

      const { nextRun: nextNormal } = applyTechniqueToRun(normalRun, 'TEK_43', 'TSK-0101')
      const { nextRun: nextFallacy } = applyTechniqueToRun(fallacyRun, 'TEK_43', 'TSK-0101')

      // Normal execution gains understanding
      expect(nextNormal.courseUnderstanding['Komunikasi Massa']).toBeGreaterThan(20)
      expect(nextNormal.actionHistory[0]?.deltaUnderstanding?.[0]?.delta).toBeGreaterThan(0)

      // Fallacy execution with Straw Man in hand gains 0 understanding
      expect(nextFallacy.courseUnderstanding['Komunikasi Massa']).toBe(20)
      expect(nextFallacy.actionHistory[0]?.deltaUnderstanding ?? []).toHaveLength(0)
      expect(nextFallacy.pendingFloatingAlerts?.some((a) => a.text.includes('Straw Man'))).toBe(true)
    })

    it('guarantees FAL_02 Straw Man zeroes out understanding on V2 choice cards (e.g. TEK_58 Deliberate Practice)', () => {
      const normalRun = createMockRun({
        hand: ['TEK_58', 'TEK_01', 'TEK_02'],
        courseUnderstanding: { 'Komunikasi Massa': 75 },
      })
      const fallacyRun = createMockRun({
        hand: ['TEK_58', 'FAL_02', 'TEK_02'],
        courseUnderstanding: { 'Komunikasi Massa': 75 },
      })

      const { nextRun: nextNormal } = applyTechniqueToRun(normalRun, 'TEK_58', 'TSK-0101')
      const { nextRun: nextFallacy } = applyTechniqueToRun(fallacyRun, 'TEK_58', 'TSK-0101')

      expect(nextNormal.courseUnderstanding['Komunikasi Massa']).toBeGreaterThan(75)
      expect(nextFallacy.courseUnderstanding['Komunikasi Massa']).toBe(75)
      expect(nextFallacy.actionHistory[0]?.deltaUnderstanding ?? []).toHaveLength(0)
      expect(nextFallacy.pendingFloatingAlerts?.some((a) => a.text.includes('Straw Man'))).toBe(true)
    })

    it('guarantees FAL_01 Ad Hominem adds +2 Stress when playing V2 cards', () => {
      const normalRun = createMockRun({
        hand: ['TEK_42', 'TEK_01', 'TEK_02'],
        stats: { energy: 8, joy: 5, stress: 3 },
      })
      const fallacyRun = createMockRun({
        hand: ['TEK_42', 'FAL_01', 'TEK_02'],
        stats: { energy: 8, joy: 5, stress: 3 },
      })

      const { nextRun: nextNormal } = applyTechniqueToRun(normalRun, 'TEK_42', 'TSK-0101')
      const { nextRun: nextFallacy } = applyTechniqueToRun(fallacyRun, 'TEK_42', 'TSK-0101')

      expect(nextFallacy.stats.stress).toBe(nextNormal.stats.stress + 2)
      expect(nextFallacy.pendingFloatingAlerts?.some((a) => a.text.includes('Ad Hominem'))).toBe(true)
    })

    it('guarantees FAL_03 Survivorship Bias halves progress on V2 cards', () => {
      const normalRun = createMockRun({
        hand: ['TEK_51', 'TEK_01', 'TEK_02'],
      })
      const fallacyRun = createMockRun({
        hand: ['TEK_51', 'FAL_03', 'TEK_02'],
      })

      const { nextRun: nextNormal } = applyTechniqueToRun(normalRun, 'TEK_51', 'TSK-0101')
      const { nextRun: nextFallacy } = applyTechniqueToRun(fallacyRun, 'TEK_51', 'TSK-0101')

      const normalProgDelta = nextNormal.actionHistory[0]?.deltaProgress?.[0]?.delta ?? 0
      const fallacyProgDelta = nextFallacy.actionHistory[0]?.deltaProgress?.[0]?.delta ?? 0
      expect(fallacyProgDelta).toBe(Math.floor(normalProgDelta * 0.5))
      expect(nextFallacy.pendingFloatingAlerts?.some((a) => a.text.includes('Survivorship Bias'))).toBe(true)
    })

    it('guarantees FAL_04 Appeal to Authority penalizes energy by +2 on V2 cards', () => {
      const normalRun = createMockRun({
        hand: ['TEK_43', 'TEK_01', 'TEK_02'],
        stats: { energy: 8, joy: 5, stress: 3 },
      })
      const fallacyRun = createMockRun({
        hand: ['TEK_43', 'FAL_04', 'TEK_02'],
        stats: { energy: 8, joy: 5, stress: 3 },
      })

      const { nextRun: nextNormal } = applyTechniqueToRun(normalRun, 'TEK_43', 'TSK-0101')
      const { nextRun: nextFallacy } = applyTechniqueToRun(fallacyRun, 'TEK_43', 'TSK-0101')

      expect(nextFallacy.stats.energy).toBe(nextNormal.stats.energy - 2)
      expect(nextFallacy.pendingFloatingAlerts?.some((a) => a.text.includes('Appeal to Authority'))).toBe(true)
    })

    it('guarantees FAL_05 False Dilemma drains Joy by -2 on V2 cards', () => {
      const normalRun = createMockRun({
        hand: ['TEK_43', 'TEK_01', 'TEK_02'],
        stats: { energy: 8, joy: 5, stress: 3 },
      })
      const fallacyRun = createMockRun({
        hand: ['TEK_43', 'FAL_05', 'TEK_02'],
        stats: { energy: 8, joy: 5, stress: 3 },
      })

      const { nextRun: nextNormal } = applyTechniqueToRun(normalRun, 'TEK_43', 'TSK-0101')
      const { nextRun: nextFallacy } = applyTechniqueToRun(fallacyRun, 'TEK_43', 'TSK-0101')

      expect(nextFallacy.stats.joy).toBe(nextNormal.stats.joy - 2)
      expect(nextFallacy.pendingFloatingAlerts?.some((a) => a.text.includes('False Dilemma'))).toBe(true)
    })
  })
})
