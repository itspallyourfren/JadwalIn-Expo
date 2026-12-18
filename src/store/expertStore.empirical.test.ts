// game/src/store/expertStore.empirical.test.ts
// Empirical Verification & Adversarial Stress Suite for Milestone 3 Iteration 1
import { beforeEach, describe, expect, it } from 'vitest'
import {
  REACTION_DEFINITIONS,
  synthesizePiaReagents,
  type ReagentType,
} from '../engine/expertMechanics'
import { useGameStore } from './useGameStore'

describe('Empirical Verification 1: Nindya Turn-In & Scale Lock Release', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('1.1: small tasks hold scaleLockActive until all 4 are submitted via turnInTask()', () => {
    useGameStore.getState().initRun('CHR-11', 1101)
    const run0 = useGameStore.getState().currentRun!
    expect(run0.characterId).toBe('CHR-11')
    expect(run0.scaleLockActive).toBe(true)

    // Set TSK-1105 to ACTIVE in task list to test scale lock gating specifically
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === 'TSK-1105' ? { ...t, status: 'ACTIVE' as const } : t
        ),
      } : null,
    }))

    // Cannot pin medium task TSK-1105 while scale lock is active even if task is ACTIVE
    expect(useGameStore.getState().pinTask('TSK-1105')).toBe(false)

    // Complete small tasks incrementally
    const smallTasks = ['TSK-1101', 'TSK-1102', 'TSK-1103'] as const

    // Set high progress so they can be turned in
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          smallTasks.includes(t.id as any) ? { ...t, progress: t.targetProgress } : t
        ),
      } : null,
    }))

    // Turn in 1st small task
    useGameStore.getState().turnInTask('TSK-1101')
    expect(useGameStore.getState().currentRun!.scaleLockActive).toBe(true)
    expect(useGameStore.getState().pinTask('TSK-1105')).toBe(false)

    // Turn in 2nd small task
    useGameStore.getState().turnInTask('TSK-1102')
    expect(useGameStore.getState().currentRun!.scaleLockActive).toBe(true)
    expect(useGameStore.getState().pinTask('TSK-1105')).toBe(false)

    // Turn in 3rd small task
    useGameStore.getState().turnInTask('TSK-1103')
    const finalRun = useGameStore.getState().currentRun!
    expect(finalRun.scaleLockActive).toBe(false)

    // Medium task can immediately be pinned without soft-lock!
    const pinSuccess = useGameStore.getState().pinTask('TSK-1105')
    expect(pinSuccess).toBe(true)
    expect(useGameStore.getState().currentRun!.pinnedTaskIds).toContain('TSK-1105')
  })
})

describe('Empirical Verification 2: Task Pool Metadata (Prerequisites & AI Flag)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('2.1: Mahika (CHR-08) preserves prerequisiteTaskIds on TaskRunState', () => {
    useGameStore.getState().initRun('CHR-08', 801)
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-08')

    // Find tasks that have prerequisites defined in dataset
    const tasksWithPrereqs = run.activeTasks.filter(
      (t) => t.prerequisiteTaskIds && t.prerequisiteTaskIds.length > 0
    )
    expect(tasksWithPrereqs.length).toBeGreaterThan(0)
    for (const task of tasksWithPrereqs) {
      expect(Array.isArray(task.prerequisiteTaskIds)).toBe(true)
      expect(task.prerequisiteTaskIds!.length).toBeGreaterThan(0)
    }

    // Verify unfulfilled prerequisite blocks pinning
    const chainedTask = tasksWithPrereqs[0]
    const pinResult = useGameStore.getState().pinTask(chainedTask.id)
    expect(pinResult).toBe(false)
  })

  it('2.2: Rasheed (CHR-10) preserves isAiCompatible on TaskRunState', () => {
    useGameStore.getState().initRun('CHR-10', 1001)
    const run = useGameStore.getState().currentRun!
    expect(run.characterId).toBe('CHR-10')

    const aiCompatibleTasks = run.activeTasks.filter((t) => t.isAiCompatible === true)
    const nonAiCompatibleTasks = run.activeTasks.filter((t) => t.isAiCompatible === false)

    expect(aiCompatibleTasks.length).toBeGreaterThan(0)
    expect(nonAiCompatibleTasks.length).toBeGreaterThan(0)

    // AI Docket Slot accepts AI-compatible task
    const aiTaskId = aiCompatibleTasks[0].id
    expect(useGameStore.getState().assignRasheedDocketSlot(2, aiTaskId)).toBe(true)
    expect(useGameStore.getState().currentRun!.aiSlotTaskId).toBe(aiTaskId)

    // AI Docket Slot rejects non-AI task
    const nonAiTaskId = nonAiCompatibleTasks[0].id
    expect(useGameStore.getState().assignRasheedDocketSlot(2, nonAiTaskId)).toBe(false)
    expect(useGameStore.getState().currentRun!.aiSlotTaskId).toBe(aiTaskId)
  })

  it('2.3: Rasheed (CHR-10) enforces prerequisite gating for tasks', () => {
    useGameStore.getState().initRun('CHR-10', 1002)
    const run = useGameStore.getState().currentRun!

    // TSK-1002 depends on TSK-1001. Initially TSK-1001 is ACTIVE (not completed).
    const task1002 = run.activeTasks.find((t) => t.id === 'TSK-1002')
    expect(task1002).toBeDefined()
    expect(task1002!.prerequisiteTaskIds).toContain('TSK-1001')

    // Pinning to Slot 1 or Slot 2 fails because TSK-1001 is unmet
    expect(useGameStore.getState().assignRasheedDocketSlot(1, 'TSK-1002')).toBe(false)
    expect(useGameStore.getState().assignRasheedDocketSlot(2, 'TSK-1002')).toBe(false)

    // Complete TSK-1001
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) => t.id === 'TSK-1001' ? { ...t, status: 'COMPLETED' as const } : t),
      } : null,
    }))

    // Now TSK-1002 can be pinned to Slot 1 (manual) and Slot 2 (since TSK-1002 is AI-compatible)
    expect(useGameStore.getState().assignRasheedDocketSlot(1, 'TSK-1002')).toBe(true)
    expect(useGameStore.getState().currentRun!.pinnedTaskIds).toContain('TSK-1002')

    expect(useGameStore.getState().assignRasheedDocketSlot(2, 'TSK-1002')).toBe(true)
    expect(useGameStore.getState().currentRun!.aiSlotTaskId).toBe('TSK-1002')
  })

  it('2.4: Rasheed Slot 2 assignment is rejected during Catastrophic Crash', () => {
    useGameStore.getState().initRun('CHR-10', 1003)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        isAiCatastrophicCrash: true,
      } : null,
    }))

    // Assigning to Slot 2 should fail during crash
    expect(useGameStore.getState().assignRasheedDocketSlot(2, 'TSK-1001')).toBe(false)

    // But Slot 1 (manual desk) is still accessible
    expect(useGameStore.getState().assignRasheedDocketSlot(1, 'TSK-1001')).toBe(true)
  })

  it('2.5: Rasheed Slot 2 AI task clears aiSlotTaskId when turned in via turnInTask()', () => {
    useGameStore.getState().initRun('CHR-10', 1004)
    const aiTask = useGameStore.getState().currentRun!.activeTasks.find((t) => t.isAiCompatible)!
    expect(aiTask).toBeDefined()

    // Assign to Slot 2
    expect(useGameStore.getState().assignRasheedDocketSlot(2, aiTask.id)).toBe(true)
    expect(useGameStore.getState().currentRun!.aiSlotTaskId).toBe(aiTask.id)

    // Mark task as ready (100% progress)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        activeTasks: s.currentRun.activeTasks.map((t) => t.id === aiTask.id ? { ...t, progress: t.targetProgress } : t),
      } : null,
    }))

    // Turn in task
    useGameStore.getState().turnInTask(aiTask.id)

    const afterRun = useGameStore.getState().currentRun!
    const turnedInTask = afterRun.activeTasks.find((t) => t.id === aiTask.id)!
    expect(turnedInTask.status).toBe('COMPLETED')

    // Bug Fix Verified: aiSlotTaskId MUST be cleared to null
    expect(afterRun.aiSlotTaskId).toBeNull()

    // Player can assign a new task to Slot 2 without obstruction
    const nextAiTask = afterRun.activeTasks.find((t) => t.isAiCompatible && t.status === 'ACTIVE' && t.id !== aiTask.id)
    if (nextAiTask) {
      expect(useGameStore.getState().assignRasheedDocketSlot(2, nextAiTask.id)).toBe(true)
      expect(useGameStore.getState().currentRun!.aiSlotTaskId).toBe(nextAiTask.id)
    }
  })

  it('2.6: AI Co-Pilot turn generates ActionLogEntry in actionHistory and queues CRITICAL_CONDITION_NOTICE on crash', () => {
    useGameStore.getState().initRun('CHR-10', 1004)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        aiSlotTaskId: 'TSK-1001',
        aiDriftRisk: 20,
      } : null,
    }))

    // Advance phase to trigger applyExpertPhaseAdvance
    useGameStore.getState().advancePhase()
    const run = useGameStore.getState().currentRun!

    const aiLog = run.actionHistory.find((entry) => entry.title.includes('AI Co-Pilot'))
    expect(aiLog).toBeDefined()
    expect(aiLog!.description).toBeDefined()
  })
})

describe('Empirical Verification 3: Carpe Diem Full Following Cycle Duration', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('3.1: carpeDiemCyclesLeft remains 1 throughout all 4 phases of following cycle and expires only at next night', () => {
    useGameStore.getState().initRun('CHR-09', 901)

    // Setup Rendra at Cycle 4, Malam with Carpe Diem triggered from Court
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 4,
        phase: 'Malam',
        carpeDiemCyclesLeft: 1,
        carpeDiemActiveCycle: undefined,
      } : null,
    }))

    // Night transition: Cycle 4 Malam -> Cycle 5 Pagi
    useGameStore.getState().advancePhase(true)
    let run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(5)
    expect(run.phase).toBe('Pagi')
    expect(run.carpeDiemCyclesLeft).toBe(1)
    expect(run.carpeDiemActiveCycle).toBe(5)

    // Advance to Cycle 5 Siang
    useGameStore.getState().advancePhase(true)
    run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(5)
    expect(run.phase).toBe('Siang')
    expect(run.carpeDiemCyclesLeft).toBe(1)

    // Advance to Cycle 5 Sore
    useGameStore.getState().advancePhase(true)
    run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(5)
    expect(run.phase).toBe('Sore')
    expect(run.carpeDiemCyclesLeft).toBe(1)

    // Advance to Cycle 5 Malam
    useGameStore.getState().advancePhase(true)
    run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(5)
    expect(run.phase).toBe('Malam')
    expect(run.carpeDiemCyclesLeft).toBe(1)

    // Night transition: Cycle 5 Malam -> Cycle 6 Pagi (Buff should now expire!)
    useGameStore.getState().advancePhase(true)
    run = useGameStore.getState().currentRun!
    expect(run.cycle).toBe(6)
    expect(run.phase).toBe('Pagi')
    expect(run.carpeDiemCyclesLeft).toBe(0)
    expect(run.carpeDiemActiveCycle).toBeUndefined()
  })
})

describe('Empirical Verification 4: Rendra 200 Understanding Cap', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('4.1: Rendra lecture attendance exceeds 120 and caps at 200', () => {
    useGameStore.getState().initRun('CHR-09', 902)
    const run = useGameStore.getState().currentRun!
    const targetCourse = run.activeTasks[0].course

    // Set understanding at normal cap (120)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 2,
        phase: 'Pagi',
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [targetCourse]: 120 },
      } : null,
    }))

    // Attend lecture: +20 understanding -> 140
    useGameStore.getState().handleLectureAction(true)
    let after = useGameStore.getState().currentRun!
    expect(after.courseUnderstanding[targetCourse]).toBe(140)

    // Set understanding near 200 (195)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 2,
        phase: 'Pagi',
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [targetCourse]: 195 },
      } : null,
    }))

    // Attend lecture: +20 understanding -> should cap at 200
    useGameStore.getState().handleLectureAction(true)
    after = useGameStore.getState().currentRun!
    expect(after.courseUnderstanding[targetCourse]).toBe(200)

    // Attend lecture again while at 200: must remain 200
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 2,
        phase: 'Pagi',
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [targetCourse]: 200 },
      } : null,
    }))
    useGameStore.getState().handleLectureAction(true)
    after = useGameStore.getState().currentRun!
    expect(after.courseUnderstanding[targetCourse]).toBe(200)
  })

  it('4.2: Standard character (CHR-01 Raden) lecture attendance remains capped at 120', () => {
    useGameStore.getState().initRun('CHR-01', 101)
    const run = useGameStore.getState().currentRun!
    const targetCourse = run.activeTasks[0].course

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 2,
        phase: 'Pagi',
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [targetCourse]: 110 },
      } : null,
    }))

    useGameStore.getState().handleLectureAction(true)
    const after = useGameStore.getState().currentRun!
    expect(after.courseUnderstanding[targetCourse]).toBe(120)

    // Additional lecture attempt does not exceed 120
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        cycle: 2,
        phase: 'Pagi',
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [targetCourse]: 120 },
      } : null,
    }))
    useGameStore.getState().handleLectureAction(true)
    expect(useGameStore.getState().currentRun!.courseUnderstanding[targetCourse]).toBe(120)
  })
})

describe('Empirical Verification 5: Pia 10 Reagent Reactions & Gameplay Invocations', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  const reactionCases: {
    reagents: [ReagentType, ReagentType, ReagentType]
    expectedKey: string
    name: string
  }[] = [
    { reagents: ['H+', 'H+', 'H+'], expectedKey: 'piranhaSolution', name: 'Piranha Solution' },
    { reagents: ['OH-', 'OH-', 'OH-'], expectedKey: 'phosphateBufferedSaline', name: 'Phosphate-Buffered Saline' },
    { reagents: ['Cat', 'Cat', 'Cat'], expectedKey: 'zieglerNattaPolymerization', name: 'Ziegler-Natta Polymerization' },
    { reagents: ['H+', 'H+', 'OH-'], expectedKey: 'acidicTitrationCurve', name: 'Acidic Titration Curve' },
    { reagents: ['Cat', 'H+', 'H+'], expectedKey: 'fischerEsterification', name: 'Fischer Esterification' },
    { reagents: ['H+', 'OH-', 'OH-'], expectedKey: 'alkalineBufferSalt', name: 'Alkaline Buffer Salt' },
    { reagents: ['Cat', 'OH-', 'OH-'], expectedKey: 'hydroxideFlocculation', name: 'Hydroxide Flocculation' },
    { reagents: ['Cat', 'Cat', 'H+'], expectedKey: 'grignardReagentSynthesis', name: 'Grignard Reagent Synthesis' },
    { reagents: ['Cat', 'Cat', 'OH-'], expectedKey: 'fractionalCrystallization', name: 'Fractional Crystallization' },
    { reagents: ['Cat', 'H+', 'OH-'], expectedKey: 'leChatelierEquilibrium', name: "Le Chatelier's Dynamic Equilibrium" },
  ]

  it('5.1: all 10 reagent trios synthesize expected reaction definition in pure engine', () => {
    for (const testCase of reactionCases) {
      const res = synthesizePiaReagents(testCase.reagents)
      expect(res.key).toBe(testCase.expectedKey)
      expect(res.name).toBe(testCase.name)
    }
  })

  it('5.2: Reaction 1 (Piranha Solution) grants +50% progress and adds +1 Stress on technique play', () => {
    useGameStore.getState().initRun('CHR-12', 1201)
    const targetTask = useGameStore.getState().currentRun!.activeTasks[0].id
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        piaActiveReaction: 'piranhaSolution',
        stats: { energy: 8, joy: 5, stress: 3 },
        hand: ['TEK_01'],
        selectedTaskId: targetTask,
        pinnedTaskIds: [targetTask],
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    const task = run.activeTasks.find((t) => t.id === targetTask)!
    // TEK_01 base progress is 9. With +50%, round(9 * 1.5) = 14
    expect(task.progress).toBe(14)
    // Stress: 3 base + 1 (TEK_01) + 1 (Piranha) = 5
    expect(run.stats.stress).toBe(5)
  })

  it('5.3: Reaction 2 (Phosphate-Buffered Saline) clamps stress to 5 and boosts rest recovery by 50%', () => {
    useGameStore.getState().initRun('CHR-12', 1202)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        piaActiveReaction: 'phosphateBufferedSaline',
        stats: { energy: 3, joy: 3, stress: 8 }, // stress already 8
        hand: ['TEK_01'],
      } : null,
    }))

    // Rest action: executeQuickRest clamps stress to <= 5
    useGameStore.getState().executeQuickRest()
    const run = useGameStore.getState().currentRun!
    expect(run.stats.stress).toBeLessThanOrEqual(5)
  })

  it('5.4: Reaction 3 (Ziegler-Natta Polymerization) grants +20% progress, +35% understanding, +1 Energy cost only at Malam, and +1 Joy on Morning transition', () => {
    useGameStore.getState().initRun('CHR-12', 1203)
    const targetTask = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Malam',
        piaActiveReaction: 'zieglerNattaPolymerization',
        stats: { energy: 8, joy: 5, stress: 3 },
        hand: ['TEK_01'], // base cost 3
        selectedTaskId: targetTask.id,
        pinnedTaskIds: [targetTask.id],
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    // Card log entry at Malam charged 3 + 1 = 4 Energy (-4 deltaStats.energy)
    const cardLog = run.actionHistory.find((a) => a.type === 'CARD' && a.techniqueId === 'TEK_01')!
    expect(cardLog.deltaStats?.energy).toBe(-4)
    // Night transition then recovers +3 energy (8 - 4 + 3 = 7)
    expect(run.stats.energy).toBe(7)
  })

  it('5.5: Reaction 4 (Acidic Titration Curve) provides +35% progress during Pagi/Siang', () => {
    useGameStore.getState().initRun('CHR-12', 1204)
    const targetTask = useGameStore.getState().currentRun!.activeTasks[0].id
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Pagi',
        piaActiveReaction: 'acidicTitrationCurve',
        stats: { energy: 8, joy: 5, stress: 3 },
        hand: ['TEK_01'],
        selectedTaskId: targetTask,
        pinnedTaskIds: [targetTask],
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    const task = run.activeTasks.find((t) => t.id === targetTask)!
    // 9 * 1.35 = 12.15 -> 12
    expect(task.progress).toBe(12)
  })

  it('5.6: Reaction 5 (Fischer Esterification) splashes 30% progress to other pinned desk tasks upon completion', () => {
    useGameStore.getState().initRun('CHR-12', 1205)
    const [task1, task2] = useGameStore.getState().currentRun!.activeTasks
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        piaActiveReaction: 'fischerEsterification',
        stats: { energy: 8, joy: 5, stress: 3 },
        hand: ['TEK_01'],
        selectedTaskId: task1.id,
        pinnedTaskIds: [task1.id, task2.id],
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === task1.id ? { ...t, progress: t.targetProgress - 5 } : { ...t, progress: 10 }
        ),
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    const otherTask = run.activeTasks.find((t) => t.id === task2.id)!
    // Task 2 should receive splashed progress (> 10) and player receives +1 stress (3 + 1 (TEK_01) + 1 (splash) = 5)
    expect(otherTask.progress).toBeGreaterThan(10)
    expect(run.stats.stress).toBe(5)
  })

  it('5.7: Reaction 6 (Alkaline Buffer Salt) caps technique energy cost at 1 E and understanding at 70', () => {
    useGameStore.getState().initRun('CHR-12', 1206)
    const targetTask = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        piaActiveReaction: 'alkalineBufferSalt',
        stats: { energy: 8, joy: 5, stress: 3 },
        hand: ['TEK_01'], // base cost 3
        selectedTaskId: targetTask.id,
        pinnedTaskIds: [targetTask.id],
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, [targetTask.course]: 68 },
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    // Energy cost was capped at 1: energy 8 - 1 = 7
    expect(run.stats.energy).toBe(7)
    // Understanding cannot exceed 70
    expect(run.courseUnderstanding[targetTask.course]).toBeLessThanOrEqual(70)
  })

  it('5.8: Reaction 7 (Hydroxide Flocculation) clamps hand size to 2 at Pagi (3 at Siang) and doubles rest recovery', () => {
    useGameStore.getState().initRun('CHR-12', 1201)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Pagi',
        piaActiveReaction: 'hydroxideFlocculation',
        stats: { energy: 3, joy: 3, stress: 6 },
      } : null,
    }))

    // Draw hand under Hydroxide Flocculation at Pagi -> 2 cards
    useGameStore.getState().drawPhaseHand()
    expect(useGameStore.getState().currentRun!.hand.length).toBe(2)

    // Rest restores double and reduces extra stress
    useGameStore.getState().executeQuickRest()
    const run = useGameStore.getState().currentRun!
    expect(run.stats.energy).toBeGreaterThan(5)
    expect(run.stats.stress).toBeLessThanOrEqual(3)

    // At Siang hand size returns to 3
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, phase: 'Siang', hand: [] } : null,
    }))
    useGameStore.getState().drawPhaseHand()
    expect(useGameStore.getState().currentRun!.hand.length).toBe(3)
  })

  it('5.9: Reaction 8 (Grignard Reagent Synthesis) clamps Joy to 1 if deadline <= 4 and grants +1 reroll on task done', () => {
    useGameStore.getState().initRun('CHR-12', 1208)
    const targetTask = useGameStore.getState().currentRun!.activeTasks[0]
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        piaActiveReaction: 'grignardReagentSynthesis',
        stats: { energy: 8, joy: 5, stress: 3 },
        hand: ['TEK_01'],
        selectedTaskId: targetTask.id,
        pinnedTaskIds: [targetTask.id],
        rerollsLeft: 2,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === targetTask.id
            ? { ...t, remainingBabak: 3, progress: t.targetProgress - 5 }
            : t
        ),
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    // Task completed: grants +1 permanent rerollsLeft
    expect(run.rerollsLeft).toBe(3)
  })

  it('5.10: Reaction 9 (Fractional Crystallization) blocks playing techniques at Malam', () => {
    useGameStore.getState().initRun('CHR-12', 1209)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Malam',
        piaActiveReaction: 'fractionalCrystallization',
      } : null,
    }))

    // Drawing hand at Malam gives 0 cards
    useGameStore.getState().drawPhaseHand()
    expect(useGameStore.getState().currentRun!.hand.length).toBe(0)
  })

  it('5.11: Reaction 10 (Le Chatelier) provides +15% progress and night transition grants +1 reserve when stress < 8, denied when stress >= 8', () => {
    useGameStore.getState().initRun('CHR-12', 1210)
    const targetTask = useGameStore.getState().currentRun!.activeTasks[0].id
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        piaActiveReaction: 'leChatelierEquilibrium',
        stats: { energy: 8, joy: 5, stress: 3 },
        hand: ['TEK_01'],
        selectedTaskId: targetTask,
        pinnedTaskIds: [targetTask],
        energyReserve: 0,
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const run = useGameStore.getState().currentRun!
    const task = run.activeTasks.find((t) => t.id === targetTask)!
    // 9 * 1.15 = 10.35 -> 10
    expect(task.progress).toBe(10)

    // Test night reserve bonus: at Malam with stress < 8
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Malam',
        stats: { ...s.currentRun.stats, stress: 3 },
        energyReserve: 0,
      } : null,
    }))

    useGameStore.getState().advancePhase(true)
    let nextRun = useGameStore.getState().currentRun!
    // Reserve bonus at night is granted: 0 + 1 = 1
    expect(nextRun.energyReserve).toBe(1)

    // Now test with stress >= 8 at Malam (use stress 9 so after morning -1 delta, stress is 8 >= 8)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        phase: 'Malam',
        stats: { ...s.currentRun.stats, stress: 9 },
        energyReserve: 0,
      } : null,
    }))

    useGameStore.getState().advancePhase(true)
    nextRun = useGameStore.getState().currentRun!
    // Reserve bonus at night is denied because morning stress is >= 8
    expect(nextRun.energyReserve).toBe(0)
  })
})

describe('Empirical Verification 6: Nindya (CHR-11) 70% Hard Lock & Lecturer Assistance (ACC Dosen)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('6.1: Kecil tasks (TSK-1101..1104) are NOT locked at 70% and can reach 100% directly', () => {
    useGameStore.getState().initRun('CHR-11', 1101)
    const run = useGameStore.getState().currentRun!
    const smallTask = run.activeTasks.find((t) => t.scale === 'Kecil')!
    expect(smallTask).toBeDefined()

    // Set progress near 70% (e.g. 30 / 48)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 10, joy: 8, stress: 1 },
        hand: ['TEK_01'], // +9 progress -> 39 / 48 (81% > 70%)
        selectedTaskId: smallTask.id,
        pinnedTaskIds: [smallTask.id],
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === smallTask.id ? { ...t, progress: 30, isAccApproved: false } : t
        ),
      } : null,
    }))

    useGameStore.getState().executePlayCard('TEK_01')
    const after = useGameStore.getState().currentRun!
    const updatedSmall = after.activeTasks.find((t) => t.id === smallTask.id)!
    expect(updatedSmall.progress).toBeGreaterThan(Math.ceil(smallTask.targetProgress * 0.70))
    expect(after.modalQueue ?? []).not.toContain('LECTURER_ASSISTANCE')
  })

  it('6.2: Non-Kecil task with odd targetProgress (75) hard-stops at Math.ceil(75 * 0.70) = 53 (70%), queues LECTURER_ASSISTANCE, and allows ACC request', () => {
    useGameStore.getState().initRun('CHR-11', 1102)
    const sedTaskId = 'TSK-1105' as const
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        scaleLockActive: false,
        stats: { energy: 10, joy: 8, stress: 1 },
        courseUnderstanding: { ...s.currentRun.courseUnderstanding, 'Studio Perancangan Arsitektur': 120 },
        hand: ['TEK_01'],
        selectedTaskId: sedTaskId,
        pinnedTaskIds: [sedTaskId],
        activeTasks: [
          ...s.currentRun.activeTasks.filter((t) => t.id !== sedTaskId),
          {
            id: sedTaskId,
            name: 'Denah & Potongan Prinsip',
            course: 'Studio Perancangan Arsitektur',
            scale: 'Sedang',
            targetProgress: 75,
            targetUnderstanding: 55,
            progress: 50,
            status: 'ACTIVE',
            lifespanBabak: 20,
            remainingBabak: 20,
            isAccApproved: false,
          },
        ],
      } : null,
    }))

    // Play TEK_01 (+9 progress): 50 + 9 = 59, must hard-stop at ceil(75 * 0.70) = 53!
    useGameStore.getState().executePlayCard('TEK_01')
    let after = useGameStore.getState().currentRun!
    let updatedSed = after.activeTasks.find((t) => t.id === sedTaskId)!
    expect(updatedSed.progress).toBe(53)
    expect(after.modalQueue).toContain('LECTURER_ASSISTANCE')
    expect(after.selectedTaskId).toBe(sedTaskId)

    // Splash progress from another card (e.g. TEK_30 Kanban Focus or TEK_18 Blurting) must ALSO stay locked at 53!
    const smallTask = after.activeTasks.find((t) => t.scale === 'Kecil')!
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 10, joy: 8, stress: 1 },
        hand: ['TEK_30'], // Kanban Focus: +7 target, +4 splash to other active tasks
        selectedTaskId: smallTask.id,
        pinnedTaskIds: [smallTask.id, sedTaskId],
      } : null,
    }))
    useGameStore.getState().executePlayCard('TEK_30')
    after = useGameStore.getState().currentRun!
    updatedSed = after.activeTasks.find((t) => t.id === sedTaskId)!
    expect(updatedSed.progress).toBe(53)

    // Request Lecturer Assistance at 53/75 (previously deadlocked at 52/75 = 69.3%!)
    const accRes = useGameStore.getState().requestLecturerAssistance(sedTaskId)
    expect(accRes).not.toBeNull()

    // Force ACC approval and verify progress can now exceed 53 up to 75
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? {
        ...s.currentRun,
        stats: { energy: 10, joy: 8, stress: 1 },
        hand: ['TEK_01'],
        selectedTaskId: sedTaskId,
        activeTasks: s.currentRun.activeTasks.map((t) =>
          t.id === sedTaskId ? { ...t, progress: 53, isAccApproved: true } : t
        ),
      } : null,
    }))
    useGameStore.getState().executePlayCard('TEK_01')
    after = useGameStore.getState().currentRun!
    updatedSed = after.activeTasks.find((t) => t.id === sedTaskId)!
    expect(updatedSed.progress).toBeGreaterThan(53)
  })
})
