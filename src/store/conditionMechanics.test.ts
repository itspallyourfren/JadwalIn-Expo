// src/store/conditionMechanics.test.ts - Tests for Condition Mechanics (Over-Cap Mastery, Sleep Debt, Task Freeze, The Zone, Burnout)
import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from './useGameStore'
import { applyRestToRun, applyTechniqueToRun } from './gameTurn'
import { rollGrade } from '../engine/grade'
import { createRng } from '../engine/rng'
import { calculateTechniqueEffect } from '../engine/technique'

describe('Condition Mechanics & Special Rules', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('The Zone: activates when Joy >= 7 && Stress <= 4, deactivates immediately outside window', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, stats: { ...s.currentRun.stats, joy: 7, stress: 4 } } : null,
    }))
    useGameStore.getState().advancePhase(true, false, true)
    let run = useGameStore.getState().currentRun!
    expect(run.activeConditions.some((c) => c.key === 'theZone')).toBe(true)

    // Lower joy below 7
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, stats: { ...s.currentRun.stats, joy: 6, stress: 4 } } : null,
    }))
    useGameStore.getState().advancePhase(true, false, true)
    run = useGameStore.getState().currentRun!
    expect(run.activeConditions.some((c) => c.key === 'theZone')).toBe(false)
  })

  it('Calm Noon: triggers on Sore rest after Siang study with -3 stress, +4 Malam bonus, and enforces 1-cycle cooldown', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Sore',
        stats: { energy: 5, joy: 5, stress: 6 },
        lastStudiedCourse: 'Komunikasi Massa',
        actionHistory: [{
          id: 'test-siang',
          cycle: 1,
          phase: 'Siang',
          type: 'LECTURE',
          title: 'Hadir Kuliah',
          description: 'Belajar di Siang',
          deltaUnderstanding: [{ course: 'Komunikasi Massa', delta: 20, prevUnderstanding: 0, newUnderstanding: 20 }],
        }],
      } : null,
    }))
    const firstRest = applyRestToRun(useGameStore.getState().currentRun!)
    expect(firstRest.nextRun.activeConditions.some((c) => c.key === 'calmNoon')).toBe(true)
    expect(firstRest.nextRun.activeConditions.some((c) => c.key === 'calm_noon_cooldown')).toBe(true)

    // With cooldown active, another Sore rest after Siang study must NOT retrigger Calm Noon
    const secondRest = applyRestToRun({
      ...firstRest.nextRun,
      phase: 'Sore',
      lastStudiedCourse: 'Komunikasi Massa',
      activeConditions: firstRest.nextRun.activeConditions.filter((c) => c.key === 'calm_noon_cooldown'),
    })
    expect(secondRest.nextRun.activeConditions.some((c) => c.key === 'calmNoon')).toBe(false)

    // Without Siang study in current cycle, stale lastStudiedCourse alone must NOT trigger Calm Noon
    const noSiangStudyRest = applyRestToRun({
      ...useGameStore.getState().currentRun!,
      cycle: 2,
      phase: 'Sore',
      lastStudiedCourse: 'Komunikasi Massa',
      activeConditions: [],
      actionHistory: [],
    })
    expect(noSiangStudyRest.nextRun.activeConditions.some((c) => c.key === 'calmNoon')).toBe(false)
  })

  it('The Zone: clears immediately in applyTechniqueAction when card pushes Joy < 7 or Stress > 4', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const run = useGameStore.getState().currentRun!
    const target = run.activeTasks[0]
    const seeded = {
      ...run,
      stats: { energy: 10, joy: 7, stress: 4 },
      hand: ['TEK_24' as const], // All-Nighter: J-8 S+7 pushes outside The Zone window
      activeConditions: [{ key: 'theZone', name: 'The Zone (+5 Progres, -1 Biaya Energi)', durationTurns: 2 }],
    }
    const afterPlay = applyTechniqueToRun(seeded, 'TEK_24', target.id)
    expect(afterPlay.nextRun.activeConditions.some((c) => c.key === 'theZone')).toBe(false)
  })

  it('Sleep Debt: triggers after 3 consecutive nights of staying up late (begadang), auto-skipping Pagi to Siang', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    
    // Cycle 1 Malam: player does not rest (night 1)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, cycle: 1, phase: 'Malam' } : null,
    }))
    useGameStore.getState().advancePhase(false, false, false)
    expect(useGameStore.getState().currentRun?.cycle).toBe(2)
    expect(useGameStore.getState().currentRun?.phase).toBe('Pagi')
    expect(useGameStore.getState().currentRun?.sleepDebtNights).toBe(1)

    // Cycle 2 Malam: player does not rest (night 2)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, cycle: 2, phase: 'Malam' } : null,
    }))
    useGameStore.getState().advancePhase(false, false, false)
    expect(useGameStore.getState().currentRun?.cycle).toBe(3)
    expect(useGameStore.getState().currentRun?.phase).toBe('Pagi')
    expect(useGameStore.getState().currentRun?.sleepDebtNights).toBe(2)

    // Cycle 3 Malam: player does not rest (night 3) -> Sleep Debt triggers!
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, cycle: 3, phase: 'Malam' } : null,
    }))
    useGameStore.getState().advancePhase(false, false, false)
    const runAfterSleepDebt = useGameStore.getState().currentRun!
    expect(runAfterSleepDebt.cycle).toBe(4)
    expect(runAfterSleepDebt.phase).toBe('Siang') // Pagi was skipped!
    expect(runAfterSleepDebt.activeConditions.some((c) => c.key === 'sleepDebt')).toBe(true)
    expect(runAfterSleepDebt.sleepDebtNights).toBe(0) // reset
  })

  it('Task Freeze: scales Joy recovery to 75% (min +2) and persists until Joy >= 2', () => {
    useGameStore.getState().initRun('CHR-01', 10)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 5, joy: 0, stress: 5 },
        activeConditions: [{ key: 'taskFreeze', name: 'Task Freeze', durationTurns: -1 }],
      } : null,
    }))
    const run = useGameStore.getState().currentRun!
    const { nextRun } = applyRestToRun(run)
    expect(nextRun.stats.joy).toBeGreaterThanOrEqual(2)
  })

  it('Negative Rests (IST_09..IST_11): apply debuff_binge_watch (+1 energy cost) and debuff_food_coma (-10% progress) properly', () => {
    useGameStore.getState().initRun('CHR-01', 42)
    const run = useGameStore.getState().currentRun!
    const baseRes = calculateTechniqueEffect(run, 'TEK_01', run.selectedTaskId, () => 0.5)
    expect(baseRes.energyCost).toBe(-3)

    const runWithDebuffs = {
      ...run,
      activeConditions: [
        { key: 'debuff_binge_watch', name: 'Binge Watch', durationTurns: 2 },
        { key: 'debuff_food_coma', name: 'Food Coma', durationTurns: 2 },
      ],
    }
    const debuffRes = calculateTechniqueEffect(runWithDebuffs, 'TEK_01', run.selectedTaskId, () => 0.5)
    expect(debuffRes.energyCost).toBe(-4) // -3 - 1 = -4
    expect(debuffRes.progressGain).toBeLessThan(baseRes.progressGain)
  })

  it('Over-Cap Mastery: 120% understanding guarantees fix grade A', () => {
    const rng = createRng(99)
    for (let i = 0; i < 20; i++) {
      expect(rollGrade(120, false, 5, 2, rng)).toBe('A')
    }
    const grades = new Set<string>()
    for (let i = 0; i < 30; i++) {
      grades.add(rollGrade(110, false, 5, 2, rng))
    }
    expect(grades.has('A') || grades.has('A-')).toBe(true)
  })
})
