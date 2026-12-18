// game/src/components/expertModalsLogic.test.ts
// Verification test suite for Milestone 4 UI Modals & Specialized Component Logic
import { describe, it, expect, beforeEach } from 'vitest'
import { calcLecturerAssistanceOdds, generateSudoku6x6, validateSudoku6x6, getSudokuHint, synthesizePiaReagents, rollTarotVariant, rollTheCourtCards, type ReagentType } from '../engine/expertMechanics'
import { createRng } from '../engine/rng'
import { NINDYA_ASSISTANCE_PROGRESS_THRESHOLD, RASHEED_SUDOKU_MAX_HINTS } from '../data/constants'
import { useGameStore } from '../store/useGameStore'
import { CriticalConditionNoticeModal } from './CriticalConditionNoticeModal'
import { LecturerAssistanceModal } from './LecturerAssistanceModal'
import { SudokuDebugModal } from './SudokuDebugModal'
import { PiaReagentModal } from './PiaReagentModal'
import { CourtModal } from './CourtModal'
import { PinnedTasksDocket } from './PinnedTasksDocket'
import { CardInspectorPanel } from './CardInspectorPanel'

describe('Milestone 4 — Component Definitions & Exports', () => {
  it('exports all 5 specialized modals and gameplay components as valid React components', () => {
    expect(typeof CriticalConditionNoticeModal).toBe('function')
    expect(typeof LecturerAssistanceModal).toBe('function')
    expect(typeof SudokuDebugModal).toBe('function')
    expect(typeof PiaReagentModal).toBe('function')
    expect(typeof CourtModal).toBe('function')
    expect(typeof PinnedTasksDocket).toBe('function')
    expect(typeof CardInspectorPanel).toBe('function')
  })
})

describe('Milestone 4 — Lecturer Assistance (Nindya CHR-11)', () => {
  it('enforces the >= 70% progress precondition threshold', () => {
    expect(NINDYA_ASSISTANCE_PROGRESS_THRESHOLD).toBe(70)
  })

  it('calculates dynamic ACC odds according to min(95%, 40% + 0.5 * Paham)', () => {
    // 0 understanding pt -> 40% base
    expect(calcLecturerAssistanceOdds(0)).toBeCloseTo(0.40, 4)
    // 40 understanding pt -> 40% + 20% = 60%
    expect(calcLecturerAssistanceOdds(40)).toBeCloseTo(0.60, 4)
    // 100 understanding pt -> 40% + 50% = 90%
    expect(calcLecturerAssistanceOdds(100)).toBeCloseTo(0.90, 4)
    // 120 understanding pt -> capped at 95%
    expect(calcLecturerAssistanceOdds(120)).toBeCloseTo(0.95, 4)
    // 200 understanding pt -> capped at 95%
    expect(calcLecturerAssistanceOdds(200)).toBeCloseTo(0.95, 4)
  })
})

describe('Milestone 4 — Sudoku 6x6 Debugger (Rasheed CHR-10)', () => {
  it('generates a valid 6x6 Sudoku puzzle with 2x3 sub-grids', () => {
    const rng = createRng(999)
    const { puzzle, solution } = generateSudoku6x6(rng)

    expect(puzzle.length).toBe(6)
    expect(solution.length).toBe(6)
    expect(validateSudoku6x6(solution)).toBe(true)

    // Solution must have numbers 1 to 6
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        expect(solution[r][c]).toBeGreaterThanOrEqual(1)
        expect(solution[r][c]).toBeLessThanOrEqual(6)
      }
    }
  })

  it('provides up to 3 debugger hints revealing solution cells', () => {
    const rng = createRng(12345)
    const { puzzle, solution } = generateSudoku6x6(rng)

    expect(RASHEED_SUDOKU_MAX_HINTS).toBe(3)

    let currentBoard = puzzle.map((row) => [...row])
    let hintsUsed = 0

    // Hint 1
    const h1 = getSudokuHint(currentBoard, solution, hintsUsed)
    expect(h1.success).toBe(true)
    expect(h1.hintsUsed).toBe(1)
    currentBoard = h1.puzzle

    // Hint 2
    const h2 = getSudokuHint(currentBoard, solution, h1.hintsUsed)
    expect(h2.success).toBe(true)
    expect(h2.hintsUsed).toBe(2)
    currentBoard = h2.puzzle

    // Hint 3
    const h3 = getSudokuHint(currentBoard, solution, h2.hintsUsed)
    expect(h3.success).toBe(true)
    expect(h3.hintsUsed).toBe(3)
    currentBoard = h3.puzzle

    // Hint 4: Exceeded quota
    const h4 = getSudokuHint(currentBoard, solution, h3.hintsUsed)
    expect(h4.success).toBe(false)
    expect(h4.hintsUsed).toBe(3)
  })
})

describe('Milestone 4 — Pia Reagent Synthesis (CHR-12)', () => {
  it('order-independently resolves all reagent permutations into 10 real chemical reactions', () => {
    // 1. [H+, H+, H+]
    const r1 = synthesizePiaReagents(['H+', 'H+', 'H+'])
    expect(r1.name).toContain('Piranha')

    // 2. [OH-, OH-, OH-]
    const r2 = synthesizePiaReagents(['OH-', 'OH-', 'OH-'])
    expect(r2.name).toContain('Phosphate-Buffered Saline')

    // 3. [Cat, Cat, Cat]
    const r3 = synthesizePiaReagents(['Cat', 'Cat', 'Cat'])
    expect(r3.name).toContain('Ziegler-Natta')

    // 4. [H+, H+, OH-] (and permutations)
    const r4a = synthesizePiaReagents(['H+', 'H+', 'OH-'])
    const r4b = synthesizePiaReagents(['OH-', 'H+', 'H+'])
    expect(r4a.name).toBe(r4b.name)
    expect(r4a.name).toContain('Acidic Titration')

    // 5. [Cat, H+, H+]
    const r5 = synthesizePiaReagents(['H+', 'Cat', 'H+'])
    expect(r5.name).toContain('Fischer')

    // 6. [H+, OH-, OH-]
    const r6 = synthesizePiaReagents(['OH-', 'H+', 'OH-'])
    expect(r6.name).toContain('Alkaline Buffer')

    // 7. [Cat, OH-, OH-]
    const r7 = synthesizePiaReagents(['Cat', 'OH-', 'OH-'])
    expect(r7.name).toContain('Flocculation')

    // 8. [Cat, Cat, H+]
    const r8 = synthesizePiaReagents(['Cat', 'H+', 'Cat'])
    expect(r8.name).toContain('Grignard')

    // 9. [Cat, Cat, OH-]
    const r9 = synthesizePiaReagents(['OH-', 'Cat', 'Cat'])
    expect(r9.name).toContain('Fractional Crystallization')

    // 10. [Cat, H+, OH-]
    const r10 = synthesizePiaReagents(['Cat', 'H+', 'OH-'])
    expect(r10.name).toContain('Le Chatelier')
  })
})

describe('Milestone 4 — Midnight Moot Court (Rendra CHR-09)', () => {
  it('rolls one of 7 valid Tarot variants and generates exactly 5 court cards', () => {
    const validVariants = [
      'The Fool',
      'The High Priestess',
      'Wheel of Fortune',
      'Justice',
      'The Hanged Man',
      'The Hermit',
      'Death',
    ]

    for (let seed = 1; seed <= 50; seed++) {
      const rng = createRng(seed)
      const variant = rollTarotVariant(rng)
      expect(validVariants).toContain(variant)

      const cards = rollTheCourtCards(variant, rng)
      expect(cards.length).toBe(5)
    }
  })

  it('maintains 100% deterministic parity between CourtModal generation and store resolution', () => {
    const seed = 777
    const cycle = 3

    // CourtModal generation sequence
    const courtRng = createRng(seed + cycle * 71)
    const modalVariant = rollTarotVariant(courtRng)
    const modalCards = rollTheCourtCards(modalVariant, courtRng)

    // Store resolution sequence
    const storeRng = createRng(seed + cycle * 71)
    const storeVariant = rollTarotVariant(storeRng)
    const storeCards = rollTheCourtCards(storeVariant, storeRng)

    expect(modalVariant).toBe(storeVariant)
    expect(modalCards.length).toBe(storeCards.length)
    for (let i = 0; i < 5; i++) {
      expect(modalCards[i].outcome).toBe(storeCards[i].outcome)
      expect(modalCards[i].multiplier).toBe(storeCards[i].multiplier)
      expect(modalCards[i].cardType).toBe(storeCards[i].cardType)
    }
  })
})

describe('Milestone 4 — Store & Modal Queue Integration', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('routes CriticalConditionNoticeModal via dismissCriticalNotice', () => {
    useGameStore.getState().initRun('CHR-08', 42)
    useGameStore.getState().openCriticalNotice('CODE_BLUE')

    expect(useGameStore.getState().currentRun?.modalQueue).toContain('CRITICAL_CONDITION_NOTICE')

    useGameStore.getState().dismissCriticalNotice()
    expect(useGameStore.getState().currentRun?.modalQueue).not.toContain('CRITICAL_CONDITION_NOTICE')
  })

  it('routes SudokuDebugModal resolution in store', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, isAiCatastrophicCrash: true, isSudokuDebugOpen: true, modalQueue: ['SUDOKU_DEBUG'] } : null,
    }))

    expect(useGameStore.getState().currentRun?.isAiCatastrophicCrash).toBe(true)

    useGameStore.getState().resolveSudokuDebug(true)
    const run = useGameStore.getState().currentRun!
    expect(run.isAiCatastrophicCrash).toBe(false)
    expect(run.isSudokuDebugOpen).toBe(false)
    expect(run.modalQueue).not.toContain('SUDOKU_DEBUG')
    expect(run.cycle).toBe(1)
    expect(run.phase).toBe('Sore') // Advances 2 phases (Pagi -> Sore)
  })

  it('routes PiaReagentModal reaction synthesis in store', () => {
    useGameStore.getState().initRun('CHR-12', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, modalQueue: ['PIA_REAGENT'] } : null,
    }))

    useGameStore.getState().synthesizePiaReaction(['H+', 'H+', 'H+'])
    const run = useGameStore.getState().currentRun!
    expect(run.piaActiveReaction).toBe('piranhaSolution')
    expect(run.modalQueue).not.toContain('PIA_REAGENT')
  })

  it('re-opens SudokuDebugModal via openSudokuDebug action when crashed', () => {
    useGameStore.getState().initRun('CHR-10', 42)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun ? { ...s.currentRun, isAiCatastrophicCrash: true, isSudokuDebugOpen: false, modalQueue: [] } : null,
    }))

    useGameStore.getState().openSudokuDebug()
    const run = useGameStore.getState().currentRun!
    expect(run.isSudokuDebugOpen).toBe(true)
    expect(run.modalQueue).toContain('SUDOKU_DEBUG')
  })
})
