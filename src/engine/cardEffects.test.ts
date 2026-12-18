// src/engine/cardEffects.test.ts - Unit tests for Card V2 effects, RNG rolls, and delayed resolutions
import { describe, it, expect } from 'vitest'
import {
  isSafetyNetActive,
  rollRetrieval,
  rollInsight,
  rollStudyGroup,
  rollPowerNap,
  resolveCardEffects,
  resolveDelayedEffectsForPhase,
  resolveChapterTransitionEffects,
} from './cardEffects'
import { createRng } from './rng'
import type { ActiveRunState, TaskRunState } from '../data/types'

function makeTestRun(overrides?: Partial<ActiveRunState>): ActiveRunState {
  const dummyTask: TaskRunState = {
    id: 'TSK-0101',
    title: 'Makalah Komunikasi',
    courseName: 'Komunikasi Massa',
    scale: 'Sedang',
    targetProgress: 50,
    progress: 0,
    status: 'ACTIVE',
    remainingLifespanBabak: 28,
  }

  return {
    seed: 9999,
    rngState: 9999,
    gameState: 'STATE_ACTION_SELECT',
    characterId: 'CHR-01',
    cycle: 1,
    phase: 'Pagi',
    stats: { energy: 8, joy: 5, stress: 3 },
    activeTasks: [dummyTask],
    pinnedTaskIds: ['TSK-0101'],
    courseUnderstanding: { 'Komunikasi Massa': 40 },
    deck: ['TEK_01', 'TEK_02', 'TEK_03'],
    drawPile: ['TEK_01'],
    hand: ['TEK_02', 'TEK_03'],
    discardPile: [],
    exhaustPile: [],
    longTermMemoryPile: [],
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
    riskFailStreak: 0,
    pendingEffects: [],
    pendingHandMods: null,
    reservedHandCards: [],
    deferredReturnCards: [],
    echoStages: {},
    studyActionsToday: 0,
    recentOfficeHoursCycle: null,
    ...overrides,
  }
}

describe('Jaring Pengaman & Randomizer Rolls', () => {
  it('isSafetyNetActive triggers after 2 consecutive failures', () => {
    expect(isSafetyNetActive(0)).toBe(false)
    expect(isSafetyNetActive(1)).toBe(false)
    expect(isSafetyNetActive(2)).toBe(true)
    expect(isSafetyNetActive(3)).toBe(true)
  })

  it('rollRetrieval guarantees success on 3rd attempt via safety net', () => {
    const rng = () => 0.99 // forces roll failure if not guaranteed
    const run = makeTestRun({ riskFailStreak: 2 })
    const res = rollRetrieval(run, 'Sulit', rng, 20)
    expect(res.isSuccess).toBe(true)
    expect(res.failStreak).toBe(0)
    expect(res.understanding).toBe(22)
  })

  it('rollInsight scales with rest history and joy, capped at 75%', () => {
    const runHighJoy = makeTestRun({ stats: { energy: 5, joy: 8, stress: 2 } })
    // With rest history (30% + 30% + 15% = 75%)
    const resRest = rollInsight(runHighJoy, true, 8, () => 0.70)
    expect(resRest.isSuccess).toBe(true)
    expect(resRest.progress).toBe(25)

    // Failed roll returns fallback progress (hypercorrection)
    const resFail = rollInsight(runHighJoy, false, 5, () => 0.95)
    expect(resFail.isSuccess).toBe(false)
    expect(resFail.progress).toBe(4)
  })

  it('rollStudyGroup advances secondary task on effective study', () => {
    const rng = () => 0.5 // effective study (0.5 > 0.2 chatter chance)
    const otherTask: TaskRunState = {
      id: 'TSK-0102',
      title: 'Tugas Psikologi',
      courseName: 'Psikologi Umum',
      scale: 'Kecil',
      targetProgress: 30,
      progress: 5,
      status: 'ACTIVE',
      remainingLifespanBabak: 20,
    }
    const run = makeTestRun({ activeTasks: [makeTestRun().activeTasks[0], otherTask] })
    const res = resolveCardEffects(run, 'TEK_44', 'TSK-0101', rng)
    expect(res.deltaProgress).toBe(10)
    expect(res.deltaUnderstanding).toBe(6)
    expect(res.secondaryTaskProgress).toBeDefined()
    expect(res.secondaryTaskProgress?.taskId).toBe('TSK-0102')
    expect(res.secondaryTaskProgress?.progress).toBe(6)
  })

  it('rollPowerNap grants +4 energy if energy < 8, or +1 if energy >= 8', () => {
    const runLowE = makeTestRun({ stats: { energy: 5, joy: 5, stress: 2 } })
    const resLow = rollPowerNap(runLowE, () => 0.5)
    expect(resLow.energyGain).toBe(4)

    const runHighE = makeTestRun({ stats: { energy: 8, joy: 5, stress: 2 } })
    const resHigh = rollPowerNap(runHighE, () => 0.5)
    expect(resHigh.energyGain).toBe(1)
  })
})

describe('resolveCardEffects for specific V2 techniques', () => {
  it('TEK_39 Sleep Consolidation stores card in longTermMemoryPile and queues delayed effect', () => {
    const run = makeTestRun({ studyActionsToday: 2, lastStudiedCourse: 'Komunikasi Massa' })
    const res = resolveCardEffects(run, 'TEK_39', null, () => 0.5)
    expect(res.run.longTermMemoryPile).toContain('TEK_39')
    expect(res.run.pendingEffects?.length).toBe(1)
    expect(res.run.pendingEffects?.[0].type).toBe('sleepConsolidation')
  })

  it('TEK_41 Exercise Snack queues +1 handSize for next phase and focus buff', () => {
    const run = makeTestRun()
    const res = resolveCardEffects(run, 'TEK_41', 'TSK-0101', () => 0.5)
    expect(res.run.pendingHandMods?.handSizeBonus).toBe(1)
    expect(res.run.activeConditions.some((c) => c.key === 'exercise_snack_focus')).toBe(true)
  })

  it('TEK_42 Nature Break queues free reroll and gives +3 Joy / -3 Stress after study (using newest-first actionHistory[0])', () => {
    const run = makeTestRun({
      actionHistory: [{ phase: 'Pagi', type: 'CARD', title: 'Belajar', description: '' }],
    })
    const res = resolveCardEffects(run, 'TEK_42', null, () => 0.5)
    expect(res.deltaStats.joy).toBe(3)
    expect(res.deltaStats.stress).toBe(-3)
    expect(res.run.pendingHandMods?.freeRerolls).toBe(1)

    // Newest-first: index 0 is REST (latest), index 1 is CARD (oldest). Must NOT grant study bonus!
    const runAfterRest = makeTestRun({
      actionHistory: [
        { phase: 'Siang', type: 'REST', title: 'Istirahat', description: '' },
        { phase: 'Pagi', type: 'CARD', title: 'Mainkan: Pomodoro Technique', description: '' },
      ],
    })
    const resAfterRest = resolveCardEffects(runAfterRest, 'TEK_42', null, () => 0.5)
    expect(resAfterRest.deltaStats.joy).toBe(2)
    expect(resAfterRest.deltaStats.stress).toBe(-2)

    // Newest-first: index 0 is CARD (latest), index 1 is REST (oldest). Must grant study bonus!
    const runAfterCard = makeTestRun({
      actionHistory: [
        { phase: 'Siang', type: 'CARD', title: 'Mainkan: Pomodoro Technique', description: '' },
        { phase: 'Pagi', type: 'REST', title: 'Istirahat', description: '' },
      ],
    })
    const resAfterCard = resolveCardEffects(runAfterCard, 'TEK_42', null, () => 0.5)
    expect(resAfterCard.deltaStats.joy).toBe(3)
    expect(resAfterCard.deltaStats.stress).toBe(-3)
  })

  it('TEK_43 Peer Teaching boosts U to 18 if same course, or gives tahu_celah if different', () => {
    const runSame = makeTestRun({ lastStudiedCourse: 'Komunikasi Massa' })
    const resSame = resolveCardEffects(runSame, 'TEK_43', 'TSK-0101', () => 0.5)
    expect(resSame.deltaUnderstanding).toBe(18)

    const runDiff = makeTestRun({ lastStudiedCourse: 'Statistika' })
    const resDiff = resolveCardEffects(runDiff, 'TEK_43', 'TSK-0101', () => 0.5)
    expect(resDiff.deltaUnderstanding).toBe(6)
    expect(resDiff.run.activeConditions.some((c) => c.key === 'tahu_celah')).toBe(true)
  })

  it('TEK_46 Error Log queues focusCap = 1 and calculates low understanding bonus', () => {
    const run = makeTestRun({ courseUnderstanding: { 'Komunikasi Massa': 24 } }) // 20%
    const res = resolveCardEffects(run, 'TEK_46', 'TSK-0101', () => 0.5)
    expect(res.deltaUnderstanding).toBeGreaterThanOrEqual(10) // 4 base + 8 low pool bonus
    expect(res.run.pendingHandMods?.focusCap).toBe(1)
    expect(res.run.pendingHandMods?.understandingMult).toBe(1.5)
  })

  it('TEK_50 Environment Design installs meja_bersih buff for 3 turns', () => {
    const run = makeTestRun()
    const res = resolveCardEffects(run, 'TEK_50', null, () => 0.5)
    expect(res.run.activeConditions.some((c) => c.key === 'meja_bersih')).toBe(true)
  })

  it('TEK_52 Freewriting Sprint grants x1.5 (+21) progress if task is at 0%', () => {
    const run = makeTestRun()
    const res = resolveCardEffects(run, 'TEK_52', 'TSK-0101', () => 0.5)
    expect(res.deltaProgress).toBe(21)
  })

  it('TEK_53 Self-Compassion Break removes whitelisted debuff like taskFreeze', () => {
    const run = makeTestRun({
      activeConditions: [{ key: 'taskFreeze', name: 'Task Freeze', durationTurns: 2 }],
    })
    const res = resolveCardEffects(run, 'TEK_53', null, () => 0.5)
    expect(res.run.activeConditions.some((c) => c.key === 'taskFreeze')).toBe(false)
  })

  it('TEK_54 Spaced Echo advances echoStage and returns tomorrow morning', () => {
    const run = makeTestRun()
    const res = resolveCardEffects(run, 'TEK_54', 'TSK-0101', () => 0.5)
    expect(res.deltaUnderstanding).toBe(9)
    expect(res.run.deferredReturnCards?.length).toBe(1)
    expect(res.run.echoStages?.['TEK_54']).toBe(2)
  })

  it('TEK_55 Desirable Difficulty gives U 18 in optimal 20-70% zone', () => {
    const run = makeTestRun({ courseUnderstanding: { 'Komunikasi Massa': 60 } }) // 50%
    const res = resolveCardEffects(run, 'TEK_55', 'TSK-0101', () => 0.5)
    expect(res.deltaUnderstanding).toBe(18)
  })

  it('TEK_58 Deliberate Practice exhausts permanently and gets x1.5 bonus if Office Hours was used', () => {
    const run = makeTestRun({ recentOfficeHoursCycle: 1, cycle: 1 })
    const res = resolveCardEffects(run, 'TEK_58', 'TSK-0101', () => 0.5)
    expect(res.deltaUnderstanding).toBe(15)
    expect(res.deltaProgress).toBe(57)
    expect(res.run.exhaustPile).toContain('TEK_58')
    expect(res.run.activeConditions.some((c) => c.key === 'jam_terbang')).toBe(true)
  })
})

describe('resolveDelayedEffectsForPhase and resolveChapterTransitionEffects', () => {
  it('applies Sleep Consolidation understanding gain on next morning', () => {
    const run = makeTestRun({
      cycle: 2,
      phase: 'Pagi',
      pendingEffects: [
        {
          id: 'test-sleep',
          dueAtCycle: 2,
          dueAtPhase: 'Pagi',
          sourceTechniqueId: 'TEK_39',
          type: 'sleepConsolidation',
          createdAtCycle: 1,
          createdAtPhase: 'Malam',
          payload: {
            isHighStressSleep: false,
            studyActionsToday: 3,
            targetCourse: 'Komunikasi Massa',
          },
        },
      ],
      courseUnderstanding: { 'Komunikasi Massa': 40 },
    })

    const { run: nextRun } = resolveDelayedEffectsForPhase(run)
    // 12 + 4 * 3 = 24 points
    expect(nextRun.courseUnderstanding['Komunikasi Massa']).toBe(64)
    expect(nextRun.pendingEffects?.length).toBe(0)
  })

  it('recovers Long Term Memory cards back to discardPile upon Chapter Transition', () => {
    const run = makeTestRun({
      longTermMemoryPile: ['TEK_39'],
      discardPile: ['TEK_01'],
    })

    const { run: nextRun, recoveredCards } = resolveChapterTransitionEffects(run)
    expect(nextRun.longTermMemoryPile.length).toBe(0)
    expect(nextRun.discardPile).toContain('TEK_39')
    expect(recoveredCards).toContain('TEK_39')
  })
})
