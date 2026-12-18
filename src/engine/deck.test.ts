import { describe, expect, it } from 'vitest'
import type { TechniqueId } from '../data/types'
import {
  canThinTechnique,
  drawCards,
  drawHand,
  generateDraftOptions,
  generateStarterDeck,
  getCardLockBadges,
  getCardTier,
  getCardTierBadgeStyle,
  getTechniqueRarityWeights,
  isCharacterExclusiveTechnique,
  isTechniquePlayable,
  rerollHand,
  resolveCardPlayed,
  sanitizeDeckPiles,
  shufflePile,
  CHARACTER_EXCLUSIVE_TECHNIQUE_IDS,
} from './deck'
import { createRng } from './rng'

describe('deck engine', () => {
  const rng = createRng(42)

  it('generateStarterDeck produces 7 unique cards for standard character', () => {
    const deck = generateStarterDeck('CHR-01', createRng(100))
    expect(deck.length).toBe(7)
    // All cards must be unique
    const unique = new Set(deck)
    expect(unique.size).toBe(7)
    // Must not include exclusive TEK_23 or exhaust TEK_24
    expect(deck).not.toContain('TEK_23')
    expect(deck).not.toContain('TEK_24')
  })

  it('generateStarterDeck produces 8 cards for Fabian CHR-04 including TEK_23', () => {
    const deck = generateStarterDeck('CHR-04', createRng(100))
    expect(deck.length).toBe(8)
    // Fabian gets 7 common cards + TEK_23
    expect(deck).toContain('TEK_23')
    const unique = new Set(deck)
    expect(unique.size).toBe(8)
  })

  it('generateStarterDeck and generateDraftOptions allow TEK_06 and TEK_24 in general pool for Celyn and Mahika', () => {
    let sawTek06Or24 = false
    for (let seed = 1; seed <= 30; seed++) {
      const celynDraft = generateDraftOptions([], createRng(seed), 3, 1, 'CHR-03')
      const mahikaDraft = generateDraftOptions([], createRng(seed), 3, 1, 'CHR-08')
      if (celynDraft.some((c) => c.id === 'TEK_06' || c.id === 'TEK_24') || mahikaDraft.some((c) => c.id === 'TEK_06' || c.id === 'TEK_24')) {
        sawTek06Or24 = true
      }
    }
    expect(sawTek06Or24).toBe(true)
  })

  it('generateStarterDeck generates varied decks with different seeds', () => {
    const deck1 = generateStarterDeck('CHR-01', createRng(111))
    const deck2 = generateStarterDeck('CHR-01', createRng(999))
    // Different seeds should not produce the exact same 7 cards
    expect(deck1).not.toEqual(deck2)
  })

  it('generateStarterDeck is deterministic given same seed', () => {
    const deckA = generateStarterDeck('CHR-02', createRng(777))
    const deckB = generateStarterDeck('CHR-02', createRng(777))
    expect(deckA).toEqual(deckB)
  })

  it('getTechniqueRarityWeights scales Sedang (+2), Rendah (+3), Sangat Rendah (+4) per chapter up to chapter 3', () => {
    // Chapter 1 (base weights)
    const w1 = getTechniqueRarityWeights(1)
    expect(w1.Tinggi).toBe(35)
    expect(w1.Sedang).toBe(20)
    expect(w1.Rendah).toBe(10)
    expect(w1['Sangat Rendah']).toBe(5)

    // Chapter 2 (+2 sedang, +3 rendah, +4 sangat rendah)
    const w2 = getTechniqueRarityWeights(2)
    expect(w2.Tinggi).toBe(35)
    expect(w2.Sedang).toBe(22)
    expect(w2.Rendah).toBe(13)
    expect(w2['Sangat Rendah']).toBe(9)

    // Chapter 3 (Max cap: sedang 24, rendah 16, sangat rendah 13)
    const w3 = getTechniqueRarityWeights(3)
    expect(w3.Tinggi).toBe(35)
    expect(w3.Sedang).toBe(24)
    expect(w3.Rendah).toBe(16)
    expect(w3['Sangat Rendah']).toBe(13)

    // Chapter 4 (Remains at max cap)
    const w4 = getTechniqueRarityWeights(4)
    expect(w4.Tinggi).toBe(35)
    expect(w4.Sedang).toBe(24)
    expect(w4.Rendah).toBe(16)
    expect(w4['Sangat Rendah']).toBe(13)
  })

  it('generateDraftOptions picks 3 unowned cards excluding TEK_23 and TEK_24', () => {
    const existingDeck: TechniqueId[] = ['TEK_01', 'TEK_02', 'TEK_03']
    const options = generateDraftOptions(existingDeck, createRng(500), 3, 2)
    expect(options.length).toBe(3)
    for (const opt of options) {
      expect(existingDeck).not.toContain(opt.id)
      expect(opt.id).not.toBe('TEK_23')
      expect(opt.id).not.toBe('TEK_24')
    }
  })

  it('shufflePile produces deterministic shuffle', () => {
    const pile: TechniqueId[] = ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04', 'TEK_05']
    const shuffled1 = shufflePile(pile, createRng(100))
    const shuffled2 = shufflePile(pile, createRng(100))
    expect(shuffled1).toEqual(shuffled2)
    expect(shuffled1.sort()).toEqual([...pile].sort())
  })

  it('drawHand draws requested count from drawPile', () => {
    const drawPile: TechniqueId[] = ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04']
    const discardPile: TechniqueId[] = []
    const res = drawHand(drawPile, discardPile, 3, rng)

    expect(res.hand.length).toBe(3)
    expect(res.drawPile.length).toBe(1)
    expect(res.discardPile.length).toBe(0)
  })

  it('drawCards auto-reshuffles discard pile when draw pile is exhausted', () => {
    const drawPile: TechniqueId[] = ['TEK_01']
    const discardPile: TechniqueId[] = ['TEK_02', 'TEK_03', 'TEK_04', 'TEK_05']
    const res = drawCards(drawPile, discardPile, 3, rng)

    expect(res.drawn.length).toBe(3)
    expect(res.drawn[0]).toBe('TEK_01')
    expect(res.drawPile.length).toBe(2)
    expect(res.discardPile.length).toBe(0)
  })

  it('rerollHand discards existing hand and draws fresh hand', () => {
    const hand: TechniqueId[] = ['TEK_01', 'TEK_02', 'TEK_03']
    const drawPile: TechniqueId[] = ['TEK_04', 'TEK_05', 'TEK_06']
    const discardPile: TechniqueId[] = []

    const res = rerollHand(hand, drawPile, discardPile, 3, rng)

    expect(res.hand.length).toBe(3)
    expect(res.hand).toEqual(['TEK_04', 'TEK_05', 'TEK_06'])
    expect(res.discardPile).toEqual(hand)
  })

  it('resolveCardPlayed puts regular card in discard and TEK_24 in exhaust', () => {
    const resNormal = resolveCardPlayed('TEK_01', [], [])
    expect(resNormal.discardPile).toEqual(['TEK_01'])
    expect(resNormal.exhaustPile).toEqual([])

    const resExhaust = resolveCardPlayed('TEK_24', [], [])
    expect(resExhaust.discardPile).toEqual([])
    expect(resExhaust.exhaustPile).toEqual(['TEK_24'])
  })

  it('filters cards by phase so phase-restricted cards only appear when phase matches', () => {
    // TEK_07 has timeRequirement 'Malam', TEK_01 and TEK_02 are 'Bebas'
    const drawPile: TechniqueId[] = ['TEK_07', 'TEK_01', 'TEK_02']
    const resPagi = drawHand(drawPile, [], 2, rng, 'Pagi')
    expect(resPagi.hand).toEqual(['TEK_01', 'TEK_02'])
    expect(resPagi.drawPile).toContain('TEK_07')

    const resMalam = drawHand(drawPile, [], 2, rng, 'Malam')
    expect(resMalam.hand).toContain('TEK_07')
  })

  it('drawHand falls back to drawing phase-ineligible cards when not enough eligible cards exist to satisfy hand count', () => {
    // 2 Bebas cards and 4 Malam cards. In Pagi, requesting 3 cards must return 3 cards (never starved to 2).
    const drawPile: TechniqueId[] = ['TEK_07', 'TEK_17', 'TEK_28', 'TEK_01', 'TEK_02', 'TEK_24']
    const res = drawHand(drawPile, [], 3, rng, 'Pagi')
    expect(res.hand.length).toBe(3)
    expect(res.hand).toContain('TEK_01')
    expect(res.hand).toContain('TEK_02')
    const thirdCard = res.hand.find((id) => id !== 'TEK_01' && id !== 'TEK_02')
    expect(['TEK_07', 'TEK_17', 'TEK_28', 'TEK_24']).toContain(thirdCard)
  })

  it('isTechniquePlayable evaluates energy, phase, task requirements, and allowedCardId', () => {
    // TEK_01: energy -2, Bebas
    const tek01 = { id: 'TEK_01' as TechniqueId, name: 'Feynman', timeRequirement: 'Bebas' as const, energy: -2, rarity: 'Tinggi' as const, understanding: 4, progress: 12, joy: 0, stress: 1, specialEffect: '', description: '' }
    expect(isTechniquePlayable(tek01, 2, 'Pagi')).toBe(true)
    expect(isTechniquePlayable(tek01, 1, 'Pagi')).toBe(false)

    // TEK_07: energy -3, Malam
    const tek07 = { id: 'TEK_07' as TechniqueId, name: 'Ulysses', timeRequirement: 'Malam' as const, energy: -3, rarity: 'Rendah' as const, understanding: 6, progress: 14, joy: -1, stress: 2, specialEffect: '', description: '' }
    expect(isTechniquePlayable(tek07, 3, 'Malam')).toBe(true)
    expect(isTechniquePlayable(tek07, 3, 'Siang')).toBe(false)

    // TEK_24: SKS (now general technique card, playable in any phase for all characters including Celyn and Mahika)
    const tek24 = { id: 'TEK_24' as TechniqueId, name: 'SKS', timeRequirement: 'Bebas' as const, energy: -9, rarity: 'Sangat Rendah' as const, understanding: 0, progress: 40, joy: -8, stress: 7, specialEffect: '', description: '' }
    expect(isTechniquePlayable(tek24, 9, 'Sore', false, null, 'CHR-01')).toBe(true)
    expect(isTechniquePlayable(tek24, 9, 'Sore', false, null, 'CHR-03')).toBe(true)
    expect(isTechniquePlayable(tek24, 9, 'Sore', false, null, 'CHR-08')).toBe(true)

    // allowedCardId (Tutorial constraint)
    expect(isTechniquePlayable(tek01, 5, 'Pagi', false, 'TEK_01')).toBe(true)
    expect(isTechniquePlayable(tek01, 5, 'Pagi', false, 'TEK_02')).toBe(false)

    // TEK_33: Biological Prime Time costs 0 energy in all phases
    const tek33 = { id: 'TEK_33' as TechniqueId, name: 'BPT', timeRequirement: 'Bebas' as const, energy: 0, rarity: 'Rendah' as const, understanding: 0, progress: 0, joy: 0, stress: 0, specialEffect: '', description: '' }
    expect(isTechniquePlayable(tek33, 0, 'Pagi')).toBe(true)

    // TEK_32: Rubber Duck free when isFree is true
    const tek32 = { id: 'TEK_32' as TechniqueId, name: 'Rubber Duck', timeRequirement: 'Bebas' as const, energy: -4, rarity: 'Rendah' as const, understanding: 8, progress: 8, joy: 1, stress: 0, specialEffect: '', description: '' }
    expect(isTechniquePlayable(tek32, 0, 'Siang', false, null, undefined, true)).toBe(true)
    expect(isTechniquePlayable(tek32, 0, 'Siang', false, null, undefined, false)).toBe(false)

    // TEK_31: 5-Second Rule free when isFree is true (< 25% target progress)
    const tek31 = { id: 'TEK_31' as TechniqueId, name: '5-Second Rule', timeRequirement: 'Bebas' as const, energy: -3, rarity: 'Sedang' as const, understanding: 1, progress: 10, joy: -2, stress: 3, specialEffect: '', description: '' }
    expect(isTechniquePlayable(tek31, 0, 'Pagi', false, null, undefined, true)).toBe(true)
    expect(isTechniquePlayable(tek31, 0, 'Pagi', false, null, undefined, false)).toBe(false)
  })

  it('maps sheet spawn rarity into player-friendly card tiers (Biasa, Langka, Epik, Paripurna)', () => {
    expect(getCardTier('Tinggi')).toBe('Biasa')
    expect(getCardTier('Sedang')).toBe('Langka')
    expect(getCardTier('Rendah')).toBe('Epik')
    expect(getCardTier('Sangat Rendah')).toBe('Paripurna')

    // Badge styling matches the visual tier progression
    expect(getCardTierBadgeStyle('Biasa')).toContain('stone')
    expect(getCardTierBadgeStyle('Langka')).toContain('blue')
    expect(getCardTierBadgeStyle('Epik')).toContain('purple')
    expect(getCardTierBadgeStyle('Paripurna')).toContain('amber')
  })

  it('isCharacterExclusiveTechnique accurately identifies all character exclusive cards', () => {
    // Exactly 4 character-exclusive techniques: TEK_23 (Fabian), TEK_36 (Bhumi), TEK_37 (Mahika), TEK_38 (Rendra)
    expect(CHARACTER_EXCLUSIVE_TECHNIQUE_IDS).toEqual(['TEK_23', 'TEK_36', 'TEK_37', 'TEK_38'])

    for (const cardId of CHARACTER_EXCLUSIVE_TECHNIQUE_IDS) {
      expect(isCharacterExclusiveTechnique(cardId)).toBe(true)
    }

    // Standard cards are not character-exclusive
    const standardCards: TechniqueId[] = ['TEK_01', 'TEK_02', 'TEK_06', 'TEK_12', 'TEK_24', 'TEK_35']
    for (const cardId of standardCards) {
      if (CHARACTER_EXCLUSIVE_TECHNIQUE_IDS.includes(cardId as any)) continue
      expect(isCharacterExclusiveTechnique(cardId)).toBe(false)
    }
  })

  it('canThinTechnique strictly blocks thinning for character exclusive cards and small decks', () => {
    const mockDeck: TechniqueId[] = ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04', 'TEK_23', 'TEK_38']

    // 1. Character-exclusive cards cannot be thinned
    const resFabian = canThinTechnique('TEK_23', mockDeck)
    expect(resFabian.canThin).toBe(false)
    expect(resFabian.reason).toContain('Kartu eksklusif karakter tidak dapat dihapus')

    const resRendra = canThinTechnique('TEK_38', mockDeck)
    expect(resRendra.canThin).toBe(false)
    expect(resRendra.reason).toContain('Kartu eksklusif karakter tidak dapat dihapus')

    const resBhumi = canThinTechnique('TEK_36', mockDeck)
    expect(resBhumi.canThin).toBe(false)

    const resMahika = canThinTechnique('TEK_37', mockDeck)
    expect(resMahika.canThin).toBe(false)

    // 2. Normal technique can be thinned when deck > 3
    const resNormal = canThinTechnique('TEK_01', mockDeck)
    expect(resNormal.canThin).toBe(true)

    // 3. Minimum deck size guard: deck <= 3 cannot be thinned
    const smallDeck: TechniqueId[] = ['TEK_01', 'TEK_02', 'TEK_03']
    const resSmall = canThinTechnique('TEK_01', smallDeck)
    expect(resSmall.canThin).toBe(false)
    expect(resSmall.reason).toContain('Catatan minimal memiliki 3 kartu')
  })

  it('drawCards never produces duplicate cards in hand even if drawPile has duplicates', () => {
    // Simulated bug condition: drawPile contains duplicate TEK_12
    const corruptedDrawPile: TechniqueId[] = ['TEK_12', 'TEK_12', 'TEK_01', 'TEK_03']
    const res = drawCards(corruptedDrawPile, [], 3, rng, 'Pagi')
    expect(res.drawn.length).toBe(3)
    const uniqueDrawn = new Set(res.drawn)
    expect(uniqueDrawn.size).toBe(3)
    // The second TEK_12 must not be in drawn
    expect(res.drawn.filter((c) => c === 'TEK_12').length).toBe(1)
  })

  it('sanitizeDeckPiles cleanses duplicate cards and reconciles missing cards into drawPile', () => {
    const corruptedDeck: TechniqueId[] = ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04', 'TEK_05', 'TEK_06', 'TEK_12', 'TEK_12']
    const corruptedHand: TechniqueId[] = ['TEK_01', 'TEK_12', 'TEK_12']
    const corruptedDraw: TechniqueId[] = ['TEK_12', 'TEK_02', 'TEK_03']
    const corruptedDiscard: TechniqueId[] = ['TEK_12', 'TEK_04', 'TEK_05']

    const sanitized = sanitizeDeckPiles(
      corruptedDeck,
      corruptedHand,
      corruptedDraw,
      corruptedDiscard,
      [],
      'CHR-11',
      false
    )

    // 1. Deck must be strictly unique
    expect(sanitized.deck.length).toBe(7)
    expect(new Set(sanitized.deck).size).toBe(7)

    // 2. Hand must be strictly unique and replenished to length 3
    expect(sanitized.hand.length).toBe(3)
    expect(new Set(sanitized.hand).size).toBe(3)
    expect(sanitized.hand.filter((c) => c === 'TEK_12').length).toBe(1)

    // 3. Total cards across hand + draw + discard must equal deck size exactly (7)
    const totalInGame = [...sanitized.hand, ...sanitized.drawPile, ...sanitized.discardPile]
    expect(totalInGame.length).toBe(7)
    expect(new Set(totalInGame).size).toBe(7)
    expect(sanitized.drawPile).not.toContain('TEK_12')
    expect(sanitized.discardPile).not.toContain('TEK_12')
  })

  it('getCardLockBadges computes remaining cycles for chapter, deferred, longTermMemory, and null for permanent exhaust', () => {
    const badgesCycle6 = getCardLockBadges({
      cycle: 6,
      deferredReturnCards: [
        { techniqueId: 'TEK_06', returnAtCycle: 9, returnAtPhase: 'Pagi' },
        { techniqueId: 'TEK_54', returnAtCycle: 7, returnAtPhase: 'Pagi', echoStage: 2 },
      ],
      longTermMemoryPile: ['TEK_39'],
      exhaustPile: ['TEK_24'],
    })
    expect(badgesCycle6).toEqual([
      { techniqueId: 'TEK_06', kind: 'chapter', cyclesLeft: 3 },
      { techniqueId: 'TEK_54', kind: 'deferred', cyclesLeft: 1 },
      { techniqueId: 'TEK_39', kind: 'chapter', cyclesLeft: 3 },
      { techniqueId: 'TEK_24', kind: 'permanent', cyclesLeft: null },
    ])

    const badgesCycle9 = getCardLockBadges({
      cycle: 9,
      deferredReturnCards: [],
      longTermMemoryPile: [],
      exhaustPile: ['TEK_24'],
    })
    expect(badgesCycle9).toEqual([
      { techniqueId: 'TEK_24', kind: 'permanent', cyclesLeft: null },
    ])
  })
})
