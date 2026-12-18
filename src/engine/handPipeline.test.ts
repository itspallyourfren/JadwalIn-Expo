// src/engine/handPipeline.test.ts - Tests for Hand Pipeline, Locks, and Hand Sizing
import { describe, it, expect } from 'vitest'
import {
  calcHandSize,
  getHandLock,
  resolvePhaseHand,
  resolveRerollHand,
} from './handPipeline'
import { createRng } from './rng'
import type { ActiveRunState, CharacterId, Phase, TechniqueId } from '../data/types'

function makeMockRun(overrides?: Partial<ActiveRunState>): ActiveRunState {
  return {
    seed: 12345,
    rngState: 12345,
    gameState: 'STATE_ACTION_SELECT',
    characterId: 'CHR-01',
    cycle: 1,
    phase: 'Pagi',
    stats: { energy: 7, joy: 5, stress: 2 },
    activeTasks: [],
    pinnedTaskIds: [],
    courseUnderstanding: {},
    deck: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04', 'TEK_05', 'TEK_06', 'TEK_07'],
    drawPile: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04'],
    hand: ['TEK_05', 'TEK_06', 'TEK_07'],
    discardPile: [],
    exhaustPile: [],
    longTermMemoryPile: [],
    rerollsLeft: 2,
    thinningUsed: false,
    absenceCount: 0,
    burnoutStreak: 0,
    apathyStreak: 0,
    activeConditions: [],
    selectedTaskId: null,
    lectureActive: false,
    pendingEventId: null,
    actionHistory: [],
    finalEndingId: null,
    finalGpa: 0,
    finalScore: 0,
    reservedHandCards: [],
    pendingHandMods: null,
    deferredReturnCards: [],
    ...overrides,
  }
}

describe('calcHandSize canonical formula', () => {
  it('respects base character hands (Normal 3, Nirmala Pagi 2, Fabian Pagi 4)', () => {
    expect(calcHandSize('CHR-01', 'Pagi', makeMockRun({ characterId: 'CHR-01', phase: 'Pagi' }))).toBe(3)
    expect(calcHandSize('CHR-02', 'Pagi', makeMockRun({ characterId: 'CHR-02', phase: 'Pagi' }))).toBe(2)
    expect(calcHandSize('CHR-02', 'Siang', makeMockRun({ characterId: 'CHR-02', phase: 'Siang' }))).toBe(3)
    expect(calcHandSize('CHR-04', 'Pagi', makeMockRun({ characterId: 'CHR-04', phase: 'Pagi' }))).toBe(4)
    expect(calcHandSize('CHR-04', 'Siang', makeMockRun({ characterId: 'CHR-04', phase: 'Siang' }))).toBe(3)
  })

  it('hard overrides: Code Blue = 0, Court = 5, Studio = 5, Pia Malam = 0', () => {
    const codeBlueRun = makeMockRun({ characterId: 'CHR-08', isCodeBlue: true })
    expect(calcHandSize('CHR-08', 'Siang', codeBlueRun)).toBe(0)

    const courtRun = makeMockRun({ characterId: 'CHR-09', isTheCourt: true })
    expect(calcHandSize('CHR-09', 'Malam', courtRun)).toBe(5)

    const studioRun = makeMockRun({ characterId: 'CHR-11', isStudioCharrette: true })
    expect(calcHandSize('CHR-11', 'Siang', studioRun)).toBe(5)

    const piaMalamRun = makeMockRun({
      characterId: 'CHR-12',
      phase: 'Malam',
      piaActiveReaction: 'fractional_crystallization',
    })
    expect(calcHandSize('CHR-12', 'Malam', piaMalamRun)).toBe(0)
  })

  it('cap restrictions: Drafting Fatigue (2), Hydroxide (2), Error Log (1 or 2 for Rendra)', () => {
    const fatigueRun = makeMockRun({
      characterId: 'CHR-11',
      activeConditions: [{ key: 'drafting_fatigue', name: 'Drafting Fatigue', durationTurns: 2 }],
    })
    expect(calcHandSize('CHR-11', 'Siang', fatigueRun)).toBe(2)

    const hydroxideRun = makeMockRun({
      characterId: 'CHR-12',
      piaActiveReaction: 'hydroxide_flocculation',
    })
    expect(calcHandSize('CHR-12', 'Pagi', hydroxideRun)).toBe(2)
    expect(calcHandSize('CHR-12', 'Siang', hydroxideRun)).toBe(3)

    // Error Log focusCap (cap 1 for standard, cap 2 for Rendra)
    const errorLogStandard = makeMockRun({
      characterId: 'CHR-01',
      pendingHandMods: { focusCap: 1, expiresInPhases: 1 },
    })
    expect(calcHandSize('CHR-01', 'Siang', errorLogStandard)).toBe(1)

    const errorLogRendra = makeMockRun({
      characterId: 'CHR-09',
      pendingHandMods: { focusCap: 1, expiresInPhases: 1 },
    })
    expect(calcHandSize('CHR-09', 'Siang', errorLogRendra)).toBe(2)
  })

  it('Exercise Snack +1 bonus (disabled for Bhumi CHR-07)', () => {
    const snackStandard = makeMockRun({
      characterId: 'CHR-01',
      pendingHandMods: { handSizeBonus: 1, expiresInPhases: 1 },
    })
    expect(calcHandSize('CHR-01', 'Siang', snackStandard)).toBe(4)

    const snackBhumi = makeMockRun({
      characterId: 'CHR-07',
      pendingHandMods: { handSizeBonus: 1, expiresInPhases: 1 },
    })
    expect(calcHandSize('CHR-07', 'Siang', snackBhumi)).toBe(3)
  })

  it('Cap restriction wins over Exercise Snack bonus', () => {
    const fatigueWithSnack = makeMockRun({
      characterId: 'CHR-11',
      activeConditions: [{ key: 'drafting_fatigue', name: 'Drafting Fatigue', durationTurns: 2 }],
      pendingHandMods: { handSizeBonus: 1, expiresInPhases: 1 },
    })
    expect(calcHandSize('CHR-11', 'Siang', fatigueWithSnack)).toBe(2)
  })
})

describe('getHandLock', () => {
  it('detects studio, court, code blue, pia night locks', () => {
    expect(getHandLock(makeMockRun())).toBeNull()
    expect(getHandLock(makeMockRun({ characterId: 'CHR-11', isStudioCharrette: true }))).toBe('STUDIO_CHARRETTE')
    expect(getHandLock(makeMockRun({ characterId: 'CHR-09', isTheCourt: true }))).toBe('THE_COURT')
    expect(getHandLock(makeMockRun({ characterId: 'CHR-08', isCodeBlue: true }))).toBe('CODE_BLUE')
    expect(
      getHandLock(
        makeMockRun({
          characterId: 'CHR-12',
          phase: 'Malam',
          piaActiveReaction: 'fractional_crystallization',
        })
      )
    ).toBe('PIA_NIGHT')
  })
})

describe('resolvePhaseHand and resolveRerollHand', () => {
  it('draws correct hand size and reserves guaranteed cards', () => {
    const rng = createRng(42)
    const run = makeMockRun({
      drawPile: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04'],
      discardPile: ['TEK_05', 'TEK_06'],
      pendingHandMods: { reservedStudyCard: true, expiresInPhases: 1 },
    })

    const res = resolvePhaseHand(run, false, rng)
    expect(res.run.hand.length).toBe(3)
    // Reserved card is populated in reservedHandCards
    expect(res.run.reservedHandCards?.length).toBeGreaterThan(0)
    // Pending mods expiresInPhases reduced
    expect(res.run.pendingHandMods).toBeNull()
  })

  it('preserves reservedHandCards during reroll', () => {
    const rng = createRng(42)
    const initialRun = makeMockRun({
      hand: ['TEK_01', 'TEK_02', 'TEK_03'],
      drawPile: ['TEK_04', 'TEK_05'],
      discardPile: ['TEK_06', 'TEK_07'],
      reservedHandCards: ['TEK_01'],
      rerollsLeft: 2,
    })

    const res = resolveRerollHand(initialRun, rng)
    expect(res.run.hand.includes('TEK_01')).toBe(true)
    expect(res.run.rerollsLeft).toBe(1)
  })

  it('grants free rerolls from pendingHandMods without depleting base quota prematurely', () => {
    const rng = createRng(42)
    const run = makeMockRun({
      rerollsLeft: 2,
      pendingHandMods: { freeRerolls: 1, expiresInPhases: 1 },
    })
    const res = resolvePhaseHand(run, false, rng)
    // free reroll added
    expect(res.run.rerollsLeft).toBe(3)
  })
})
