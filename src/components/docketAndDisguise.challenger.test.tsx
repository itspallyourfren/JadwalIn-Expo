// game/src/components/docketAndDisguise.challenger.test.tsx
// Empirical Challenger Stress Test Suite for Milestone 4:
// PinnedTasksDocket, CardInspectorPanel, DeckViewerModal, and GameplayModals
import { describe, it, expect, beforeEach } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { useGameStore } from '../store/useGameStore'
import { PinnedTasksDocket } from './PinnedTasksDocket'
import { CardInspectorPanel } from './CardInspectorPanel'
import { GameplayModals } from './GameplayModals'
import { DeckViewerModal } from './DeckViewerModal'
import { GameplayScreen } from '../screens/GameplayScreen'
import { getCampusEventFeedback } from '../engine/campusEvent'
import teknikJson from '../data/teknik.json'
import type { TechniqueData, TaskRunState, ActiveRunState } from '../data/types'

// Helper to remove React SSR comment markers (<!-- -->) and unescape HTML entities for standard text assertion
function cleanHtml(raw: string): string {
  return raw
    .replace(/<!-- -->/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
}

describe('EMPIRICAL CHALLENGER: Milestone 4 Docket & Card Disguise', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  // =========================================================================
  // 1. POLYMORPHIC DOCKET STRESS-TEST (CHR-10 Rasheed vs Standard 3-Slot)
  // =========================================================================
  describe('1. Polymorphic Docket (PinnedTasksDocket.tsx)', () => {
    it('EMP-DOCKET-01: CHR-10 Rasheed renders exactly 2 slots when empty (Slot 1 Manual, Slot 2 AI Co-Pilot)', () => {
      useGameStore.getState().initRun('CHR-10', 42)
      const run = useGameStore.getState().currentRun!
      expect(run.characterId).toBe('CHR-10')

      // Ensure no tasks are pinned
      const emptyRun: ActiveRunState = {
        ...run,
        pinnedTaskIds: [],
        aiSlotTaskId: null,
      }

      const rawHtml = renderToString(
        React.createElement(PinnedTasksDocket, {
          run: emptyRun,
          onSelectTaskId: () => {},
          onOpenSidebar: () => {},
        })
      )
      const html = cleanHtml(rawHtml)

      // Header verification: exactly 2 active slots capacity
      expect(html).toContain('Papan Tugas & Co-Pilot AI')
      expect(html).toContain('0/2 AKTIF')
      expect(html).not.toContain('0/3 AKTIF')

      // Slot 1: Manual slot button
      expect(html).toContain('+ AMBIL TUGAS MANUAL [SLOT 1]')
      expect(html).toContain('PILIH DARI LACI TUGAS')

      // Slot 2: AI Co-Pilot slot button
      expect(html).toContain('+ TUGASKAN AI CO-PILOT [SLOT 2]')
      expect(html).toContain('HANYA MENERIMA TUGAS BERLABEL [AI]')

      // Absence of Slot 3: Must NOT contain Slot 3
      expect(html).not.toContain('+ AMBIL TUGAS [3]')
      expect(html).not.toContain('tutorial-empty-pin-slot-2')
    })

    it('EMP-DOCKET-02: CHR-10 Rasheed renders Slot 1 manual task and Slot 2 AI task with telemetry & drift risk', () => {
      useGameStore.getState().initRun('CHR-10', 42)
      const baseRun = useGameStore.getState().currentRun!

      // Create 2 mock tasks: 1 manual, 1 AI compatible
      const manualTask: TaskRunState = {
        id: 'TSK-1010',
        name: 'Firmware RTOS Komunikasi CAN Bus [No-AI]',
        course: 'Sistem Tertanam & IoT Cerdas',
        scale: 'Kecil',
        progress: 10,
        targetProgress: 40,
        targetUnderstanding: 20,
        spawnCycle: 2,
        deadlineCycle: 5,
        deadlinePhase: 'Malam',
        status: 'ACTIVE',
        isAiCompatible: false,
      }

      const aiTask: TaskRunState = {
        id: 'TSK-1001',
        name: 'Pipeline Preprocessing Dataset Citra [AI]',
        course: 'Kecerdasan Buatan & Jaringan Saraf Tiruan',
        scale: 'Kecil',
        progress: 25,
        targetProgress: 45,
        targetUnderstanding: 25,
        spawnCycle: 1,
        deadlineCycle: 4,
        deadlinePhase: 'Malam',
        status: 'ACTIVE',
        isAiCompatible: true,
      }

      const activeRun: ActiveRunState = {
        ...baseRun,
        activeTasks: [manualTask, aiTask],
        pinnedTaskIds: ['TSK-1010'],
        aiSlotTaskId: 'TSK-1001',
        selectedTaskId: 'TSK-1010',
        aiDriftRisk: 35,
        isAiCatastrophicCrash: false,
      }

      const rawHtml = renderToString(
        React.createElement(PinnedTasksDocket, {
          run: activeRun,
          onSelectTaskId: () => {},
          onOpenSidebar: () => {},
        })
      )
      const html = cleanHtml(rawHtml)

      // Header: 2/2 AKTIF
      expect(html).toContain('2/2 AKTIF')

      // Slot 1 (Manual):
      expect(html).toContain('Firmware RTOS Komunikasi CAN Bus [No-AI]')
      expect(html).toContain('SLOT 1 · MANUAL (SEDANG DIKERJAKAN)')

      // Slot 2 (AI):
      expect(html).toContain('Pipeline Preprocessing Dataset Citra [AI]')
      expect(html).toContain('SLOT 2 · AI CO-PILOT (AKTIF)')
      expect(html).toContain('BOT RUNNING')
      expect(html).toContain('DRIFT: 35%')

      // Slot 1 must not contain AI telemetry
      const slot1Section = html.split('Firmware RTOS')[1].split('Pipeline Preprocessing')[0]
      expect(slot1Section).not.toContain('BOT RUNNING')
      expect(slot1Section).not.toContain('DRIFT:')
    })

    it('EMP-DOCKET-03: CHR-10 Slot 2 renders DRIFT TINGGI when drift > 50% and CRASH! (SUDOKU) when catastrophic crash', () => {
      useGameStore.getState().initRun('CHR-10', 42)
      const baseRun = useGameStore.getState().currentRun!

      const aiTask: TaskRunState = {
        id: 'TSK-1001',
        name: 'Pipeline Preprocessing Dataset Citra [AI]',
        course: 'Kecerdasan Buatan & Jaringan Saraf Tiruan',
        scale: 'Kecil',
        progress: 20,
        targetProgress: 45,
        targetUnderstanding: 25,
        spawnCycle: 1,
        deadlineCycle: 4,
        deadlinePhase: 'Malam',
        status: 'ACTIVE',
        isAiCompatible: true,
      }

      // Case A: High Drift (65%)
      const highDriftRun: ActiveRunState = {
        ...baseRun,
        activeTasks: [aiTask],
        pinnedTaskIds: [],
        aiSlotTaskId: 'TSK-1001',
        aiDriftRisk: 65,
        isAiCatastrophicCrash: false,
      }

      const htmlA = cleanHtml(
        renderToString(
          React.createElement(PinnedTasksDocket, {
            run: highDriftRun,
            onSelectTaskId: () => {},
            onOpenSidebar: () => {},
          })
        )
      )
      expect(htmlA).toContain('DRIFT TINGGI')
      expect(htmlA).toContain('DRIFT: 65%')

      // Case B: Catastrophic Crash
      const crashRun: ActiveRunState = {
        ...baseRun,
        activeTasks: [aiTask],
        pinnedTaskIds: [],
        aiSlotTaskId: 'TSK-1001',
        aiDriftRisk: 80,
        isAiCatastrophicCrash: true,
      }

      const htmlB = cleanHtml(
        renderToString(
          React.createElement(PinnedTasksDocket, {
            run: crashRun,
            onSelectTaskId: () => {},
            onOpenSidebar: () => {},
          })
        )
      )
      expect(htmlB).toContain('CRASH! (SUDOKU)')
    })

    it('EMP-DOCKET-04: Non-Rasheed characters (CHR-01..09, CHR-11, CHR-12) render exactly 3 standard slots', () => {
      const nonRasheedIds = [
        'CHR-01',
        'CHR-02',
        'CHR-07',
        'CHR-08',
        'CHR-09',
        'CHR-11',
        'CHR-12',
      ] as const

      for (const charId of nonRasheedIds) {
        useGameStore.getState().initRun(charId, 100)
        const run = useGameStore.getState().currentRun!

        const emptyRun: ActiveRunState = {
          ...run,
          pinnedTaskIds: [],
          aiSlotTaskId: null,
        }

        const html = cleanHtml(
          renderToString(
            React.createElement(PinnedTasksDocket, {
              run: emptyRun,
              onSelectTaskId: () => {},
              onOpenSidebar: () => {},
            })
          )
        )

        // Denominator must be 3
        expect(html).toContain('0/3 AKTIF')
        expect(html).not.toContain('0/2 AKTIF')
        expect(html).toContain('Papan Tugas Kuliah')
        expect(html).not.toContain('Papan Tugas & Co-Pilot AI')

        // Must render slots 1, 2, and 3
        expect(html).toContain('+ AMBIL TUGAS [1]')
        expect(html).toContain('+ AMBIL TUGAS [2]')
        expect(html).toContain('+ AMBIL TUGAS [3]')

        // Must NOT render AI Co-Pilot badges
        expect(html).not.toContain('AI CO-PILOT')
        expect(html).not.toContain('HANYA MENERIMA TUGAS BERLABEL [AI]')
      }
    })

    it('EMP-DOCKET-05: Completed or turned-in tasks do not remain rendered in pinned docket slots', () => {
      useGameStore.getState().initRun('CHR-10', 42)
      const baseRun = useGameStore.getState().currentRun!

      const completedAiTask: TaskRunState = {
        id: 'TSK-1001',
        name: 'Pipeline Preprocessing Dataset Citra [AI]',
        course: 'Kecerdasan Buatan & Jaringan Saraf Tiruan',
        scale: 'Kecil',
        progress: 45,
        targetProgress: 45,
        targetUnderstanding: 25,
        spawnCycle: 1,
        deadlineCycle: 4,
        deadlinePhase: 'Malam',
        status: 'COMPLETED',
        isAiCompatible: true,
      }

      // Even if pinnedTaskIds or aiSlotTaskId held the completed task id, PinnedTasksDocket filters status === 'ACTIVE'
      const runWithCompletedTask: ActiveRunState = {
        ...baseRun,
        activeTasks: [completedAiTask],
        pinnedTaskIds: ['TSK-1001'],
        aiSlotTaskId: 'TSK-1001',
      }

      const rawHtml = renderToString(
        React.createElement(PinnedTasksDocket, {
          run: runWithCompletedTask,
          onSelectTaskId: () => {},
          onOpenSidebar: () => {},
        })
      )

      // Slot 1 and Slot 2 must render empty buttons, NOT the task card
      expect(rawHtml).toContain('+ AMBIL TUGAS MANUAL [SLOT 1]')
      expect(rawHtml).toContain('+ TUGASKAN AI CO-PILOT [SLOT 2]')
      expect(rawHtml).not.toContain('Pipeline Preprocessing Dataset Citra')
    })
  })

  // =========================================================================
  // 2. CHR-11 NINDYA ASISTENSI DOSEN TRIGGER STRESS-TEST
  // =========================================================================
  describe('2. Nindya Lecturer Assistance Trigger (CHR-11)', () => {
    it('EMP-NINDYA-01: Displays ASISTENSI DOSEN [70%+] button strictly when progress >= 70% and unapproved', () => {
      useGameStore.getState().initRun('CHR-11', 42)
      const baseRun = useGameStore.getState().currentRun!

      const taskAt70: TaskRunState = {
        id: 'TSK-1105',
        name: 'Denah & Potongan Prinsip',
        course: 'Studio Perancangan Arsitektur Lanjut',
        scale: 'Sedang',
        progress: 28,
        targetProgress: 40, // 28/40 = 70%
        targetUnderstanding: 25,
        spawnCycle: 1,
        deadlineCycle: 4,
        deadlinePhase: 'Malam',
        status: 'ACTIVE',
        isAccApproved: false,
      }

      const runWith70: ActiveRunState = {
        ...baseRun,
        activeTasks: [taskAt70],
        pinnedTaskIds: ['TSK-1105'],
      }

      const html = cleanHtml(
        renderToString(
          React.createElement(PinnedTasksDocket, {
            run: runWith70,
            onSelectTaskId: () => {},
            onOpenSidebar: () => {},
          })
        )
      )

      expect(html).toContain('ASISTENSI DOSEN [70%+]')
    })

    it('EMP-NINDYA-02: Hides ASISTENSI DOSEN button when progress < 70%', () => {
      useGameStore.getState().initRun('CHR-11', 42)
      const baseRun = useGameStore.getState().currentRun!

      const taskAt69: TaskRunState = {
        id: 'TSK-1101',
        name: 'Studi Tipologi Ruang Komunal Hunian',
        course: 'Studio Perancangan Arsitektur Lanjut',
        scale: 'Kecil',
        progress: 27,
        targetProgress: 40, // 27/40 = 67.5% -> rounds to 68% < 70%
        targetUnderstanding: 25,
        spawnCycle: 1,
        deadlineCycle: 4,
        deadlinePhase: 'Malam',
        status: 'ACTIVE',
        isAccApproved: false,
      }

      const runWith69: ActiveRunState = {
        ...baseRun,
        activeTasks: [taskAt69],
        pinnedTaskIds: ['TSK-1101'],
      }

      const html = cleanHtml(
        renderToString(
          React.createElement(PinnedTasksDocket, {
            run: runWith69,
            onSelectTaskId: () => {},
            onOpenSidebar: () => {},
          })
        )
      )

      expect(html).not.toContain('ASISTENSI DOSEN [70%+]')
    })

    it('EMP-NINDYA-03: Hides ASISTENSI DOSEN button when task is already ACC Approved, displaying ACC badge instead', () => {
      useGameStore.getState().initRun('CHR-11', 42)
      const baseRun = useGameStore.getState().currentRun!

      const taskApproved: TaskRunState = {
        id: 'TSK-1101',
        name: 'Studi Tipologi Ruang Komunal Hunian',
        course: 'Studio Perancangan Arsitektur Lanjut',
        scale: 'Kecil',
        progress: 35,
        targetProgress: 40, // 87.5%
        targetUnderstanding: 25,
        spawnCycle: 1,
        deadlineCycle: 4,
        deadlinePhase: 'Malam',
        status: 'ACTIVE',
        isAccApproved: true,
      }

      const runApproved: ActiveRunState = {
        ...baseRun,
        activeTasks: [taskApproved],
        pinnedTaskIds: ['TSK-1101'],
      }

      const html = cleanHtml(
        renderToString(
          React.createElement(PinnedTasksDocket, {
            run: runApproved,
            onSelectTaskId: () => {},
            onOpenSidebar: () => {},
          })
        )
      )

      // Must show ACC badge in top row
      expect(html).toContain('ACC')
      // Must NOT show ASISTENSI DOSEN button
      expect(html).not.toContain('ASISTENSI DOSEN [70%+]')
    })

    it('EMP-NINDYA-04: Non-Nindya characters NEVER display ASISTENSI DOSEN button even at >= 70% progress', () => {
      const otherChars = ['CHR-01', 'CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-12'] as const

      for (const charId of otherChars) {
        useGameStore.getState().initRun(charId, 42)
        const baseRun = useGameStore.getState().currentRun!

        const testTask: TaskRunState = {
          id: 'TSK-0101',
          name: 'Tugas Uji Coba',
          course: 'Pengantar',
          scale: 'Kecil',
          progress: 80,
          targetProgress: 100, // 80%
          targetUnderstanding: 20,
          spawnCycle: 1,
          deadlineCycle: 4,
          deadlinePhase: 'Malam',
          status: 'ACTIVE',
          isAccApproved: false,
        }

        const run: ActiveRunState = {
          ...baseRun,
          activeTasks: [testTask],
          pinnedTaskIds: ['TSK-0101'],
        }

        const html = cleanHtml(
          renderToString(
            React.createElement(PinnedTasksDocket, {
              run,
              onSelectTaskId: () => {},
              onOpenSidebar: () => {},
            })
          )
        )

        expect(html).not.toContain('ASISTENSI DOSEN [70%+]')
      }
    })
  })

  // =========================================================================
  // 3. CARD DISGUISE & CATALOG TRANSPARENCY STRESS-TEST
  // =========================================================================
  describe('3. Card Disguise & Catalog Transparency (CardInspectorPanel & DeckViewerModal)', () => {
    const allTeknik = teknikJson as TechniqueData[]
    const tek38 = allTeknik.find((t) => t.id === 'TEK_38')!
    const tek01 = allTeknik.find((t) => t.id === 'TEK_01')!
    const tek36 = allTeknik.find((t) => t.id === 'TEK_36')!
    const tek37 = allTeknik.find((t) => t.id === 'TEK_37')!

    it('EMP-DISGUISE-01: In active play (CardInspectorPanel), TEK_38 stats show "0⚡", Joy "???", Stress "???", and mystery lore', () => {
      expect(tek38).toBeDefined()

      const html = cleanHtml(
        renderToString(
          React.createElement(CardInspectorPanel, {
            card: tek38,
            isLocked: false,
          })
        )
      )

      // Disguised Title & Rarity
      expect(html).toContain('The Devil Himself')
      expect(html).toContain('???')

      // Disguised Vitals & Outputs
      expect(html).toContain('0⚡') // Energy cost disguised to 0
      expect(html).toContain('???') // Joy & Stress disguised
      expect(html).toContain('??? pt') // Understanding & Progress disguised

      // Disguised Special Effect footer
      expect(html).toContain('EFEK KHUSUS KARTU')
      expect(html).toContain('???')
    })

    it('EMP-DISGUISE-02: Normal cards (TEK_01, TEK_36, TEK_37) in CardInspectorPanel display true stats without disguise', () => {
      // 1. TEK_01 (Pomodoro Technique)
      const html01 = cleanHtml(
        renderToString(
          React.createElement(CardInspectorPanel, { card: tek01, isLocked: false })
        )
      )
      expect(html01).toContain(tek01.name)
      expect(html01).not.toContain('Misterius')
      expect(html01).not.toContain('PENYAMARAN THE JOKER')
      expect(html01).toContain(`+${tek01.understanding} pt`)
      expect(html01).toContain(`+${tek01.progress} pt`)

      // 2. TEK_36 (Adapt - Bhumi)
      const html36 = cleanHtml(
        renderToString(
          React.createElement(CardInspectorPanel, { card: tek36, isLocked: false })
        )
      )
      expect(html36).toContain(tek36.name)
      expect(html36).not.toContain('PENYAMARAN THE JOKER')
      expect(html36).toContain('Konversi Stres Mandiri (Eksklusif Bhumi')
      expect(html36).toContain('energyReserve')

      // 3. TEK_37 (Revival - Mahika)
      const html37 = cleanHtml(
        renderToString(
          React.createElement(CardInspectorPanel, { card: tek37, isLocked: false })
        )
      )
      expect(html37).toContain(tek37.name)
      expect(html37).not.toContain('PENYAMARAN THE JOKER')
      expect(html37).toContain('Protokol Resusitasi Darurat')
    })

    it('EMP-DISGUISE-03: DeckViewerModal and data layer maintain 100% transparency for TEK_38 per Requirement R1', () => {
      // Data layer verification: teknik.json holds complete, transparent explanation
      expect(tek38.specialEffect).toContain('Taruhan Nasib & Sidang Malam')
      expect(tek38.specialEffect).toContain('30% peluang kartu di tangan tersamar')
      expect(tek38.specialEffect).toContain('Sidang Malam The Court')
      expect(tek38.specialEffect).toContain('The Fool')
      expect(tek38.specialEffect).toContain('Carpe Diem')
      expect(tek38.specialEffect).toContain('Judgement')

      // DeckViewerModal rendering:
      const htmlModal = cleanHtml(
        renderToString(
          React.createElement(DeckViewerModal, {
            isOpen: true,
            onClose: () => {},
            deck: ['TEK_38'],
            drawPile: [],
            hand: ['TEK_38'],
            discardPile: [],
            exhaustPile: [],
            initialTab: 'CATALOG',
          })
        )
      )

      // Catalog view displays TEK_38 by name and card asset
      expect(htmlModal).toContain('The Devil Himself')
      expect(htmlModal).toContain('tek_38_the_devil_himself')
    })
  })

  // =========================================================================
  // 4. MODAL ROUTER RESILIENCE & QUEUE STRESS-TEST (GameplayModals.tsx)
  // =========================================================================
  describe('4. Modal Router Resilience (GameplayModals.tsx)', () => {
    const dummyProps = {
      isSidebarOpen: false,
      onCloseSidebar: () => {},
      onSelectTask: () => {},
      isPauseOpen: false,
      onResumePause: () => {},
      onQuit: () => {},
      isDraftOpen: false,
      onCloseDraft: () => {},
      isThinningOpen: false,
      onCloseThinning: () => {},
      isDeckOpen: false,
      onCloseDeck: () => {},
      isLogOpen: false,
      onCloseLog: () => {},
      isTargetModalOpen: false,
      onCloseTargetModal: () => {},
      onAcceptArrivalTask: () => {},
    }

    it('EMP-MODAL-01: When modalQueue is empty, zero expert modals are mounted in DOM', () => {
      useGameStore.getState().initRun('CHR-07', 42)
      const run: ActiveRunState = {
        ...useGameStore.getState().currentRun!,
        modalQueue: [],
        isSudokuDebugOpen: false,
      }

      const html = cleanHtml(
        renderToString(
          React.createElement(GameplayModals, {
            run,
            ...dummyProps,
          })
        )
      )

      expect(html).not.toContain('LEMBAR OBSERVASI: EXHAUSTION & OVERWHELMED')
      expect(html).not.toContain('STUDIO ASISTENSI DOSEN')
      expect(html).not.toContain('KERNEL CRASH RECOVERY')
      expect(html).not.toContain('LEMBAR LAPORAN PRAKTIKUM STOIKIOMETRI')
      expect(html).not.toContain('SIDANG PERADILAN MALAM · THE COURT')
    })

    it('EMP-MODAL-02: Mounts each modal correctly when triggered in modalQueue', () => {
      // 1. Critical Notice (Code Blue for Mahika CHR-08)
      useGameStore.getState().initRun('CHR-08', 42)
      const runCritical: ActiveRunState = {
        ...useGameStore.getState().currentRun!,
        modalQueue: ['CRITICAL_CONDITION_NOTICE'],
        isCodeBlue: true,
      }
      const html1 = cleanHtml(
        renderToString(React.createElement(GameplayModals, { run: runCritical, ...dummyProps }))
      )
      expect(html1).toContain('DARURAT MEDIS: FASE CODE BLUE')

      // 2. Lecturer Assistance (Nindya CHR-11)
      useGameStore.getState().initRun('CHR-11', 42)
      const runAssistance: ActiveRunState = {
        ...useGameStore.getState().currentRun!,
        modalQueue: ['LECTURER_ASSISTANCE'],
      }
      const html2 = cleanHtml(
        renderToString(React.createElement(GameplayModals, { run: runAssistance, ...dummyProps }))
      )
      expect(html2).toContain('STUDIO ASISTENSI DOSEN')

      // 3. Sudoku Debug (Rasheed CHR-10)
      useGameStore.getState().initRun('CHR-10', 42)
      const runSudoku: ActiveRunState = {
        ...useGameStore.getState().currentRun!,
        modalQueue: ['SUDOKU_DEBUG'],
      }
      const html3 = cleanHtml(
        renderToString(React.createElement(GameplayModals, { run: runSudoku, ...dummyProps }))
      )
      expect(html3).toContain('Terminal Perbaikan Sudoku 4×4')
      expect(html3).toContain('Kompilasi & Reparasi AI (2 Babak)')

      // 4. Pia Reagent (Pia CHR-12)
      useGameStore.getState().initRun('CHR-12', 42)
      const runPia: ActiveRunState = {
        ...useGameStore.getState().currentRun!,
        modalQueue: ['PIA_REAGENT'],
      }
      const html4 = cleanHtml(
        renderToString(React.createElement(GameplayModals, { run: runPia, ...dummyProps }))
      )
      expect(html4).toContain('LEMBAR LAPORAN PRAKTIKUM STOIKIOMETRI')
      expect(html4).toContain('Sintesis Reagen & Mulai Babak')

      // 5. Critical Condition Notice (Rendra CHR-09 The Court)
      useGameStore.getState().initRun('CHR-09', 42)
      const runCourt: ActiveRunState = {
        ...useGameStore.getState().currentRun!,
        modalQueue: ['CRITICAL_CONDITION_NOTICE'],
        criticalConditionNotice: {
          type: 'THE_COURT',
          title: 'SURAT PANGGILAN: MAHKAMAH MALAM (THE COURT)',
          message: 'Sidang peradilan malam dibuka di atas meja.',
          badge: 'The Court',
          severity: 'urgent',
        },
      }
      const html5 = cleanHtml(
        renderToString(React.createElement(GameplayModals, { run: runCourt, ...dummyProps }))
      )
      expect(html5).toContain('SURAT PANGGILAN: MAHKAMAH MALAM (THE COURT)')
    })

    it('EMP-MODAL-03: Stress-test simultaneous multi-modal queuing without collision or crash', () => {
      useGameStore.getState().initRun('CHR-09', 42)
      const multiQueueRun: ActiveRunState = {
        ...useGameStore.getState().currentRun!,
        modalQueue: [
          'CRITICAL_CONDITION_NOTICE',
          'SUDOKU_DEBUG',
          'LECTURER_ASSISTANCE',
        ],
        criticalConditionNotice: {
          type: 'THE_COURT',
          title: 'SURAT PANGGILAN: MAHKAMAH MALAM (THE COURT)',
          message: 'Sidang peradilan malam dibuka di atas meja.',
          badge: 'The Court',
          severity: 'urgent',
        },
        devilStacks: 5,
      }

      // Renders all active queued components simultaneously without throwing
      expect(() => {
        const html = cleanHtml(
          renderToString(
            React.createElement(GameplayModals, {
              run: multiQueueRun,
              ...dummyProps,
            })
          )
        )
        expect(html.length).toBeGreaterThan(500)
        expect(html).toContain('SURAT PANGGILAN: MAHKAMAH MALAM (THE COURT)')
      }).not.toThrow()
    })

    it('EMP-MODAL-04: Enforces character gating isolation in GameplayModals', () => {
      // Pia Reagent must NOT render if character is NOT CHR-12
      useGameStore.getState().initRun('CHR-07', 42)
      const nonPiaRun: ActiveRunState = {
        ...useGameStore.getState().currentRun!,
        modalQueue: ['PIA_REAGENT'],
      }
      const htmlNonPia = cleanHtml(
        renderToString(React.createElement(GameplayModals, { run: nonPiaRun, ...dummyProps }))
      )
      expect(htmlNonPia).not.toContain('SINTESIS FORMULASI REAGEN')

      // Court must NOT render if character is NOT CHR-09
      useGameStore.getState().initRun('CHR-10', 42)
      const nonCourtRun: ActiveRunState = {
        ...useGameStore.getState().currentRun!,
        modalQueue: ['COURT'],
      }
      const htmlNonCourt = cleanHtml(
        renderToString(React.createElement(GameplayModals, { run: nonCourtRun, ...dummyProps }))
      )
      expect(htmlNonCourt).not.toContain('SIDANG PERADILAN SEMU MALAM')
    })
  })

  // =========================================================================
  // SECTION 5: DYNAMIC PHASE WATERMARK & CRITICAL ATMOSPHERES
  // =========================================================================
  describe('5. Dynamic Phase Watermark & Critical Atmospheres', () => {
    it('EMP-WATERMARK-01: CHR-09 Rendra in The Court displays Tarot variant (e.g. THE HANGED MAN) instead of MALAM', () => {
      useGameStore.getState().initRun('CHR-09', 42)
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          phase: 'Malam',
          isTheCourt: true,
          courtVariant: 'The Hanged Man',
        } : null,
      }))

      const run = useGameStore.getState().currentRun!
      const html = cleanHtml(renderToString(React.createElement(GameplayScreen, { run, onQuit: () => {} })))
      expect(html).toContain('THE HANGED MAN')
      expect(html).not.toContain('>MALAM<')
    })

    it('EMP-WATERMARK-02: CHR-08 Mahika in Code Blue displays CODE BLUE instead of normal phase', () => {
      useGameStore.getState().initRun('CHR-08', 42)
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          phase: 'Siang',
          isCodeBlue: true,
        } : null,
      }))

      const run = useGameStore.getState().currentRun!
      const html = cleanHtml(renderToString(React.createElement(GameplayScreen, { run, onQuit: () => {} })))
      expect(html).toContain('CODE BLUE')
    })

    it('EMP-WATERMARK-03: CHR-11 Nindya in Studio Charrette displays STUDIO CHARRETTE instead of normal phase', () => {
      useGameStore.getState().initRun('CHR-11', 42)
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          phase: 'Malam',
          isStudioCharrette: true,
        } : null,
      }))

      const run = useGameStore.getState().currentRun!
      const html = cleanHtml(renderToString(React.createElement(GameplayScreen, { run, onQuit: () => {} })))
      expect(html).toContain('STUDIO CHARRETTE')
    })

    it('EMP-WATERMARK-04: Standard run displays normal phase watermark', () => {
      useGameStore.getState().initRun('CHR-01', 42)
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          phase: 'Pagi',
        } : null,
      }))

      const run = useGameStore.getState().currentRun!
      const html = cleanHtml(renderToString(React.createElement(GameplayScreen, { run, onQuit: () => {} })))
      expect(html).toContain('PAGI')
    })

    it('EMP-WATERMARK-05: CHR-12 Pia at Chapter start prioritizes Laboratorium Reagent synthesis BEFORE Lecture popup', () => {
      useGameStore.getState().initRun('CHR-12', 42)
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          cycle: 1,
          phase: 'Pagi',
          lectureActive: true,
          scheduledLectureCourse: 'Kimia Analitik Spektroskopi',
          modalQueue: ['PIA_REAGENT'],
        } : null,
      }))

      const run = useGameStore.getState().currentRun!
      const html = cleanHtml(renderToString(React.createElement(GameplayScreen, { run, onQuit: () => {} })))
      expect(html).toContain('LABORATORIUM')
      expect(html).toContain('FASE EKSPERIMEN')
      // Lecture popup MUST be suppressed while PIA_REAGENT is active
      expect(html).not.toContain('id="tutorial-lecture"')

      // After synthesizing reagents, lecture popup becomes visible
      useGameStore.getState().synthesizePiaReaction(['H+', 'OH-', 'Cat'])
      const postRun = useGameStore.getState().currentRun!
      const postHtml = cleanHtml(renderToString(React.createElement(GameplayScreen, { run: postRun, onQuit: () => {} })))
      expect(postHtml).toContain('id="tutorial-lecture"')
    })
  })

  // =========================================================================
  // 6. CAMPUS EVENT & INTERLUDE TOAST RESILIENCE (CampusEventModal.tsx & GameplayScreen.tsx)
  // =========================================================================
  describe('6. Campus Dilemma Interlude Toast Resilience', () => {
    it('EMP-INTERLUDE-01: getCampusEventFeedback generates verbatim dilemma toast taken with effect', () => {
      const run = { cycle: 2, activeConditions: [] }
      const choiceWithEffect = {
        label: 'Bedrest Total & Minum Obat!',
        text: 'Bedrest Total & Minum Obat!',
        energy: 4,
        joy: 0,
        stress: -2,
        understanding: 0,
        progress: 0,
        specialStatus: 'BUFF/DEBUFF "Masa Pemulihan" (2 Babak): Sedang memulihkan diri.',
      }

      const fb = getCampusEventFeedback(choiceWithEffect, run, 'id')
      expect(fb.interludeText).toBe('⚡ Dilema Kampus: Pilihan "Bedrest Total & Minum Obat!" diambil. Efek Masa Pemulihan telah aktif!')
    })
  })

  // =========================================================================
  // 7. RED 85% CLUTCH BUTTON & BOOKMARK CLIP SSR (PinnedTasksDocket.tsx)
  // =========================================================================
  describe('7. Red 85% Clutch Bookmark Clip SSR', () => {
    it('renders red bg-rose-600 bookmark clip when Tugas Akhir reaches >= 85% (128/150) and hides at 127/150', () => {
      useGameStore.getState().initRun('CHR-01', 42)
      const baseRun = useGameStore.getState().currentRun!
      const ta128: TaskRunState = {
        id: 'TSK-0108',
        name: 'Skripsi Bab Akhir',
        course: 'Skripsi',
        scale: 'Tugas Akhir',
        progress: 128,
        targetProgress: 150,
        targetUnderstanding: 100,
        spawnCycle: 1,
        deadlineCycle: 16,
        deadlinePhase: 'Malam',
        status: 'ACTIVE',
      }
      const run128: ActiveRunState = {
        ...baseRun,
        activeTasks: [ta128],
        pinnedTaskIds: ['TSK-0108'],
      }
      const html128 = cleanHtml(
        renderToString(
          React.createElement(PinnedTasksDocket, {
            run: run128,
            onSelectTaskId: () => {},
            onOpenSidebar: () => {},
            onTurnInTask: () => {},
          })
        )
      )
      expect(html128).toContain('bg-rose-600')
      expect(html128).toContain('85%')

      const run127: ActiveRunState = {
        ...baseRun,
        activeTasks: [{ ...ta128, progress: 127 }],
        pinnedTaskIds: ['TSK-0108'],
      }
      const html127 = cleanHtml(
        renderToString(
          React.createElement(PinnedTasksDocket, {
            run: run127,
            onSelectTaskId: () => {},
            onOpenSidebar: () => {},
            onTurnInTask: () => {},
          })
        )
      )
      expect(html127).not.toContain('bg-rose-600')
    })
  })
})
