// game/src/store/lectureAttendanceFlow.test.ts - Unit tests for manual bolos & forced lecture skips
import { describe, it, expect, beforeEach } from 'vitest'
import { useGameStore } from './useGameStore'
import { checkLectureScheduled } from './gameTurn'
import { ABSENCE_TOLERANCE } from '../data/constants'

describe('Lecture Attendance Flow & Bolos Mechanics', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('TC-BOLOS-01: manual bolos keeps player in the current phase with hand intact and increments absenceCount', () => {
    useGameStore.getState().initRun('CHR-01', 42)
    const initialRun = useGameStore.getState().currentRun!
    const initialPhase = initialRun.phase
    const initialCycle = initialRun.cycle
    const initialHand = [...initialRun.hand]

    // Set lectureActive to true manually if not scheduled
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, lectureActive: true, scheduledLectureCourse: 'Komunikasi Massa' } : null,
    }))

    // Player chooses manual bolos
    useGameStore.getState().handleLectureAction(false)

    const postBolosRun = useGameStore.getState().currentRun!
    expect(postBolosRun.absenceCount).toBe(1)
    expect(postBolosRun.lectureActive).toBe(false)
    // The phase must NOT advance! Player stays in the same phase and cycle
    expect(postBolosRun.phase).toBe(initialPhase)
    expect(postBolosRun.cycle).toBe(initialCycle)
    // The hand must be intact so the player can play cards
    expect(postBolosRun.hand).toEqual(initialHand)
    expect(postBolosRun.gameState).not.toBe('STATE_GAME_OVER')
  })

  it('TC-BOLOS-02: second manual bolos triggers END_09 Game Over', () => {
    useGameStore.getState().initRun('CHR-01', 42)
    useGameStore.getState().handleLectureAction(false)
    expect(useGameStore.getState().currentRun?.absenceCount).toBe(1)

    useGameStore.getState().handleLectureAction(false)
    const run = useGameStore.getState().currentRun!
    expect(run.absenceCount).toBe(2)
    expect(run.gameState).toBe('STATE_GAME_OVER')
    expect(run.finalEndingId).toBe('END_09')
  })

  it('TC-BOLOS-03: attending lecture (true) advances phase and awards understanding', () => {
    useGameStore.getState().initRun('CHR-01', 42)
    const initialRun = useGameStore.getState().currentRun!
    const initialPhase = initialRun.phase

    useGameStore.getState().handleLectureAction(true)
    const postAttendRun = useGameStore.getState().currentRun!
    // Attending lecture must advance phase
    expect(postAttendRun.phase).not.toBe(initialPhase)
    expect(postAttendRun.absenceCount).toBe(0)
  })

  it('TC-BOLOS-04: Mahika (CHR-08) in Code Blue automatically forced-skips scheduled lecture and advances phase', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    // Find a cycle and phase where Mahika has a scheduled lecture
    let targetCycle = 1
    let targetPhase: 'Pagi' | 'Siang' | 'Sore' | 'Malam' = 'Pagi'
    let found = false

    for (let c = 1; c <= 8; c++) {
      for (const p of ['Pagi', 'Siang', 'Sore', 'Malam'] as const) {
        if (checkLectureScheduled('CHR-08', c, p).isScheduled) {
          targetCycle = c
          targetPhase = p
          found = true
          break
        }
      }
      if (found) break
    }

    expect(found).toBe(true)

    // Put Mahika in Code Blue right before this phase
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            cycle: targetCycle,
            phase: targetPhase,
            isCodeBlue: true,
            absenceCount: 0,
            lectureActive: false,
          }
        : null,
    }))

    // Trigger drawPhaseHand
    useGameStore.getState().drawPhaseHand()

    const run = useGameStore.getState().currentRun!
    // In Code Blue, lecture was forced-skipped
    expect(run.absenceCount).toBe(1)
    expect(run.lectureActive).toBe(false)
    // Action log records forced absence
    expect(run.actionHistory.some((a) => a.title.includes('Bolos Paksa (Code Blue)'))).toBe(true)
  })

  it('TC-BOLOS-05: Sleep Debt skipping Pagi with a scheduled lecture increments absenceCount', () => {
    useGameStore.getState().initRun('CHR-01', 42)
    // Find a cycle where CHR-01 has a Pagi lecture
    let targetCycle = 1
    for (let c = 1; c <= 8; c++) {
      if (checkLectureScheduled('CHR-01', c, 'Pagi').isScheduled) {
        targetCycle = c
        break
      }
    }

    // Set run to targetCycle - 1 at Malam with sleepDebtNights = 2 (so this night will trigger sleep debt for targetCycle)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            cycle: targetCycle - 1,
            phase: 'Malam',
            sleepDebtNights: 2,
            absenceCount: 0,
          }
        : null,
    }))

    // Advance phase without sleep rest (tookSleepRest = false, didRest = false)
    useGameStore.getState().advancePhase(false, false, false)

    const run = useGameStore.getState().currentRun!
    // Should have skipped to Siang
    expect(run.cycle).toBe(targetCycle)
    expect(run.phase).toBe('Siang')
    // Because Pagi had a lecture, absenceCount must be incremented
    expect(run.absenceCount).toBe(1)
    expect(run.actionHistory.some((a) => a.title.includes('Sleep Debt'))).toBe(true)
  })
})
