import { describe, expect, it } from 'vitest'
import {
  UNDERSTANDING_CAP_SERUNI,
  getSeruniResonanceMultiplier,
} from '../data/constants'
import type { ActiveRunState, SeruniScoreSlot, TaskRunState } from '../data/types'
import { createRng } from './rng'
import {
  applySeruniPostConcertRestCap,
  appendNoteToSeruniScore,
  calcSeruniSarasvatiBonus,
  checkIsPerfectScale,
  consumeJoyWithOvercharge,
  generateSeruniHandNotes,
  isSeruniGugupPanggung,
  isSeruniTa1MissedDeadline,
  resolveSeruniBurnedNotes,
  resolveSeruniScoreExplosion,
  rollSiImprovisation,
} from './seruniMechanics'
import { applyExpertTechniqueAdjustments } from './expertMechanics'
import { canClutchSubmitTask, calcTaskDeadlineInfo, getCourseUnderstandingCap } from './formula'
import { calcEffectiveCardStats, getTechniqueData } from './technique'
import { rollGrade } from './grade'
import { selectRunTaskPool } from './taskSpawn'
import { calcHandSize } from './handPipeline'
import { resolveEnding } from './ending'

const makeTa = (overrides: Partial<TaskRunState> = {}): TaskRunState => ({
  id: 'TSK-1319',
  characterId: 'CHR-13',
  course: 'Komposisi & Orkestrasi Modern',
  name: 'Perancangan Komposisi Musik',
  scale: 'Tugas Akhir',
  targetUnderstanding: 100,
  targetProgress: 100,
  progress: 0,
  lifespanBabak: 32,
  remainingBabak: 32,
  status: 'ACTIVE',
  spawnRange: { minCycle: 5, maxCycle: 12 },
  probability: 'Pool TA (Pasti)',
  ...overrides,
})

describe('Seruni Mechanics (CHR-13)', () => {
  it('sets cap to 250 (250 = 100% Grade A) and scales resonance multiplier 1x -> 7x', () => {
    expect(getCourseUnderstandingCap('CHR-13')).toBe(UNDERSTANDING_CAP_SERUNI)
    expect(UNDERSTANDING_CAP_SERUNI).toBe(250)
    expect(rollGrade(250, false, 5, 2, createRng(1), 250)).toBe('A')
    expect(getSeruniResonanceMultiplier(1)).toBe(1.0)
    expect(getSeruniResonanceMultiplier(2)).toBe(2.0)
    expect(getSeruniResonanceMultiplier(3)).toBe(3.5)
    expect(getSeruniResonanceMultiplier(4)).toBe(5.0)
    expect(getSeruniResonanceMultiplier(5)).toBe(7.0)
    expect(getSeruniResonanceMultiplier(7)).toBe(7.0)
  })

  it('generates hand notes with ~60% chance per non-fallacy card and suppresses on Gugup Panggung (stress 10)', () => {
    const rng = createRng(101)
    let noteCount = 0
    for (let i = 0; i < 200; i++) {
      const hand = generateSeruniHandNotes(3, false, 4, rng, ['TEK_01', 'TEK_02', 'FAL_01'])
      expect(hand).toHaveLength(3)
      expect(hand[2]).toBeNull() // Fallacy never carries a note
      if (hand[0] !== null) noteCount++
      if (hand[1] !== null) noteCount++
    }
    // 400 non-fallacy rolls * 0.60 = ~240 expected notes
    expect(noteCount).toBeGreaterThan(200)
    expect(noteCount).toBeLessThan(285)

    expect(generateSeruniHandNotes(3, true, 2, rng)).toEqual([null, null, null])
    expect(isSeruniGugupPanggung(10)).toBe(true)
    expect(generateSeruniHandNotes(3, false, 10, rng)).toEqual([null, null, null])
  })

  it('appends notes up to 7 slots with zero empty/discordant slots and marks ready at 7/7', () => {
    const rng = createRng(42)
    let slots: SeruniScoreSlot[] = []
    let discordantCount = 0
    for (let i = 0; i < 7; i++) {
      const res = appendNoteToSeruniScore(slots, 'Do', rng)
      slots = res.nextSlots
      if (res.addedSlot.isDiscordant) discordantCount++
      expect(res.isNowReady).toBe(i === 6)
    }
    expect(slots).toHaveLength(7)
    expect(discordantCount).toBe(0)

    // Verify 0% discordant across 200 appends (no empty notes!)
    let statDisc = 0
    const rng2 = createRng(777)
    for (let i = 0; i < 200; i++) {
      const res = appendNoteToSeruniScore([], 'Re', rng2)
      if (res.addedSlot.isDiscordant) statDisc++
    }
    expect(statDisc).toBe(0)
  })

  it('computes 5x Quintet+ / Quartet resonance and Adrenalin Panggung on explosion', () => {
    // 5x Do (7x multiplier = 14 * 7 = 98 Understanding) + 2x Mi (2x multiplier = -4 Stress)
    const slots: SeruniScoreSlot[] = [
      { note: 'Do', isDiscordant: false },
      { note: 'Do', isDiscordant: false },
      { note: 'Do', isDiscordant: false },
      { note: 'Do', isDiscordant: false },
      { note: 'Do', isDiscordant: false },
      { note: 'Mi', isDiscordant: false },
      { note: 'Mi', isDiscordant: false },
    ]
    const res = resolveSeruniScoreExplosion(slots, true, 1, createRng(1))
    expect(res.summary.isPerfectScale).toBe(false)
    expect(res.summary.deltaUnderstanding).toBe(98)
    // -4 from 2x Mi + 2 Adrenalin Panggung = -2
    expect(res.summary.deltaStress).toBe(-2)
    expect(res.summary.deltaEnergy).toBe(-4)
    expect(res.summary.deltaJoy).toBe(10)
    expect(res.summary.overchargeJoyGained).toBe(10)
    expect(res.summary.triggeredNotes).toEqual(['Do', 'Do', 'Do', 'Do', 'Do', 'Mi', 'Mi'])
    expect(res.cascadeSteps).toHaveLength(7)
    const sumDoSteps = res.cascadeSteps
      .filter((s) => s.note === 'Do')
      .reduce((acc, s) => acc + (s.deltaUnderstanding ?? 0), 0)
    expect(sumDoSteps).toBe(98)
  })

  it('excludes Discordant slots from effect and resonance', () => {
    const slots: SeruniScoreSlot[] = [
      { note: 'Sol', isDiscordant: false },
      { note: 'Sol', isDiscordant: true }, // sumbang: ignored -> Sol counts as 1 (1x = 16)
      { note: 'La', isDiscordant: true },  // sumbang: ignored
    ]
    const res = resolveSeruniScoreExplosion(slots, true, 0, createRng(5))
    expect(res.summary.discordantCount).toBe(2)
    expect(res.summary.deltaProgress).toBe(16)
    expect(res.summary.deltaEnergy).toBe(-4) // no La effect
  })

  it('awards Tangga Nada Sempurna when all 7 notes Do..Si appear without discordance', () => {
    const slots: SeruniScoreSlot[] = [
      { note: 'Do', isDiscordant: false },
      { note: 'Re', isDiscordant: false },
      { note: 'Mi', isDiscordant: false },
      { note: 'Fa', isDiscordant: false },
      { note: 'Sol', isDiscordant: false },
      { note: 'La', isDiscordant: false },
      { note: 'Si', isDiscordant: false },
    ]
    expect(checkIsPerfectScale(slots)).toBe(true)
    const res = resolveSeruniScoreExplosion(slots, true, 2, createRng(9))
    expect(res.summary.isPerfectScale).toBe(true)
    expect(res.allCoursesUnderstandingBonus).toBe(25)
    // Joy: 2 (Re) + 6 (Perfect) + 10 (Adrenalin) = 18 (+ extra if Si rolled Re)
    expect(res.summary.deltaJoy).toBeGreaterThanOrEqual(18)
    // Stress: -2 (Mi) - 4 (Perfect) + 2 (Adrenalin) = -4 (or lower if Si rolled Mi)
    expect(res.summary.deltaStress).toBeLessThanOrEqual(-4)
  })

  it('ensures 4+ Si eliminates Nada Fals', () => {
    const rng = createRng(99)
    const outcomes = Array.from({ length: 120 }, () => rollSiImprovisation(4, rng))
    expect(outcomes).not.toContain('NADA_FALS')
    expect(outcomes).toContain('NADA_EMAS')
  })

  it('absorbs negative Joy deltas with Overcharge Joy before reducing real Joy', () => {
    const res = consumeJoyWithOvercharge(6, 10, -7)
    expect(res.nextOverchargeJoy).toBe(3)
    expect(res.nextJoy).toBe(6)
    expect(res.absorbedByOvercharge).toBe(7)

    const overflow = consumeJoyWithOvercharge(6, 3, -5)
    expect(overflow.nextOverchargeJoy).toBe(0)
    expect(overflow.nextJoy).toBe(4)
  })

  it('burns 4 notes on Nada Hangus leaving 3, caps Rest Energy & reduces Hand Size during fatigue', () => {
    const full7: SeruniScoreSlot[] = Array.from({ length: 7 }, () => ({ note: 'Do', isDiscordant: false }))
    const burned = resolveSeruniBurnedNotes(full7, createRng(12))
    expect(burned).toHaveLength(3)

    expect(applySeruniPostConcertRestCap(4, 4)).toBe(1)
    expect(applySeruniPostConcertRestCap(-2, 4)).toBe(-2)
    expect(applySeruniPostConcertRestCap(4, 0)).toBe(4)

    expect(
      calcHandSize('CHR-13', 'Pagi', {
        characterId: 'CHR-13',
        seruniPostConcertFatigueTurns: 4,
      })
    ).toBe(2)
    expect(
      calcHandSize('CHR-13', 'Pagi', {
        characterId: 'CHR-13',
        seruniPostConcertFatigueTurns: 0,
      })
    ).toBe(3)
  })

  it('starts CHR-13 with only 1 active task, spawns sequential TAs (100 & 250 understanding), and enforces TA-1 deadline', () => {
    const pool = selectRunTaskPool('CHR-13', createRng(7))
    const activeAtStart = pool.filter((t) => t.status === 'ACTIVE')
    expect(activeAtStart).toHaveLength(1)
    const regularTasks = pool.filter((t) => t.scale !== 'Tugas Akhir')
    expect(regularTasks.length).toBeLessThanOrEqual(7)
    expect(regularTasks.length).toBeGreaterThanOrEqual(4)
    expect(pool.length).toBeLessThanOrEqual(9)

    const tas = pool.filter((t) => t.scale === 'Tugas Akhir')
    expect(tas.map((t) => t.id)).toEqual(['TSK-1319', 'TSK-1320'])
    expect(tas[0].targetUnderstanding).toBe(100)
    expect(tas[0].targetProgress).toBe(100)
    expect(tas[0].hardDeadlineCycle).toBe(12)
    expect(tas[1].targetUnderstanding).toBe(250)
    expect(tas[1].targetProgress).toBe(120)
    expect(tas[1].requiresScoreExplosion).toBe(true)
    expect(tas[1].isScoreExplosionMet).toBe(false)

    const ta1Info = calcTaskDeadlineInfo(tas[0], 5, 'Pagi')
    expect(ta1Info.deadlineCycle).toBe(12)
    expect(ta1Info.shortLabel).toBe('H12 Malam')

    expect(isSeruniTa1MissedDeadline('CHR-13', [makeTa({ status: 'ACTIVE' })], 13)).toBe(true)
    expect(isSeruniTa1MissedDeadline('CHR-13', [makeTa({ status: 'COMPLETED' })], 13)).toBe(false)

    const ta2Locked = makeTa({
      id: 'TSK-1320',
      progress: 105,
      targetProgress: 120,
      requiresScoreExplosion: true,
      isScoreExplosionMet: false,
    })
    expect(canClutchSubmitTask({ characterId: 'CHR-13', cycle: 15 }, ta2Locked)).toBe(false)
    expect(
      canClutchSubmitTask({ characterId: 'CHR-13', cycle: 15 }, { ...ta2Locked, isScoreExplosionMet: true })
    ).toBe(true)

    // Ending resolver must require BOTH TAs completed for CHR-13
    const partialState = {
      characterId: 'CHR-13',
      absenceCount: 0,
      burnoutStreak: 0,
      apathyStreak: 0,
      stats: { energy: 6, joy: 8, stress: 2 },
      activeTasks: [
        makeTa({ id: 'TSK-1319', status: 'COMPLETED' }),
        makeTa({ id: 'TSK-1320', status: 'ACTIVE' }),
      ],
    } as unknown as ActiveRunState
    expect(resolveEnding(partialState, 3.8)).toBe('END_10')
  })

  it('computes Sarasvati bonus scaled by stress effectiveness and integrates into WYSIWYG card stats & adjustments', () => {
    // Stress brackets: 0-3 -> 100%, 4-6 -> 75%, 7-9 -> 50%, 10 -> 25%
    expect(calcSeruniSarasvatiBonus(0, 2)).toEqual({ effectivenessPct: 100, perCardBonus: 0 })
    expect(calcSeruniSarasvatiBonus(10, 2)).toEqual({ effectivenessPct: 100, perCardBonus: 10 })
    expect(calcSeruniSarasvatiBonus(10, 5)).toEqual({ effectivenessPct: 75, perCardBonus: 8 })
    expect(calcSeruniSarasvatiBonus(10, 8)).toEqual({ effectivenessPct: 50, perCardBonus: 5 })
    expect(calcSeruniSarasvatiBonus(10, 10)).toEqual({ effectivenessPct: 25, perCardBonus: 3 })

    // Parity between applyExpertTechniqueAdjustments and calcEffectiveCardStats (WYSIWYG)
    const tek01 = getTechniqueData('TEK_01')!
    const baseRun = {
      characterId: 'CHR-13',
      phase: 'Pagi',
      stats: { energy: 6, joy: 5, stress: 2 },
      activeTasks: [makeTa({ status: 'ACTIVE' })],
      activeConditions: [],
      seruniSarasvatiStacks: 0,
    } as unknown as ActiveRunState
    const sarasvatiRun = { ...baseRun, seruniSarasvatiStacks: 10 } as unknown as ActiveRunState

    const adj0 = applyExpertTechniqueAdjustments(baseRun, baseRun.activeTasks[0], {
      energyCost: -1, progressGain: 15, extraUnderstanding: 10, nextJoy: 5, nextStress: 2,
    })
    const adj10 = applyExpertTechniqueAdjustments(sarasvatiRun, sarasvatiRun.activeTasks[0], {
      energyCost: -1, progressGain: 15, extraUnderstanding: 10, nextJoy: 5, nextStress: 2,
    })
    expect(adj10.progressGain - adj0.progressGain).toBe(10)
    expect(adj10.extraUnderstanding - adj0.extraUnderstanding).toBe(10)

    const wysiwyg0 = calcEffectiveCardStats(tek01, baseRun, baseRun.activeTasks[0].id)
    const wysiwyg10 = calcEffectiveCardStats(tek01, sarasvatiRun, sarasvatiRun.activeTasks[0].id)
    expect(wysiwyg10.progress - wysiwyg0.progress).toBe(10)
    expect(wysiwyg10.understanding - wysiwyg0.understanding).toBe(10)
  })
})
