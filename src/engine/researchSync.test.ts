// src/engine/researchSync.test.ts - Unit Tests for Research Data Sync
import { describe, expect, it, beforeEach } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import type { ActiveRunState, Maps15Evaluation } from '../data/types'
import {
  DEFAULT_RESEARCH_WEBHOOK_URL,
  OPEN_RESEARCH_OUTBOX_KEY,
  buildResearchPayload,
  buildOpenResearchPayload,
  enqueueOpenResearchRun,
  getResearchOutbox,
  flushResearchOutbox,
} from './researchSync'
import { evaluateMaps15 } from './mapsReflection'
import { useGameStore } from '../store/useGameStore'
import { useSettingsStore, resolveAgeGroup } from '../store/useSettingsStore'
import { ResearchConsentModal } from '../components/ResearchConsentModal'

describe('Research Sync Engine', () => {
  it('has valid default Google Apps Script Webhook URL', () => {
    expect(DEFAULT_RESEARCH_WEBHOOK_URL).toContain('script.google.com/macros/s/AKfycbxHM_GlA9')
  })

  it('builds canonical research sync payload correctly', () => {
    const mockRun: ActiveRunState = {
      seed: 1234,
      rngState: 1234,
      gameState: 'STATE_RUN_COMPLETE',
      characterId: 'CHR-01',
      stats: { energy: 7, joy: 8, stress: 3 },
      phase: 'Pagi',
      cycle: 16,
      deck: [],
      drawPile: [],
      discardPile: [],
      exhaustPile: [],
      hand: [],
      rerollsLeft: 2,
      thinningUsed: false,
      courseUnderstanding: { 'Komunikasi Massa': 80 },
      absenceCount: 0,
      burnoutStreak: 0,
      apathyStreak: 0,
      activeConditions: [],
      selectedTaskId: null,
      lectureActive: false,
      pendingEventId: null,
      actionHistory: [],
      activeTasks: [
        {
          id: 'TSK-0101',
          characterId: 'CHR-01',
          name: 'Makalah Komunikasi',
          course: 'Komunikasi Massa',
          scale: 'Sedang',
          targetProgress: 50,
          targetUnderstanding: 60,
          progress: 50,
          status: 'COMPLETED',
          spawnRange: { minCycle: 1, maxCycle: 5 },
          probability: 'Pasti',
          lifespanBabak: 28,
          remainingBabak: 10,
        },
      ],
      finalGpa: 3.85,
      finalScore: 88,
      finalEndingId: 'END_01',
      trainingSession: {
        code: 'TEST-SESSION',
        groupCode: 'KEL-04',
        runNumber: 1,
      },
    }

    const mockEval: Maps15Evaluation = {
      overallSelfRegulation: 78,
      initiation: { score: 80, label: 'Kuat', primaryFact: '', secondaryFact: '' },
      timeManagement: { score: 75, label: 'Kuat', primaryFact: '', secondaryFact: '' },
      focusPersistence: { score: 79, label: 'Kuat', primaryFact: '', secondaryFact: '' },
      topCards: [{ id: 'TEK_01', count: 4 }],
      categoryCounts: { init: 5, plan: 6, shield: 7 },
      actionCounts: { card: 18, rest: 5, lecture: 12 },
      latency: {
        avgDecisionSeconds: 2.4,
        chapterAvgSeconds: [2.1, 2.3, 2.5, 2.6],
        impulsiveRate: 10,
        impulsiveCount: 2,
        hesitationRate: 5,
        hesitationCount: 1,
        deliberationScore: 85,
        tempoLabel: 'Deliberatif-Seimbang',
      },
      indicators: {
        startPosition: 0.8,
        lateStartRate: 0.1,
        neverStartedRate: 0.0,
        deadlineClustering: 0.2,
        missedRate: 0.0,
        overloadNightRate: 0.1,
        switchRate: 0.1,
        abandonRate: 0.0,
        distractionRate: 0.1,
      },
      taskSwitchCount: 2,
      archetype: {
        id: 'ARCH_STRATEGIC',
        shortCode: 'STRATEGIC',
        title: 'Strategic Student',
        subtitle: 'Terstruktur',
        psychologicalRoot: 'Akar',
        strengthFact: 'Kuat',
        blindSpotFact: 'Titik Lemah',
        discussionPrompt: 'Pertanyaan',
      },
    }

    const payload = buildResearchPayload(mockRun, mockEval, 'JADWALIN-V2|TEST')

    expect(payload.groupCode).toBe('KEL-04')
    expect(payload.runNumber).toBe(1)
    expect(payload.characterId).toBe('CHR-01')
    expect(payload.finalGpa).toBe(3.85)
    expect(payload.finalEndingId).toBe('END_01')
    expect(payload.completedTasksCount).toBe(1)
    expect(payload.overallSelfRegulation).toBe(78)
    expect(payload.avgLatencySeconds).toBe(2.4)
    expect(payload.archetypeId).toBe('ARCH_STRATEGIC')
    expect(payload.topCards).toBe('TEK_01:4')
    expect(payload.telemetryCode).toBe('JADWALIN-V2|TEST')
  })

  describe('Open Research V3: 6-Variable Psychometrics, Consent Gate & Outbox Queue', () => {
    const memStorage: Record<string, string> = {}
    beforeEach(() => {
      if (typeof globalThis !== 'undefined' && !('localStorage' in globalThis)) {
        Object.defineProperty(globalThis, 'localStorage', {
          value: {
            getItem: (k: string) => (k in memStorage ? memStorage[k] : null),
            setItem: (k: string, v: string) => {
              memStorage[k] = String(v)
            },
            removeItem: (k: string) => {
              delete memStorage[k]
            },
            clear: () => {
              for (const k of Object.keys(memStorage)) delete memStorage[k]
            },
          },
          configurable: true,
        })
      }
      globalThis.localStorage.clear()
      useSettingsStore.setState({
        researchConsent: 'UNSET',
        researchDemographics: null,
        completedResearchRuns: 0,
      })
    })

    it('resolves developmental age groups accurately from exact age', () => {
      expect(resolveAgeGroup(13)).toBe('<15')
      expect(resolveAgeGroup(16)).toBe('15-17')
      expect(resolveAgeGroup(19)).toBe('18-21')
      expect(resolveAgeGroup(23)).toBe('22-25')
      expect(resolveAgeGroup(28)).toBe('26-30')
      expect(resolveAgeGroup(34)).toBe('>30')
    })

    it('computes all 6 psychometric variables from realistic gameplay telemetry', () => {
      const realisticRun: ActiveRunState = {
        seed: 202611,
        rngState: 99812,
        gameState: 'STATE_RUN_COMPLETE',
        characterId: 'CHR-01',
        stats: { energy: 5, joy: 6, stress: 5 },
        phase: 'Malam',
        cycle: 16,
        deck: ['TEK_01', 'TEK_02', 'TEK_10', 'TEK_11'],
        drawPile: [],
        discardPile: [],
        exhaustPile: [],
        hand: [],
        rerollsLeft: 2,
        thinningUsed: false,
        courseUnderstanding: { 'Komunikasi Massa': 88, 'Riset Komunikasi': 80 },
        absenceCount: 1,
        burnoutStreak: 0,
        apathyStreak: 0,
        activeConditions: [],
        selectedTaskId: null,
        lectureActive: false,
        pendingEventId: null,
        actionHistory: [
          { id: 'a1', cycle: 1, phase: 'Pagi', type: 'CARD', techniqueId: 'TEK_10', title: 'Time Blocking', description: 'Blok waktu', decisionTimeMs: 5200, deltaStats: { energy: -2, joy: 1, stress: 2 } },
          { id: 'a2', cycle: 2, phase: 'Siang', type: 'CARD', techniqueId: 'TEK_01', title: 'Pomodoro', description: 'Fokus 25m', decisionTimeMs: 4100, deltaStats: { energy: -2, joy: 0, stress: 6 } },
          { id: 'a3', cycle: 3, phase: 'Sore', type: 'CARD', techniqueId: 'TEK_02', title: 'Task Chunking', description: 'Pecah tugas', decisionTimeMs: 3800, deltaStats: { energy: -2, joy: -1, stress: 0 } },
          { id: 'a4', cycle: 4, phase: 'Malam', type: 'REST', title: 'Tidur Nyenyak', description: 'Istirahat penuh', decisionTimeMs: 2900, deltaStats: { energy: 6, joy: 2, stress: -5 } },
          { id: 'a5', cycle: 15, phase: 'Sore', type: 'TURN_IN', title: 'Kumpul Tugas', description: 'Kumpulkan via Aturan 85%', decisionTimeMs: 4500 },
        ],
        activeTasks: [
          {
            id: 'TSK-0101',
            characterId: 'CHR-01',
            name: 'Makalah Komunikasi',
            course: 'Komunikasi Massa',
            scale: 'Sedang',
            targetProgress: 50,
            targetUnderstanding: 60,
            progress: 50,
            status: 'COMPLETED',
            spawnRange: { minCycle: 1, maxCycle: 5 },
            probability: 'Pasti',
            lifespanBabak: 20,
            remainingBabak: 8,
          },
          {
            id: 'TSK-0199',
            characterId: 'CHR-01',
            name: 'Skripsi: Analisis Media',
            course: 'Tugas Akhir',
            scale: 'Tugas Akhir',
            targetProgress: 100,
            targetUnderstanding: 90,
            progress: 90,
            status: 'COMPLETED',
            spawnRange: { minCycle: 8, maxCycle: 9 },
            probability: 'Pool TA (Pasti)',
            lifespanBabak: 24,
            remainingBabak: 2,
          },
        ],
        finalGpa: 3.42,
        finalScore: 84,
        finalEndingId: 'END_05',
      }

      const evalData = evaluateMaps15(realisticRun)
      const payload = buildOpenResearchPayload(
        realisticRun,
        evalData,
        {
          anonymousUserId: 'USR-7F3A-91B2',
          runSequenceNumber: 1,
          playerLocale: 'id',
          age: 20,
          ageGroup: '18-21',
          activityStatus: 'MAHASISWA',
          gender: 'Perempuan',
          signatureMeta: 'strokes:2|len:164|ts:2026-11-16T03:00:00.000Z',
          signatureDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        },
        'RUN-TEST-001'
      )

      expect(payload.runId).toBe('RUN-TEST-001')
      expect(payload.anonymousUserId).toBe('USR-7F3A-91B2')
      expect(payload.age).toBe(20)
      expect(payload.ageGroup).toBe('18-21')
      expect(payload.activityStatus).toBe('MAHASISWA')
      // Variable 1: MAPS-15
      expect(payload.mapsOverallScore).toBeGreaterThanOrEqual(0)
      expect(payload.mapsOverallScore).toBeLessThanOrEqual(100)
      // Variable 2: SRL
      expect(payload.srlPlanningRatio).toBe(67) // 2 out of 3 cards (TEK_10, TEK_02)
      expect(payload.srlMonitoringRatio).toBe(100) // rested before energy 0 or stress 9
      // Variable 3: Coping (1 card + 1 rest while stress >= 7 -> 50% / Balanced)
      expect(payload.copingProblemFocusedRate).toBe(50)
      expect(payload.copingDominantStyle).toBe('Balanced')
      console.log('SAMPLE_OPEN_RESEARCH_PAYLOAD:', JSON.stringify(payload))
      // Variable 4: Burnout
      expect(payload.burnoutHighStressBabak).toBe(2) // a2 (stress=8) and a3 (stress=9)
      // Variable 5: Decision Style
      expect(payload.avgLatencySeconds).toBeGreaterThan(0)
      expect(payload.decisionStyleLabel).toBe('Balanced-Deliberative')
      // Variable 6: Perfectionism & Clutch
      expect(payload.used85ClutchRule).toBe(true)
      expect(payload.perfectionismTendency).toBe('Pragmatic-Clutch')
      // Full Gameplay Record
      expect(JSON.parse(payload.actionHistoryJson)).toHaveLength(5)
      expect(JSON.parse(payload.tasksSnapshotJson)).toHaveLength(2)
      expect(JSON.parse(payload.courseUnderstandingJson)['Komunikasi Massa']).toBe(88)
      expect(JSON.parse(payload.deckAndConditionsJson).deck).toContain('TEK_01')
      expect(payload.replayBundleBase64.length).toBeGreaterThan(20)
    })

    it('queues payloads without duplicates and clears outbox on consent withdrawal', async () => {
      const dummyRun: ActiveRunState = {
        seed: 100,
        rngState: 100,
        gameState: 'STATE_RUN_COMPLETE',
        characterId: 'CHR-01',
        stats: { energy: 5, joy: 5, stress: 4 },
        phase: 'Pagi',
        cycle: 16,
        deck: [],
        drawPile: [],
        discardPile: [],
        exhaustPile: [],
        hand: [],
        rerollsLeft: 2,
        thinningUsed: false,
        courseUnderstanding: {},
        absenceCount: 0,
        burnoutStreak: 0,
        apathyStreak: 0,
        activeConditions: [],
        selectedTaskId: null,
        lectureActive: false,
        pendingEventId: null,
        actionHistory: [],
        activeTasks: [],
        finalGpa: 3.0,
        finalScore: 70,
        finalEndingId: 'END_03',
      }
      const evalData = evaluateMaps15(dummyRun)
      const p1 = buildOpenResearchPayload(
        dummyRun,
        evalData,
        {
          anonymousUserId: 'USR-1111-2222',
          runSequenceNumber: 1,
          playerLocale: 'en',
          age: 17,
          ageGroup: '15-17',
          activityStatus: 'SMA',
          gender: 'Laki-laki',
          signatureMeta: 'strokes:1|len:80|ts:2026-11-16',
          signatureDataUrl: 'data:image/png;base64,TEST',
        },
        'RUN-DEDUPE-1'
      )

      enqueueOpenResearchRun(p1)
      enqueueOpenResearchRun(p1) // duplicate ID should be ignored
      expect(getResearchOutbox().length).toBe(1)

      // Without configured webhook URL, flush retains queue safely without crashing
      const flushRes = await flushResearchOutbox('')
      expect(flushRes.sentCount).toBe(0)
      expect(flushRes.remainingCount).toBe(1)

      // Consent withdrawal clears outbox immediately
      useSettingsStore.getState().declineResearchConsent()
      expect(useSettingsStore.getState().researchConsent).toBe('DECLINED')
      expect(getResearchOutbox().length).toBe(0)
      expect(
        typeof globalThis !== 'undefined' && 'localStorage' in globalThis
          ? globalThis.localStorage.getItem(OPEN_RESEARCH_OUTBOX_KEY)
          : null
      ).toBeNull()
    })

    it('renders ResearchConsentModal cleanly via SSR without throwing (STEP1 and STEP2)', () => {
      const html = renderToString(
        React.createElement(ResearchConsentModal, { onComplete: () => {} })
      )
      expect(html).toContain('Undangan Partisipasi Riset Perilaku Belajar')
      expect(html).toContain('Setuju untuk Partisipasi')
      expect(html).toContain('Tidak Setuju untuk Partisipasi')
      expect(html).not.toContain('>SLANG<')

      const htmlStep2 = renderToString(
        React.createElement(ResearchConsentModal, {
          onComplete: () => {},
          initialStep: 'STEP2',
        })
      )
      expect(htmlStep2).toContain('-5')
      expect(htmlStep2).toContain('-1')
      expect(htmlStep2).toContain('+1')
      expect(htmlStep2).toContain('+5')
      expect(htmlStep2).toContain('inputMode="numeric"')
    })

    it('flushes payloads exceeding 64 KiB without keepalive: true so browsers do not silently drop full runs', async () => {
      const store = useGameStore.getState()
      store.initRun('CHR-01')
      const run = useGameStore.getState().currentRun!
      const evalData = evaluateMaps15(run)
      const largePayload = buildOpenResearchPayload(
        run,
        evalData,
        {
          anonymousUserId: 'USR-LARGE-01',
          runSequenceNumber: 1,
          playerLocale: 'id',
          age: 20,
          ageGroup: '18-21',
          activityStatus: 'MAHASISWA',
          gender: 'Laki-laki',
          signatureMeta: 'strokes:1|len:50|ts:2026-01-01',
          signatureDataUrl: 'data:image/png;base64,TEST',
        },
        'RUN-LARGE-64KB'
      )
      largePayload.actionHistoryJson = 'x'.repeat(70000)

      enqueueOpenResearchRun(largePayload)

      const originalFetch = globalThis.fetch
      let capturedInit: RequestInit | undefined
      globalThis.fetch = (async (_url: RequestInfo | URL, init?: RequestInit) => {
        capturedInit = init
        return {
          ok: true,
          json: async () => ({ status: 'ok', runId: 'RUN-LARGE-64KB' }),
        } as Response
      }) as typeof fetch

      try {
        const res = await flushResearchOutbox('https://script.google.com/macros/s/test/exec')
        expect(res.sentCount).toBe(1)
        expect(res.remainingCount).toBe(0)
        expect(capturedInit?.keepalive).toBeUndefined()
      } finally {
        globalThis.fetch = originalFetch
      }
    })

    it('captures Sistem Tugas V2 optional tasks and Closing Phase choices accurately', () => {
      const store = useGameStore.getState()
      store.initRun('CHR-01')
      const baseRun = useGameStore.getState().currentRun!
      const v2Run: ActiveRunState = {
        ...baseRun,
        offeredOptionalDefinitionIds: ['OPT_ORG_01', 'OPT_RES_01', 'OPT_CMP_01'],
        activeOptionalTasks: [
          {
            id: 'TSK-OPT-01',
            definitionId: 'OPT_ORG_01',
            category: 'Organisasi',
            name: 'Buat Proposal Kegiatan Kampus',
            status: 'COMPLETED',
            progress: 30,
            targetProgress: 30,
          },
          {
            id: 'TSK-OPT-02',
            definitionId: 'OPT_CMP_01',
            category: 'Perlombaan',
            name: 'Kompetisi Esai & Karya Ilmiah',
            status: 'ACTIVE',
            progress: 15,
            targetProgress: 40,
          },
        ],
        competitionIpkBonus: 0.12,
        endgamePhase: {
          isActive: true,
          triggeredAtCycle: 13,
          triggeredAtPhase: 'Siang',
          choiceMode: 'CONTINUE',
        },
        actionHistory: [
          ...(baseRun.actionHistory ?? []),
          {
            id: 'act-lq-1',
            cycle: 14,
            phase: 'Pagi',
            type: 'CARD',
            techniqueId: 'TEK_59',
            title: 'Homecoming Break',
            description: 'Pulang kampung',
          },
          {
            id: 'act-lq-2',
            cycle: 16,
            phase: 'Sore',
            type: 'CARD',
            techniqueId: 'TEK_60',
            title: 'Me Time',
            description: 'Me Time',
          },
        ],
      }

      const evalData = evaluateMaps15(v2Run)
      const payload = buildOpenResearchPayload(v2Run, evalData, {
        anonymousUserId: 'USR-V2-TEST',
        runSequenceNumber: 1,
        playerLocale: 'id',
        age: 21,
        ageGroup: '18-21',
        activityStatus: 'MAHASISWA',
        gender: 'Perempuan',
        signatureMeta: 'strokes:1|len:55|ts:2026-11-16',
        signatureDataUrl: 'data:image/png;base64,TEST',
      })

      expect(payload.optionalTasksOfferedCount).toBe(3)
      expect(payload.optionalTasksAcceptedCount).toBe(2)
      expect(payload.optionalTasksCompletedCount).toBe(1)
      expect(payload.optionalCategoryBreakdown).toBe('ORG:1,RES:0,CMP:1')
      expect(payload.competitionIpkBonus).toBe(0.12)
      expect(payload.endgameChoice).toBe('CONTINUE')
      expect(payload.closingLifeQualityCardsUsed).toBe('TEK_59,TEK_60')
    })

    it('keeps replayBundleBase64 compact and non-truncated even for 100 verbose actionHistory entries', () => {
      const store = useGameStore.getState()
      store.initRun('CHR-01')
      const baseRun = useGameStore.getState().currentRun!
      const verboseHistory = Array.from({ length: 100 }, (_, i) => ({
        id: `act-v-${i}`,
        cycle: Math.floor(i / 4) + 1,
        phase: (['Pagi', 'Siang', 'Sore', 'Malam'] as const)[i % 4],
        type: 'CARD' as const,
        techniqueId: 'TEK_01' as const,
        title: `Pomodoro Technique #${i}`,
        description: 'Deskripsi panjang aktivitas belajar mahasiswa selama 25 menit penuh fokus '.repeat(4),
        specialEffects: ['Efek khusus panjang pertama pada kondisi aktif', 'Efek tambahan kedua'],
        decisionTimeMs: 3200,
        deltaStats: { energy: -2, joy: 0, stress: 1 },
      }))

      const heavyRun: ActiveRunState = {
        ...baseRun,
        actionHistory: verboseHistory,
      }
      const evalData = evaluateMaps15(heavyRun)
      const payload = buildOpenResearchPayload(heavyRun, evalData, {
        anonymousUserId: 'USR-HEAVY-01',
        runSequenceNumber: 1,
        playerLocale: 'id',
        age: 20,
        ageGroup: '18-21',
        activityStatus: 'MAHASISWA',
        gender: 'Laki-laki',
        signatureMeta: 'strokes:1|len:50|ts:2026-11-16',
        signatureDataUrl: 'data:image/png;base64,TEST',
      })

      expect(payload.replayBundleBase64).not.toContain('[TRUNCATED]')
      expect(payload.replayBundleBase64.length).toBeLessThanOrEqual(48000)

      const decoded = JSON.parse(
        new TextDecoder().decode(
          Uint8Array.from(atob(payload.replayBundleBase64), (c) => c.charCodeAt(0))
        )
      ) as { actionHistory: Array<{ id: string; techniqueId?: string }> }
      expect(decoded.actionHistory).toHaveLength(100)
      expect(decoded.actionHistory[0].techniqueId).toBe('TEK_01')
    })

    it('reconstructs stress/energy/joy chronologically (oldest-first) using character initial stats and counts V2 planning cards', () => {
      const store = useGameStore.getState()
      // Celyn CHR-03 starts with initialEnergy: 9, initialJoy: 5, initialStress: 3
      store.initRun('CHR-03')
      const baseRun = useGameStore.getState().currentRun!

      // actionHistory is stored newest-first in the store!
      // Chronological sequence:
      // 1) Cycle 1 Pagi: CARD TEK_49 (+4 stress -> runningStress becomes 7)
      // 2) Cycle 1 Siang: CARD TEK_46 (runningStress is 7 >= 7 -> counts as problemFocusedUnderStress)
      // 3) Cycle 1 Sore: REST (runningStress is 7 >= 7 -> counts as avoidantUnderStress, proactiveRest)
      const newestFirstHistory = [
        {
          id: 'act-3',
          cycle: 1,
          phase: 'Sore' as const,
          type: 'REST' as const,
          title: 'Istirahat Sejenak',
          description: 'Rehat',
          deltaStats: { energy: 3, joy: 1, stress: -3 },
        },
        {
          id: 'act-2',
          cycle: 1,
          phase: 'Siang' as const,
          type: 'CARD' as const,
          techniqueId: 'TEK_46' as const,
          title: 'Mainkan: Error Log & Review',
          description: 'Review error',
          deltaStats: { energy: -2, joy: 0, stress: 0 },
        },
        {
          id: 'act-1',
          cycle: 1,
          phase: 'Pagi' as const,
          type: 'CARD' as const,
          techniqueId: 'TEK_49' as const,
          title: 'Mainkan: Implementation Intention',
          description: 'If-then plan',
          deltaStats: { energy: -2, joy: 0, stress: 4 },
        },
      ]

      const testRun: ActiveRunState = {
        ...baseRun,
        characterId: 'CHR-03',
        actionHistory: newestFirstHistory,
      }
      const evalData = evaluateMaps15(testRun)
      const payload = buildOpenResearchPayload(testRun, evalData, {
        anonymousUserId: 'USR-CHRONO-01',
        runSequenceNumber: 1,
        playerLocale: 'id',
        age: 20,
        ageGroup: '18-21',
        activityStatus: 'MAHASISWA',
        gender: 'Perempuan',
        signatureMeta: 'strokes:1|len:40|ts:2026-11-18',
        signatureDataUrl: 'data:image/png;base64,TEST',
      })

      // Both TEK_49 and TEK_46 are V2 planning cards -> 2/2 = 100%
      expect(payload.srlPlanningRatio).toBe(100)
      // Chronologically: act-2 (CARD at stress 7) = 1 problemFocused, act-3 (REST at stress 7) = 1 avoidant -> 50%
      expect(payload.copingProblemFocusedRate).toBe(50)
      expect(payload.copingAvoidantRate).toBe(50)
    })
  })
})
