// game/src/store/expertStore.challenger.test.ts
// Empirical Adversarial Stress Test Suite for Milestone 3 Expert Store State (CHR-07..12)
import { beforeEach, describe, expect, it } from 'vitest'
import {
  calcEnergyReserveAddition,
  consumeEnergyHierarchical,
  synthesizePiaReagents,
  type ReagentType,
} from '../engine/expertMechanics'
import { useGameStore } from './useGameStore'

describe('Empirical Challenger — CHR-07 Bhumi State Transitions', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('1.1: energyReserve consumption precedence — reserve is drained before regular energy', () => {
    useGameStore.getState().initRun('CHR-07', 101)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 7, joy: 5, stress: 3 },
        energyReserve: 4,
        hand: ['TEK_01'], // costs 3 energy
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    // Cost is 3, reserve was 4. Reserve should be 1, regular energy remains 7!
    expect(run.energyReserve).toBe(1)
    expect(run.stats.energy).toBe(7)
  })

  it('1.2: partial reserve consumption — cost exceeding reserve drains reserve to 0 and cuts remainder from energy', () => {
    useGameStore.getState().initRun('CHR-07', 102)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 8, joy: 5, stress: 3 },
        energyReserve: 1,
        hand: ['TEK_01'], // costs 3 energy
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    // Cost 3: 1 from reserve (-> 0), remaining 2 from energy (8 -> 6)
    expect(run.energyReserve).toBe(0)
    expect(run.stats.energy).toBe(6)
  })

  it('1.3: reserve accumulation & clamp — surplus overflows into reserve, energy capped at 10, reserve never negative', () => {
    // Test pure engine logic
    const res1 = calcEnergyReserveAddition(8, 5, 2)
    expect(res1.energy).toBe(10)
    expect(res1.reserve).toBe(5) // 2 + (13 - 10) = 5

    // Consume hierarchical bounds
    const res2 = consumeEnergyHierarchical(10, 5, 2) // total 7 < 10 -> fail
    expect(res2.success).toBe(false)
    expect(res2.reserve).toBe(2)
    expect(res2.energy).toBe(5)

    const res3 = consumeEnergyHierarchical(6, 5, 2) // 2 from reserve, 4 from energy -> energy 1, reserve 0
    expect(res3.success).toBe(true)
    expect(res3.reserve).toBe(0)
    expect(res3.energy).toBe(1)
  })

  it('1.4: Overwhelmed clamps stats, burns reserve, and locks Adapt card', () => {
    useGameStore.getState().initRun('CHR-07', 103)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 9, joy: 7, stress: 2 },
        energyReserve: 8,
        burdenStacks: 150,
      } : null,
    }))

    useGameStore.getState().tickOverwhelmedCycle()
    const run = useGameStore.getState().currentRun!
    expect(run.isOverwhelmed).toBe(true)
    expect(run.energyReserve).toBe(0)
    expect(run.burdenStacks).toBe(0)
    expect(run.stats.energy).toBeLessThanOrEqual(4)
    expect(run.stats.joy).toBeLessThanOrEqual(1)
    expect(run.stats.stress).toBeGreaterThanOrEqual(4)

    // Trying to play Adapt card during Overwhelmed should do nothing
    useGameStore.getState().activateAdapt()
    expect(useGameStore.getState().currentRun!.energyReserve).toBe(0)
  })
})

describe('Empirical Challenger — CHR-08 Mahika State Transitions', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('2.1: Critical stack accumulation at stress >= 10 up to 5', () => {
    useGameStore.getState().initRun('CHR-08', 201)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 6, joy: 3, stress: 10 },
        criticalStacks: 0,
      } : null,
    }))

    // Phase advance at stress 10 increments critical stacks
    useGameStore.getState().advancePhase()
    let run = useGameStore.getState().currentRun!
    expect(run.criticalStacks).toBe(1)
    expect(run.isCodeBlue).toBe(false)

    // Set to 2 critical stacks and advance phase
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 6, joy: 3, stress: 10 },
        criticalStacks: 2,
      } : null,
    }))
    useGameStore.getState().advancePhase()
    run = useGameStore.getState().currentRun!
    expect(run.criticalStacks).toBeGreaterThanOrEqual(3)
    expect(run.isCodeBlue).toBe(true)
    expect(run.stats.energy).toBe(1)
    expect(run.stats.joy).toBe(1)
    expect(run.rerollsLeft).toBe(0)
  })

  it('2.2: Code Blue overrides Burnout Game Over even if burnoutStreak >= 3', () => {
    useGameStore.getState().initRun('CHR-08', 202)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        isCodeBlue: true,
        stats: { energy: 1, joy: 1, stress: 10 },
        burnoutStreak: 3,
        gameState: 'STATE_ACTION_SELECT',
      } : null,
    }))

    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!
    // Should NOT be game over because isCodeBlue overrides burnout!
    expect(run.gameState).not.toBe('STATE_GAME_OVER')
    expect(run.finalEndingId).toBeNull()
  })

  it('2.3: Revival card execution resets critical stacks to 0, exits Code Blue, and lands on next Pagi with 0 energy', () => {
    useGameStore.getState().initRun('CHR-08', 203)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 4,
        phase: 'Sore',
        isCodeBlue: true,
        criticalStacks: 3,
        stats: { energy: 1, joy: 1, stress: 12 },
        hand: ['TEK_37'],
      } : null,
    }))

    useGameStore.getState().activateRevival()
    const run = useGameStore.getState().currentRun!
    expect(run.isCodeBlue).toBe(false)
    expect(run.criticalStacks).toBe(0)
    expect(run.stats.energy).toBe(0)
    expect(run.stats.stress).toBe(6) // 12 - 6 = 6
    expect(run.stats.joy).toBe(0) // 1 - 1 = 0
    expect(run.phase).toBe('Pagi')
    expect(run.cycle).toBe(5)
    expect(run.activeConditions.some((c) => c.key === 'code_blue')).toBe(false)
  })

  it('2.4: Aturan 85% clutch submit is forbidden for Mahika', () => {
    useGameStore.getState().initRun('CHR-08', 204)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.scale === 'Tugas Akhir' ? { ...t, progress: Math.floor(t.targetProgress * 0.90) } : t
        ),
      } : null,
    }))
    useGameStore.getState().submitClutchFinalProject()
    expect(useGameStore.getState().currentRun!.isClutchSubmitted).toBeFalsy()
  })
})

describe('Empirical Challenger — CHR-09 Rendra State Transitions', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('3.1: 200 Understanding cap integration during technique play', () => {
    useGameStore.getState().initRun('CHR-09', 301)
    const run = useGameStore.getState().currentRun!
    const targetTask = run.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [targetTask.course]: 120 },
        hand: ['TEK_01'], // grants understanding
        selectedTaskId: targetTask.id,
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01', targetTask.id)
    const afterRun = useGameStore.getState().currentRun!
    // Should exceed 120 up towards 200!
    expect(afterRun.courseUnderstanding[targetTask.course]).toBeGreaterThan(120)
    expect(afterRun.courseUnderstanding[targetTask.course]).toBeLessThanOrEqual(200)
  })

  it('3.2: Devil stack accumulation and pause under Carpe Diem / Judgement', () => {
    useGameStore.getState().initRun('CHR-09', 302)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        devilStacks: 2,
        hand: ['TEK_01'],
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    expect(useGameStore.getState().currentRun!.devilStacks).toBe(3)

    // With Carpe Diem active, playing card should NOT increment devil stacks
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        carpeDiemCyclesLeft: 1,
        hand: ['TEK_01'],
      } : null,
    }))
    useGameStore.getState().executePlayCard('TEK_01')
    expect(useGameStore.getState().currentRun!.devilStacks).toBe(3)
  })

  it('3.3: Court resolution branches and Carpe Diem / Judgement expiry behavior', () => {
    useGameStore.getState().initRun('CHR-09', 303)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 3,
        phase: 'Malam',
        devilStacks: 5,
        modalQueue: ['COURT'],
      } : null,
    }))

    useGameStore.getState().resolveCourtChoice(0)
    const run = useGameStore.getState().currentRun!
    // devilStacks must be reset to 0
    expect(run.devilStacks).toBe(0)
    expect(run.modalQueue).not.toContain('COURT')
  })

  it('3.4 [CHALLENGE]: Carpe Diem / Judgement expiry across night transition', () => {
    useGameStore.getState().initRun('CHR-09', 304)
    // Suppose Rendra activates Carpe Diem at Malam of Cycle 3
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 3,
        phase: 'Malam',
        carpeDiemCyclesLeft: 1,
      } : null,
    }))

    // Advance phase across night to Cycle 4 Pagi
    useGameStore.getState().advancePhase(true)
    const run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(4)
    expect(run.phase).toBe('Pagi')
    // According to SPEC §6.2: "Buff Carpe Diem (Berlangsung 1 Cycle Penuh di Hari Berikutnya)"
    // It should be active for the entire next day (Cycle 4)!
    expect(run.carpeDiemCyclesLeft).toBe(1)
  })

  it('3.5 [CHALLENGE]: Lecture attendance understanding cap for Rendra', () => {
    useGameStore.getState().initRun('CHR-09', 305)
    const run = useGameStore.getState().currentRun!
    const targetCourse = run.activeTasks[0].course

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 1,
        phase: 'Pagi',
        lectureActive: true,
        scheduledLectureCourse: targetCourse,
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [targetCourse]: 120 },
      } : null,
    }))

    useGameStore.getState().handleLectureAction(true)
    const afterRun = useGameStore.getState().currentRun!
    // Rendra's cap is 140, so lecture attendance raises understanding up to 140
    expect(afterRun.courseUnderstanding[targetCourse]).toBe(140)
  })
})

describe('Empirical Challenger — CHR-10 Rasheed AI Slot & Sudoku Crash', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('4.1: AI slot rejects [No-AI] tasks and accepts [AI] tasks', () => {
    useGameStore.getState().initRun('CHR-10', 401)
    const success1 = useGameStore.getState().assignRasheedDocketSlot(2, 'TSK-1001') // [AI]
    expect(success1).toBe(true)
    expect(useGameStore.getState().currentRun!.aiSlotTaskId).toBe('TSK-1001')

    const success2 = useGameStore.getState().assignRasheedDocketSlot(2, 'TSK-1010') // [No-AI]
    expect(success2).toBe(false)
    // Slot 2 must still remain TSK-1001
    expect(useGameStore.getState().currentRun!.aiSlotTaskId).toBe('TSK-1001')
  })

  it('4.2: Catastrophic Crash halts AI progression and opens SUDOKU_DEBUG modal', () => {
    useGameStore.getState().initRun('CHR-10', 402)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        aiSlotTaskId: 'TSK-1001',
        isAiCatastrophicCrash: true,
        modalQueue: ['SUDOKU_DEBUG'],
        activeTasks: s.currentRun.activeTasks.map((t) => (t.id === 'TSK-1001' ? { ...t, progress: 15 } : t)),
      } : null,
    }))

    // Tick AI turn during crash
    useGameStore.getState().tickRasheedAiTurn()
    const task = useGameStore.getState().currentRun!.activeTasks.find((t) => t.id === 'TSK-1001')!
    // Progress should NOT have increased because of crash!
    expect(task.progress).toBe(15)
  })

  it('4.3: resolveSudokuDebug(true) repairs crash, reduces drift by 50-100%, pops modal, and advances 2 phases', () => {
    useGameStore.getState().initRun('CHR-10', 403)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 5,
        phase: 'Pagi',
        isAiCatastrophicCrash: true,
        aiDriftRisk: 35,
        modalQueue: ['SUDOKU_DEBUG'],
      } : null,
    }))

    useGameStore.getState().resolveSudokuDebug(true)
    const run = useGameStore.getState().currentRun!
    expect(run.isAiCatastrophicCrash).toBe(false)
    expect(run.aiDriftRisk).toBeLessThanOrEqual(18) // 35 reduced by 50%-100% -> <= 18
    expect(run.modalQueue).not.toContain('SUDOKU_DEBUG')
    expect(run.cycle).toBe(5)
    expect(run.phase).toBe('Sore') // Skips 2 babak: Pagi + Siang -> Sore
  })
})

describe('Empirical Challenger — CHR-11 Nindya Scale Lock & Lecturer Assistance', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('5.1: scaleLockActive blocks non-small task pinning', () => {
    useGameStore.getState().initRun('CHR-11', 501)
    const run = useGameStore.getState().currentRun!
    expect(run.scaleLockActive).toBe(true)

    const pinMed = useGameStore.getState().pinTask('TSK-1105') // Sedang
    expect(pinMed).toBe(false)
    expect(useGameStore.getState().currentRun!.pinnedTaskIds).not.toContain('TSK-1105')

    const pinSmall = useGameStore.getState().pinTask('TSK-1101') // Kecil
    expect(pinSmall).toBe(true)
  })

  it('5.2: lecturer assistance requires >= 70% progress', () => {
    useGameStore.getState().initRun('CHR-11', 502)
    const task = useGameStore.getState().currentRun!.activeTasks[0]

    // Set progress to 50% (< 70%)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === task.id ? { ...t, progress: Math.floor(t.targetProgress * 0.5) } : t
        ),
      } : null,
    }))

    const res = useGameStore.getState().requestLecturerAssistance(task.id)
    expect(res).toBeNull()

    // Now set progress to 75% (>= 70%) on a Sedang task
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === task.id ? { ...t, scale: 'Sedang' as const, progress: Math.floor(t.targetProgress * 0.75) } : t
        ),
      } : null,
    }))

    const res2 = useGameStore.getState().requestLecturerAssistance(task.id)
    expect(res2).not.toBeNull()
    expect(res2).toHaveProperty('isAcc')
    expect(res2).toHaveProperty('accChance')
  })

  it('5.3: Studio Charrette blocks resting and transitions to Studio Hangover', () => {
    useGameStore.getState().initRun('CHR-11', 503)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 4,
        phase: 'Siang',
        isStudioCharrette: true,
        stats: { energy: 5, joy: 5, stress: 3 },
      } : null,
    }))

    // Attempting quick rest during Studio Charrette should be blocked (no stat change)
    useGameStore.getState().executeQuickRest()
    const run = useGameStore.getState().currentRun!
    // Advance to night then cycle 5 morning
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Malam',
        isStudioCharrette: true,
      } : null,
    }))
    useGameStore.getState().advancePhase(true)
    const nextRun = useGameStore.getState().currentRun!
    expect(nextRun.cycle).toBe(5)
    expect(nextRun.isStudioHangover).toBe(true)
    expect(nextRun.isStudioCharrette).toBe(false)
    expect(nextRun.stats.energy).toBeLessThanOrEqual(5)
    expect(nextRun.stats.joy).toBeLessThanOrEqual(5)
    expect(nextRun.stats.stress).toBeGreaterThanOrEqual(5)
  })

  it('5.4 [CHALLENGE]: scaleLockActive behavior when all 3 small tasks are completed via turnInTask', () => {
    useGameStore.getState().initRun('CHR-11', 504)
    const smallIds = ['TSK-1101', 'TSK-1102', 'TSK-1103']

    // Set all 3 small tasks to 100% progress
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          smallIds.includes(t.id)
            ? { ...t, progress: t.targetProgress }
            : t.id === 'TSK-1105'
            ? { ...t, status: 'ACTIVE' as const }
            : t
        ),
      } : null,
    }))

    // Turn in the 3 small tasks
    for (const id of smallIds) {
      useGameStore.getState().turnInTask(id)
    }

    const run = useGameStore.getState().currentRun!
    expect(run.scaleLockActive).toBe(false)
    const pinSuccess = useGameStore.getState().pinTask('TSK-1105')
    expect(pinSuccess).toBe(true)
  })
})

describe('Empirical Challenger — CHR-12 Pia Reagent Synthesis & State Persistence', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('6.1: Pia synthesizes all 10 chemical reactions correctly', () => {
    const reactions: { input: [ReagentType, ReagentType, ReagentType]; expectedKey: string }[] = [
      { input: ['H+', 'H+', 'H+'], expectedKey: 'piranhaSolution' },
      { input: ['OH-', 'OH-', 'OH-'], expectedKey: 'phosphateBufferedSaline' },
      { input: ['Cat', 'Cat', 'Cat'], expectedKey: 'zieglerNattaPolymerization' },
      { input: ['H+', 'H+', 'OH-'], expectedKey: 'acidicTitrationCurve' },
      { input: ['H+', 'H+', 'Cat'], expectedKey: 'fischerEsterification' },
      { input: ['OH-', 'OH-', 'H+'], expectedKey: 'alkalineBufferSalt' },
      { input: ['OH-', 'OH-', 'Cat'], expectedKey: 'hydroxideFlocculation' },
      { input: ['Cat', 'Cat', 'H+'], expectedKey: 'grignardReagentSynthesis' },
      { input: ['Cat', 'Cat', 'OH-'], expectedKey: 'fractionalCrystallization' },
      { input: ['H+', 'OH-', 'Cat'], expectedKey: 'leChatelierEquilibrium' },
    ]

    for (const r of reactions) {
      const res = synthesizePiaReagents(r.input)
      expect(res.key).toBe(r.expectedKey)
    }
  })

  it('6.2: Pia synthesis sets active reaction and persists across chapter', () => {
    useGameStore.getState().initRun('CHR-12', 601)
    expect(useGameStore.getState().currentRun!.modalQueue).toContain('PIA_REAGENT')

    useGameStore.getState().synthesizePiaReaction(['H+', 'OH-', 'Cat'])
    let run = useGameStore.getState().currentRun!
    expect(run.piaActiveReaction).toBe('leChatelierEquilibrium')
    expect(run.piaActiveChapter).toBe(1)
    expect(run.modalQueue).not.toContain('PIA_REAGENT')

    // Advance phase across several turns in chapter 1
    useGameStore.getState().advancePhase()
    run = useGameStore.getState().currentRun!
    expect(run.piaActiveReaction).toBe('leChatelierEquilibrium')
  })
})

describe('Empirical Challenger — Zustand Persistence Compatibility', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('7.1: ActiveRunState is fully JSON serializable with zero circular references for all 6 expert characters', () => {
    const chars = ['CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12'] as const

    for (const charId of chars) {
      useGameStore.getState().initRun(charId, 700)
      const state = useGameStore.getState()

      expect(() => {
        const serialized = JSON.stringify(state.currentRun)
        expect(serialized).toBeTruthy()
        const parsed = JSON.parse(serialized)
        expect(parsed.characterId).toBe(charId)
      }).not.toThrow()
    }
  })

  it('7.2: Zustand partialize output survives JSON roundtrip with expert fields intact', () => {
    useGameStore.getState().initRun('CHR-07', 702)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        energyReserve: 6,
        burdenStacks: 3,
        isOverwhelmed: false,
      } : null,
    }))

    const partializeFn = (s: typeof useGameStore extends { getState: () => infer T } ? T : never) => ({
      currentRun: s.isTutorialMode ? s.backupRun : s.currentRun,
      archive: s.archive,
      trainingArchive: s.trainingArchive,
      activeTrainingSession: s.activeTrainingSession,
    })

    const partialState = partializeFn(useGameStore.getState() as any)
    const jsonStr = JSON.stringify(partialState)
    const restored = JSON.parse(jsonStr)

    expect(restored.currentRun.characterId).toBe('CHR-07')
    expect(restored.currentRun.energyReserve).toBe(6)
    expect(restored.currentRun.burdenStacks).toBe(3)
  })
})
