import { describe, expect, it } from 'vitest'
import type { TaskRunState } from '../data/types'
import {
  calcDailyTransition,
  calcMentalBurden,
  calcProgressMultiplier,
  calcProgressPercent,
  calcSemesterRemainingBabak,
  clampStat,
  getChapter,
  getTaskEffectiveRemainingBabak,
  calcStageBoundDeadline,
  calcTaskDeadlineInfo,
  calcTensionMetrics,
  canClutchSubmitTask,
  getSkippedPhasesBetween,
} from './formula'

describe('formula engine', () => {
  it('clampStat clamps values within range', () => {
    expect(clampStat(-5)).toBe(0)
    expect(clampStat(15)).toBe(10)
    expect(clampStat(7)).toBe(7)
  })

  it('getChapter returns correct chapter for cycle 1-16', () => {
    expect(getChapter(1)).toBe(1)
    expect(getChapter(4)).toBe(1)
    expect(getChapter(5)).toBe(2)
    expect(getChapter(8)).toBe(2)
    expect(getChapter(9)).toBe(3)
    expect(getChapter(12)).toBe(3)
    expect(getChapter(13)).toBe(4)
    expect(getChapter(16)).toBe(4)
  })

  it('calcMentalBurden aggregates only ACTIVE tasks', () => {
    const tasks: Partial<TaskRunState>[] = [
      { id: 'TSK-1', scale: 'Kecil', status: 'ACTIVE' },       // 1
      { id: 'TSK-2', scale: 'Sedang', status: 'ACTIVE' },      // 2
      { id: 'TSK-3', scale: 'Besar', status: 'COMPLETED' },    // ignored
      { id: 'TSK-4', scale: 'Tugas Akhir', status: 'ACTIVE' }, // 4
    ]
    expect(calcMentalBurden(tasks as TaskRunState[])).toBe(7)
  })

  it('calcMentalBurden only counts tasks on the desk (pinnedTaskIds) and ignores tasks in drawer', () => {
    const tasks: Partial<TaskRunState>[] = [
      { id: 'TSK-01', scale: 'Kecil', status: 'ACTIVE' },       // 1 (in drawer)
      { id: 'TSK-02', scale: 'Sedang', status: 'ACTIVE' },      // 2 (on desk)
      { id: 'TSK-03', scale: 'Besar', status: 'ACTIVE' },       // 3 (on desk)
      { id: 'TSK-04', scale: 'Tugas Akhir', status: 'ACTIVE' }, // 4 (in drawer)
    ]
    // Only TSK-02 (2) and TSK-03 (3) are pinned on desk -> burden = 5
    expect(calcMentalBurden(tasks as TaskRunState[], [], ['TSK-02', 'TSK-03'])).toBe(5)

    // Empty desk -> burden = 0
    expect(calcMentalBurden(tasks as TaskRunState[], [], [])).toBe(0)

    // Unstarted task (> 4 babak) only triggers +1 initiation burden when placed on desk
    const tasksWithUnstarted: Partial<TaskRunState>[] = [
      { id: 'TSK-01', scale: 'Sedang', status: 'ACTIVE', progress: 0, unstartedBabakCount: 5 }, // 2 + 1 = 3
      { id: 'TSK-02', scale: 'Besar', status: 'ACTIVE', progress: 0, unstartedBabakCount: 5 },  // 3 + 1 = 4 (in drawer)
    ]
    // Only TSK-01 on desk -> 3
    expect(calcMentalBurden(tasksWithUnstarted as TaskRunState[], [], ['TSK-01'])).toBe(3)
  })

  it('calcProgressMultiplier applies understanding and stress penalties', () => {
    // 0 understanding, normal stress (<=7)
    expect(calcProgressMultiplier(0, 5)).toBe(1.0)
    // 50 understanding, normal stress
    expect(calcProgressMultiplier(50, 4)).toBe(1.5)
    // 120 understanding (caps at 2.0x), normal stress
    expect(calcProgressMultiplier(120, 2)).toBe(2.0)
    // 0 understanding, high stress (>=8) -> 0.85x
    expect(calcProgressMultiplier(0, 8)).toBe(0.85)
    // 50 understanding, high stress (>=8) -> 1.5 * 0.85 = 1.275
    expect(calcProgressMultiplier(50, 9)).toBe(1.275)
    // 0 understanding, critical stress (>=10) -> 0.65x
    expect(calcProgressMultiplier(0, 10)).toBe(0.65)
  })

  it('calcProgressPercent computes clamped percentage with 1 decimal', () => {
    expect(calcProgressPercent(25, 50)).toBe(50.0)
    expect(calcProgressPercent(55, 50)).toBe(100.0)
    expect(calcProgressPercent(1, 3)).toBe(33.3)
  })

  it('calcDailyTransition handles sleep vs regular night and burden threshold', () => {
    // Normal night: energy +3 (clamp 10), joy preserved, stress -1 (burden <= 10)
    const res1 = calcDailyTransition({ energy: 4, joy: 6, stress: 5 }, 5, false)
    expect(res1).toEqual({ energy: 7, joy: 6, stress: 4 })

    // Sleep rest (e.g. IST_02): full energy 10, joy preserved, high burden > 10 -> stress +1
    const res2 = calcDailyTransition({ energy: 2, joy: 5, stress: 7 }, 11, true)
    expect(res2).toEqual({ energy: 10, joy: 5, stress: 8 })
  })

  it('calcSemesterRemainingBabak accurately calculates remaining semester babak', () => {
    // Cycle 1 Pagi: 15 full cycles * 4 + 4 = 64
    expect(calcSemesterRemainingBabak(1, 'Pagi')).toBe(64)
    // Cycle 9 Pagi: 7 full cycles * 4 + 4 = 32
    expect(calcSemesterRemainingBabak(9, 'Pagi')).toBe(32)
    // Cycle 15 Malam: 1 full cycle (cycle 16: 4) + 1 (cycle 15 malam) = 5
    expect(calcSemesterRemainingBabak(15, 'Malam')).toBe(5)
    // Cycle 16 Pagi: 0 full cycles + 4 = 4
    expect(calcSemesterRemainingBabak(16, 'Pagi')).toBe(4)
    // Cycle 16 Malam: final babak of the game = 1
    expect(calcSemesterRemainingBabak(16, 'Malam')).toBe(1)
    // Cycle > 16: 0
    expect(calcSemesterRemainingBabak(17, 'Pagi')).toBe(0)
  })

  it('getTaskEffectiveRemainingBabak synchronizes TA and caps regular tasks', () => {
    // Tugas Akhir dynamically mirrors semester countdown
    const taTask = { scale: 'Tugas Akhir' as const, remainingBabak: 64 }
    expect(getTaskEffectiveRemainingBabak(taTask, 15, 'Malam')).toBe(5)
    expect(getTaskEffectiveRemainingBabak(taTask, 16, 'Pagi')).toBe(4)

    // Regular task cannot exceed remaining semester babak
    const regularTask = { scale: 'Sedang' as const, remainingBabak: 20 }
    expect(getTaskEffectiveRemainingBabak(regularTask, 15, 'Malam')).toBe(5)
    expect(getTaskEffectiveRemainingBabak({ scale: 'Kecil' as const, remainingBabak: 3 }, 15, 'Malam')).toBe(3)
  })

  it('calcTensionMetrics computes cumulative tension, dim opacity, and heartbeat tempo', () => {
    // 1. Calm state (stress 3, burden 2, deadline 10 babak)
    const calm = calcTensionMetrics(3, 2, 10)
    expect(calm.tensionIndex).toBe(0)
    expect(calm.dimOpacity).toBe(0)
    expect(calm.vignetteOpacity).toBe(0)

    // 2. High stress alone (stress 9, burden 2, deadline 10 babak)
    const highStress = calcTensionMetrics(9, 2, 10)
    expect(highStress.stressFactor).toBeCloseTo(0.833, 2)
    expect(highStress.tensionIndex).toBeGreaterThan(0.4)
    expect(highStress.vignetteOpacity).toBeGreaterThan(0.4)

    // 3. Extreme compounding tension (stress 9, burden 8, deadline 1 babak)
    const extreme = calcTensionMetrics(9, 8, 1)
    expect(extreme.tensionIndex).toBeGreaterThan(0.85)
    expect(extreme.dimOpacity).toBeGreaterThanOrEqual(0.4)
    expect(extreme.vignetteOpacity).toBeGreaterThanOrEqual(0.8)
    expect(extreme.vignetteSpread).toBeGreaterThan(160)
    expect(extreme.heartbeatIntervalMs).toBeLessThanOrEqual(800)
  })

  it('calcTaskDeadlineInfo correctly calculates target cycle, phase, and formatted label', () => {
    // 4 babak starting Day 1 Pagi -> ends Day 1 Malam
    const t1 = calcTaskDeadlineInfo({ scale: 'Kecil', remainingBabak: 4 }, 1, 'Pagi')
    expect(t1.deadlineCycle).toBe(1)
    expect(t1.deadlinePhase).toBe('Malam')
    expect(t1.label).toBe('Hari 1 (Malam)')
    expect(t1.shortLabel).toBe('H1 Malam')

    // 5 babak starting Day 1 Pagi -> ends Day 2 Pagi
    const t2 = calcTaskDeadlineInfo({ scale: 'Sedang', remainingBabak: 5 }, 1, 'Pagi')
    expect(t2.deadlineCycle).toBe(2)
    expect(t2.deadlinePhase).toBe('Pagi')
    expect(t2.label).toBe('Hari 2 (Pagi)')
    expect(t2.shortLabel).toBe('H2 Pagi')

    // 2 babak starting Day 2 Sore -> ends Day 2 Malam
    const t3 = calcTaskDeadlineInfo({ scale: 'Besar', remainingBabak: 2 }, 2, 'Sore')
    expect(t3.deadlineCycle).toBe(2)
    expect(t3.deadlinePhase).toBe('Malam')
    expect(t3.label).toBe('Hari 2 (Malam)')

    // Tugas Akhir always ends Day 16 Malam
    const ta = calcTaskDeadlineInfo({ scale: 'Tugas Akhir', remainingBabak: 99 }, 3, 'Siang')
    expect(ta.deadlineCycle).toBe(16)
    expect(ta.deadlinePhase).toBe('Malam')
    expect(ta.label).toBe('Hari 16 (Malam)')
    expect(ta.shortLabel).toBe('H16 Malam')

    // Stage-bound deadline with non-Malam phase respects hardDeadlinePhase accurately
    const sb = calcStageBoundDeadline(1, 'Pagi', 32, 3, 'Malam', 1)
    expect(sb).toEqual({ deadlineCycle: 9, deadlinePhase: 'Pagi' })
    const sbInfo = calcTaskDeadlineInfo(
      { scale: 'Kecil', remainingBabak: 99, hardDeadlineCycle: sb.deadlineCycle, hardDeadlinePhase: sb.deadlinePhase },
      2,
      'Siang'
    )
    expect(sbInfo.deadlineCycle).toBe(9)
    expect(sbInfo.deadlinePhase).toBe('Pagi')
    expect(sbInfo.label).toBe('Hari 9 (Pagi)')
    expect(sbInfo.shortLabel).toBe('H9 Pagi')
    expect(sbInfo.effectiveRemainingBabak).toBe(28)
  })

  it('getSkippedPhasesBetween identifies any skipped phases accurately', () => {
    // Normal advance: no skipped phases
    expect(getSkippedPhasesBetween({ cycle: 1, phase: 'Pagi' }, { cycle: 1, phase: 'Siang' })).toEqual([])
    expect(getSkippedPhasesBetween({ cycle: 1, phase: 'Malam' }, { cycle: 2, phase: 'Pagi' })).toEqual([])

    // 1 Phase skipped (e.g. skipPhase from Pagi to Sore)
    const skipped1 = getSkippedPhasesBetween({ cycle: 2, phase: 'Pagi' }, { cycle: 2, phase: 'Sore' })
    expect(skipped1).toEqual([{ cycle: 2, phase: 'Siang' }])

    // 1 Phase skipped across night transition (Sore -> Pagi Day+1 skips Malam)
    const skippedNight = getSkippedPhasesBetween({ cycle: 3, phase: 'Sore' }, { cycle: 4, phase: 'Pagi' })
    expect(skippedNight).toEqual([{ cycle: 3, phase: 'Malam' }])

    // 2 Phases skipped (e.g. Sudoku Repair from Siang to Pagi Day+1 skips Sore and Malam)
    const skippedRepair = getSkippedPhasesBetween({ cycle: 3, phase: 'Siang' }, { cycle: 4, phase: 'Pagi' })
    expect(skippedRepair).toEqual([
      { cycle: 3, phase: 'Sore' },
      { cycle: 3, phase: 'Malam' },
    ])

    // Same phase or reset/backwards returns empty array
    expect(getSkippedPhasesBetween({ cycle: 2, phase: 'Pagi' }, { cycle: 2, phase: 'Pagi' })).toEqual([])
    expect(getSkippedPhasesBetween({ cycle: 2, phase: 'Sore' }, { cycle: 1, phase: 'Pagi' })).toEqual([])
  })

  it('canClutchSubmitTask enforces exact >= 85% ratio and character gating', () => {
    const baseTA: TaskRunState = {
      id: 'TSK-0121',
      characterId: 'CHR-01',
      course: 'Matkul',
      name: 'TA',
      scale: 'Tugas Akhir',
      targetUnderstanding: 120,
      targetProgress: 150,
      progress: 127, // 84.67% < 85%
      lifespanBabak: 32,
      remainingBabak: 4,
      status: 'ACTIVE',
      spawnRange: { minCycle: 8, maxCycle: 9 },
      probability: 'Pool TA (Kecil)',
    }
    expect(canClutchSubmitTask({ characterId: 'CHR-01', cycle: 16 }, baseTA)).toBe(false)
    expect(canClutchSubmitTask({ characterId: 'CHR-01', cycle: 16 }, { ...baseTA, progress: 128 })).toBe(true) // 85.33%
    expect(canClutchSubmitTask({ characterId: 'CHR-01', cycle: 16 }, { ...baseTA, progress: 150 })).toBe(false) // 100% uses normal turn-in
    expect(canClutchSubmitTask({ characterId: 'CHR-01', cycle: 16 }, { ...baseTA, scale: 'Besar', progress: 140 })).toBe(false)
    expect(canClutchSubmitTask({ characterId: 'CHR-03', cycle: 16 }, { ...baseTA, progress: 130 })).toBe(false) // Celyn blocked
    expect(canClutchSubmitTask({ characterId: 'CHR-08', cycle: 16 }, { ...baseTA, progress: 130 })).toBe(false) // Mahika blocked
    expect(canClutchSubmitTask({ characterId: 'CHR-11', cycle: 16 }, { ...baseTA, progress: 130, isAccApproved: false })).toBe(false) // Nindya pre-ACC blocked
    expect(canClutchSubmitTask({ characterId: 'CHR-11', cycle: 16 }, { ...baseTA, progress: 130, isAccApproved: true })).toBe(true)
  })
})
