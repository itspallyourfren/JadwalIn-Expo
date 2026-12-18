// game/src/engine/expertMechanics.challenger.test.ts
// Empirical Challenger Test Suite: Cross-Feature Mechanics, Reagent Permutations, & Boundary Oracles
import { describe, expect, it } from 'vitest'
import { createRng } from './rng'
import {
  calcPrestressedMentalResilience,
  calcTriageProgressBonus,
  canMahikaClutchSubmit,
  checkCodeBlueTrigger,
  checkLeChatelierExtinction,
  executeRevival,
  isLeChatelierExtinguished,
  isNindyaScaleLocked,
  resolveChemicalReaction,
  synthesizePiaReagents,
  REACTION_DEFINITIONS,
  ReagentType,
} from './expertMechanics'
import {
  EXCLUSIVE_TECHNIQUE_IDS,
  generateDraftOptions,
  generateStarterDeck,
} from './deck'
import {
  clampCourseUnderstanding,
  getCourseUnderstandingCap,
} from './formula'
import type { CharacterId } from '../data/types'

describe('Challenger M2.2 — 1. Pia Reagent Synthesis (Multiset Permutations & Le Chatelier)', () => {
  const ALL_REAGENTS: readonly ReagentType[] = ['H+', 'OH-', 'Cat'] as const

  // Helper: generate all permutations of an array
  const getPermutations = <T>(arr: T[]): T[][] => {
    if (arr.length <= 1) return [arr]
    const result: T[][] = []
    for (let i = 0; i < arr.length; i++) {
      const current = arr[i]
      const remaining = [...arr.slice(0, i), ...arr.slice(i + 1)]
      for (const p of getPermutations(remaining)) {
        result.push([current, ...p])
      }
    }
    return result
  }

  it('verifies catalog integrity: exactly 10 unique reactions defined', () => {
    const keys = Object.keys(REACTION_DEFINITIONS)
    expect(keys.length).toBe(10)

    const uniqueNames = new Set(Object.values(REACTION_DEFINITIONS).map((r) => r.name))
    expect(uniqueNames.size).toBe(10)

    const uniqueReactionKeys = new Set(Object.values(REACTION_DEFINITIONS).map((r) => r.key))
    expect(uniqueReactionKeys.size).toBe(10)
  })

  it('empirically tests all 27 3-tuples (order permutations) across all 10 reactions', () => {
    // Generate all 3^3 = 27 possible tuples
    const allTuples: [ReagentType, ReagentType, ReagentType][] = []
    for (const r1 of ALL_REAGENTS) {
      for (const r2 of ALL_REAGENTS) {
        for (const r3 of ALL_REAGENTS) {
          allTuples.push([r1, r2, r3])
        }
      }
    }
    expect(allTuples.length).toBe(27)

    const reactionCounts: Record<string, number> = {}

    for (const tuple of allTuples) {
      const res = synthesizePiaReagents(tuple)
      expect(res).toBeDefined()
      expect(res.name).toBeTruthy()
      expect(res.key).toBeTruthy()

      // resolveChemicalReaction alias must behave identically
      const resAlias = resolveChemicalReaction(tuple)
      expect(resAlias).toEqual(res)

      reactionCounts[res.key] = (reactionCounts[res.key] || 0) + 1

      // Verify that every permutation of this exact tuple produces the exact same reaction
      const perms = getPermutations(tuple)
      for (const p of perms) {
        const pTuple = p as [ReagentType, ReagentType, ReagentType]
        const pRes = synthesizePiaReagents(pTuple)
        expect(pRes.key).toBe(res.key)
        expect(pRes.name).toBe(res.name)
      }
    }

    // Mathematical verification of multiset partition sizes:
    // 3 homogeneous triples: 1 permutation each (1 * 3 = 3)
    // 6 pair+single triples: 3 permutations each (3 * 6 = 18)
    // 1 all-distinct triple: 6 permutations (6 * 1 = 6)
    // Total = 3 + 18 + 6 = 27
    expect(reactionCounts['piranhaSolution']).toBe(1) // [H+, H+, H+]
    expect(reactionCounts['phosphateBufferedSaline']).toBe(1) // [OH-, OH-, OH-]
    expect(reactionCounts['zieglerNattaPolymerization']).toBe(1) // [Cat, Cat, Cat]

    expect(reactionCounts['acidicTitrationCurve']).toBe(3) // 2 H+, 1 OH-
    expect(reactionCounts['fischerEsterification']).toBe(3) // 2 H+, 1 Cat
    expect(reactionCounts['alkalineBufferSalt']).toBe(3) // 2 OH-, 1 H+
    expect(reactionCounts['hydroxideFlocculation']).toBe(3) // 2 OH-, 1 Cat
    expect(reactionCounts['grignardReagentSynthesis']).toBe(3) // 2 Cat, 1 H+
    expect(reactionCounts['fractionalCrystallization']).toBe(3) // 2 Cat, 1 OH-

    expect(reactionCounts['leChatelierEquilibrium']).toBe(6) // 1 H+, 1 OH-, 1 Cat
  })

  it('rejects invalid/unrecognized combinations gracefully with descriptive error', () => {
    // Unknown reagent string
    expect(() =>
      synthesizePiaReagents(['H+', 'OH-', 'NaCl' as unknown as ReagentType])
    ).toThrowError(/Kombinasi reagen tidak valid/)

    expect(() =>
      synthesizePiaReagents(['X' as any, 'Y' as any, 'Z' as any])
    ).toThrowError(/Kombinasi reagen tidak valid/)

    expect(() =>
      synthesizePiaReagents(['' as any, '' as any, '' as any])
    ).toThrowError(/Kombinasi reagen tidak valid/)
  })

  it('validates Le Chatelier extinction at exact boundary stress >= 8', () => {
    // Below threshold (stress 0..7)
    for (let s = 0; s <= 7; s++) {
      expect(isLeChatelierExtinguished(s)).toBe(false)
      expect(checkLeChatelierExtinction(s)).toBe(false)
    }

    // Exact boundary (stress = 8)
    expect(isLeChatelierExtinguished(8)).toBe(true)
    expect(checkLeChatelierExtinction(8)).toBe(true)

    // Above boundary (stress = 9..15)
    for (let s = 9; s <= 15; s++) {
      expect(isLeChatelierExtinguished(s)).toBe(true)
      expect(checkLeChatelierExtinction(s)).toBe(true)
    }
  })
})

describe('Challenger M2.2 — 2. Mahika Triage, Code Blue & Revival', () => {
  it('tests calcTriageProgressBonus across exact boundary lifespans and ratios', () => {
    // Total lifespan <= 0 fallback
    expect(calcTriageProgressBonus(5, 0)).toBe(0.15)
    expect(calcTriageProgressBonus(0, -10)).toBe(0.15)

    // Scenario: totalLifespanBabak = 30
    // 1st third: remainingBabak > 20 (ratio > 2/3) -> +15%
    expect(calcTriageProgressBonus(30, 30)).toBe(0.15) // ratio 1.0 > 2/3
    expect(calcTriageProgressBonus(25, 30)).toBe(0.15) // ratio 0.833 > 2/3
    expect(calcTriageProgressBonus(21, 30)).toBe(0.15) // ratio 0.70 > 2/3

    // Exact boundary at 2/3 lifespan: remainingBabak = 20 (ratio = 2/3)
    // ratio > 2/3 is false, ratio > 1/3 is true -> +30%
    expect(calcTriageProgressBonus(20, 30)).toBe(0.30)

    // 2nd third: remainingBabak in (10, 20)
    expect(calcTriageProgressBonus(19, 30)).toBe(0.30)
    expect(calcTriageProgressBonus(15, 30)).toBe(0.30)
    expect(calcTriageProgressBonus(11, 30)).toBe(0.30)

    // Exact boundary at 1/3 lifespan: remainingBabak = 10 (ratio = 1/3)
    // ratio > 1/3 is false -> +45%
    expect(calcTriageProgressBonus(10, 30)).toBe(0.45)

    // Final third: remainingBabak <= 10 (ratio <= 1/3) -> +45%
    expect(calcTriageProgressBonus(9, 30)).toBe(0.45)
    expect(calcTriageProgressBonus(5, 30)).toBe(0.45)
    expect(calcTriageProgressBonus(1, 30)).toBe(0.45)
    expect(calcTriageProgressBonus(0, 30)).toBe(0.45)
  })

  it('canMahikaClutchSubmit is strictly false in all invocations', () => {
    expect(canMahikaClutchSubmit()).toBe(false)
    // Verify pure function behavior across repeated calls
    for (let i = 0; i < 10; i++) {
      expect(canMahikaClutchSubmit()).toBe(false)
    }
  })

  it('checkCodeBlueTrigger activates at exactly 3 Critical stacks, not 2', () => {
    expect(checkCodeBlueTrigger(0)).toBe(false)
    expect(checkCodeBlueTrigger(1)).toBe(false)
    expect(checkCodeBlueTrigger(2)).toBe(false) // 2 stacks: NO trigger

    expect(checkCodeBlueTrigger(3)).toBe(true) // 3 stacks: TRIGGER!
    expect(checkCodeBlueTrigger(4)).toBe(true)
    expect(checkCodeBlueTrigger(10)).toBe(true)
  })

  it('executeRevival properly modifies vitals, clears critical, and exits Code Blue', () => {
    // Standard Code Blue state (e.g. stress 10, joy 1)
    const rev1 = executeRevival(10, 1)
    expect(rev1.newStress).toBe(4) // 10 - 6 = 4
    expect(rev1.newJoy).toBe(0) // 1 - 1 = 0
    expect(rev1.newEnergy).toBe(0) // energy resets to 0
    expect(rev1.criticalStacks).toBe(0) // critical cleared
    expect(rev1.exitCodeBlue).toBe(true) // code blue cleared

    // Over-cap stress during Code Blue (e.g. stress 15, joy 4)
    const rev2 = executeRevival(15, 4)
    expect(rev2.newStress).toBe(9) // 15 - 6 = 9
    expect(rev2.newJoy).toBe(3) // 4 - 1 = 3
    expect(rev2.newEnergy).toBe(0)
    expect(rev2.criticalStacks).toBe(0)
    expect(rev2.exitCodeBlue).toBe(true)

    // Floor clamping (stress < 6, joy = 0)
    const rev3 = executeRevival(3, 0)
    expect(rev3.newStress).toBe(0) // max(0, 3 - 6) = 0
    expect(rev3.newJoy).toBe(0) // max(0, 0 - 1) = 0
    expect(rev3.newEnergy).toBe(0)
  })
})

describe('Challenger M2.2 — 3. Nindya Scale Lock & Prestressed Resilience', () => {
  it('isNindyaScaleLocked strictly requires all 3 small studio tasks (TSK-1101..1103)', () => {
    // String array input
    expect(isNindyaScaleLocked([])).toBe(true)
    expect(isNindyaScaleLocked(['TSK-1101'])).toBe(true)
    expect(isNindyaScaleLocked(['TSK-1101', 'TSK-1102'])).toBe(true)
    expect(isNindyaScaleLocked(['TSK-1102', 'TSK-1103'])).toBe(true) // missing TSK-1101
    expect(isNindyaScaleLocked(['TSK-1105', 'TSK-1108', 'TSK-1114'])).toBe(true) // only non-small tasks

    // Exactly all 3 small tasks completed
    expect(isNindyaScaleLocked(['TSK-1101', 'TSK-1102', 'TSK-1103'])).toBe(false)

    // All 3 small tasks + higher scale tasks
    expect(
      isNindyaScaleLocked(['TSK-1101', 'TSK-1102', 'TSK-1103', 'TSK-1105', 'TSK-1108'])
    ).toBe(false)

    // Object array input (TaskRunState objects)
    const taskObjs = [
      { id: 'TSK-1101', isCompleted: true },
      { id: 'TSK-1102', isCompleted: true },
      { id: 'TSK-1103', isCompleted: false },
    ]
    expect(isNindyaScaleLocked(taskObjs)).toBe(true)

    taskObjs[2].isCompleted = true
    expect(isNindyaScaleLocked(taskObjs)).toBe(false)
  })

  it('calcPrestressedMentalResilience enforces exact tier boundaries', () => {
    // Burden < 4: 0 bonus, 0 discount
    expect(calcPrestressedMentalResilience(0)).toEqual({ progressMultiplier: 1.0, costDiscount: 0 })
    expect(calcPrestressedMentalResilience(1)).toEqual({ progressMultiplier: 1.0, costDiscount: 0 })
    expect(calcPrestressedMentalResilience(2)).toEqual({ progressMultiplier: 1.0, costDiscount: 0 })
    expect(calcPrestressedMentalResilience(3)).toEqual({ progressMultiplier: 1.0, costDiscount: 0 })
    expect(calcPrestressedMentalResilience(3.99)).toEqual({ progressMultiplier: 1.0, costDiscount: 0 })

    // Burden 4..5: +25% progress multiplier (1.25), 0 energy discount
    expect(calcPrestressedMentalResilience(4.0)).toEqual({ progressMultiplier: 1.25, costDiscount: 0 })
    expect(calcPrestressedMentalResilience(4.5)).toEqual({ progressMultiplier: 1.25, costDiscount: 0 })
    expect(calcPrestressedMentalResilience(5.0)).toEqual({ progressMultiplier: 1.25, costDiscount: 0 })
    expect(calcPrestressedMentalResilience(5.99)).toEqual({ progressMultiplier: 1.25, costDiscount: 0 })

    // Burden >= 6: +50% progress multiplier (1.50), -1 Energy discount (costDiscount = 1)
    expect(calcPrestressedMentalResilience(6.0)).toEqual({ progressMultiplier: 1.50, costDiscount: 1 })
    expect(calcPrestressedMentalResilience(7.0)).toEqual({ progressMultiplier: 1.50, costDiscount: 1 })
    expect(calcPrestressedMentalResilience(10.0)).toEqual({ progressMultiplier: 1.50, costDiscount: 1 })
  })
})

describe('Challenger M2.2 — 4. R1/R2 Engine Adapters', () => {
  it('EXCLUSIVE_TECHNIQUE_IDS strictly isolates TEK_23, TEK_36, TEK_37, TEK_38', () => {
    expect(EXCLUSIVE_TECHNIQUE_IDS).toEqual(['TEK_23', 'TEK_36', 'TEK_37', 'TEK_38'])

    // Draft options must NEVER contain any exclusive card across 50 seed iterations
    for (let seed = 1; seed <= 50; seed++) {
      const rng = createRng(seed * 11)
      const draft = generateDraftOptions([], rng, 3, 1)
      expect(draft.length).toBe(3)
      for (const card of draft) {
        expect(EXCLUSIVE_TECHNIQUE_IDS).not.toContain(card.id)
      }
    }
  })

  it('standard character starter decks never contain exclusive cards', () => {
    const testChars: CharacterId[] = [
      'CHR-01', 'CHR-02', 'CHR-03', 'CHR-05', 'CHR-06',
      'CHR-07', 'CHR-08', 'CHR-10', 'CHR-11', 'CHR-12',
    ]

    for (const charId of testChars) {
      for (let s = 1; s <= 5; s++) {
        const deck = generateStarterDeck(charId, createRng(s * 100))
        expect(deck.length).toBe(7)
        for (const cardId of deck) {
          expect(EXCLUSIVE_TECHNIQUE_IDS).not.toContain(cardId)
        }
      }
    }
  })

  it('Rendra CHR-09 starter deck contains exactly 5 common cards + 1 TEK_38 (length 6)', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const deck = generateStarterDeck('CHR-09', createRng(seed * 77))
      expect(deck.length).toBe(6)

      const devilCount = deck.filter((c) => c === 'TEK_38').length
      expect(devilCount).toBe(1)

      const nonDevilCards = deck.filter((c) => c !== 'TEK_38')
      expect(nonDevilCards.length).toBe(5)
      for (const cardId of nonDevilCards) {
        expect(EXCLUSIVE_TECHNIQUE_IDS).not.toContain(cardId)
      }
    }
  })

  it('formula.ts getCourseUnderstandingCap returns 200 for CHR-09, 160 for CHR-10, and 120 for others', () => {
    // CHR-09 Rendra
    expect(getCourseUnderstandingCap('CHR-09')).toBe(200)

    // CHR-10 Rasheed
    expect(getCourseUnderstandingCap('CHR-10')).toBe(160)

    // All other characters return 120
    const otherChars: (CharacterId | string | undefined)[] = [
      'CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06',
      'CHR-07', 'CHR-08', 'CHR-11', 'CHR-12',
      undefined, '', 'UNKNOWN',
    ]
    for (const char of otherChars) {
      expect(getCourseUnderstandingCap(char as any)).toBe(120)
    }

    // Clamp validation
    expect(clampCourseUnderstanding(150, 'CHR-09')).toBe(150)
    expect(clampCourseUnderstanding(200, 'CHR-09')).toBe(200)
    expect(clampCourseUnderstanding(250, 'CHR-09')).toBe(200)
    expect(clampCourseUnderstanding(-10, 'CHR-09')).toBe(0)

    expect(clampCourseUnderstanding(150, 'CHR-10')).toBe(150)
    expect(clampCourseUnderstanding(160, 'CHR-10')).toBe(160)
    expect(clampCourseUnderstanding(180, 'CHR-10')).toBe(160)

    expect(clampCourseUnderstanding(120, 'CHR-01')).toBe(120)
    expect(clampCourseUnderstanding(150, 'CHR-01')).toBe(120)
    expect(clampCourseUnderstanding(-10, 'CHR-01')).toBe(0)
  })
})
