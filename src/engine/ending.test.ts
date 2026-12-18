import { describe, expect, it } from 'vitest'
import type { ActiveRunState } from '../data/types'
import { resolveEnding } from './ending'

const mockState = (overrides: Partial<ActiveRunState> = {}): ActiveRunState => {
  const pastiTaskIds = ['TSK-0101', 'TSK-0102', 'TSK-0104', 'TSK-0105', 'TSK-0110']
  const regularTasks = pastiTaskIds.map((id) => ({
    id,
    characterId: 'CHR-01' as const,
    course: 'Komunikasi',
    name: `Tugas ${id}`,
    scale: 'Kecil' as const,
    targetUnderstanding: 30,
    targetProgress: 50,
    progress: 50,
    lifespanBabak: 64,
    remainingBabak: 0,
    status: 'COMPLETED' as const,
    spawnRange: { minCycle: 1, maxCycle: 4 },
    probability: 'Pasti' as const,
  }))

  return {
    seed: 1,
    rngState: 1,
    gameState: 'STATE_RUN_COMPLETE',
    characterId: 'CHR-01',
    cycle: 16,
    phase: 'Malam',
    stats: { energy: 5, joy: 5, stress: 5 },
    activeTasks: [
      ...regularTasks,
      {
        id: 'TSK-0119',
        characterId: 'CHR-01',
        course: 'Skripsi',
        name: 'Tugas Akhir',
        scale: 'Tugas Akhir',
        targetUnderstanding: 50,
        targetProgress: 100,
        progress: 100,
        lifespanBabak: 64,
        remainingBabak: 0,
        status: 'COMPLETED',
        spawnRange: { minCycle: 8, maxCycle: 12 },
        probability: 'Pool TA (Pasti)',
      },
    ],
    courseUnderstanding: {},
    deck: [],
    drawPile: [],
    hand: [],
    discardPile: [],
    exhaustPile: [],
    rerollsLeft: 2,
    thinningUsed: false,
    absenceCount: 0,
    burnoutStreak: 0,
    apathyStreak: 0,
    activeConditions: [],
    selectedTaskId: null,
    pendingEventId: null,
    finalEndingId: null,
    finalGpa: 3.5,
    finalScore: 1000,
    lectureActive: false,
    actionHistory: [],
    pendingTaskArrival: null,
    ...overrides,
  }
}

describe('ending engine', () => {
  it('resolves END_09 on attendance failure (absenceCount >= 2)', () => {
    const s = mockState({ absenceCount: 2 })
    expect(resolveEnding(s, 3.8)).toBe('END_09')
  })

  it('resolves END_07 on 3 burnout streak', () => {
    const s = mockState({ burnoutStreak: 3 })
    expect(resolveEnding(s, 3.8)).toBe('END_07')
  })

  it('resolves END_08 on 4 apathy streak', () => {
    const s = mockState({ apathyStreak: 4 })
    expect(resolveEnding(s, 3.8)).toBe('END_08')
  })

  it('resolves END_10 when cycle 16 ends and TA progress < 85%', () => {
    const s = mockState({
      activeTasks: [
        {
          id: 'TSK-0101',
          characterId: 'CHR-01',
          course: 'Skripsi',
          name: 'Tugas Akhir',
          scale: 'Tugas Akhir',
          targetUnderstanding: 50,
          targetProgress: 100,
          progress: 80, // < 85%
          lifespanBabak: 64,
          remainingBabak: 0,
          status: 'ACTIVE',
          spawnRange: { minCycle: 8, maxCycle: 12 },
          probability: 'Pool TA (Pasti)',
        },
      ],
    })
    expect(resolveEnding(s, 3.0)).toBe('END_10')
  })

  it('resolves END_10 when cycle 16 ends, TA progress >= 85%, but not submitted via SKS card', () => {
    const s = mockState({
      isClutchSubmitted: false,
      activeTasks: [
        {
          id: 'TSK-0101',
          characterId: 'CHR-01',
          course: 'Skripsi',
          name: 'Tugas Akhir',
          scale: 'Tugas Akhir',
          targetUnderstanding: 50,
          targetProgress: 100,
          progress: 90, // >= 85%, but never played SKS!
          lifespanBabak: 64,
          remainingBabak: 0,
          status: 'ACTIVE',
          spawnRange: { minCycle: 8, maxCycle: 12 },
          probability: 'Pool TA (Pasti)',
        },
      ],
    })
    expect(resolveEnding(s, 3.0)).toBe('END_10')
  })

  it('resolves END_05 on clutch submit (85% rule via SKS card)', () => {
    const s = mockState({ isClutchSubmitted: true })
    expect(resolveEnding(s, 3.2)).toBe('END_05')
  })

  it('resolves END_01 (S Rank) on high GPA >= 3.51 with high joy & low stress and all guaranteed tasks completed', () => {
    const s = mockState({ stats: { energy: 7, joy: 8, stress: 2 } })
    expect(resolveEnding(s, 3.85)).toBe('END_01')
  })

  it('rejects END_01 and falls back to END_03 if any guaranteed task was uncompleted or missed', () => {
    const base = mockState({ stats: { energy: 7, joy: 8, stress: 2 } })
    // Remove one guaranteed task (e.g. TSK-0102 was never finished/spawned)
    const incompleteTasks = base.activeTasks.filter((t) => t.id !== 'TSK-0102')
    const s = { ...base, activeTasks: incompleteTasks }
    expect(resolveEnding(s, 3.85)).toBe('END_03')
  })

  it('rejects END_01 and falls back to END_03 if any task was DROPPED or EXPIRED', () => {
    const base = mockState({ stats: { energy: 7, joy: 8, stress: 2 } })
    const droppedTasks = base.activeTasks.map((t) => (t.id === 'TSK-0104' ? { ...t, status: 'DROPPED' as const } : t))
    const s = { ...base, activeTasks: droppedTasks }
    expect(resolveEnding(s, 3.85)).toBe('END_03')
  })

  it('resolves END_02 (A Rank Hollow) on high GPA >= 3.51 but high stress', () => {
    const s = mockState({ stats: { energy: 3, joy: 2, stress: 9 } })
    expect(resolveEnding(s, 3.9)).toBe('END_02')
  })

  it('resolves END_03 (A Rank Balanced) on GPA 3.0-3.5 and balanced stats', () => {
    const s = mockState({ stats: { energy: 5, joy: 6, stress: 5 } })
    expect(resolveEnding(s, 3.3)).toBe('END_03')
  })

  it('resolves END_04 (B Rank Pragmatic) on GPA 2.76-2.99', () => {
    const s = mockState({ stats: { energy: 5, joy: 5, stress: 4 } })
    expect(resolveEnding(s, 2.85)).toBe('END_04')
  })

  it('resolves END_06 (C Rank Barely) as fallback graduation', () => {
    const s = mockState({ stats: { energy: 4, joy: 3, stress: 7 } })
    expect(resolveEnding(s, 2.5)).toBe('END_06')
  })

  it('resolves END_10 for Celyn (CHR-03) if TA is 90% because Celyn cannot clutch-submit', () => {
    const s = mockState({
      characterId: 'CHR-03',
      activeTasks: [
        {
          id: 'TSK-0301',
          characterId: 'CHR-03',
          course: 'Skripsi',
          name: 'Tugas Akhir',
          scale: 'Tugas Akhir',
          targetUnderstanding: 50,
          targetProgress: 100,
          progress: 90, // >= 85%, but Celyn requires 100%!
          lifespanBabak: 64,
          remainingBabak: 0,
          status: 'ACTIVE',
          spawnRange: { minCycle: 8, maxCycle: 12 },
          probability: 'Pool TA (Pasti)',
        },
      ],
    })
    expect(resolveEnding(s, 3.5)).toBe('END_10')
  })

  it('resolves END_03 for high GPA >= 3.51 with balanced stats (Joy 6, Stress 5)', () => {
    const s = mockState({ stats: { energy: 5, joy: 6, stress: 5 } })
    expect(resolveEnding(s, 3.85)).toBe('END_03')
  })

  it('resolves END_10 when surrendered/ended early (Cycle 4) with incomplete TA', () => {
    const s = mockState({
      cycle: 4,
      activeTasks: [
        {
          id: 'TSK-0101',
          characterId: 'CHR-01',
          course: 'Skripsi',
          name: 'Tugas Akhir',
          scale: 'Tugas Akhir',
          targetUnderstanding: 50,
          targetProgress: 100,
          progress: 10,
          lifespanBabak: 64,
          remainingBabak: 50,
          status: 'ACTIVE',
          spawnRange: { minCycle: 8, maxCycle: 12 },
          probability: 'Pool TA (Pasti)',
        },
      ],
    })
    expect(resolveEnding(s, 3.5)).toBe('END_10')
  })

  it('resolves END_10 when GPA is below 2.00 even if TA is completed', () => {
    const s = mockState() // mockState has TA COMPLETED
    expect(resolveEnding(s, 1.85)).toBe('END_10')
  })
})
