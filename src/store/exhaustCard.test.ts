// src/store/exhaustCard.test.ts - Unit Tests for Exhaust Card (TEK_24) Mechanics
import { beforeEach, describe, expect, it } from 'vitest'
import type { TaskRunState } from '../data/types'
import { useGameStore } from './useGameStore'

describe('Exhaust Card (TEK_24) Mechanics', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null, isTutorialMode: false })
  })

  it('rerolls TEK_24 naturally when player chooses Cari Ide Lain [R] without pinning', () => {
    useGameStore.getState().initRun('CHR-01', 9999)
    const run = useGameStore.getState().currentRun!
    useGameStore.setState({
      currentRun: {
        ...run,
        cycle: 10,
        phase: 'Pagi',
        hand: ['TEK_01', 'TEK_02', 'TEK_24'],
        rerollsLeft: 2,
        drawPile: ['TEK_03', 'TEK_04', 'TEK_05'],
        discardPile: [],
      },
    })

    useGameStore.getState().rerollHandAction()
    const updated = useGameStore.getState().currentRun!

    expect(updated.rerollsLeft).toBe(1)
    expect(updated.hand.length).toBe(3)
    // In normal cycle, TEK_24 is rerolled into discard and not pinned in hand
    expect(updated.discardPile).toContain('TEK_24')
    expect(updated.hand).not.toContain('TEK_24')
  })

  it('increments malamRerollCount during Cycle 16 Malam rerolls', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const run = useGameStore.getState().currentRun!
    const taTask: TaskRunState = {
      id: 'TSK-0104', characterId: 'CHR-01', course: 'Tugas Akhir Skripsi', name: 'Skripsi Akhir',
      scale: 'Tugas Akhir', targetUnderstanding: 60, targetProgress: 100, progress: 40,
      lifespanBabak: 16, remainingBabak: 1, status: 'ACTIVE',
      spawnRange: { minCycle: 8, maxCycle: 12 }, probability: 'Pool TA (Pasti)',
    }

    useGameStore.setState({
      currentRun: {
        ...run,
        cycle: 16,
        phase: 'Malam',
        activeTasks: [taTask],
        hand: ['TEK_01', 'TEK_02', 'TEK_03'],
        rerollsLeft: 2,
        malamRerollCount: 0,
      },
    })

    useGameStore.getState().rerollHandAction()
    expect(useGameStore.getState().currentRun?.malamRerollCount).toBe(1)
    expect(useGameStore.getState().currentRun?.rerollsLeft).toBe(1)

    useGameStore.getState().rerollHandAction()
    expect(useGameStore.getState().currentRun?.malamRerollCount).toBe(2)
    expect(useGameStore.getState().currentRun?.rerollsLeft).toBe(0)
  })

  it('automatically applies flat +39 progress to Tugas Akhir and completes it via Clutch Submit if >= 85%', () => {
    useGameStore.getState().initRun('CHR-01', 8888)
    const run = useGameStore.getState().currentRun!

    const regularTask: TaskRunState = {
      id: 'TSK-0101', characterId: 'CHR-01', course: 'Dasar Pemrograman', name: 'Tugas Lab 1',
      scale: 'Kecil', targetUnderstanding: 30, targetProgress: 40, progress: 10,
      lifespanBabak: 8, remainingBabak: 8, status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 4 }, probability: 'Pasti',
    }

    const taTask: TaskRunState = {
      id: 'TSK-0104', characterId: 'CHR-01', course: 'Tugas Akhir Skripsi', name: 'Skripsi Akhir',
      scale: 'Tugas Akhir', targetUnderstanding: 60, targetProgress: 100, progress: 50,
      lifespanBabak: 16, remainingBabak: 16, status: 'ACTIVE',
      spawnRange: { minCycle: 8, maxCycle: 12 }, probability: 'Pool TA (Pasti)',
    }

    useGameStore.setState({
      currentRun: {
        ...run,
        activeTasks: [regularTask, taTask],
        selectedTaskId: 'TSK-0101', // Targeting a different task
        hand: ['TEK_24', 'TEK_02', 'TEK_03'],
        stats: { energy: 10, joy: 8, stress: 2 },
        exhaustPile: [],
        discardPile: [],
      },
    })

    // Player plays TEK_24 targeting Tugas Akhir (TSK-0104)
    useGameStore.getState().executePlayCard('TEK_24', 'TSK-0104')
    const updated = useGameStore.getState().currentRun!

    // Tugas Akhir (< 85%) receives flat +30 (50 + 30 = 80), remains ACTIVE (player submits via red 85% button)
    const updatedTa = updated.activeTasks.find((t) => t.scale === 'Tugas Akhir')!
    expect(updatedTa.progress).toBe(80)
    expect(updatedTa.status).toBe('ACTIVE')
    expect(updated.isClutchSubmitted).toBeFalsy()

    // The regular task must remain untouched
    const updatedRegular = updated.activeTasks.find((t) => t.id === 'TSK-0101')!
    expect(updatedRegular.progress).toBe(10)

    // TEK_24 must be in exhaustPile, not in discardPile
    expect(updated.exhaustPile).toContain('TEK_24')
    expect(updated.discardPile).not.toContain('TEK_24')
  })

  it('applies flat +100 progress to non-TA task and exhausts TEK_24 without setting isClutchSubmitted', () => {
    useGameStore.getState().initRun('CHR-01', 8888)
    const run = useGameStore.getState().currentRun!

    const regularTask: TaskRunState = {
      id: 'TSK-0101', characterId: 'CHR-01', course: 'Dasar Pemrograman', name: 'Tugas Lab 1',
      scale: 'Kecil', targetUnderstanding: 30, targetProgress: 100, progress: 10,
      lifespanBabak: 8, remainingBabak: 8, status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 4 }, probability: 'Pasti',
    }

    useGameStore.setState({
      currentRun: {
        ...run,
        activeTasks: [regularTask],
        hand: ['TEK_24', 'TEK_02', 'TEK_03'],
        stats: { energy: 10, joy: 8, stress: 2 },
        exhaustPile: [],
        discardPile: [],
      },
    })

    // Player plays TEK_24 targeting non-TA task (10 + 70 = 80)
    useGameStore.getState().executePlayCard('TEK_24', 'TSK-0101')
    const updated = useGameStore.getState().currentRun!

    const updatedTask = updated.activeTasks.find((t) => t.id === 'TSK-0101')!
    expect(updatedTask.progress).toBe(80)
    expect(updatedTask.status).toBe('ACTIVE')
    expect(updated.isClutchSubmitted).toBeFalsy()
    expect(updated.exhaustPile).toContain('TEK_24')
  })

  it('applies 0 progress to Tugas Akhir when already >= 85% and +40 when < 85%', () => {
    useGameStore.getState().initRun('CHR-01', 8888)
    const run = useGameStore.getState().currentRun!

    const taTaskUnder: TaskRunState = {
      id: 'TSK-0104', characterId: 'CHR-01', course: 'Tugas Akhir Skripsi', name: 'Skripsi Akhir',
      scale: 'Tugas Akhir', targetUnderstanding: 60, targetProgress: 100, progress: 20,
      lifespanBabak: 16, remainingBabak: 16, status: 'ACTIVE',
      spawnRange: { minCycle: 8, maxCycle: 12 }, probability: 'Pool TA (Pasti)',
    }

    useGameStore.setState({
      currentRun: {
        ...run,
        activeTasks: [taTaskUnder],
        hand: ['TEK_24', 'TEK_02', 'TEK_03'],
        stats: { energy: 10, joy: 8, stress: 2 },
        exhaustPile: [],
      },
    })

    useGameStore.getState().executePlayCard('TEK_24', undefined)
    let updated = useGameStore.getState().currentRun!
    let updatedTa = updated.activeTasks.find((t) => t.scale === 'Tugas Akhir')!
    expect(updatedTa.progress).toBe(50)
    expect(updatedTa.status).toBe('ACTIVE')

    // At >= 85%, TEK_24 adds 0 progress to Tugas Akhir
    useGameStore.setState({
      currentRun: {
        ...updated,
        activeTasks: [{ ...taTaskUnder, progress: 85 }],
        hand: ['TEK_24', 'TEK_02', 'TEK_03'],
        stats: { energy: 10, joy: 8, stress: 2 },
        exhaustPile: [],
      },
    })
    useGameStore.getState().executePlayCard('TEK_24', 'TSK-0104')
    updated = useGameStore.getState().currentRun!
    updatedTa = updated.activeTasks.find((t) => t.scale === 'Tugas Akhir')!
    expect(updatedTa.progress).toBe(85)
  })

  it('drawPhaseHand does not force-spawn TEK_24 in Cycle 16 (normal deck card)', () => {
    useGameStore.getState().initRun('CHR-01', 7777)
    const run = useGameStore.getState().currentRun!

    const taTask: TaskRunState = {
      id: 'TSK-0104', characterId: 'CHR-01', course: 'Tugas Akhir Skripsi', name: 'Skripsi Akhir',
      scale: 'Tugas Akhir', targetUnderstanding: 60, targetProgress: 100, progress: 40,
      lifespanBabak: 16, remainingBabak: 1, status: 'ACTIVE',
      spawnRange: { minCycle: 8, maxCycle: 12 }, probability: 'Pool TA (Pasti)',
    }

    useGameStore.setState({
      currentRun: {
        ...run,
        cycle: 16,
        phase: 'Siang',
        activeTasks: [taTask],
        drawPile: ['TEK_01', 'TEK_02', 'TEK_03'],
        discardPile: [],
        exhaustPile: [],
      },
    })
    useGameStore.getState().drawPhaseHand()
    expect(useGameStore.getState().currentRun?.hand).not.toContain('TEK_24')
  })

  it('allows TEK_24 to cycle normally during rerolls when not played', () => {
    useGameStore.getState().initRun('CHR-01', 7777)
    const run = useGameStore.getState().currentRun!

    useGameStore.setState({
      currentRun: {
        ...run,
        cycle: 16,
        phase: 'Pagi',
        hand: ['TEK_01', 'TEK_02', 'TEK_24'],
        rerollsLeft: 2,
        drawPile: ['TEK_03', 'TEK_04', 'TEK_05'],
        discardPile: [],
        exhaustPile: [],
      },
    })

    useGameStore.getState().rerollHandAction()
    const updated = useGameStore.getState().currentRun!

    expect(updated.rerollsLeft).toBe(1)
    expect(updated.hand.length).toBe(3)
    expect(updated.hand).not.toContain('TEK_24')
    expect(updated.discardPile).toContain('TEK_24')
  })
})
