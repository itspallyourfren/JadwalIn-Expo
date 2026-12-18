// game/src/engine/expertLifecycleChallenger.test.ts
// Empirical Challenger Test Suite: Turn Cycle Lifecycle, Rasheed AI Slot,
// Nindya Studio Charrette & Hangover, and Mahika Code Blue & Revival.

import { beforeEach, describe, expect, it } from 'vitest'
import {
  NINDYA_STUDIO_CYCLES,
  RASHEED_AI_CRASH_CHANCE,
  RASHEED_AI_DRIFT_RISK_PER_PHASE,
  RASHEED_AI_HALLUCINATION_CHANCE,
  RASHEED_AI_OUT_OF_CONTEXT_CHANCE,
  UNDERSTANDING_CAP,
} from '../data/constants'
import type { ActiveRunState, TaskRunState } from '../data/types'
import {
  applyOverwhelmedStatClamps,
  applyStudioHangoverClamps,
  calcMahikaRestRecovery,
  calcRasheedAiAutonomousProgress,
  calcRasheedSplashProgress,
  calcTriageProgressBonus,
  calcVeniVidiViciBonus,
  canMahikaClutchSubmit,
  checkBurnoutTrigger,
  checkCodeBlueTrigger,
  checkOverwhelmedTrigger,
  executeRevival,
  isRasheedEventImmune,
  isStudioCharretteCycle,
  rollRasheedAiDrift,
  rollRevivalDraw,
  validateRasheedSlotAssignment,
} from './expertMechanics'
import { rollCampusEvent } from './campusEvent'
import { applyRestToRun, applyTechniqueToRun } from '../store/gameTurn'
import { useGameStore } from '../store/useGameStore'
import { createRng } from './rng'

describe('Challenger M3.2 — 1. Rasheed Autonomous AI Co-Pilot & Degradation', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('validates Rasheed 2-slot docket rules (Slot 1 Manual accepts all, Slot 2 accepts only [AI])', () => {
    expect(validateRasheedSlotAssignment(1, false).allowed).toBe(true)
    expect(validateRasheedSlotAssignment(1, true).allowed).toBe(true)
    expect(validateRasheedSlotAssignment(2, true).allowed).toBe(true)
    expect(validateRasheedSlotAssignment(2, false).allowed).toBe(false)
  })

  it('measures calcRasheedAiAutonomousProgress within strict bounds [+8, +15]', () => {
    const rng = createRng(1001)
    for (let i = 0; i < 500; i++) {
      const prog = calcRasheedAiAutonomousProgress(rng)
      expect(prog).toBeGreaterThanOrEqual(8)
      expect(prog).toBeLessThanOrEqual(15)
    }
  })

  it('measures calcRasheedSplashProgress strictly within 10% to 15% of parent targetProgress', () => {
    const rng = createRng(2002)
    const targets = [100, 180, 210, 260]
    for (const tgt of targets) {
      for (let i = 0; i < 200; i++) {
        const splash = calcRasheedSplashProgress(tgt, rng)
        expect(splash).toBeGreaterThanOrEqual(Math.round(tgt * 0.10))
        expect(splash).toBeLessThanOrEqual(Math.round(tgt * 0.15))
      }
    }
  })

  it('statistically verifies rollRasheedAiDrift outcome distribution across 20,000 trials', () => {
    const rng = createRng(7777)
    let crashCount = 0
    let hallucinationCount = 0
    let outOfContextCount = 0
    let normalCount = 0

    const TRIALS = 20000
    for (let i = 0; i < TRIALS; i++) {
      const res = rollRasheedAiDrift(10, rng)
      expect(res.newDriftRisk).toBe(10 + RASHEED_AI_DRIFT_RISK_PER_PHASE)
      if (res.outcome === 'CATASTROPHIC_CRASH') crashCount++
      else if (res.outcome === 'HALLUCINATION') {
        hallucinationCount++
        expect(res.progressDelta).toBe(-10)
        expect(res.stressDelta).toBe(1)
      } else if (res.outcome === 'OUT_OF_CONTEXT') outOfContextCount++
      else if (res.outcome === 'NORMAL') normalCount++
    }

    // Nominal: Crash 5%, Hallucination 15%, OOC 10%, Normal 70%
    const crashRate = crashCount / TRIALS
    const hallucinationRate = hallucinationCount / TRIALS
    const oocRate = outOfContextCount / TRIALS
    const normalRate = normalCount / TRIALS

    expect(crashRate).toBeGreaterThan(0.04)
    expect(crashRate).toBeLessThan(0.06)
    expect(hallucinationRate).toBeGreaterThan(0.135)
    expect(hallucinationRate).toBeLessThan(0.165)
    expect(oocRate).toBeGreaterThan(0.088)
    expect(oocRate).toBeLessThan(0.115)
    expect(normalRate).toBeGreaterThan(0.68)
    expect(normalRate).toBeLessThan(0.72)
  })

  it('stress tests multi-cycle turn advance loop simulating Rasheed AI slot in useGameStore', () => {
    useGameStore.getState().initRun('CHR-10', 999)
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-10')

    // Find AI-compatible task (by isAiCompatible or [AI] tag in name)
    const aiTask = run.activeTasks.find((t) => t.isAiCompatible || t.name.includes('[AI]'))
    expect(aiTask).toBeDefined()
    const taskId = aiTask!.id

    useGameStore.getState().setAiSlotTask(taskId)
    expect(useGameStore.getState().currentRun!.aiSlotTaskId).toBe(taskId)

    // Advance 3 daytime phases: Pagi -> Siang -> Sore -> Malam
    let initialProg = useGameStore.getState().currentRun!.activeTasks.find((t) => t.id === taskId)!.progress
    let initialDrift = useGameStore.getState().currentRun!.aiDriftRisk ?? 0

    // Advance to Siang
    useGameStore.getState().advancePhase()
    let curRun = useGameStore.getState().currentRun!
    expect(curRun.phase).toBe('Siang')
    expect(curRun.aiDriftRisk).toBeGreaterThanOrEqual(initialDrift + 1)
    expect(curRun.aiDriftRisk).toBeLessThanOrEqual(initialDrift + 5)
    let newProg = curRun.activeTasks.find((t) => t.id === taskId)!.progress
    expect(newProg).toBeGreaterThan(initialProg)

    // Advance to Sore
    initialProg = newProg
    initialDrift = curRun.aiDriftRisk ?? 0
    useGameStore.getState().advancePhase()
    curRun = useGameStore.getState().currentRun!
    expect(curRun.phase).toBe('Sore')
    expect(curRun.aiDriftRisk).toBeGreaterThanOrEqual(initialDrift + 1)
    expect(curRun.aiDriftRisk).toBeLessThanOrEqual(initialDrift + 5)

    // Advance to Malam
    initialDrift = curRun.aiDriftRisk ?? 0
    useGameStore.getState().advancePhase()
    curRun = useGameStore.getState().currentRun!
    expect(curRun.phase).toBe('Malam')
    expect(curRun.aiDriftRisk).toBeGreaterThanOrEqual(initialDrift + 1)
    expect(curRun.aiDriftRisk).toBeLessThanOrEqual(initialDrift + 5)
    expect(curRun.phase).toBe('Malam')
    expect(curRun.aiDriftRisk).toBeGreaterThanOrEqual(initialDrift + 1)
    expect(curRun.aiDriftRisk).toBeLessThanOrEqual(initialDrift + 5)
  })

  it('checks AI splash progress behavior when task completes via tickRasheedAiTurn', () => {
    useGameStore.getState().initRun('CHR-10', 99)
    // Setup child task with parentId
    useGameStore.setState((s) => {
      if (!s.currentRun) return {}
      const childTask: TaskRunState = {
        ...s.currentRun.activeTasks[0],
        id: 'TSK-1001',
        isAiCompatible: true,
        progress: 40,
        targetProgress: 45,
        status: 'ACTIVE',
      }
      const parentTask: TaskRunState = {
        ...s.currentRun.activeTasks[1],
        id: 'TSK-1024',
        progress: 0,
        targetProgress: 180,
        status: 'ACTIVE',
      }
      // Attach parentId
      ;(childTask as any).parentId = 'TSK-1024'
      return {
        currentRun: {
          ...s.currentRun,
          aiSlotTaskId: 'TSK-1001',
          activeTasks: [childTask, parentTask, ...s.currentRun.activeTasks.slice(2)],
        },
      }
    })

    // Tick AI turn: childTask progress reaches 100% and remains ACTIVE awaiting player turnIn
    useGameStore.getState().tickRasheedAiTurn()
    const updated = useGameStore.getState().currentRun!
    const cTask = updated.activeTasks.find((t) => t.id === 'TSK-1001')!
    const pTask = updated.activeTasks.find((t) => t.id === 'TSK-1024')!

    expect(cTask.progress).toBe(cTask.targetProgress)
    expect(cTask.status).toBe('ACTIVE')

    // Player turns in the task via turnInTask() -> applies splash and completes task
    useGameStore.getState().turnInTask('TSK-1001')
    const updatedTurnIn = useGameStore.getState().currentRun!
    const cTaskDone = updatedTurnIn.activeTasks.find((t) => t.id === 'TSK-1001')!
    const pTaskDone = updatedTurnIn.activeTasks.find((t) => t.id === 'TSK-1024')!

    expect(cTaskDone.status).toBe('COMPLETED')
    // Parent should have received splash between 10% (18) and 15% (27)
    expect(pTaskDone.progress).toBeGreaterThanOrEqual(18)
    expect(pTaskDone.progress).toBeLessThanOrEqual(27)
    expect(updatedTurnIn.aiSlotTaskId).toBeNull()

    // Ticking again should NOT duplicate splash because aiSlotTaskId is cleared and task is COMPLETED
    const pProgBefore = pTaskDone.progress
    useGameStore.getState().tickRasheedAiTurn()
    const updated2 = useGameStore.getState().currentRun!
    const pProgAfter = updated2.activeTasks.find((t) => t.id === 'TSK-1024')!.progress
    expect(pProgAfter).toBe(pProgBefore)
  })

  it('verifies Sudoku Debug modal halts AI turn and resolveSudokuDebug(true) repairs crash and skips 2 phases', () => {
    useGameStore.getState().initRun('CHR-10', 101)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        aiSlotTaskId: 'TSK-1001',
        cycle: 3,
        phase: 'Siang',
        isAiCatastrophicCrash: true,
        isSudokuDebugOpen: true,
        modalQueue: ['SUDOKU_DEBUG'],
        aiDriftRisk: 35,
      } : null,
    }))

    // Attempting tickRasheedAiTurn during crash should immediately bail out
    useGameStore.getState().tickRasheedAiTurn()
    let run = useGameStore.getState().currentRun!
    expect(run.isAiCatastrophicCrash).toBe(true)
    expect(run.aiDriftRisk).toBe(35) // not incremented

    // Solve Sudoku successfully
    useGameStore.getState().resolveSudokuDebug(true)
    run = useGameStore.getState().currentRun!
    expect(run.isAiCatastrophicCrash).toBe(false)
    expect(run.isSudokuDebugOpen).toBe(false)
    // Drift is reduced by 50-100% of current drift (35 * 0.5 = 17.5)
    expect(run.aiDriftRisk).toBeLessThanOrEqual(18)
    // Sanksi Waktu: Advances 2 phases (Siang -> Sore -> Malam)
    expect(run.cycle).toBe(3)
    expect(run.phase).toBe('Malam')
    expect(run.modalQueue).not.toContain('SUDOKU_DEBUG')
  })
})

describe('Challenger M3.2 — 2. Nindya Studio Charrette & Studio Hangover Lifecycle', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('confirms Studio Charrette triggers strictly on cycles 4, 8, 12, 16 and nowhere else', () => {
    for (let c = 1; c <= 16; c++) {
      const isCharrette = isStudioCharretteCycle(c)
      if ([4, 8, 12, 16].includes(c)) {
        expect(isCharrette).toBe(true)
      } else {
        expect(isCharrette).toBe(false)
      }
    }
  })

  it('empirically verifies Studio Charrette gameplay effects: Immortal Energy 10, Joy 1, Stress 9, +40% progress buff, rest enabled as pass-turn', () => {
    useGameStore.getState().initRun('CHR-11', 505)
    let run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-11')

    // Inject Studio Charrette mode
    run = { ...run, isStudioCharrette: true, stats: { energy: 10, joy: 1, stress: 9 } }

    // 1. Rest is enabled as pass-turn: maintains immortal clamps (E:10, J:1, S:9) and preserves hand
    const restRes = applyRestToRun(run)
    expect(restRes.nextRun.stats.energy).toBe(10)
    expect(restRes.nextRun.stats.joy).toBe(1)
    expect(restRes.nextRun.stats.stress).toBe(9)
    expect(restRes.tookSleepRest).toBe(false)
    expect(restRes.skipNextPhase).toBe(false)

    // 2. Technique card costs 0 Energy and receives +40% progress while maintaining immortal clamps
    const cardRes = applyTechniqueToRun(run, 'TEK_01', run.activeTasks[0].id)
    // TEK_01 normally costs 3 Energy. Under Charrette, energy stays 10, Joy=1, Stress=9
    expect(cardRes.nextRun.stats.energy).toBe(10)
    expect(cardRes.nextRun.stats.joy).toBe(1)
    expect(cardRes.nextRun.stats.stress).toBe(9)
    // Check progress gain buff: TEK_01 base progress modified by Prestressed Mental Resilience & 1.4x Charrette buff
    const delta = cardRes.nextRun.actionHistory?.[0]?.deltaProgress?.[0]?.delta
    expect(delta).toBe(11)
  })

  it('empirically verifies Studio Hangover clamps on cycles 5, 9, 13 across full day (Energy <= 5, Joy <= 5, Stress >= 5)', () => {
    const testCases = [
      { cycle: 5, phase: 'Pagi' as const, stats: { energy: 8, joy: 6, stress: 3 }, expectedE: 5, expectedJ: 5, expectedS: 5 },
      { cycle: 5, phase: 'Siang' as const, stats: { energy: 8, joy: 6, stress: 3 }, expectedE: 5, expectedJ: 5, expectedS: 5 },
      { cycle: 9, phase: 'Sore' as const, stats: { energy: 4, joy: 4, stress: 7 }, expectedE: 4, expectedJ: 4, expectedS: 7 },
      { cycle: 13, phase: 'Malam' as const, stats: { energy: 10, joy: 9, stress: 2 }, expectedE: 5, expectedJ: 5, expectedS: 5 },
      { cycle: 4, phase: 'Pagi' as const, stats: { energy: 8, joy: 5, stress: 3 }, expectedE: 8, expectedJ: 5, expectedS: 3 }, // not hangover
    ]

    for (const tc of testCases) {
      const clamped = applyStudioHangoverClamps(tc.cycle, tc.phase, tc.stats)
      expect(clamped.energy).toBe(tc.expectedE)
      expect(clamped.joy).toBe(tc.expectedJ)
      expect(clamped.stress).toBe(tc.expectedS)
    }
  })

  it('simulates full transition from Cycle 4 Malam to Cycle 5 Pagi in useGameStore for Nindya', () => {
    useGameStore.getState().initRun('CHR-11', 77)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 4,
        phase: 'Malam',
        isStudioCharrette: true,
        stats: { energy: 6, joy: 5, stress: 4 },
      } : null,
    }))

    // Advance from Malam Cycle 4 to Pagi Cycle 5
    useGameStore.getState().advancePhase(true, false, true)
    const run = useGameStore.getState().currentRun!

    expect(run.cycle).toBe(5)
    expect(run.phase).toBe('Pagi')
    expect(run.isStudioCharrette).toBe(false)
    expect(run.isStudioHangover).toBe(true)
    expect(run.stats.energy).toBeLessThanOrEqual(5)
    expect(run.stats.joy).toBeLessThanOrEqual(5)
    expect(run.stats.stress).toBeGreaterThanOrEqual(5)
  })
})

describe('Challenger M3.2 — 3. Mahika Code Blue & Revival Mechanics', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('verifies Mahika rest scaling: +50% at 0 critical stacks, -33%/stack penalty', () => {
    // 0 critical stacks: +50% energy
    const r0 = calcMahikaRestRecovery(4, 2, 0)
    expect(r0.energy).toBe(6) // 4 * 1.5 = 6
    expect(r0.joy).toBe(2)

    // 1 stack: -33%
    const r1 = calcMahikaRestRecovery(4, 2, 1)
    expect(r1.energy).toBe(3) // 4 * 0.67 = 2.68 ~ 3
    expect(r1.joy).toBe(1) // 2 * 0.67 = 1.34 ~ 1

    // 3 stacks: -100% (Spaced Out)
    const r3 = calcMahikaRestRecovery(4, 2, 3)
    expect(r3.energy).toBe(0)
    expect(r3.joy).toBe(0)
  })

  it('verifies Code Blue triggers strictly when critical stacks reach 3', () => {
    expect(checkCodeBlueTrigger(0)).toBe(false)
    expect(checkCodeBlueTrigger(2)).toBe(false)
    expect(checkCodeBlueTrigger(3)).toBe(true)
    expect(checkCodeBlueTrigger(5)).toBe(true)
  })

  it('simulates Code Blue phase override: E=1, J=1, Rerolls=0, HandSize=0 (except 50% Revival)', () => {
    useGameStore.getState().initRun('CHR-08', 888)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        criticalStacks: 2,
        stats: { energy: 7, joy: 3, stress: 10 },
      } : null,
    }))

    // Advance phase with stress >= 10, bringing critical stacks from 2 to 3
    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!

    expect(run.criticalStacks).toBe(3)
    expect(run.isCodeBlue).toBe(true)
    expect(run.stats.energy).toBe(1)
    expect(run.stats.joy).toBe(1)
    expect(run.rerollsLeft).toBe(0)
    expect(run.modalQueue).toContain('CRITICAL_CONDITION_NOTICE')
  })

  it('statistically verifies Revival draw probability is exactly 33% during Code Blue', () => {
    const rng = createRng(3333)
    let revivalDraws = 0
    const TRIALS = 10000
    for (let i = 0; i < TRIALS; i++) {
      if (rollRevivalDraw(rng)) revivalDraws++
    }
    const rate = revivalDraws / TRIALS
    expect(rate).toBeGreaterThan(0.315)
    expect(rate).toBeLessThan(0.345)
  })

  it('verifies pure engine executeRevival clears stress -6, joy -1, energy 0, critical 0, and exits Code Blue', () => {
    const rev = executeRevival(14, 1)
    expect(rev.newStress).toBe(8)
    expect(rev.newJoy).toBe(0)
    expect(rev.newEnergy).toBe(0)
    expect(rev.criticalStacks).toBe(0)
    expect(rev.exitCodeBlue).toBe(true)
  })

  it('verifies store executeRevivalAction resets Code Blue, clears critical, advances to next Pagi, sets E=0', () => {
    useGameStore.getState().initRun('CHR-08', 999)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 3,
        phase: 'Siang',
        isCodeBlue: true,
        criticalStacks: 3,
        stats: { energy: 1, joy: 1, stress: 14 },
      } : null,
    }))

    useGameStore.getState().executeRevivalAction()
    const run = useGameStore.getState().currentRun!

    expect(run.cycle).toBe(4)
    expect(run.phase).toBe('Pagi')
    expect(run.isCodeBlue).toBe(false)
    expect(run.criticalStacks).toBe(0)
    expect(run.stats.energy).toBe(0)
    expect(run.stats.joy).toBe(0)
    expect(run.stats.stress).toBe(8)
  })

  it('strictly enforces Mahika prohibition from using Clutch Submit (85% rule)', () => {
    // Engine function returns false unconditionally
    expect(canMahikaClutchSubmit()).toBe(false)
  })

  it('empirically verifies Mahika Triage bonus (+15% / +30% / +45%)', () => {
    const totalBabak = 27
    // 1st third: remaining 20..27 -> 15%
    expect(calcTriageProgressBonus(25, totalBabak)).toBe(0.15)
    // 2nd third: remaining 10..18 -> 30%
    expect(calcTriageProgressBonus(14, totalBabak)).toBe(0.30)
    // 3rd third: remaining 1..9 -> 45%
    expect(calcTriageProgressBonus(5, totalBabak)).toBe(0.45)
  })

  it('empirically verifies Mahika Veni Vidi Vici permanent scaling (+3% U, +4% P per task)', () => {
    const v0 = calcVeniVidiViciBonus(0)
    expect(v0.understandingMult).toBe(1.0)
    expect(v0.progressMult).toBe(1.0)

    const v5 = calcVeniVidiViciBonus(5)
    expect(v5.understandingMult).toBeCloseTo(1.15, 2)
    expect(v5.progressMult).toBeCloseTo(1.20, 2)

    const v10 = calcVeniVidiViciBonus(10)
    expect(v10.understandingMult).toBeCloseTo(1.30, 2)
    expect(v10.progressMult).toBeCloseTo(1.40, 2)
  })
})

describe('Challenger M3.2 — 4. Empirical Turn Advance & Lifecycle Invariants', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('empirically verifies Rasheed AI progress splash to parent task during advancePhase()', () => {
    useGameStore.getState().initRun('CHR-10', 99)
    useGameStore.setState((s) => {
      if (!s.currentRun) return {}
      const childTask: TaskRunState = {
        ...s.currentRun.activeTasks[0],
        id: 'TSK-1001',
        isAiCompatible: true,
        progress: 40,
        targetProgress: 45,
        status: 'ACTIVE',
      }
      const parentTask: TaskRunState = {
        ...s.currentRun.activeTasks[1],
        id: 'TSK-1024',
        progress: 10,
        targetProgress: 180,
        status: 'ACTIVE',
      }
      ;(childTask as any).parentId = 'TSK-1024'
      return {
        currentRun: {
          ...s.currentRun,
          cycle: 1,
          phase: 'Pagi',
          aiSlotTaskId: 'TSK-1001',
          activeTasks: [childTask, parentTask, ...s.currentRun.activeTasks.slice(2)],
        },
      }
    })

    // Advance phase from Pagi -> Siang (daytime phase advance triggers applyExpertPhaseAdvance)
    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!
    const cTask = run.activeTasks.find((t) => t.id === 'TSK-1001')!
    const pTask = run.activeTasks.find((t) => t.id === 'TSK-1024')!

    expect(cTask.progress).toBe(cTask.targetProgress)
    expect(cTask.status).toBe('ACTIVE')

    // Player turns in the task, releasing splash to parent
    useGameStore.getState().turnInTask('TSK-1001')
    const postTurnInRun = useGameStore.getState().currentRun!
    const cTaskDone = postTurnInRun.activeTasks.find((t) => t.id === 'TSK-1001')!
    const pTaskDone = postTurnInRun.activeTasks.find((t) => t.id === 'TSK-1024')!

    expect(cTaskDone.status).toBe('COMPLETED')
    // Parent task must receive splash (10% to 15% of 180 = 18..27; initial 10 -> 28..37)
    expect(pTaskDone.progress).toBeGreaterThanOrEqual(28)
    expect(pTaskDone.progress).toBeLessThanOrEqual(37)
    expect(postTurnInRun.aiSlotTaskId).toBeNull()
  })

  it('empirically verifies Rasheed API Error debuff halts AI progress during advancePhase()', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => {
      if (!s.currentRun) return {}
      const childTask: TaskRunState = {
        ...s.currentRun.activeTasks[0],
        id: 'TSK-1001',
        isAiCompatible: true,
        progress: 20,
        targetProgress: 45,
        status: 'ACTIVE',
      }
      return {
        currentRun: {
          ...s.currentRun,
          cycle: 1,
          phase: 'Pagi',
          aiSlotTaskId: 'TSK-1001',
          aiDriftRisk: 0,
          isAiCatastrophicCrash: true,
          activeTasks: [childTask, ...s.currentRun.activeTasks.slice(1)],
        },
      }
    })

    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!
    const task = run.activeTasks.find((t) => t.id === 'TSK-1001')!
    // AI progress must be strictly halted (0 progress gained) when AI is crashed
    expect(task.progress).toBe(20)
  })

  it('empirically verifies Rasheed Event Immunity: EVT_01 and EVT_04 are never assigned to Rasheed', () => {
    // Find seeds that produce EVT_01 and EVT_04
    let seed01: number | null = null
    let seed04: number | null = null
    for (let s = 1; s < 10000; s++) {
      const rng = createRng(s + 2 * 31 + 1 * 7)
      const ev = rollCampusEvent(2, 'Siang', rng)
      if (ev === 'EVT_01' && !seed01) seed01 = s
      if (ev === 'EVT_04' && !seed04) seed04 = s
      if (seed01 && seed04) break
    }
    expect(seed01).not.toBeNull()
    expect(seed04).not.toBeNull()

    // Test EVT_01 immunity
    useGameStore.getState().initRun('CHR-10', seed01!)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, cycle: 2, phase: 'Pagi', pendingEventId: null } : null,
    }))
    useGameStore.getState().advancePhase()
    expect(useGameStore.getState().currentRun!.pendingEventId).toBeNull()

    // Non-immune character CHR-01 receives EVT_01 with exact same seed
    useGameStore.getState().initRun('CHR-01', seed01!)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, cycle: 2, phase: 'Pagi', pendingEventId: null } : null,
    }))
    useGameStore.getState().advancePhase()
    expect(useGameStore.getState().currentRun!.pendingEventId).toBe('EVT_01')

    // Test EVT_04 immunity
    useGameStore.getState().initRun('CHR-10', seed04!)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, cycle: 2, phase: 'Pagi', pendingEventId: null } : null,
    }))
    useGameStore.getState().advancePhase()
    expect(useGameStore.getState().currentRun!.pendingEventId).toBeNull()
  })

  it('empirically verifies Mahika Code Blue suppresses Burnout DO and enforces 3 critical stacks threshold', () => {
    // 1. In standard phases, Mahika burnout threshold is suppressed, enters Code Blue upon accumulating 3 critical stacks
    useGameStore.getState().initRun('CHR-08', 444)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        criticalStacks: 1,
        burnoutStreak: 3,
        stats: { energy: 5, joy: 2, stress: 10 },
      } : null,
    }))
    useGameStore.getState().advancePhase()
    let run = useGameStore.getState().currentRun!
    expect(run.burnoutStreak).toBe(4)
    expect(run.criticalStacks).toBe(2)
    expect(run.gameState).not.toBe('STATE_GAME_OVER')

    // At criticalStacks 2 with stress 10, advancing triggers Code Blue (reaches 3 stacks) instead of direct Game Over
    useGameStore.getState().advancePhase()
    run = useGameStore.getState().currentRun!
    expect(run.criticalStacks).toBe(3)
    expect(run.isCodeBlue).toBe(true)
    expect(run.gameState).not.toBe('STATE_GAME_OVER')

    // 2. Under Code Blue, Burnout DO is completely suppressed until 8 phases elapse without Revival
    useGameStore.getState().initRun('CHR-08', 555)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        isCodeBlue: true,
        criticalStacks: 3,
        codeBluePhasesCount: 4,
        burnoutStreak: 6,
        stats: { energy: 1, joy: 1, stress: 10 },
      } : null,
    }))
    useGameStore.getState().advancePhase()
    run = useGameStore.getState().currentRun!
    expect(run.isCodeBlue).toBe(true)
    expect(run.codeBluePhasesCount).toBe(5)
    expect(run.gameState).not.toBe('STATE_GAME_OVER')

    // 3. Reaching 8 phases in Code Blue triggers Burnout Relapse (END_07)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        codeBluePhasesCount: 7,
      } : null,
    }))
    useGameStore.getState().advancePhase()
    run = useGameStore.getState().currentRun!
    expect(run.gameState).toBe('STATE_GAME_OVER')
    expect(run.finalEndingId).toBe('END_07')
  })

  it('empirically verifies Bhumi Overwhelmed checks during advancePhase()', () => {
    // Find seed that triggers Overwhelmed for 20 burden stacks (20 * 0.0075 = 0.15)
    let oSeed = 1
    for (let s = 1; s < 5000; s++) {
      const rng = createRng(s + 1 * 19 + 20 * 3 + 5)
      if (rng() < 20 * 0.0075) {
        oSeed = s
        break
      }
    }

    useGameStore.getState().initRun('CHR-07', oSeed)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 1,
        phase: 'Pagi',
        burdenStacks: 20,
        energyReserve: 7,
        stats: { energy: 8, joy: 5, stress: 3 },
        modalQueue: [],
      } : null,
    }))

    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!

    expect(run.isOverwhelmed).toBe(true)
    expect(run.overwhelmedCyclesLeft).toBe(1)
    expect(run.burdenStacks).toBe(0)
    expect(run.energyReserve).toBe(0)
    expect(run.stats.stress).toBeGreaterThanOrEqual(4)
    expect(run.stats.energy).toBeLessThanOrEqual(4)
    expect(run.stats.joy).toBeLessThanOrEqual(1)
    expect(run.modalQueue).toContain('CRITICAL_CONDITION_NOTICE')
  })

  it('stress tests multi-cycle playthrough (16 full cycles) with Rasheed AI slot and Sudoku debug', () => {
    useGameStore.getState().initRun('CHR-10', 8080)
    let run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-10')

    // Find and assign AI task
    const aiTask = run.activeTasks.find((t) => t.isAiCompatible || t.name.includes('[AI]'))!
    useGameStore.getState().setAiSlotTask(aiTask.id)

    // Simulate 64 phase advances (16 cycles x 4 phases)
    for (let step = 0; step < 64; step++) {
      let state = useGameStore.getState().currentRun
      if (!state || state.gameState === 'STATE_GAME_OVER' || state.gameState === 'STATE_RUN_COMPLETE' || state.gameState === 'STATE_FINALE_CLIMAX') {
        break
      }

      // If Sudoku debug triggered, solve it
      if (state.isAiCatastrophicCrash || state.modalQueue?.includes('SUDOKU_DEBUG')) {
        useGameStore.getState().resolveSudokuDebug(true)
        state = useGameStore.getState().currentRun
        if (!state) break
      }

      // Advance phase (sleeping at night if needed)
      useGameStore.getState().advancePhase(true, false, true)

      state = useGameStore.getState().currentRun
      if (!state) break

      // Assert numerical integrity invariants
      expect(Number.isNaN(state.stats.energy)).toBe(false)
      expect(Number.isNaN(state.stats.joy)).toBe(false)
      expect(Number.isNaN(state.stats.stress)).toBe(false)
      expect(state.stats.energy).toBeGreaterThanOrEqual(0)
      expect(state.stats.joy).toBeGreaterThanOrEqual(0)
      expect(state.stats.stress).toBeGreaterThanOrEqual(0)
    }

    const finalState = useGameStore.getState().currentRun!
    expect(finalState.cycle).toBeGreaterThanOrEqual(1)
    expect(finalState.cycle).toBeLessThanOrEqual(16)
  })
})

