// game/src/components/crashRecoveryInteractions.challenger.test.ts
// Empirical verification of AI Crash Recovery and Docket interactions for CHR-10 Rasheed
import { describe, it, expect, beforeEach, vi } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { useGameStore } from '../store/useGameStore'
import { PinnedTasksDocket } from './PinnedTasksDocket'
import { GameplayModals } from './GameplayModals'
import type { ActiveRunState, TaskRunState } from '../data/types'

describe('EMPIRICAL CHALLENGER: AI Crash Recovery & Docket Interactions', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  // -------------------------------------------------------------------------
  // 1. Store Action openSudokuDebug() Implementation
  // -------------------------------------------------------------------------
  it('CRASH-01: openSudokuDebug() opens SudokuDebugModal and queues SUDOKU_DEBUG for CHR-10', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            isAiCatastrophicCrash: true,
            isSudokuDebugOpen: false,
            modalQueue: [],
          }
        : null,
    }))

    // Execute openSudokuDebug
    useGameStore.getState().openSudokuDebug()

    const run = useGameStore.getState().currentRun!
    expect(run.isSudokuDebugOpen).toBe(true)
    expect(run.modalQueue).toContain('SUDOKU_DEBUG')
  })

  it('CRASH-01B: openSudokuDebug() safely no-ops if character is not CHR-10', () => {
    useGameStore.getState().initRun('CHR-01', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            isAiCatastrophicCrash: true,
            isSudokuDebugOpen: false,
            modalQueue: [],
          }
        : null,
    }))

    useGameStore.getState().openSudokuDebug()

    const run = useGameStore.getState().currentRun!
    expect(run.isSudokuDebugOpen).toBe(false)
    expect(run.modalQueue).not.toContain('SUDOKU_DEBUG')
  })

  // -------------------------------------------------------------------------
  // 2. Empty Slot 2 Click Interaction under isAiCatastrophicCrash
  // -------------------------------------------------------------------------
  it('CRASH-02: Clicking empty Slot 2 when isAiCatastrophicCrash is true triggers openSudokuDebug()', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            pinnedTaskIds: [],
            aiSlotTaskId: null,
            isAiCatastrophicCrash: true,
            isSudokuDebugOpen: false,
            modalQueue: [],
          }
        : null,
    }))

    const openSudokuSpy = vi.spyOn(useGameStore.getState(), 'openSudokuDebug')
    const sidebarMock = vi.fn()

    // Instantiate PinnedTasksDocket React element and inspect its slot 0 and slot 1 props
    const element = React.createElement(PinnedTasksDocket, {
      run: useGameStore.getState().currentRun!,
      onSelectTaskId: () => {},
      onOpenSidebar: sidebarMock,
    })

    // Render tree to extract slot elements
    const rendered = (element.type as React.FC<any>)(element.props)
    // Find the slots container (id="tutorial-pin-slots")
    const slotsContainer = rendered.props.children[1]
    const slots = slotsContainer.props.children
    expect(slots.length).toBe(2) // Rasheed has exactly 2 slots

    const emptySlot2 = slots[1] // Slot index 1 (Slot 2 AI)
    expect(emptySlot2.key).toBe('empty-slot-1')

    // Simulate clicking empty Slot 2
    emptySlot2.props.onClick()

    expect(openSudokuSpy).toHaveBeenCalledTimes(1)
    expect(sidebarMock).not.toHaveBeenCalled()

    const updatedRun = useGameStore.getState().currentRun!
    expect(updatedRun.isSudokuDebugOpen).toBe(true)
    expect(updatedRun.modalQueue).toContain('SUDOKU_DEBUG')

    openSudokuSpy.mockRestore()
  })

  it('CRASH-02B: Clicking empty Slot 2 when isAiCatastrophicCrash is false opens sidebar instead', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            pinnedTaskIds: [],
            aiSlotTaskId: null,
            isAiCatastrophicCrash: false,
            isSudokuDebugOpen: false,
            modalQueue: [],
          }
        : null,
    }))

    const openSudokuSpy = vi.spyOn(useGameStore.getState(), 'openSudokuDebug')
    const sidebarMock = vi.fn()

    const element = React.createElement(PinnedTasksDocket, {
      run: useGameStore.getState().currentRun!,
      onSelectTaskId: () => {},
      onOpenSidebar: sidebarMock,
    })

    const rendered = (element.type as React.FC<any>)(element.props)
    const slotsContainer = rendered.props.children[1]
    const slots = slotsContainer.props.children
    const emptySlot2 = slots[1]

    emptySlot2.props.onClick()

    expect(openSudokuSpy).not.toHaveBeenCalled()
    expect(sidebarMock).toHaveBeenCalledTimes(1)

    openSudokuSpy.mockRestore()
  })

  // -------------------------------------------------------------------------
  // 3. Assigned Task Card in Slot 2 Click Interaction under isAiCatastrophicCrash
  // -------------------------------------------------------------------------
  it('CRASH-03: Clicking assigned task card in Slot 2 when isAiCatastrophicCrash is true triggers openSudokuDebug()', () => {
    useGameStore.getState().initRun('CHR-10', 42)

    const mockAiTask: TaskRunState = {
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

    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            activeTasks: [mockAiTask],
            pinnedTaskIds: [],
            aiSlotTaskId: 'TSK-1001',
            isAiCatastrophicCrash: true,
            isSudokuDebugOpen: false,
            modalQueue: [],
          }
        : null,
    }))

    const openSudokuSpy = vi.spyOn(useGameStore.getState(), 'openSudokuDebug')
    const selectTaskMock = vi.fn()

    const element = React.createElement(PinnedTasksDocket, {
      run: useGameStore.getState().currentRun!,
      onSelectTaskId: selectTaskMock,
      onOpenSidebar: () => {},
    })

    const rendered = (element.type as React.FC<any>)(element.props)
    const slotsContainer = rendered.props.children[1]
    const slots = slotsContainer.props.children
    const assignedSlot2Card = slots[1] // motion.div for task TSK-1001

    expect(assignedSlot2Card.key).toBe('TSK-1001')

    // Simulate clicking assigned card in Slot 2
    assignedSlot2Card.props.onClick()

    expect(openSudokuSpy).toHaveBeenCalledTimes(1)
    expect(selectTaskMock).not.toHaveBeenCalled()

    const updatedRun = useGameStore.getState().currentRun!
    expect(updatedRun.isSudokuDebugOpen).toBe(true)
    expect(updatedRun.modalQueue).toContain('SUDOKU_DEBUG')

    openSudokuSpy.mockRestore()
  })

  it('CRASH-03B: Clicking assigned task card in Slot 2 when isAiCatastrophicCrash is false selects task', () => {
    useGameStore.getState().initRun('CHR-10', 42)

    const mockAiTask: TaskRunState = {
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

    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            activeTasks: [mockAiTask],
            pinnedTaskIds: [],
            aiSlotTaskId: 'TSK-1001',
            isAiCatastrophicCrash: false,
            isSudokuDebugOpen: false,
            modalQueue: [],
          }
        : null,
    }))

    const openSudokuSpy = vi.spyOn(useGameStore.getState(), 'openSudokuDebug')
    const selectTaskMock = vi.fn()

    const element = React.createElement(PinnedTasksDocket, {
      run: useGameStore.getState().currentRun!,
      onSelectTaskId: selectTaskMock,
      onOpenSidebar: () => {},
    })

    const rendered = (element.type as React.FC<any>)(element.props)
    const slotsContainer = rendered.props.children[1]
    const slots = slotsContainer.props.children
    const assignedSlot2Card = slots[1]

    assignedSlot2Card.props.onClick()

    expect(openSudokuSpy).not.toHaveBeenCalled()
    // AI Slot is isolated: clicking slot 2 does NOT select task for manual player card execution
    expect(selectTaskMock).not.toHaveBeenCalled()

    openSudokuSpy.mockRestore()
  })

  // -------------------------------------------------------------------------
  // 4. Telemetry Status Pill Click Interaction under isAiCatastrophicCrash
  // -------------------------------------------------------------------------
  it('CRASH-04: Clicking telemetry status pill when isAiCatastrophicCrash is true triggers openSudokuDebug() and stops propagation', () => {
    useGameStore.getState().initRun('CHR-10', 42)

    const mockAiTask: TaskRunState = {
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

    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            activeTasks: [mockAiTask],
            pinnedTaskIds: [],
            aiSlotTaskId: 'TSK-1001',
            isAiCatastrophicCrash: true,
            isSudokuDebugOpen: false,
            modalQueue: [],
          }
        : null,
    }))

    const openSudokuSpy = vi.spyOn(useGameStore.getState(), 'openSudokuDebug')

    const element = React.createElement(PinnedTasksDocket, {
      run: useGameStore.getState().currentRun!,
      onSelectTaskId: () => {},
      onOpenSidebar: () => {},
    })

    const rendered = (element.type as React.FC<any>)(element.props)
    const slotsContainer = rendered.props.children[1]
    const slots = slotsContainer.props.children
    const assignedSlot2Card = slots[1]

    // Find the telemetry pill inside the card children
    const cardChildren = assignedSlot2Card.props.children
    // cardChildren has: [stickyNote, readyClip, topRow, title, telemetryPill, dualObjectives, ...]
    const telemetryPill = cardChildren.find(
      (child: any) => child && child.props && child.props.title && child.props.title.includes('AI Crash!')
    )

    expect(telemetryPill).toBeDefined()
    expect(typeof telemetryPill.props.onClick).toBe('function')

    const stopPropagationMock = vi.fn()
    telemetryPill.props.onClick({ stopPropagation: stopPropagationMock })

    expect(stopPropagationMock).toHaveBeenCalledTimes(1)
    expect(openSudokuSpy).toHaveBeenCalledTimes(1)

    const updatedRun = useGameStore.getState().currentRun!
    expect(updatedRun.isSudokuDebugOpen).toBe(true)
    expect(updatedRun.modalQueue).toContain('SUDOKU_DEBUG')

    openSudokuSpy.mockRestore()
  })

  // -------------------------------------------------------------------------
  // 5. Modal Resolution & Dismissal Resilience
  // -------------------------------------------------------------------------
  it('CRASH-05: resolveSudokuDebug(true) repairs crash, reduces drift risk 50-100%, advances 2 phases, and pops modal', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            cycle: 3,
            phase: 'Siang',
            isAiCatastrophicCrash: true,
            isSudokuDebugOpen: true,
            aiDriftRisk: 75,
            modalQueue: ['SUDOKU_DEBUG'],
          }
        : null,
    }))

    useGameStore.getState().resolveSudokuDebug(true)

    const run = useGameStore.getState().currentRun!
    expect(run.isAiCatastrophicCrash).toBe(false)
    expect(run.isSudokuDebugOpen).toBe(false)
    // Drift is reduced by 50-100% (75 * 0.5 = 37.5 -> max remaining is 38)
    expect(run.aiDriftRisk).toBeLessThanOrEqual(38)
    expect(run.modalQueue).not.toContain('SUDOKU_DEBUG')
    expect(run.cycle).toBe(3)
    expect(run.phase).toBe('Malam') // Advances 2 phases (Siang -> Sore -> Malam)
  })

  it('CRASH-06: resolveSudokuDebug(false) cannot dismiss modal in final revision (must solve sudoku)', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            isAiCatastrophicCrash: false,
            aiDriftRisk: 30,
            isSudokuDebugOpen: false,
            modalQueue: [],
          }
        : null,
    }))

    useGameStore.getState().openSudokuDebug()
    let run = useGameStore.getState().currentRun!
    expect(run.isSudokuDebugOpen).toBe(true)
    expect(run.modalQueue).toContain('SUDOKU_DEBUG')

    // Player attempts to dismiss modal without solving
    useGameStore.getState().resolveSudokuDebug(false)
    run = useGameStore.getState().currentRun!

    // In final revision: cannot close or dismiss, must resolve sudoku
    expect(run.isSudokuDebugOpen).toBe(true)
    expect(run.modalQueue).toContain('SUDOKU_DEBUG')

    const isModalOpenInUI = Boolean(run.isSudokuDebugOpen || run.modalQueue?.includes('SUDOKU_DEBUG'))
    expect(isModalOpenInUI).toBe(true)
  })

  it('CRASH-06B: resolveSudokuDebug(false) cannot dismiss modal when isAiCatastrophicCrash is true or drift >= 100%', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            isAiCatastrophicCrash: true,
            aiDriftRisk: 100,
            isSudokuDebugOpen: true,
            modalQueue: ['SUDOKU_DEBUG'],
          }
        : null,
    }))

    // Player attempts to dismiss during 100% crash
    useGameStore.getState().resolveSudokuDebug(false)
    const run = useGameStore.getState().currentRun!

    // Modal remains open because full crash must be fixed
    expect(run.isSudokuDebugOpen).toBe(true)
    expect(run.modalQueue).toContain('SUDOKU_DEBUG')
  })
})
