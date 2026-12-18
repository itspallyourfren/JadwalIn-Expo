// src/store/gameTutorial.test.ts - Unit tests for Tutorial Sandbox state machine
import { beforeEach, describe, expect, it } from 'vitest'
import { INTERACTIVE_TUTORIAL_STEPS } from '../components/GameplayHelpTour'
import { createTutorialRunState, finishTutorialState, startTutorialState } from './gameTutorial'
import type { GameStoreState } from '../data/types'
import { useGameStore } from './useGameStore'

describe('gameTutorial sandbox unit tests', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null, backupRun: null, isTutorialMode: false })
  })

  it('defines 4 core interactive tutorial steps covering pin slots, cards, vitals, and rest', () => {
    expect(INTERACTIVE_TUTORIAL_STEPS).toHaveLength(4)
    const elements = INTERACTIVE_TUTORIAL_STEPS.map((s) => s.element)
    expect(elements).toContain('#tutorial-pin-slots')
    expect(elements).toContain('#tutorial-hand-cards')
    expect(elements).toContain('#tutorial-vitals')
    expect(elements).toContain('#tutorial-rest-button')
  })

  it('creates deterministic tutorial initial state correctly', () => {
    const run = createTutorialRunState()
    expect(run.characterId).toBe('CHR-01')
    expect(run.cycle).toBe(1)
    expect(run.phase).toBe('Pagi')
    expect(run.stats.energy).toBe(8)
    expect(run.stats.joy).toBe(7)
    expect(run.stats.stress).toBe(2)
    expect(run.hand).toEqual(['TEK_01', 'TEK_08', 'TEK_04'])
    expect(run.drawPile).toEqual(['TEK_02', 'TEK_09', 'TEK_15', 'TEK_28'])
    expect(run.pinnedTaskIds).toEqual(['TSK-0101', 'TSK-0102'])
    expect(run.selectedTaskId).toBe('TSK-0101')
    expect(run.activeTasks.find((t) => t.id === 'TSK-0101')?.targetProgress).toBe(4)
    expect(run.activeTasks.find((t) => t.id === 'TSK-0103')).toBeDefined()
    expect(run.activeConditions).toEqual([{ key: 'theZone', name: 'The Zone', durationTurns: 2 }])
    expect(run.rerollsLeft).toBe(2)
  })

  it('safely backups and restores active run via startTutorialState and finishTutorialState', () => {
    const fakeActiveRun = { ...createTutorialRunState(), cycle: 8, seed: 999 }
    const initialState: GameStoreState = {
      currentRun: fakeActiveRun,
      archive: { unlockedEndings: [], completedRuns: [] },
      isTutorialMode: false,
      backupRun: null,
      trainingArchive: {},
      activeTrainingSession: null,
    }

    const started = startTutorialState(initialState)
    expect(started.isTutorialMode).toBe(true)
    expect(started.backupRun).toBe(fakeActiveRun)
    expect(started.currentRun?.cycle).toBe(1)
    expect(started.currentRun?.characterId).toBe('CHR-01')

    const finished = finishTutorialState({
      ...initialState,
      ...started,
      currentRun: started.currentRun!,
      backupRun: started.backupRun!,
      isTutorialMode: true,
    })

    expect(finished.isTutorialMode).toBe(false)
    expect(finished.backupRun).toBeNull()
    expect(finished.currentRun).toBe(fakeActiveRun)
    expect(finished.currentRun?.cycle).toBe(8)
  })

  it('integrates seamlessly with useGameStore actions', () => {
    const store = useGameStore.getState()
    store.initRun('CHR-02', 12345)
    const realRun = useGameStore.getState().currentRun
    expect(realRun?.characterId).toBe('CHR-02')

    // Start tutorial
    store.startTutorialRun()
    const tutState = useGameStore.getState()
    expect(tutState.isTutorialMode).toBe(true)
    expect(tutState.backupRun?.characterId).toBe('CHR-02')
    expect(tutState.currentRun?.characterId).toBe('CHR-01')

    // Quit/Finish tutorial
    store.finishTutorialRun()
    const restoredState = useGameStore.getState()
    expect(restoredState.isTutorialMode).toBe(false)
    expect(restoredState.backupRun).toBeNull()
    expect(restoredState.currentRun?.characterId).toBe('CHR-02')
  })

  it('progresses TSK-0101 to completion via TEK_01 play and turnInTask', () => {
    const store = useGameStore.getState()
    store.startTutorialRun()
    const run = useGameStore.getState().currentRun!
    expect(run.selectedTaskId).toBe('TSK-0101')

    // Execute TEK_01 (Pomodoro Sprint)
    store.executePlayCard('TEK_01', 'TSK-0101')
    const updatedTask = useGameStore.getState().currentRun!.activeTasks.find((t) => t.id === 'TSK-0101')!
    expect(updatedTask.progress).toBe(15)
    expect(updatedTask.progress >= updatedTask.targetProgress).toBe(true)

    // Turn in task
    store.turnInTask('TSK-0101')
    const completedTask = useGameStore.getState().currentRun!.activeTasks.find((t) => t.id === 'TSK-0101')!
    expect(completedTask.status).toBe('COMPLETED')
  })

  it('allows starting tutorial, quitting to main menu, and restarting tutorial again cleanly', () => {
    const store = useGameStore.getState()
    store.startTutorialRun()
    expect(useGameStore.getState().isTutorialMode).toBe(true)

    // Quit to main menu
    store.quitToMainMenu()
    expect(useGameStore.getState().isTutorialMode).toBe(false)
    expect(useGameStore.getState().currentRun).toBeNull()

    // Restart tutorial again from main menu
    store.startTutorialRun()
    expect(useGameStore.getState().isTutorialMode).toBe(true)
    expect(useGameStore.getState().currentRun?.characterId).toBe('CHR-01')
  })

  it('supports interactive practice actions: pin task TSK-0103, reroll hand, and quick rest', () => {
    const store = useGameStore.getState()
    store.startTutorialRun()

    // 1. Practice Pin Task TSK-0103
    expect(useGameStore.getState().currentRun?.pinnedTaskIds).toEqual(['TSK-0101', 'TSK-0102'])
    const pinSuccess = store.pinTask('TSK-0103')
    expect(pinSuccess).toBe(true)
    expect(useGameStore.getState().currentRun?.pinnedTaskIds).toContain('TSK-0103')

    // 2. Practice Reroll
    expect(useGameStore.getState().currentRun?.rerollsLeft).toBe(2)
    store.rerollHandAction()
    expect(useGameStore.getState().currentRun?.rerollsLeft).toBe(1)
    expect(useGameStore.getState().currentRun?.hand).toHaveLength(3)

    // 3. Practice Quick Rest & Outcome Dismissal
    expect(useGameStore.getState().currentRun?.lastRestResult).toBeNull()
    store.executeQuickRest()
    const runAfterRest = useGameStore.getState().currentRun!
    expect(runAfterRest.lastRestResult).toBeDefined()
    expect(runAfterRest.lastRestResult?.name).toBeDefined()

    // Dismiss rest outcome (verifying clearLastRestResult unlocks subsequent card play)
    store.clearLastRestResult()
    expect(useGameStore.getState().currentRun?.lastRestResult).toBeNull()

    // Verify starter hand contains TEK_01 (Pomodoro Technique) for practice step 6
    const hand = useGameStore.getState().currentRun?.hand ?? []
    expect(hand).toContain('TEK_01')
  })
})
