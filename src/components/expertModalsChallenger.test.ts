// game/src/components/expertModalsChallenger.test.ts
// Empirical Challenger Stress-Test Suite for Milestone 4 UI Modals & Gameplay Components
import { describe, it, expect, beforeEach } from 'vitest'
import {
  generateSudoku6x6,
  validateSudoku6x6,
  getSudokuHint,
  synthesizePiaReagents,
  rollTarotVariant,
  rollTheCourtCards,
  calcLecturerAssistanceOdds,
  type ReagentType,
  type TarotVariant,
} from '../engine/expertMechanics'
import { createRng } from '../engine/rng'
import {
  NINDYA_ASSISTANCE_PROGRESS_THRESHOLD,
  RASHEED_SUDOKU_MAX_HINTS,
} from '../data/constants'
import { useGameStore } from '../store/useGameStore'
import { CriticalConditionNoticeModal } from './CriticalConditionNoticeModal'
import { LecturerAssistanceModal } from './LecturerAssistanceModal'
import { SudokuDebugModal } from './SudokuDebugModal'
import { PiaReagentModal } from './PiaReagentModal'
import { CourtModal } from './CourtModal'

describe('Empirical Challenger — Sudoku 6x6 Debugger (CHR-10 Rasheed)', () => {
  it('1.1: generates valid puzzle & solution pairs with locked clue cells across 50 seeds', () => {
    for (let s = 100; s < 150; s++) {
      const rng = createRng(s)
      const { puzzle, solution } = generateSudoku6x6(rng)

      expect(puzzle.length).toBe(6)
      expect(solution.length).toBe(6)
      expect(validateSudoku6x6(solution)).toBe(true)

      let emptyCount = 0
      for (let r = 0; r < 6; r++) {
        expect(puzzle[r].length).toBe(6)
        expect(solution[r].length).toBe(6)
        for (let c = 0; c < 6; c++) {
          if (puzzle[r][c] === 0) {
            emptyCount++
          } else {
            // Clue cell must match solution exactly
            expect(puzzle[r][c]).toBe(solution[r][c])
          }
        }
      }
      expect(emptyCount).toBeGreaterThan(0)
    }
  })

  it('1.2: validateSudoku6x6 rejects invalid boards (zeros, duplicates in row, column, 2x3 block)', () => {
    const rng = createRng(42)
    const { solution } = generateSudoku6x6(rng)

    // Valid solution must pass
    expect(validateSudoku6x6(solution)).toBe(true)

    // Zero in any cell must fail
    const withZero = solution.map((r) => [...r])
    withZero[2][3] = 0
    expect(validateSudoku6x6(withZero)).toBe(false)

    // Numbers out of range (e.g. 7 or -1) must fail
    const withSeven = solution.map((r) => [...r])
    withSeven[0][0] = 7
    expect(validateSudoku6x6(withSeven)).toBe(false)

    const withNegative = solution.map((r) => [...r])
    withNegative[1][1] = -1
    expect(validateSudoku6x6(withNegative)).toBe(false)

    // Row duplicate
    const rowDup = solution.map((r) => [...r])
    rowDup[0][1] = rowDup[0][0]
    expect(validateSudoku6x6(rowDup)).toBe(false)

    // Column duplicate
    const colDup = solution.map((r) => [...r])
    colDup[1][0] = colDup[0][0]
    expect(validateSudoku6x6(colDup)).toBe(false)

    // Sub-grid 2x3 duplicate (where row and column might otherwise look distinct)
    // Block 0: rows 0..1, cols 0..2
    const blockDup = solution.map((r) => [...r])
    // Swap cells within block to create duplicate
    blockDup[0][0] = blockDup[1][2]
    expect(validateSudoku6x6(blockDup)).toBe(false)
  })

  it('1.3: hint count strictly decrements and refuses hints once 3 hints are consumed', () => {
    const rng = createRng(777)
    const { puzzle, solution } = generateSudoku6x6(rng)

    let current = puzzle.map((r) => [...r])
    let hintsUsed = 0

    // Hint 1
    const h1 = getSudokuHint(current, solution, hintsUsed)
    expect(h1.success).toBe(true)
    expect(h1.hintsUsed).toBe(1)
    current = h1.puzzle

    // Hint 2
    const h2 = getSudokuHint(current, solution, h1.hintsUsed)
    expect(h2.success).toBe(true)
    expect(h2.hintsUsed).toBe(2)
    current = h2.puzzle

    // Hint 3
    const h3 = getSudokuHint(current, solution, h2.hintsUsed)
    expect(h3.success).toBe(true)
    expect(h3.hintsUsed).toBe(3)
    current = h3.puzzle

    // Hint 4: Exceeded quota (max 3 hints)
    const h4 = getSudokuHint(current, solution, h3.hintsUsed)
    expect(h4.success).toBe(false)
    expect(h4.hintsUsed).toBe(3)
    expect(h4.puzzle).toEqual(current)
  })

  it('1.4: board reset and cycle advancement on successful compile in store', () => {
    useGameStore.setState({ currentRun: null })
    useGameStore.getState().initRun('CHR-10', 42)

    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            isAiCatastrophicCrash: true,
            isSudokuDebugOpen: true,
            modalQueue: ['SUDOKU_DEBUG'],
          }
        : null,
    }))

    const initialCycle = useGameStore.getState().currentRun!.cycle

    // Successfully resolve Sudoku debugging
    useGameStore.getState().resolveSudokuDebug(true)

    const updatedRun = useGameStore.getState().currentRun!
    expect(updatedRun.isAiCatastrophicCrash).toBe(false)
    expect(updatedRun.isSudokuDebugOpen).toBe(false)
    expect(updatedRun.modalQueue).not.toContain('SUDOKU_DEBUG')
    expect(updatedRun.cycle).toBe(initialCycle)
    expect(updatedRun.phase).toBe('Sore') // Advances 2 phases (Pagi -> Sore)
  })
})

describe('Empirical Challenger — Pia Reagent Trifecta Synthesis (CHR-12 Pia)', () => {
  const ALL_REAGENTS: ReagentType[] = ['H+', 'OH-', 'Cat']

  it('2.1: exhaustively tests all 27 permutations and confirms order-independence', () => {
    const permutations: [ReagentType, ReagentType, ReagentType][] = []
    for (const r1 of ALL_REAGENTS) {
      for (const r2 of ALL_REAGENTS) {
        for (const r3 of ALL_REAGENTS) {
          permutations.push([r1, r2, r3])
        }
      }
    }
    expect(permutations.length).toBe(27)

    // Group permutations by canonical sorted key (counts of H+, OH-, Cat)
    const groups = new Map<string, typeof permutations>()
    for (const p of permutations) {
      const sortedKey = [...p].sort().join('-')
      if (!groups.has(sortedKey)) groups.set(sortedKey, [])
      groups.get(sortedKey)!.push(p)
    }

    // There must be exactly 10 unique multisets (combinations with replacement)
    expect(groups.size).toBe(10)

    // For every group, all permutations must synthesize to the exact same reaction
    for (const [key, permList] of groups.entries()) {
      const baseline = synthesizePiaReagents(permList[0])
      expect(baseline).toBeDefined()
      expect(baseline.name).toBeTruthy()
      expect(baseline.positiveEffect).toBeTruthy()
      expect(baseline.negativeEffect).toBeTruthy()

      for (let i = 1; i < permList.length; i++) {
        const result = synthesizePiaReagents(permList[i])
        expect(result.name).toBe(baseline.name)
        expect(result.key).toBe(baseline.key)
        expect(result.positiveEffect).toBe(baseline.positiveEffect)
        expect(result.negativeEffect).toBe(baseline.negativeEffect)
      }
    }
  })

  it('2.2: confirms all 10 real chemical reactions match their exact specifications', () => {
    const reactionCases: { reagents: [ReagentType, ReagentType, ReagentType]; expectedName: string }[] = [
      { reagents: ['H+', 'H+', 'H+'], expectedName: 'Piranha Solution' },
      { reagents: ['OH-', 'OH-', 'OH-'], expectedName: 'Phosphate-Buffered Saline' },
      { reagents: ['Cat', 'Cat', 'Cat'], expectedName: 'Ziegler-Natta Polymerization' },
      { reagents: ['H+', 'H+', 'OH-'], expectedName: 'Acidic Titration Curve' },
      { reagents: ['Cat', 'H+', 'H+'], expectedName: 'Fischer Esterification' },
      { reagents: ['H+', 'OH-', 'OH-'], expectedName: 'Alkaline Buffer Salt' },
      { reagents: ['Cat', 'OH-', 'OH-'], expectedName: 'Hydroxide Flocculation' },
      { reagents: ['Cat', 'Cat', 'H+'], expectedName: 'Grignard Reagent Synthesis' },
      { reagents: ['Cat', 'Cat', 'OH-'], expectedName: 'Fractional Crystallization' },
      { reagents: ['Cat', 'H+', 'OH-'], expectedName: "Le Chatelier's Dynamic Equilibrium" },
    ]

    for (const { reagents, expectedName } of reactionCases) {
      const result = synthesizePiaReagents(reagents)
      expect(result.name).toBe(expectedName)
    }
  })

  it('2.3: store integration synthesizes reaction and updates active run state', () => {
    useGameStore.setState({ currentRun: null })
    useGameStore.getState().initRun('CHR-12', 101)

    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, modalQueue: ['PIA_REAGENT'] } : null,
    }))

    // Synthesize Fischer Esterification (H+, H+, Cat)
    useGameStore.getState().synthesizePiaReaction(['H+', 'Cat', 'H+'])

    const run = useGameStore.getState().currentRun!
    expect(run.piaActiveReaction).toBe('fischerEsterification')
    expect(run.modalQueue).not.toContain('PIA_REAGENT')
  })
})

describe('Empirical Challenger — Lecturer Assistance (CHR-11 Nindya)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('3.1: rejects assistance requests when task progress is strictly below 70%', () => {
    useGameStore.getState().initRun('CHR-11', 42)
    const run = useGameStore.getState().currentRun!
    const task = run.activeTasks[0]
    expect(task).toBeDefined()

    // Test multiple progress values below 70%
    const belowThresholdValues = [0, 10, 30, 50, 68, 69]
    for (const p of belowThresholdValues) {
      useGameStore.setState((s) => ({
        currentRun: s.currentRun
          ? {
              ...s.currentRun,
              activeTasks: s.currentRun.activeTasks.map((t) =>
                t.id === task.id ? { ...t, progress: (t.targetProgress * p) / 100, isAccApproved: false } : t
              ),
            }
          : null,
      }))

      const res = useGameStore.getState().requestLecturerAssistance(task.id)
      expect(res).toBeNull()
      const currentTask = useGameStore.getState().currentRun!.activeTasks.find((t) => t.id === task.id)!
      expect(currentTask.isAccApproved).toBeFalsy()
    }
  })

  it('3.2: allows assistance when progress is >= 70% and computes dynamic odds', () => {
    useGameStore.getState().initRun('CHR-11', 42)
    const run = useGameStore.getState().currentRun!
    const task = run.activeTasks[0]

    // Set progress to exactly 70% on a Sedang task
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            activeTasks: s.currentRun.activeTasks.map((t) =>
              t.id === task.id ? { ...t, scale: 'Sedang' as const, progress: Math.ceil(t.targetProgress * 0.7) } : t
            ),
          }
        : null,
    }))

    const res = useGameStore.getState().requestLecturerAssistance(task.id)
    expect(res).not.toBeNull()
    expect(res!.accChance).toBeGreaterThanOrEqual(0.4)
    expect(res!.accChance).toBeLessThanOrEqual(0.95)
  })

  it('3.3: verifies ACC vs Coret Merah state updates empirically across deterministic runs', () => {
    let accObserved = false
    let coretMerahObserved = false

    // Run across multiple seeds until both ACC and Coret Merah are observed
    for (let seed = 1; seed <= 50; seed++) {
      useGameStore.setState({ currentRun: null })
      useGameStore.getState().initRun('CHR-11', seed)

      const initialRun = useGameStore.getState().currentRun!
      const targetTask = initialRun.activeTasks[0]
      const targetProg = targetTask.targetProgress
      const setProg = Math.ceil(targetProg * 0.75) // 75% progress

      useGameStore.setState((s) => ({
        currentRun: s.currentRun
          ? {
              ...s.currentRun,
              activeTasks: s.currentRun.activeTasks.map((t) =>
                t.id === targetTask.id ? { ...t, scale: 'Sedang' as const, progress: setProg, isAccApproved: false } : t
              ),
              stats: { ...s.currentRun.stats, stress: 3 },
            }
          : null,
      }))

      const res = useGameStore.getState().requestLecturerAssistance(targetTask.id)
      expect(res).not.toBeNull()

      const postRun = useGameStore.getState().currentRun!
      const postTask = postRun.activeTasks.find((t) => t.id === targetTask.id)!

      if (res!.isAcc) {
        accObserved = true
        expect(postTask.isAccApproved).toBe(true)
      } else {
        coretMerahObserved = true
        expect(postTask.isAccApproved).toBeFalsy()
        // Progress reduced by -20%
        expect(postTask.progress).toBeLessThan(setProg)
        // Stress increased by +2
        expect(postRun.stats.stress).toBe(5) // 3 + 2
      }

      if (accObserved && coretMerahObserved) break
    }

    expect(accObserved).toBe(true)
    expect(coretMerahObserved).toBe(true)
  })
})

describe('Empirical Challenger — Midnight Moot Court (CHR-09 Rendra)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('4.1: generates valid Tarot variant and 5 cards across all 15 playable cycles', () => {
    const validVariants: TarotVariant[] = [
      'The Fool',
      'The High Priestess',
      'Wheel of Fortune',
      'Justice',
      'The Hanged Man',
      'The Hermit',
      'Death',
    ]

    for (let cycle = 1; cycle <= 15; cycle++) {
      const rng = createRng(1234 + cycle * 71)
      const variant = rollTarotVariant(rng)
      expect(validVariants).toContain(variant)

      const cards = rollTheCourtCards(variant, rng)
      expect(cards.length).toBe(5)

      for (const card of cards) {
        expect(['CARPE_DIEM', 'JUDGEMENT', 'NEUTRAL']).toContain(card.outcome)
        expect(card.multiplier).toBeGreaterThanOrEqual(1)
        expect(card.multiplier).toBeLessThanOrEqual(4)
      }
    }
  })

  it('4.2: executes card selection and verifies state updates (Carpe Diem, Judgement, Normal)', () => {
    let carpeDiemObserved = false
    let judgementObserved = false

    for (let seed = 1; seed <= 50; seed++) {
      useGameStore.setState({ currentRun: null })
      useGameStore.getState().initRun('CHR-09', seed)

      useGameStore.setState((s) => ({
        currentRun: s.currentRun
          ? {
              ...s.currentRun,
              cycle: 3,
              phase: 'Malam',
              devilStacks: 5,
              modalQueue: ['COURT'],
            }
          : null,
      }))

      // Pick card index 0
      useGameStore.getState().resolveCourtChoice(0)

      const postRun = useGameStore.getState().currentRun!
      expect(postRun.devilStacks).toBe(0) // Devil stacks reset to 0
      expect(postRun.modalQueue).not.toContain('COURT') // Modal popped

      if ((postRun.carpeDiemCyclesLeft ?? 0) > 0) {
        carpeDiemObserved = true
        expect(postRun.stats.energy).toBe(10)
      }

      if ((postRun.judgementCyclesLeft ?? 0) > 0) {
        judgementObserved = true
        expect(postRun.stats.energy).toBe(0)
      }

      if (carpeDiemObserved && judgementObserved) break
    }

    expect(carpeDiemObserved).toBe(true)
    expect(judgementObserved).toBe(true)
  })
})

describe('Empirical Challenger — CriticalConditionNoticeModal', () => {
  it('5.1: modal correctly handles dismiss action via dismissCriticalNotice', () => {
    useGameStore.setState({ currentRun: null })
    useGameStore.getState().initRun('CHR-07', 42)

    useGameStore.getState().openCriticalNotice('OVERWHELMED')
    expect(useGameStore.getState().currentRun?.modalQueue).toContain('CRITICAL_CONDITION_NOTICE')

    useGameStore.getState().dismissCriticalNotice()
    expect(useGameStore.getState().currentRun?.modalQueue).not.toContain('CRITICAL_CONDITION_NOTICE')
  })
})
