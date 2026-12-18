import { beforeEach, describe, expect, it } from 'vitest'
import { SERUNI_TA1_TASK_ID, SERUNI_TA2_TASK_ID } from '../data/constants'
import type { SeruniScoreSlot } from '../data/types'
import { useGameStore } from './useGameStore'

describe('Seruni Store Lifecycle (CHR-13)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null, isTutorialMode: false })
  })

  it('initializes CHR-13 run with 1 starter task, musical notes on hand, and sequential TAs', () => {
    useGameStore.getState().initRun('CHR-13', 2026)
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-13')
    expect(run.stats).toEqual({ energy: 6, joy: 5, stress: 2 })
    expect(run.activeTasks.filter((t) => t.status === 'ACTIVE')).toHaveLength(1)
    expect(run.activeTasks.some((t) => t.id === SERUNI_TA1_TASK_ID)).toBe(true)
    expect(run.activeTasks.some((t) => t.id === SERUNI_TA2_TASK_ID)).toBe(true)

    useGameStore.getState().drawPhaseHand()
    const drawn = useGameStore.getState().currentRun!
    expect(drawn.hand).toHaveLength(3)
    expect(drawn.seruniHandNotes).toHaveLength(3)
  })

  it('grants +1 Energy and +1 Joy when placing a note not yet present in the score', () => {
    useGameStore.getState().initRun('CHR-13', 2026)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            stats: { energy: 5, joy: 4, stress: 2 },
            hand: ['TEK_01', 'TEK_03', 'TEK_04'],
            seruniHandNotes: ['Do', 'Re', 'Mi'],
            seruniScoreSlots: [{ note: 'La', isDiscordant: false }],
            seruniIsScoreReady: false,
          }
        : null,
    }))
    const before = useGameStore.getState().currentRun!
    // Play TEK_01 (Pomodoro: 0 net cost or -1? Let's pick 'TEK_01' and inspect expected net energy/joy vs baseline with note already present)
    useGameStore.getState().executePlayCard('TEK_01', before.selectedTaskId ?? undefined, 0)
    const afterUnique = useGameStore.getState().currentRun!

    // Compare against playing exact same seed/card when 'Do' is ALREADY in seruniScoreSlots
    useGameStore.getState().initRun('CHR-13', 2026)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            stats: { energy: 5, joy: 4, stress: 2 },
            hand: ['TEK_01', 'TEK_03', 'TEK_04'],
            seruniHandNotes: ['Do', 'Re', 'Mi'],
            seruniScoreSlots: [{ note: 'Do', isDiscordant: false }],
            seruniIsScoreReady: false,
          }
        : null,
    }))
    const beforeDup = useGameStore.getState().currentRun!
    useGameStore.getState().executePlayCard('TEK_01', beforeDup.selectedTaskId ?? undefined, 0)
    const afterDup = useGameStore.getState().currentRun!

    expect(afterUnique.seruniSarasvatiStacks).toBe(1) // +1 stack from playing a note
    expect(afterUnique.stats.energy - afterDup.stats.energy).toBe(1)
    expect(afterUnique.stats.joy - afterDup.stats.joy).toBe(1)
  })

  it('keeps LectureSlot open for free (0 Energy/0 Stress) and preserves 7/7 score when attending class', () => {
    useGameStore.getState().initRun('CHR-13', 2026)
    const fullSlots: SeruniScoreSlot[] = Array.from({ length: 7 }, () => ({
      note: 'Do',
      isDiscordant: false,
    }))
    // Cycle 5 Pagi has a playable lecture: Komposisi & Orkestrasi Modern
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            cycle: 5,
            phase: 'Pagi',
            seruniScoreSlots: fullSlots,
            seruniIsScoreReady: true,
          }
        : null,
    }))
    useGameStore.getState().drawPhaseHand()
    const beforeAttend = useGameStore.getState().currentRun!
    expect(beforeAttend.lectureActive).toBe(true)

    useGameStore.getState().handleLectureAction(true)
    const afterAttend = useGameStore.getState().currentRun!
    expect(afterAttend.lectureActive).toBe(false)
    expect(afterAttend.courseUnderstanding['Komposisi & Orkestrasi Modern']).toBeGreaterThanOrEqual(20)
    expect(afterAttend.stats).toEqual({ energy: 6, joy: 5, stress: 2 })
    expect(afterAttend.seruniIsScoreReady).toBe(true)
    expect(afterAttend.seruniScoreSlots).toHaveLength(7)
  })

  it('immediately triggers Ledakan Partitur (7->1 cascade) when playing the 7th note at 6/7, activates fatigue, and unlocks TA-2 requirement', () => {
    useGameStore.getState().initRun('CHR-13', 2026)
    const sixSlots: SeruniScoreSlot[] = [
      { note: 'Do', isDiscordant: false },
      { note: 'Do', isDiscordant: false },
      { note: 'Sol', isDiscordant: false },
      { note: 'Sol', isDiscordant: false },
      { note: 'La', isDiscordant: false },
      { note: 'Re', isDiscordant: false },
    ]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            stats: { energy: 8, joy: 4, stress: 3 },
            hand: ['TEK_01', 'TEK_03', 'TEK_04'],
            seruniScoreSlots: sixSlots,
            seruniIsScoreReady: false,
            seruniHandNotes: ['Mi', null, 'Fa'],
          }
        : null,
    }))
    const runBefore = useGameStore.getState().currentRun!
    // Playing a no-note card (index 1) keeps slots at 6/7 without exploding
    useGameStore.getState().executePlayCard(runBefore.hand[1], runBefore.selectedTaskId ?? undefined, 1)
    const afterNoNote = useGameStore.getState().currentRun!
    expect(afterNoNote.seruniScoreSlots).toHaveLength(6)
    expect(afterNoNote.seruniScoreExplosionsCount ?? 0).toBe(0)

    // Playing a card WITH a note (7th note 'Mi') at 6/7 immediately activates Ledakan Partitur!
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            stats: { energy: 8, joy: 4, stress: 3 },
            hand: ['TEK_01', 'TEK_03', 'TEK_04'],
            seruniScoreSlots: sixSlots,
            seruniIsScoreReady: false,
            seruniHandNotes: ['Mi', 'Do', 'Fa'],
            seruniSarasvatiStacks: 6,
          }
        : null,
    }))
    const before7th = useGameStore.getState().currentRun!
    const seventhCardId = before7th.hand[0]
    useGameStore.getState().executePlayCard(seventhCardId, before7th.selectedTaskId ?? undefined, 0)

    const runAfter = useGameStore.getState().currentRun!
    expect(runAfter.seruniScoreSlots).toEqual([])
    expect(runAfter.seruniIsScoreReady).toBe(false)
    expect(runAfter.seruniScoreExplosionsCount).toBe(1)
    expect(runAfter.seruniSarasvatiStacks).toBe(10) // 6 existing + 1 (7th note) + 3 (activation bonus) = 10!
    expect(runAfter.seruniOverchargeJoy).toBe(10)
    expect(runAfter.seruniPostConcertFatigueTurns).toBe(4)
    expect(runAfter.hand).toHaveLength(2) // Post-concert fatigue hand size -1!
    expect(runAfter.seruniLastExplosion?.triggeredNotes).toEqual(['Do', 'Do', 'Sol', 'Sol', 'La', 'Re', 'Mi'])
    // Staggered float alerts ordered 7 -> 1
    const numberedAlerts = (runAfter.pendingFloatingAlerts ?? []).filter((a) => /#[1-7]\s/.test(a.text))
    expect(numberedAlerts).toHaveLength(7)
    expect(numberedAlerts[0].text).toContain('#7 Mi')
    expect(numberedAlerts[6].text).toContain('#1 Do')
    expect(numberedAlerts[0].staggerMs).toBeLessThan(numberedAlerts[6].staggerMs!)
    const ta2 = runAfter.activeTasks.find((t) => t.id === SERUNI_TA2_TASK_ID)
    expect(ta2?.isScoreExplosionMet).toBe(true)
  })

  it('triggers Nada Hangus when resting while score 7/7 is ready', () => {
    useGameStore.getState().initRun('CHR-13', 2026)
    const fullSlots: SeruniScoreSlot[] = Array.from({ length: 7 }, () => ({
      note: 'Fa',
      isDiscordant: false,
    }))
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            stats: { energy: 5, joy: 8, stress: 2 },
            seruniOverchargeJoy: 3,
            seruniScoreSlots: fullSlots,
            seruniIsScoreReady: true,
          }
        : null,
    }))
    useGameStore.getState().executeQuickRest()
    const run = useGameStore.getState().currentRun!
    expect(run.seruniIsScoreReady).toBe(false)
    expect(run.seruniScoreSlots).toHaveLength(3)
    expect(run.seruniOverchargeJoy).toBe(0) // 3 absorbed from -5 Joy penalty
  })

  it('triggers END_10 Game Over if TA-1 is incomplete after Day 12 Malam', () => {
    useGameStore.getState().initRun('CHR-13', 2026)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            cycle: 12,
            phase: 'Malam',
            activeTasks: s.currentRun.activeTasks.map((t) =>
              t.id === SERUNI_TA1_TASK_ID ? { ...t, status: 'ACTIVE', remainingBabak: 1 } : t
            ),
          }
        : null,
    }))
    useGameStore.getState().advancePhase()
    const ended = useGameStore.getState().currentRun!
    expect(ended.gameState).toBe('STATE_GAME_OVER')
    expect(ended.finalEndingId).toBe('END_10')
  })
})
