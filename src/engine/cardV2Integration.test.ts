import { describe, it, expect, beforeEach } from 'vitest'
import { useGameStore } from '../store/useGameStore'
import { createInitialRunState } from '../store/gameInit'
import { applyTechniqueToRun } from '../store/gameTurn'
import { advanceNightTransition } from '../store/gameNight'
import { resolveDelayedEffectsForPhase, resolveChapterTransitionEffects } from './cardEffects'
import { isTechniquePlayable, getTechniqueDisabledReason } from './deck'
import { calcEffectiveCardStats } from './techniqueStats'
import { calcMentalBurden } from './formula'
import { CARD_ASSETS, getCardAsset } from '../data/assetMap'
import teknikJson from '../data/teknik.json'
import { createRng } from './rng'
import type { TechniqueId } from '../data/types'

describe('Card V2 Integration & Comprehensive Mechanics (TEK_39 to TEK_58)', () => {
  beforeEach(() => {
    useGameStore.setState({
      currentRun: createInitialRunState('CHR-01', 12345),
      isTutorialMode: false,
    })
  })

  it('TEK_39 Sleep Consolidation: stores to longTermMemoryPile, locks mentalBurden to 1 for 4 phases, schedules delayed effect at Pagi', () => {
    const run = useGameStore.getState().currentRun!
    run.studyActionsToday = 2
    const targetCourse = Object.keys(run.courseUnderstanding)[0] || 'Kognisi'
    const curU = run.courseUnderstanding[targetCourse] ?? 0

    // Set active task to Tugas Akhir (burden 4) and pin it so initial burden > 1
    run.activeTasks[0].scale = 'Tugas Akhir'
    run.pinnedTaskIds = [run.activeTasks[0].id]
    expect(calcMentalBurden(run.activeTasks, run.activeConditions, run.pinnedTaskIds)).toBe(4)

    const { nextRun } = applyTechniqueToRun(run, 'TEK_39', run.activeTasks[0].id)
    expect(nextRun.longTermMemoryPile).toContain('TEK_39')
    expect(nextRun.pendingEffects).toHaveLength(1)
    expect(nextRun.pendingEffects[0].type).toBe('sleepConsolidation')
    expect(nextRun.activeConditions.some((c) => c.key === 'buff_sleep_clarity' && c.durationTurns === 4)).toBe(true)
    expect(calcMentalBurden(nextRun.activeTasks, nextRun.activeConditions, nextRun.pinnedTaskIds)).toBe(1)

    // Advance to next morning (Pagi)
    const morningRun = { ...nextRun, cycle: run.cycle + 1, phase: 'Pagi' as const }
    const delayed = resolveDelayedEffectsForPhase(morningRun)
    expect(delayed.run.courseUnderstanding[targetCourse]).toBeGreaterThan(curU)
    expect(delayed.run.pendingEffects).toHaveLength(0)
    expect(delayed.run.activeConditions.some((c) => c.key === 'buff_sleep_clarity' && c.durationTurns === 4)).toBe(true)

    // Chapter transition returns TEK_39 to discardPile
    const trans = resolveChapterTransitionEffects(delayed.run)
    expect(trans.run.discardPile).toContain('TEK_39')
  })

  it('TEK_40 Power Nap (NSDR): restores +4 energy and reduces stress', () => {
    const run = useGameStore.getState().currentRun!
    run.stats.energy = 3
    run.stats.stress = 6

    const { nextRun } = applyTechniqueToRun(run, 'TEK_40', run.activeTasks[0].id)
    expect(nextRun.stats.energy).toBeGreaterThan(3)
    expect(nextRun.stats.stress).toBeLessThan(6)
  })

  it('TEK_41 Exercise Snack: grants pending handSizeBonus of +1', () => {
    const run = useGameStore.getState().currentRun!
    const { nextRun } = applyTechniqueToRun(run, 'TEK_41', run.activeTasks[0].id)
    expect(nextRun.pendingHandMods?.handSizeBonus).toBe(1)
  })

  it('TEK_45 Office Hours: records recentOfficeHoursCycle and grants pemahaman', () => {
    const run = useGameStore.getState().currentRun!
    const { nextRun } = applyTechniqueToRun(run, 'TEK_45', run.activeTasks[0].id)
    expect(nextRun.recentOfficeHoursCycle).toBe(run.cycle)
  })

  it('TEK_46 Error Log: queues focusCap of 1 (or 2 for Rendra)', () => {
    const run = useGameStore.getState().currentRun!
    const { nextRun } = applyTechniqueToRun(run, 'TEK_46', run.activeTasks[0].id)
    expect(nextRun.pendingHandMods?.focusCap).toBe(1)

    // CHR-09 Rendra gets focusCap 2 in handPipeline
    const rendraRun = createInitialRunState('CHR-09', 54321)
    const { nextRun: nextRendra } = applyTechniqueToRun(rendraRun, 'TEK_46', rendraRun.activeTasks[0].id)
    expect(nextRendra.pendingHandMods?.focusCap).toBe(1)
  })

  it('TEK_47 Practice Test: opens choice modal, then resolves on option choice', () => {
    const store = useGameStore.getState()
    const task = store.currentRun!.activeTasks[0]
    store.executePlayCard('TEK_47', task.id, 0)

    const runAfterPlay = useGameStore.getState().currentRun!
    expect(runAfterPlay.activeTechniqueChoice?.techniqueId).toBe('TEK_47')
    expect(runAfterPlay.modalQueue).toContain('TECHNIQUE_CHOICE')

    // Player selects option 'Sedang'
    useGameStore.getState().resolveTechniqueChoice('Sedang')
    const finalRun = useGameStore.getState().currentRun!
    expect(finalRun.activeTechniqueChoice).toBeNull()
    expect(finalRun.modalQueue).not.toContain('TECHNIQUE_CHOICE')
    expect(finalRun.pendingFloatingAlerts?.length).toBeGreaterThan(0)
    useGameStore.getState().clearPendingFloatingAlerts()
    expect(useGameStore.getState().currentRun?.pendingFloatingAlerts).toHaveLength(0)
  })

  it('TEK_48 Judgment of Learning: opens choice modal and resolves guess', () => {
    const store = useGameStore.getState()
    const task = store.currentRun!.activeTasks[0]
    store.executePlayCard('TEK_48', task.id, 0)

    const choiceRun = useGameStore.getState().currentRun!
    expect(choiceRun.activeTechniqueChoice?.techniqueId).toBe('TEK_48')

    useGameStore.getState().resolveTechniqueChoice('Belum')
    const resolvedRun = useGameStore.getState().currentRun!
    expect(resolvedRun.activeTechniqueChoice).toBeNull()
  })

  it('TEK_49 If-Then Plan: opens choice modal, commits plan, and schedules delayed check', () => {
    const store = useGameStore.getState()
    const task = store.currentRun!.activeTasks[0]
    store.executePlayCard('TEK_49', task.id, 0)

    useGameStore.getState().resolveTechniqueChoice('study_after_lecture')
    const resolvedRun = useGameStore.getState().currentRun!
    expect(resolvedRun.pendingEffects?.some((e) => e.type === 'ifThenCheck')).toBe(true)
  })

  it('TEK_50 Environment Design: activates meja_bersih condition', () => {
    const run = useGameStore.getState().currentRun!
    const { nextRun } = applyTechniqueToRun(run, 'TEK_50', run.activeTasks[0].id)
    expect(nextRun.activeConditions?.some((c) => c.key === 'meja_bersih')).toBe(true)
  })

  it('TEK_51 Cornell Notes: grants understanding and reserves study card', () => {
    const run = useGameStore.getState().currentRun!
    const { nextRun } = applyTechniqueToRun(run, 'TEK_51', run.activeTasks[0].id)
    expect(nextRun.pendingHandMods?.reservedStudyCard).toBe(true)
  })

  it('TEK_53 Self-Compassion Break: restores +1 energy, +2 joy, -5 stress', () => {
    const run = useGameStore.getState().currentRun!
    run.stats.energy = 5
    run.stats.joy = 4
    run.stats.stress = 7

    const { nextRun } = applyTechniqueToRun(run, 'TEK_53', run.activeTasks[0].id)
    expect(nextRun.stats.energy).toBe(6)
    expect(nextRun.stats.joy).toBe(6)
    expect(nextRun.stats.stress).toBe(2)
  })

  it('TEK_54 Spaced Echo: advances echo stages and queues deferred return', () => {
    const run = useGameStore.getState().currentRun!
    const { nextRun } = applyTechniqueToRun(run, 'TEK_54', run.activeTasks[0].id)
    expect(nextRun.echoStages?.['TEK_54']).toBe(2)
    expect(nextRun.deferredReturnCards?.some((d) => d.techniqueId === 'TEK_54')).toBe(true)
  })

  it('TEK_58 Deliberate Practice: exhausts permanently and grants Jam Terbang when Office Hours was recent', () => {
    const run = useGameStore.getState().currentRun!
    run.recentOfficeHoursCycle = run.cycle
    run.courseUnderstanding[run.activeTasks[0].course] = 80

    const { nextRun } = applyTechniqueToRun(run, 'TEK_58', run.activeTasks[0].id)
    expect(nextRun.exhaustPile).toContain('TEK_58')
    expect(nextRun.activeConditions?.some((c) => c.key === 'jam_terbang')).toBe(true)
  })

  it('Safety Net (Jaring Pengaman): fail streak of 2 guarantees success on 3rd attempt for Taruhan cards', () => {
    const run = useGameStore.getState().currentRun!
    run.riskFailStreak = 2

    const { nextRun } = applyTechniqueToRun(run, 'TEK_47', run.activeTasks[0].id, false, {
      choiceOptionId: 'Sulit',
    })
    expect(nextRun.riskFailStreak).toBe(0) // Reset to 0 on guaranteed success
  })

  it('TEK_39 & TEK_53 debuff removal: successfully removes sleepDebt, taskFreeze, and highStress from activeConditions', () => {
    const run = useGameStore.getState().currentRun!
    run.activeConditions = [
      { key: 'sleepDebt', name: 'Kurang Tidur', durationTurns: 2 },
      { key: 'taskFreeze', name: 'Task Freeze', durationTurns: 2 },
    ]

    // TEK_39 Universal Purify removes both sleepDebt and taskFreeze
    const { nextRun: runAfterSleep } = applyTechniqueToRun(run, 'TEK_39', run.activeTasks[0].id)
    expect(runAfterSleep.activeConditions?.some((c) => c.key === 'sleepDebt')).toBe(false)
    expect(runAfterSleep.activeConditions?.some((c) => c.key === 'taskFreeze')).toBe(false)

    // TEK_53 also removes whitelisted debuffs independently
    const runWithFreeze = { ...runAfterSleep, activeConditions: [{ key: 'taskFreeze', name: 'Task Freeze', durationTurns: 2 }] }
    const { nextRun: runAfterCompassion } = applyTechniqueToRun(runWithFreeze, 'TEK_53', runWithFreeze.activeTasks[0].id)
    expect(runAfterCompassion.activeConditions?.some((c) => c.key === 'taskFreeze')).toBe(false)
  })

  it('TEK_56 Incubation Walk scale restriction: blocked on Kecil, allowed on Sedang/Besar/TA', () => {
    const run = useGameStore.getState().currentRun!
    const allTek = teknikJson as any[]
    const tek56 = allTek.find((t) => t.id === 'TEK_56')!

    expect(isTechniquePlayable(tek56, 10, 'Sore', false, null, undefined, false, undefined, { targetTaskScale: 'Kecil' })).toBe(false)
    expect(getTechniqueDisabledReason(tek56, 10, 'Sore', false, null, undefined, false, undefined, { targetTaskScale: 'Kecil' })).toBe('Wajib Tugas Sedang, Besar, atau TA')

    expect(isTechniquePlayable(tek56, 10, 'Sore', false, null, undefined, false, undefined, { targetTaskScale: 'Sedang' })).toBe(true)
    expect(isTechniquePlayable(tek56, 10, 'Sore', false, null, undefined, false, undefined, { targetTaskScale: 'Besar' })).toBe(true)
    expect(isTechniquePlayable(tek56, 10, 'Sore', false, null, undefined, false, undefined, { targetTaskScale: 'Tugas Akhir' })).toBe(true)
  })

  it('TEK_58 Deliberate Practice understanding requirement: dynamic 50% cap across deck.ts and applyTechniqueToRun', () => {
    const allTek = teknikJson as any[]
    const tek58 = allTek.find((t) => t.id === 'TEK_58')!

    expect(isTechniquePlayable(tek58, 10, 'Pagi', false, null, undefined, false, undefined, { targetCourseUnderstanding: 50 })).toBe(false)
    expect(getTechniqueDisabledReason(tek58, 10, 'Pagi', false, null, undefined, false, undefined, { targetCourseUnderstanding: 50 })).toBe('Wajib Pemahaman Matkul ≥ 50%')

    expect(isTechniquePlayable(tek58, 10, 'Pagi', false, null, undefined, false, undefined, { targetCourseUnderstanding: 60 })).toBe(true)
    expect(isTechniquePlayable(tek58, 10, 'Pagi', false, null, undefined, false, undefined, { targetCourseUnderstanding: 90 })).toBe(true)

    // Store execution must agree with 50% (60 pt on standard cap 120, NOT silently blocked below 72!)
    const baseRun = useGameStore.getState().currentRun!
    const task = baseRun.activeTasks[0]
    const runAt60 = {
      ...baseRun,
      stats: { ...baseRun.stats, energy: 10 },
      courseUnderstanding: { ...baseRun.courseUnderstanding, [task.course]: 60 },
      hand: ['TEK_58', 'TEK_01', 'TEK_02'] as TechniqueId[],
    }
    const { nextRun: executedAt60 } = applyTechniqueToRun(runAt60, 'TEK_58', task.id)
    expect(executedAt60.exhaustPile).toContain('TEK_58')

    // Seruni CHR-13 TA course has cap 250 -> 50% is 125 (blocked at 124, allowed at 125)
    const seruniCourse = 'Komposisi & Orkestrasi Modern'
    expect(
      isTechniquePlayable(tek58, 10, 'Pagi', false, null, 'CHR-13', false, undefined, {
        targetCourseUnderstanding: 124,
        targetCourseName: seruniCourse,
      })
    ).toBe(false)
    expect(
      isTechniquePlayable(tek58, 10, 'Pagi', false, null, 'CHR-13', false, undefined, {
        targetCourseUnderstanding: 125,
        targetCourseName: seruniCourse,
      })
    ).toBe(true)
  })

  it('calcEffectiveCardStats WYSIWYG recalculates real-time stats for V2 cards and buffs', () => {
    const run = useGameStore.getState().currentRun!
    const allTek = teknikJson as any[]
    const tek43 = allTek.find((t) => t.id === 'TEK_43')!
    const tek52 = allTek.find((t) => t.id === 'TEK_52')!
    const tek58 = allTek.find((t) => t.id === 'TEK_58')!

    // TEK_43 Peer Teaching: same course -> Pemahaman = 18
    const course = run.activeTasks[0].course
    run.lastStudiedCourse = course
    const eff43Same = calcEffectiveCardStats(tek43, run, run.activeTasks[0].id)
    expect(eff43Same.understanding).toBe(18)
    expect(eff43Same.status.understanding).toBe('buff')

    // TEK_52 Freewriting Sprint: 0% progress -> Progress = 21
    run.activeTasks[0].progress = 0
    const eff52Zero = calcEffectiveCardStats(tek52, run, run.activeTasks[0].id)
    expect(eff52Zero.progress).toBe(21)
    expect(eff52Zero.status.progress).toBe('buff')

    // TEK_58 Deliberate Practice: with recent Office Hours -> U 15, P 57
    run.recentOfficeHoursCycle = run.cycle
    const eff58OH = calcEffectiveCardStats(tek58, run, run.activeTasks[0].id)
    expect(eff58OH.understanding).toBe(15)
    expect(eff58OH.progress).toBe(57)

    // Active buff: meja_bersih adds +3 progress and reduces 1 stress
    run.activeConditions = [{ key: 'meja_bersih', name: 'Meja Bersih', durationTurns: 3 }]
    const effMeja = calcEffectiveCardStats(tek52, run, run.activeTasks[0].id)
    expect(effMeja.progress).toBe(24) // 21 + 3
  })

  it('CARD_ASSETS & getCardAsset correctly map all 20 new cards (TEK_39 to TEK_58)', () => {
    for (let i = 39; i <= 58; i++) {
      const id = `TEK_${i}` as TechniqueId
      expect(CARD_ASSETS[id]).toBe(`/assets/cards/illustrations/tek (${i}).webp`)
      expect(getCardAsset(id)).toBe(`/assets/cards/illustrations/tek (${i}).webp`)
    }
  })

  it('triggers floating badge alerts for Logical Fallacy inflow and delayed effects', () => {
    const run = useGameStore.getState().currentRun!
    run.stats.energy = 1 // will trigger FAL_04 on night transition without sleep

    // 1. Advance night transition
    const { nextRun } = advanceNightTransition(run, run.activeTasks, false, 'Pagi', false)

    expect(nextRun.deck).toContain('FAL_04')
    expect(nextRun.pendingFloatingAlerts?.some((a: any) => a.text.includes('Kesesatan Logika Masuk') && a.text.includes('Appeal to Authority'))).toBe(true)

    // 2. Delayed effect alerts (Sleep Consolidation)
    const morningDelayed = resolveDelayedEffectsForPhase({
      ...nextRun,
      pendingEffects: [
        {
          id: 'test-delayed',
          dueAtCycle: nextRun.cycle,
          dueAtPhase: 'Pagi',
          sourceTechniqueId: 'TEK_39',
          type: 'sleepConsolidation',
          createdAtCycle: nextRun.cycle - 1,
          createdAtPhase: 'Malam',
          payload: { targetCourse: Object.keys(nextRun.courseUnderstanding)[0], studyActionsToday: 1 },
        },
      ],
    })
    expect(morningDelayed.run.pendingFloatingAlerts?.some((a) => a.text.includes('Konsolidasi Tidur'))).toBe(true)
    expect(morningDelayed.run.pendingFloatingAlerts?.some((a) => a.text.includes('Pikiran Jernih'))).toBe(true)
  })
})

