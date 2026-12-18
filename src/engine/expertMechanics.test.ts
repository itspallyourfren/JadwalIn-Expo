// game/src/engine/expertMechanics.test.ts
// Unit test suite for pure deterministic expert mechanics (CHR-07 .. CHR-12)
import { describe, expect, it } from 'vitest'
import { createRng } from './rng'
import {
  applyCarpeDiemModifiers,
  applyDebuggerHint,
  applyJudgementModifiers,
  applyOverwhelmedStatClamps,
  applyStudioHangoverClamps,
  calcBhumiBuffMultipliers,
  calcEnergyReserveAddition,
  calcLecturerAssistanceOdds,
  calcMahikaRestEnergy,
  calcMahikaRestRecovery,
  calcOverwhelmedPenalty,
  calcPrestressedMentalResilience,
  calcRasheedAiAutonomousProgress,
  calcRasheedSplashProgress,
  calcRendraEmperorSplash,
  calcTriageProgressBonus,
  calcVeniVidiViciBonus,
  canMahikaClutchSubmit,
  checkBurnoutTrigger,
  checkCodeBlueTrigger,
  checkDraftingFatigue,
  checkMahikaCodeBlueRelapse,
  checkOverwhelmedTrigger,
  checkPrerequisitesMet,
  checkTheCourtTrigger,
  checkTheJokerDisguise,
  checkTrainingSessionLock,
  clampCourseUnderstanding,
  consumeEnergyHierarchical,
  distributeEmperorSplash,
  executeRevival,
  filterTasksByPrerequisites,
  generateSudoku6x6,
  getSudokuDifficultyFromDrift,
  getBurnoutStreakThreshold,
  getCourseUnderstandingCap,
  getMahikaTaskTriageInfo,
  getSudokuHint,
  isDraftingFatigued,
  isLeChatelierExtinguished,
  isNindyaScaleLocked,
  isRasheedEventImmune,
  isStudioCharretteCycle,
  rollAdaptGacha,
  rollDevilEffect,
  rollLecturerAssistance,
  rollRasheedAiDrift,
  rollRevivalDraw,
  rollTarotVariant,
  rollTheCourtCards,
  rollTheJokerHandDisguise,
  synthesizePiaReagents,
  validateRasheedSlotAssignment,
  validateSudoku6x6,
  DEVIL_EFFECTS_SPEC,
  REACTION_DEFINITIONS,
  TarotVariant,
} from './expertMechanics'
import { generateDraftOptions, generateStarterDeck, EXCLUSIVE_TECHNIQUE_IDS } from './deck'
import {
  getCourseUnderstandingCap as formulaCap,
  clampCourseUnderstanding as formulaClamp,
  checkBurnoutTrigger as formulaBurnout,
} from './formula'

describe('CHR-07 Bhumi Mechanics', () => {
  it('rollAdaptGacha throws on 0 stress and rolls deterministically', () => {
    const rng = createRng(42)
    expect(() => rollAdaptGacha(0, rng)).toThrow('Adapt card cannot be played with 0 Stress')

    const res = rollAdaptGacha(5, createRng(100))
    expect(res.initialStress).toBe(5)
    expect(res.finalStress).toBeGreaterThanOrEqual(0)
    expect(res.finalStress).toBeLessThanOrEqual(10)
    expect(res.burdenAdded).toBeGreaterThanOrEqual(1)
    expect(res.burdenAdded).toBeLessThanOrEqual(5)
  })

  it('rollAdaptGacha sets conscious and subconscious buffs correctly', () => {
    // rng that always rolls 0.40 (1:1 Energy, finalStress 0)
    const rngZero = () => 0.40
    const resZero = rollAdaptGacha(3, rngZero)
    expect(resZero.finalStress).toBe(0)
    expect(resZero.subconsciousBuff).toBe(true)
    expect(resZero.consciousBuff).toBe(false)

    // rng that rolls 1 Stress then 2 Energy -> finalStress = 1 (conscious buff active)
    let rollCount = 0
    const rngConscious = () => {
      rollCount++
      if (rollCount === 1) return 0.10 // 1:1 Stress
      return 0.40 // 1:1 Energy
    }
    const resConscious = rollAdaptGacha(3, rngConscious)
    expect(resConscious.finalStress).toBe(1)
    expect(resConscious.consciousBuff).toBe(true)
    expect(resConscious.subconsciousBuff).toBe(false)
  })

  it('calcEnergyReserveAddition manages normal vs overflow reserve', () => {
    const under = calcEnergyReserveAddition(6, 3, 0)
    expect(under).toEqual({ energy: 9, reserve: 0 })

    const overflow = calcEnergyReserveAddition(8, 5, 2)
    expect(overflow).toEqual({ energy: 10, reserve: 5 })
  })

  it('consumeEnergyHierarchical consumes reserve first then energy', () => {
    // Insufficient total
    const fail = consumeEnergyHierarchical(10, 4, 3)
    expect(fail).toEqual({ energy: 4, reserve: 3, success: false })

    // Reserve covers entire cost
    const resCover = consumeEnergyHierarchical(3, 8, 5)
    expect(resCover).toEqual({ energy: 8, reserve: 2, success: true })

    // Partial reserve + energy
    const partial = consumeEnergyHierarchical(6, 8, 4)
    expect(partial).toEqual({ energy: 6, reserve: 0, success: true })
  })

  it('checkOverwhelmedTrigger evaluates burden probability', () => {
    expect(checkOverwhelmedTrigger(0, () => 0.5)).toBe(false)
    expect(checkOverwhelmedTrigger(10, () => 0.05)).toBe(true) // 10 * 0.0075 = 0.075 > 0.05
    expect(checkOverwhelmedTrigger(10, () => 0.08)).toBe(false)
  })

  it('applyOverwhelmedStatClamps and calcOverwhelmedPenalty work accurately', () => {
    const clamped = applyOverwhelmedStatClamps({ energy: 8, joy: 5, stress: 3 })
    expect(clamped).toEqual({ energy: 4, joy: 1, stress: 4 })

    const penalized = calcOverwhelmedPenalty(25, 40)
    expect(penalized).toEqual({ understanding: 12, progress: 20 })

    const multipliers = calcBhumiBuffMultipliers(true, true)
    expect(multipliers.understandingMultiplier).toBeCloseTo(1.15 * 1.20)
    expect(multipliers.progressMultiplier).toBeCloseTo(1.20)
  })
})

describe('CHR-08 Mahika Mechanics', () => {
  it('calcTriageProgressBonus splits lifespan into 3 equal tiers', () => {
    expect(calcTriageProgressBonus(10, 12)).toBe(0.15) // 10/12 > 2/3
    expect(calcTriageProgressBonus(6, 12)).toBe(0.30)  // 6/12 in (1/3, 2/3]
    expect(calcTriageProgressBonus(3, 12)).toBe(0.45)  // 3/12 <= 1/3
    expect(calcTriageProgressBonus(0, 0)).toBe(0.15)   // edge case
  })

  it('getMahikaTaskTriageInfo categorizes tasks into STABIL, PRIORITAS, DARURAT with labels', () => {
    const s = getMahikaTaskTriageInfo(10, 12)
    expect(s.tier).toBe('STABIL')
    expect(s.bonusPercent).toBe(15)
    expect(s.label).toContain('Stabil')

    const p = getMahikaTaskTriageInfo(6, 12)
    expect(p.tier).toBe('PRIORITAS')
    expect(p.bonusPercent).toBe(30)
    expect(p.label).toContain('Prioritas')

    const d = getMahikaTaskTriageInfo(3, 12)
    expect(d.tier).toBe('DARURAT')
    expect(d.bonusPercent).toBe(45)
    expect(d.label).toContain('Gawat Darurat')
  })

  it('calcVeniVidiViciBonus calculates accumulated multipliers', () => {
    const b = calcVeniVidiViciBonus(5)
    expect(b.understandingBonus).toBeCloseTo(0.15)
    expect(b.progressBonus).toBeCloseTo(0.20)
    expect(b.understandingMult).toBeCloseTo(1.15)
    expect(b.progressMult).toBeCloseTo(1.20)
  })

  it('checkPrerequisitesMet and filterTasksByPrerequisites enforce linear gating', () => {
    expect(checkPrerequisitesMet(['TSK-0801', 'TSK-0802'], ['TSK-0801'])).toBe(false)
    expect(checkPrerequisitesMet(['TSK-0801', 'TSK-0802'], ['TSK-0801', 'TSK-0802'])).toBe(true)

    const tasks = [
      { id: 'T1', prerequisiteTaskIds: ['P1'] },
      { id: 'T2', prerequisiteTaskIds: [] },
      { id: 'T3' },
    ]
    const filtered = filterTasksByPrerequisites(tasks, ['P1'])
    expect(filtered.map((t) => t.id)).toEqual(['T1', 'T2', 'T3'])
    const locked = filterTasksByPrerequisites(tasks, [])
    expect(locked.map((t) => t.id)).toEqual(['T2', 'T3'])
  })

  it('canMahikaClutchSubmit strictly returns false', () => {
    expect(canMahikaClutchSubmit()).toBe(false)
  })

  it('calcMahikaRestEnergy and calcMahikaRestRecovery apply scaling and Spaced Out', () => {
    // 0 critical stacks -> +50% energy bonus
    expect(calcMahikaRestEnergy(4, 0)).toBe(6)
    const rec0 = calcMahikaRestRecovery(4, 3, 0)
    expect(rec0).toEqual({ energy: 6, joy: 3, isSpacedOut: false })

    // 2 critical stacks -> -66% recovery (33% per stack)
    const rec2 = calcMahikaRestRecovery(10, 5, 2)
    expect(rec2).toEqual({ energy: 3, joy: 2, isSpacedOut: false })

    // 3 critical stacks -> 100% Spaced Out
    expect(calcMahikaRestEnergy(4, 3)).toBe(0)
    const rec3 = calcMahikaRestRecovery(4, 3, 3)
    expect(rec3).toEqual({ energy: 0, joy: 0, isSpacedOut: true })
  })

  it('Code Blue triggers at 3 stacks and Revival resolves properly', () => {
    expect(checkCodeBlueTrigger(2)).toBe(false)
    expect(checkCodeBlueTrigger(3)).toBe(true)
    expect(rollRevivalDraw(() => 0.30)).toBe(true)
    expect(rollRevivalDraw(() => 0.35)).toBe(false)

    const rev = executeRevival(8, 2)
    expect(rev).toEqual({ newStress: 2, newJoy: 1, newEnergy: 0, criticalStacks: 0, exitCodeBlue: true })
  })
})

describe('CHR-09 Rendra Mechanics', () => {
  it('getCourseUnderstandingCap and clampCourseUnderstanding enforce 200 cap', () => {
    expect(getCourseUnderstandingCap('CHR-09')).toBe(200)
    expect(getCourseUnderstandingCap('CHR-01')).toBe(120)
    expect(clampCourseUnderstanding(180, 'CHR-09')).toBe(180)
    expect(clampCourseUnderstanding(180, 'CHR-01')).toBe(120)
  })

  it('The Joker disguise rolls hand slot and real devil status', () => {
    const rng = () => 0.10 // Trigger disguise, slot 0, real devil
    const disguised = rollTheJokerHandDisguise(['TEK_01', 'TEK_02', 'TEK_03'], rng)
    expect(disguised.triggered).toBe(true)
    expect(disguised.disguisedSlot).toBe(0)
    expect(disguised.isRealDevil).toBe(true)
    expect(disguised.devilEffect).not.toBeNull()

    const untriggered = rollTheJokerHandDisguise(['TEK_01'], () => 0.90)
    expect(untriggered.triggered).toBe(false)
  })

  it('checkTheCourtTrigger enforces cycle 16 guardrail and Malam condition', () => {
    // Cycle 16 Malam NEVER triggers under any seed/stacks!
    expect(checkTheCourtTrigger(100, 16, 'Malam', false, () => 0.0001)).toBe(false)
    // Non-malam phase NEVER triggers
    expect(checkTheCourtTrigger(100, 10, 'Siang', false, () => 0.0001)).toBe(false)
    // Frozen during Carpe Diem or Judgement
    expect(checkTheCourtTrigger(100, 10, 'Malam', true, () => 0.0001)).toBe(false)

    // Standard trigger check: 10 stacks * 0.015 = 0.15
    expect(checkTheCourtTrigger(10, 10, 'Malam', false, () => 0.10)).toBe(true)
    expect(checkTheCourtTrigger(10, 10, 'Malam', false, () => 0.20)).toBe(false)
  })

  it('DEVIL_EFFECTS_SPEC contains exactly 28 effects and rollDevilEffect enforces 33.3% category partition', () => {
    expect(DEVIL_EFFECTS_SPEC.length).toBe(28)
    const nonCourt = DEVIL_EFFECTS_SPEC.filter((e) => !e.isCourtOnly)
    expect(nonCourt.length).toBe(16) // 6 pos + 5 net + 5 neg = 16

    // Category distribution oracle: roll < 1/3 -> POSITIF, < 2/3 -> NETRAL, else -> NEGATIF
    expect(rollDevilEffect(false, () => 0.1).type).toBe('POSITIF')
    expect(rollDevilEffect(false, () => 0.4).type).toBe('NETRAL')
    expect(rollDevilEffect(false, () => 0.8).type).toBe('NEGATIF')

    // Over multiple rolls, all categories appear and nonCourt never returns court-only
    const rng = createRng(101)
    const seenCategoriesNonCourt = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const eff = rollDevilEffect(false, rng)
      expect(eff.isCourtOnly).toBe(false)
      seenCategoriesNonCourt.add(eff.type)
    }
    expect(seenCategoriesNonCourt.size).toBe(3)

    const seenCategoriesCourt = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const eff = rollDevilEffect(true, rng)
      seenCategoriesCourt.add(eff.type)
    }
    expect(seenCategoriesCourt.size).toBe(3)
  })

  it('rollTheCourtCards generates exact card counts, multipliers, and outcomes for all 7 variants per SPEC §6.2.2', () => {
    const rng = createRng(777)

    // 1. The Fool: 1 Technique (3x, Carpe Diem), 4 Devil Negatif (3x, Judgement)
    const fool = rollTheCourtCards('The Fool', rng)
    expect(fool.length).toBe(5)
    const foolTech = fool.filter((c) => c.cardType === 'TECHNIQUE')
    const foolNeg = fool.filter((c) => c.cardType === 'DEVIL_NEGATIF')
    expect(foolTech).toHaveLength(1)
    expect(foolTech[0]).toMatchObject({ multiplier: 3, outcome: 'CARPE_DIEM' })
    expect(foolNeg).toHaveLength(4)
    foolNeg.forEach((c) => {
      expect(c).toMatchObject({ multiplier: 3, outcome: 'JUDGEMENT' })
      expect(c.devilEffect?.type).toBe('NEGATIF')
    })

    // 2. The High Priestess: 1 Technique (2x, Carpe Diem), 1 Devil Positif (3x, Carpe Diem), 3 Devil Negatif (2x, Judgement)
    const hp = rollTheCourtCards('The High Priestess', rng)
    expect(hp.length).toBe(5)
    const hpTech = hp.filter((c) => c.cardType === 'TECHNIQUE')
    const hpPos = hp.filter((c) => c.cardType === 'DEVIL_POSITIF')
    const hpNeg = hp.filter((c) => c.cardType === 'DEVIL_NEGATIF')
    expect(hpTech).toHaveLength(1)
    expect(hpTech[0]).toMatchObject({ multiplier: 2, outcome: 'CARPE_DIEM' })
    expect(hpPos).toHaveLength(1)
    expect(hpPos[0]).toMatchObject({ multiplier: 3, outcome: 'CARPE_DIEM' })
    expect(hpPos[0].devilEffect?.type).toBe('POSITIF')
    expect(hpNeg).toHaveLength(3)
    hpNeg.forEach((c) => {
      expect(c).toMatchObject({ multiplier: 2, outcome: 'JUDGEMENT' })
      expect(c.devilEffect?.type).toBe('NEGATIF')
    })

    // 3. Wheel of Fortune: 1 Technique (4x, Carpe Diem), 4 Devil Kosong (1x, Judgement, no instant effect)
    const wof = rollTheCourtCards('Wheel of Fortune', rng)
    expect(wof.length).toBe(5)
    const wofTech = wof.filter((c) => c.cardType === 'TECHNIQUE')
    const wofKosong = wof.filter((c) => c.cardType === 'DEVIL_KOSONG')
    expect(wofTech).toHaveLength(1)
    expect(wofTech[0]).toMatchObject({ multiplier: 4, outcome: 'CARPE_DIEM' })
    expect(wofKosong).toHaveLength(4)
    wofKosong.forEach((c) => {
      expect(c).toMatchObject({ multiplier: 1, outcome: 'JUDGEMENT' })
      expect(c.devilEffect).toBeUndefined()
    })

    // 4. Justice: 3 Technique, 2 Devil Netral, each 1x..4x random multiplier, all NEUTRAL outcome
    const justice = rollTheCourtCards('Justice', rng)
    expect(justice.length).toBe(5)
    const justiceTech = justice.filter((c) => c.cardType === 'TECHNIQUE')
    const justiceNet = justice.filter((c) => c.cardType === 'DEVIL_NETRAL')
    expect(justiceTech).toHaveLength(3)
    expect(justiceNet).toHaveLength(2)
    justice.forEach((c) => {
      expect(c.outcome).toBe('NEUTRAL')
      expect(c.multiplier).toBeGreaterThanOrEqual(1)
      expect(c.multiplier).toBeLessThanOrEqual(4)
    })
    justiceNet.forEach((c) => expect(c.devilEffect?.type).toBe('NETRAL'))

    // 5. The Hanged Man: 1 Technique (2x, Carpe Diem), 4 Devil Netral (2x, Neutral, no Judgement)
    const hm = rollTheCourtCards('The Hanged Man', rng)
    expect(hm.length).toBe(5)
    const hmTech = hm.filter((c) => c.cardType === 'TECHNIQUE')
    const hmNet = hm.filter((c) => c.cardType === 'DEVIL_NETRAL')
    expect(hmTech).toHaveLength(1)
    expect(hmTech[0]).toMatchObject({ multiplier: 2, outcome: 'CARPE_DIEM' })
    expect(hmNet).toHaveLength(4)
    hmNet.forEach((c) => {
      expect(c).toMatchObject({ multiplier: 2, outcome: 'NEUTRAL' })
      expect(c.devilEffect?.type).toBe('NETRAL')
    })
    expect(hm.some((c) => c.outcome === 'JUDGEMENT')).toBe(false)

    // 6. The Hermit: 1 Technique (2x, Carpe Diem), 3 Devil Positif (2x, Neutral), 1 Devil Negatif (2x, Judgement)
    const hermit = rollTheCourtCards('The Hermit', rng)
    expect(hermit.length).toBe(5)
    const hermitTech = hermit.filter((c) => c.cardType === 'TECHNIQUE')
    const hermitPos = hermit.filter((c) => c.cardType === 'DEVIL_POSITIF')
    const hermitNeg = hermit.filter((c) => c.cardType === 'DEVIL_NEGATIF')
    expect(hermitTech).toHaveLength(1)
    expect(hermitTech[0]).toMatchObject({ multiplier: 2, outcome: 'CARPE_DIEM' })
    expect(hermitPos).toHaveLength(3)
    hermitPos.forEach((c) => {
      expect(c).toMatchObject({ multiplier: 2, outcome: 'NEUTRAL' })
      expect(c.devilEffect?.type).toBe('POSITIF')
    })
    expect(hermitNeg).toHaveLength(1)
    expect(hermitNeg[0]).toMatchObject({ multiplier: 2, outcome: 'JUDGEMENT' })
    expect(hermitNeg[0].devilEffect?.type).toBe('NEGATIF')

    // 7. Death: 5 Devil Negatif (2x, Judgement)
    const death = rollTheCourtCards('Death', rng)
    expect(death.length).toBe(5)
    const deathNeg = death.filter((c) => c.cardType === 'DEVIL_NEGATIF')
    expect(deathNeg).toHaveLength(5)
    deathNeg.forEach((c) => {
      expect(c).toMatchObject({ multiplier: 2, outcome: 'JUDGEMENT' })
      expect(c.devilEffect?.type).toBe('NEGATIF')
    })
  })

  it('applyCarpeDiemModifiers and applyJudgementModifiers apply correct stats and explicit action multipliers', () => {
    const carpe = applyCarpeDiemModifiers({ energy: 2, joy: 4, stress: 5 })
    expect(carpe.energy).toBe(10)
    expect(carpe.joy).toBe(8)
    expect(carpe.infiniteEnergy).toBe(true)
    expect(carpe.zeroMentalBurden).toBe(true)
    expect(carpe.joyMultiplier).toBe(2)
    expect(carpe.joyGainMultiplier).toBe(2.0)

    const judge = applyJudgementModifiers({ energy: 8, joy: 5, stress: 4 })
    expect(judge.energy).toBe(0)
    expect(judge.joy).toBe(2)
    expect(judge.stress).toBe(8)
    expect(judge.energyRegenMult).toBe(0.5)
    expect(judge.progressMult).toBe(0.3)
    expect(judge.understandingMult).toBe(0.3)
    expect(judge.stressGainMultiplier).toBe(2.0)
    expect(judge.joyGainMultiplier).toBe(0.5)
  })

  it('The Emperor passive: calcRendraEmperorSplash scales with understanding and court multipliers', () => {
    expect(calcRendraEmperorSplash(0, 1)).toBe(0)
    expect(calcRendraEmperorSplash(9, 1)).toBe(0) // floor(0.9) = 0
    expect(calcRendraEmperorSplash(10, 1)).toBe(1) // floor(1.0) = 1
    expect(calcRendraEmperorSplash(25, 2)).toBe(5) // floor(25 * 0.1 * 2) = 5
    expect(calcRendraEmperorSplash(100, 4)).toBe(40) // The Court 4x multiplier: floor(100 * 0.1 * 4) = 40
  })

  it('The Emperor passive: distributeEmperorSplash distributes evenly to active unfinished tasks and spreads remainder', () => {
    const tasks: any[] = [
      { id: 'T1', name: 'Task 1', status: 'ACTIVE', progress: 0, targetProgress: 50, remainingBabak: 10 },
      { id: 'T2', name: 'Task 2', status: 'ACTIVE', progress: 10, targetProgress: 50, remainingBabak: 10 },
      { id: 'T3', name: 'Task 3', status: 'COMPLETED', progress: 50, targetProgress: 50, remainingBabak: 10 },
      { id: 'T4', name: 'Task 4', status: 'ACTIVE', progress: 50, targetProgress: 50, remainingBabak: 10 }, // 100% finished
    ]

    // Splash 5 to 2 eligible tasks (T1, T2): base 2 each, 1 remainder
    const rng = () => 0.1
    const res = distributeEmperorSplash(tasks, 5, rng)
    expect(res.distributedMap['T3']).toBeUndefined()
    expect(res.distributedMap['T4']).toBeUndefined()
    const totalDistributed = (res.distributedMap['T1'] ?? 0) + (res.distributedMap['T2'] ?? 0)
    expect(totalDistributed).toBe(5)
    expect(res.updatedTasks.find((t) => t.id === 'T1')?.progress).toBeGreaterThanOrEqual(2)
    expect(res.updatedTasks.find((t) => t.id === 'T2')?.progress).toBeGreaterThanOrEqual(12)
    // T1 started at 0 and now has progress > 0, so firstTouchedDelayBabak should be recorded
    expect(res.updatedTasks.find((t) => t.id === 'T1')?.firstTouchedDelayBabak).toBeDefined()
  })
})

describe('CHR-10 Rasheed Mechanics', () => {
  it('validateRasheedSlotAssignment enforces [AI] requirement on Slot 2 only', () => {
    expect(validateRasheedSlotAssignment(1, false).allowed).toBe(true)
    expect(validateRasheedSlotAssignment(1, true).allowed).toBe(true)
    expect(validateRasheedSlotAssignment(2, false).allowed).toBe(false)
    expect(validateRasheedSlotAssignment(2, true).allowed).toBe(true)
  })

  it('calcRasheedAiAutonomousProgress produces integers in range 8..15', () => {
    const rng = createRng(42)
    for (let i = 0; i < 20; i++) {
      const p = calcRasheedAiAutonomousProgress(rng)
      expect(p).toBeGreaterThanOrEqual(8)
      expect(p).toBeLessThanOrEqual(15)
    }
  })

  it('calcRasheedSplashProgress awards 10%..15% of parent target', () => {
    const rng = createRng(42)
    const splash = calcRasheedSplashProgress(100, rng)
    expect(splash).toBeGreaterThanOrEqual(10)
    expect(splash).toBeLessThanOrEqual(15)
  })

  it('isRasheedEventImmune confirms immunity to EVT_01 and EVT_04', () => {
    expect(isRasheedEventImmune('EVT_01')).toBe(true)
    expect(isRasheedEventImmune('EVT_04')).toBe(true)
    expect(isRasheedEventImmune('EVT_02')).toBe(false)
  })

  it('rollRasheedAiDrift increases drift and yields degradation outcomes', () => {
    const crash = rollRasheedAiDrift(10, () => 0.02)
    expect(crash.outcome).toBe('CATASTROPHIC_CRASH')
    expect(crash.newDriftRisk).toBe(15)

    const hall = rollRasheedAiDrift(10, () => 0.10)
    expect(hall.outcome).toBe('HALLUCINATION')
    expect(hall.progressDelta).toBe(-10)
    expect(hall.stressDelta).toBe(1)

    const ooc = rollRasheedAiDrift(10, () => 0.25)
    expect(ooc.outcome).toBe('OUT_OF_CONTEXT')

    const norm = rollRasheedAiDrift(10, () => 0.50)
    expect(norm.outcome).toBe('NORMAL')
  })

  it('generateSudoku6x6, validateSudoku6x6, and getSudokuHint operate accurately', () => {
    const { puzzle, solution } = generateSudoku6x6(createRng(777))
    expect(validateSudoku6x6(solution)).toBe(true)

    // Invalid grid (dimension mismatch)
    expect(validateSudoku6x6([[1, 2]])).toBe(false)

    // Invalid grid (duplicate in row)
    const invalidRow = solution.map((r) => [...r])
    invalidRow[0][1] = invalidRow[0][0]
    expect(validateSudoku6x6(invalidRow)).toBe(false)

    // Debugger hints
    const hint1 = getSudokuHint(puzzle, solution, 0)
    expect(hint1.hintsUsed).toBe(1)
    const hintMax = applyDebuggerHint(puzzle, solution, 3)
    expect(hintMax.success).toBe(false)
  })

  it('generateSudoku6x6 supports dynamic difficulty: RINGAN (2-3 blanks), SEDANG (5-7 blanks), BERAT (10-12 blanks)', () => {
    const rng = createRng(12345)
    // RINGAN: 2-3 blanks in distinct rows and columns
    const ringan = generateSudoku6x6(rng, 'RINGAN')
    expect(ringan.difficulty).toBe('RINGAN')
    expect(ringan.blankCount).toBeGreaterThanOrEqual(2)
    expect(ringan.blankCount).toBeLessThanOrEqual(3)
    let blanksRingan = 0
    const blankRows = new Set<number>()
    const blankCols = new Set<number>()
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (ringan.puzzle[r][c] === 0) {
          blanksRingan++
          blankRows.add(r)
          blankCols.add(c)
        }
      }
    }
    expect(blanksRingan).toBe(ringan.blankCount)
    expect(blankRows.size).toBe(ringan.blankCount)
    expect(blankCols.size).toBe(ringan.blankCount)

    // SEDANG: 5-7 blanks
    const sedang = generateSudoku6x6(rng, 'SEDANG')
    expect(sedang.difficulty).toBe('SEDANG')
    expect(sedang.blankCount).toBeGreaterThanOrEqual(5)
    expect(sedang.blankCount).toBeLessThanOrEqual(7)

    // BERAT: 10-12 blanks
    const berat = generateSudoku6x6(rng, 'BERAT')
    expect(berat.difficulty).toBe('BERAT')
    expect(berat.blankCount).toBeGreaterThanOrEqual(10)
    expect(berat.blankCount).toBeLessThanOrEqual(12)
  })

  it('getSudokuDifficultyFromDrift correctly determines difficulty tier', () => {
    expect(getSudokuDifficultyFromDrift(20, 1)).toBe('RINGAN')
    expect(getSudokuDifficultyFromDrift(55, 1)).toBe('RINGAN')
    expect(getSudokuDifficultyFromDrift(55, 2)).toBe('RINGAN')
    expect(getSudokuDifficultyFromDrift(70, 2)).toBe('SEDANG')
    expect(getSudokuDifficultyFromDrift(85, 2)).toBe('SEDANG')
    expect(getSudokuDifficultyFromDrift(90, 2)).toBe('BERAT')
    expect(getSudokuDifficultyFromDrift(120, 3)).toBe('BERAT')
  })
})

describe('CHR-11 Nindya Mechanics', () => {
  it('isNindyaScaleLocked checks all 3 small studio tasks', () => {
    expect(isNindyaScaleLocked([])).toBe(true)
    expect(isNindyaScaleLocked(['TSK-1101', 'TSK-1102'])).toBe(true)
    expect(isNindyaScaleLocked(['TSK-1101', 'TSK-1102', 'TSK-1103'])).toBe(false)
  })

  it('calcPrestressedMentalResilience applies Tier 1 and Tier 2 bonuses', () => {
    expect(calcPrestressedMentalResilience(3)).toEqual({ progressMultiplier: 1.0, costDiscount: 0 })
    expect(calcPrestressedMentalResilience(4)).toEqual({ progressMultiplier: 1.25, costDiscount: 0 })
    expect(calcPrestressedMentalResilience(6)).toEqual({ progressMultiplier: 1.50, costDiscount: 1 })
  })

  it('isDraftingFatigued activates when stress >= 8 and burden >= 6', () => {
    expect(isDraftingFatigued(7, 6)).toBe(false)
    expect(isDraftingFatigued(8, 5)).toBe(false)
    expect(checkDraftingFatigue(8, 6)).toBe(true)
  })

  it('rollLecturerAssistance evaluates odds and ACC vs Coret Merah', () => {
    expect(() => rollLecturerAssistance(50, 69, () => 0.5)).toThrow('Asistensi dosen hanya dapat diajukan jika progres >= 70%')

    expect(calcLecturerAssistanceOdds(0)).toBe(0.40)
    expect(calcLecturerAssistanceOdds(100)).toBe(0.90)
    expect(calcLecturerAssistanceOdds(200)).toBe(0.95)

    const acc = rollLecturerAssistance(100, 75, () => 0.10)
    expect(acc.acc).toBe(true)
    expect(acc.progressDelta).toBe(0)

    const reject = rollLecturerAssistance(0, 75, () => 0.90)
    expect(reject.acc).toBe(false)
    expect(reject.progressDelta).toBe(-20)
    expect(reject.stressDelta).toBe(2)
  })

  it('isStudioCharretteCycle and applyStudioHangoverClamps handle studio dates', () => {
    expect(isStudioCharretteCycle(4)).toBe(true)
    expect(isStudioCharretteCycle(5)).toBe(false)

    const hangover = applyStudioHangoverClamps(5, 'Pagi', { energy: 8, joy: 4, stress: 3 })
    expect(hangover).toEqual({ energy: 5, joy: 4, stress: 5 })
  })
})

describe('CHR-12 Pia Mechanics', () => {
  it('synthesizePiaReagents recognizes all combinations order-independently', () => {
    expect(Object.keys(REACTION_DEFINITIONS).length).toBe(10)

    const r1 = synthesizePiaReagents(['H+', 'H+', 'H+'])
    expect(r1.key).toBe('piranhaSolution')

    const r2 = synthesizePiaReagents(['Cat', 'H+', 'OH-'])
    expect(r2.key).toBe('leChatelierEquilibrium')

    // Order independence: ['OH-', 'Cat', 'H+'] should match the same
    const r2Perm = synthesizePiaReagents(['OH-', 'Cat', 'H+'])
    expect(r2Perm.key).toBe('leChatelierEquilibrium')
  })

  it('isLeChatelierExtinguished detects stress extinction threshold', () => {
    expect(isLeChatelierExtinguished(7)).toBe(false)
    expect(isLeChatelierExtinguished(8)).toBe(true)
  })
})

describe('Training Session, Burnout & Engine Adapters', () => {
  it('checkTrainingSessionLock locks expert characters during training', () => {
    expect(checkTrainingSessionLock('CHR-07', true).isLocked).toBe(true)
    expect(checkTrainingSessionLock('CHR-01', true).isLocked).toBe(false)
    expect(checkTrainingSessionLock('CHR-07', false).isLocked).toBe(false)
  })

  it('checkBurnoutTrigger suppresses standard Burnout for Mahika and checkMahikaCodeBlueRelapse enforces 8-phase limit', () => {
    expect(getBurnoutStreakThreshold('CHR-01')).toBe(3)
    expect(getBurnoutStreakThreshold('CHR-08')).toBe(5)

    expect(checkBurnoutTrigger(3, 'CHR-01', false)).toBe(true)
    // Mahika suppresses direct burnout defeat; enters Code Blue instead
    expect(checkBurnoutTrigger(3, 'CHR-08', false)).toBe(false)
    expect(checkBurnoutTrigger(5, 'CHR-08', false)).toBe(false)
    expect(checkBurnoutTrigger(10, 'CHR-08', true)).toBe(false)

    // Code Blue relapse check
    expect(checkMahikaCodeBlueRelapse(7)).toBe(false)
    expect(checkMahikaCodeBlueRelapse(8)).toBe(true)
  })

  it('deck.ts adapters isolate exclusive cards and build Rendra starter deck', () => {
    // Standard character starter deck does not contain exclusive cards
    const standardDeck = generateStarterDeck('CHR-01', createRng(101))
    expect(standardDeck.length).toBe(7)
    for (const ex of EXCLUSIVE_TECHNIQUE_IDS) {
      expect(standardDeck).not.toContain(ex)
    }

    // Rendra CHR-09 gets 5 common cards + TEK_38 (total 6 cards)
    const rendraDeck = generateStarterDeck('CHR-09', createRng(202))
    expect(rendraDeck.length).toBe(6)
    expect(rendraDeck).toContain('TEK_38')
    expect(rendraDeck.filter((c) => c !== 'TEK_38').length).toBe(5)

    // Draft options never contain exclusive cards
    const draft = generateDraftOptions([], createRng(303), 3, 1)
    expect(draft.length).toBe(3)
    for (const card of draft) {
      expect(EXCLUSIVE_TECHNIQUE_IDS).not.toContain(card.id)
    }
  })

  it('formula.ts adapters match expert mechanics calculations', () => {
    expect(formulaCap('CHR-09')).toBe(200)
    expect(formulaCap('CHR-02')).toBe(120)
    expect(formulaClamp(190, 'CHR-09')).toBe(190)
    expect(formulaClamp(190, 'CHR-02')).toBe(120)

    expect(formulaBurnout(3, 'CHR-08', false)).toBe(false)
    expect(formulaBurnout(5, 'CHR-08', false)).toBe(false)
    expect(formulaBurnout(5, 'CHR-08', true)).toBe(false)
  })
})
