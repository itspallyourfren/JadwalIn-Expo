import { describe, expect, it } from 'vitest'
import { calculateTechniqueEffect } from './technique'
import type { ActiveRunState, TaskRunState } from '../data/types'
import teknikJson from '../data/teknik.json'

const createMockRun = (overrides?: Partial<ActiveRunState>): ActiveRunState => {
  const mockTask: TaskRunState = {
    id: 'TSK-0101',
    characterId: 'CHR-01',
    course: 'Komunikasi Massa',
    name: 'Paper Analisis Media',
    scale: 'Kecil',
    targetUnderstanding: 30,
    targetProgress: 40,
    progress: 10,
    lifespanBabak: 8,
    remainingBabak: 8,
    status: 'ACTIVE',
    spawnRange: { minCycle: 1, maxCycle: 4 },
    probability: 'Pasti',
  }
  return {
    seed: 12345,
    rngState: 1,
    gameState: 'STATE_ACTION_SELECT',
    characterId: 'CHR-01',
    cycle: 1,
    phase: 'Siang',
    stats: { energy: 8, joy: 6, stress: 2 },
    activeTasks: [mockTask],
    courseUnderstanding: { 'Komunikasi Massa': 20, 'Metode Penelitian': 10 },
    deck: ['TEK_01', 'TEK_02'],
    drawPile: ['TEK_01'],
    hand: ['TEK_01', 'TEK_02'],
    discardPile: [],
    exhaustPile: [],
    rerollsLeft: 2,
    thinningUsed: false,
    absenceCount: 0,
    burnoutStreak: 0,
    apathyStreak: 0,
    activeConditions: [],
    selectedTaskId: 'TSK-0101',
    lectureActive: false,
    pendingEventId: null,
    actionHistory: [],
    finalEndingId: null,
    finalGpa: 0,
    finalScore: 0,
    ...overrides,
  }
}

describe('Technique Cards Balancing & Special Effects Suite (TEK_01 to TEK_35)', () => {
  const rng = () => 0.5

  it('verifies that all cards exist in dataset with valid stat boundaries', () => {
    expect(teknikJson.length).toBe(58)
    teknikJson.forEach((c) => {
      expect(c.id).toMatch(/^TEK_\d{2}$/)
      expect(typeof c.energy).toBe('number')
      expect(typeof c.joy).toBe('number')
      expect(typeof c.stress).toBe('number')
      expect(typeof c.progress).toBe('number')
      if (['TEK_39', 'TEK_40', 'TEK_42', 'TEK_53'].includes(c.id)) {
        expect(c.energy).toBeGreaterThan(0)
      } else {
        expect(c.energy).toBeLessThanOrEqual(0)
      }
      expect(c.specialEffect.trim().length).toBeGreaterThan(0)
      expect(c.description.trim().length).toBeGreaterThan(0)
    })
  })

  it('verifies that specialEffect texts strictly reflect actual engine mechanics and stat math', () => {
    const tek17 = teknikJson.find((c) => c.id === 'TEK_17')
    expect(tek17?.specialEffect).toContain('+15 Kemajuan Tugas')

    const tek23 = teknikJson.find((c) => c.id === 'TEK_23')
    expect(tek23?.specialEffect).toContain('Beban Mental sebesar -1 poin selama 3 babak')
    expect(tek23?.specialEffect).not.toContain('Joki')
    expect(tek23?.specialEffect).toContain('+3⚡ / +3 Joy / -3 Stres / +6 Pemahaman / +10 Progres')

    const tek24 = teknikJson.find((c) => c.id === 'TEK_24')
    expect(tek24?.specialEffect).toContain('+30 Progres')
    expect(tek24?.specialEffect).toContain('Tugas Akhir')
    expect(tek24?.specialEffect).toContain('+70 Progres')

    const tek29 = teknikJson.find((c) => c.id === 'TEK_29')
    expect(tek29?.specialEffect).toContain('total +22 poin')

    const tek34 = teknikJson.find((c) => c.id === 'TEK_34')
    expect(tek34?.specialEffect).toContain('total +26 poin!')
  })

  // 1. TEK_03 Temptation Bundling & Joy Shield
  describe('TEK_03: Temptation Bundling (Joy Loss Immunity)', () => {
    it('grants +2 Joy and -1 Stress on play, and creates buff_temptation_bundling', () => {
      const run = createMockRun({ stats: { energy: 7, joy: 4, stress: 5 } })
      const res = calculateTechniqueEffect(run, 'TEK_03', 'TSK-0101', rng)
      expect(res.nextJoy).toBe(6) // 4 + 2 = 6
      expect(res.nextStress).toBe(4) // 5 - 1 = 4
      expect(res.energyCost).toBe(-3)
      expect(res.newConditions.some((c) => c.key === 'buff_temptation_bundling')).toBe(true)
    })

    it('completely negates joy reduction when buff_temptation_bundling is active', () => {
      const run = createMockRun({
        stats: { energy: 7, joy: 8, stress: 2 },
        activeConditions: [{ key: 'buff_temptation_bundling', name: 'Temptation Bundling', durationTurns: 2 }],
      })
      // TEK_04 has joy -3
      const resTEK04 = calculateTechniqueEffect(run, 'TEK_04', 'TSK-0101', rng)
      expect(resTEK04.nextJoy).toBe(8) // Joy loss is completely immune!

      // TEK_02 has joy -2
      const resTEK02 = calculateTechniqueEffect(run, 'TEK_02', 'TSK-0101', rng)
      expect(resTEK02.nextJoy).toBe(8) // Joy loss is completely immune!
    })
  })

  // 2. TEK_05 Seinfeld Strategy Buff
  describe('TEK_05: Seinfeld Strategy (Streak Escalation)', () => {
    it('scales progress and grants joy on successive streak plays', () => {
      // Streak 1 (first use)
      const run1 = createMockRun({ stats: { energy: 8, joy: 6, stress: 2 } })
      const res1 = calculateTechniqueEffect(run1, 'TEK_05', 'TSK-0101', rng)
      expect(res1.progressGain).toBe(10) // 8 * 1.2 = 9.6 -> 10
      expect(res1.nextJoy).toBe(6) // 6 + 0 = 6
      expect(res1.newConditions[0]).toMatchObject({ key: 'seinfeld_streak', name: 'Seinfeld Streak x1' })

      // Streak 2 (bonus +4 prog, no joy loss)
      const run2 = createMockRun({
        stats: { energy: 8, joy: 6, stress: 2 },
        activeConditions: [{ key: 'seinfeld_streak', name: 'Seinfeld Streak x1', durationTurns: 1 }],
      })
      const res2 = calculateTechniqueEffect(run2, 'TEK_05', 'TSK-0101', rng)
      expect(res2.progressGain).toBe(14) // 10 + 4 = 14
      expect(res2.nextJoy).toBe(6)
      expect(res2.newConditions[0]).toMatchObject({ key: 'seinfeld_streak', name: 'Seinfeld Streak x2' })

      // Streak 3 (bonus +6 prog, no joy loss)
      const run3 = createMockRun({
        stats: { energy: 8, joy: 6, stress: 2 },
        activeConditions: [{ key: 'seinfeld_streak', name: 'Seinfeld Streak x2', durationTurns: 1 }],
      })
      const res3 = calculateTechniqueEffect(run3, 'TEK_05', 'TSK-0101', rng)
      expect(res3.progressGain).toBe(16) // 10 + 6 = 16
      expect(res3.nextJoy).toBe(6)
      expect(res3.newConditions[0]).toMatchObject({ key: 'seinfeld_streak', name: 'Seinfeld Streak x3' })
    })
  })

  // 3. TEK_08 The 10-Minute Rule
  describe('TEK_08: The 10-Minute Rule', () => {
    it('triggers 50:50 bonus only when Joy > 3', () => {
      // Joy > 3: bonus triggers
      const runHighJoy = createMockRun({ stats: { energy: 6, joy: 6, stress: 2 } })
      const resProg = calculateTechniqueEffect(runHighJoy, 'TEK_08', 'TSK-0101', () => 0.2) // roll A -> +20 flat progress
      expect(resProg.progressGain).toBe(30) // 10 base + 20 bonus = 30

      // roll B -> understanding splash/gain
      const resUnd = calculateTechniqueEffect(runHighJoy, 'TEK_08', 'TSK-0101', () => 0.8)
      expect(resUnd.splashCourse || resUnd.extraUnderstanding > 3).toBeTruthy()

      // Joy <= 3: no bonus roll
      const runLowJoy = createMockRun({ stats: { energy: 6, joy: 3, stress: 2 } })
      const resNormal = calculateTechniqueEffect(runLowJoy, 'TEK_08', 'TSK-0101', () => 0.2)
      expect(resNormal.progressGain).toBe(10) // standard base only
      expect(resNormal.extraUnderstanding).toBe(3)
    })
  })

  // 4. TEK_13 WOOP Framework (Stress to Joy Conversion)
  describe('TEK_13: WOOP Framework (Stress to Joy Conversion & Stress Cap)', () => {
    it('converts up to 3 stress to Joy 1:1 and sets buff_woop', () => {
      const runHighStress = createMockRun({ stats: { energy: 7, joy: 2, stress: 8 } })
      const res = calculateTechniqueEffect(runHighStress, 'TEK_13', 'TSK-0101', rng)
      expect(res.nextStress).toBe(5) // 8 - 3 = 5
      expect(res.nextJoy).toBe(5) // 2 + 3 = 5
      expect(res.newConditions.some((c) => c.key === 'buff_woop')).toBe(true)
    })

    it('converts available stress if current stress is less than 3', () => {
      const runLowStress = createMockRun({ stats: { energy: 7, joy: 3, stress: 2 } })
      const res = calculateTechniqueEffect(runLowStress, 'TEK_13', 'TSK-0101', rng)
      expect(res.nextStress).toBe(0) // 2 - 2 = 0
      expect(res.nextJoy).toBe(5) // 3 + 2 = 5
    })

    it('limits future card stress gain to +1 when buff_woop is active', () => {
      const run = createMockRun({
        stats: { energy: 7, joy: 5, stress: 4 },
        activeConditions: [{ key: 'buff_woop', name: 'WOOP', durationTurns: 3 }],
      })
      // TEK_04 has stress +4
      const resTEK04 = calculateTechniqueEffect(run, 'TEK_04', 'TSK-0101', rng)
      expect(resTEK04.nextStress).toBe(5) // 4 + 1 = 5 (capped!)
    })
  })

  // 5. TEK_20 Leitner System (3-Box Tiered Mastery)
  describe('TEK_20: Leitner System (3-Box Mastery)', () => {
    it('advances through Kotak 1, 2, and 3 with escalating rewards', () => {
      // 1st play -> Kotak 1 (+11 Pemahaman)
      const run1 = createMockRun({ stats: { energy: 8, joy: 6, stress: 2 } })
      const res1 = calculateTechniqueEffect(run1, 'TEK_20', 'TSK-0101', rng)
      expect(res1.extraUnderstanding).toBe(11)
      expect(res1.nextJoy).toBe(4) // 6 - 2
      expect(res1.newConditions[0]).toMatchObject({ key: 'leitner_box_count', name: 'Leitner Kotak 1' })

      // 2nd play -> Kotak 2 (+16 Pemahaman & +1 Joy)
      const run2 = createMockRun({
        stats: { energy: 8, joy: 6, stress: 2 },
        activeConditions: [{ key: 'leitner_box_count', name: 'Leitner Kotak 1', durationTurns: -1 }],
      })
      const res2 = calculateTechniqueEffect(run2, 'TEK_20', 'TSK-0101', rng)
      expect(res2.extraUnderstanding).toBe(16)
      expect(res2.nextJoy).toBe(5) // 6 - 2 + 1 = 5
      expect(res2.newConditions[0]).toMatchObject({ key: 'leitner_box_count', name: 'Leitner Kotak 2' })

      // 3rd play -> Kotak 3 (+21 Pemahaman, +2 Joy, -1 Stres)
      const run3 = createMockRun({
        stats: { energy: 8, joy: 6, stress: 2 },
        activeConditions: [{ key: 'leitner_box_count', name: 'Leitner Kotak 2', durationTurns: -1 }],
      })
      const res3 = calculateTechniqueEffect(run3, 'TEK_20', 'TSK-0101', rng)
      expect(res3.extraUnderstanding).toBe(21)
      expect(res3.nextJoy).toBe(6) // 6 - 2 + 2 = 6
      expect(res3.nextStress).toBe(3) // 2 + 2 - 1 = 3
      expect(res3.newConditions[0]).toMatchObject({ key: 'leitner_box_count', name: 'Leitner Kotak 3' })

      // 4th play -> remains capped at Kotak 3
      const run4 = createMockRun({
        stats: { energy: 8, joy: 6, stress: 2 },
        activeConditions: [{ key: 'leitner_box_count', name: 'Leitner Kotak 3', durationTurns: -1 }],
      })
      const res4 = calculateTechniqueEffect(run4, 'TEK_20', 'TSK-0101', rng)
      expect(res4.extraUnderstanding).toBe(21)
      expect(res4.newConditions[0]).toMatchObject({ key: 'leitner_box_count', name: 'Leitner Kotak 3' })
    })
  })

  // 6. TEK_22 Dual Coding (100% Full Splash)
  describe('TEK_22: Dual Coding (100% Full Understanding Splash)', () => {
    it('splashes 100% of understanding to other course', () => {
      const run = createMockRun({
        courseUnderstanding: { 'Komunikasi Massa': 20, 'Metode Penelitian': 10 },
      })
      const res = calculateTechniqueEffect(run, 'TEK_22', 'TSK-0101', rng)
      expect(res.extraUnderstanding).toBe(6)
      expect(res.splashCourse).toBeDefined()
      expect(res.splashCourse?.course).toBe('Metode Penelitian')
      expect(res.splashCourse?.amount).toBe(10)
    })
  })

  // 7. TEK_28 Ivy Lee Method (Night Preparation -> Morning Bonus)
  describe('TEK_28: Ivy Lee Method', () => {
    it('has -2 energy cost, +1 Joy, -1 Stress, and grants morning -1 energy discount + 6 progress', () => {
      const runMalam = createMockRun({ characterId: 'CHR-03', phase: 'Malam', stats: { energy: 5, joy: 4, stress: 6 } })
      const resMalam = calculateTechniqueEffect(runMalam, 'TEK_28', 'TSK-0101', rng)
      expect(resMalam.energyCost).toBe(-2)
      expect(resMalam.nextJoy).toBe(5) // 4 + 1
      expect(resMalam.nextStress).toBe(5) // 6 - 1
      expect(resMalam.newConditions.some((c) => c.key === 'buff_ivy_lee')).toBe(true)

      // When morning comes
      const runPagi = createMockRun({
        phase: 'Pagi',
        stats: { energy: 6, joy: 6, stress: 3 },
        activeConditions: [{ key: 'buff_ivy_lee', name: 'Ivy Lee', durationTurns: 1 }],
      })
      // TEK_01 base energy is -3, base progress is 9 (* 1.2 = 11)
      const resPagi = calculateTechniqueEffect(runPagi, 'TEK_01', 'TSK-0101', rng)
      expect(resPagi.energyCost).toBe(-2) // -1 discount on -3 -> -2
      expect(resPagi.progressGain).toBe(17) // 11 + 6 bonus = 17
      expect(resPagi.consumeIvyLee).toBe(true)
    })
  })

  // 7b. TEK_27 Action Method Sprint (>= 8 Energy Threshold)
  describe('TEK_27: Action Method Sprint (>= 8 Energy Threshold)', () => {
    it('activates +6 bonus progress at exactly 8 energy and above, but not at 7 energy', () => {
      const run8 = createMockRun({ stats: { energy: 8, joy: 6, stress: 2 } })
      const res8 = calculateTechniqueEffect(run8, 'TEK_27', 'TSK-0101', rng)
      expect(res8.progressGain).toBe(19) // 13 base + 6 bonus = 19

      const run7 = createMockRun({ stats: { energy: 7, joy: 6, stress: 2 } })
      const res7 = calculateTechniqueEffect(run7, 'TEK_27', 'TSK-0101', rng)
      expect(res7.progressGain).toBe(13) // no bonus
    })
  })

  // 8. TEK_30 Kanban Focus (N * 4 Scaling)
  describe('TEK_30: Kanban Focus (N * 4 Scaling)', () => {
    it('scales bonus progress by 4x active task count to all active tasks', () => {
      // 1 active task
      const run1 = createMockRun()
      const res1 = calculateTechniqueEffect(run1, 'TEK_30', 'TSK-0101', rng)
      expect(res1.splashProgress).toBe(4)
      expect(res1.progressGain).toBe(16) // 12 base (10 * 1.2) + 4 bonus = 16

      // 3 active tasks
      const task2 = { ...run1.activeTasks[0], id: 'TSK-0102' as const, name: 'Tugas 2' }
      const task3 = { ...run1.activeTasks[0], id: 'TSK-0103' as const, name: 'Tugas 3' }
      const run3 = createMockRun({ activeTasks: [run1.activeTasks[0], task2, task3] })
      const res3 = calculateTechniqueEffect(run3, 'TEK_30', 'TSK-0101', rng)
      expect(res3.splashProgress).toBe(12) // 3 * 4 = 12
      expect(res3.progressGain).toBe(24) // 12 base + 12 bonus = 24
    })
  })

  // 9. TEK_31 5-Second Rule (Under 25% Threshold)
  describe('TEK_31: 5-Second Rule (Under 25% Threshold)', () => {
    it('doubles progress and grants 0 energy cost when progress < 25%', () => {
      // 9 / 40 = 22.5% (< 25%) -> triggers double!
      const runFresh = createMockRun()
      runFresh.activeTasks[0].progress = 9
      const resFresh = calculateTechniqueEffect(runFresh, 'TEK_31', 'TSK-0101', rng)
      expect(resFresh.progressGain).toBe(24) // (10 * 1.2 = 12) * 2 = 24
      expect(resFresh.energyCost).toBe(0)

      // 10 / 40 = 25% (>= 25%) -> normal
      const runQuarter = createMockRun()
      runQuarter.activeTasks[0].progress = 10
      const resQuarter = calculateTechniqueEffect(runQuarter, 'TEK_31', 'TSK-0101', rng)
      expect(resQuarter.progressGain).toBe(12)
      expect(resQuarter.energyCost).toBe(-3)
    })
  })

  // 10. TEK_33 Biological Prime Time (Adaptive Peak Boost)
  describe('TEK_33: Biological Prime Time (Circadian Rhythm)', () => {
    it('guarantees adaptive peak benefits in all 4 phases', () => {
      // Pagi: +3 Joy, +15 Pemahaman target
      const resPagi = calculateTechniqueEffect(createMockRun({ phase: 'Pagi', stats: { energy: 5, joy: 5, stress: 5 } }), 'TEK_33', 'TSK-0101', rng)
      expect([resPagi.energyCost, resPagi.nextJoy, resPagi.nextStress, resPagi.extraUnderstanding, resPagi.progressGain]).toEqual([0, 8, 5, 15, 0])

      // Siang: +1 Energi, +18 Progres target, +12 Pemahaman target
      const resSiang = calculateTechniqueEffect(createMockRun({ phase: 'Siang', stats: { energy: 5, joy: 5, stress: 5 } }), 'TEK_33', 'TSK-0101', rng)
      expect([resSiang.energyCost, resSiang.nextJoy, resSiang.nextStress, resSiang.extraUnderstanding, resSiang.progressGain]).toEqual([1, 5, 5, 12, 18])

      // Sore: +6 Energi refund, +2 Joy, -4 Stres
      const resSore = calculateTechniqueEffect(createMockRun({ phase: 'Sore', stats: { energy: 5, joy: 5, stress: 5 } }), 'TEK_33', 'TSK-0101', rng)
      expect([resSore.energyCost, resSore.nextJoy, resSore.nextStress, resSore.extraUnderstanding, resSore.progressGain]).toEqual([6, 7, 1, 0, 0])

      // Malam: +4 Energi refund, +2 Joy, -7 Stres, +8 Progres target
      const resMalam = calculateTechniqueEffect(createMockRun({ phase: 'Malam', stats: { energy: 5, joy: 5, stress: 5 } }), 'TEK_33', 'TSK-0101', rng)
      expect([resMalam.energyCost, resMalam.nextJoy, resMalam.nextStress, resMalam.extraUnderstanding, resMalam.progressGain]).toEqual([4, 7, 0, 0, 8])
    })
  })
})
