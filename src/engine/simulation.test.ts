import { describe, expect, it } from 'vitest'
import { MENTAL_BURDEN_THRESHOLD } from '../data/constants'
import type { ActiveRunState, TaskRunState } from '../data/types'
import { calcDailyTransition, calcMentalBurden } from './formula'
import { calcGpa } from './grade'
import { evaluateMaps15 } from './mapsReflection'
import { createRng } from './rng'
import { calculateTechniqueEffect } from './technique'

describe('Simulasi Pelatihan MAPS-15 & 4 Bug Fix Verification', () => {
  const rng = createRng(42)

  it('Verifikasi Toleransi KHS calcGpa (tugas tak tuntas <20% dapat E, cicilan progres dapat toleransi max C)', () => {
    // Kasus A: Tugas ga diapa-apain atau cuma dikit (<20% progres) -> WAJIB 0.0 (E)
    const taskUntouched: TaskRunState = {
      id: 'TSK-0101',
      characterId: 'CHR-01',
      course: 'Psikologi Umum',
      name: 'Tugas Terbengkalai 10%',
      scale: 'Sedang',
      targetUnderstanding: 40,
      targetProgress: 50,
      progress: 5, // 10% progres (< 20%) -> E
      lifespanBabak: 28,
      remainingBabak: 0,
      status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 4 },
      probability: 'Pasti',
    }
    const gpaUntouched = calcGpa([taskUntouched], { 'Psikologi Umum': 3 }, { 'Psikologi Umum': 0 })
    expect(gpaUntouched).toBe(0.0)

    // Kasus B: Tugas dicicil hingga 80% progres tapi tidak di-turn-in -> dapat toleransi parsial maksimal C (2.0)
    const taskPartial: TaskRunState = {
      ...taskUntouched,
      name: 'Tugas Dicicil 80%',
      progress: 40, // 80% progres -> C (2.0)
    }
    const gpaPartial = calcGpa([taskPartial], { 'Psikologi Umum': 3 }, { 'Psikologi Umum': 0 })
    expect(gpaPartial).toBe(2.0)
  })


  it('Verifikasi Bug 2: Ambang Beban Mental = 6 & 3 Zona Stres Malam', () => {
    expect(MENTAL_BURDEN_THRESHOLD).toBe(6)

    const initialStats = { energy: 5, joy: 5, stress: 5 }

    // Zona 1: Beban <= 5 (Terkendali) -> Stres turun -1
    const nightLow = calcDailyTransition(initialStats, 5, false)
    expect(nightLow.stress).toBe(4)

    // Zona 2: Beban 6-7 (Waspada) -> Stres netral 0
    const nightMid6 = calcDailyTransition(initialStats, 6, false)
    expect(nightMid6.stress).toBe(5)
    const nightMid7 = calcDailyTransition(initialStats, 7, false)
    expect(nightMid7.stress).toBe(5)

    // Zona 3: Beban >= 8 (Overload) -> Stres naik +1
    const nightHigh = calcDailyTransition(initialStats, 8, false)
    expect(nightHigh.stress).toBe(6)
  })

  it('Verifikasi Bug 3: TEK_02 Task Chunking mempertahankan bonus progressGain dan anti re-chunking', () => {
    const unstartedTask: TaskRunState = {
      id: 'TSK-0101',
      characterId: 'CHR-01',
      course: 'Psikologi Umum',
      name: 'Tugas Belum Mulai',
      scale: 'Sedang',
      targetUnderstanding: 40,
      targetProgress: 30,
      progress: 0, // 0% progres
      lifespanBabak: 28,
      remainingBabak: 20,
      status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 4 },
      probability: 'Pasti',
      unstartedBabakCount: 5,
    }

    const run: ActiveRunState = {
      seed: 123,
      rngState: 123,
      gameState: 'STATE_PHASE_DRAW',
      characterId: 'CHR-01',
      cycle: 2,
      phase: 'Siang',
      stats: { energy: 8, joy: 6, stress: 3 },
      activeTasks: [unstartedTask],
      courseUnderstanding: { 'Psikologi Umum': 20 },
      deck: ['TEK_02'],
      drawPile: [],
      hand: ['TEK_02'],
      discardPile: [],
      exhaustPile: [],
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
    }

    const res = calculateTechniqueEffect(run, 'TEK_02', 'TSK-0101', rng)
    expect(res.chunkedTasks).toBeDefined()
    expect(res.chunkedTasks?.length).toBe(3)
    // Progres bawaan TEK_02 (+12 * multiplier 1.2 = +14..15) dibagi ke 3 chunk
    // newProgress > 0 sehingga menggugurkan beban inisiasi!
    expect(res.chunkedTasks?.[0].progress).toBeGreaterThan(0)
    expect(res.chunkedTasks?.[0].unstartedBabakCount).toBe(0)

    // Guard: Chunk tidak boleh di-chunk kembali
    const chunkTask = res.chunkedTasks![0]
    const runChunked = { ...run, activeTasks: [chunkTask] }
    const resRechunk = calculateTechniqueEffect(runChunked, 'TEK_02', chunkTask.id, rng)
    expect(resRechunk.chunkedTasks).toBeUndefined()
  })

  it('Verifikasi Fitur: Beban Inisiasi menambah +1 Beban Mental jika tugas 0% >= 4 babak', () => {
    const taskFresh: TaskRunState = {
      id: 'TSK-01',
      characterId: 'CHR-01',
      course: 'A',
      name: 'Tugas Fresh',
      scale: 'Kecil', // base 1
      targetUnderstanding: 20,
      targetProgress: 20,
      progress: 0,
      lifespanBabak: 20,
      remainingBabak: 18,
      status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 4 },
      probability: 'Pasti',
      unstartedBabakCount: 2, // < 4 babak -> tidak kena beban inisiasi
    }

    const burdenFresh = calcMentalBurden([taskFresh])
    expect(burdenFresh).toBe(1)

    // Didiamkan >= 4 babak di 0% -> Beban Inisiasi aktif (+1 ekstra)
    const taskDelayed = { ...taskFresh, unstartedBabakCount: 4 }
    const burdenDelayed = calcMentalBurden([taskDelayed])
    expect(burdenDelayed).toBe(2)

    // Begitu disentuh (progress > 0), beban inisiasi gugur
    const taskTouched = { ...taskDelayed, progress: 2 }
    const burdenTouched = calcMentalBurden([taskTouched])
    expect(burdenTouched).toBe(1)
  })

  it('Simulasi Komparasi Run #1 (Baseline Spontan) vs Run #2 (Strategic Mastery)', () => {
    // --- SKENARIO RUN #1: Prokrastinasi & Deadliner ---
    const run1Tasks: TaskRunState[] = [
      {
        id: 'TSK-01', characterId: 'CHR-01', course: 'Komp', name: 'Tugas 1',
        scale: 'Sedang', targetUnderstanding: 40, targetProgress: 50, progress: 0,
        lifespanBabak: 28, remainingBabak: 0, status: 'EXPIRED',
        spawnRange: { minCycle: 1, maxCycle: 4 }, probability: 'Pasti',
        unstartedBabakCount: 8,
      },
      {
        id: 'TSK-02', characterId: 'CHR-01', course: 'Stat', name: 'Tugas 2',
        scale: 'Kecil', targetUnderstanding: 20, targetProgress: 30, progress: 10,
        lifespanBabak: 20, remainingBabak: 0, status: 'EXPIRED',
        spawnRange: { minCycle: 2, maxCycle: 5 }, probability: 'Pasti',
        firstTouchedDelayBabak: 6, unstartedBabakCount: 6,
      },
    ]

    const run1: ActiveRunState = {
      seed: 111,
      rngState: 111,
      gameState: 'STATE_RUN_COMPLETE',
      characterId: 'CHR-01',
      cycle: 16,
      phase: 'Malam',
      stats: { energy: 2, joy: 2, stress: 9 },
      activeTasks: run1Tasks,
      courseUnderstanding: { Komp: 10, Stat: 10 },
      deck: ['TEK_01'],
      drawPile: [],
      hand: [],
      discardPile: [],
      exhaustPile: [],
      rerollsLeft: 0,
      thinningUsed: false,
      absenceCount: 1,
      burnoutStreak: 2,
      apathyStreak: 1,
      activeConditions: [],
      selectedTaskId: null,
      lectureActive: false,
      pendingEventId: null,
      actionHistory: [
        { id: '1', cycle: 3, phase: 'Malam', type: 'NIGHT', title: 'Malam', description: 'Overload >= 8' },
        { id: '2', cycle: 5, phase: 'Malam', type: 'NIGHT', title: 'Malam', description: 'Overload >= 8' },
        {
          id: '3', cycle: 4, phase: 'Sore', type: 'CARD', title: 'Panik Deadliner', description: 'Aksi panik',
          deltaProgress: [{ taskName: 'Tugas 2', delta: 10, prevProgress: 0, newProgress: 10, targetProgress: 30, remainingBabak: 2 }],
        },
        {
          id: '4', cycle: 2, phase: 'Siang', type: 'EVENT', title: 'Nongkrong Distraksi', description: 'Terlena',
          deltaProgress: [{ taskName: 'Tugas 1', delta: -5, prevProgress: 0, newProgress: 0, targetProgress: 50 }],
        },
      ],
      finalEndingId: 'END_05',
      finalGpa: 1.8,
      finalScore: 400,
    }

    const evalRun1 = evaluateMaps15(run1)
    expect(evalRun1.initiation.score).toBeLessThan(50)
    expect(evalRun1.timeManagement.score).toBeLessThan(50)
    expect(evalRun1.overallSelfRegulation).toBeLessThan(60)

    // --- SKENARIO RUN #2: Strategic Mastery ---
    const run2Tasks: TaskRunState[] = [
      {
        id: 'TSK-01', characterId: 'CHR-01', course: 'Komp', name: 'Tugas 1',
        scale: 'Sedang', targetUnderstanding: 40, targetProgress: 50, progress: 50,
        lifespanBabak: 28, remainingBabak: 12, status: 'COMPLETED',
        spawnRange: { minCycle: 1, maxCycle: 4 }, probability: 'Pasti',
        firstTouchedDelayBabak: 1, unstartedBabakCount: 1,
      },
      {
        id: 'TSK-02', characterId: 'CHR-01', course: 'Stat', name: 'Tugas 2',
        scale: 'Kecil', targetUnderstanding: 20, targetProgress: 30, progress: 30,
        lifespanBabak: 20, remainingBabak: 10, status: 'COMPLETED',
        spawnRange: { minCycle: 2, maxCycle: 5 }, probability: 'Pasti',
        firstTouchedDelayBabak: 1, unstartedBabakCount: 1,
      },
    ]

    const run2: ActiveRunState = {
      seed: 222,
      rngState: 222,
      gameState: 'STATE_RUN_COMPLETE',
      characterId: 'CHR-01',
      cycle: 16,
      phase: 'Malam',
      stats: { energy: 7, joy: 8, stress: 2 },
      activeTasks: run2Tasks,
      courseUnderstanding: { Komp: 60, Stat: 50 },
      deck: ['TEK_31', 'TEK_02', 'TEK_13', 'TEK_01'],
      drawPile: [],
      hand: [],
      discardPile: [],
      exhaustPile: [],
      rerollsLeft: 2,
      thinningUsed: true,
      absenceCount: 0,
      burnoutStreak: 0,
      apathyStreak: 0,
      activeConditions: [],
      selectedTaskId: null,
      lectureActive: false,
      pendingEventId: null,
      actionHistory: [
        {
          id: '10', cycle: 1, phase: 'Pagi', type: 'CARD', techniqueId: 'TEK_31',
          title: 'Mainkan: 5-Second Rule', description: 'Inisiasi cepat',
          deltaProgress: [{ taskName: 'Tugas 1', delta: 12, prevProgress: 0, newProgress: 12, targetProgress: 50, remainingBabak: 27 }],
        },
        {
          id: '11', cycle: 1, phase: 'Siang', type: 'CARD', techniqueId: 'TEK_02',
          title: 'Mainkan: Task Chunking', description: 'Perencanaan matang',
          deltaProgress: [{ taskName: 'Tugas 1', delta: 15, prevProgress: 12, newProgress: 27, targetProgress: 50, remainingBabak: 26 }],
        },
        {
          id: '12', cycle: 2, phase: 'Pagi', type: 'CARD', techniqueId: 'TEK_13',
          title: 'Mainkan: WOOP Framework', description: 'Perisai komitmen',
          deltaProgress: [{ taskName: 'Tugas 2', delta: 10, prevProgress: 0, newProgress: 10, targetProgress: 30, remainingBabak: 19 }],
        },
      ],
      finalEndingId: 'END_01',
      finalGpa: 3.9,
      finalScore: 1350,
    }

    const evalRun2 = evaluateMaps15(run2)
    expect(evalRun2.initiation.score).toBeGreaterThanOrEqual(80)
    expect(evalRun2.timeManagement.score).toBeGreaterThanOrEqual(80)
    expect(evalRun2.focusPersistence.score).toBeGreaterThanOrEqual(80)

    // Delta perbandingan antar run
    const deltaInitiation = evalRun2.initiation.score - evalRun1.initiation.score
    const deltaOverall = evalRun2.overallSelfRegulation - evalRun1.overallSelfRegulation

    expect(deltaInitiation).toBeGreaterThanOrEqual(30) // Peningkatan drastis
    expect(deltaOverall).toBeGreaterThanOrEqual(25)
  })
})
