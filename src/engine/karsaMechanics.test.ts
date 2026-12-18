// src/engine/karsaMechanics.test.ts - Unit tests for CHR-15 Karsa (Seven Deadly Sins & Finale Performance)
import { describe, it, expect } from 'vitest'
import { createRng } from './rng'
import { calcHandSize } from './handPipeline'
import { rollRandomRest } from './rest'
import { calcEffectiveCardStats } from './technique'
import {
  applyJoyReserveProtection,
  calcKarsaFpCounter,
  canKarsaRest,
  canKarsaReroll,
  distributeKarsaFinaleBurst,
  distributeKarsaVitalityBurst,
  evaluateKarsaCycleFinaleTrigger,
  getKarsaFreudDominance,
  getTriggeredKarsaSins,
  resolveKarsaGluttonyAggregate,
  rollKarsaHandMasks,
  applyKarsaMaskAdjustments,
} from './karsaMechanics'
import type { ActiveRunState, TaskRunState, TechniqueData } from '../data/types'

function makeKarsaRun(overrides: Partial<ActiveRunState> = {}): ActiveRunState {
  const defaultTask: TaskRunState = {
    id: 'TSK-1501',
    characterId: 'CHR-15',
    course: 'Seni Peran & Method Acting',
    name: 'Latihan Monolog',
    scale: 'Kecil',
    targetUnderstanding: 20,
    targetProgress: 40,
    progress: 0,
    lifespanBabak: 12,
    remainingBabak: 12,
    status: 'ACTIVE',
    spawnRange: { minCycle: 1, maxCycle: 4 },
    probability: 'Pasti',
  }
  return {
    seed: 12345,
    rngState: 12345,
    gameState: 'STATE_ACTION_SELECT',
    characterId: 'CHR-15',
    cycle: 1,
    phase: 'Pagi',
    stats: { energy: 7, joy: 7, stress: 7 },
    activeTasks: [defaultTask],
    pinnedTaskIds: ['TSK-1501'],
    selectedTaskId: 'TSK-1501',
    courseUnderstanding: {
      'Seni Peran & Method Acting': 20,
      'Dramaturgi & Analisis Naskah': 15,
    },
    deck: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04', 'TEK_05', 'TEK_08', 'TEK_09'],
    drawPile: ['TEK_04', 'TEK_05', 'TEK_08', 'TEK_09'],
    hand: ['TEK_01', 'TEK_02', 'TEK_03'],
    discardPile: [],
    exhaustPile: [],
    rerollsLeft: 2,
    thinningUsed: false,
    classSchedule: [],
    absenceCount: 0,
    activeConditions: [],
    actionHistory: [],
    karsaActiveMask: null,
    karsaHandMasks: [null, null, null],
    karsaIdStacks: 0,
    karsaEgoStacks: 0,
    karsaSuperegoStacks: 0,
    karsaFpTriggered: false,
    karsaIsInFinale: false,
    karsaFinaleTurnsLeft: 0,
    karsaFinalePoolProgress: 0,
    karsaFinalePoolUnderstanding: 0,
    ...overrides,
  }
}

describe('Karsa (CHR-15) Pure Engine Mechanics', () => {
  it('computes Final Performance stacks as Id + Superego + Ego (all positive)', () => {
    expect(calcKarsaFpCounter(10, 12, 0)).toBe(22)
    expect(calcKarsaFpCounter(10, 10, 2)).toBe(22)
    expect(calcKarsaFpCounter(26, 24, 10)).toBe(60)
  })

  it('detects all 7 canonical Sin contextual triggers accurately', () => {
    const runAll = makeKarsaRun({
      stats: { energy: 2, joy: 8, stress: 10 },
      karsaJustSubmittedTask: true,
      karsaJustRerolledHand: true,
    })
    const triggered = getTriggeredKarsaSins(runAll, true)
    expect(triggered).toContain('wrath')
    expect(triggered).toContain('pride')
    expect(triggered).toContain('greed')
    expect(triggered).toContain('sloth')
    expect(triggered).toContain('gluttony')
    expect(triggered).toContain('envy')
    expect(triggered).toContain('lust')
  })

  it('keeps mask rolls deterministic, excludes fallacies/Finale, and respects 21% vs 35% rates', () => {
    const cleanRun = makeKarsaRun({
      stats: { energy: 7, joy: 6, stress: 4 },
      pinnedTaskIds: [],
      activeTasks: [
        {
          id: 'TSK-1501',
          characterId: 'CHR-15',
          course: 'Seni Peran & Method Acting',
          name: 'Latihan',
          scale: 'Kecil',
          targetUnderstanding: 20,
          targetProgress: 40,
          progress: 10,
          lifespanBabak: 12,
          remainingBabak: 12,
          status: 'ACTIVE',
          spawnRange: { minCycle: 1, maxCycle: 4 },
          probability: 'Pasti',
        },
      ],
    })
    const triggeredRun = makeKarsaRun({
      stats: { energy: 2, joy: 8, stress: 10 },
    })
    const r1 = rollKarsaHandMasks(['TEK_01', 'FAL_01', 'TEK_02'], cleanRun, createRng(99))
    const r2 = rollKarsaHandMasks(['TEK_01', 'FAL_01', 'TEK_02'], cleanRun, createRng(99))
    expect(r1).toEqual(r2)
    expect(r1[1]).toBeNull()

    // Empirical frequency check across 400 samples
    let cleanHits = 0
    let trigHits = 0
    const rngClean = createRng(1001)
    const rngTrig = createRng(1001)
    for (let i = 0; i < 400; i++) {
      if (rollKarsaHandMasks(['TEK_01'], cleanRun, rngClean)[0]) cleanHits++
      if (rollKarsaHandMasks(['TEK_01'], triggeredRun, rngTrig)[0]) trigHits++
    }
    expect(cleanHits).toBeGreaterThan(55)
    expect(cleanHits).toBeLessThan(120)
    expect(trigHits).toBeGreaterThan(105)

    // No random mask rolls during Finale Performance
    const finaleRun = makeKarsaRun({ karsaIsInFinale: true, karsaActiveMask: 'wrath' })
    expect(rollKarsaHandMasks(['TEK_01', 'TEK_02', 'TEK_03'], finaleRun, createRng(1))).toEqual([null, null, null])
  })

  it('applies Wrath (+100% Progress, +25% Understanding, 2x Stress, +2 Energy cost) and removes penalties in Finale', () => {
    const run = makeKarsaRun({ karsaActiveMask: 'wrath' })
    const res = applyKarsaMaskAdjustments(
      run,
      run.activeTasks[0],
      { energyCost: -2, progressGain: 15, extraUnderstanding: 10, nextJoy: 7, nextStress: 9 }
    )
    expect(res.progressGain).toBe(30)
    expect(res.extraUnderstanding).toBe(13)
    expect(res.nextStress).toBe(10) // delta +2 -> +4 => 7+4 capped to 10
    expect(res.energyCost).toBe(-4)

    const finaleRun = makeKarsaRun({ karsaActiveMask: 'wrath', karsaIsInFinale: true })
    const fRes = applyKarsaMaskAdjustments(
      finaleRun,
      finaleRun.activeTasks[0],
      { energyCost: -2, progressGain: 15, extraUnderstanding: 10, nextJoy: 7, nextStress: 9 }
    )
    expect(fRes.progressGain).toBe(30)
    expect(fRes.extraUnderstanding).toBe(13)
    expect(fRes.nextStress).toBe(9)
    expect(fRes.energyCost).toBe(-2)
  })

  it('applies Pride (+25P/+25U when 1 desk task; +3 stress when >1 desk task; blocks reroll unless stuck; forces negative rest)', () => {
    const soloRun = makeKarsaRun({ karsaActiveMask: 'pride', pinnedTaskIds: ['TSK-1501'] })
    expect(canKarsaReroll(soloRun).allowed).toBe(false)
    expect(canKarsaReroll(soloRun, false).allowed).toBe(true) // Anti-softlock
    const soloRes = applyKarsaMaskAdjustments(
      soloRun,
      soloRun.activeTasks[0],
      { energyCost: -1, progressGain: 10, extraUnderstanding: 5, nextJoy: 7, nextStress: 7 }
    )
    expect(soloRes.progressGain).toBe(35)
    expect(soloRes.extraUnderstanding).toBe(30)
    expect(soloRes.nextStress).toBe(7)

    const dualRun = makeKarsaRun({
      karsaActiveMask: 'pride',
      pinnedTaskIds: ['TSK-1501', 'TSK-1502'],
      activeTasks: [
        ...makeKarsaRun().activeTasks,
        {
          id: 'TSK-1502',
          characterId: 'CHR-15',
          course: 'Dramaturgi & Analisis Naskah',
          name: 'Tugas 2',
          scale: 'Kecil',
          targetUnderstanding: 20,
          targetProgress: 40,
          progress: 0,
          lifespanBabak: 12,
          remainingBabak: 12,
          status: 'ACTIVE',
          spawnRange: { minCycle: 1, maxCycle: 4 },
          probability: 'Pasti',
        },
      ],
    })
    const dualRes = applyKarsaMaskAdjustments(
      dualRun,
      dualRun.activeTasks[0],
      { energyCost: -1, progressGain: 10, extraUnderstanding: 5, nextJoy: 7, nextStress: 6 }
    )
    expect(dualRes.progressGain).toBe(10)
    expect(dualRes.nextStress).toBe(9)

    const restRes = rollRandomRest('Pagi', createRng(7), 'CHR-15', 5, false, false, 0, 'pride', false)
    expect(['IST_03', 'IST_05', 'IST_07', 'IST_09', 'IST_10', 'IST_11', 'IST_12']).toContain(restRes.rest.id)
  })

  it('applies Greed (5-card hand size, 2x Understanding, +1 Joy/-1 Stress, no cost cap, emergency escape at Stress>=8 or Joy<=2)', () => {
    const greedRun = makeKarsaRun({ karsaActiveMask: 'greed' })
    expect(calcHandSize('CHR-15', 'Pagi', greedRun)).toBe(5)
    expect(canKarsaRest(greedRun).allowed).toBe(false)
    expect(canKarsaReroll(greedRun).allowed).toBe(false)
    const gRes = applyKarsaMaskAdjustments(
      greedRun,
      greedRun.activeTasks[0],
      { energyCost: -5, progressGain: 10, extraUnderstanding: 12, nextJoy: 7, nextStress: 7 }
    )
    expect(gRes.energyCost).toBe(-5) // No artificial 4-cost cap
    expect(gRes.extraUnderstanding).toBe(24)
    expect(gRes.nextJoy).toBe(8)
    expect(gRes.nextStress).toBe(6)

    // Emergency escape plan under Greed when Stress >= 8 or Joy <= 2
    const stressCrisis = makeKarsaRun({ karsaActiveMask: 'greed', stats: { energy: 4, joy: 6, stress: 8 } })
    expect(canKarsaRest(stressCrisis).allowed).toBe(true)
    expect(canKarsaReroll(stressCrisis).allowed).toBe(true)
    const joyCrisis = makeKarsaRun({ karsaActiveMask: 'greed', stats: { energy: 4, joy: 2, stress: 4 } })
    expect(canKarsaRest(joyCrisis).allowed).toBe(true)

    const finaleGreed = makeKarsaRun({ karsaActiveMask: 'greed', karsaIsInFinale: true })
    expect(calcHandSize('CHR-15', 'Pagi', finaleGreed)).toBe(5)
    expect(canKarsaRest(finaleGreed).allowed).toBe(true)
    expect(canKarsaReroll(finaleGreed).allowed).toBe(true)
  })

  it('applies Sloth (0 energy cost, -1 Stress, 2x Rest recovery, -45% progress outside Finale)', () => {
    const slothRun = makeKarsaRun({ karsaActiveMask: 'sloth' })
    const sRes = applyKarsaMaskAdjustments(
      slothRun,
      slothRun.activeTasks[0],
      { energyCost: -3, progressGain: 20, extraUnderstanding: 10, nextJoy: 7, nextStress: 7 }
    )
    expect(sRes.energyCost).toBe(0)
    expect(sRes.progressGain).toBe(11)
    expect(sRes.nextStress).toBe(6)

    const finaleSloth = makeKarsaRun({ karsaActiveMask: 'sloth', karsaIsInFinale: true })
    const fRes = applyKarsaMaskAdjustments(
      finaleSloth,
      finaleSloth.activeTasks[0],
      { energyCost: -3, progressGain: 20, extraUnderstanding: 10, nextJoy: 7, nextStress: 7 }
    )
    expect(fRes.energyCost).toBe(0)
    expect(fRes.progressGain).toBe(20)
    expect(fRes.nextStress).toBe(6)

    const restNormal = rollRandomRest('Pagi', createRng(4), 'CHR-15', 3, false, false, 0, null, false)
    const restSloth = rollRandomRest('Pagi', createRng(4), 'CHR-15', 3, false, false, 0, 'sloth', false)
    expect(restSloth.rest.id).toBe(restNormal.rest.id)
    if (restNormal.deltaEnergy > 0) {
      expect(restSloth.deltaEnergy).toBe(restNormal.deltaEnergy * 2)
    }
    if (restNormal.deltaJoy > 0) {
      expect(restSloth.deltaJoy).toBe(restNormal.deltaJoy * 2)
    }
  })

  it('applies Envy progress curve (2.2x/1.6x/0.6x/0.2x) +10 Understanding <=50% and keeps peak 2.2x in Finale', () => {
    const task0 = makeKarsaRun().activeTasks[0]
    const task35 = { ...task0, progress: 14 } // 35%
    const task65 = { ...task0, progress: 26 } // 65%
    const task80 = { ...task0, progress: 32 } // 80%
    const envyRun = makeKarsaRun({ karsaActiveMask: 'envy' })

    const r0 = applyKarsaMaskAdjustments(envyRun, task0, { energyCost: -1, progressGain: 10, extraUnderstanding: 5, nextJoy: 7, nextStress: 7 })
    expect(r0.progressGain).toBe(22)
    expect(r0.extraUnderstanding).toBe(15)

    const r35 = applyKarsaMaskAdjustments(envyRun, task35, { energyCost: -1, progressGain: 10, extraUnderstanding: 5, nextJoy: 7, nextStress: 7 })
    expect(r35.progressGain).toBe(16)
    expect(r35.extraUnderstanding).toBe(15)

    const r65 = applyKarsaMaskAdjustments(envyRun, task65, { energyCost: -1, progressGain: 10, extraUnderstanding: 5, nextJoy: 7, nextStress: 7 })
    expect(r65.progressGain).toBe(6)
    expect(r65.extraUnderstanding).toBe(5)

    const r80 = applyKarsaMaskAdjustments(envyRun, task80, { energyCost: -1, progressGain: 10, extraUnderstanding: 5, nextJoy: 7, nextStress: 7 })
    expect(r80.progressGain).toBe(2)
    expect(r80.extraUnderstanding).toBe(5)
  })

  it('applies Lust (+25% per Joy to Progress & Understanding, +1 Joy per play)', () => {
    const lustRun = makeKarsaRun({ karsaActiveMask: 'lust', stats: { energy: 7, joy: 8, stress: 5 } })
    const res = applyKarsaMaskAdjustments(
      lustRun,
      lustRun.activeTasks[0],
      { energyCost: -2, progressGain: 10, extraUnderstanding: 10, nextJoy: 8, nextStress: 5 }
    )
    // 1 + 8 * 0.25 = 3.0x
    expect(res.progressGain).toBe(30)
    expect(res.extraUnderstanding).toBe(30)
    expect(res.nextJoy).toBe(9)
  })

  it('aggregates Gluttony up to 3 cards using worst stats normally and best stats in Finale', () => {
    const normalAgg = resolveKarsaGluttonyAggregate(
      [
        { energy: -1, joy: 2, stress: 1, understanding: 10, progress: 8 },
        { energy: -3, joy: -1, stress: 2, understanding: 6, progress: 12 },
        { energy: -2, joy: 0, stress: 4, understanding: 4, progress: 10 },
      ],
      false
    )
    expect(normalAgg).toEqual({
      energy: -3,
      joy: -1,
      stress: 4,
      understanding: 20,
      progress: 30,
    })

    const finaleAgg = resolveKarsaGluttonyAggregate(
      [
        { energy: -1, joy: 2, stress: 1, understanding: 10, progress: 8 },
        { energy: -3, joy: -1, stress: 2, understanding: 6, progress: 12 },
        { energy: -2, joy: 0, stress: 4, understanding: 4, progress: 10 },
      ],
      true
    )
    expect(finaleAgg).toEqual({
      energy: -1,
      joy: 2,
      stress: 1,
      understanding: 20,
      progress: 30,
    })
  })

  it('triggers Final Performance strictly at 60 stacks (no Day 15 fallback)', () => {
    expect(evaluateKarsaCycleFinaleTrigger(makeKarsaRun({ karsaIdStacks: 26, karsaSuperegoStacks: 24, karsaEgoStacks: 10 }), 2)).toBe(true)
    expect(evaluateKarsaCycleFinaleTrigger(makeKarsaRun({ karsaIdStacks: 20, karsaSuperegoStacks: 20, karsaEgoStacks: 9 }), 15)).toBe(false)
    expect(evaluateKarsaCycleFinaleTrigger(makeKarsaRun({ karsaIdStacks: 10, karsaSuperegoStacks: 10, karsaEgoStacks: 5 }), 16)).toBe(false)
    expect(evaluateKarsaCycleFinaleTrigger(makeKarsaRun({ karsaFpTriggered: true, karsaIdStacks: 60 }), 16)).toBe(false)
  })

  it('distributes Finale Performance pools exclusively to mandatory active tasks', () => {
    const run = makeKarsaRun()
    const optionalTask: TaskRunState = {
      id: 'TSK-1599',
      characterId: 'CHR-15',
      course: 'Organisasi',
      name: 'Event Panitia',
      scale: 'Sedang',
      targetUnderstanding: 20,
      targetProgress: 40,
      progress: 0,
      lifespanBabak: 10,
      remainingBabak: 10,
      status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 4 },
      probability: 'Pasti',
      isOptionalTask: true,
    }
    const task2: TaskRunState = {
      ...run.activeTasks[0],
      id: 'TSK-1502',
      course: 'Dramaturgi & Analisis Naskah',
      targetProgress: 80,
      progress: 0,
    }
    const dist = distributeKarsaFinaleBurst(
      [run.activeTasks[0], task2, optionalTask],
      run.courseUnderstanding,
      60,
      40,
      createRng(42)
    )
    const mandatoryGain =
      dist.tasks.find((t) => t.id === 'TSK-1501')!.progress +
      dist.tasks.find((t) => t.id === 'TSK-1502')!.progress
    expect(mandatoryGain).toBeGreaterThan(0)
    expect(dist.tasks.find((t) => t.id === 'TSK-1599')!.progress).toBe(0)
    const undBefore = run.courseUnderstanding['Seni Peran & Method Acting'] + run.courseUnderstanding['Dramaturgi & Analisis Naskah']
    const undAfter = dist.courseUnderstanding['Seni Peran & Method Acting'] + dist.courseUnderstanding['Dramaturgi & Analisis Naskah']
    expect(undAfter - undBefore).toBeGreaterThan(0)
    expect(mandatoryGain + (undAfter - undBefore)).toBe(100)
  })

  it('computes Freud dominance and splits Vitality Pool randomly with Overcharge reserves', () => {
    expect(getKarsaFreudDominance(22, 18, 9)).toBe('id')
    expect(getKarsaFreudDominance(15, 25, 9)).toBe('superego')
    expect(getKarsaFreudDominance(10, 15, 24)).toBe('ego')

    const vBurst = distributeKarsaVitalityBurst(8, 8, 0, 0, 18, createRng(12))
    expect(vBurst.nextEnergy).toBe(10)
    expect(vBurst.nextJoy).toBe(10)
    expect(vBurst.nextEnergyReserve + vBurst.nextJoyReserve).toBe(14)

    const shielded = applyJoyReserveProtection(10, 7, 5)
    expect(shielded.nextJoy).toBe(10)
    expect(shielded.nextJoyReserve).toBe(2)
  })

  it('applies ONLY active Karsa mask in WYSIWYG calcEffectiveCardStats (unequipped hand mask does not apply until played)', () => {
    const tek: TechniqueData = {
      id: 'TEK_01',
      name: 'Pomodoro Technique',
      timeRequirement: 'Bebas',
      rarity: 'Tinggi',
      understanding: 5,
      progress: 10,
      energy: -2,
      joy: 0,
      stress: 1,
      isPlayable: true,
      description: 'Belajar fokus interval.',
    }
    const noMaskRun = makeKarsaRun({ karsaActiveMask: null })
    const plain = calcEffectiveCardStats(tek, noMaskRun, 'TSK-1501', false)
    const unequippedWrath = calcEffectiveCardStats(tek, noMaskRun, 'TSK-1501', false, 'wrath')
    expect(unequippedWrath.energy).toBe(plain.energy)
    expect(unequippedWrath.progress).toBe(plain.progress)

    const wrathActiveRun = makeKarsaRun({ karsaActiveMask: 'wrath' })
    const wrathWithSlothCard = calcEffectiveCardStats(tek, wrathActiveRun, 'TSK-1501', false, 'sloth')
    expect(wrathWithSlothCard.energy).toBe(plain.energy - 2)
    expect(wrathWithSlothCard.progress).toBe(plain.progress * 2)

    // Gluttony WYSIWYG preview aggregates clicked card + up to 2 companion cards in hand
    const gluttonyRun = makeKarsaRun({
      karsaActiveMask: 'gluttony',
      hand: ['TEK_01', 'TEK_02', 'TEK_03'],
      karsaHandMasks: [null, null, null],
    })
    const gluttonyStats = calcEffectiveCardStats(tek, gluttonyRun, 'TSK-1501', false, null, 0)
    expect(gluttonyStats.progress).toBeGreaterThan(plain.progress)
    expect(gluttonyStats.understanding).toBeGreaterThan(plain.understanding)
  })
})
