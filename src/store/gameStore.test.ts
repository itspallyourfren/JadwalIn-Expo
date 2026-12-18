import { beforeEach, describe, expect, it } from 'vitest'
import type { TechniqueId } from '../data/types'
import { useGameStore } from './useGameStore'

describe('useGameStore state machine', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('initRun initializes character and draws initial hand', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const run = useGameStore.getState().currentRun
    expect(run).not.toBeNull()
    expect(run?.characterId).toBe('CHR-01')
    expect(run?.cycle).toBe(1)
    expect(run?.phase).toBe('Pagi')
    expect(run?.hand.length).toBe(3)
    expect(run?.stats.energy).toBe(9)
  })

  it('rerollHandAction consumes 1 reroll and exchanges hand', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    expect(useGameStore.getState().currentRun?.rerollsLeft).toBe(2)

    useGameStore.getState().rerollHandAction()
    const run = useGameStore.getState().currentRun
    expect(run?.rerollsLeft).toBe(1)
    expect(run?.hand.length).toBe(3)
  })

  it('executeQuickRest rolls RNG rest and advances phase automatically', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    expect(useGameStore.getState().currentRun?.phase).toBe('Pagi')

    useGameStore.getState().executeQuickRest()
    const run = useGameStore.getState().currentRun
    expect(run?.lastRestResult).not.toBeNull()
    expect(run?.lastRestResult?.name).toBeDefined()
    expect(run?.lastRestResult?.description).toBeDefined()

    // Verify rich REST action log entry
    const restLog = run?.actionHistory[0]
    expect(restLog?.type).toBe('REST')
    expect(restLog?.deltaStats).toBeDefined()

    // Verify clearLastRestResult dismisses outcome
    useGameStore.getState().clearLastRestResult()
    expect(useGameStore.getState().currentRun?.lastRestResult).toBeNull()

    // Phase advances from Pagi to Siang
    expect(run?.phase).toBe('Siang')
  })

  it('executePlayCard applies card effects and advances phase automatically with rich log', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const initialCard = useGameStore.getState().currentRun?.hand[0]
    expect(initialCard).toBeDefined()
    expect(useGameStore.getState().currentRun?.phase).toBe('Pagi')

    if (initialCard) {
      useGameStore.getState().executePlayCard(initialCard)
      const run = useGameStore.getState().currentRun
      expect(run?.phase).toBe('Siang')
      const cardLog = run?.actionHistory[0]
      expect(cardLog?.type).toBe('CARD')
      expect(cardLog?.deltaStats).toBeDefined()
      expect(cardLog?.deltaProgress || cardLog?.deltaUnderstanding || cardLog?.specialEffects).toBeDefined()
    }
  })

  it('advancePhase progresses Pagi -> Siang -> Sore -> Malam -> Pagi (Cycle + 1)', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    expect(useGameStore.getState().currentRun?.phase).toBe('Pagi')

    useGameStore.getState().advancePhase()
    expect(useGameStore.getState().currentRun?.phase).toBe('Siang')

    useGameStore.getState().advancePhase()
    expect(useGameStore.getState().currentRun?.phase).toBe('Sore')

    useGameStore.getState().advancePhase()
    expect(useGameStore.getState().currentRun?.phase).toBe('Malam')

    useGameStore.getState().advancePhase()
    expect(useGameStore.getState().currentRun?.phase).toBe('Pagi')
    expect(useGameStore.getState().currentRun?.cycle).toBe(2)
  })

  it('pinning and tasking: active target is always pinned', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const run = useGameStore.getState().currentRun!
    const activeTaskId = run.selectedTaskId!

    // Initially, selectedTaskId should be in pinnedTaskIds
    expect(activeTaskId).not.toBeNull()
    expect(run.pinnedTaskIds).toContain(activeTaskId)

    // Unpin the task
    useGameStore.getState().unpinTask(activeTaskId)
    expect(useGameStore.getState().currentRun!.pinnedTaskIds).not.toContain(activeTaskId)

    // Selecting an unpinned active task MUST auto-pin it
    useGameStore.getState().setSelectedTaskId(activeTaskId)
    const updatedRun = useGameStore.getState().currentRun!
    expect(updatedRun.selectedTaskId).toBe(activeTaskId)
    expect(updatedRun.pinnedTaskIds).toContain(activeTaskId)
  })

  it('unpinTask removes task and switches active target if active task is unpinned', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const run = useGameStore.getState().currentRun!
    const currentActiveId = run.selectedTaskId!
    expect(run.pinnedTaskIds).toContain(currentActiveId)

    // Unpin the currently active task
    useGameStore.getState().unpinTask(currentActiveId)
    const afterUnpin = useGameStore.getState().currentRun!
    expect(afterUnpin.pinnedTaskIds).not.toContain(currentActiveId)
    // Active target must switch to another pinned task
    expect(afterUnpin.selectedTaskId).not.toBe(currentActiveId)
    if ((afterUnpin.pinnedTaskIds?.length ?? 0) > 0) {
      expect(afterUnpin.selectedTaskId).toBe(afterUnpin.pinnedTaskIds![0])
    }

    // Unpin all remaining tasks
    for (const pid of [...(afterUnpin.pinnedTaskIds ?? [])]) {
      useGameStore.getState().unpinTask(pid)
    }
    const emptyRun = useGameStore.getState().currentRun!
    expect(emptyRun.pinnedTaskIds).toEqual([])
    expect(emptyRun.selectedTaskId).toBeNull()
  })

  it('swapPinnedSlot replaces specific slot and makes new task the active target', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    // Enable second task as ACTIVE for testing swap
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            activeTasks: s.currentRun.activeTasks.map((t, idx) => (idx === 1 ? { ...t, status: 'ACTIVE' as const } : t)),
          }
        : null,
    }))
    const run = useGameStore.getState().currentRun!
    const secondActiveTask = run.activeTasks[1]

    useGameStore.getState().swapPinnedSlot(1, secondActiveTask.id)
    const swappedRun = useGameStore.getState().currentRun!
    expect(swappedRun.pinnedTaskIds![1]).toBe(secondActiveTask.id)
    expect(swappedRun.selectedTaskId).toBe(secondActiveTask.id)
  })

  it('unavailable tasks (DROPPED, COMPLETED, EXPIRED) cannot be pinned or selected', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const run = useGameStore.getState().currentRun!
    const targetTask = run.activeTasks.find((t) => t.status === 'ACTIVE')!

    // Drop the active task
    useGameStore.getState().dropTask(targetTask.id)
    const afterDrop = useGameStore.getState().currentRun!
    const droppedTask = afterDrop.activeTasks.find((t) => t.id === targetTask.id)!
    expect(droppedTask.status).toBe('DROPPED')
    expect(afterDrop.pinnedTaskIds).not.toContain(droppedTask.id)
    expect(afterDrop.selectedTaskId).not.toBe(droppedTask.id)

    // Attempting to pin a dropped task must fail
    const pinResult = useGameStore.getState().pinTask(droppedTask.id)
    expect(pinResult).toBe(false)
    expect(useGameStore.getState().currentRun!.pinnedTaskIds).not.toContain(droppedTask.id)

    // Attempting to select a dropped task must not set it as selected
    useGameStore.getState().setSelectedTaskId(droppedTask.id)
    expect(useGameStore.getState().currentRun!.selectedTaskId).not.toBe(droppedTask.id)
  })

  it('queued tasks cannot be pinned or selected before their cycle arrives', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const run = useGameStore.getState().currentRun!

    // Find a queued task
    const queuedTask = run.activeTasks.find((t) => t.status === 'QUEUED')!
    expect(queuedTask).toBeDefined()

    // Attempting to pin queued task must return false
    const pinSuccess = useGameStore.getState().pinTask(queuedTask.id)
    expect(pinSuccess).toBe(false)
    expect(useGameStore.getState().currentRun!.pinnedTaskIds).not.toContain(queuedTask.id)

    // Attempting to select queued task must be ignored
    useGameStore.getState().setSelectedTaskId(queuedTask.id)
    expect(useGameStore.getState().currentRun!.selectedTaskId).not.toBe(queuedTask.id)
  })

  it('playing TEK_25 Matriks Eisenhower adds buff_eisenhower condition to run', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, hand: ['TEK_25'] } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_25')
    const run = useGameStore.getState().currentRun!
    expect(run.activeConditions.some((c) => c.key === 'buff_eisenhower')).toBe(true)
  })

  it('playing TEK_26 Structured Procrastination applies progress bonus to other active task', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const run = useGameStore.getState().currentRun!
    // Make sure we have at least 2 active tasks
    const activeTasks = run.activeTasks.map((t, idx) => (idx < 2 ? { ...t, status: 'ACTIVE' as const } : t))
    const secondTask = activeTasks[1]
    const initialProgress = secondTask.progress

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, activeTasks, selectedTaskId: activeTasks[0].id, hand: ['TEK_26'] } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_26')
    const afterRun = useGameStore.getState().currentRun!
    const updatedSecondTask = afterRun.activeTasks.find((t) => t.id === secondTask.id)!
    expect(updatedSecondTask.progress).toBeGreaterThan(initialProgress)
  })

  it('advancePhase with skipPhase=true at Malam advances to Siang next cycle with step=2 countdown', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, cycle: 1, phase: 'Malam' } : null,
    }))
    const initialRemaining = useGameStore.getState().currentRun!.activeTasks[0].remainingBabak
    useGameStore.getState().advancePhase(false, true)
    const run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(2)
    expect(run.phase).toBe('Siang')
    expect(run.activeTasks[0].remainingBabak).toBe(initialRemaining - 2)
  })

  it('turnInTask completes ready task, snapshots values, and freezes them', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const task = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [task.course]: 30 },
        activeTasks: s.currentRun.activeTasks.map((t) => t.id === task.id ? { ...t, progress: t.targetProgress } : t),
      } : null,
    }))
    useGameStore.getState().turnInTask(task.id)
    const run = useGameStore.getState().currentRun!
    const submittedTask = run.activeTasks.find((t) => t.id === task.id)!
    expect(submittedTask.status).toBe('COMPLETED')
    expect(submittedTask.submittedProgress).toBe(task.targetProgress)
    expect(submittedTask.submittedUnderstanding).toBe(30)
    expect(submittedTask.isSubmittedInvalid).toBe(false)

    // Increase course understanding in pool later
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [task.course]: 80 },
      } : null,
    }))
    const runAfter = useGameStore.getState().currentRun!
    const taskAfter = runAfter.activeTasks.find((t) => t.id === task.id)!
    expect(taskAfter.submittedUnderstanding).toBe(30)
  })

  it('turnInTask on incomplete task marks DROPPED as invalid submission', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const task = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) => t.id === task.id ? { ...t, progress: 5 } : t),
      } : null,
    }))
    useGameStore.getState().turnInTask(task.id)
    const run = useGameStore.getState().currentRun!
    const droppedTask = run.activeTasks.find((t) => t.id === task.id)!
    expect(droppedTask.status).toBe('DROPPED')
    expect(droppedTask.isSubmittedInvalid).toBe(true)
    expect(droppedTask.submittedProgress).toBe(5)
  })

  it('executeQuickRest consumes buff_135_rule after applying doubled recovery', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeConditions: [{ key: 'buff_135_rule', name: '1-3-5 Rest 2x', durationTurns: 2 }],
      } : null,
    }))
    useGameStore.getState().executeQuickRest()
    const run = useGameStore.getState().currentRun!
    expect(run.activeConditions.some((c) => c.key === 'buff_135_rule')).toBe(false)
  })

  it('playing TEK_02 replaces pinned parent task ID with chunked subtasks', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const parentTask = useGameStore.getState().currentRun!.activeTasks.find((t) => t.scale !== 'Tugas Akhir')!
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        pinnedTaskIds: [parentTask.id],
        selectedTaskId: parentTask.id,
        hand: ['TEK_02'],
      } : null,
    }))
    useGameStore.getState().executePlayCard('TEK_02', parentTask.id)
    const run = useGameStore.getState().currentRun!
    expect(run.pinnedTaskIds).not.toContain(parentTask.id)
    expect(run.pinnedTaskIds?.some((id) => id.startsWith(parentTask.id))).toBe(true)
  })

  it('handleLectureAction applies -1 energy discount, +6 progress, and consumes buff_ivy_lee in Pagi', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const targetTask = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Pagi',
        selectedTaskId: targetTask.id,
        stats: { energy: 5, joy: 5, stress: 2 },
        activeConditions: [{ key: 'buff_ivy_lee', name: 'Ivy Lee', durationTurns: 2 }],
      } : null,
    }))
    useGameStore.getState().handleLectureAction(true)
    const run = useGameStore.getState().currentRun!
    const updatedTask = run.activeTasks.find((t) => t.id === targetTask.id)!
    expect(run.stats.energy).toBe(3)
    expect(updatedTask.progress).toBe(targetTask.progress + 6)
    expect(run.activeConditions.some((c) => c.key === 'buff_ivy_lee')).toBe(false)
    expect(run.pendingFloatingAlerts?.some((a) => a.text.includes('Ivy Lee'))).toBe(true)
  })

  it('resolveCampusEvent modifies stats and task progress according to choice and clamps', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const task = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        selectedTaskId: task.id,
        stats: { energy: 5, joy: 5, stress: 5 },
      } : null,
    }))

    useGameStore.getState().resolveCampusEvent(
      { label: 'Kerjakan', energy: -2, joy: 1, stress: -1, understanding: 10, progress: 15, targetScope: 'Acak (Semua Tugas Aktif)', specialStatus: 'Tidak Ada' },
      'Tes Event'
    )

    const run = useGameStore.getState().currentRun!
    expect(run.stats.energy).toBe(3)
    expect(run.stats.joy).toBe(6)
    expect(run.stats.stress).toBe(4)
    const updatedTask = run.activeTasks.find((t) => t.id === task.id)!
    expect(updatedTask.progress).toBe(15)
    expect(run.gameState).toBe('STATE_ACTION_SELECT')
  })

  it('playing TEK_06 drops progress gain to +1 when task progress is at least 85%', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const task = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) => t.id === task.id ? { ...t, progress: 85, targetProgress: 100 } : t),
        selectedTaskId: task.id, hand: ['TEK_06'], stats: { energy: 8, joy: 5, stress: 5 },
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_06', task.id)
    const run = useGameStore.getState().currentRun!
    const updatedTask = run.activeTasks.find((t) => t.id === task.id)!
    expect(updatedTask.progress).toBe(86)
    expect(run.stats.stress).toBe(9)
  })

  it('TEK_06 can only be played once per chapter (deferred until next chapter Pagi, not exhausted)', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const task = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 2,
        phase: 'Siang',
        deck: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04', 'TEK_05', 'TEK_06', 'TEK_07'],
        hand: ['TEK_06', 'TEK_01', 'TEK_02'],
        drawPile: ['TEK_03', 'TEK_04'],
        discardPile: ['TEK_05', 'TEK_07'],
        exhaustPile: [],
        deferredReturnCards: [],
        selectedTaskId: task.id,
        stats: { energy: 8, joy: 5, stress: 2 },
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_06', task.id)
    let run = useGameStore.getState().currentRun!
    expect(run.exhaustPile).not.toContain('TEK_06')
    expect(run.discardPile).not.toContain('TEK_06')
    expect(run.deferredReturnCards).toEqual([
      { techniqueId: 'TEK_06', returnAtCycle: 5, returnAtPhase: 'Pagi' },
    ])

    // Still in Chapter 1 (Cycle 3 Pagi): TEK_06 must NOT return or be drawn
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, cycle: 3, phase: 'Pagi' } : null,
    }))
    useGameStore.getState().drawPhaseHand()
    run = useGameStore.getState().currentRun!
    expect(run.hand).not.toContain('TEK_06')
    expect(run.discardPile).not.toContain('TEK_06')
    expect(run.drawPile).not.toContain('TEK_06')

    // Chapter 2 starts (Cycle 5 Pagi): TEK_06 returns to circulation
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, cycle: 5, phase: 'Pagi', drawPile: [], discardPile: [] } : null,
    }))
    useGameStore.getState().drawPhaseHand()
    run = useGameStore.getState().currentRun!
    expect(run.deferredReturnCards).toEqual([])
    expect([...run.hand, ...run.drawPile, ...run.discardPile]).toContain('TEK_06')
  })

  it('TEK_23, TEK_33, and TEK_53 also enforce once-per-chapter deferral until next chapter', () => {
    for (const cardId of ['TEK_23', 'TEK_33', 'TEK_53'] as const) {
      useGameStore.getState().initRun('CHR-04', 1234)
      const task = useGameStore.getState().currentRun!.activeTasks[0]
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          cycle: 6,
          phase: 'Siang',
          hand: [cardId, 'TEK_01', 'TEK_02'],
          drawPile: ['TEK_03'],
          discardPile: ['TEK_04'],
          exhaustPile: [],
          deferredReturnCards: [],
          selectedTaskId: task.id,
          stats: { energy: 8, joy: 5, stress: 4 },
        } : null,
      }))
      useGameStore.getState().executePlayCard(cardId, task.id)
      const run = useGameStore.getState().currentRun!
      expect(run.discardPile).not.toContain(cardId)
      expect(run.exhaustPile).not.toContain(cardId)
      expect(run.deferredReturnCards).toEqual([
        { techniqueId: cardId, returnAtCycle: 9, returnAtPhase: 'Pagi' },
      ])
    }
  })

  it('decrementTasksCountdown auto-completes task if progress meets target when countdown hits 0', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const task = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === task.id ? { ...t, progress: 100, targetProgress: 100, remainingBabak: 1 } : t
        ),
      } : null,
    }))

    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!
    const updatedTask = run.activeTasks.find((t) => t.id === task.id)!
    expect(updatedTask.status).toBe('COMPLETED')
    expect(updatedTask.submittedProgress).toBe(100)
  })

  it('handleLectureAction maintains stress lock at 9 when buff_premortem is active', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Pagi',
        stats: { energy: 5, joy: 5, stress: 9 },
        activeConditions: [{ key: 'buff_premortem', name: 'Premortem', durationTurns: 3 }],
      } : null,
    }))

    useGameStore.getState().handleLectureAction(true)
    const run = useGameStore.getState().currentRun!
    expect(run.stats.stress).toBe(9)
  })

  it('drawPhaseHand preserves total card count when TEK_05 is injected via seinfeld streak', () => {
    useGameStore.getState().initRun('CHR-01', 1234)

    // Force TEK_05 to NOT be in hand, but present in drawPile
    useGameStore.setState((s) => {
      if (!s.currentRun) return s
      const handWithout05 = s.currentRun.hand.filter((id) => id !== 'TEK_05')
      const drawWith05: TechniqueId[] = s.currentRun.drawPile.includes('TEK_05')
        ? s.currentRun.drawPile
        : ['TEK_05', ...s.currentRun.drawPile]
      return {
        currentRun: {
          ...s.currentRun,
          hand: handWithout05,
          drawPile: drawWith05,
          activeConditions: [{ key: 'seinfeld_streak', name: 'Seinfeld Streak x1', durationTurns: 2 }],
        },
      }
    })

    const runBefore = useGameStore.getState().currentRun!
    const totalCardsBefore = runBefore.hand.length + runBefore.drawPile.length + runBefore.discardPile.length

    useGameStore.getState().drawPhaseHand()
    const runAfter = useGameStore.getState().currentRun!
    const totalCardsAfter = runAfter.hand.length + runAfter.drawPile.length + runAfter.discardPile.length
    expect(runAfter.hand).toContain('TEK_05')
    expect(totalCardsAfter).toBe(totalCardsBefore)

    // Reroll should also preserve Seinfeld in hand if streak is active
    useGameStore.setState((s) => {
      if (!s.currentRun) return {}
      return {
        currentRun: {
          ...s.currentRun,
          rerollsLeft: 2,
        },
      }
    })
    useGameStore.getState().rerollHandAction()
    const runAfterReroll = useGameStore.getState().currentRun!
    expect(runAfterReroll.hand).toContain('TEK_05')
  })

  it('advancePhase triggers END_07 when stress >= 10 for 3 consecutive babak during daytime', () => {
    useGameStore.getState().initRun('CHR-01', 5555)
    // 3 consecutive babak with stress >= 10 triggers END_07
    for (let i = 1; i <= 3; i++) {
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? { ...s.currentRun, stats: { ...s.currentRun.stats, stress: 10 } } : null,
      }))
      useGameStore.getState().advancePhase()
      const cur = useGameStore.getState().currentRun!
      if (i < 3) expect(cur.burnoutStreak).toBe(i)
      else {
        expect(cur.gameState).toBe('STATE_GAME_OVER')
        expect(cur.finalEndingId).toBe('END_07')
      }
    }
  })

  it('advancePhase triggers END_08 when joy == 0 for 4 consecutive babak', () => {
    useGameStore.getState().initRun('CHR-01', 7777)
    // 4 consecutive babak with joy == 0 triggers END_08
    for (let i = 1; i <= 4; i++) {
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? { ...s.currentRun, stats: { ...s.currentRun.stats, joy: 0 } } : null,
      }))
      useGameStore.getState().advancePhase()
      const cur = useGameStore.getState().currentRun!
      if (i < 4) expect(cur.apathyStreak).toBe(i)
      else {
        expect(cur.gameState).toBe('STATE_GAME_OVER')
        expect(cur.finalEndingId).toBe('END_08')
      }
    }
  })

  it('automatically unpins task when deadline reaches 0 and task expires or completes', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const task = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.getState().pinTask(task.id)
    useGameStore.getState().setSelectedTaskId(task.id)
    expect(useGameStore.getState().currentRun!.pinnedTaskIds).toContain(task.id)

    // Set countdown to 1 so next phase advance triggers expiration
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === task.id ? { ...t, remainingBabak: 1, progress: 10 } : t
        ),
      } : null,
    }))

    useGameStore.getState().advancePhase()
    const runAfter = useGameStore.getState().currentRun!
    const expiredTask = runAfter.activeTasks.find((t) => t.id === task.id)!
    expect(expiredTask.status).toBe('EXPIRED')
    expect(runAfter.pinnedTaskIds).not.toContain(task.id)
    expect(runAfter.selectedTaskId).not.toBe(task.id)
  })

  it('triggers STATE_CHAPTER_TRANSITION when crossing from cycle 4 Malam to cycle 5 Pagi', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 4,
        phase: 'Malam',
        gameState: 'STATE_ACTION_SELECT',
      } : null,
    }))
    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(5)
    expect(run.phase).toBe('Pagi')
    expect(run.gameState).toBe('STATE_CHAPTER_TRANSITION')
    expect(run.activeStoryId).toBeTruthy()
    expect(run.activeStoryId).toContain('STR_CH1_01_')

    useGameStore.getState().dismissStoryAction()
    const runAfter = useGameStore.getState().currentRun!
    expect(runAfter.gameState).toBe('STATE_ACTION_SELECT')
    expect(runAfter.activeStoryId).toBeNull()
  })

  it('triggers STATE_CHAPTER_TRANSITION for expert characters Rasheed and Nindya with valid storyId', () => {
    // Rasheed CHR-10
    useGameStore.getState().initRun('CHR-10', 9999)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 4,
        phase: 'Malam',
        gameState: 'STATE_ACTION_SELECT',
      } : null,
    }))
    useGameStore.getState().advancePhase()
    const rasheedRun = useGameStore.getState().currentRun!
    expect(rasheedRun.cycle).toBe(5)
    expect(rasheedRun.phase).toBe('Pagi')
    expect(rasheedRun.gameState).toBe('STATE_CHAPTER_TRANSITION')
    expect(rasheedRun.activeStoryId).toBeTruthy()
    expect(rasheedRun.activeStoryId).toContain('STR_CH1_10_')

    // Nindya CHR-11
    useGameStore.getState().initRun('CHR-11', 8888)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 4,
        phase: 'Malam',
        gameState: 'STATE_ACTION_SELECT',
      } : null,
    }))
    useGameStore.getState().advancePhase()
    const nindyaRun = useGameStore.getState().currentRun!
    expect(nindyaRun.cycle).toBe(5)
    expect(nindyaRun.phase).toBe('Pagi')
    expect(nindyaRun.gameState).toBe('STATE_CHAPTER_TRANSITION')
    expect(nindyaRun.activeStoryId).toBeTruthy()
    expect(nindyaRun.activeStoryId).toContain('STR_CH1_11_')
  })

  it('executePlayCard logs deltaProgress for all active tasks receiving Kanban Focus (TEK_30) splash', () => {
    useGameStore.getState().initRun('CHR-01', 9999)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 10, joy: 6, stress: 2 },
        hand: ['TEK_30'],
        activeTasks: [
          {
            id: 'TSK-0101',
            characterId: 'CHR-01',
            name: 'Tugas Utama',
            scale: 'Kecil',
            course: 'Komunikasi Massa',
            targetProgress: 50,
            progress: 10,
            remainingBabak: 12,
            status: 'ACTIVE',
            unstartedBabakCount: 0,
          },
          {
            id: 'TSK-0102',
            characterId: 'CHR-01',
            name: 'Tugas Sampingan 1',
            scale: 'Kecil',
            course: 'Komunikasi Massa',
            targetProgress: 50,
            progress: 5,
            remainingBabak: 12,
            status: 'ACTIVE',
            unstartedBabakCount: 0,
          },
          {
            id: 'TSK-0103',
            characterId: 'CHR-01',
            name: 'Tugas Sampingan 2',
            scale: 'Kecil',
            course: 'Komunikasi Massa',
            targetProgress: 50,
            progress: 0,
            remainingBabak: 12,
            status: 'ACTIVE',
            unstartedBabakCount: 0,
          },
        ],
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_30', 'TSK-0101')
    const run = useGameStore.getState().currentRun!
    const lastAction = run.actionHistory?.[0]
    expect(lastAction).toBeDefined()
    expect(lastAction?.deltaProgress).toBeDefined()
    // Kanban Focus with 3 active tasks should give progress to TSK-0101 AND splash to TSK-0102 & TSK-0103
    const deltaNames = lastAction?.deltaProgress?.map((d) => d.taskName) ?? []
    expect(deltaNames).toContain('Tugas Utama')
    expect(deltaNames).toContain('Tugas Sampingan 1')
    expect(deltaNames).toContain('Tugas Sampingan 2')
  })

  it('keeps desk empty after lecture or guaranteed task roll if player unpinned all desk tasks (full desk-drawer autonomy)', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const initialRun = useGameStore.getState().currentRun!
    for (const pid of [...(initialRun.pinnedTaskIds ?? [])]) {
      useGameStore.getState().unpinTask(pid)
    }
    expect(useGameStore.getState().currentRun!.pinnedTaskIds).toEqual([])
    expect(useGameStore.getState().currentRun!.selectedTaskId).toBeNull()

    // Simulate attending a lecture when desk is empty and drawer has active tasks
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            phase: 'Siang',
            lectureActive: true,
            scheduledLectureCourse: 'Komunikasi Massa',
          }
        : null,
    }))
    useGameStore.getState().handleLectureAction(true)
    const afterLecture = useGameStore.getState().currentRun!
    expect(afterLecture.pinnedTaskIds).toEqual([])
    expect(afterLecture.selectedTaskId).toBeNull()
  })
})
