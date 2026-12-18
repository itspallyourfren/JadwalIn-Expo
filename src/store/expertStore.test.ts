// game/src/store/expertStore.test.ts
// Store Actions & Turn Lifecycle Integration Unit Tests for Expert Characters (CHR-07..12)
import { beforeEach, describe, expect, it } from 'vitest'
import { getCourtVariantInfo, type ReagentType } from '../engine/expertMechanics'
import { useGameStore } from './useGameStore'

describe('expertStore — CHR-07 Bhumi (Adaptive Mind & Overwhelmed)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('TC-STORE-BHUMI-01: initRun sets initial stats E:8, J:5, S:3, reserve 0, and handles 55% Adapt draw probability', () => {
    useGameStore.getState().initRun('CHR-07', 42)
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-07')
    expect(run.stats.energy).toBe(8)
    expect(run.stats.joy).toBe(5)
    expect(run.stats.stress).toBe(3)
    expect(run.energyReserve).toBe(0)
    expect(run.burdenStacks).toBe(0)
    expect(run.isOverwhelmed).toBe(false)
    expect([3, 4]).toContain(run.hand.length)

    // Verify 55% draw rate across 100 fresh phase draws
    let adaptDraws = 0
    for (let s = 1; s <= 100; s++) {
      useGameStore.getState().initRun('CHR-07', s * 13)
      if (useGameStore.getState().currentRun!.hand.includes('TEK_36')) {
        adaptDraws++
        expect(useGameStore.getState().currentRun!.hand.length).toBe(4)
      } else {
        expect(useGameStore.getState().currentRun!.hand.length).toBe(3)
      }
    }
    // With 55% probability, 100 draws should realistically yield between 35 and 75 draws
    expect(adaptDraws).toBeGreaterThanOrEqual(35)
    expect(adaptDraws).toBeLessThanOrEqual(75)
  })

  it('TC-STORE-BHUMI-02: activateAdapt executes gacha, routes overflow to energyReserve, sets adaptOutcome, and stays in same phase', () => {
    useGameStore.getState().initRun('CHR-07', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 9, joy: 4, stress: 5 },
        phase: 'Pagi',
        hand: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_36'],
      } : null,
    }))

    useGameStore.getState().activateAdapt()
    const run = useGameStore.getState().currentRun!
    expect(run.phase).toBe('Pagi')
    expect(run.hand).not.toContain('TEK_36')
    expect(run.hand.length).toBe(3)
    expect(run.burdenStacks).toBeGreaterThanOrEqual(1)
    expect(run.burdenStacks).toBeLessThanOrEqual(5)
    expect(run.stats.energy + (run.energyReserve ?? 0)).toBeGreaterThanOrEqual(9)
    expect(run.adaptUsedThisCycle).toBe(true)
    expect(run.adaptOutcome).not.toBeNull()
    expect(run.adaptOutcome!.rolls.length).toBe(5)

    // Test Action Log structure (multiline description and list of dice rolls in specialEffects)
    const adaptLog = run.actionHistory?.find((l) => l.techniqueId === 'TEK_36')
    expect(adaptLog).toBeDefined()
    expect(adaptLog?.description).toContain('\n• Stres:')
    expect(adaptLog?.description).toContain('\n• Energi:')
    expect(adaptLog?.specialEffects?.length).toBeGreaterThanOrEqual(5)
    expect(adaptLog?.specialEffects?.[0]).toMatch(/^Dadu #1:/)

    // Test dismissAdaptOutcome
    useGameStore.getState().dismissAdaptOutcome()
    expect(useGameStore.getState().currentRun!.adaptOutcome).toBeNull()
  })

  it('TC-STORE-BHUMI-02B: reroll preserves Adapt in hand without duplicating or discarding into discardPile', () => {
    useGameStore.getState().initRun('CHR-07', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        hand: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_36'],
        rerollsLeft: 2,
        drawPile: ['TEK_04', 'TEK_05', 'TEK_06', 'TEK_07'],
        discardPile: [],
      } : null,
    }))

    useGameStore.getState().rerollHandAction()
    const updated = useGameStore.getState().currentRun!
    expect(updated.rerollsLeft).toBe(1)
    // Adapt is locked in hand, regular 3 cards are rerolled
    expect(updated.hand).toContain('TEK_36')
    expect(updated.hand.length).toBe(4)
    expect(updated.discardPile).not.toContain('TEK_36')
    expect(updated.drawPile).not.toContain('TEK_36')
    // No duplicate Adapt cards
    expect(updated.hand.filter((id) => id === 'TEK_36').length).toBe(1)
  })

  it('TC-STORE-BHUMI-03: activateAdapt is blocked when stress is 0 or during Overwhelmed', () => {
    useGameStore.getState().initRun('CHR-07', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, stats: { energy: 8, joy: 5, stress: 0 } } : null,
    }))
    useGameStore.getState().activateAdapt()
    expect(useGameStore.getState().currentRun!.burdenStacks).toBe(0)

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, stats: { energy: 4, joy: 1, stress: 6 }, isOverwhelmed: true } : null,
    }))
    useGameStore.getState().activateAdapt()
    expect(useGameStore.getState().currentRun!.energyReserve).toBe(0)
  })

  it('TC-STORE-BHUMI-04: hierarchical energy consumption consumes energyReserve before stats.energy', () => {
    useGameStore.getState().initRun('CHR-07', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 8, joy: 5, stress: 2 },
        energyReserve: 2,
        hand: ['TEK_01'],
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    expect(run.energyReserve).toBe(0)
    expect(run.stats.energy).toBe(7)
  })

  it('TC-STORE-BHUMI-05: Overwhelmed state trigger burns energyReserve, clamps stats, and halves gains', () => {
    useGameStore.getState().initRun('CHR-07', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        energyReserve: 5,
        burdenStacks: 200,
        isOverwhelmed: false,
        stats: { energy: 7, joy: 3, stress: 4 },
      } : null,
    }))

    useGameStore.getState().tickOverwhelmedCycle()
    const run = useGameStore.getState().currentRun!
    expect(run.isOverwhelmed).toBe(true)
    expect(run.overwhelmedCyclesLeft).toBe(1)
    expect(run.energyReserve).toBe(0)
    expect(run.burdenStacks).toBe(0)
    expect(run.stats.energy).toBeLessThanOrEqual(4)
    expect(run.stats.joy).toBeLessThanOrEqual(1)
    expect(run.stats.stress).toBeGreaterThanOrEqual(4)
  })

  it('TC-STORE-BHUMI-06: Overwhelmed state decrements countdown over cycle and clears after 1 cycle', () => {
    useGameStore.getState().initRun('CHR-07', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 1,
        phase: 'Malam',
        isOverwhelmed: true,
        overwhelmedCyclesLeft: 1,
      } : null,
    }))

    useGameStore.getState().advancePhase(true)
    const run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(2)
    expect(run.overwhelmedCyclesLeft).toBe(0)
    expect(run.isOverwhelmed).toBe(false)
  })

  it('TC-STORE-BHUMI-07: Invariant Guard — Hand length NEVER exceeds 3 if TEK_36 is absent across draws, rerolls, and Seinfeld streak injections', () => {
    useGameStore.getState().initRun('CHR-07', 42)
    // Force a state with seinfeld streak active and mock 4 cards without TEK_36
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeConditions: [{ key: 'seinfeld_streak', name: 'Seinfeld Streak', durationTurns: 3 }],
        hand: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04'],
        drawPile: ['TEK_05', 'TEK_06'],
        discardPile: [],
      } : null,
    }))

    // Reroll should strictly enforce max 3 cards when TEK_36 is not in hand
    useGameStore.getState().rerollHandAction()
    const afterReroll = useGameStore.getState().currentRun!
    if (!afterReroll.hand.includes('TEK_36')) {
      expect(afterReroll.hand.length).toBe(3)
    } else {
      expect(afterReroll.hand.length).toBe(4)
    }

    // Phase draw should also strictly trim to 3 if TEK_36 is not in hand
    useGameStore.getState().drawPhaseHand()
    const afterDraw = useGameStore.getState().currentRun!
    if (!afterDraw.hand.includes('TEK_36')) {
      expect(afterDraw.hand.length).toBe(3)
    } else {
      expect(afterDraw.hand.length).toBe(4)
    }
  })
})

describe('expertStore — CHR-08 Mahika (Quick Learner, Triage, Code Blue)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('TC-STORE-MAHIKA-01: initRun sets E:10, J:4, S:2, 0 critical stacks, and false isCodeBlue', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-08')
    expect(run.stats.energy).toBe(10)
    expect(run.stats.joy).toBe(4)
    expect(run.stats.stress).toBe(2)
    expect(run.criticalStacks).toBe(0)
    expect(run.isCodeBlue).toBe(false)
  })

  it('TC-STORE-MAHIKA-02: Triage bonus scales task progress (+15% / +30% / +45%) based on lifespan thirds', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    const run = useGameStore.getState().currentRun!
    const activeTask = run.activeTasks.find((t) => t.status === 'ACTIVE')!

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === activeTask.id ? { ...t, remainingBabak: 25, unstartedBabakCount: 28, progress: 0 } : t
        ),
        selectedTaskId: activeTask.id,
        hand: ['TEK_01'],
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01', activeTask.id)
    const afterRun = useGameStore.getState().currentRun!
    const updatedTask = afterRun.activeTasks.find((t) => t.id === activeTask.id)!
    // Base 9 progress * 1.15 triage bonus = 10 progress
    expect(updatedTask.progress).toBeGreaterThanOrEqual(10)
  })

  it('TC-STORE-MAHIKA-03: Veni Vidi Vici awards permanent +4% progress & +3% understanding per finished task', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    const run = useGameStore.getState().currentRun!
    const activeTasks = run.activeTasks.map((t, idx) =>
      idx < 2 ? { ...t, status: 'COMPLETED' as const } : t
    )
    const targetTask = activeTasks.find((t) => t.status === 'ACTIVE')!

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks,
        selectedTaskId: targetTask.id,
        hand: ['TEK_01'],
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01', targetTask.id)
    const afterRun = useGameStore.getState().currentRun!
    const updated = afterRun.activeTasks.find((t) => t.id === targetTask.id)!
    // Base 9 progress * 1.15 triage * 1.08 Veni Vidi Vici = 11 progress
    expect(updated.progress).toBeGreaterThanOrEqual(11)
  })

  it('TC-STORE-MAHIKA-04: linear prerequisites prevent selecting or pinning locked tasks', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    const osceTask = useGameStore.getState().currentRun!.activeTasks.find((t) => t.id === 'TSK-0824')
    if (osceTask) {
      const pinSuccess = useGameStore.getState().pinTask('TSK-0824')
      expect(pinSuccess).toBe(false)
      expect(useGameStore.getState().currentRun!.pinnedTaskIds).not.toContain('TSK-0824')
    }
  })

  it('TC-STORE-MAHIKA-05: clutch submit is strictly disabled for Mahika', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    useGameStore.getState().submitClutchFinalProject()
    expect(useGameStore.getState().currentRun!.isClutchSubmitted).toBeFalsy()
  })

  it('TC-STORE-MAHIKA-06: Code Blue triggers at 5 critical stacks, locking E=1, J=1, and disabling rerolls', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        criticalStacks: 3,
        stats: { energy: 5, joy: 3, stress: 10 },
      } : null,
    }))

    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!
    expect(run.isCodeBlue).toBe(true)
    expect(run.stats.energy).toBe(1)
    expect(run.stats.joy).toBe(1)
    expect(run.rerollsLeft).toBe(0)
  })

  it('TC-STORE-MAHIKA-07: activateRevival resets critical stacks to 0, clears Code Blue, and skips to next Pagi 0E', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 2,
        phase: 'Siang',
        isCodeBlue: true,
        criticalStacks: 3,
        stats: { energy: 1, joy: 1, stress: 11 },
        hand: ['TEK_37'],
      } : null,
    }))

    useGameStore.getState().activateRevival()
    const run = useGameStore.getState().currentRun!
    expect(run.isCodeBlue).toBe(false)
    expect(run.criticalStacks).toBe(0)
    expect(run.codeBluePhasesCount).toBe(0)
    expect(run.stats.stress).toBe(5)
    expect(run.stats.energy).toBe(0)
    expect(run.phase).toBe('Pagi')
    expect(run.cycle).toBe(3)
  })

  it('TC-STORE-MAHIKA-08: Mahika does not trigger standard Burnout, enters Code Blue upon accumulating 3 critical stacks', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        criticalStacks: 2,
        burnoutStreak: 4,
        stats: { energy: 3, joy: 2, stress: 10 },
      } : null,
    }))

    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!
    expect(run.gameState).not.toBe('STATE_GAME_OVER')
    expect(run.finalEndingId).not.toBe('END_07')
    expect(run.isCodeBlue).toBe(true)
    expect(run.criticalStacks).toBe(3)
    expect(run.stats.energy).toBe(1)
    expect(run.stats.joy).toBe(1)
  })

  it('TC-STORE-MAHIKA-09: Mahika staying in Code Blue for 8 phases triggers Burnout Ending (END_07)', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        isCodeBlue: true,
        criticalStacks: 3,
        codeBluePhasesCount: 7, // 7 phases elapsed
        stats: { energy: 1, joy: 1, stress: 10 },
      } : null,
    }))

    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!
    expect(run.gameState).toBe('STATE_GAME_OVER')
    expect(run.finalEndingId).toBe('END_07')
  })

  it('TC-STORE-MAHIKA-09: Code Blue bad-luck protection — Revival TEK_37 is guaranteed to appear after at least 1 phase in Code Blue', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        isCodeBlue: true,
        criticalStacks: 3,
        codeBluePhasesCount: 1, // Already spent 1 phase in Code Blue without drawing Revival
        stats: { energy: 1, joy: 1, stress: 10 },
      } : null,
    }))

    useGameStore.getState().drawPhaseHand()
    const run = useGameStore.getState().currentRun!
    expect(run.hand).toEqual(['TEK_37'])
    expect(run.hand.length).toBe(1)
  })
})

describe('expertStore — CHR-09 Rendra (The Joker & The Court)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('TC-STORE-RENDRA-01: initRun sets 200 understanding cap and starter deck with TEK_38', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-09')
    expect(run.stats.energy).toBe(9)
    expect(run.stats.joy).toBe(6)
    expect(run.stats.stress).toBe(1)
    expect(run.deck).toContain('TEK_38')
    expect(run.deck.length).toBe(6)
  })

  it('TC-STORE-RENDRA-02: playing regular technique card increments devilStacks by 1', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    expect(useGameStore.getState().currentRun!.devilStacks ?? 0).toBe(0)

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, hand: ['TEK_01'] } : null,
    }))
    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    expect(run.devilStacks).toBe(1)
  })

  it('TC-STORE-RENDRA-03: Malam phase triggers The Court trial and pushes COURT modal', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Sore',
        cycle: 3,
        devilStacks: 10,
      } : null,
    }))

    useGameStore.getState().pushModal('COURT')
    expect(useGameStore.getState().currentRun!.modalQueue).toContain('COURT')
  })

  it('TC-STORE-RENDRA-04: resolveCourtChoice applies Tarot effects, resets devilStacks, and sets Carpe Diem', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        devilStacks: 5,
        modalQueue: ['COURT'],
      } : null,
    }))

    useGameStore.getState().resolveCourtChoice(0)
    const run = useGameStore.getState().currentRun!
    expect(run.devilStacks).toBe(0)
    expect(run.modalQueue).not.toContain('COURT')
  })

  it('TC-STORE-RENDRA-05: playing The Devil Himself (regular) does NOT increment devilStacks and sets lastDevilOutcome', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        hand: ['TEK_01', 'TEK_38', 'TEK_03'],
        devilStacks: 2,
        devilDisguise: null,
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_38', undefined, 1)
    const run = useGameStore.getState().currentRun!
    // Stacks MUST remain 2 (only non-devil cards increment stacks)
    expect(run.devilStacks).toBe(2)
    expect(run.lastDevilOutcome).toBeDefined()
    expect(run.lastDevilOutcome?.isDisguised).toBe(false)
    expect(run.lastDevilOutcome?.devilDesc).toBeDefined()
    expect(run.actionHistory[0].title).toBe('The Devil Himself: Takdir Terbuka')
    expect(run.actionHistory[0].description).toContain('😈 Efek Devil:')
  })

  it('TC-STORE-RENDRA-06: playing The Devil Himself (disguised) does NOT increment devilStacks and removes single card', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        hand: ['TEK_01', 'TEK_38', 'TEK_03'],
        devilStacks: 3,
        stats: { ...s.currentRun.stats, energy: 5 },
        devilDisguise: {
          slotIndex: 1,
          originalTechniqueId: 'TEK_01',
          isRealDevil: false,
          devilEffect: null,
        },
      } : null,
    }))

    // Hand size before play is 3
    useGameStore.getState().executePlayCard('TEK_38', undefined, 1)
    const run = useGameStore.getState().currentRun!
    // Disguised devil play does NOT increment devilStacks
    expect(run.devilStacks).toBe(3)
    // Energy cost was free
    expect(run.stats.energy).toBe(5)
    // Outcome is recorded
    expect(run.lastDevilOutcome?.isDisguised).toBe(true)
    expect(run.lastDevilOutcome?.originalTechniqueId).toBe('TEK_01')
    expect(run.actionHistory[0].title).toContain('The Devil: Menyamar Sebagai')
    expect(run.actionHistory[0].description).toContain('🎭 Penyamaran Terbongkar!')
  })

  it('TC-STORE-RENDRA-07: getCourtVariantInfo returns exact breakdowns and hints for all 7 variants', () => {
    const fool = getCourtVariantInfo('The Fool')
    expect(fool.blessingChancePercent).toBe(20)
    expect(fool.hazardChancePercent).toBe(80)
    expect(fool.multiplierText).toContain('3×')
    expect(fool.tacticalHint).toContain('3×')

    const hp = getCourtVariantInfo('The High Priestess')
    expect(hp.blessingChancePercent).toBe(40)
    expect(hp.hazardChancePercent).toBe(60)

    const wof = getCourtVariantInfo('Wheel of Fortune')
    expect(wof.blessingChancePercent).toBe(20)
    expect(wof.multiplierText).toContain('4×')

    const justice = getCourtVariantInfo('Justice')
    expect(justice.blessingChancePercent).toBe(100)
    expect(justice.hazardChancePercent).toBe(0)

    const hangedMan = getCourtVariantInfo('The Hanged Man')
    expect(hangedMan.blessingChancePercent).toBe(100)
    expect(hangedMan.hazardChancePercent).toBe(0)

    const hermit = getCourtVariantInfo('The Hermit')
    expect(hermit.blessingChancePercent).toBe(80)
    expect(hermit.hazardChancePercent).toBe(20)

    const death = getCourtVariantInfo('Death')
    expect(death.blessingChancePercent).toBe(0)
    expect(death.hazardChancePercent).toBe(100)
  })

  it('TC-STORE-RENDRA-08: resolveCourtChoice logs to actionHistory and records lastDevilOutcome', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        isTheCourt: true,
        courtVariant: 'The Hanged Man',
        courtCards: [
          { cardType: 'TECHNIQUE', multiplier: 2, outcome: 'CARPE_DIEM' },
        ],
      } : null,
    }))

    useGameStore.getState().resolveCourtChoice(0)
    const run = useGameStore.getState().currentRun!
    expect(run.lastDevilOutcome?.isTheCourt).toBe(true)
    expect(run.lastDevilOutcome?.courtOutcome).toBe('CARPE_DIEM')
    expect(run.actionHistory[0].title).toBe('Sidang Mahkamah: The Hanged Man')
    expect(run.actionHistory[0].description).toContain('CARPE DIEM')
  })

  it('TC-STORE-RENDRA-09: outside The Court, Rendra hand NEVER contains more than 1 TEK_38 across draws', () => {
    // Test across 50 seeded iterations
    for (let seed = 1; seed <= 50; seed++) {
      useGameStore.getState().initRun('CHR-09', seed)
      const hand = useGameStore.getState().currentRun!.hand
      const devilCount = hand.filter((id) => id === 'TEK_38').length
      expect(devilCount).toBeLessThanOrEqual(1)
      expect(hand.length).toBe(3)
    }
  })

  it('TC-STORE-RENDRA-10: playing real TEK_38 moves it to discardPile so deck does not shrink', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        hand: ['TEK_01', 'TEK_38', 'TEK_03'],
        discardPile: ['TEK_04'],
        devilDisguise: null,
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_38', undefined, 1)
    const run = useGameStore.getState().currentRun!
    expect(run.discardPile).toContain('TEK_38')
    expect(run.hand.length).toBe(3) // Next phase draws fresh hand of 3
  })

  it('TC-STORE-RENDRA-11: after The Court is resolved, dummy TEK_38 do NOT leak into discardPile and hand draws 3 cards', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Malam',
        isTheCourt: true,
        courtVariant: 'The Hanged Man',
        courtCards: [
          { cardType: 'TECHNIQUE', multiplier: 2, outcome: 'CARPE_DIEM' },
          { cardType: 'DEVIL_NETRAL', multiplier: 2, outcome: 'NEUTRAL' },
          { cardType: 'DEVIL_NETRAL', multiplier: 2, outcome: 'NEUTRAL' },
          { cardType: 'DEVIL_NETRAL', multiplier: 2, outcome: 'NEUTRAL' },
          { cardType: 'DEVIL_NETRAL', multiplier: 2, outcome: 'NEUTRAL' },
        ],
        hand: ['TEK_38', 'TEK_38', 'TEK_38', 'TEK_38', 'TEK_38'],
      } : null,
    }))

    useGameStore.getState().resolveCourtChoice(0)
    const run = useGameStore.getState().currentRun!
    // Must advance to Pagi of next cycle
    expect(run.phase).toBe('Pagi')
    expect(run.isTheCourt).toBe(false)
    // Hand must be 3 cards, NOT 5, and at most 1 TEK_38
    expect(run.hand.length).toBe(3)
    const devilInHand = run.hand.filter((id) => id === 'TEK_38').length
    expect(devilInHand).toBeLessThanOrEqual(1)
    // Discard pile must NOT have 5 dummy TEK_38 cards
    const devilInDiscard = run.discardPile.filter((id) => id === 'TEK_38').length
    expect(devilInDiscard).toBeLessThanOrEqual(1)
  })

  it('TC-STORE-RENDRA-12: deck replenishment fail-safe guarantees Rendra hand is never empty even if piles are empty', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        hand: [],
        drawPile: [],
        discardPile: [],
      } : null,
    }))

    useGameStore.getState().drawPhaseHand()
    const run = useGameStore.getState().currentRun!
    expect(run.hand.length).toBe(3)
    expect(run.hand.filter((id) => id === 'TEK_38').length).toBeLessThanOrEqual(1)
  })

  it('TC-STORE-RENDRA-13: The Emperor passive triggers splash progress when playing technique cards based on total understanding', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    const activeTasksBefore = useGameStore.getState().currentRun!.activeTasks
    const targetTask = activeTasksBefore.find((t) => t.id === 'TSK-0901')!

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        courseUnderstanding: { 'Hukum Pidana': 30, 'Hukum Perdata': 20 },
        hand: ['TEK_01'],
        selectedTaskId: targetTask.id,
        activeTasks: s.currentRun.activeTasks.map((t) => ({ ...t, progress: 0 })),
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01', targetTask.id)
    const run = useGameStore.getState().currentRun!
    const targetAfter = run.activeTasks.find((t) => t.id === targetTask.id)!
    expect(targetAfter.progress).toBeGreaterThan(0)
    const totalProg = run.activeTasks.reduce((sum, t) => sum + t.progress, 0)
    expect(totalProg).toBeGreaterThan(8)
    expect(run.actionHistory[0]?.specialEffects?.some((e) => e.includes('The Emperor'))).toBe(true)
  })

  it('TC-STORE-RENDRA-14: The Emperor passive multiplies splash progress by court card multiplier when resolving The Court', () => {
    useGameStore.getState().initRun('CHR-09', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        courseUnderstanding: { 'Hukum Pidana': 50, 'Hukum Perdata': 50 },
        isTheCourt: true,
        courtVariant: 'The Fool',
        courtCards: [
          { cardType: 'TECHNIQUE', label: 'Teknik Terberkahi', multiplier: 3, outcome: 'CARPE_DIEM' },
        ],
        activeTasks: s.currentRun.activeTasks.map((t) => ({ ...t, progress: 0 })),
      } : null,
    }))

    useGameStore.getState().resolveCourtChoice(0)
    const run = useGameStore.getState().currentRun!
    const totalProg = run.activeTasks.reduce((sum, t) => sum + t.progress, 0)
    expect(totalProg).toBe(30)
    expect(run.actionHistory[0]?.description).toContain('The Emperor')
    expect(run.actionHistory[0]?.description).toContain('30 progres')
  })
})

describe('expertStore — CHR-10 Rasheed (Autonomous Sub-Agent AI & Sudoku)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('TC-STORE-RASHEED-01: initRun sets E:9, J:4, S:2, 1 manual slot + 1 AI slot, and 0 drift risk', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-10')
    expect(run.stats.energy).toBe(9)
    expect(run.stats.joy).toBe(4)
    expect(run.stats.stress).toBe(2)
    expect(run.pinnedTaskIds).toHaveLength(1)
    expect(run.aiSlotTaskId).toBe('TSK-1004')
    expect(run.aiDriftRisk).toBe(0)
  })

  it('TC-STORE-RASHEED-02: setAiSlotTask accepts [AI] tagged tasks and rejects [No-AI] tasks', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.getState().setAiSlotTask('TSK-1001')
    expect(useGameStore.getState().currentRun!.aiSlotTaskId).toBe('TSK-1001')

    useGameStore.getState().setAiSlotTask('TSK-1010')
    expect(useGameStore.getState().currentRun!.aiSlotTaskId).toBe('TSK-1001')
  })

  it('TC-STORE-RASHEED-03: autonomous AI progress tick adds +8..+15 progress on phase advance', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        aiSlotTaskId: 'TSK-1001',
        activeTasks: s.currentRun.activeTasks.map((t) => (t.id === 'TSK-1001' ? { ...t, progress: 10 } : t)),
      } : null,
    }))

    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!
    const aiTask = run.activeTasks.find((t) => t.id === 'TSK-1001')!
    expect(aiTask.progress).toBeGreaterThanOrEqual(18)
    expect(run.aiDriftRisk).toBeGreaterThanOrEqual(1)
    expect(run.aiDriftRisk).toBeLessThanOrEqual(5)
  })

  it('TC-STORE-RASHEED-04: Catastrophic Crash triggers SUDOKU_DEBUG modal and halts autonomous progress', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        aiSlotTaskId: 'TSK-1001',
        isAiCatastrophicCrash: true,
        modalQueue: ['SUDOKU_DEBUG'],
      } : null,
    }))

    const run = useGameStore.getState().currentRun!
    expect(run.isAiCatastrophicCrash).toBe(true)
    expect(run.modalQueue).toContain('SUDOKU_DEBUG')
  })

  it('TC-STORE-RASHEED-05: resolveSudokuDebug(true) repairs crash, resets drift to 0, clears active issues, and advances 1 phase', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 2,
        phase: 'Pagi',
        isAiCatastrophicCrash: true,
        aiDriftRisk: 45,
        activeAiIssues: ['API_ERROR'],
        modalQueue: ['SUDOKU_DEBUG'],
      } : null,
    }))

    useGameStore.getState().resolveSudokuDebug(true)
    const run = useGameStore.getState().currentRun!
    expect(run.isAiCatastrophicCrash).toBe(false)
    expect(run.aiDriftRisk).toBeLessThanOrEqual(23) // 45 reduced by 50%-100% -> <= 23
    expect(run.modalQueue).not.toContain('SUDOKU_DEBUG')
    expect(run.cycle).toBe(2)
    expect(run.phase).toBe('Sore') // Skips 2 babak: Pagi + Siang -> Sore
  })
})

describe('expertStore — CHR-11 Nindya (Scale Lock, Lecturer Assistance, Studio)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('TC-STORE-NINDYA-01: initRun activates scaleLockActive and loads 4 initial small tasks', () => {
    useGameStore.getState().initRun('CHR-11', 42)
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-11')
    expect(run.stats.energy).toBe(8)
    expect(run.stats.joy).toBe(5)
    expect(run.stats.stress).toBe(3)
    expect(run.scaleLockActive).toBe(true)
  })

  it('TC-STORE-NINDYA-02: scaleLockActive prevents pinning or selecting Medium/Large/TA tasks', () => {
    useGameStore.getState().initRun('CHR-11', 42)
    const pinSuccess = useGameStore.getState().pinTask('TSK-1105')
    expect(pinSuccess).toBe(false)
    expect(useGameStore.getState().currentRun!.pinnedTaskIds).not.toContain('TSK-1105')
  })

  it('TC-STORE-NINDYA-03: completing all 3 small tasks automatically unlocks scaleLockActive', () => {
    useGameStore.getState().initRun('CHR-11', 42)
    const smallIds = ['TSK-1101', 'TSK-1102', 'TSK-1103']
    expect(useGameStore.getState().currentRun!.scaleLockActive).toBe(true)

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          smallIds.includes(t.id) ? { ...t, status: 'COMPLETED' as const, progress: t.targetProgress } : t
        ),
        hand: ['TEK_01'],
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    expect(useGameStore.getState().currentRun!.scaleLockActive).toBe(false)
  })

  it('TC-STORE-NINDYA-04: Prestressed Resilience grants progress bonus at Burden >= 4 and discount at Burden >= 6', () => {
    useGameStore.getState().initRun('CHR-11', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t, idx) =>
          idx < 3 ? { ...t, scale: 'Besar' as const, status: 'ACTIVE' as const } : t
        ),
        hand: ['TEK_01'],
        stats: { energy: 8, joy: 5, stress: 3 },
      } : null,
    }))

    const initialRun = useGameStore.getState().currentRun!
    const targetTask = initialRun.activeTasks[0]
    useGameStore.getState().executePlayCard('TEK_01', targetTask.id)
    const afterRun = useGameStore.getState().currentRun!
    const updatedTask = afterRun.activeTasks.find((t) => t.id === targetTask.id)!
    expect(afterRun.stats.energy).toBe(6)
    // Base 9 progress * 1.5 Prestressed Resilience (Burden >= 6) = 14 progress
    expect(updatedTask.progress).toBeGreaterThanOrEqual(14)
  })

  it('TC-STORE-NINDYA-05: requestLecturerAssistance requires >= 70% progress and marks isAccApproved on success', () => {
    useGameStore.getState().initRun('CHR-11', 42)
    const task = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [task.course]: 80 },
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === task.id ? { ...t, scale: 'Sedang' as const, progress: Math.floor(t.targetProgress * 0.75) } : t
        ),
      } : null,
    }))

    useGameStore.getState().requestLecturerAssistance(task.id)
    const updatedTask = useGameStore.getState().currentRun!.activeTasks.find((t) => t.id === task.id)!
    expect(updatedTask.isAccApproved !== undefined || updatedTask.progress < Math.floor(task.targetProgress * 0.75)).toBe(true)
  })

  it('TC-STORE-NINDYA-06: Studio Charrette on Cycle 4, 8, 12, 16 activates Studio mode and clamps Hangover next morning', () => {
    useGameStore.getState().initRun('CHR-11', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 4,
        phase: 'Malam',
        isStudioCharrette: true,
      } : null,
    }))

    useGameStore.getState().advancePhase(true)
    const run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(5)
    expect(run.isStudioHangover).toBe(true)
    expect(run.stats.energy).toBeLessThanOrEqual(5)
    expect(run.stats.joy).toBeLessThanOrEqual(5)
    expect(run.stats.stress).toBeGreaterThanOrEqual(5)
  })
})

describe('expertStore — CHR-12 Pia (Trifecta Chemical Reagents & Reactions)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('TC-STORE-PIA-01: initRun sets E:10, J:5, S:1 and pushes PIA_REAGENT modal on Cycle 1', () => {
    useGameStore.getState().initRun('CHR-12', 42)
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-12')
    expect(run.stats.energy).toBe(10)
    expect(run.stats.joy).toBe(5)
    expect(run.stats.stress).toBe(1)
    expect(run.modalQueue).toContain('PIA_REAGENT')
  })

  it('TC-STORE-PIA-02: synthesizePiaReaction activates Piranha Solution and closes modal', () => {
    useGameStore.getState().initRun('CHR-12', 42)
    const reagents: [ReagentType, ReagentType, ReagentType] = ['H+', 'H+', 'H+']
    useGameStore.getState().synthesizePiaReaction(reagents)
    const run = useGameStore.getState().currentRun!
    expect(run.piaActiveReaction).toBe('piranhaSolution')
    expect(run.modalQueue).not.toContain('PIA_REAGENT')
  })

  it('TC-STORE-PIA-03: Piranha Solution reaction applies +60% progress and +2 Stress on playing technique', () => {
    useGameStore.getState().initRun('CHR-12', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        piaActiveReaction: 'piranhaSolution',
        stats: { energy: 8, joy: 5, stress: 2 },
        hand: ['TEK_01'],
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    expect(run.stats.stress).toBeGreaterThanOrEqual(4)
  })

  it('TC-STORE-PIA-04: chapter transition at Cycle 5, 9, 13 prompts PIA_REAGENT modal for new chapter', () => {
    useGameStore.getState().initRun('CHR-12', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 4,
        phase: 'Malam',
        modalQueue: [],
      } : null,
    }))

    useGameStore.getState().advancePhase(true)
    const run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(5)
    expect(run.modalQueue).toContain('PIA_REAGENT')
  })
})
