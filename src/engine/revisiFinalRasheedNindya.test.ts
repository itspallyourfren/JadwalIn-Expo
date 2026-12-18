import { describe, it, expect } from 'vitest'
import {
  generateSudoku4x4,
  validateSudoku4x4,
  getSudoku4x4Hint,
  calcRasheedDriftReduction,
  calcRasheedDriftBurden,
  applyNindyaStudioClamps,
  applyStudioHangoverClamps,
  isStudioCharretteCycle,
  isNindyaHangoverCycle,
} from './expertMechanics'
import { calcMentalBurden } from './formula'
import { createRng } from './rng'
import type { PlayerStats, TaskRunState } from '../data/types'

describe('Revisi Final Karakter Rasheed (CHR-10) & Nindya (CHR-11) Pure Engine Tests', () => {
  describe('Sudoku 4x4 Generator & Validator', () => {
    it('generates a valid 4x4 solution and puzzle with 4-6 blanks by default', () => {
      const rng = createRng(42)
      const { puzzle, solution, blankCount } = generateSudoku4x4(rng)

      expect(puzzle.length).toBe(4)
      expect(puzzle[0].length).toBe(4)
      expect(solution.length).toBe(4)
      expect(blankCount).toBeGreaterThanOrEqual(4)
      expect(blankCount).toBeLessThanOrEqual(6)

      // The solution must be completely valid
      expect(validateSudoku4x4(solution)).toBe(true)

      // The puzzle must have exactly blankCount zeros
      const zeroCount = puzzle.flat().filter((v) => v === 0).length
      expect(zeroCount).toBe(blankCount)
    })

    it('rejects invalid 4x4 grids (duplicate numbers in rows, cols, or 2x2 blocks)', () => {
      const invalidRow = [
        [1, 1, 3, 4],
        [3, 4, 1, 2],
        [2, 1, 4, 3],
        [4, 3, 2, 1],
      ]
      expect(validateSudoku4x4(invalidRow)).toBe(false)

      const invalidBlock = [
        [1, 2, 3, 4],
        [2, 1, 4, 3],
        [3, 4, 1, 2],
        [4, 3, 2, 1],
      ]
      // In block top-left: 1, 2, 2, 1 -> duplicate 1 and 2 in block!
      expect(validateSudoku4x4(invalidBlock)).toBe(false)
    })

    it('provides correct hints by revealing solution cells', () => {
      const rng = createRng(123)
      const { puzzle, solution } = generateSudoku4x4(rng, 4)
      const res = getSudoku4x4Hint(puzzle, solution, 0)

      expect(res.success).toBe(true)
      expect(res.hintsUsed).toBe(1)
      const initialZeros = puzzle.flat().filter((v) => v === 0).length
      const afterZeros = res.puzzle.flat().filter((v) => v === 0).length
      expect(afterZeros).toBe(initialZeros - 1)
    })
  })

  describe('Rasheed AI Drift Reduction & Mental Burden', () => {
    it('reduces drift by 50% to 100% of current drift value', () => {
      const rng1 = () => 0.0 // factor = 0.5 (50% reduction)
      expect(calcRasheedDriftReduction(80, rng1)).toBe(40)

      const rng2 = () => 1.0 // factor = 1.0 (100% reduction)
      expect(calcRasheedDriftReduction(80, rng2)).toBe(0)

      const rng3 = () => 0.5 // factor = 0.75 (75% reduction)
      expect(calcRasheedDriftReduction(80, rng3)).toBe(20)
    })

    it('calculates +1 mental burden per 25% drift when AI is not broken', () => {
      expect(calcRasheedDriftBurden(0, false)).toBe(0)
      expect(calcRasheedDriftBurden(24, false)).toBe(0)
      expect(calcRasheedDriftBurden(25, false)).toBe(1)
      expect(calcRasheedDriftBurden(49, false)).toBe(1)
      expect(calcRasheedDriftBurden(50, false)).toBe(2)
      expect(calcRasheedDriftBurden(75, false)).toBe(3)
      expect(calcRasheedDriftBurden(100, false)).toBe(4)

      // When AI is broken, drift mental burden is 0 (terminal debug takes over)
      expect(calcRasheedDriftBurden(75, true)).toBe(0)
    })

    it('integrates extraBurden into calcMentalBurden formula', () => {
      const tasks: TaskRunState[] = [
        { id: 'TSK-1002', name: 'Task 1', course: 'Kecerdasan Buatan', scale: 'Sedang', status: 'ACTIVE', progress: 0, targetProgress: 30, remainingBabak: 12, targetUnderstanding: 30 },
      ]
      // Sedang scale = 2
      expect(calcMentalBurden(tasks, [], ['TSK-1002'])).toBe(2)
      // With extraBurden +2 (from 50% drift)
      expect(calcMentalBurden(tasks, [], ['TSK-1002'], null, 2)).toBe(4)
    })
  })

  describe('Nindya Studio & Studio Hangover Clamps', () => {
    it('applies immortal studio clamps: Energy 10, Joy 1, Stress 9', () => {
      const initial: PlayerStats = { energy: 3, joy: 8, stress: 2 }
      const clamped = applyNindyaStudioClamps(initial)
      expect(clamped).toEqual({ energy: 10, joy: 1, stress: 9 })
    })

    it('identifies studio cycles (4, 8, 12, 16) and hangover cycles (5, 9, 13)', () => {
      expect(isStudioCharretteCycle(4)).toBe(true)
      expect(isStudioCharretteCycle(5)).toBe(false)
      expect(isNindyaHangoverCycle(5)).toBe(true)
      expect(isNindyaHangoverCycle(9)).toBe(true)
      expect(isNindyaHangoverCycle(13)).toBe(true)
      expect(isNindyaHangoverCycle(14)).toBe(false)
    })

    it('applies hangover clamps during cycles 5, 9, 13 across phases: Max Energy 5, Max Joy 5, Min Stress 5', () => {
      const overStats: PlayerStats = { energy: 8, joy: 7, stress: 2 }
      const clamped = applyStudioHangoverClamps(5, 'Siang', overStats)
      expect(clamped.energy).toBe(5)
      expect(clamped.joy).toBe(5)
      expect(clamped.stress).toBe(5)

      const underStats: PlayerStats = { energy: 3, joy: 3, stress: 8 }
      const clampedUnder = applyStudioHangoverClamps(9, 'Sore', underStats)
      expect(clampedUnder.energy).toBe(3)
      expect(clampedUnder.joy).toBe(3)
      expect(clampedUnder.stress).toBe(8)
    })
  })

  describe('Rasheed AI Autonomous Progress on Night Transition & Desk-Sidebar Sync', () => {
    it('executes AI autonomous progress on night transition (applyExpertNightTransition)', async () => {
      const { applyExpertNightTransition } = await import('../store/expertActionsHelper')
      const initialTask: TaskRunState = {
        id: 'TSK-1002',
        name: 'AI Model Optimization',
        course: 'Kecerdasan Buatan',
        scale: 'Sedang',
        status: 'ACTIVE',
        progress: 10,
        targetProgress: 30,
        remainingBabak: 12,
        targetUnderstanding: 30,
        isAiCompatible: true,
      }
      const run: any = {
        characterId: 'CHR-10',
        seed: 42,
        cycle: 4,
        phase: 'Malam',
        aiSlotTaskId: 'TSK-1002',
        aiDriftRisk: 20,
        isAiCatastrophicCrash: false,
        activeTasks: [initialTask],
        courseUnderstanding: { 'Kecerdasan Buatan': 15 },
        stats: { energy: 5, joy: 5, stress: 3 },
      }
      const nextRun: any = {
        ...run,
        cycle: 5,
        phase: 'Pagi',
        activeTasks: [{ ...initialTask, remainingBabak: 11 }],
      }

      const result = applyExpertNightTransition(run, nextRun, [])
      expect(result.tasks).toBeDefined()
      expect(result.tasks![0].progress).toBeGreaterThan(10)
      expect(result.courseUnderstanding!['Kecerdasan Buatan']).toBeGreaterThanOrEqual(15)
      expect(result.aiDriftRisk).toBeGreaterThan(20)
      expect(result.aiLogEntry).toBeDefined()
    })

    it('clears aiSlotTaskId on night transition if the assigned task is no longer active', async () => {
      const { advanceNightTransition } = await import('../store/gameNight')
      const expiredTask: TaskRunState = {
        id: 'TSK-1001',
        name: 'Algoritma Pemrograman',
        course: 'Struktur Data',
        scale: 'Kecil',
        status: 'EXPIRED',
        progress: 5,
        targetProgress: 20,
        remainingBabak: 0,
        targetUnderstanding: 20,
      }
      const run: any = {
        characterId: 'CHR-10',
        seed: 42,
        cycle: 4,
        phase: 'Malam',
        aiSlotTaskId: 'TSK-1001',
        pinnedTaskIds: ['TSK-1001'],
        stats: { energy: 5, joy: 5, stress: 3 },
        activeTasks: [expiredTask],
      }
      const { nextRun } = advanceNightTransition(run, [expiredTask], true, 'Pagi')
      expect(nextRun.aiSlotTaskId).toBeNull()
      expect(nextRun.pinnedTaskIds).toEqual([])
    })
  })
})
