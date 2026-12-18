// src/engine/handPipeline.ts - Card V2 Hand Pipeline, Locks, and Resolution Engine
import type {
  ActiveRunState,
  CharacterId,
  CourseName,
  HandLockReason,
  PendingHandMods,
  Phase,
  SenjaNegativeThoughtId,
  TechniqueData,
  TechniqueId,
} from '../data/types'
import {
  BHUMI_ADAPT_DRAW_CHANCE,
  HAND_SIZE,
  HAND_SIZE_CAP,
  RENDRA_DEVIL_REAL_CHANCE,
} from '../data/constants'
import { getClosingPhaseCard } from '../data/closingPhaseCards'
import { getSenjaNegativeThoughtCard, isSenjaNegativeThoughtCard } from '../data/senjaCards'
import teknikJson from '../data/teknik.json'
import {
  drawHand,
  sanitizeDeckPiles,
  isNonCyclingCard,
} from './deck'
import {
  applyNindyaStudioClamps,
  checkDevilDisguise,
  rollDevilEffect,
  rollRevivalDraw,
  type DevilEffect,
} from './expertMechanics'
import { rollSenjaNegativeThought } from './senjaMechanics'
import { generateSeruniHandNotes } from './seruniMechanics'
import { calcKarsaHandSizeOverride, rollKarsaHandMasks } from './karsaMechanics'

export type ModifiedDrawnHandResult = {
  hand: TechniqueId[]
  disguise: {
    slotIndex: number
    originalTechniqueId: TechniqueId
    isRealDevil: boolean
    devilEffect: DevilEffect | null
  } | null
}

export const applyDevilDisguiseToHand = (
  hand: readonly TechniqueId[],
  rng: () => number,
  deckCards?: readonly TechniqueId[]
): {
  hand: TechniqueId[]
  disguise: {
    slotIndex: number
    originalTechniqueId: TechniqueId
    isRealDevil: boolean
    devilEffect: DevilEffect | null
  } | null
} => {
  if (hand.length === 0) return { hand: [...hand], disguise: null }
  const nextHand = [...hand]
  const firstDevilIdx = nextHand.indexOf('TEK_38')

  // Rule: Outside The Court, at most ONE (1) The Devil can exist in hand!
  if (firstDevilIdx >= 0) {
    // If multiple TEK_38 exist (e.g. from corrupt state or past leak), sanitize them
    for (let i = 0; i < nextHand.length; i++) {
      if (i !== firstDevilIdx && nextHand[i] === 'TEK_38') {
        const replacement = deckCards?.find((c) => c !== 'TEK_38') ?? 'TEK_01'
        nextHand[i] = replacement
      }
    }

    const isRealDevil = rng() < RENDRA_DEVIL_REAL_CHANCE
    const candidates = deckCards?.filter((c) => c !== 'TEK_38') ?? ['TEK_01', 'TEK_03', 'TEK_04']
    const originalTechniqueId = candidates[Math.floor(rng() * candidates.length)] ?? 'TEK_01'

    return {
      hand: nextHand,
      disguise: {
        slotIndex: firstDevilIdx,
        originalTechniqueId,
        isRealDevil,
        devilEffect: isRealDevil ? rollDevilEffect(false, rng) : null,
      },
    }
  }

  // If hand does NOT contain TEK_38, roll 30% disguise chance
  if (!checkDevilDisguise(rng)) {
    return { hand: nextHand, disguise: null }
  }

  const disguisedSlot = Math.floor(rng() * nextHand.length)
  const isRealDevil = rng() < RENDRA_DEVIL_REAL_CHANCE
  const originalTechniqueId = nextHand[disguisedSlot]
  nextHand[disguisedSlot] = 'TEK_38'

  return {
    hand: nextHand,
    disguise: {
      slotIndex: disguisedSlot,
      originalTechniqueId,
      isRealDevil,
      devilEffect: isRealDevil ? rollDevilEffect(false, rng) : null,
    },
  }
}

export const applyJokerDisguiseToHand = (
  hand: readonly TechniqueId[],
  rng: () => number,
  deckCards?: readonly TechniqueId[]
): TechniqueId[] => {
  return applyDevilDisguiseToHand(hand, rng, deckCards).hand
}

export const expertModifyDrawnHand = (
  run: ActiveRunState,
  hand: TechniqueId[],
  rng: () => number,
  isReroll: boolean = false
): ModifiedDrawnHandResult => {
  let nextHand = [...hand]
  let disguise: ModifiedDrawnHandResult['disguise'] = null

  if (run.characterId === 'CHR-08' && run.isCodeBlue) {
    const isGuaranteedRevival = (run.codeBluePhasesCount ?? 0) >= 1
    nextHand = (isGuaranteedRevival || rollRevivalDraw(rng)) ? ['TEK_37'] : []
  }
  if (
    run.characterId === 'CHR-07' &&
    !run.isOverwhelmed &&
    !run.adaptUsedThisCycle &&
    !run.actionHistory?.some((l) => l.cycle === run.cycle && l.techniqueId === 'TEK_36') &&
    !nextHand.includes('TEK_36') &&
    !isReroll
  ) {
    if (rng() < BHUMI_ADAPT_DRAW_CHANCE) {
      if (nextHand.length > HAND_SIZE) {
        nextHand = nextHand.slice(0, HAND_SIZE)
      }
      nextHand = [...nextHand, 'TEK_36']
    }
  }
  if (run.characterId === 'CHR-11') {
    nextHand = nextHand.filter((id) => id !== 'TEK_02')
  }
  if (run.characterId === 'CHR-09') {
    if (run.isTheCourt || (run.courtCards && run.courtCards.length > 0)) {
      nextHand = ['TEK_38', 'TEK_38', 'TEK_38', 'TEK_38', 'TEK_38']
    } else if (nextHand.length > 0) {
      const res = applyDevilDisguiseToHand(nextHand, rng, run.deck)
      nextHand = res.hand
      disguise = res.disguise
    }
  }
  return { hand: nextHand, disguise }
}

const allTechniques = teknikJson as TechniqueData[]
const techniqueMap = new Map<TechniqueId, TechniqueData>(
  allTechniques.map((t) => [t.id, t])
)

export function getCardData(id: TechniqueId | string): TechniqueData | undefined {
  return techniqueMap.get(id as TechniqueId) ?? getClosingPhaseCard(id) ?? getSenjaNegativeThoughtCard(id)
}

/**
 * Returns any active hard lock on card drawing/hand generation.
 */
export function getHandLock(run: ActiveRunState): HandLockReason | null {
  if (run.characterId === 'CHR-11' && run.isStudioCharrette) {
    return 'STUDIO_CHARRETTE'
  }
  if (
    run.characterId === 'CHR-09' &&
    (run.isTheCourt || (run.courtCards && run.courtCards.length > 0))
  ) {
    return 'THE_COURT'
  }
  if (run.characterId === 'CHR-08' && run.isCodeBlue) {
    return 'CODE_BLUE'
  }
  if (
    run.characterId === 'CHR-12' &&
    run.phase === 'Malam' &&
    run.piaActiveReaction === 'fractional_crystallization'
  ) {
    return 'PIA_NIGHT'
  }
  return null
}

/**
 * Computes hand size following the canonical formula:
 * handSize = hardOverride ?? min(capRestriction, clamp(base + bonusKartu + bonusPia, 1, HAND_SIZE_CAP))
 */
export function calcHandSize(
  characterId: CharacterId,
  phase: Phase,
  run?: Partial<ActiveRunState>
): number {
  if (run) {
    // 1. Hard overrides
    if (characterId === 'CHR-08' && run.isCodeBlue) return 0
    if (
      characterId === 'CHR-09' &&
      (run.isTheCourt || (run.courtCards && run.courtCards.length > 0))
    ) {
      return 5
    }
    if (characterId === 'CHR-11' && run.isStudioCharrette) return 5
    if (
      characterId === 'CHR-12' &&
      phase === 'Malam' &&
      run.piaActiveReaction === 'fractional_crystallization'
    ) {
      return 0
    }

    // 2. Cap restrictions
    let capRestriction: number | null = null

    // Error Log focusCap (cap 2 for Rendra, 1 for others)
    if (run.pendingHandMods?.focusCap) {
      const focusCapVal = characterId === 'CHR-09' ? 2 : 1
      capRestriction =
        capRestriction !== null ? Math.min(capRestriction, focusCapVal) : focusCapVal
    }

    // Nindya Drafting Fatigue (cap 2)
    const isFatigued = run.activeConditions?.some((c) => c.key === 'drafting_fatigue')
    if (characterId === 'CHR-11' && isFatigued) {
      capRestriction =
        capRestriction !== null ? Math.min(capRestriction, 2) : 2
    }

    // Pia Fractional Crystallization at Malam (hand size 0)
    if (
      characterId === 'CHR-12' &&
      (run.piaActiveReaction === 'fractionalCrystallization' ||
        run.piaActiveReaction === 'fractional_crystallization') &&
      phase === 'Malam'
    ) {
      return 0
    }

    // Pia Hydroxide Flocculation (cap 2 only at Pagi)
    if (
      characterId === 'CHR-12' &&
      phase === 'Pagi' &&
      (run.piaActiveReaction === 'hydroxideFlocculation' ||
        run.piaActiveReaction === 'hydroxide_flocculation')
    ) {
      capRestriction =
        capRestriction !== null ? Math.min(capRestriction, 2) : 2
    }

    // 3. Base & bonuses
    let base = HAND_SIZE
    if (characterId === 'CHR-02' && phase === 'Pagi') base = 2
    if (characterId === 'CHR-04' && phase === 'Pagi') base = 4
    if (
      characterId === 'CHR-12' &&
      (run.piaActiveReaction === 'zieglerNattaPolymerization' ||
        run.piaActiveReaction === 'ziegler_natta')
    ) {
      base = 4
    }
    if (characterId === 'CHR-14') {
      if ((run.senjaRuminationTurnsLeft ?? 0) > 0) {
        base = HAND_SIZE + 2
      } else {
        if (run.senjaNextTurnNoTechCards) return 0
        if (run.senjaNextTurnSingleTechOnly) capRestriction = capRestriction !== null ? Math.min(capRestriction, 1) : 1
      }
    }

    // Card bonus (Exercise Snack: +1, disabled for Bhumi CHR-07)
    let cardBonus = 0
    if (characterId !== 'CHR-07' && run.pendingHandMods?.handSizeBonus) {
      cardBonus = Math.min(1, run.pendingHandMods.handSizeBonus)
    }

    // Seruni Pasca-Konser Lelah: ukuran tangan -1 (minimal 1 kartu)
    const seruniFatiguePenalty =
      characterId === 'CHR-13' && (run.seruniPostConcertFatigueTurns ?? 0) > 0 ? 1 : 0

    // Karsa Topeng Greed: ukuran tangan menjadi 6 kartu
    const karsaGreedSize = calcKarsaHandSizeOverride(run)
    if (karsaGreedSize !== null) {
      return capRestriction !== null
        ? Math.min(capRestriction, karsaGreedSize)
        : karsaGreedSize
    }

    const clampedCalculated = Math.max(
      1,
      Math.min(HAND_SIZE_CAP, base + cardBonus - seruniFatiguePenalty)
    )
    if (capRestriction !== null) {
      return Math.min(capRestriction, clampedCalculated)
    }
    return clampedCalculated
  }

  // Fallback when no run object provided
  if (characterId === 'CHR-02' && phase === 'Pagi') return 2
  if (characterId === 'CHR-04' && phase === 'Pagi') return 4
  return HAND_SIZE
}

export interface PhaseHandResult {
  run: ActiveRunState
  disguise: any
  malamRerollCount: number
  nirmalaCycleTriggered?: number
  senjaDrawnNegativeThought?: SenjaNegativeThoughtId | null
  isScheduled: boolean
  scheduledCourse?: CourseName | null
}

/**
 * Resolves drawing a new hand at the start of a phase.
 */
export function resolvePhaseHand(
  run: ActiveRunState,
  isTutorialMode: boolean,
  rng: () => number
): PhaseHandResult {
  const isRendra = run.characterId === 'CHR-09'
  const isCourtActive = Boolean(
    isRendra && (run.isTheCourt || (run.courtCards && run.courtCards.length > 0))
  )

  // --- Step 1: Check HandLock ---
  // Studio Charrette (Nindya CHR-11)
  if (run.characterId === 'CHR-11' && run.isStudioCharrette) {
    if (run.phase !== 'Pagi') {
      // Retain 5 chosen cards across Siang, Sore, Malam
      return {
        run,
        disguise: null,
        malamRerollCount: run.malamRerollCount ?? 0,
        nirmalaCycleTriggered: run.nirmalaInAMoodCycleTriggered,
        isScheduled: false,
        scheduledCourse: null,
      }
    }
    // Pagi: Draw 5 unique cards from deck (excluding exhausted & longTermMemory)
    const exhaustedSet = new Set([
      ...(run.exhaustPile || []),
      ...(run.longTermMemoryPile || []),
    ])
    const cleanPool = Array.from(new Set(run.deck || [])).filter(
      (id) => !exhaustedSet.has(id) && !isNonCyclingCard(id)
    )
    const shuffled = [...cleanPool]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      const temp = shuffled[i]
      shuffled[i] = shuffled[j]
      shuffled[j] = temp
    }
    const studioHand = shuffled.slice(0, 5)
    const studioDrawPile = shuffled.slice(5)
    return {
      run: {
        ...run,
        hand: studioHand,
        drawPile: studioDrawPile,
        discardPile: [],
        rerollsLeft: 0,
        reservedHandCards: [],
        stats: applyNindyaStudioClamps(run.stats),
      },
      disguise: null,
      malamRerollCount: 0,
      nirmalaCycleTriggered: run.nirmalaInAMoodCycleTriggered,
      isScheduled: false,
      scheduledCourse: null,
    }
  }

  // --- Step 2: Clean old hand to discard (non-cycling cards excluded) ---
  const deferredReturnList = (run.deferredReturnCards || []).map((d) => d.techniqueId)
  const sanitized = sanitizeDeckPiles(
    run.deck,
    run.hand,
    run.drawPile,
    run.discardPile,
    run.exhaustPile,
    run.characterId,
    isCourtActive,
    run.longTermMemoryPile || [],
    deferredReturnList
  )

  const handToDiscard = isCourtActive
    ? []
    : sanitized.hand.filter((id) => !isNonCyclingCard(id))

  let cleanDiscard = [
    ...sanitized.discardPile.filter((id) => !isNonCyclingCard(id)),
    ...handToDiscard,
  ]
  let cleanDrawPile = sanitized.drawPile.filter((id) => !isNonCyclingCard(id))

  // --- Step 3: Return deferred cards (e.g. Spaced Echo & 1x/Chapter cards returning at morning or after skipped Pagi) ---
  let nextDeferredReturn = [...(run.deferredReturnCards || [])]
  let nextEchoStages = { ...(run.echoStages || {}) }
  if (nextDeferredReturn.length > 0) {
    const phaseOrder: Record<Phase, number> = { Pagi: 0, Siang: 1, Sore: 2, Malam: 3 }
    const isDue = (d: { returnAtCycle: number; returnAtPhase: Phase }) =>
      d.returnAtCycle < run.cycle ||
      (d.returnAtCycle === run.cycle && (phaseOrder[run.phase] ?? 0) >= (phaseOrder[d.returnAtPhase] ?? 0))
    const dueCards = nextDeferredReturn.filter(isDue)
    nextDeferredReturn = nextDeferredReturn.filter((d) => !isDue(d))
    for (const d of dueCards) {
      cleanDiscard.push(d.techniqueId)
      if (d.echoStage !== undefined) {
        nextEchoStages[d.techniqueId] = d.echoStage
      }
    }
  }

  if (isRendra) {
    let devilSeen = false
    cleanDiscard = cleanDiscard.filter((id) => {
      if (id === 'TEK_38') {
        if (devilSeen) return false
        devilSeen = true
        return true
      }
      return true
    })
    cleanDrawPile = cleanDrawPile.filter((id) => {
      if (id === 'TEK_38') {
        if (devilSeen) return false
        devilSeen = true
        return true
      }
      return true
    })
  }

  // --- Step 4: Calculate hand size ---
  const handSize = calcHandSize(run.characterId, run.phase, run)

  // Step 4b: Deck replenishment if deck is depleted
  const currentTotal = cleanDrawPile.length + cleanDiscard.length
  if (currentTotal < handSize && sanitized.deck && sanitized.deck.length > 0) {
    const excludedFromRefill = new Set([
      ...(run.exhaustPile || []),
      ...(run.longTermMemoryPile || []),
      ...deferredReturnList,
    ])
    const allDeck = sanitized.deck.filter((c) => !excludedFromRefill.has(c))
    const currentDeck = [...cleanDrawPile, ...cleanDiscard]
    for (const c of allDeck) {
      const countInCurrent = currentDeck.filter((x) => x === c).length
      const countInDeck = allDeck.filter((x) => x === c).length
      if (countInCurrent < countInDeck) {
        cleanDiscard.push(c)
        currentDeck.push(c)
      }
    }
  }

  // --- Step 5: Reserved cards from pendingHandMods ---
  const reservedCards: TechniqueId[] = []
  const pending = run.pendingHandMods

  if (pending && !isCourtActive) {
    // 5a. Reserved by Category (Office Hours TEK_45)
    if (pending.reservedCategory && pending.reservedCategory.length > 0) {
      const targetCategories = new Set(pending.reservedCategory)
      const findCategoryCard = (pile: TechniqueId[]) =>
        pile.findIndex((id) => {
          const card = getCardData(id)
          return card?.category && targetCategories.has(card.category) && id !== 'TEK_38'
        })

      let foundIdx = findCategoryCard(cleanDrawPile)
      if (foundIdx !== -1) {
        reservedCards.push(cleanDrawPile[foundIdx])
        cleanDrawPile = [
          ...cleanDrawPile.slice(0, foundIdx),
          ...cleanDrawPile.slice(foundIdx + 1),
        ]
      } else {
        foundIdx = findCategoryCard(cleanDiscard)
        if (foundIdx !== -1) {
          reservedCards.push(cleanDiscard[foundIdx])
          cleanDiscard = [
            ...cleanDiscard.slice(0, foundIdx),
            ...cleanDiscard.slice(foundIdx + 1),
          ]
        }
      }
    }

    // 5b. Reserved study card (Cornell Notes TEK_51 or Error Log TEK_46)
    if (pending.reservedStudyCard && reservedCards.length < handSize) {
      const findStudyCard = (pile: TechniqueId[]) =>
        pile.findIndex((id) => {
          const card = getCardData(id)
          return (card?.understanding ?? 0) > 0 && id !== 'TEK_38'
        })

      let foundIdx = findStudyCard(cleanDiscard)
      if (foundIdx !== -1) {
        reservedCards.push(cleanDiscard[foundIdx])
        cleanDiscard = [
          ...cleanDiscard.slice(0, foundIdx),
          ...cleanDiscard.slice(foundIdx + 1),
        ]
      } else {
        foundIdx = findStudyCard(cleanDrawPile)
        if (foundIdx !== -1) {
          reservedCards.push(cleanDrawPile[foundIdx])
          cleanDrawPile = [
            ...cleanDrawPile.slice(0, foundIdx),
            ...cleanDrawPile.slice(foundIdx + 1),
          ]
        }
      }
    }

    // 5c. Reserved from Discard (Spaced Echo TEK_54)
    if (
      pending.reservedFromDiscard &&
      pending.reservedFromDiscard > 0 &&
      reservedCards.length < handSize
    ) {
      const eligibleDiscard = cleanDiscard.filter((id) => id !== 'TEK_38')
      if (eligibleDiscard.length > 0) {
        const pickIdx = Math.floor(rng() * eligibleDiscard.length)
        const pickedCard = eligibleDiscard[pickIdx]
        reservedCards.push(pickedCard)
        const actualIdx = cleanDiscard.indexOf(pickedCard)
        if (actualIdx !== -1) {
          cleanDiscard = [
            ...cleanDiscard.slice(0, actualIdx),
            ...cleanDiscard.slice(actualIdx + 1),
          ]
        }
      }
    }
  }

  // --- Step 6: Draw remaining cards with drawHand (or restore Memorabilia locked hand for Senja) ---
  let hand: TechniqueId[] = []
  let drawPile = cleanDrawPile
  let discardPile = cleanDiscard
  let nextMemorabiliaLock = run.senjaMemorabiliaLockedHand ?? null

  if (
    run.characterId === 'CHR-14' &&
    (run.senjaRuminationTurnsLeft ?? 0) === 0 &&
    nextMemorabiliaLock &&
    nextMemorabiliaLock.turnsLeft > 0
  ) {
    const excluded = new Set([...(run.exhaustPile || []), ...(run.longTermMemoryPile || [])])
    const lockedTech = nextMemorabiliaLock.cards.filter((id) => !excluded.has(id))
    const lockedSet = new Set(lockedTech)
    const allPool = [...cleanDrawPile, ...cleanDiscard].filter((id) => !lockedSet.has(id))
    hand = lockedTech
    drawPile = allPool
    discardPile = []
    const rem = nextMemorabiliaLock.turnsLeft - 1
    nextMemorabiliaLock = rem > 0 ? { ...nextMemorabiliaLock, turnsLeft: rem } : null
  } else {
    const remainingCount = Math.max(0, handSize - reservedCards.length)
    const drawRes = drawHand(
      cleanDrawPile,
      cleanDiscard,
      remainingCount,
      rng,
      run.phase
    )
    hand = [...reservedCards, ...drawRes.hand]
    drawPile = drawRes.drawPile
    discardPile = drawRes.discardPile
  }

  if (isCourtActive) {
    discardPile = [...discardPile, ...hand.filter((id) => id !== 'TEK_38')]
  }

  // --- Step 7: Historical card injections ---
  let malamRerollCount = run.malamRerollCount ?? 0
  if (run.cycle === 16 && run.phase === 'Malam') {
    malamRerollCount = 0
  }

  // Seinfeld Strategy (TEK_05)
  if (
    run.activeConditions?.some((c) => c.key === 'seinfeld_streak') &&
    !hand.includes('TEK_05') &&
    hand.length > 0
  ) {
    const drawIdx = drawPile.indexOf('TEK_05')
    const discardIdx = discardPile.indexOf('TEK_05')
    const replaceCandidateIdx = hand.findIndex(
      (id) =>
        id !== 'TEK_36' &&
        id !== 'TEK_37' &&
        !reservedCards.includes(id)
    )
    const replaceIdx = replaceCandidateIdx !== -1 ? replaceCandidateIdx : hand.length - 1
    const replacedCard = hand[replaceIdx]
    if (drawIdx !== -1) {
      drawPile = [...drawPile.slice(0, drawIdx), replacedCard, ...drawPile.slice(drawIdx + 1)]
      hand = [...hand.slice(0, replaceIdx), 'TEK_05', ...hand.slice(replaceIdx + 1)]
    } else if (discardIdx !== -1) {
      discardPile = [
        ...discardPile.slice(0, discardIdx),
        replacedCard,
        ...discardPile.slice(discardIdx + 1),
      ]
      hand = [...hand.slice(0, replaceIdx), 'TEK_05', ...hand.slice(replaceIdx + 1)]
    }
  }

  // Tutorial injection
  if (isTutorialMode && !hand.includes('TEK_01') && hand.length > 0) {
    hand = ['TEK_01', ...hand.slice(1)]
  }

  // --- Step 8: Expert character modifier (Devil disguise, Bhumi Adapt, Nindya filter) ---
  const modified = expertModifyDrawnHand(run, hand, rng, false)
  hand = modified.hand
  const disguise = modified.disguise

  // --- Step 8b: Senja (CHR-14) Negative Thought injection (20% normal / 100% unique during Rumination) ---
  let senjaDrawnNegativeThought: SenjaNegativeThoughtId | null = null
  const isSenjaRuminationDraw = (run.senjaRuminationTurnsLeft ?? 0) > 0
  const isMemorabiliaLocked = Boolean(
    run.characterId === 'CHR-14' &&
      !isSenjaRuminationDraw &&
      run.senjaMemorabiliaLockedHand &&
      run.senjaMemorabiliaLockedHand.turnsLeft > 0
  )
  if (
    run.characterId === 'CHR-14' &&
    (isSenjaRuminationDraw ||
      (!run.senjaNextTurnSingleTechOnly &&
        !run.senjaNextTurnNoTechCards &&
        !isMemorabiliaLocked))
  ) {
    senjaDrawnNegativeThought = rollSenjaNegativeThought(
      isSenjaRuminationDraw,
      run.senjaRuminationSeenNegatives,
      rng
    )
    if (senjaDrawnNegativeThought) {
      hand = [...hand, senjaDrawnNegativeThought]
    }
  }

  // --- Step 9: Invariant guard for CHR-07 Bhumi ---
  if (run.characterId === 'CHR-07') {
    if (!hand.includes('TEK_36') && hand.length > handSize) {
      const excess = hand.slice(handSize)
      hand = hand.slice(0, handSize)
      discardPile = [...discardPile, ...excess]
    }
  }

  // --- Step 10: Consume pendingHandMods only once hand is actually drawn ---
  let nextPendingHandMods: PendingHandMods | null = null
  let grantedFreeRerolls = 0
  if (pending) {
    if (pending.freeRerolls && pending.freeRerolls > 0) {
      grantedFreeRerolls = pending.freeRerolls
    }
    const remainingLife = pending.expiresInPhases - 1
    if (remainingLife > 0) {
      nextPendingHandMods = {
        ...pending,
        expiresInPhases: remainingLife,
        handSizeBonus: undefined,
        reservedCategory: undefined,
        reservedStudyCard: undefined,
        reservedFromDiscard: undefined,
        freeRerolls: undefined,
      }
    }
  }

  const nextRerollsLeft = run.rerollsLeft + grantedFreeRerolls
  const seruniHandNotes =
    run.characterId === 'CHR-13'
      ? generateSeruniHandNotes(
          hand.length,
          Boolean(run.seruniIsScoreReady),
          run.stats?.stress ?? 0,
          rng,
          hand
        )
      : undefined
  const karsaHandMasks =
    run.characterId === 'CHR-15'
      ? rollKarsaHandMasks(hand, run, rng, false)
      : undefined

  return {
    run: {
      ...run,
      hand,
      drawPile,
      discardPile,
      rerollsLeft: nextRerollsLeft,
      reservedHandCards: reservedCards,
      pendingHandMods: nextPendingHandMods,
      deferredReturnCards: nextDeferredReturn,
      echoStages: nextEchoStages,
      ...(run.characterId === 'CHR-14' ? { senjaMemorabiliaLockedHand: nextMemorabiliaLock } : {}),
      ...(seruniHandNotes !== undefined ? { seruniHandNotes } : {}),
      ...(karsaHandMasks !== undefined
        ? {
            karsaHandMasks,
            karsaJustSubmittedTask: false,
            karsaJustRerolledHand: false,
          }
        : {}),
    },
    disguise,
    malamRerollCount,
    nirmalaCycleTriggered: run.nirmalaInAMoodCycleTriggered,
    senjaDrawnNegativeThought,
    isScheduled: false,
    scheduledCourse: null,
  }
}

export interface RerollHandResult {
  run: ActiveRunState
  disguise: any
  nextMalamRerollCount: number
}

/**
 * Resolves rerolling the hand (Cari Ide Lain [R]).
 * Cards in reservedHandCards, Adapt (TEK_36), and Day 16 SKS are preserved.
 */
export function resolveRerollHand(
  run: ActiveRunState,
  rng: () => number
): RerollHandResult {
  const handSizeRun =
    run.characterId === 'CHR-14'
      ? { ...run, senjaNextTurnSingleTechOnly: false, senjaNextTurnNoTechCards: false }
      : run
  const handSize = calcHandSize(run.characterId, run.phase, handSizeRun)

  const deferredReturnList = (run.deferredReturnCards || []).map((d) => d.techniqueId)
  const sanitized = sanitizeDeckPiles(
    run.deck,
    run.hand,
    run.drawPile,
    run.discardPile,
    run.exhaustPile,
    run.characterId,
    false,
    run.longTermMemoryPile || [],
    deferredReturnList
  )

  const hadBhumiAdapt = run.characterId === 'CHR-07' && sanitized.hand.includes('TEK_36')

  const reservedSet = new Set(run.reservedHandCards || [])

  // Preserved cards that stay in hand during reroll
  const preservedInHand = sanitized.hand.filter(
    (id) =>
      reservedSet.has(id) ||
      id === 'TEK_36' ||
      id === 'TEK_37' ||
      isSenjaNegativeThoughtCard(id)
  )

  // Cards to be discarded & rerolled
  const cardsToReroll = sanitized.hand.filter((id) => !preservedInHand.includes(id))

  const cleanDraw = sanitized.drawPile.filter(
    (id) => !isNonCyclingCard(id) && !preservedInHand.includes(id)
  )
  let cleanDiscard = [
    ...sanitized.discardPile.filter(
      (id) => !isNonCyclingCard(id) && !preservedInHand.includes(id)
    ),
    ...cardsToReroll,
  ]

  const nonAdaptPreserved = preservedInHand.filter(
    (id) => !(hadBhumiAdapt && id === 'TEK_36') && !isSenjaNegativeThoughtCard(id)
  )
  const slotsNeeded = Math.max(0, handSize - nonAdaptPreserved.length)
  const currentRerollTotal = cleanDraw.length + cleanDiscard.length
  if (currentRerollTotal < slotsNeeded && sanitized.deck && sanitized.deck.length > 0) {
    const excludedFromRefill = new Set([
      ...(run.exhaustPile || []),
      ...(run.longTermMemoryPile || []),
      ...deferredReturnList,
      ...preservedInHand,
    ])
    const allDeck = sanitized.deck.filter((c) => !excludedFromRefill.has(c))
    const currentDeck = [...cleanDraw, ...cleanDiscard]
    for (const c of allDeck) {
      const countInCurrent = currentDeck.filter((x) => x === c).length
      const countInDeck = allDeck.filter((x) => x === c).length
      if (countInCurrent < countInDeck) {
        cleanDiscard.push(c)
        currentDeck.push(c)
      }
    }
  }

  let { hand: newlyDrawn, drawPile, discardPile } = drawHand(
    cleanDraw,
    cleanDiscard,
    slotsNeeded,
    rng,
    run.phase
  )

  let hand: TechniqueId[] = [...preservedInHand, ...newlyDrawn]

  const isCycle16Malam = run.cycle === 16 && run.phase === 'Malam'
  const nextMalamRerollCount = isCycle16Malam
    ? (run.malamRerollCount ?? 0) + 1
    : (run.malamRerollCount ?? 0)

  // Re-verify Seinfeld
  if (
    run.activeConditions?.some((c) => c.key === 'seinfeld_streak') &&
    !hand.includes('TEK_05') &&
    hand.length > 0
  ) {
    const drawIdx = drawPile.indexOf('TEK_05')
    const discardIdx = discardPile.indexOf('TEK_05')
    const replaceCandidateIdx = hand.findIndex(
      (id) =>
        id !== 'TEK_36' &&
        id !== 'TEK_37' &&
        !reservedSet.has(id)
    )
    const replaceIdx = replaceCandidateIdx !== -1 ? replaceCandidateIdx : hand.length - 1
    const replacedCard = hand[replaceIdx]
    if (drawIdx !== -1) {
      drawPile = [...drawPile.slice(0, drawIdx), replacedCard, ...drawPile.slice(drawIdx + 1)]
      hand = [...hand.slice(0, replaceIdx), 'TEK_05', ...hand.slice(replaceIdx + 1)]
    } else if (discardIdx !== -1) {
      discardPile = [
        ...discardPile.slice(0, discardIdx),
        replacedCard,
        ...discardPile.slice(discardIdx + 1),
      ]
      hand = [...hand.slice(0, replaceIdx), 'TEK_05', ...hand.slice(replaceIdx + 1)]
    }
  }

  const modified = expertModifyDrawnHand(run, hand, rng, true)
  hand = modified.hand
  const disguise = modified.disguise

  if (run.characterId === 'CHR-07') {
    if (hadBhumiAdapt && !hand.includes('TEK_36')) {
      hand = [...hand, 'TEK_36']
    }
    if (!hand.includes('TEK_36') && hand.length > handSize) {
      const excess = hand.slice(handSize)
      hand = hand.slice(0, handSize)
      discardPile = [...discardPile, ...excess]
    }
  }

  const seruniHandNotes =
    run.characterId === 'CHR-13'
      ? generateSeruniHandNotes(
          hand.length,
          Boolean(run.seruniIsScoreReady),
          run.stats?.stress ?? 0,
          rng,
          hand
        )
      : undefined
  const karsaHandMasks =
    run.characterId === 'CHR-15'
      ? rollKarsaHandMasks(hand, { ...run, karsaJustRerolledHand: true }, rng, true)
      : undefined

  return {
    run: {
      ...run,
      hand,
      drawPile,
      discardPile,
      rerollsLeft: Math.max(0, run.rerollsLeft - 1),
      malamRerollCount: nextMalamRerollCount,
      devilDisguise: disguise,
      decisionStartedAt: Date.now(),
      ...(seruniHandNotes !== undefined ? { seruniHandNotes } : {}),
      ...(karsaHandMasks !== undefined
        ? {
            karsaHandMasks,
            karsaJustRerolledHand: true,
          }
        : {}),
    },
    disguise,
    nextMalamRerollCount,
  }
}
