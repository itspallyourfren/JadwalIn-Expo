import { describe, it, expect, beforeEach } from 'vitest'
import { useGameStore } from '../store/useGameStore'
import { createInitialRunState } from '../store/gameInit'
import { applyTechniqueToRun } from '../store/gameTurn'
import { calcEffectiveCardStats, calculateTechniqueEffect, getTechniqueData } from './technique'
import { createRng } from './rng'

describe('V2 Balance & WYSIWYG Parity (RED-GREEN)', () => {
  beforeEach(() => {
    useGameStore.setState({
      currentRun: createInitialRunState('CHR-01', 12345),
      isTutorialMode: false,
    })
  })

  it('applies all 6 V2 condition keys during V1 technique execution', () => {
    const baseRun = useGameStore.getState().currentRun!
    const taskId = baseRun.activeTasks[0].id
    const rng = createRng(12345)

    // Baseline TEK_01 (energy -2, joy -1, stress 2, und 8 + pomodoro, prog 10)
    const baseline = calculateTechniqueEffect(baseRun, 'TEK_01', taskId, rng)

    const tek01 = getTechniqueData('TEK_01')!
    const baseUnd = tek01.understanding
    const baseProg = tek01.progress
    const pomodoroBonus = Math.max(1, Math.round((baseRun.courseUnderstanding[baseline.course] ?? 0) * 0.15))

    // 1. meja_bersih: +3 progress & -1 card stress delta
    const runMeja = {
      ...baseRun,
      activeConditions: [{ key: 'meja_bersih', name: 'Meja Bersih', durationTurns: 3 }],
    }
    const resMeja = calculateTechniqueEffect(runMeja, 'TEK_01', taskId, rng)
    expect(resMeja.progressGain).toBe(baseline.progressGain + 3)
    expect(resMeja.nextStress).toBe(baseline.nextStress - 1)

    // 2. exercise_snack_focus: +10% progress mult
    const runSnack = {
      ...baseRun,
      activeConditions: [{ key: 'exercise_snack_focus', name: 'Exercise Snack', durationTurns: 1 }],
    }
    const resSnack = calculateTechniqueEffect(runSnack, 'TEK_01', taskId, rng)
    expect(resSnack.progressGain).toBe(Math.round(baseProg * 1.1))

    // 3. sleep_inertia: -30% progress mult
    const runInertia = {
      ...baseRun,
      activeConditions: [{ key: 'sleep_inertia', name: 'Sleep Inertia', durationTurns: 1 }],
    }
    const resInertia = calculateTechniqueEffect(runInertia, 'TEK_01', taskId, rng)
    expect(resInertia.progressGain).toBe(Math.round(baseProg * 0.7))

    // 4. nsdr_alertness: *1.20 understanding
    const runNsdr = {
      ...baseRun,
      activeConditions: [{ key: 'nsdr_alertness', name: 'NSDR Alert', durationTurns: 2 }],
    }
    const resNsdr = calculateTechniqueEffect(runNsdr, 'TEK_01', taskId, rng)
    expect(resNsdr.extraUnderstanding).toBe(Math.round(baseUnd * 1.2) + pomodoroBonus)

    // 5. tahu_celah: *1.25 understanding
    const runCelah = {
      ...baseRun,
      activeConditions: [{ key: 'tahu_celah', name: 'Tahu Celah', durationTurns: 2 }],
    }
    const resCelah = calculateTechniqueEffect(runCelah, 'TEK_01', taskId, rng)
    expect(resCelah.extraUnderstanding).toBe(Math.round(baseUnd * 1.25) + pomodoroBonus)

    // 6. jam_terbang: *1.15 understanding
    const runJam = {
      ...baseRun,
      activeConditions: [{ key: 'jam_terbang', name: 'Jam Terbang', durationTurns: 2 }],
    }
    const resJam = calculateTechniqueEffect(runJam, 'TEK_01', taskId, rng)
    expect(resJam.extraUnderstanding).toBe(Math.round(baseUnd * 1.15) + pomodoroBonus)
  })

  it('applies TEK_46 Error Log pendingHandMods.understandingMult (1.5x) in both preview and execution', () => {
    const run = useGameStore.getState().currentRun!
    const taskId = run.activeTasks[0].id
    const course = run.activeTasks[0].course
    const tek01 = getTechniqueData('TEK_01')!

    const runWithMod = {
      ...run,
      pendingHandMods: {
        focusCap: 1,
        understandingMult: 1.5,
        reservedStudyCard: true,
        expiresInPhases: 2,
      },
    }

    const preview = calcEffectiveCardStats(tek01, runWithMod, taskId)
    expect(preview.understanding).toBe(Math.round((tek01.understanding + Math.max(1, Math.round((run.courseUnderstanding[course] ?? 0) * 0.15))) * 1.5))

    const { nextRun } = applyTechniqueToRun(runWithMod, 'TEK_01', taskId)
    const gainedUnd = (nextRun.courseUnderstanding[course] ?? 0) - (run.courseUnderstanding[course] ?? 0)
    expect(gainedUnd).toBe(preview.understanding)
  })

  it('matches WYSIWYG calcEffectiveCardStats on V2 cards under active buffs', () => {
    const run = useGameStore.getState().currentRun!
    const task = run.activeTasks[0]
    task.progress = 0
    const tek52 = getTechniqueData('TEK_52')! // Freewriting Sprint

    const buffedRun = {
      ...run,
      stats: { ...run.stats, stress: 5 },
      activeConditions: [
        { key: 'meja_bersih', name: 'Meja Bersih', durationTurns: 3 },
        { key: 'exercise_snack_focus', name: 'Exercise Snack', durationTurns: 1 },
      ],
    }

    const preview = calcEffectiveCardStats(tek52, buffedRun, task.id)
    const { nextRun } = applyTechniqueToRun(buffedRun, 'TEK_52', task.id)

    const updatedTask = nextRun.activeTasks.find((t) => t.id === task.id)!
    const actualProgGain = updatedTask.progress - task.progress
    const actualEnergyDelta = nextRun.stats.energy - buffedRun.stats.energy
    const actualStressDelta = nextRun.stats.stress - buffedRun.stats.stress

    expect(actualProgGain).toBe(preview.progress)
    expect(actualEnergyDelta).toBe(preview.energy)
    expect(actualStressDelta).toBe(preview.stress)
  })

  it('matches WYSIWYG calcEffectiveCardStats across all deterministic V2 cards with stacked buffs', () => {
    const baseRun = useGameStore.getState().currentRun!
    const deterministicV2Ids = [
      'TEK_39',
      'TEK_41',
      'TEK_42',
      'TEK_43',
      'TEK_46',
      'TEK_49',
      'TEK_50',
      'TEK_51',
      'TEK_52',
      'TEK_53',
      'TEK_54',
      'TEK_55',
      'TEK_58',
    ] as const

    for (const tekId of deterministicV2Ids) {
      const card = getTechniqueData(tekId)!
      const task = {
        ...baseRun.activeTasks[0],
        progress: 0,
        targetProgress: 100,
      }
      const course = task.course
      const run = {
        ...baseRun,
        stats: { energy: tekId === 'TEK_39' ? 4 : tekId === 'TEK_58' ? 10 : 6, joy: 5, stress: 5 },
        activeTasks: [task],
        courseUnderstanding: { ...baseRun.courseUnderstanding, [course]: 72 },
        recentOfficeHoursCycle: baseRun.cycle,
        lastStudiedCourse: course,
        activeConditions: [
          { key: 'meja_bersih', name: 'Meja Bersih', durationTurns: 3 },
          { key: 'exercise_snack_focus', name: 'Exercise Snack', durationTurns: 1 },
          { key: 'nsdr_alertness', name: 'NSDR Alert', durationTurns: 1 },
        ],
      }

      const preview = calcEffectiveCardStats(card, run, task.id)
      const { nextRun } = applyTechniqueToRun(run, tekId, task.id)
      const updatedTask = nextRun.activeTasks.find((t) => t.id === task.id)!

      const actualProg = updatedTask.progress - task.progress
      const actualUnd = (nextRun.courseUnderstanding[course] ?? 0) - (run.courseUnderstanding[course] ?? 0)
      const actualEnergy = nextRun.stats.energy - run.stats.energy
      const actualJoy = nextRun.stats.joy - run.stats.joy
      const actualStress = nextRun.stats.stress - run.stats.stress

      expect(actualProg, `${tekId} progress`).toBe(preview.progress)
      expect(actualUnd, `${tekId} understanding`).toBe(preview.understanding)
      expect(actualEnergy, `${tekId} energy`).toBe(preview.energy)
      expect(actualJoy, `${tekId} joy`).toBe(preview.joy)
      expect(actualStress, `${tekId} stress`).toBe(preview.stress)
    }
  })

  it('matches WYSIWYG calcEffectiveCardStats across tweaked V1 cards, character passives, and Pia reactions', () => {
    const scenarios = [
      { char: 'CHR-01' as const, phase: 'Pagi' as const, card: 'TEK_28' as const, conds: [{ key: 'buff_ivy_lee', name: 'Ivy', durationTurns: 2 }] },
      { char: 'CHR-01' as const, phase: 'Malam' as const, card: 'TEK_01' as const, conds: [] },
      { char: 'CHR-02' as const, phase: 'Malam' as const, card: 'TEK_07' as const, conds: [] },
      { char: 'CHR-02' as const, phase: 'Malam' as const, card: 'TEK_17' as const, conds: [] },
      { char: 'CHR-02' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [] },
      { char: 'CHR-03' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [] },
      { char: 'CHR-03' as const, phase: 'Siang' as const, card: 'TEK_06' as const, conds: [] },
      { char: 'CHR-05' as const, phase: 'Siang' as const, card: 'TEK_24' as const, conds: [] },
      { char: 'CHR-06' as const, phase: 'Sore' as const, card: 'TEK_01' as const, conds: [{ key: 'theZone', name: 'The Zone', durationTurns: 3 }] },
      { char: 'CHR-01' as const, phase: 'Siang' as const, card: 'TEK_15' as const, conds: [] },
      { char: 'CHR-01' as const, phase: 'Malam' as const, card: 'TEK_33' as const, conds: [] },
      { char: 'CHR-01' as const, phase: 'Sore' as const, card: 'TEK_33' as const, conds: [] },
      { char: 'CHR-01' as const, phase: 'Siang' as const, card: 'TEK_20' as const, conds: [] },
      { char: 'CHR-01' as const, phase: 'Pagi' as const, card: 'TEK_05' as const, conds: [{ key: 'seinfeld_streak', name: 'Seinfeld Streak x1', durationTurns: 2 }] },
      { char: 'CHR-01' as const, phase: 'Siang' as const, card: 'TEK_32' as const, conds: [] },
      { char: 'CHR-12' as const, phase: 'Pagi' as const, card: 'TEK_01' as const, conds: [], pia: 'piranhaSolution' as const },
      { char: 'CHR-12' as const, phase: 'Malam' as const, card: 'TEK_01' as const, conds: [], pia: 'zieglerNattaPolymerization' as const },
      { char: 'CHR-12' as const, phase: 'Pagi' as const, card: 'TEK_01' as const, conds: [], pia: 'acidicTitrationCurve' as const },
      { char: 'CHR-12' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [], pia: 'grignardReagentSynthesis' as const },
      { char: 'CHR-12' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [], pia: 'phosphateBufferedSaline' as const },
      { char: 'CHR-12' as const, phase: 'Siang' as const, card: 'TEK_19' as const, conds: [], pia: 'alkalineBufferSalt' as const },
      { char: 'CHR-12' as const, phase: 'Pagi' as const, card: 'TEK_01' as const, conds: [], pia: 'fractionalCrystallization' as const },
      { char: 'CHR-12' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [], pia: 'hydroxideFlocculation' as const },
      { char: 'CHR-12' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [], pia: 'fischerEsterification' as const },
      { char: 'CHR-12' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [], pia: 'leChatelierEquilibrium' as const, stress: 3 },
      { char: 'CHR-12' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [], pia: 'leChatelierEquilibrium' as const, stress: 8 },
      { char: 'CHR-07' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [{ key: 'buff_conscious', name: 'Conscious', durationTurns: 2 }, { key: 'buff_subconscious', name: 'Subconscious', durationTurns: 2 }] },
      { char: 'CHR-07' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [], isOverwhelmed: true, stress: 9 },
      { char: 'CHR-08' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [] },
      { char: 'CHR-09' as const, phase: 'Siang' as const, card: 'TEK_01' as const, conds: [], judgementCyclesLeft: 2 },
      { char: 'CHR-11' as const, phase: 'Siang' as const, card: 'TEK_19' as const, conds: [], isStudioCharrette: true },
      { char: 'CHR-11' as const, phase: 'Siang' as const, card: 'TEK_19' as const, conds: [], cycle: 5 },
    ]

    for (const sc of scenarios) {
      const base = createInitialRunState(sc.char, 777)
      const task = { ...base.activeTasks[0], progress: 0, targetProgress: 120 }
      const course = task.course
      const run = {
        ...base,
        cycle: sc.cycle ?? base.cycle,
        phase: sc.phase,
        piaActiveReaction: sc.pia ?? base.piaActiveReaction,
        isOverwhelmed: sc.isOverwhelmed ?? base.isOverwhelmed,
        judgementCyclesLeft: sc.judgementCyclesLeft ?? base.judgementCyclesLeft,
        isStudioCharrette: sc.isStudioCharrette ?? base.isStudioCharrette,
        stats: {
          energy: sc.card === 'TEK_24' ? 10 : sc.card === 'TEK_33' ? 4 : 8,
          joy: sc.card === 'TEK_24' ? 9 : 6,
          stress: sc.stress ?? (sc.card === 'TEK_33' ? 7 : 3),
        },
        activeTasks: [task],
        courseUnderstanding: sc.char === 'CHR-09'
          ? { [course]: 0 }
          : { ...base.courseUnderstanding, [course]: 60 },
        activeConditions: sc.conds,
        actionHistory: sc.card === 'TEK_32' ? [{
          id: 'prev', cycle: 1, phase: 'Pagi' as const, type: 'CARD' as const,
          title: 'Pomodoro', description: 'prev study', deltaStats: { energy: -2, joy: -1, stress: 2 },
        }] : [],
      }

      const cardData = getTechniqueData(sc.card)!
      const preview = calcEffectiveCardStats(cardData, run, task.id)
      const { nextRun } = applyTechniqueToRun(run, sc.card, task.id)
      const updatedTask = nextRun.activeTasks.find((t) => t.id === task.id)!

      const actualProg = updatedTask.progress - task.progress
      const actualUnd = (nextRun.courseUnderstanding[course] ?? 0) - (run.courseUnderstanding[course] ?? 0)
      const actualEnergy = nextRun.stats.energy - run.stats.energy
      const actualJoy = nextRun.stats.joy - run.stats.joy
      const actualStress = nextRun.stats.stress - run.stats.stress

      expect(actualProg, `${sc.char}/${sc.phase}/${sc.card}/${sc.pia ?? ''} prog`).toBe(preview.progress)
      expect(actualUnd, `${sc.char}/${sc.phase}/${sc.card}/${sc.pia ?? ''} und`).toBe(preview.understanding)
      expect(actualEnergy, `${sc.char}/${sc.phase}/${sc.card}/${sc.pia ?? ''} energy`).toBe(preview.energy)
      expect(actualJoy, `${sc.char}/${sc.phase}/${sc.card}/${sc.pia ?? ''} joy`).toBe(preview.joy)
      expect(actualStress, `${sc.char}/${sc.phase}/${sc.card}/${sc.pia ?? ''} stress`).toBe(preview.stress)
    }
  })
})
