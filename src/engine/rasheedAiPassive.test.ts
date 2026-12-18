import { describe, it, expect } from 'vitest'
import {
  calcRasheedAiContinuousUnderstanding,
  rollRasheedAiDrift,
  clampCourseUnderstanding,
  calcSudokuBlanks,
  AI_ISSUES_META,
  checkPrerequisitesMet,
  checkRasheedAiCrash,
  calcRasheedAiCappedProgress,
} from './expertMechanics'
import { RASHEED_AI_PROGRESS_CAP_RATIO } from '../data/constants'
import { getCourseUnderstandingCap, calcMentalBurden } from './formula'
import { createRng } from './rng'
import { useGameStore } from '../store/useGameStore'
import tugasJson from '../data/tugas_karakter.json'
import type { TaskRunState } from '../data/types'

describe('Rasheed (CHR-10) AI Continuous Understanding, Target Rebalance & Slot Isolation', () => {
  it('1. verifies calcRasheedAiContinuousUnderstanding returns strictly 8-20 when active, 5-15 when idle', () => {
    for (let s = 1; s <= 200; s++) {
      const rng1 = createRng(s * 17)
      const uActive = calcRasheedAiContinuousUnderstanding(true, rng1)
      expect(uActive).toBeGreaterThanOrEqual(8)
      expect(uActive).toBeLessThanOrEqual(20)

      const rng2 = createRng(s * 31)
      const uIdle = calcRasheedAiContinuousUnderstanding(false, rng2)
      expect(uIdle).toBeGreaterThanOrEqual(5)
      expect(uIdle).toBeLessThanOrEqual(15)
    }
  })

  it('2. guarantees 100% Catastrophic Crash when drift risk reaches or exceeds 100%', () => {
    for (let s = 1; s <= 500; s++) {
      const rng = createRng(s * 97)
      const res100 = rollRasheedAiDrift(100, rng)
      expect(res100.outcome).toBe('CATASTROPHIC_CRASH')

      const res120 = rollRasheedAiDrift(120, rng)
      expect(res120.outcome).toBe('CATASTROPHIC_CRASH')
    }
  })

  it('3. validates CHR-10 Course Understanding Cap is calibrated to 160', () => {
    expect(getCourseUnderstandingCap('CHR-10')).toBe(160)
    expect(clampCourseUnderstanding(150, 'CHR-10')).toBe(150)
    expect(clampCourseUnderstanding(160, 'CHR-10')).toBe(160)
    expect(clampCourseUnderstanding(180, 'CHR-10')).toBe(160)
  })

  it('4. verifies all 26 Rasheed tasks have rebalanced targetUnderstanding (+15%)', () => {
    const rasheedTasks = (tugasJson as any[]).filter((t) => t.id.startsWith('TSK-10'))
    expect(rasheedTasks).toHaveLength(26)

    // Baseline checks: TSK-1001 (25 -> 29), TSK-1026 final project (120 -> 138)
    const tsk1001 = rasheedTasks.find((t) => t.id === 'TSK-1001')
    expect(tsk1001?.targetUnderstanding).toBe(29)

    const tsk1026 = rasheedTasks.find((t) => t.id === 'TSK-1026')
    expect(tsk1026?.targetUnderstanding).toBe(138)

    // Ensure all tasks have targetUnderstanding > 0 and <= 160
    for (const t of rasheedTasks) {
      expect(t.targetUnderstanding).toBeGreaterThan(0)
      expect(t.targetUnderstanding).toBeLessThanOrEqual(160)
    }
  })

  it('5. enforces AI slot isolation: manual task selection cannot select Slot 2 AI task', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    const run = useGameStore.getState().currentRun!

    const manualTask: TaskRunState = {
      ...run.activeTasks[0],
      id: 'TSK-1002',
      name: 'Dokumentasi Arsitektur Model',
      course: 'Kecerdasan Buatan & Jaringan Saraf Tiruan',
      status: 'ACTIVE',
    }

    const aiTask: TaskRunState = {
      ...run.activeTasks[1],
      id: 'TSK-1001',
      name: 'Pipeline Preprocessing Dataset Citra [AI]',
      course: 'Kecerdasan Buatan & Jaringan Saraf Tiruan',
      isAiCompatible: true,
      status: 'ACTIVE',
    }

    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            activeTasks: [manualTask, aiTask],
            pinnedTaskIds: ['TSK-1002'],
            aiSlotTaskId: 'TSK-1001',
            selectedTaskId: 'TSK-1002',
          }
        : null,
    }))

    // Player attempts to select AI task directly for manual cards
    useGameStore.getState().setSelectedTaskId('TSK-1001')
    const stateAfterAttempt = useGameStore.getState().currentRun!
    // Must remain TSK-1002 or reject selection of TSK-1001
    expect(stateAfterAttempt.selectedTaskId).not.toBe('TSK-1001')
    expect(stateAfterAttempt.selectedTaskId).toBe('TSK-1002')
  })

  it('6. validates continuous AI understanding gain during advancePhase()', () => {
    useGameStore.getState().initRun('CHR-10', 88)
    const run = useGameStore.getState().currentRun!

    const aiTask: TaskRunState = {
      ...run.activeTasks[0],
      id: 'TSK-1001',
      name: 'Pipeline Preprocessing Dataset Citra [AI]',
      course: 'Kecerdasan Buatan & Jaringan Saraf Tiruan',
      isAiCompatible: true,
      status: 'ACTIVE',
    }

    const targetCourse = aiTask.course

    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            cycle: 1,
            phase: 'Pagi',
            activeTasks: [aiTask],
            aiSlotTaskId: 'TSK-1001',
            courseUnderstanding: { [targetCourse]: 10 },
          }
        : null,
    }))

    // Daytime advance (Pagi -> Siang) triggers applyExpertPhaseAdvance
    useGameStore.getState().advancePhase()
    const stateAfterAdvance = useGameStore.getState().currentRun!
    const uAfter = stateAfterAdvance.courseUnderstanding[targetCourse] ?? 0

    // Understanding must increase by at least 8 (8 to 20 range)
    expect(uAfter).toBeGreaterThanOrEqual(18)
    expect(uAfter).toBeLessThanOrEqual(30)
  })

  it('7. auto-locks Slot 1 task for Rasheed so manual cards strictly target Slot 1 and never arbitrary drawer tasks', () => {
    useGameStore.getState().initRun('CHR-10', 55)
    const run = useGameStore.getState().currentRun!

    const slot1Task: TaskRunState = {
      ...run.activeTasks[0],
      id: 'TSK-1002',
      name: 'Dokumentasi Arsitektur Model',
      progress: 0,
      targetProgress: 35,
      status: 'ACTIVE',
    }

    const drawerTask: TaskRunState = {
      ...run.activeTasks[1],
      id: 'TSK-1003',
      name: 'Analisis Sensitivitas Hyperparameter',
      progress: 0,
      targetProgress: 40,
      status: 'ACTIVE',
    }

    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            activeTasks: [slot1Task, drawerTask],
            pinnedTaskIds: ['TSK-1002'],
            selectedTaskId: null, // intentionally null to test auto-lock
            hand: ['TEK_01'], // Pomodoro: +4 progress
            stats: { ...s.currentRun.stats, energy: 5 },
          }
        : null,
    }))

    // Execute card play without explicit target
    useGameStore.getState().executePlayCard('TEK_01')
    const stateAfterPlay = useGameStore.getState().currentRun!

    const updatedSlot1 = stateAfterPlay.activeTasks.find((t) => t.id === 'TSK-1002')!
    const updatedDrawer = stateAfterPlay.activeTasks.find((t) => t.id === 'TSK-1003')!

    // Progress MUST enter Slot 1 task (+9 from Pomodoro)
    expect(updatedSlot1.progress).toBe(9)
    // Drawer task MUST NOT be touched (0)
    expect(updatedDrawer.progress).toBe(0)
    // selectedTaskId must remain locked to Slot 1 task
    expect(stateAfterPlay.selectedTaskId).toBe('TSK-1002')
  })

  it('8. ensures ActionLogEntry for Rasheed AI contains clear, visible continuous understanding delta', () => {
    useGameStore.getState().initRun('CHR-10', 99)
    const run = useGameStore.getState().currentRun!

    const aiTask: TaskRunState = {
      ...run.activeTasks[0],
      id: 'TSK-1001',
      name: 'Pipeline Preprocessing Dataset Citra [AI]',
      course: 'Kecerdasan Buatan & Jaringan Saraf Tiruan',
      isAiCompatible: true,
      status: 'ACTIVE',
    }

    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            cycle: 1,
            phase: 'Pagi',
            activeTasks: [aiTask],
            aiSlotTaskId: 'TSK-1001',
          }
        : null,
    }))

    useGameStore.getState().advancePhase()
    const stateAfter = useGameStore.getState().currentRun!
    const aiLog = stateAfter.actionHistory.find((entry) => entry.title.includes('AI Co-Pilot'))

    expect(aiLog).toBeDefined()
    expect(aiLog?.deltaUnderstanding).toBeDefined()
    expect(aiLog!.deltaUnderstanding![0].delta).toBeGreaterThanOrEqual(8)
    expect(aiLog!.deltaUnderstanding![0].delta).toBeLessThanOrEqual(20)
    expect(aiLog?.description).toContain('Pemahaman')
  })

  it('9. verifies drift risk increases by 1-5% dynamically per phase (not flat 5%)', () => {
    useGameStore.getState().initRun('CHR-10', 77)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 1,
        phase: 'Pagi',
        aiDriftRisk: 0,
        activeTasks: s.currentRun.activeTasks.map((t) => (t.id === 'TSK-1001' ? { ...t, status: 'ACTIVE' as const } : t)),
        aiSlotTaskId: 'TSK-1001',
      } : null,
    }))

    useGameStore.getState().advancePhase()
    const r1 = useGameStore.getState().currentRun!
    expect(r1.aiDriftRisk).toBeGreaterThanOrEqual(1)
    expect(r1.aiDriftRisk).toBeLessThanOrEqual(5)

    const prevDrift = r1.aiDriftRisk ?? 0
    useGameStore.getState().advancePhase()
    const r2 = useGameStore.getState().currentRun!
    const delta2 = (r2.aiDriftRisk ?? 0) - prevDrift
    expect(delta2).toBeGreaterThanOrEqual(1)
    expect(delta2).toBeLessThanOrEqual(5)
  })

  it('10. verifies calcSudokuBlanks calculates correct blank counts for base drift and issue stacks', () => {
    // Base drift thresholds
    expect(calcSudokuBlanks(20, [])).toBe(6) // Drift < 40%
    expect(calcSudokuBlanks(50, [])).toBe(10) // Drift 40-79%
    expect(calcSudokuBlanks(85, [])).toBe(14) // Drift 80-99%
    expect(calcSudokuBlanks(100, [])).toBe(18) // Drift 100% (Kernel Crash tersulit)

    // With stacked issues
    // HALLUCINATION (+1), API_ERROR (+1), LOW_PERFORM (+1), DISCONNECT (+2)
    expect(calcSudokuBlanks(20, ['HALLUCINATION', 'DISCONNECT'])).toBe(6 + 1 + 2) // 9 blanks
    expect(calcSudokuBlanks(50, ['API_ERROR', 'LOW_PERFORM'])).toBe(10 + 1 + 1) // 12 blanks

    // Max cap: 20 blanks
    expect(calcSudokuBlanks(100, ['DISCONNECT', 'DISCONNECT'])).toBe(20)

    // Hints reduce blanks
    expect(calcSudokuBlanks(100, [], 2)).toBe(16)

    // Meta verification
    expect(AI_ISSUES_META.HALLUCINATION.blanksAdded).toBe(1)
    expect(AI_ISSUES_META.API_ERROR.blanksAdded).toBe(1)
    expect(AI_ISSUES_META.LOW_PERFORM.blanksAdded).toBe(1)
    expect(AI_ISSUES_META.DISCONNECT.blanksAdded).toBe(2)
  })

  it('11. verifies Cognitive Offloading: Slot 2 AI task is excluded from calcMentalBurden for Rasheed', () => {
    const tasks: TaskRunState[] = [
      { id: 'TSK-1002', name: 'Manual Task 1', course: 'Kecerdasan Buatan', scale: 'Sedang', status: 'ACTIVE', progress: 0, targetProgress: 30, remainingBabak: 12, targetUnderstanding: 30 },
      { id: 'TSK-1001', name: 'AI Slot Task', course: 'Kecerdasan Buatan', scale: 'Besar', status: 'ACTIVE', progress: 0, targetProgress: 50, remainingBabak: 16, targetUnderstanding: 40 },
    ]

    // Without exclusion: Sedang (2) + Besar (3) = 5
    const burdenStandard = calcMentalBurden(tasks)
    expect(burdenStandard).toBe(5)

    // With Slot 2 AI excluded (Cognitive Offloading): Sedang (2) only = 2
    const burdenRasheed = calcMentalBurden(tasks, [], 'TSK-1001')
    expect(burdenRasheed).toBe(2)
  })

  it('12. verifies fail-safe prerequisite flexibility via alternative modules for Rasheed', () => {
    // Standard linear fulfillment
    expect(checkPrerequisitesMet(['TSK-1002'], ['TSK-1002'])).toBe(true)
    expect(checkPrerequisitesMet(['TSK-1002'], ['TSK-1001'])).toBe(false)

    // Alternative AI modules for TSK-1002: TSK-1014 or TSK-1023
    expect(checkPrerequisitesMet(['TSK-1002'], ['TSK-1014'])).toBe(true)
    expect(checkPrerequisitesMet(['TSK-1002'], ['TSK-1023'])).toBe(true)

    // Alternative HW modules for TSK-1011: TSK-1017 or TSK-1021
    expect(checkPrerequisitesMet(['TSK-1011'], ['TSK-1017'])).toBe(true)
    expect(checkPrerequisitesMet(['TSK-1011'], ['TSK-1021'])).toBe(true)

    // Non-alternative task must strictly require exact ID
    expect(checkPrerequisitesMet(['TSK-0801'], ['TSK-1014'])).toBe(false)
  })

  it('13. verifies dismissSudokuDebug is disabled and resolveSudokuDebug advances 2 phases with drift reduction', () => {
    useGameStore.getState().initRun('CHR-10', 101)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 3,
        phase: 'Pagi',
        aiDriftRisk: 40,
        isAiCatastrophicCrash: true,
        modalQueue: ['SUDOKU_DEBUG'],
      } : null,
    }))

    // 1. Dismiss debug is strictly disabled in final revision
    const dismissed = useGameStore.getState().dismissSudokuDebug()
    expect(dismissed).toBe(false)

    // Modal queue remains untouched
    const runAfterAttempt = useGameStore.getState().currentRun!
    expect(runAfterAttempt.modalQueue).toContain('SUDOKU_DEBUG')
    expect(runAfterAttempt.cycle).toBe(3)
    expect(runAfterAttempt.phase).toBe('Pagi')

    // 2. Resolve Sudoku Debugging: advances 2 phases, reduces drift by 50-100%, clears crash
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { ...s.currentRun.stats, stress: 7, joy: 5 },
      } : null,
    }))

    useGameStore.getState().resolveSudokuDebug(true)
    const runAfterResolve = useGameStore.getState().currentRun!

    expect(runAfterResolve.isAiCatastrophicCrash).toBe(false)
    // Drift is reduced by 50-100% (initial was 40 -> max remaining is 20)
    expect(runAfterResolve.aiDriftRisk).toBeLessThanOrEqual(20)
    expect(runAfterResolve.activeAiIssues).toEqual([])
    expect(runAfterResolve.modalQueue).not.toContain('SUDOKU_DEBUG')
    expect(runAfterResolve.cycle).toBe(3)
    expect(runAfterResolve.phase).toBe('Sore') // Advances 2 phases (Pagi -> Sore)
    expect(runAfterResolve.stats.stress).toBe(5) // -2 Stress
    expect(runAfterResolve.stats.joy).toBe(6) // +1 Joy
  })

  it('14. verifies Skripsi Rasheed TSK-1026 has targetProgress calibrated to 250', () => {
    const rasheedTasks = (tugasJson as any[]).filter((t) => t.id.startsWith('TSK-10'))
    const tsk1026 = rasheedTasks.find((t) => t.id === 'TSK-1026')
    expect(tsk1026).toBeDefined()
    expect(tsk1026?.targetProgress).toBe(250)
    expect(tsk1026?.targetUnderstanding).toBe(138)
    expect(tsk1026?.isAiCompatible).toBe(true)
  })

  it('15. verifies checkRasheedAiCrash safe zone (<40% drift = 0% crash) and 100% crash at >=100% drift', () => {
    // 1. Safe zone: Any drift under 40% NEVER crashes regardless of roll
    for (let d = 0; d < 40; d += 5) {
      expect(checkRasheedAiCrash(d, 0.0001)).toBe(false)
      expect(checkRasheedAiCrash(d, 0.5)).toBe(false)
      expect(checkRasheedAiCrash(d, 0.999)).toBe(false)
    }

    // 2. Scaled moderate zone: 40% to 99% has reduced moderate crash odds
    // At drift 50%: crashChance is ((50-35)/100)*0.35 = 0.0525 (5.25%)
    expect(checkRasheedAiCrash(50, 0.05)).toBe(true)
    expect(checkRasheedAiCrash(50, 0.06)).toBe(false)

    // At drift 80%: crashChance is ((80-35)/100)*0.35 = 0.1575 (15.75%)
    expect(checkRasheedAiCrash(80, 0.15)).toBe(true)
    expect(checkRasheedAiCrash(80, 0.16)).toBe(false)

    // 3. Guaranteed crash at 100% or above
    expect(checkRasheedAiCrash(100, 0.9999)).toBe(true)
    expect(checkRasheedAiCrash(120, 0.9999)).toBe(true)
  })

  it('16. verifies calcRasheedAiCappedProgress strictly caps AI task progress at 75%', () => {
    expect(RASHEED_AI_PROGRESS_CAP_RATIO).toBe(0.75)

    // Example with Skripsi: targetProgress = 250, 75% cap = 187
    const target = 250
    const cap = Math.floor(target * 0.75) // 187
    expect(cap).toBe(187)

    // Below cap: gains normal progress
    const res1 = calcRasheedAiCappedProgress(150, target, 15)
    expect(res1.nextProgress).toBe(165)
    expect(res1.actualGain).toBe(15)
    expect(res1.isCapped).toBe(false)

    // Approaching cap: gains up to 187 and isCapped becomes true
    const res2 = calcRasheedAiCappedProgress(180, target, 15)
    expect(res2.nextProgress).toBe(187)
    expect(res2.actualGain).toBe(7)
    expect(res2.isCapped).toBe(true)

    // At or above cap: gains 0 progress and remains capped
    const res3 = calcRasheedAiCappedProgress(187, target, 15)
    expect(res3.nextProgress).toBe(187)
    expect(res3.actualGain).toBe(0)
    expect(res3.isCapped).toBe(true)

    const res4 = calcRasheedAiCappedProgress(200, target, 10)
    expect(res4.nextProgress).toBe(200)
    expect(res4.actualGain).toBe(0)
    expect(res4.isCapped).toBe(true)
  })

  it('17. verifies advancePhase() with Rasheed AI task respects 75% progress ceiling', () => {
    useGameStore.getState().initRun('CHR-10', 999)
    const run = useGameStore.getState().currentRun!

    const skripsiTask: TaskRunState = {
      ...run.activeTasks[0],
      id: 'TSK-1026',
      name: 'Skripsi: Deep Reinforcement Learning Robotika',
      scale: 'Tugas Akhir',
      progress: 185, // Near 75% cap (187 of 250)
      targetProgress: 250,
      targetUnderstanding: 138,
      status: 'ACTIVE',
      isAiCompatible: true,
    }

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 10,
        phase: 'Pagi',
        activeTasks: [skripsiTask],
        aiSlotTaskId: 'TSK-1026',
        aiDriftRisk: 10, // Safe zone, no crash
      } : null,
    }))

    // Advance Pagi -> Siang: AI processes autonomous progress
    useGameStore.getState().advancePhase()
    const stateAfter1 = useGameStore.getState().currentRun!
    const taskAfter1 = stateAfter1.activeTasks.find((t) => t.id === 'TSK-1026')!

    // Must be capped at exactly 187 (75% of 250)
    expect(taskAfter1.progress).toBe(187)

    // Advance Siang -> Sore: AI should NOT increase progress beyond 187
    useGameStore.getState().advancePhase()
    const stateAfter2 = useGameStore.getState().currentRun!
    const taskAfter2 = stateAfter2.activeTasks.find((t) => t.id === 'TSK-1026')!
    expect(taskAfter2.progress).toBe(187)
  })
})
