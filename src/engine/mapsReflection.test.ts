// src/engine/mapsReflection.test.ts - Unit Tests for MAPS-15 Evaluation & Telemetry
import { describe, expect, it } from 'vitest'
import type { ActiveRunState, RunSummary, TaskRunState } from '../data/types'
import {
  calcRunActionTiming,
  evaluateMaps15,
  formatRunDuration,
  generateTelemetryCode,
  pruneArchiveRuns,
  toggleArchivePin,
} from './mapsReflection'

const createMockRun = (overrides?: Partial<ActiveRunState>): ActiveRunState => ({
  seed: 12345,
  rngState: 12345,
  gameState: 'STATE_RUN_COMPLETE',
  characterId: 'CHR-01',
  cycle: 16,
  phase: 'Malam',
  stats: { energy: 5, joy: 5, stress: 3 },
  activeTasks: [
    {
      id: 'TSK-0101',
      characterId: 'CHR-01',
      course: 'Psikologi Umum',
      name: 'Makalah Teori Belajar',
      scale: 'Sedang',
      targetUnderstanding: 40,
      targetProgress: 50,
      progress: 50,
      lifespanBabak: 28,
      remainingBabak: 10,
      status: 'COMPLETED',
      spawnRange: { minCycle: 1, maxCycle: 4 },
      probability: 'Pasti',
      firstTouchedDelayBabak: 1,
      unstartedBabakCount: 1,
    },
    {
      id: 'TSK-0102',
      characterId: 'CHR-01',
      course: 'Statistika Psikologi',
      name: 'Analisis Korelasi Pearson',
      scale: 'Kecil',
      targetUnderstanding: 30,
      targetProgress: 30,
      progress: 30,
      lifespanBabak: 20,
      remainingBabak: 8,
      status: 'COMPLETED',
      spawnRange: { minCycle: 3, maxCycle: 6 },
      probability: 'Pasti',
      firstTouchedDelayBabak: 2,
      unstartedBabakCount: 2,
    },
  ],
  courseUnderstanding: {
    'Psikologi Umum': 50,
    'Statistika Psikologi': 40,
  },
  deck: ['TEK_01', 'TEK_02', 'TEK_31'],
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
  lectureActive: false,
  pendingEventId: null,
  actionHistory: [
    {
      id: 'act-1',
      cycle: 1,
      phase: 'Pagi',
      type: 'CARD',
      techniqueId: 'TEK_31',
      title: 'Mainkan: 5-Second Rule',
      description: 'Mulai instan',
      decisionTimeMs: 4200,
      deltaProgress: [
        {
          taskName: 'Makalah Teori Belajar',
          delta: 10,
          prevProgress: 0,
          newProgress: 10,
          targetProgress: 50,
          remainingBabak: 27,
        },
      ],
    },
    {
      id: 'act-2',
      cycle: 5,
      phase: 'Siang',
      type: 'CARD',
      techniqueId: 'TEK_01',
      title: 'Mainkan: Teknik Pomodoro',
      description: 'Fokus intensif',
      decisionTimeMs: 5800,
      deltaProgress: [
        {
          taskName: 'Makalah Teori Belajar',
          delta: 15,
          prevProgress: 10,
          newProgress: 25,
          targetProgress: 50,
          remainingBabak: 24,
        },
      ],
    },
  ],
  finalEndingId: 'END_01',
  finalGpa: 3.85,
  finalScore: 1250,
  ...overrides,
})

describe('evaluateMaps15 & Telemetry', () => {
  it('calculates optimal self regulation and ARCH_STRATEGIC for proactive disciplined play', () => {
    const run = createMockRun()
    const result = evaluateMaps15(run)

    expect(result.initiation.score).toBeGreaterThanOrEqual(67)
    expect(result.initiation.label).toBe('Kuat')
    expect(result.timeManagement.score).toBeGreaterThanOrEqual(67)
    expect(result.timeManagement.label).toBe('Kuat')
    expect(result.focusPersistence.score).toBeGreaterThanOrEqual(67)
    expect(result.focusPersistence.label).toBe('Kuat')
    expect(result.overallSelfRegulation).toBeGreaterThanOrEqual(67)
    expect(result.indicators.lateStartRate).toBe(0)
    expect(result.indicators.neverStartedRate).toBe(0)
    expect(result.indicators.missedRate).toBe(0)
    expect(result.archetype.id).toBe('ARCH_STRATEGIC')
    expect(result.archetype.shortCode).toBe('STRATEGIC')
  })

  it('detects severe procrastination and initiation drag', () => {
    const procrastinatingTasks: TaskRunState[] = [
      {
        id: 'TSK-0101',
        characterId: 'CHR-01',
        course: 'Psikologi',
        name: 'Tugas Terbengkalai 1',
        scale: 'Besar',
        targetUnderstanding: 40,
        targetProgress: 75,
        progress: 0,
        lifespanBabak: 40,
        remainingBabak: 0,
        status: 'EXPIRED',
        spawnRange: { minCycle: 1, maxCycle: 4 },
        probability: 'Pasti',
        unstartedBabakCount: 12,
      },
      {
        id: 'TSK-0102',
        characterId: 'CHR-01',
        course: 'Statistika',
        name: 'Tugas Terbengkalai 2',
        scale: 'Sedang',
        targetUnderstanding: 30,
        targetProgress: 50,
        progress: 0,
        lifespanBabak: 28,
        remainingBabak: 0,
        status: 'EXPIRED',
        spawnRange: { minCycle: 1, maxCycle: 4 },
        probability: 'Pasti',
        unstartedBabakCount: 8,
      },
    ]

    const run = createMockRun({
      activeTasks: procrastinatingTasks,
      actionHistory: [
        {
          id: 'act-night-1',
          cycle: 2,
          phase: 'Malam',
          type: 'NIGHT',
          title: 'Malam',
          description: 'Beban Mental >= 8 (Overload)',
        },
        {
          id: 'act-night-2',
          cycle: 3,
          phase: 'Malam',
          type: 'NIGHT',
          title: 'Malam',
          description: 'Beban Mental >= 8 (Overload)',
        },
        {
          id: 'act-panic-card',
          cycle: 4,
          phase: 'Malam',
          type: 'CARD',
          title: 'SKS Panik',
          description: 'Aksi pengerjaan panik',
          decisionTimeMs: 1800,
          deltaProgress: [
            {
              taskName: 'Tugas Terbengkalai 1',
              delta: 5,
              prevProgress: 0,
              newProgress: 5,
              targetProgress: 75,
              remainingBabak: 2,
            },
          ],
        },
        {
          id: 'act-event-distract',
          cycle: 4,
          phase: 'Sore',
          type: 'EVENT',
          title: 'Nongkrong Malam',
          description: 'Memilih nongkrong',
          decisionTimeMs: 1200,
          deltaProgress: [
            {
              taskName: 'Tugas Terbengkalai 1',
              delta: -5,
              prevProgress: 0,
              newProgress: 0,
              targetProgress: 75,
            },
          ],
        },
      ],
    })

    const result = evaluateMaps15(run)
    expect(result.initiation.score).toBeLessThan(34)
    expect(result.initiation.label).toBe('Perlu Dilatih')
    expect(result.initiation.secondaryFact).toContain('2 tugas yang mengendap')
    expect(result.indicators.neverStartedRate).toBe(1)

    expect(result.timeManagement.score).toBeLessThan(34)
    expect(result.timeManagement.label).toBe('Perlu Dilatih')
    expect(result.timeManagement.secondaryFact).toContain('2 malam')

    expect(result.focusPersistence.secondaryFact).toContain('1 dilema kampus')
    expect(result.archetype.id).toBe('ARCH_HESITANT')
  })

  it('computes decision latency per chapter, impulsivity, hesitation, and action ratios accurately', () => {
    const run = createMockRun({
      actionHistory: [
        {
          id: 'a1',
          cycle: 2, // Ch 1
          phase: 'Pagi',
          type: 'CARD',
          techniqueId: 'TEK_31',
          title: 'Card 1',
          description: 'Desc',
          decisionTimeMs: 2000, // Impulsive (< 2.5s)
        },
        {
          id: 'a2',
          cycle: 6, // Ch 2
          phase: 'Siang',
          type: 'REST',
          title: 'Rest 1',
          description: 'Desc',
          decisionTimeMs: 6000, // Normal (6.0s)
        },
        {
          id: 'a3',
          cycle: 10, // Ch 3
          phase: 'Sore',
          type: 'LECTURE',
          title: 'Lecture 1',
          description: 'Desc',
          decisionTimeMs: 16000, // Hesitant (> 15.0s)
        },
        {
          id: 'a4',
          cycle: 14, // Ch 4
          phase: 'Malam',
          type: 'CARD',
          techniqueId: 'TEK_02',
          title: 'Card 2',
          description: 'Desc',
          decisionTimeMs: 8000, // Normal (8.0s)
        },
      ],
    })

    const evalData = evaluateMaps15(run)
    expect(evalData.latency.avgDecisionSeconds).toBe(8.0)
    expect(evalData.latency.chapterAvgSeconds).toEqual([2.0, 6.0, 16.0, 8.0])
    expect(evalData.latency.impulsiveCount).toBe(1)
    expect(evalData.latency.impulsiveRate).toBe(25)
    expect(evalData.latency.hesitationCount).toBe(1)
    expect(evalData.latency.hesitationRate).toBe(25)
    expect(evalData.latency.tempoLabel).toBe('Perencana Analitis & Teliti')
    expect(evalData.actionCounts).toEqual({ card: 2, rest: 1, lecture: 1 })
    expect(evalData.categoryCounts).toEqual({ init: 1, plan: 1, shield: 0 })
  })

  it('generates compact 1-line telemetry code matching the JADWALIN-V2 specification', () => {
    const run = createMockRun({
      finalGpa: 3.42,
      finalScore: 3420,
    })
    const evalData = evaluateMaps15(run)
    const code = generateTelemetryCode(run, evalData, 'KEL-01', 1)

    expect(code).toContain('JADWALIN-V2|KEL:01|R:1|CHR:CHR-01|GPA:3.42|SCR:3420|')
    expect(code).toContain('|MAPS:')
    expect(code).toContain('|LAT:5.0s,I0%,H0%|CH_LAT:4.2,5.8,0.0,0.0|')
    expect(code).toContain('|RATIO:2C/0R/0L|')
    expect(code).toContain('|TOP:TEK_31:1,TEK_01:1|TAGS:INIT:1,PLAN:0,SHLD:1|SWTCH:0|ARCH:STRATEGIC')
  })

  it('detects overloadNights from NIGHT specialEffects and formats TOP:NONE when 0 cards played', () => {
    const run = createMockRun({
      actionHistory: [
        {
          id: 'night-1',
          cycle: 2,
          phase: 'Malam',
          type: 'NIGHT',
          title: 'Transisi Hari: Hari 2 -> Hari 3',
          description: 'Tidur cukup pada malam hari',
          specialEffects: ['Beban Mental Overload (9 >= 8): Stres meningkat +1 di pagi hari'],
        },
        {
          id: 'lec-1',
          cycle: 1,
          phase: 'Pagi',
          type: 'LECTURE',
          title: 'Bolos Kuliah: Psikologi Umum',
          description: 'Membolos sesi kuliah (1/1 toleransi)',
          decisionTimeMs: 3200,
        },
        {
          id: 'lec-2',
          cycle: 1,
          phase: 'Siang',
          type: 'LECTURE',
          title: 'Bolos Kuliah: Statistika Psikologi',
          description: 'Membolos sesi kuliah (2/1 toleransi)',
          decisionTimeMs: 4800,
        },
      ],
    })
    const evalData = evaluateMaps15(run)
    expect(evalData.timeManagement.secondaryFact).toContain('1 malam dengan tumpukan Beban Mental berlebih (Overload ≥ 8)')
    expect(evalData.actionCounts).toEqual({ card: 0, rest: 0, lecture: 2 })
    expect(evalData.topCards).toEqual([])

    const code = generateTelemetryCode(run, evalData, '02', 1)
    expect(code).toContain('|RATIO:0C/0R/2L|TOP:NONE|')
  })

  it('does not penalize taskSwitchCount when switching tasks after TURN_IN (e.g. 85% Clutch Submit), but penalizes true unfinished task hopping (ARCH_SWAPPER)', () => {
    const clutchRun = createMockRun({
      actionHistory: [
        {
          id: 'c3',
          cycle: 3,
          phase: 'Pagi',
          type: 'CARD',
          techniqueId: 'TEK_31',
          title: 'Card Tugas B',
          description: 'Kerjakan B',
          decisionTimeMs: 4000,
          deltaProgress: [{ taskName: 'Tugas B', delta: 20, prevProgress: 0, newProgress: 20, targetProgress: 50, remainingBabak: 12 }],
        },
        {
          id: 'c2',
          cycle: 2,
          phase: 'Siang',
          type: 'TURN_IN',
          title: 'Kumpulkan: Skripsi TA',
          description: 'Clutch submit 85%',
          decisionTimeMs: 3000,
          deltaProgress: [{ taskName: 'Skripsi TA', delta: 0, prevProgress: 85, newProgress: 85, targetProgress: 100 }],
        },
        {
          id: 'c1',
          cycle: 2,
          phase: 'Pagi',
          type: 'CARD',
          techniqueId: 'TEK_31',
          title: 'Card Skripsi',
          description: 'Kerjakan TA sampai 85%',
          decisionTimeMs: 4000,
          deltaProgress: [{ taskName: 'Skripsi TA', delta: 15, prevProgress: 70, newProgress: 85, targetProgress: 100, remainingBabak: 14 }],
        },
      ],
    })
    expect(evaluateMaps15(clutchRun).taskSwitchCount).toBe(0)

    const swapperRun = createMockRun({
      actionHistory: [
        {
          id: 's6',
          cycle: 3,
          phase: 'Siang',
          type: 'EVENT',
          title: 'Event Distraksi 2',
          description: 'Tergoda nongkrong',
          decisionTimeMs: 1800,
          deltaProgress: [{ taskName: 'Tugas B', delta: -5, prevProgress: 20, newProgress: 15, targetProgress: 50 }],
        },
        {
          id: 's5',
          cycle: 3,
          phase: 'Pagi',
          type: 'EVENT',
          title: 'Event Distraksi 1',
          description: 'Tergoda jalan pintas',
          decisionTimeMs: 1800,
          deltaUnderstanding: [{ course: 'Psikologi Umum', delta: -5, prevUnderstanding: 50, newUnderstanding: 45 }],
        },
        {
          id: 's4',
          cycle: 2,
          phase: 'Malam',
          type: 'CARD',
          title: 'Card B2',
          description: 'Lompat ke B',
          decisionTimeMs: 3500,
          deltaProgress: [{ taskName: 'Tugas B', delta: 10, prevProgress: 10, newProgress: 20, targetProgress: 50, remainingBabak: 12 }],
        },
        {
          id: 's3',
          cycle: 2,
          phase: 'Sore',
          type: 'CARD',
          title: 'Card A2',
          description: 'Lompat balik ke A',
          decisionTimeMs: 3500,
          deltaProgress: [{ taskName: 'Tugas A', delta: 10, prevProgress: 10, newProgress: 20, targetProgress: 50, remainingBabak: 12 }],
        },
        {
          id: 's2',
          cycle: 2,
          phase: 'Siang',
          type: 'CARD',
          title: 'Card B1',
          description: 'Lompat ke B',
          decisionTimeMs: 3500,
          deltaProgress: [{ taskName: 'Tugas B', delta: 10, prevProgress: 0, newProgress: 10, targetProgress: 50, remainingBabak: 12 }],
        },
        {
          id: 's1',
          cycle: 2,
          phase: 'Pagi',
          type: 'CARD',
          title: 'Card A1',
          description: 'Mulai A',
          decisionTimeMs: 3500,
          deltaProgress: [{ taskName: 'Tugas A', delta: 10, prevProgress: 0, newProgress: 10, targetProgress: 50, remainingBabak: 12 }],
        },
      ],
    })
    const swapperEval = evaluateMaps15(swapperRun)
    expect(swapperEval.taskSwitchCount).toBe(3)
    expect(swapperEval.indicators.switchRate).toBe(0.75)
    expect(swapperEval.indicators.distractionRate).toBe(1)
    expect(swapperEval.focusPersistence.score).toBe(42)
    expect(swapperEval.archetype.id).toBe('ARCH_SWAPPER')
  })

  it('embeds END, STR, TSK, and Run 1 baseline summary (R1:...) in Run 2 telemetry code', () => {
    const run = createMockRun({
      finalEndingId: 'END_02',
      finalGpa: 3.65,
      finalScore: 3100,
      stats: { energy: 6, joy: 7, stress: 2 },
    })
    const evalData = evaluateMaps15(run)
    const code = generateTelemetryCode(run, evalData, '03', 2, {
      groupCode: '03',
      characterId: 'CHR-01',
      endingId: 'END_06',
      finalGpa: 2.75,
      finalScore: 2100,
      finalStress: 8,
      completedTasksCount: 3,
      initiationScore: 45,
      timeScore: 52,
      focusScore: 60,
      overallScore: 52,
      archetypeShortCode: 'HESITANT',
      indicators: evalData.indicators,
    })

    expect(code).toContain('|END:END_02|STR:2|TSK:2|')
    expect(code).toContain('|R1:2.75,HESITANT,END_06,8,52')
  })

  it('does not count Bedrest Total medical emergency as distraction, but counts Otw Kafe Bareng temptation', () => {
    const run = createMockRun({
      actionHistory: [
        {
          id: 'ev-med',
          cycle: 5,
          phase: 'Pagi',
          type: 'EVENT',
          title: 'Event: Tumbang Karena Pola Hidup',
          description: 'Pilihan: "Bedrest Total & Minum Obat! (Patuhi Dokter)"',
          deltaProgress: [{ taskName: 'Makalah Teori Belajar', delta: -4, prevProgress: 20, newProgress: 16, targetProgress: 50 }],
        },
        {
          id: 'ev-cafe',
          cycle: 6,
          phase: 'Siang',
          type: 'EVENT',
          title: 'Event: Dilema Nugas',
          description: 'Pilihan: "Otw Kafe Bareng! (Nugas Sambil Nongkrong)"',
          deltaProgress: [{ taskName: 'Makalah Teori Belajar', delta: 6, prevProgress: 16, newProgress: 22, targetProgress: 50 }],
        },
      ],
    })
    const evalData = evaluateMaps15(run)
    expect(evalData.indicators.distractionRate).toBe(0.5)
    expect(evalData.focusPersistence.secondaryFact).toContain('1 dilema kampus')
  })

  it('calculates separate average card and rest decision times and total runDurationMs via calcRunActionTiming', () => {
    const timing = calcRunActionTiming([
      { id: '1', cycle: 1, phase: 'Pagi', type: 'CARD', title: 'C1', description: '', decisionTimeMs: 3000 },
      { id: '2', cycle: 1, phase: 'Siang', type: 'CARD', title: 'C2', description: '', decisionTimeMs: 5000 },
      { id: '3', cycle: 1, phase: 'Sore', type: 'REST', title: 'R1', description: '', decisionTimeMs: 2000 },
      { id: '4', cycle: 1, phase: 'Malam', type: 'NIGHT', title: 'N1', description: '', decisionTimeMs: 9000 },
    ])
    expect(timing.avgCardDecisionMs).toBe(4000)
    expect(timing.avgRestDecisionMs).toBe(2000)
    expect(timing.runDurationMs).toBe(10000)

    // Wall-clock continuous session duration takes precedence when within active session window
    const sessionTiming = calcRunActionTiming(
      [{ id: '1', cycle: 1, phase: 'Pagi', type: 'CARD', title: 'C1', description: '', decisionTimeMs: 4000 }],
      100000,
      125000
    )
    expect(sessionTiming.runDurationMs).toBe(25000)

    // Formats duration in human-readable Indonesian
    expect(formatRunDuration(45000)).toBe('45 dtk')
    expect(formatRunDuration(384000)).toBe('6 mnt 24 dtk')
    expect(formatRunDuration(3900000)).toBe('1 jam 5 mnt')
  })

  it('prunes archive runs keeping 1 Best Run, up to 5 Pinned Runs, and 15 Recent Log Runs with full data', () => {
    const makeSummary = (idx: number, score: number, isPinned = false): RunSummary => ({
      runId: `RUN-${idx}`,
      characterId: 'CHR-01',
      endingId: 'END_01',
      finalGpa: 3.5,
      finalScore: score,
      completedTasksCount: 5,
      date: '10/11/2026',
      isPinned,
      finalDeck: ['TEK_01', 'TEK_02'],
      actionHistory: [{ id: `a-${idx}`, cycle: 1, phase: 'Pagi', type: 'CARD', title: 'Card', description: 'Desc' }],
    })

    // Create 25 runs (newest first: index 25 down to 1)
    // Run-2 has the highest score ever (9999) -> should be auto-saved as isBestRun
    // Run-1, Run-3, Run-4, Run-5, Run-6 are pinned (5 runs)
    const rawRuns: RunSummary[] = []
    for (let i = 25; i >= 1; i--) {
      const score = i === 2 ? 9999 : 1000 + i
      const pinned = [1, 3, 4, 5, 6].includes(i)
      rawRuns.push(makeSummary(i, score, pinned))
    }

    const pruned = pruneArchiveRuns(rawRuns)
    // Should keep: 15 recent unpinned/non-best (RUN-25..RUN-11) + 5 pinned (RUN-6,5,4,3,1) + 1 best (RUN-2) = 21 runs
    expect(pruned.length).toBe(21)
    const best = pruned.find((r) => r.isBestRun)
    expect(best?.runId).toBe('RUN-2')
    expect(best?.actionHistory?.length).toBe(1)
    expect(best?.finalDeck).toEqual(['TEK_01', 'TEK_02'])

    // Old unpinned non-best runs (RUN-10, RUN-9, RUN-8, RUN-7) should be evicted
    expect(pruned.some((r) => r.runId === 'RUN-10')).toBe(false)
    expect(pruned.some((r) => r.runId === 'RUN-7')).toBe(false)
    // Pinned old runs and Best Run remain
    expect(pruned.some((r) => r.runId === 'RUN-1')).toBe(true)
    expect(pruned.some((r) => r.runId === 'RUN-2')).toBe(true)
    expect(best?.isPersonalBest).toBe(true)
  })

  it('preserves Personal Best per character (Opsi B) alongside Global Best Run (Opsi A) across >15 runs', () => {
    const multiCharRuns: RunSummary[] = []
    for (let i = 20; i >= 1; i--) {
      multiCharRuns.push({
        runId: `RADEN-${i}`,
        characterId: 'CHR-01',
        endingId: 'END_01',
        finalGpa: 3.8,
        finalScore: 15000 + i,
        completedTasksCount: 10,
        date: '17/11/2026',
      })
    }
    // Older runs for Seruni (CHR-13) and Bhumi (CHR-07) at the tail of the list
    multiCharRuns.push(
      {
        runId: 'SERUNI-BEST',
        characterId: 'CHR-13',
        endingId: 'END_01',
        finalGpa: 3.9,
        finalScore: 14800,
        completedTasksCount: 8,
        date: '15/11/2026',
      },
      {
        runId: 'SERUNI-LOW',
        characterId: 'CHR-13',
        endingId: 'END_03',
        finalGpa: 3.4,
        finalScore: 11200,
        completedTasksCount: 7,
        date: '14/11/2026',
      },
      {
        runId: 'BHUMI-GLOBAL-BEST',
        characterId: 'CHR-07',
        endingId: 'END_01',
        finalGpa: 4.0,
        finalScore: 19125,
        completedTasksCount: 15,
        date: '13/11/2026',
      }
    )

    const pruned = pruneArchiveRuns(multiCharRuns)
    const globalBest = pruned.find((r) => r.isBestRun)
    expect(globalBest?.runId).toBe('BHUMI-GLOBAL-BEST')
    expect(globalBest?.isPersonalBest).toBe(true)

    const seruniBest = pruned.find((r) => r.runId === 'SERUNI-BEST')
    expect(seruniBest?.isBestRun).toBe(false)
    expect(seruniBest?.isPersonalBest).toBe(true)

    const radenBest = pruned.find((r) => r.runId === 'RADEN-20')
    expect(radenBest?.isBestRun).toBe(false)
    expect(radenBest?.isPersonalBest).toBe(true)

    // Lower older run for Seruni is evicted beyond recent 15 limit
    expect(pruned.some((r) => r.runId === 'SERUNI-LOW')).toBe(false)
  })

  it('enforces max 5 pinned runs in toggleArchivePin and allows unpinning', () => {
    const runs: RunSummary[] = [1, 2, 3, 4, 5, 6].map((i) => ({
      runId: `RUN-${i}`,
      characterId: 'CHR-01',
      endingId: 'END_01',
      finalGpa: 3.5,
      finalScore: 1000 + i,
      completedTasksCount: 4,
      date: '10/11/2026',
      isPinned: i <= 5,
    }))

    // Attempting to pin 6th run fails with LIMIT_REACHED
    const resLimit = toggleArchivePin(runs, 'RUN-6')
    expect(resLimit.status).toBe('LIMIT_REACHED')
    expect(resLimit.runs.filter((r) => r.isPinned).length).toBe(5)

    // Unpinning RUN-1 succeeds
    const resUnpin = toggleArchivePin(runs, 'RUN-1')
    expect(resUnpin.status).toBe('UNPINNED')
    expect(resUnpin.runs.find((r) => r.runId === 'RUN-1')?.isPinned).toBe(false)

    // Now pinning RUN-6 succeeds
    const resPin = toggleArchivePin(resUnpin.runs, 'RUN-6')
    expect(resPin.status).toBe('PINNED')
    expect(resPin.runs.find((r) => r.runId === 'RUN-6')?.isPinned).toBe(true)
  })

  it('classifies V2 study technique cards into MAPS-15 init, plan, and shield categoryCounts', () => {
    const run = createMockRun({
      actionHistory: [
        { id: 'v1', cycle: 1, phase: 'Pagi', type: 'CARD', techniqueId: 'TEK_40', title: 'Time-Boxing', description: '' },
        { id: 'v2', cycle: 1, phase: 'Siang', type: 'CARD', techniqueId: 'TEK_49', title: 'If-Then Plan', description: '' },
        { id: 'v3', cycle: 1, phase: 'Sore', type: 'CARD', techniqueId: 'TEK_53', title: 'Self-Compassion', description: '' },
      ],
    })
    const evalData = evaluateMaps15(run)
    expect(evalData.categoryCounts.init).toBe(1)
    expect(evalData.categoryCounts.plan).toBe(1)
    expect(evalData.categoryCounts.shield).toBe(1)
  })
})
