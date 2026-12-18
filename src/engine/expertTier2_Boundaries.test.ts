// game/src/engine/expertTier2_Boundaries.test.ts
// Tier 2: Boundary & Corner Cases (stat limits, stress 10, Joy 0, 5 Critical stacks, Court triggers, Sudoku 6x6 edge cases)
import { describe, expect, it } from 'vitest'
import { createRng } from './rng'
import {
  applyDebuggerHint,
  calcEnergyReserveAddition,
  calcLecturerAssistanceOdds,
  calcMahikaRestRecovery,
  calcPrestressedResilience,
  canMahikaClutchSubmit,
  checkCodeBlueTrigger,
  checkDraftingFatigue,
  checkLeChatelierExtinction,
  checkOverwhelmedTrigger,
  checkScaleLockActive,
  checkTheCourtTrigger,
  consumeEnergyWithReserve,
  getCourseUnderstandingCap,
  rollAdaptGacha,
  rollLecturerAssistance,
  validateSudoku6x6,
} from './expertTestHarness'

describe('Tier 2 — Boundary Conditions: Stat Limits & Overflow', () => {
  it('TC-T2-STAT-01: EnergyReserve accumulates without upper bound and does not expire', () => {
    let energy = 10
    let reserve = 0

    // Add 15 energy across multiple bursts
    const step1 = calcEnergyReserveAddition(energy, 6, reserve)
    expect(step1.energy).toBe(10)
    expect(step1.reserve).toBe(6)

    const step2 = calcEnergyReserveAddition(step1.energy, 9, step1.reserve)
    expect(step2.energy).toBe(10)
    expect(step2.reserve).toBe(15) // Accumulated 15 reserve

    const step3 = calcEnergyReserveAddition(step2.energy, 25, step2.reserve)
    expect(step3.energy).toBe(10)
    expect(step3.reserve).toBe(40) // No upper limit (unlimited)
  })

  it('TC-T2-STAT-02: Energy consumption exact boundary transitions with reserve', () => {
    // Exact match: cost equals reserve
    const exactMatch = consumeEnergyWithReserve(5, 8, 5)
    expect(exactMatch.success).toBe(true)
    expect(exactMatch.reserve).toBe(0)
    expect(exactMatch.energy).toBe(8)

    // Insufficient total: cost exceeds energy + reserve
    const insufficient = consumeEnergyWithReserve(12, 5, 4)
    expect(insufficient.success).toBe(false)
    expect(insufficient.energy).toBe(5)
    expect(insufficient.reserve).toBe(4)

    // Exact depletion of both reserve and energy
    const fullDrain = consumeEnergyWithReserve(10, 6, 4)
    expect(fullDrain.success).toBe(true)
    expect(fullDrain.reserve).toBe(0)
    expect(fullDrain.energy).toBe(0)
  })

  it('TC-T2-STAT-03: Stress conversion preserves 1:1 without exploding into 1:3 worst rolls', () => {
    // 5 stress with roll producing 1:1 retained stress (rebalanced from exploding 1:3)
    const rngWorst = () => 0.92 // produces 1:1 Stress
    const res = rollAdaptGacha(5, rngWorst)
    expect(res.finalStress).toBe(5)
  })

  it('TC-T2-STAT-04: Rendra 200 Understanding cap allows progression beyond 120 up to 200', () => {
    const rendraCap = getCourseUnderstandingCap('CHR-09')
    const normalCap = getCourseUnderstandingCap('CHR-01')

    expect(rendraCap).toBe(200)
    expect(normalCap).toBe(120)

    const clampForChar = (charId: string, val: number) =>
      Math.min(getCourseUnderstandingCap(charId), Math.max(0, val))

    expect(clampForChar('CHR-09', 150)).toBe(150)
    expect(clampForChar('CHR-09', 210)).toBe(200)
    expect(clampForChar('CHR-01', 150)).toBe(120)
  })

  it('TC-T2-STAT-05: Mahika Clutch Submit (Aturan 85%) is strictly forbidden', () => {
    expect(canMahikaClutchSubmit()).toBe(false)
  })
})

describe('Tier 2 — Boundary Conditions: Critical Stacks & Code Blue Transitions', () => {
  it('TC-T2-CRIT-01: Critical stacks 0 to 5 rest scaling boundaries', () => {
    const baseEnergy = 4
    const baseJoy = 2

    // 0 Critical: +50% bonus
    expect(calcMahikaRestRecovery(baseEnergy, baseJoy, 0)).toEqual({
      energy: 6,
      joy: 2,
      isSpacedOut: false,
    })

    // 1 Critical: -33% -> energy 2.68 (3), joy 1.34 (1)
    const rec1 = calcMahikaRestRecovery(baseEnergy, baseJoy, 1)
    expect(rec1.energy).toBe(3)
    expect(rec1.joy).toBe(1)
    expect(rec1.isSpacedOut).toBe(false)

    // 2 Critical: -66% -> energy 1.36 (1), joy 0.68 (1)
    const rec2 = calcMahikaRestRecovery(baseEnergy, baseJoy, 2)
    expect(rec2.energy).toBe(1)
    expect(rec2.joy).toBe(1)
    expect(rec2.isSpacedOut).toBe(false)

    // Exactly 3 Critical: 100% Spaced Out
    const rec3 = calcMahikaRestRecovery(baseEnergy, baseJoy, 3)
    expect(rec3.energy).toBe(0)
    expect(rec3.joy).toBe(0)
    expect(rec3.isSpacedOut).toBe(true)

    // 4 Critical: remains 100% Spaced Out
    const rec4 = calcMahikaRestRecovery(baseEnergy, baseJoy, 4)
    expect(rec4.isSpacedOut).toBe(true)
  })

  it('TC-T2-CRIT-02: Code Blue trigger boundary at exactly 3 stacks', () => {
    expect(checkCodeBlueTrigger(0)).toBe(false)
    expect(checkCodeBlueTrigger(2)).toBe(false)
    expect(checkCodeBlueTrigger(3)).toBe(true)
    expect(checkCodeBlueTrigger(4)).toBe(true)
  })
})

describe('Tier 2 — Boundary Conditions: The Court Night Trial Restrictions', () => {
  it('TC-T2-COURT-01: Cycle 16 Malam cannot trigger The Court even with massive Devil stacks', () => {
    const rngAlwaysTrue = () => 0.00001
    // 50 stacks in Cycle 16 Malam -> must be strictly false
    expect(checkTheCourtTrigger(50, 16, 'Malam', false, rngAlwaysTrue)).toBe(false)
  })

  it('TC-T2-COURT-02: Non-Malam phases (Pagi, Siang, Sore) cannot trigger The Court', () => {
    const rngAlwaysTrue = () => 0.00001
    expect(checkTheCourtTrigger(20, 5, 'Pagi', false, rngAlwaysTrue)).toBe(false)
    expect(checkTheCourtTrigger(20, 5, 'Siang', false, rngAlwaysTrue)).toBe(false)
    expect(checkTheCourtTrigger(20, 5, 'Sore', false, rngAlwaysTrue)).toBe(false)
  })

  it('TC-T2-COURT-03: Carpe Diem and Judgement active cycles strictly suppress The Court', () => {
    const rngAlwaysTrue = () => 0.00001
    // Cycle 5 Malam with Carpe Diem active
    expect(checkTheCourtTrigger(15, 5, 'Malam', true, rngAlwaysTrue)).toBe(false)
  })

  it('TC-T2-COURT-04: The Court odds formula: devilStacks * 1.5%', () => {
    // 10 stacks -> 15% odds
    const rng14 = () => 0.14
    expect(checkTheCourtTrigger(10, 5, 'Malam', false, rng14)).toBe(true)

    const rng16 = () => 0.16
    expect(checkTheCourtTrigger(10, 5, 'Malam', false, rng16)).toBe(false)
  })
})

describe('Tier 2 — Boundary Conditions: Sudoku 6x6 Edge Cases & 3x Hint Exhaustion', () => {
  it('TC-T2-SUDOKU-01: validateSudoku6x6 rejects empty boards, incorrect dimensions, and zero digits', () => {
    expect(validateSudoku6x6([])).toBe(false)
    expect(validateSudoku6x6([[1, 2, 3], [4, 5, 6]])).toBe(false)

    // Complete board with one 0
    const boardWithZero = [
      [1, 2, 3, 4, 5, 6],
      [4, 5, 6, 1, 2, 3],
      [2, 3, 1, 5, 6, 4],
      [5, 6, 4, 2, 3, 1],
      [3, 1, 2, 6, 4, 5],
      [6, 4, 5, 3, 1, 0], // zero here
    ]
    expect(validateSudoku6x6(boardWithZero)).toBe(false)
  })

  it('TC-T2-SUDOKU-02: validateSudoku6x6 rejects row and column duplicates', () => {
    const rowDup = [
      [1, 1, 3, 4, 5, 6], // duplicate 1
      [4, 5, 6, 1, 2, 3],
      [2, 3, 1, 5, 6, 4],
      [5, 6, 4, 2, 3, 1],
      [3, 1, 2, 6, 4, 5],
      [6, 4, 5, 3, 1, 2],
    ]
    expect(validateSudoku6x6(rowDup)).toBe(false)

    const colDup = [
      [1, 2, 3, 4, 5, 6],
      [1, 5, 6, 2, 3, 4], // duplicate 1 in col 0
      [2, 3, 1, 5, 6, 4],
      [5, 6, 4, 2, 3, 1],
      [3, 1, 2, 6, 4, 5],
      [6, 4, 5, 3, 1, 2],
    ]
    expect(validateSudoku6x6(colDup)).toBe(false)
  })

  it('TC-T2-SUDOKU-03: validateSudoku6x6 rejects 3x2 subgrid duplicates', () => {
    // Duplicate 2 within the top-left 3x2 block (rows 0-1, cols 0-2)
    const blockDup = [
      [1, 2, 3, 4, 5, 6],
      [4, 2, 6, 1, 3, 5], // duplicate 2 in block
      [2, 3, 1, 5, 6, 4],
      [5, 6, 4, 2, 3, 1],
      [3, 1, 2, 6, 4, 5],
      [6, 4, 5, 3, 1, 2],
    ]
    expect(validateSudoku6x6(blockDup)).toBe(false)
  })

  it('TC-T2-SUDOKU-04: applyDebuggerHint enforces hard ceiling of 3 hints', () => {
    const puzzle = [
      [0, 0, 3, 4, 5, 6],
      [0, 0, 6, 1, 2, 3],
      [2, 3, 1, 5, 6, 4],
      [5, 6, 4, 2, 3, 1],
      [3, 1, 2, 6, 4, 5],
      [6, 4, 5, 3, 1, 2],
    ]
    const solution = [
      [1, 2, 3, 4, 5, 6],
      [4, 5, 6, 1, 2, 3],
      [2, 3, 1, 5, 6, 4],
      [5, 6, 4, 2, 3, 1],
      [3, 1, 2, 6, 4, 5],
      [6, 4, 5, 3, 1, 2],
    ]

    // Hint 1
    const h1 = applyDebuggerHint(puzzle, solution, 0)
    expect(h1.success).toBe(true)
    expect(h1.hintsUsed).toBe(1)

    // Hint 2
    const h2 = applyDebuggerHint(h1.puzzle, solution, 1)
    expect(h2.success).toBe(true)
    expect(h2.hintsUsed).toBe(2)

    // Hint 3
    const h3 = applyDebuggerHint(h2.puzzle, solution, 2)
    expect(h3.success).toBe(true)
    expect(h3.hintsUsed).toBe(3)

    // Hint 4 -> strictly rejected
    const h4 = applyDebuggerHint(h3.puzzle, solution, 3)
    expect(h4.success).toBe(false)
    expect(h4.hintsUsed).toBe(3)
  })
})

describe('Tier 2 — Boundary Conditions: Nindya Scale Lock & Lecturer Odds Clamping', () => {
  it('TC-T2-NINDYA-01: Scale Lock strictly active if even 1 small task is incomplete', () => {
    // 2 complete, 1 incomplete
    expect(
      checkScaleLockActive([
        { id: 'TSK-1101', isCompleted: true },
        { id: 'TSK-1102', isCompleted: true },
        { id: 'TSK-1103', isCompleted: false },
      ])
    ).toBe(true)

    // All 3 complete
    expect(
      checkScaleLockActive([
        { id: 'TSK-1101', isCompleted: true },
        { id: 'TSK-1102', isCompleted: true },
        { id: 'TSK-1103', isCompleted: true },
      ])
    ).toBe(false)
  })

  it('TC-T2-NINDYA-02: calcLecturerAssistanceOdds clamps at minimum 40% and maximum 95%', () => {
    expect(calcLecturerAssistanceOdds(-10)).toBe(0.40)
    expect(calcLecturerAssistanceOdds(0)).toBe(0.40)
    expect(calcLecturerAssistanceOdds(50)).toBe(0.65)
    expect(calcLecturerAssistanceOdds(100)).toBe(0.90)
    expect(calcLecturerAssistanceOdds(110)).toBe(0.95)
    expect(calcLecturerAssistanceOdds(200)).toBe(0.95)
  })

  it('TC-T2-NINDYA-03: Assistance threshold boundary: progress 69.9% rejected, 70.0% eligible', () => {
    expect(() => rollLecturerAssistance(50, 69.9, () => 0.1)).toThrow()
    const validRoll = rollLecturerAssistance(50, 70.0, () => 0.1)
    expect(validRoll.acc).toBe(true)
  })

  it('TC-T2-NINDYA-04: Prestressed resilience exact boundaries at burden 4 and 6', () => {
    expect(calcPrestressedResilience(3.9).progressMultiplier).toBe(1.0)
    expect(calcPrestressedResilience(4.0).progressMultiplier).toBe(1.25)
    expect(calcPrestressedResilience(5.9).costDiscount).toBe(0)
    expect(calcPrestressedResilience(6.0).costDiscount).toBe(1)
    expect(calcPrestressedResilience(6.0).progressMultiplier).toBe(1.50)
  })
})

describe('Tier 2 — Boundary Conditions: Pia Reagents & Stress Extinction', () => {
  it('TC-T2-PIA-01: Le Chatelier extinction triggers at stress >= 8', () => {
    expect(checkLeChatelierExtinction(7)).toBe(false)
    expect(checkLeChatelierExtinction(8)).toBe(true)
    expect(checkLeChatelierExtinction(10)).toBe(true)
  })
})
