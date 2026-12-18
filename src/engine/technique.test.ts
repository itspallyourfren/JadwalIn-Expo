import { describe, expect, it } from 'vitest'
import { calculateTechniqueEffect, calcEffectiveCardEnergy, calcEffectiveCardStats, getEnergyColor, getStatColor, getTechniqueData } from './technique'
import { evaluatePhaseConditions } from '../store/gameTurn'
import type { ActiveRunState, TaskRunState } from '../data/types'

const createMockRun = (overrides?: Partial<ActiveRunState>): ActiveRunState => {
  const mockTask: TaskRunState = {
    id: 'TSK-0101', characterId: 'CHR-01', course: 'Komunikasi Massa', name: 'Paper Analisis Media',
    scale: 'Kecil', targetUnderstanding: 30, targetProgress: 40, progress: 10, lifespanBabak: 8, remainingBabak: 8, status: 'ACTIVE',
    spawnRange: { minCycle: 1, maxCycle: 4 }, probability: 'Pasti',
  }
  return {
    seed: 12345, rngState: 1, gameState: 'STATE_ACTION_SELECT', characterId: 'CHR-01', cycle: 1, phase: 'Siang',
    stats: { energy: 8, joy: 6, stress: 2 }, activeTasks: [mockTask],
    courseUnderstanding: { 'Komunikasi Massa': 20, 'Metode Penelitian': 10 },
    deck: ['TEK_01', 'TEK_02'], drawPile: ['TEK_01'], hand: ['TEK_01', 'TEK_02'], discardPile: [], exhaustPile: [],
    rerollsLeft: 2, thinningUsed: false, absenceCount: 0, burnoutStreak: 0, apathyStreak: 0, activeConditions: [],
    selectedTaskId: 'TSK-0101', lectureActive: false, pendingEventId: null, actionHistory: [], finalEndingId: null,
    finalGpa: 0, finalScore: 0, ...overrides,
  }
}

describe('calculateTechniqueEffect engine - TEK_01 to TEK_35', () => {
  const rng = () => 0.5

  it('calculates TEK_01 Pomodoro with 0.15 scaling understanding bonus', () => {
    const run = createMockRun()
    const res = calculateTechniqueEffect(run, 'TEK_01', 'TSK-0101', rng)
    // base und 4 + round(20 * 0.15 = 3) = 7
    expect(res.extraUnderstanding).toBe(7)
    expect(res.energyCost).toBe(-3)
  })

  it('calculates TEK_02 Task Chunking splitting task into 3 sub-tasks with progressGain bonus', () => {
    const run = createMockRun()
    run.activeTasks[0].targetProgress = 30
    run.activeTasks[0].progress = 5
    const res = calculateTechniqueEffect(run, 'TEK_02', 'TSK-0101', rng)
    expect(res.chunkedTasks?.length).toBe(3)
    expect(res.chunkedTasks?.[0].targetProgress).toBe(10) // 30 / 3 = 10
    expect(res.chunkedTasks?.[0].progress).toBe(7) // ceil((5 + 15) / 3) = 7
    expect(res.chunkedTasks?.[0].name).toContain('[Chunk-1]')
  })

  it('does not re-chunk already chunked tasks', () => {
    const run = createMockRun()
    run.activeTasks[0].name = '[Chunk-1] Makalah Teori Belajar'
    const res = calculateTechniqueEffect(run, 'TEK_02', 'TSK-0101', rng)
    expect(res.chunkedTasks).toBeUndefined()
  })

  it('does not allow TEK_02 to chunk Tugas Akhir', () => {
    const taTask: TaskRunState = {
      id: 'TSK-0104', characterId: 'CHR-01', course: 'Tugas Akhir Skripsi', name: 'Skripsi Akhir',
      scale: 'Tugas Akhir', targetUnderstanding: 60, targetProgress: 100, progress: 20,
      lifespanBabak: 16, remainingBabak: 16, status: 'ACTIVE',
      spawnRange: { minCycle: 8, maxCycle: 12 }, probability: 'Pool TA (Pasti)',
    }
    const run = createMockRun({ activeTasks: [taTask] })
    const res = calculateTechniqueEffect(run, 'TEK_02', 'TSK-0104', rng)
    expect(res.chunkedTasks).toBeUndefined()
  })

  it('calculates TEK_03 Temptation Bundling with +2 Joy, -1 Stress and creates buff_temptation_bundling', () => {
    const run = createMockRun({ stats: { energy: 7, joy: 4, stress: 5 } })
    const res = calculateTechniqueEffect(run, 'TEK_03', 'TSK-0101', rng)
    expect(res.nextJoy).toBe(6) // 4 + 2
    expect(res.nextStress).toBe(4) // 5 - 1
    expect(res.newConditions.some((c) => c.key === 'buff_temptation_bundling')).toBe(true)

    // Test that buff_temptation_bundling prevents joy loss on study cards
    const runProtected = createMockRun({
      stats: { energy: 7, joy: 7, stress: 3 },
      activeConditions: [{ key: 'buff_temptation_bundling', name: 'Temptation Bundling', durationTurns: 2 }],
    })
    // TEK_02 has joy -2
    const resProtected = calculateTechniqueEffect(runProtected, 'TEK_02', 'TSK-0101', rng)
    expect(resProtected.nextJoy).toBe(7) // Joy loss is completely negated!
  })

  it('calculates TEK_04 Zeigarnik bonus +12 when understanding < 30', () => {
    const run = createMockRun()
    const res = calculateTechniqueEffect(run, 'TEK_04', 'TSK-0101', rng)
    // base und 3 + 12 = 15
    expect(res.extraUnderstanding).toBe(15)
  })

  it('calculates TEK_05 Seinfeld streak bonus on progress and joy', () => {
    // Streak 1 (base, joy 0)
    const run1 = createMockRun({ stats: { energy: 8, joy: 6, stress: 2 } })
    const res1 = calculateTechniqueEffect(run1, 'TEK_05', 'TSK-0101', rng)
    expect(res1.progressGain).toBe(10) // 8 * 1.2 = 9.6 -> 10
    expect(res1.nextJoy).toBe(6) // 6 + 0
    expect(res1.newConditions[0]).toMatchObject({ key: 'seinfeld_streak', name: 'Seinfeld Streak x1', durationTurns: 2 })

    // Streak 2 (bonus +4 prog, no joy loss)
    const run2 = createMockRun({
      stats: { energy: 8, joy: 6, stress: 2 },
      activeConditions: [{ key: 'seinfeld_streak', name: 'Seinfeld Streak x1', durationTurns: 1 }],
    })
    const res2 = calculateTechniqueEffect(run2, 'TEK_05', 'TSK-0101', rng)
    expect(res2.progressGain).toBe(14) // 10 base + 4 bonus = 14
    expect(res2.nextJoy).toBe(6)
    expect(res2.newConditions[0]).toMatchObject({ key: 'seinfeld_streak', name: 'Seinfeld Streak x2', durationTurns: 2 })

    // Streak 3 (bonus +6 prog, no joy loss)
    const run3 = createMockRun({
      stats: { energy: 8, joy: 6, stress: 2 },
      activeConditions: [{ key: 'seinfeld_streak', name: 'Seinfeld Streak x2', durationTurns: 1 }],
    })
    const res3 = calculateTechniqueEffect(run3, 'TEK_05', 'TSK-0101', rng)
    expect(res3.progressGain).toBe(16) // 10 base + 6 bonus = 16
    expect(res3.nextJoy).toBe(6)
    expect(res3.newConditions[0]).toMatchObject({ key: 'seinfeld_streak', name: 'Seinfeld Streak x3', durationTurns: 2 })
  })

  it('calculates TEK_06 Rule of 85 with +22 base progress below 85% and drops to 1 at >=85% or on Tugas Akhir', () => {
    const runMid = createMockRun()
    runMid.activeTasks[0].progress = 25 // 25/40 = 62.5% (< 85%)
    const resMid = calculateTechniqueEffect(runMid, 'TEK_06', 'TSK-0101', rng)
    expect(resMid.targetCompletedInstant).toBe(false)
    expect(resMid.progressGain).toBe(26) // 22 * 1.2 = 26.4 -> 26
    expect(resMid.nextStress).toBe(6) // 2 + 4
    expect(resMid.nextJoy).toBe(4) // 6 - 2

    const runHigh = createMockRun()
    runHigh.activeTasks[0].progress = 34 // 34/40 = 85% (>= 85%)
    const resHigh = calculateTechniqueEffect(runHigh, 'TEK_06', 'TSK-0101', rng)
    expect(resHigh.targetCompletedInstant).toBe(false)
    expect(resHigh.progressGain).toBe(1)
  })

  it('calculates TEK_07 Ulysses Pact doubling progress at night', () => {
    const run = createMockRun({ phase: 'Malam' })
    const res = calculateTechniqueEffect(run, 'TEK_07', 'TSK-0101', rng)
    expect(res.progressGain).toBeGreaterThanOrEqual(20)
  })

  it('calculates TEK_08 10-Minute Rule 50:50 RNG roll when Joy > 3', () => {
    const run = createMockRun({ stats: { energy: 8, joy: 7, stress: 2 } })
    const rngProg = () => 0.2
    const resProg = calculateTechniqueEffect(run, 'TEK_08', 'TSK-0101', rngProg)
    expect(resProg.progressGain).toBe(30)

    const rngUnd = () => 0.8
    const resUnd = calculateTechniqueEffect(run, 'TEK_08', 'TSK-0101', rngUnd)
    expect(resUnd.extraUnderstanding + (resUnd.splashCourse?.amount ?? 0)).toBe(21)
  })

  it('calculates TEK_09 Eat That Frog dynamic inverse scaling', () => {
    const runLow = createMockRun()
    runLow.activeTasks[0].progress = 5 // 5/40 = 12.5% < 25%
    const resLow = calculateTechniqueEffect(runLow, 'TEK_09', 'TSK-0101', rng)
    expect(resLow.progressGain).toBe(26)

    const runHigh = createMockRun()
    runHigh.activeTasks[0].progress = 30 // 30/40 = 75% >= 60%
    const resHigh = calculateTechniqueEffect(runHigh, 'TEK_09', 'TSK-0101', rng)
    expect(resHigh.progressGain).toBe(16)
    expect(resLow.progressGain).toBeGreaterThan(resHigh.progressGain)
  })

  it('calculates TEK_10 Pareto 80/20 scaling bonus max 25', () => {
    const run = createMockRun({ courseUnderstanding: { 'Komunikasi Massa': 15 } })
    const res = calculateTechniqueEffect(run, 'TEK_10', 'TSK-0101', rng)
    expect(res.extraUnderstanding).toBe(13)
  })

  it('calculates TEK_12 Time Blocking with 2-turn duration, +25% progress and -1 energy cost', () => {
    const run = createMockRun({ phase: 'Pagi' })
    const res = calculateTechniqueEffect(run, 'TEK_12', 'TSK-0101', rng)
    expect(res.energyCost).toBe(-4)
    expect(res.nextJoy).toBe(3) // 6 - 3
    expect(res.nextStress).toBe(5) // 2 + 3
    expect(res.newConditions[0]).toMatchObject({ key: 'buff_time_blocking', durationTurns: 2 })

    const runActive = createMockRun({
      activeConditions: [{ key: 'buff_time_blocking', name: 'Time Blocking', durationTurns: 2 }],
    })
    const resBoosted = calculateTechniqueEffect(runActive, 'TEK_01', 'TSK-0101', rng)
    // TEK_01 progress 9 * (1.2 + 0.25 = 1.45) = 13.05 -> 13, energy -3 + 1 = -2
    expect(resBoosted.progressGain).toBe(13)
    expect(resBoosted.energyCost).toBe(-2)
  })

  it('calculates TEK_13 WOOP converting stress to joy 1:1 and capping future stress gain', () => {
    const run = createMockRun({ stats: { energy: 7, joy: 2, stress: 7 } })
    const res = calculateTechniqueEffect(run, 'TEK_13', 'TSK-0101', rng)
    expect(res.nextStress).toBe(4) // 7 - 3
    expect(res.nextJoy).toBe(5) // 2 + 3
    expect(res.newConditions.some((c) => c.key === 'buff_woop')).toBe(true)

    // Test that buff_woop caps future stress gain to +1
    const runWoop = createMockRun({
      stats: { energy: 7, joy: 5, stress: 4 },
      activeConditions: [{ key: 'buff_woop', name: 'WOOP', durationTurns: 2 }],
    })
    // TEK_02 has stress +3
    const resWoop = calculateTechniqueEffect(runWoop, 'TEK_02', 'TSK-0101', rng)
    expect(resWoop.nextStress).toBe(5) // 4 + 1 (capped!)
  })

  it('calculates TEK_14 Premortem locking stress to 9 and buffing with E:-4, J:-3, S:+4', () => {
    const run = createMockRun({ stats: { energy: 7, joy: 5, stress: 3 } })
    const res = calculateTechniqueEffect(run, 'TEK_14', 'TSK-0101', rng)
    expect(res.energyCost).toBe(-4)
    expect(res.nextJoy).toBe(2) // 5 - 3
    expect(res.nextStress).toBe(9) // locked to 9
    expect(res.newConditions.some((c) => c.key === 'buff_premortem')).toBe(true)
  })

  it('calculates TEK_15 Feynman buffing understanding by +25% and +2 instant if Stress <= 3', () => {
    const runLowStress = createMockRun({
      stats: { energy: 8, joy: 6, stress: 3 },
      activeConditions: [{ key: 'buff_feynman', name: 'Metode Feynman (+25% Paham)', durationTurns: 3 }],
    })
    const resLow = calculateTechniqueEffect(runLowStress, 'TEK_15', 'TSK-0101', rng)
    expect(resLow.extraUnderstanding).toBe(15) // round(10 * 1.25) + 2 = 15

    const runHighStress = createMockRun({
      stats: { energy: 8, joy: 6, stress: 5 },
      activeConditions: [{ key: 'buff_feynman', name: 'Metode Feynman (+25% Paham)', durationTurns: 3 }],
    })
    const resHigh = calculateTechniqueEffect(runHighStress, 'TEK_15', 'TSK-0101', rng)
    expect(resHigh.extraUnderstanding).toBe(13) // round(10 * 1.25) = 13
  })

  it('calculates TEK_16 Active Recall bonus 17% understanding and base 7 progress', () => {
    const run = createMockRun({ courseUnderstanding: { 'Komunikasi Massa': 100 } })
    const res = calculateTechniqueEffect(run, 'TEK_16', 'TSK-0101', rng)
    // base und 6 + round(100 * 0.17 = 17) = 23; base progress 7 * 2.0 = 14
    expect(res.extraUnderstanding).toBe(23)
    expect(res.progressGain).toBe(14)
  })

  it('calculates TEK_17 SQ3R Method as Deep Night Session without skipping next phase', () => {
    const run = createMockRun({ phase: 'Malam' })
    const res = calculateTechniqueEffect(run, 'TEK_17', 'TSK-0101', rng)
    expect(res.skipNextPhase).toBe(false)
    expect(res.progressGain).toBe(18) // 15 * 1.2 = 18
    expect(res.extraUnderstanding).toBe(8)
    expect(res.energyCost).toBe(-6) // -5 - 1 (Raden CHR-01 night trait)
  })

  it('calculates TEK_18 Blurting providing 4x understanding splash progress to active tasks', () => {
    const run = createMockRun({
      activeConditions: [{ key: 'buff_blurting', name: 'Blurting', durationTurns: 2 }],
    })
    const res = calculateTechniqueEffect(run, 'TEK_01', 'TSK-0101', rng)
    expect(res.splashProgress).toBe(28)
  })

  it('calculates TEK_20 Leitner System with 3-box tiered progression', () => {
    // Kotak 1: 11 understanding
    const run1 = createMockRun({ stats: { energy: 8, joy: 6, stress: 2 } })
    const res1 = calculateTechniqueEffect(run1, 'TEK_20', 'TSK-0101', rng)
    expect(res1.extraUnderstanding).toBe(11)
    expect(res1.nextJoy).toBe(4) // 6 - 2
    expect(res1.newConditions[0]).toMatchObject({ key: 'leitner_box_count', name: 'Leitner Kotak 1' })

    // Kotak 2: 16 understanding + 1 Joy
    const run2 = createMockRun({
      stats: { energy: 8, joy: 6, stress: 2 },
      activeConditions: [{ key: 'leitner_box_count', name: 'Leitner Kotak 1', durationTurns: -1 }],
    })
    const res2 = calculateTechniqueEffect(run2, 'TEK_20', 'TSK-0101', rng)
    expect(res2.extraUnderstanding).toBe(16)
    expect(res2.nextJoy).toBe(5) // 6 - 2 + 1 = 5
    expect(res2.newConditions[0]).toMatchObject({ key: 'leitner_box_count', name: 'Leitner Kotak 2' })

    // Kotak 3: 21 understanding + 2 Joy, -1 Stress
    const run3 = createMockRun({
      stats: { energy: 8, joy: 6, stress: 2 },
      activeConditions: [{ key: 'leitner_box_count', name: 'Leitner Kotak 2', durationTurns: -1 }],
    })
    const res3 = calculateTechniqueEffect(run3, 'TEK_20', 'TSK-0101', rng)
    expect(res3.extraUnderstanding).toBe(21)
    expect(res3.nextJoy).toBe(6) // 6 - 2 + 2 = 6
    expect(res3.nextStress).toBe(3) // 2 + 2 - 1 = 3
    expect(res3.newConditions[0]).toMatchObject({ key: 'leitner_box_count', name: 'Leitner Kotak 3' })
  })

  it('calculates TEK_22 Dual Coding splashing 100% full understanding to other course', () => {
    const run = createMockRun()
    const res = calculateTechniqueEffect(run, 'TEK_22', 'TSK-0101', rng)
    expect(res.splashCourse).toBeDefined()
    expect(res.splashCourse?.course).toBe('Metode Penelitian')
    expect(res.splashCourse?.amount).toBe(10)
  })

  it('calculates TEK_23 Side Hustle exclusive reducing mental burden and supports mild -1 Joy roll', () => {
    const run = createMockRun({ characterId: 'CHR-04' })
    const res = calculateTechniqueEffect(run, 'TEK_23', 'TSK-0101', () => 0.95) // subRoll 5 -> -1 Joy
    expect(res.newConditions.some((c) => c.key === 'buff_side_hustle')).toBe(true)
    expect(res.fabianSideHustleResult).toEqual({ type: 'JOY', amount: -1 })
    expect(res.nextJoy).toBe(8) // 6 + 3 - 1 = 8
  })

  it('calculates TEK_24 Exhaust SKS (+30 TA <85%, 0 TA >=85%, +70 non-TA)', () => {
    const taTask: TaskRunState = {
      id: 'TSK-0104', characterId: 'CHR-01', course: 'Tugas Akhir Skripsi', name: 'Skripsi Akhir',
      scale: 'Tugas Akhir', targetUnderstanding: 60, targetProgress: 100, progress: 20,
      lifespanBabak: 16, remainingBabak: 16, status: 'ACTIVE',
      spawnRange: { minCycle: 8, maxCycle: 12 }, probability: 'Pool TA (Pasti)',
    }
    const run = createMockRun({
      activeTasks: [taTask, ...createMockRun().activeTasks],
      phase: 'Malam',
    })
    const resTaUnder = calculateTechniqueEffect(run, 'TEK_24', 'TSK-0104', rng)
    expect(resTaUnder.course).toBe('Tugas Akhir Skripsi')
    expect(resTaUnder.progressGain).toBe(30)

    const runTaOver = createMockRun({
      activeTasks: [{ ...taTask, progress: 85 }, ...createMockRun().activeTasks],
      phase: 'Malam',
    })
    const resTaOver = calculateTechniqueEffect(runTaOver, 'TEK_24', 'TSK-0104', rng)
    expect(resTaOver.progressGain).toBe(0)

    const resRegular = calculateTechniqueEffect(run, 'TEK_24', 'TSK-0101', rng)
    expect(resRegular.course).toBe('Komunikasi Massa')
    expect(resRegular.progressGain).toBe(70)
  })

  it('calculates TEK_21 Mind Mapping +33% progress multiplier', () => {
    const run = createMockRun({
      activeConditions: [{ key: 'buff_mind_mapping', name: 'Mind Mapping (+33% Progres)', durationTurns: 3 }],
    })
    const res = calculateTechniqueEffect(run, 'TEK_01', 'TSK-0101', rng)
    expect(res.progressGain).toBe(14)
  })

  it('calculates TEK_25 Matriks Eisenhower adding +8 flat progress condition', () => {
    const run = createMockRun()
    const res = calculateTechniqueEffect(run, 'TEK_25', 'TSK-0101', rng)
    expect(res.newConditions.some((c) => c.key === 'buff_eisenhower')).toBe(true)

    const runWithBuff = createMockRun({
      activeConditions: [{ key: 'buff_eisenhower', name: 'Matriks Eisenhower (+8 Progres)', durationTurns: 3 }],
    })
    const resAction = calculateTechniqueEffect(runWithBuff, 'TEK_01', 'TSK-0101', rng)
    expect(resAction.progressGain).toBe(19)
  })

  it('calculates TEK_26 Structured Procrastination giving +3 Joy and +15 flat target progress to up to 2 other active tasks', () => {
    const task2: TaskRunState = {
      id: 'TSK-0102', characterId: 'CHR-01', course: 'Metode Penelitian', name: 'Tugas Riset',
      scale: 'Sedang', targetUnderstanding: 40, targetProgress: 50, progress: 10, lifespanBabak: 8, remainingBabak: 8, status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 6 }, probability: 'Sedang',
    }
    const run = createMockRun({ activeTasks: [createMockRun().activeTasks[0], task2], stats: { energy: 8, joy: 5, stress: 2 } })
    const res = calculateTechniqueEffect(run, 'TEK_26', 'TSK-0101', rng)
    expect(res.nextJoy).toBe(8)
    expect(res.otherTasksBonus?.[0].progressDelta).toBe(15)
  })

  it('calculates TEK_27 Action Method Sprint adding +6 progress when energy >= 8', () => {
    const runAtThreshold = createMockRun({ stats: { energy: 8, joy: 6, stress: 2 } })
    const resAtThreshold = calculateTechniqueEffect(runAtThreshold, 'TEK_27', 'TSK-0101', rng)
    expect(resAtThreshold.progressGain).toBe(19) // 13 base + 6 sprint = 19
    expect(resAtThreshold.extraUnderstanding).toBe(0)

    const runBelow = createMockRun({ stats: { energy: 7, joy: 6, stress: 2 } })
    const resBelow = calculateTechniqueEffect(runBelow, 'TEK_27', 'TSK-0101', rng)
    expect(resBelow.progressGain).toBe(13)
  })

  it('calculates TEK_28 Ivy Lee Method with -2 energy and -1 morning energy discount + 6 progress', () => {
    const runMalam = createMockRun({ characterId: 'CHR-03', phase: 'Malam' })
    const res = calculateTechniqueEffect(runMalam, 'TEK_28', 'TSK-0101', rng)
    expect(res.energyCost).toBe(-2)
    expect(res.newConditions.some((c) => c.key === 'buff_ivy_lee')).toBe(true)

    const runPagi = createMockRun({
      phase: 'Pagi',
      activeConditions: [{ key: 'buff_ivy_lee', name: 'Ivy Lee Method', durationTurns: 1 }],
    })
    const resAction = calculateTechniqueEffect(runPagi, 'TEK_09', 'TSK-0101', rng)
    expect(resAction.energyCost).toBe(-4) // -1 discount on -5 -> -4
    expect(resAction.progressGain).toBe(26) // 20 + 6 ivy lee bonus = 26
  })

  it('calculates TEK_29 Flow State Sprint adding +10 progress and locking stress when stress < 4', () => {
    const run = createMockRun({ stats: { energy: 8, joy: 6, stress: 3 } })
    const res = calculateTechniqueEffect(run, 'TEK_29', 'TSK-0101', rng)
    expect(res.progressGain).toBe(24)
    expect(res.newConditions.some((c) => c.key === 'buff_flow_state')).toBe(true)
  })

  it('calculates TEK_30 Kanban Focus boosting progress by N * 4 to all active tasks', () => {
    const task2: TaskRunState = {
      id: 'TSK-0102', characterId: 'CHR-01', course: 'Metode Penelitian', name: 'Tugas 2',
      scale: 'Kecil', targetUnderstanding: 20, targetProgress: 30, progress: 0, lifespanBabak: 8, remainingBabak: 8, status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 6 }, probability: 'Pasti',
    }
    const run = createMockRun({ activeTasks: [createMockRun().activeTasks[0], task2] })
    const res = calculateTechniqueEffect(run, 'TEK_30', 'TSK-0101', rng)
    expect(res.splashProgress).toBe(8)
    expect(res.progressGain).toBe(20) // 12 base (10 * 1.2) + 8 bonus = 20
  })

  it('calculates TEK_31 5-Second Rule doubling progress and 0 energy when progress < 25%', () => {
    // 8 / 40 = 20% (< 25%) -> triggers!
    const runFresh = createMockRun()
    runFresh.activeTasks[0].progress = 8
    const res = calculateTechniqueEffect(runFresh, 'TEK_31', 'TSK-0101', rng)
    expect(res.progressGain).toBe(24) // (10 * 1.2 = 12) * 2 = 24
    expect(res.energyCost).toBe(0)

    // 12 / 40 = 30% (>= 25%) -> does not trigger double
    const runOlder = createMockRun()
    runOlder.activeTasks[0].progress = 12
    const resOlder = calculateTechniqueEffect(runOlder, 'TEK_31', 'TSK-0101', rng)
    expect(resOlder.progressGain).toBe(12)
    expect(resOlder.energyCost).toBe(-3)
  })

  it('calculates TEK_32 Rubber Duck Debugging doubling understanding and reducing stress', () => {
    const runAfterStudy = createMockRun({
      actionHistory: [{ id: '1', cycle: 1, phase: 'Pagi', type: 'CARD', title: 'Mainkan: Pomodoro', description: '+4 Paham' }],
      stats: { energy: 6, joy: 5, stress: 5 },
    })
    const res = calculateTechniqueEffect(runAfterStudy, 'TEK_32', 'TSK-0101', rng)
    expect(res.extraUnderstanding).toBe(16)
    expect(res.energyCost).toBe(2)
    expect(res.nextStress).toBe(3) // 5 + 1 - 3 = 3
    expect(res.nextJoy).toBe(8) // 5 + 1 + 2 = 8
  })

  it('calculates TEK_33 Biological Prime Time 4-Phase Adaptive Peak Boost', () => {
    const resPagi = calculateTechniqueEffect(createMockRun({ phase: 'Pagi', stats: { energy: 5, joy: 5, stress: 5 } }), 'TEK_33', 'TSK-0101', rng)
    expect([resPagi.energyCost, resPagi.nextJoy, resPagi.nextStress, resPagi.extraUnderstanding, resPagi.progressGain]).toEqual([0, 8, 5, 15, 0])
    expect(resPagi.newConditions?.some((c) => c.key === 'buff_prime_focus')).toBe(true)

    const resSiang = calculateTechniqueEffect(createMockRun({ phase: 'Siang', stats: { energy: 5, joy: 5, stress: 5 } }), 'TEK_33', 'TSK-0101', rng)
    expect([resSiang.energyCost, resSiang.nextJoy, resSiang.nextStress, resSiang.extraUnderstanding, resSiang.progressGain]).toEqual([1, 5, 5, 12, 18])

    const resSore = calculateTechniqueEffect(createMockRun({ phase: 'Sore', stats: { energy: 5, joy: 5, stress: 5 } }), 'TEK_33', 'TSK-0101', rng)
    expect([resSore.energyCost, resSore.nextJoy, resSore.nextStress, resSore.extraUnderstanding, resSore.progressGain]).toEqual([6, 7, 1, 0, 0])

    const resMalam = calculateTechniqueEffect(createMockRun({ phase: 'Malam', stats: { energy: 5, joy: 5, stress: 5 } }), 'TEK_33', 'TSK-0101', rng)
    expect([resMalam.energyCost, resMalam.nextJoy, resMalam.nextStress, resMalam.extraUnderstanding, resMalam.progressGain]).toEqual([4, 7, 0, 0, 8])
  })

  it('calculates TEK_34 Hukum Parkinson granting +12 progress and +4 extra stress when deadline <= 2 cycles (8 babak)', () => {
    const runTight = createMockRun({ stats: { energy: 8, joy: 5, stress: 3 } })
    runTight.activeTasks[0].remainingBabak = 3
    const res = calculateTechniqueEffect(runTight, 'TEK_34', 'TSK-0101', rng)
    expect(res.progressGain).toBe(29)
    expect(res.nextStress).toBe(10) // clamped to 10
    expect(res.nextJoy).toBe(1) // 5 - 4

    // Also triggers via effectiveRemainingBabak for Tugas Akhir near semester climax (cycle 16, Sore -> 2 babak left)
    const runClimax = createMockRun({
      cycle: 16,
      phase: 'Sore',
      stats: { energy: 8, joy: 5, stress: 3 },
      activeTasks: [
        {
          id: 'TSK-0119' as TaskId,
          characterId: 'CHR-01',
          name: 'Tugas Akhir Skripsi',
          scale: 'Tugas Akhir' as const,
          course: 'Umum',
          targetProgress: 100,
          progress: 50,
          remainingBabak: 99,
          status: 'ACTIVE' as const,
          unstartedBabakCount: 0,
        },
      ],
    })
    const resTa = calculateTechniqueEffect(runClimax, 'TEK_34', 'TSK-0119', rng)
    expect(resTa.progressGain).toBe(26) // 14 base * 1.0 mult + 12 parkinson bonus = 26
    expect(resTa.nextStress).toBe(10)
  })

  it('calculates TEK_35 Habit Stacking cumulative permanent stacking +6 per play starting from 2nd play', () => {
    const res1 = calculateTechniqueEffect(createMockRun(), 'TEK_35', 'TSK-0101', rng)
    expect(res1.progressGain).toBe(8)
    expect(res1.energyCost).toBe(-3)
    expect(res1.nextJoy).toBe(4) // 6 - 2
    expect(res1.newConditions.some((c) => c.key === 'habit_stacking_count' && c.name.includes('x1'))).toBe(true)

    const runSecond = createMockRun({ activeConditions: [{ key: 'habit_stacking_count', name: 'Habit Stacking x1', durationTurns: -1 }] })
    const res2 = calculateTechniqueEffect(runSecond, 'TEK_35', 'TSK-0101', rng)
    expect(res2.progressGain).toBe(14)
    expect(res2.newConditions.some((c) => c.key === 'habit_stacking_count' && c.name.includes('x2'))).toBe(true)
  })

  it('calculates TEK_19 Interleaving bonus on different course and escalates on consecutive switches', () => {
    const runDiff1 = createMockRun({ lastStudiedCourse: 'Algoritma', activeConditions: [{ key: 'buff_interleaving', name: 'Interleaving', durationTurns: 4 }] })
    const resDiff1 = calculateTechniqueEffect(runDiff1, 'TEK_01', 'TSK-0101', rng)
    expect(resDiff1.extraUnderstanding).toBe(22)
    expect(resDiff1.progressGain).toBe(21)
    expect(resDiff1.newConditions.some((c) => c.key === 'interleaving_switch_count' && c.name.includes('x1'))).toBe(true)

    const runDiff2 = createMockRun({
      lastStudiedCourse: 'Algoritma',
      activeConditions: [
        { key: 'buff_interleaving', name: 'Interleaving', durationTurns: 3 },
        { key: 'interleaving_switch_count', name: 'Interleaving Pergantian x1', durationTurns: -1 },
      ],
    })
    const resDiff2 = calculateTechniqueEffect(runDiff2, 'TEK_01', 'TSK-0101', rng)
    expect(resDiff2.extraUnderstanding).toBe(27)
    expect(resDiff2.progressGain).toBe(26)
    expect(resDiff2.newConditions.some((c) => c.key === 'interleaving_switch_count' && c.name.includes('x2'))).toBe(true)

    const runSame = createMockRun({ lastStudiedCourse: 'Komunikasi Massa', activeConditions: [{ key: 'buff_interleaving', name: 'Interleaving', durationTurns: 4 }] })
    const resSame = calculateTechniqueEffect(runSame, 'TEK_01', 'TSK-0101', rng)
    expect(resSame.extraUnderstanding).toBe(7)
    expect(resSame.progressGain).toBe(11)
    expect(resSame.consumeInterleaving).toBe(false)
  })

  it('calculates TEK_32 Rubber Duck when previous action was LECTURE', () => {
    const runAfterLecture = createMockRun({
      actionHistory: [{ id: '2', cycle: 1, phase: 'Pagi', type: 'LECTURE', title: 'Hadir Kuliah Wajib', description: '+15 Paham' }],
      stats: { energy: 6, joy: 5, stress: 5 },
    })
    const res = calculateTechniqueEffect(runAfterLecture, 'TEK_32', 'TSK-0101', rng)
    expect([res.extraUnderstanding, res.energyCost, res.nextStress]).toEqual([16, 2, 3])
  })

  it('locks stress to 9 under TEK_14 Premortem during subsequent card actions', () => {
    const runPremortem = createMockRun({ stats: { energy: 8, joy: 5, stress: 9 }, activeConditions: [{ key: 'buff_premortem', name: 'Premortem', durationTurns: 3 }] })
    const res = calculateTechniqueEffect(runPremortem, 'TEK_34', 'TSK-0101', rng)
    expect(res.nextStress).toBe(9)
  })

  it('consumes buff_ivy_lee when applying -1 energy discount in Pagi', () => {
    const runIvy = createMockRun({ phase: 'Pagi', stats: { energy: 8, joy: 5, stress: 4 }, activeConditions: [{ key: 'buff_ivy_lee', name: 'Ivy Lee', durationTurns: 2 }] })
    const res = calculateTechniqueEffect(runIvy, 'TEK_01', 'TSK-0101', rng)
    expect(res.energyCost).toBe(-2)
    expect(res.consumeIvyLee).toBe(true)
  })

  it('applies The Zone universal bonus +5 progress and reduces energy cost by 1, plus Sheva CHR-06 synergy', () => {
    const res = calculateTechniqueEffect(createMockRun({ activeConditions: [{ key: 'theZone', name: 'The Zone', durationTurns: 2 }] }), 'TEK_01', 'TSK-0101', rng)
    expect([res.progressGain, res.energyCost]).toEqual([16, -2])

    const resSheva = calculateTechniqueEffect(createMockRun({ characterId: 'CHR-06', activeConditions: [{ key: 'theZone', name: 'The Zone', durationTurns: 3 }] }), 'TEK_01', 'TSK-0101', rng)
    expect([resSheva.progressGain, resSheva.energyCost]).toEqual([19, 0])
  })

  it('applies Nirmala (CHR-02) 1.5x Night Surge multiplier at Malam', () => {
    const res = calculateTechniqueEffect(createMockRun({ characterId: 'CHR-02', phase: 'Malam' }), 'TEK_15', 'TSK-0101', rng)
    expect([res.extraUnderstanding, res.progressGain]).toEqual([17, 7])
  })

  it('applies Nirmala (CHR-02) In A Mood buff (+15% progress & understanding)', () => {
    const res = calculateTechniqueEffect(createMockRun({ characterId: 'CHR-02', phase: 'Pagi', activeConditions: [{ key: 'in_a_mood', name: 'In A Mood', durationTurns: 1 }] }), 'TEK_15', 'TSK-0101', rng)
    expect([res.extraUnderstanding, res.progressGain]).toEqual([14, 5])
  })

  it('does NOT cap stacked progress multipliers above 3.0x', () => {
    const run = createMockRun({
      characterId: 'CHR-02',
      phase: 'Malam',
      courseUnderstanding: { 'Komunikasi Massa': 100 }, // baseMult = 2.0
      activeConditions: [{ key: 'adrenalineRush', name: 'Adrenaline Rush', durationTurns: 1 }], // +1.0
    })
    // TEK_07 Ulysses: +1.0, Nirmala Malam: +0.75 -> total mult = 2.0 + 1.0 + 1.0 + 0.75 = 4.75 -> 14 * 4.75 = 66.5 -> 67
    const res = calculateTechniqueEffect(run, 'TEK_07', 'TSK-0101', rng)
    expect(res.progressGain).toBeGreaterThan(42) // > 14 * 3.0
  })

  it('applies Celyn (CHR-03) stress penalty on card with base progress > 10, +10% understanding on progress >= 10, and TA progress reduction', () => {
    // TEK_02 Task Chunking base progress 12 > 10, stress +3
    const resHigh = calculateTechniqueEffect(createMockRun({ characterId: 'CHR-03', stats: { energy: 7, joy: 5, stress: 2 } }), 'TEK_02', 'TSK-0101', rng)
    expect(resHigh.nextStress).toBe(6) // base stress 2 + TEK_02 stress 3 + Celyn penalty 1 = 6
    expect(resHigh.extraUnderstanding).toBe(1) // +1 min understanding bonus on >=10 progress

    // TEK_01 Pomodoro base progress 9 <= 10 (no penalty)
    const resLow = calculateTechniqueEffect(createMockRun({ characterId: 'CHR-03', stats: { energy: 7, joy: 5, stress: 2 } }), 'TEK_01', 'TSK-0101', rng)
    expect(resLow.nextStress).toBe(3) // base stress 2 + TEK_01 stress 1 = 3
  })

  it('applies Divan (CHR-05) -20% progress penalty on cards with 0 understanding', () => {
    // TEK_02 Task Chunking has understanding: 0
    const resDivan = calculateTechniqueEffect(createMockRun({ characterId: 'CHR-05' }), 'TEK_02', 'TSK-0101', rng)
    // base mult 1.2 - 0.20 = 1.00 -> 12 * 1.00 = 12
    expect(resDivan.progressGain).toBe(12)
  })

  it('applies Fabian (CHR-04) Side Hustle random rolls', () => {
    const mockRun = createMockRun({ characterId: 'CHR-04' })
    const resFabian = calculateTechniqueEffect(mockRun, 'TEK_23', 'TSK-0101', () => 0.1) // subRoll 0 -> +3 Energy
    expect(resFabian.fabianSideHustleResult?.type).toBe('ENERGY')
    expect(resFabian.energyCost).toBe(1) // -2 base + 3 = +1
  })

  it('applies Adrenaline Rush doubling progress in Malam phase', () => {
    const res = calculateTechniqueEffect(createMockRun({ phase: 'Malam', activeConditions: [{ key: 'adrenalineRush', name: 'Adrenaline Rush', durationTurns: 1 }] }), 'TEK_01', 'TSK-0101', rng)
    expect(res.progressGain).toBe(20)
  })

  it('ensures TEK_06 The 85% Rule does NOT auto-complete Tugas Akhir', () => {
    const taTask: TaskRunState = {
      id: 'TSK-0105', characterId: 'CHR-01', course: 'Tugas Akhir', name: 'Skripsi', scale: 'Tugas Akhir',
      targetUnderstanding: 80, targetProgress: 100, progress: 85, lifespanBabak: 64, remainingBabak: 30,
      status: 'ACTIVE', spawnRange: { minCycle: 1, maxCycle: 16 }, probability: 'Pool TA (Pasti)',
    }
    const res = calculateTechniqueEffect(createMockRun({ activeTasks: [taTask] }), 'TEK_06', 'TSK-0105', rng)
    expect(res.targetCompletedInstant).toBeFalsy()
  })

  it('applies Calm Noon granting +4 progress to active tasks in Malam phase', () => {
    const res = calculateTechniqueEffect(createMockRun({ phase: 'Malam', activeConditions: [{ key: 'calmNoon', name: 'Calm Noon', durationTurns: 1 }] }), 'TEK_01', 'TSK-0101', rng)
    expect(res.progressGain).toBe(15)
  })

  it('evaluatePhaseConditions triggers The Zone when Joy >= 7 && Stress <= 4, grants 3 turns to Sheva, and deactivates outside window', () => {
    const condsActive = evaluatePhaseConditions({ energy: 5, joy: 7, stress: 4 }, 'Pagi', createMockRun().activeTasks, [])
    expect(condsActive.find((c) => c.key === 'theZone')?.durationTurns).toBe(2)

    const shevaActive = evaluatePhaseConditions({ energy: 5, joy: 7, stress: 4 }, 'Pagi', createMockRun().activeTasks, [], undefined, 'CHR-06')
    expect(shevaActive.find((c) => c.key === 'theZone')?.durationTurns).toBe(3)

    const condsHighStress = evaluatePhaseConditions({ energy: 5, joy: 8, stress: 5 }, 'Pagi', createMockRun().activeTasks, condsActive)
    expect(condsHighStress.some((c) => c.key === 'theZone')).toBe(false)

    const condsLowJoy = evaluatePhaseConditions({ energy: 5, joy: 6, stress: 2 }, 'Pagi', createMockRun().activeTasks, condsActive)
    expect(condsLowJoy.some((c) => c.key === 'theZone')).toBe(false)
  })

  it('evaluatePhaseConditions triggers Task Freeze on low joy or many urgent tasks and clears at Joy >= 2', () => {
    const freezeLowJoy = evaluatePhaseConditions({ energy: 5, joy: 0, stress: 5 }, 'Pagi', createMockRun().activeTasks, [])
    expect(freezeLowJoy.some((c) => c.key === 'taskFreeze')).toBe(true)

    const recovered = evaluatePhaseConditions({ energy: 5, joy: 2, stress: 5 }, 'Pagi', createMockRun().activeTasks, freezeLowJoy)
    expect(recovered.some((c) => c.key === 'taskFreeze')).toBe(false)
  })

  it('applies Mental Burden -10% progress per point above 6 capped at -40%, while CHR-11 Nindya is immune', () => {
    const makeBesar = (id: string) => ({
      id, characterId: 'CHR-01', course: 'Komunikasi Massa', name: id, scale: 'Besar' as const,
      targetUnderstanding: 50, targetProgress: 50, progress: 0, lifespanBabak: 20, remainingBabak: 10,
      status: 'ACTIVE' as const, spawnRange: { minCycle: 1, maxCycle: 16 }, probability: 'Tinggi',
    })
    const heavyTasks = [makeBesar('TSK-0101'), makeBesar('TSK-0102'), makeBesar('TSK-0103'), makeBesar('TSK-0104')]
    const pinnedIds = ['TSK-0101', 'TSK-0102', 'TSK-0103'] // burden = 9 + 1 unpinned = 10 -> 4 excess -> -40% cap
    const resNormal = calculateTechniqueEffect(createMockRun({ activeTasks: heavyTasks, pinnedTaskIds: pinnedIds }), 'TEK_01', 'TSK-0101', rng)
    const resBase = calculateTechniqueEffect(createMockRun(), 'TEK_01', 'TSK-0101', rng)
    expect(resNormal.progressGain).toBeLessThan(resBase.progressGain)
    expect(resNormal.progressGain).toBe(Math.round(11 * 0.7)) // stress 4 (+0.1) - burden cap 0.4 = 0.7x

    const resNindya = calculateTechniqueEffect(createMockRun({ characterId: 'CHR-11', activeTasks: heavyTasks, pinnedTaskIds: pinnedIds }), 'TEK_01', 'TSK-0101', rng)
    expect(resNindya.progressGain).toBe(resBase.progressGain)
  })

  it('evaluatePhaseConditions triggers Adrenaline Rush in Malam when task <= 4 babak remaining', () => {
    const tasks = createMockRun().activeTasks
    tasks[0].remainingBabak = 4
    const conds = evaluatePhaseConditions({ energy: 5, joy: 5, stress: 5 }, 'Malam', tasks, [])
    expect(conds.some((c) => c.key === 'adrenalineRush' && c.durationTurns === 1)).toBe(true)
  })

  describe('calcEffectiveCardEnergy and getEnergyColor dynamic mechanics', () => {
    const tek01 = getTechniqueData('TEK_01')! // base energy: -3

    it('calculates base energy cost with no modifiers', () => {
      const run = createMockRun({ phase: 'Siang', characterId: 'CHR-02' })
      const cost = calcEffectiveCardEnergy(tek01, run)
      expect(cost).toBe(-3)
      expect(getEnergyColor(tek01.energy, cost)).toBe('#5170ff') // standard blue
    })

    it('applies Raden Malam energy cost penalty (cost increases, color turns red)', () => {
      const run = createMockRun({ phase: 'Malam', characterId: 'CHR-01' })
      const cost = calcEffectiveCardEnergy(tek01, run)
      expect(cost).toBe(-4) // -3 - 1 = -4 (costs 4 energy)
      expect(getEnergyColor(tek01.energy, cost)).toBe('#ff3600') // penalty red
    })

    it('applies Ivy Lee Pagi -1 energy discount (cost decreases, color turns green)', () => {
      const run = createMockRun({ phase: 'Pagi', activeConditions: [{ key: 'buff_ivy_lee', name: 'Ivy Lee', durationTurns: 1 }] })
      const cost = calcEffectiveCardEnergy(tek01, run)
      expect(cost).toBe(-2) // -3 + 1 = -2
      expect(getEnergyColor(tek01.energy, cost)).toBe('#16a34a') // discount green
    })

    it('applies The Zone cost refund (cost decreases, color turns green)', () => {
      const run = createMockRun({ activeConditions: [{ key: 'theZone', name: 'The Zone', durationTurns: 1 }] })
      const cost = calcEffectiveCardEnergy(tek01, run)
      expect(cost).toBe(-2) // -3 + 1 = -2
      expect(getEnergyColor(tek01.energy, cost)).toBe('#16a34a') // discount green
    })

    it('applies debuff_binge_watch cost penalty (cost increases, color turns red)', () => {
      const run = createMockRun({ activeConditions: [{ key: 'debuff_binge_watch', name: 'Binge Watch', durationTurns: 2 }] })
      const cost = calcEffectiveCardEnergy(tek01, run)
      expect(cost).toBe(-4)
      expect(getEnergyColor(tek01.energy, cost)).toBe('#ff3600') // penalty red
    })

    it('applies isFree flag making energy 0 and green', () => {
      const run = createMockRun()
      const cost = calcEffectiveCardEnergy(tek01, run, null, true)
      expect(cost).toBe(0)
      expect(getEnergyColor(tek01.energy, cost)).toBe('#16a34a') // free green
    })

    it('evaluates positive energy gain as green', () => {
      expect(getEnergyColor(0, 6)).toBe('#16a34a')
    })
  })

  describe('calcEffectiveCardStats - 5-Stat Dynamic WYSIWYG & Outcome Status', () => {
    it('returns default stats with neutral status when run is undefined', () => {
      const tek01 = getTechniqueData('TEK_01')!
      const stats = calcEffectiveCardStats(tek01, null)
      expect(stats.energy).toBe(tek01.energy)
      expect(stats.joy).toBe(tek01.joy)
      expect(stats.stress).toBe(tek01.stress)
      expect(stats.understanding).toBe(tek01.understanding)
      expect(stats.progress).toBe(tek01.progress)
      expect(stats.status.energy).toBe('neutral')
      expect(stats.status.joy).toBe('neutral')
      expect(stats.status.stress).toBe('neutral')
      expect(stats.status.understanding).toBe('neutral')
      expect(stats.status.progress).toBe('neutral')
    })

    it('evaluates TEK_33 Biological Prime Time in all 4 circadian phases', () => {
      const tek33 = getTechniqueData('TEK_33')!

      // Pagi: Joy +3 (buff), Und +15 (buff), Energy 0 (neutral), Prog 0 (neutral), Stress 0 (neutral)
      const runPagi = createMockRun({ phase: 'Pagi' })
      const pagiStats = calcEffectiveCardStats(tek33, runPagi)
      expect(pagiStats.energy).toBe(0)
      expect(pagiStats.joy).toBe(3)
      expect(pagiStats.understanding).toBe(15)
      expect(pagiStats.progress).toBe(0)
      expect(pagiStats.status.joy).toBe('buff')
      expect(pagiStats.status.understanding).toBe('buff')

      // Siang: Energy +1 (buff), Prog +18 (buff), Und +12 (buff), Joy 0 (neutral), Stress 0 (neutral)
      const runSiang = createMockRun({ phase: 'Siang' })
      const siangStats = calcEffectiveCardStats(tek33, runSiang)
      expect(siangStats.energy).toBe(1)
      expect(siangStats.progress).toBe(18)
      expect(siangStats.understanding).toBe(12)
      expect(siangStats.status.progress).toBe('buff')
      expect(siangStats.status.understanding).toBe('buff')

      // Sore: Energy +6 (buff), Joy +2 (buff), Stress -4 (buff)
      const runSore = createMockRun({ phase: 'Sore' })
      const soreStats = calcEffectiveCardStats(tek33, runSore)
      expect(soreStats.energy).toBe(6)
      expect(soreStats.joy).toBe(2)
      expect(soreStats.stress).toBe(-4)
      expect(soreStats.status.energy).toBe('buff')
      expect(soreStats.status.stress).toBe('buff')

      // Malam: Energy +4 (buff), Joy +2 (buff), Stress -7 (buff), Prog +8 (buff)
      const runMalam = createMockRun({ phase: 'Malam' })
      const malamStats = calcEffectiveCardStats(tek33, runMalam)
      expect(malamStats.energy).toBe(4)
      expect(malamStats.stress).toBe(-7)
      expect(malamStats.joy).toBe(2)
      expect(malamStats.progress).toBe(8)
      expect(malamStats.status.energy).toBe('buff')
      expect(malamStats.status.stress).toBe('buff')
      expect(malamStats.status.joy).toBe('buff')
    })

    it('evaluates TEK_34 Hukum Parkinson deadline boost when remaining <= 8 babak', () => {
      const tek34 = getTechniqueData('TEK_34')!
      // In createMockRun, mockTask has remainingBabak = 8 -> triggers Parkinson bonus (+12 prog, +4 stress)
      const run = createMockRun()
      const stats = calcEffectiveCardStats(tek34, run, 'TSK-0101')
      expect(stats.progress).toBeGreaterThan(tek34.progress)
      expect(stats.status.progress).toBe('buff')
      expect(stats.stress).toBe(tek34.stress + 4)
      expect(stats.status.stress).toBe('debuff')
    })

    it('evaluates TEK_31 5-Second Rule with 2x progress and 0 energy when progress < 25%', () => {
      const tek31 = getTechniqueData('TEK_31')!
      const run = createMockRun()
      run.activeTasks[0].progress = 5
      run.activeTasks[0].targetProgress = 40 // 5/40 = 12.5% < 25%
      const stats = calcEffectiveCardStats(tek31, run, 'TSK-0101')
      expect(stats.energy).toBe(0)
      expect(stats.status.energy).toBe('buff')
      expect(stats.status.progress).toBe('buff')
    })

    it('evaluates TEK_32 Rubber Duck when last action was study', () => {
      const tek32 = getTechniqueData('TEK_32')!
      const run = createMockRun({
        actionHistory: [{
          id: 'act-1',
          type: 'LECTURE',
          cycle: 1,
          phase: 'Pagi',
          title: 'Kuliah',
          description: 'Hadir kuliah',
          energyCost: 0,
          timestamp: Date.now(),
        }],
      })
      const stats = calcEffectiveCardStats(tek32, run)
      expect(stats.energy).toBe(2) // +2 energy refund
      expect(stats.status.energy).toBe('buff')
      expect(stats.status.understanding).toBe('buff')
      expect(stats.status.stress).toBe('buff') // -3 stress
      expect(stats.status.joy).toBe('buff') // +2 joy
    })

    it('evaluates The Zone flat +4 progress and energy discount across cards', () => {
      const tek01 = getTechniqueData('TEK_01')!
      const run = createMockRun({
        activeConditions: [{ key: 'theZone', name: 'The Zone', durationTurns: 2 }],
      })
      const stats = calcEffectiveCardStats(tek01, run)
      expect(stats.energy).toBe(tek01.energy + 1) // costs 1 less energy
      expect(stats.status.energy).toBe('buff')
      expect(stats.progress).toBeGreaterThanOrEqual(4)
      expect(stats.status.progress).toBe('buff')
    })

    it('returns correct colors via getStatColor for all 5 stats', () => {
      expect(getStatColor('energy', 'buff')).toBe('#16a34a')
      expect(getStatColor('energy', 'debuff')).toBe('#ff3600')
      expect(getStatColor('energy', 'neutral')).toBe('#5170ff')

      expect(getStatColor('joy', 'buff')).toBe('#16a34a')
      expect(getStatColor('joy', 'debuff')).toBe('#ff3600')
      expect(getStatColor('joy', 'neutral')).toBe('#f0e714')

      expect(getStatColor('stress', 'buff')).toBe('#16a34a')
      expect(getStatColor('stress', 'debuff')).toBe('#ff3600')
      expect(getStatColor('stress', 'neutral')).toBe('#ff3600')

      expect(getStatColor('understanding', 'buff')).toBe('#16a34a')
      expect(getStatColor('understanding', 'debuff')).toBe('#ff3600')
      expect(getStatColor('understanding', 'neutral')).toBe('#ff976a')

      expect(getStatColor('progress', 'buff')).toBe('#16a34a')
      expect(getStatColor('progress', 'debuff')).toBe('#ff3600')
      expect(getStatColor('progress', 'neutral')).toBe('#ff73fe')
    })
  })
})

