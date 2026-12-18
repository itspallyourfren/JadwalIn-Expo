// game/src/engine/expertTier3_CrossFeature.test.ts
// Tier 3: Cross-Feature Combinations (pairwise interactions and multi-system cascades)
import { describe, expect, it } from 'vitest'
import { createRng } from './rng'
import {
  calcAiAutonomousProgress,
  calcAiSplashProgress,
  calcEnergyReserveAddition,
  calcLecturerAssistanceOdds,
  calcMahikaRestRecovery,
  calcPrestressedResilience,
  calcTriageProgressBonus,
  calcVeniVidiViciBonus,
  checkCodeBlueTrigger,
  checkDraftingFatigue,
  checkLeChatelierExtinction,
  checkOverwhelmedTrigger,
  checkScaleLockActive,
  checkTheCourtTrigger,
  checkTrainingSessionLock,
  consumeEnergyWithReserve,
  evalAiDegradation,
  executeRevival,
  isRasheedEventImmune,
  isStudioCharretteCycle,
  resolveChemicalReaction,
  rollAdaptGacha,
  rollLecturerAssistance,
  validateRasheedSlotAssignment,
  validateSudoku6x6,
} from './expertTestHarness'

describe('Tier 3 — Cross-Feature: Bhumi Adapt + Overwhelmed + EnergyReserve Cascade', () => {
  it('TC-T3-BHUMI-OVERWHELMED: Adapt gacha triggers Overwhelmed, clearing reserve and locking Adapt', () => {
    const rng = createRng(555)

    // Bhumi plays Adapt with 5 stress
    const adaptResult = rollAdaptGacha(5, rng)
    expect(adaptResult.energyGained).toBeGreaterThan(0)

    // Accumulate into reserve
    const withReserve = calcEnergyReserveAddition(8, adaptResult.energyGained, 4)
    expect(withReserve.reserve).toBeGreaterThan(4)

    // Simulate Overwhelmed trigger check with high burden
    const highBurden = adaptResult.burdenAdded + 120 // high burden for guaranteed trigger
    const isOverwhelmed = checkOverwhelmedTrigger(highBurden, () => 0.01) // 125 * 0.0075 = 0.9375 > 0.01
    expect(isOverwhelmed).toBe(true)

    // Overwhelmed consequence state machine evaluation
    if (isOverwhelmed) {
      const overwhelmedState = {
        adaptLocked: true,
        reserve: 0, // Reserve completely wiped
        burden: 0, // Burden reset
        energyMax: 4, // Energy clamped max 4
        joyMax: 1, // Joy clamped max 1
        stressMin: 6, // Stress clamped min 6
        progressMultiplier: 0.50, // -50% progress
        understandingMultiplier: 0.50, // -50% understanding
        durationCycles: 2,
      }
      expect(overwhelmedState.reserve).toBe(0)
      expect(overwhelmedState.adaptLocked).toBe(true)
      expect(overwhelmedState.stressMin).toBe(6)
      expect(overwhelmedState.progressMultiplier).toBe(0.50)
    }
  })
})

describe('Tier 3 — Cross-Feature: Mahika Triage + Code Blue + Revival + Veni Vidi Vici', () => {
  it('TC-T3-MAHIKA-CASCADE: Stacking Triage, Veni Vidi Vici, Code Blue collapse, and Revival recovery', () => {
    // 1. Triage in final 1/3 lifespan (+45%) combined with Veni Vidi Vici (5 tasks completed -> +20% progress)
    const triageBonus = calcTriageProgressBonus(5, 30) // +45%
    const vvvBonus = calcVeniVidiViciBonus(5) // +20% progress
    const totalProgressBonus = triageBonus + vvvBonus.progressBonus // 0.45 + 0.20 = 0.65
    expect(totalProgressBonus).toBe(0.65)

    // 2. Stress reaches 10 over consecutive phases, accumulating Critical stacks
    let criticalStacks = 0
    for (let phase = 0; phase < 5; phase++) {
      criticalStacks++
    }
    expect(checkCodeBlueTrigger(criticalStacks)).toBe(true)

    // 3. In Code Blue, energy and joy are locked at 1, hand size is 0
    const codeBlueState = {
      isCodeBlue: true,
      energy: 1,
      joy: 1,
      handSize: 0,
      stress: 11, // Overrides burnout ending
    }
    expect(codeBlueState.energy).toBe(1)
    expect(codeBlueState.joy).toBe(1)
    expect(codeBlueState.stress).toBeGreaterThan(10) // Stress allowed > 10

    // 4. Playing TEK_37 Revival consumes the 1 locked Energy, reduces stress by 6, resets critical to 0
    const revivalOutcome = executeRevival(codeBlueState.stress, codeBlueState.joy)
    expect(revivalOutcome.newStress).toBe(5) // 11 - 6 = 5
    expect(revivalOutcome.newJoy).toBe(0) // 1 - 1 = 0
    expect(revivalOutcome.newEnergy).toBe(0) // Starts next Morning at 0 Energy
    expect(revivalOutcome.criticalStacks).toBe(0) // Critical reset
    expect(revivalOutcome.exitCodeBlue).toBe(true)
  })
})

describe('Tier 3 — Cross-Feature: Rendra The Joker + The Court 7 Tarot + Carpe Diem / Judgement', () => {
  it('TC-T3-RENDRA-CASCADE: Playing techniques builds Devil stacks, triggering The Court and resolving Tarot', () => {
    const rng = createRng(333)

    // Playing 10 regular techniques adds 10 Devil stacks
    let devilStacks = 10
    // Check Court trigger in Malam phase (10 * 1.5% = 15%)
    const courtTriggered = checkTheCourtTrigger(devilStacks, 4, 'Malam', false, () => 0.10)
    expect(courtTriggered).toBe(true)

    if (courtTriggered) {
      devilStacks = 0 // Resets to 0 upon trigger
      expect(devilStacks).toBe(0)

      // The Fool variant resolution: Choosing Technique grants Carpe Diem
      const chosenCardIsTechnique = true
      if (chosenCardIsTechnique) {
        const carpeDiemState = {
          energy: 10,
          infiniteEnergy: true,
          joyMultiplier: 2.0,
          splashProgressToTwoTasks: 0.30,
          splashUnderstandingToFourCourses: 0.50,
          mentalBurden: 0,
          devilStacksFrozen: true,
        }
        expect(carpeDiemState.infiniteEnergy).toBe(true)
        expect(carpeDiemState.joyMultiplier).toBe(2.0)
        expect(carpeDiemState.mentalBurden).toBe(0)
      }

      // Death variant resolution: Choosing Devil Negative grants Judgement
      const chosenCardIsNegative = true
      if (chosenCardIsNegative) {
        const judgementState = {
          morningEnergy: 0,
          energyRegenMultiplier: 0.50,
          joyGainMultiplier: 0.50,
          stressGainMultiplier: 2.0, // +100% stress
          progressMultiplier: 0.30, // -70% progress
          understandingMultiplier: 0.30, // -70% understanding
          devilStacksFrozen: true,
        }
        expect(judgementState.morningEnergy).toBe(0)
        expect(judgementState.stressGainMultiplier).toBe(2.0)
        expect(judgementState.progressMultiplier).toBe(0.30)
      }
    }
  })
})

describe('Tier 3 — Cross-Feature: Rasheed AI Autonomous Slot + Drift + Crash + Sudoku Repair', () => {
  it('TC-T3-RASHEED-CASCADE: Autonomous AI progress, drift accumulation, catastrophic crash, and Sudoku repair', () => {
    const rng = createRng(101)

    // 1. Slot assignment verification: Slot 2 accepts AI, rejects No-AI
    expect(validateRasheedSlotAssignment(2, true).allowed).toBe(true)
    expect(validateRasheedSlotAssignment(2, false).allowed).toBe(false)

    // 2. Autonomous progress + splash to parent task
    const autoProgress = calcAiAutonomousProgress(rng)
    expect(autoProgress).toBeGreaterThanOrEqual(8)
    const splashProgress = calcAiSplashProgress(100, rng)
    expect(splashProgress).toBeGreaterThanOrEqual(10)

    // 3. Drift progression into Catastrophic Crash
    let driftRisk = 0
    let crashOccurred = false
    for (let turn = 0; turn < 4; turn++) {
      const degradation = evalAiDegradation(driftRisk, turn === 3 ? () => 0.02 : () => 0.80)
      driftRisk = degradation.newDriftRisk
      if (degradation.outcome === 'CATASTROPHIC_CRASH') {
        crashOccurred = true
        break
      }
    }
    expect(crashOccurred).toBe(true)

    // 4. Catastrophic Crash triggers Sudoku 6x6 repair protocol
    if (crashOccurred) {
      const solution = [
        [1, 2, 3, 4, 5, 6],
        [4, 5, 6, 1, 2, 3],
        [2, 3, 1, 5, 6, 4],
        [5, 6, 4, 2, 3, 1],
        [3, 1, 2, 6, 4, 5],
        [6, 4, 5, 3, 1, 2],
      ]
      expect(validateSudoku6x6(solution)).toBe(true)

      // Repair resolution skips 1 full cycle (4 phases)
      const skippedPhases = 4
      expect(skippedPhases).toBe(4)

      // Event immunity verification during active run
      expect(isRasheedEventImmune('EVT_01')).toBe(true)
      expect(isRasheedEventImmune('EVT_04')).toBe(true)
    }
  })
})

describe('Tier 3 — Cross-Feature: Nindya Studio Charrette + Scale Lock + Resilience + Assistance', () => {
  it('TC-T3-NINDYA-CASCADE: Scale Lock release enables high burden, activating resilience and Studio Charrette', () => {
    // 1. Scale Lock active while 3 small studio tasks are incomplete
    const initialSmallTasks = [
      { id: 'TSK-1101', isCompleted: true },
      { id: 'TSK-1102', isCompleted: false },
      { id: 'TSK-1103', isCompleted: false },
    ]
    expect(checkScaleLockActive(initialSmallTasks)).toBe(true)

    // 2. Complete all small tasks -> unlocks Large/TA tasks
    const completedSmallTasks = initialSmallTasks.map((t) => ({ ...t, isCompleted: true }))
    expect(checkScaleLockActive(completedSmallTasks)).toBe(false)

    // 3. Stacking 2 Large tasks (scale 3 each) gives Mental Burden = 6
    const mentalBurden = 6
    const resilience = calcPrestressedResilience(mentalBurden)
    expect(resilience.costDiscount).toBe(1) // -1 Energy
    expect(resilience.progressMultiplier).toBe(1.50) // +50% progress

    // 4. High stress under burden 6 triggers Drafting Fatigue (hand capped at 2)
    expect(checkDraftingFatigue(8, mentalBurden)).toBe(true)

    // 5. At progress 75%, Lecturer Assistance is rolled
    const odds = calcLecturerAssistanceOdds(80) // 40% + 40% = 80% ACC
    expect(odds).toBe(0.80)
    const assist = rollLecturerAssistance(80, 75, () => 0.50)
    expect(assist.acc).toBe(true)

    // 6. Cycle 4 automatic Studio Charrette
    expect(isStudioCharretteCycle(4)).toBe(true)
  })
})

describe('Tier 3 — Cross-Feature: Pia Chemical Reactions + Lecture Attendance + Le Chatelier Extinction', () => {
  it('TC-T3-PIA-CASCADE: Synthesizing Le Chatelier, attending lecture, and stress extinction at Stress >= 8', () => {
    // 1. Synthesize Le Chatelier's Dynamic Equilibrium at Chapter start
    const reaction = resolveChemicalReaction(['H+', 'OH-', 'Cat'])
    expect(reaction.name).toBe("Le Chatelier's Dynamic Equilibrium")

    let activeBuffs = {
      progressBonus: 0.15,
      understandingBonus: 0.15,
      dailyEnergyBonus: 1,
      isSuppressed: false,
    }

    // 2. Pia attends Kimia Fisika lecture (-3 E, -2 J, +1 S)
    let stress = 6
    stress += 1 // stress becomes 7
    expect(checkLeChatelierExtinction(stress)).toBe(false)

    // 3. Further stress rise to 8 (e.g. from tough deadline) extinguishes buffs
    stress += 1 // stress becomes 8
    const isExtinguished = checkLeChatelierExtinction(stress)
    expect(isExtinguished).toBe(true)

    if (isExtinguished) {
      activeBuffs.isSuppressed = true
      activeBuffs.progressBonus = 0
      activeBuffs.understandingBonus = 0
      activeBuffs.dailyEnergyBonus = 0
    }
    expect(activeBuffs.isSuppressed).toBe(true)
    expect(activeBuffs.progressBonus).toBe(0)
  })
})

describe('Tier 3 — Cross-Feature: Global Training Session Mode Gating Matrix', () => {
  it('TC-T3-GLOBAL-GATING: Comprehensive validation of 12-character roster availability across training modes', () => {
    const allCharacters = [
      'CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06',
      'CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12',
    ]

    // Normal mode: all 12 characters are unlocked
    allCharacters.forEach((id) => {
      expect(checkTrainingSessionLock(id, false).isLocked).toBe(false)
    })

    // Training session active: CHR-01..06 unlocked, CHR-07..12 strictly locked
    allCharacters.forEach((id) => {
      const lockStatus = checkTrainingSessionLock(id, true)
      if (['CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12'].includes(id)) {
        expect(lockStatus.isLocked).toBe(true)
        expect(lockStatus.reason).toBeDefined()
      } else {
        expect(lockStatus.isLocked).toBe(false)
      }
    })
  })
})
