// src/store/campusEventStore.test.ts - Integration tests for Campus Event v2.0 in Store
import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from './useGameStore'
import { resolveEventTargetTask, parseSpecialStatus } from './gameActionsHelper'
import type { TaskRunState } from '../data/types'

describe('Campus Event Store Integration v2.0', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('resolves target scope to the appropriate task scale correctly', () => {
    const dummyTasks: TaskRunState[] = [
      {
        id: 'TSK-0101',
        characterId: 'CHR-01',
        course: 'Matkul A',
        name: 'Tugas Kecil A',
        scale: 'Kecil',
        targetUnderstanding: 20,
        targetProgress: 35,
        progress: 0,
        lifespanBabak: 12,
        remainingBabak: 12,
        status: 'ACTIVE',
        spawnRange: { minCycle: 1, maxCycle: 4 },
        probability: 'Pasti',
      },
      {
        id: 'TSK-0102',
        characterId: 'CHR-01',
        course: 'Matkul B',
        name: 'Tugas Sedang B',
        scale: 'Sedang',
        targetUnderstanding: 35,
        targetProgress: 60,
        progress: 0,
        lifespanBabak: 16,
        remainingBabak: 16,
        status: 'ACTIVE',
        spawnRange: { minCycle: 3, maxCycle: 7 },
        probability: 'Pasti',
      },
      {
        id: 'TSK-0105',
        characterId: 'CHR-01',
        course: 'Matkul C',
        name: 'Tugas Besar C',
        scale: 'Besar',
        targetUnderstanding: 70,
        targetProgress: 85,
        progress: 0,
        lifespanBabak: 24,
        remainingBabak: 24,
        status: 'ACTIVE',
        spawnRange: { minCycle: 5, maxCycle: 10 },
        probability: 'Pasti',
      },
      {
        id: 'TSK-0119',
        characterId: 'CHR-01',
        course: 'Skripsi',
        name: 'Skripsi Mandiri',
        scale: 'Tugas Akhir',
        targetUnderstanding: 100,
        targetProgress: 100,
        progress: 0,
        lifespanBabak: 64,
        remainingBabak: 64,
        status: 'ACTIVE',
        spawnRange: { minCycle: 8, maxCycle: 9 },
        probability: 'Pool TA (Pasti)',
      },
    ]

    expect(resolveEventTargetTask(dummyTasks, 'TSK-0101', 'Khusus Tugas Besar')?.id).toBe('TSK-0105')
    expect(resolveEventTargetTask(dummyTasks, 'TSK-0101', 'Khusus Tugas Sedang')?.id).toBe('TSK-0102')
    expect(resolveEventTargetTask(dummyTasks, 'TSK-0105', 'Khusus Tugas Kecil')?.id).toBe('TSK-0101')
    expect(resolveEventTargetTask(dummyTasks, 'TSK-0101', 'Eksklusif Skripsi / TA')?.id).toBe('TSK-0119')
    expect(resolveEventTargetTask(dummyTasks, 'TSK-0101', 'Tidak Ada')).toBeNull()
  })

  it('parses specialStatus string and registers duration-based conditions correctly', () => {
    const babakCond = parseSpecialStatus(
      'BUFF "Fondasi Teori Kuat" (2 Babak): Setiap aksi pengerjaan tugas berikutnya otomatis memperoleh bonus...',
      1
    )
    expect(babakCond).toEqual({
      key: 'evt_fondasi_teori_kuat',
      name: 'Fondasi Teori Kuat',
      durationTurns: 2,
    })

    const hariCond = parseSpecialStatus(
      'BUFF "Referensi Lengkap" (3 Hari): Seluruh aksi belajar pada mata kuliah terkait...',
      1
    )
    expect(hariCond).toEqual({
      key: 'evt_referensi_lengkap',
      name: 'Referensi Lengkap',
      durationTurns: 12, // 3 days * 4 babak
    })

    const chapterCond = parseSpecialStatus(
      'BUFF "Pengalaman Industri" (Hingga Akhir Chapter): Wawasan profesional...',
      9 // Cycle 9: Chapter 3, cycle 1 of chapter -> 4 cycles remaining -> 16 babak
    )
    expect(chapterCond?.key).toBe('evt_pengalaman_industri')
    expect(chapterCond?.durationTurns).toBe(16)

    expect(parseSpecialStatus('Tidak Ada', 1)).toBeNull()
  })

  it('resolveCampusEvent applies targetScope, registers conditions, and preserves Zero Phase Cost', () => {
    useGameStore.getState().initRun('CHR-01', 777)
    const runBefore = useGameStore.getState().currentRun!
    const cycleBefore = runBefore.cycle
    const phaseBefore = runBefore.phase
    const handBefore = [...runBefore.hand]

    // Set active tasks with Besar and TA
    const activeTasks = runBefore.activeTasks.map((t, idx) => {
      if (idx === 0) return { ...t, scale: 'Besar' as const, progress: 10, status: 'ACTIVE' as const }
      if (idx === 1) return { ...t, scale: 'Tugas Akhir' as const, progress: 20, status: 'ACTIVE' as const }
      return t
    })

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks,
        pendingEventId: 'EVT_01',
        gameState: 'STATE_CAMPUS_EVENT',
      } : null,
    }))

    // Execute choice with Khusus Tugas Besar and a special status
    useGameStore.getState().resolveCampusEvent(
      {
        label: 'Gendong Solo',
        energy: -2,
        joy: 1,
        stress: 1,
        understanding: 5,
        progress: 15,
        targetScope: 'Khusus Tugas Besar',
        specialStatus: 'BUFF "Solo Carry" (3 Babak): Setiap aksi pengerjaan Tugas Besar menghasilkan lonjakan...',
      },
      'Drama Kelompok'
    )

    const runAfter = useGameStore.getState().currentRun!

    // Verify Zero Phase Cost: phase, cycle, hand are unchanged
    expect(runAfter.cycle).toBe(cycleBefore)
    expect(runAfter.phase).toBe(phaseBefore)
    expect(runAfter.hand).toEqual(handBefore)
    expect(runAfter.pendingEventId).toBeNull()
    expect(runAfter.gameState).toBe('STATE_ACTION_SELECT')

    // Verify task target applied to Besar (10 + 15 = 25), TA remains untouched at 20
    const besarTask = runAfter.activeTasks.find((t) => t.scale === 'Besar')!
    expect(besarTask.progress).toBe(25)
    const taTask = runAfter.activeTasks.find((t) => t.scale === 'Tugas Akhir')!
    expect(taTask.progress).toBe(20)

    // Verify condition registered
    expect(runAfter.activeConditions.some((c) => c.key === 'evt_solo_carry' && c.durationTurns === 3)).toBe(true)
  })
})
