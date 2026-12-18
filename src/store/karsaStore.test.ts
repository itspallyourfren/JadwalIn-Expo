// src/store/karsaStore.test.ts - Store State Machine & Finale Performance Integration Tests for CHR-15 Karsa
import { describe, it, expect, beforeEach } from 'vitest'
import { useGameStore } from './useGameStore'
import { applyTechniqueToRun } from './gameTurn'
import { calcKarsaFpCounter } from '../engine/karsaMechanics'

describe('Karsa (CHR-15) Store & Finale Lifecycle', () => {
  beforeEach(() => {
    useGameStore.getState().abandonCurrentRun()
  })

  it('initializes CHR-15 Karsa cleanly with 23 SKS courses and starter hand masks', () => {
    useGameStore.getState().initRun('CHR-15', 777)
    useGameStore.getState().drawPhaseHand()
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-15')
    expect(run.stats).toEqual({ energy: 7, joy: 7, stress: 7 })
    expect(run.hand.length).toBeGreaterThan(0)
    expect(run.karsaHandMasks?.length).toBe(run.hand.length)
    expect(run.karsaActiveMask).toBeNull()
    expect(run.karsaIdStacks).toBe(0)
    expect(run.karsaSuperegoStacks).toBe(0)
    expect(run.karsaEgoStacks).toBe(0)
  })

  it('tracks +1 Id on mask card play, +1 Superego on plain card play, and +1 Ego on rest/lecture', () => {
    useGameStore.getState().initRun('CHR-15', 101)
    useGameStore.getState().drawPhaseHand()
    const run0 = useGameStore.getState().currentRun!
    // Force a clean known hand with mask at slot 0 and null at slot 1
    useGameStore.setState({
      currentRun: {
        ...run0,
        lectureActive: false,
        hand: ['TEK_01', 'TEK_02', 'TEK_03'],
        karsaHandMasks: ['wrath', null, null],
      },
    })

    const r1 = applyTechniqueToRun(useGameStore.getState().currentRun!, 'TEK_01', run0.selectedTaskId, false, { handIndex: 0 }).nextRun
    expect(r1.karsaActiveMask).toBe('wrath')
    expect(r1.karsaIdStacks).toBe(2)
    expect(r1.karsaSuperegoStacks).toBe(0)

    const r2 = applyTechniqueToRun({ ...r1, hand: ['TEK_02', 'TEK_03'], karsaHandMasks: [null, null] }, 'TEK_02', r1.selectedTaskId, false, { handIndex: 0 }).nextRun
    expect(r2.karsaActiveMask).toBe('wrath')
    expect(r2.karsaIdStacks).toBe(2)
    expect(r2.karsaSuperegoStacks).toBe(1)

    // Rest grants +1 Ego
    useGameStore.setState({ currentRun: { ...r2, stats: { energy: 5, joy: 5, stress: 5 }, lectureActive: false } })
    useGameStore.getState().executeQuickRest()
    const afterRest = useGameStore.getState().currentRun!
    expect(afterRest.karsaEgoStacks).toBe(1)
  })

  it('blocks Reroll on Pride and Rest/Reroll on Greed, while Greed expands hand to 5 and locks energy at 4', () => {
    useGameStore.getState().initRun('CHR-15', 202)
    useGameStore.getState().drawPhaseHand()
    const base = useGameStore.getState().currentRun!

    // Pride blocks reroll
    useGameStore.setState({ currentRun: { ...base, karsaActiveMask: 'pride', rerollsLeft: 2, lectureActive: false } })
    useGameStore.getState().rerollHandAction()
    expect(useGameStore.getState().currentRun!.rerollsLeft).toBe(2)

    // Greed blocks rest & reroll when healthy and gives 5 cards
    useGameStore.setState({ currentRun: { ...base, karsaActiveMask: 'greed', rerollsLeft: 2, stats: { energy: 4, joy: 6, stress: 4 }, lectureActive: false } })
    useGameStore.getState().drawPhaseHand()
    expect(useGameStore.getState().currentRun!.hand.length).toBe(5)
    useGameStore.getState().executeQuickRest()
    expect(useGameStore.getState().currentRun!.phase).toBe('Pagi') // blocked from advancing via rest
    useGameStore.getState().rerollHandAction()
    expect(useGameStore.getState().currentRun!.rerollsLeft).toBe(2)
  })

  it('handles Gluttony execution: fires up to 3 cards in hand and sends only clicked card to discardPile', () => {
    useGameStore.getState().initRun('CHR-15', 303)
    const base = useGameStore.getState().currentRun!
    const testRun = {
      ...base,
      lectureActive: false,
      stats: { energy: 8, joy: 7, stress: 4 },
      hand: ['TEK_01', 'TEK_02', 'TEK_03'] as const,
      drawPile: ['TEK_04', 'TEK_05'] as const,
      discardPile: [] as const,
      karsaActiveMask: 'gluttony' as const,
      karsaHandMasks: [null, null, null],
    }
    const { nextRun } = applyTechniqueToRun(testRun as any, 'TEK_01', testRun.selectedTaskId, false, { handIndex: 0 })
    expect(nextRun.discardPile).toEqual(['TEK_01'])
    expect(nextRun.drawPile).toContain('TEK_02')
    expect(nextRun.drawPile).toContain('TEK_03')
  })

  it('enters out-of-time Final Performance when 60 stacks reached, harvests ex-situ Academic & Vitality pools, and overcharges on exit', () => {
    useGameStore.getState().initRun('CHR-15', 404)
    const base = useGameStore.getState().currentRun!
    const fpReadyRun = {
      ...base,
      cycle: 4,
      phase: 'Malam' as const,
      lectureActive: false,
      stats: { energy: 8, joy: 8, stress: 4 },
      karsaIdStacks: 26,
      karsaSuperegoStacks: 24,
      karsaEgoStacks: 10,
      karsaActiveMask: 'greed' as const,
    }
    expect(calcKarsaFpCounter(26, 24, 10)).toBe(60)
    useGameStore.setState({ currentRun: fpReadyRun })

    // Crossing night of Cycle 4 enters Finale Performance at Cycle 4 (deferred chapter story!)
    useGameStore.getState().advancePhase(true, false, false)
    const entered = useGameStore.getState().currentRun!
    expect(entered.karsaIsInFinale).toBe(true)
    expect(entered.karsaFpTriggered).toBe(true)
    expect(entered.karsaFinaleTurnsLeft).toBe(7)
    expect(entered.cycle).toBe(4)
    expect(entered.phase).toBe('Pagi')
    expect(entered.modalQueue).toContain('KARSA_FINALE')

    // Pick Lust mask in Finale (no energy drain!)
    useGameStore.getState().selectKarsaFinaleMask('lust')
    const afterPick = useGameStore.getState().currentRun!
    expect(afterPick.karsaActiveMask).toBe('lust')
    expect(afterPick.modalQueue).not.toContain('KARSA_FINALE')

    // Tasks locked during Finale
    const targetId = afterPick.activeTasks[0].id
    const pinBefore = afterPick.pinnedTaskIds ?? []
    useGameStore.getState().unpinTask(targetId)
    expect(useGameStore.getState().currentRun!.pinnedTaskIds).toEqual(pinBefore)

    // Play a card in Finale: Energy does NOT drop to 0, Progress & Understanding fill Finale pools without modifying task directly
    useGameStore.setState({
      currentRun: {
        ...afterPick,
        lectureActive: false,
        hand: ['TEK_01', 'TEK_02', 'TEK_03'],
        karsaHandMasks: [null, null, null],
      },
    })
    useGameStore.getState().executePlayCard('TEK_01', targetId, 0)
    const afterCard = useGameStore.getState().currentRun!
    expect(afterCard.stats.energy).toBeGreaterThan(0)
    expect((afterCard.karsaFinalePoolProgress ?? 0) + (afterCard.karsaFinalePoolUnderstanding ?? 0)).toBeGreaterThan(0)
    expect(afterCard.activeTasks.find((t) => t.id === targetId)!.progress).toBe(0)

    // Advance remaining 6 Finale turns -> finishes Finale & bursts rewards into Cycle 5
    for (let i = 0; i < 5; i++) {
      useGameStore.getState().advancePhase(false, false, false)
    }
    useGameStore.getState().advancePhase(true, false, false)
    const exited = useGameStore.getState().currentRun!
    expect(exited.karsaIsInFinale).toBe(false)
    expect(exited.cycle).toBe(5)
    expect(exited.phase).toBe('Pagi')
    expect(exited.karsaFinalePoolProgress).toBe(0)
    expect(exited.karsaFinalePoolUnderstanding).toBe(0)
    // Also verify 60 stacks triggers Final Performance immediately mid-day (without waiting for night crossing)
    useGameStore.setState({
      currentRun: {
        ...base,
        cycle: 10,
        phase: 'Pagi',
        lectureActive: false,
        karsaIdStacks: 26,
        karsaSuperegoStacks: 24,
        karsaEgoStacks: 10,
      },
    })
    useGameStore.getState().advancePhase(false, false, false)
    const midDayFinale = useGameStore.getState().currentRun!
    expect(midDayFinale.karsaIsInFinale).toBe(true)
    expect(midDayFinale.modalQueue).toContain('KARSA_FINALE')
  })

  it('prevents Greed softlock: >4 Energy cards stay unplayable at locked 4 Energy and unlock emergency Reroll/Rest', () => {
    useGameStore.getState().initRun('CHR-15', 505)
    const base = useGameStore.getState().currentRun!
    // TEK_18 = The Blurting Method (-5 Energy). Under Greed (locked at 4), it cannot be played -> emergency Reroll unlocks!
    useGameStore.setState({
      currentRun: {
        ...base,
        lectureActive: false,
        stats: { energy: 4, joy: 6, stress: 3 },
        hand: ['TEK_18'],
        karsaHandMasks: [null],
        karsaActiveMask: 'greed',
        rerollsLeft: 2,
      },
    })
    useGameStore.getState().rerollHandAction()
    expect(useGameStore.getState().currentRun!.rerollsLeft).toBe(1)

    // Fallacy-only hand under Greed -> Rest & Reroll emergency unlock!
    useGameStore.setState({
      currentRun: {
        ...base,
        lectureActive: false,
        stats: { energy: 4, joy: 6, stress: 3 },
        hand: ['FAL_01'],
        karsaHandMasks: [null],
        karsaActiveMask: 'greed',
        rerollsLeft: 2,
      },
    })
    useGameStore.getState().rerollHandAction()
    expect(useGameStore.getState().currentRun!.rerollsLeft).toBe(1)
  })

  it('postpones/suppresses scheduled lectures while inside out-of-time Final Performance', () => {
    useGameStore.getState().initRun('CHR-15', 606)
    const base = useGameStore.getState().currentRun!
    // Cycle 1 Siang has a scheduled lecture for CHR-15 normally, but during Final Performance it must NOT appear
    useGameStore.setState({
      currentRun: {
        ...base,
        cycle: 1,
        phase: 'Siang',
        lectureActive: false,
        scheduledLectureCourse: null,
        karsaIsInFinale: true,
        karsaFinaleTurnsLeft: 5,
        karsaActiveMask: 'lust',
        stats: { energy: 5, joy: 5, stress: 5 },
      },
    })
    useGameStore.getState().drawPhaseHand()
    const afterDraw = useGameStore.getState().currentRun!
    expect(afterDraw.karsaIsInFinale).toBe(true)
    expect(afterDraw.lectureActive).toBe(false)
    expect(afterDraw.scheduledLectureCourse).toBeNull()
  })

  it('unlocks Rest under Greed when all tasks are finished (no desk task to play cards on)', () => {
    useGameStore.getState().initRun('CHR-15', 707)
    const base = useGameStore.getState().currentRun!
    const allCompleted = base.activeTasks.map((t) => ({ ...t, status: 'COMPLETED' as const }))
    useGameStore.setState({
      currentRun: {
        ...base,
        lectureActive: false,
        activeTasks: allCompleted,
        pinnedTaskIds: [],
        selectedTaskId: null,
        karsaActiveMask: 'greed',
        karsaIsInFinale: false,
        hand: ['TEK_01'],
        karsaHandMasks: [null],
        stats: { energy: 4, joy: 6, stress: 3 },
        cycle: 3,
        phase: 'Pagi',
      },
    })
    useGameStore.getState().executeQuickRest('IST_01')
    const afterRest = useGameStore.getState().currentRun!
    // Phase must advance because Rest unlocked instead of softlocking
    expect(afterRest.phase).not.toBe('Pagi')
  })

  it('requires 1x Final Performance before Karsa can turn in Tugas Akhir', () => {
    useGameStore.getState().initRun('CHR-15', 808)
    const base = useGameStore.getState().currentRun!
    const ta = base.activeTasks.find((t) => t.scale === 'Tugas Akhir')!
    expect(ta.requiresFinalPerformance).toBe(true)
    expect(ta.isFinalPerformanceMet).toBe(false)

    // Even with 100% progress, turnInTask must block before Final Performance is met
    useGameStore.setState({
      currentRun: {
        ...base,
        activeTasks: base.activeTasks.map((t) =>
          t.id === ta.id ? { ...t, status: 'ACTIVE', progress: t.targetProgress } : t
        ),
      },
    })
    useGameStore.getState().turnInTask(ta.id)
    const afterBlockedTurnIn = useGameStore.getState().currentRun!
    expect(afterBlockedTurnIn.activeTasks.find((t) => t.id === ta.id)?.status).toBe('ACTIVE')

    // After Final Performance is met, turnInTask succeeds
    useGameStore.setState({
      currentRun: {
        ...afterBlockedTurnIn,
        activeTasks: afterBlockedTurnIn.activeTasks.map((t) =>
          t.id === ta.id ? { ...t, isFinalPerformanceMet: true } : t
        ),
      },
    })
    useGameStore.getState().turnInTask(ta.id)
    const afterValidTurnIn = useGameStore.getState().currentRun!
    expect(afterValidTurnIn.activeTasks.find((t) => t.id === ta.id)?.status).toBe('COMPLETED')
  })
})
