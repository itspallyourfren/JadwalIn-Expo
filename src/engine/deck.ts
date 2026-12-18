// src/engine/deck.ts - Deterministic Deck Cycle & Card Mechanics
import { CYCLES_PER_CHAPTER, DRAFT_OPTION_COUNT, HAND_SIZE, PER_CHAPTER_COOLDOWN_CARDS, STARTER_DECK_SIZE } from '../data/constants'
import { isFallacyCard } from '../data/fallacyCards'
import { isSenjaNegativeThoughtCard } from '../data/senjaCards'
import teknikJson from '../data/teknik.json'
import type { ActiveRunState, CardLockBadge, CardTier, CharacterId, Phase, Rarity, TaskScale, TechniqueData, TechniqueId } from '../data/types'
import type { LocaleId } from '../data/locales/types'
import { getChapter, getCourseUnderstandingCap } from './formula'
import { getActiveLocale, tPhase } from './i18n'
import { isSenjaBannedCard } from './senjaMechanics'

export const CARD_TIER_MAP: Record<Rarity, CardTier> = {
  Tinggi: 'Biasa',
  Sedang: 'Langka',
  Rendah: 'Epik',
  'Sangat Rendah': 'Paripurna',
} as const

export const getCardTier = (rarity: Rarity | string): CardTier => {
  return CARD_TIER_MAP[rarity as Rarity] ?? 'Biasa'
}

export const getCardTierBadgeStyle = (tierOrRarity: string): string => {
  switch (tierOrRarity) {
    case 'Paripurna':
    case 'Sangat Rendah':
      return 'border-amber-400 bg-amber-100 text-amber-900 shadow-xs font-black'
    case 'Epik':
    case 'Rendah':
      return 'border-purple-300 bg-purple-100 text-purple-900 font-bold'
    case 'Langka':
    case 'Sedang':
      return 'border-blue-300 bg-blue-100 text-blue-900 font-bold'
    case 'Biasa':
    case 'Tinggi':
    default:
      return 'border-stone-300 bg-stone-100 text-stone-800 font-semibold'
  }
}

export const getTechniqueRarityWeights = (chapter: number = 1): Record<Rarity, number> => {
  const chapterBoost = Math.max(0, Math.min(2, chapter - 1))
  return {
    Tinggi: 35,
    Sedang: 20 + chapterBoost * 2,
    Rendah: 10 + chapterBoost * 3,
    'Sangat Rendah': 5 + chapterBoost * 4,
  }
}

export const TECHNIQUE_RARITY_WEIGHTS: Record<Rarity, number> = getTechniqueRarityWeights(1)

export const EXCLUSIVE_TECHNIQUE_IDS: readonly TechniqueId[] = [
  'TEK_23',
  'TEK_36',
  'TEK_37',
  'TEK_38',
] as const

export const CHARACTER_EXCLUSIVE_TECHNIQUE_IDS: readonly TechniqueId[] = [
  'TEK_23',
  'TEK_36',
  'TEK_37',
  'TEK_38',
] as const

export const isCharacterExclusiveTechnique = (cardId: TechniqueId | string): boolean => {
  return (CHARACTER_EXCLUSIVE_TECHNIQUE_IDS as readonly string[]).includes(cardId)
}

export const canThinTechnique = (
  cardId: TechniqueId,
  currentDeck: TechniqueId[]
): { canThin: boolean; reason?: string } => {
  if (isFallacyCard(cardId)) {
    return { canThin: true }
  }
  if (currentDeck.length <= 3) {
    return { canThin: false, reason: 'Catatan minimal memiliki 3 kartu.' }
  }
  if (isCharacterExclusiveTechnique(cardId) || (EXCLUSIVE_TECHNIQUE_IDS as readonly string[]).includes(cardId)) {
    return { canThin: false, reason: 'Kartu eksklusif karakter tidak dapat dihapus.' }
  }
  return { canThin: true }
}

export const generateStarterDeck = (
  characterId: CharacterId,
  rng: () => number,
  count: number = STARTER_DECK_SIZE
): TechniqueId[] => {
  const allCards = teknikJson as TechniqueData[]
  const pool = allCards.filter(
    (t) =>
      !EXCLUSIVE_TECHNIQUE_IDS.includes(t.id) &&
      (characterId !== 'CHR-11' || t.id !== 'TEK_02') &&
      (characterId !== 'CHR-14' || !isSenjaBannedCard(t.id))
  )

  const chosen: TechniqueId[] = []
  const remaining = [...pool]
  const weights = getTechniqueRarityWeights(1)
  const targetCount = characterId === 'CHR-09' ? 5 : count

  while (chosen.length < targetCount && remaining.length > 0) {
    const totalWeight = remaining.reduce(
      (sum, card) => sum + (weights[card.rarity] ?? 10),
      0
    )
    const roll = rng() * totalWeight
    let cumulative = 0
    let pickedIndex = 0

    for (let i = 0; i < remaining.length; i++) {
      cumulative += weights[remaining[i].rarity] ?? 10
      if (roll <= cumulative) {
        pickedIndex = i
        break
      }
    }

    chosen.push(remaining[pickedIndex].id)
    remaining.splice(pickedIndex, 1)
  }

  // Fabian (CHR-04) gets 7 common starter cards + exclusive TEK_23 (Total 8 cards)
  if (characterId === 'CHR-04') {
    return [...chosen, 'TEK_23']
  }

  // Rendra (CHR-09) gets 5 common starter cards + exclusive TEK_38 (Total 6 cards)
  if (characterId === 'CHR-09') {
    return [...chosen, 'TEK_38']
  }

  return chosen
}

export const generateDraftOptions = (
  existingDeck: TechniqueId[],
  rng: () => number,
  count: number = DRAFT_OPTION_COUNT,
  chapter: number = 1,
  characterId?: string
): TechniqueData[] => {
  const allCards = teknikJson as TechniqueData[]
  const pool = allCards.filter(
    (t) =>
      !EXCLUSIVE_TECHNIQUE_IDS.includes(t.id) &&
      !existingDeck.includes(t.id) &&
      (characterId !== 'CHR-11' || t.id !== 'TEK_02') &&
      (characterId !== 'CHR-14' || !isSenjaBannedCard(t.id))
  )

  const selected: TechniqueData[] = []
  const remaining = [...pool]
  const weights = getTechniqueRarityWeights(chapter)

  while (selected.length < count && remaining.length > 0) {
    const totalWeight = remaining.reduce(
      (sum, card) => sum + (weights[card.rarity] ?? 10),
      0
    )
    const roll = rng() * totalWeight
    let cumulative = 0
    let pickedIndex = 0

    for (let i = 0; i < remaining.length; i++) {
      cumulative += weights[remaining[i].rarity] ?? 10
      if (roll <= cumulative) {
        pickedIndex = i
        break
      }
    }

    selected.push(remaining[pickedIndex])
    remaining.splice(pickedIndex, 1)
  }

  return selected
}

export const shufflePile = <T>(pile: T[], rng: () => number): T[] => {
  const arr = [...pile]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const temp = arr[i]
    arr[i] = arr[j]
    arr[j] = temp
  }
  return arr
}

export const isCardEligibleForPhase = (cardId: TechniqueId, phase?: Phase): boolean => {
  if (!phase) return true
  const card = (teknikJson as TechniqueData[])?.find((t) => t.id === cardId)
  if (!card) return true
  return card.timeRequirement === 'Bebas' || card.timeRequirement === phase
}

export const getTechniqueRequiredEnergy = (
  card: TechniqueData,
  _phase?: Phase,
  isFree?: boolean,
  effectiveEnergy?: number
): number => {
  if (isFree) return 0
  const eff = effectiveEnergy !== undefined ? effectiveEnergy : card.energy
  return eff < 0 ? Math.abs(eff) : 0
}

export type PlayableContext = {
  targetTaskScale?: TaskScale
  targetCourseUnderstanding?: number
  targetCourseName?: string
  hasNoDeskTask?: boolean
}

const TARGETLESS_TECHNIQUE_IDS = new Set(['TEK_36', 'TEK_37', 'TEK_59', 'TEK_60'])

export const isTechniquePlayable = (
  card: TechniqueData,
  currentEnergy: number,
  phase: Phase,
  _hasActiveFinalProject: boolean = false,
  allowedCardId?: string | null,
  characterId?: string,
  isFree?: boolean,
  effectiveEnergy?: number,
  context?: PlayableContext
): boolean => {
  if (card.isPlayable === false || isFallacyCard(card.id) || isSenjaNegativeThoughtCard(card.id)) return false
  if (characterId === 'CHR-11' && card.id === 'TEK_02') return false
  if (characterId === 'CHR-14' && isSenjaBannedCard(card.id)) return false
  if (context?.hasNoDeskTask && !TARGETLESS_TECHNIQUE_IDS.has(card.id)) return false
  if (card.id === 'TEK_56' && context?.targetTaskScale === 'Kecil') return false
  if (card.id === 'TEK_58' && context?.targetCourseUnderstanding !== undefined) {
    const undCap = getCourseUnderstandingCap(characterId, context.targetCourseName)
    if (context.targetCourseUnderstanding < Math.ceil(undCap * 0.5)) return false
  }
  const isCardAllowed = allowedCardId === undefined || allowedCardId === null || card.id === allowedCardId
  const isTimeMatch = card.timeRequirement === 'Bebas' || card.timeRequirement === phase
  const reqEnergy = getTechniqueRequiredEnergy(card, phase, isFree, effectiveEnergy)
  return isCardAllowed && currentEnergy >= reqEnergy && isTimeMatch
}

export const getTechniqueDisabledReason = (
  card: TechniqueData,
  currentEnergy: number,
  phase: Phase,
  _hasActiveFinalProject: boolean = false,
  allowedCardId?: string | null,
  characterId?: string,
  isFree?: boolean,
  effectiveEnergy?: number,
  context?: PlayableContext,
  locale: LocaleId = getActiveLocale()
): string | null => {
  if (isSenjaNegativeThoughtCard(card.id)) {
    if (locale === 'id') return 'Pikiran Negatif (Tidak Dapat Dimainkan)'
    if (locale === 'zh') return '消极思绪（无法打出）'
    if (locale === 'ja') return 'ネガティブ思考（プレイ不可）'
    if (locale === 'es-MX') return 'Pensamiento Negativo (Injugable)'
    return 'Negative Thought (Unplayable)'
  }
  if (card.isPlayable === false || isFallacyCard(card.id)) {
    if (locale === 'id') return 'Kesesatan Logika (Tidak Dapat Dimainkan)'
    if (locale === 'zh') return '逻辑谬误（无法打出）'
    if (locale === 'ja') return '論理的誤謬（プレイ不可）'
    if (locale === 'es-MX') return 'Falacia Lógica (Injugable)'
    return 'Logical Fallacy (Unplayable)'
  }
  if (characterId === 'CHR-11' && card.id === 'TEK_02') {
    if (locale === 'id') return 'Dilarang Dosen (Wajib Asistensi Penuh)'
    if (locale === 'zh') return '导师禁止（必须全程指导）'
    if (locale === 'ja') return '教授により禁止（完全個別指導が必要）'
    if (locale === 'es-MX') return 'Prohibido por Profesor (Asesoría Obligatoria)'
    if (locale === 'en-slang') return 'Banned by Prof (Need Full Review)'
    return 'Forbidden by Lecturer (Assistance Required)'
  }
  if (context?.hasNoDeskTask && !TARGETLESS_TECHNIQUE_IDS.has(card.id)) {
    if (locale === 'id') return 'Meja Kosong (Ambil Tugas dari Laci [TAB])'
    if (locale === 'zh') return '书桌为空（请按 [TAB] 从抽屉放置任务）'
    if (locale === 'ja') return '机が空です（[TAB] で引き出しから配置）'
    if (locale === 'es-MX') return 'Mesa Vacía (Fija una Tarea del Cajón [TAB])'
    if (locale === 'en-slang') return 'Desk Empty (Grab a Quest from Drawer [TAB])'
    return 'Desk Empty (Pin a Task from Drawer [TAB])'
  }
  if (card.id === 'TEK_56' && context?.targetTaskScale === 'Kecil') {
    if (locale === 'id') return 'Wajib Tugas Sedang, Besar, atau TA'
    if (locale === 'zh') return '需要中型、大型或毕业设计任务'
    if (locale === 'ja') return '中型、大型、または卒論課題が必要'
    if (locale === 'es-MX') return 'Requiere Tarea Mediana, Grande o Proyecto Final'
    if (locale === 'en-slang') return 'Needs Mid, Big, or Final Project'
    return 'Requires Medium, Large, or Final Project'
  }
  if (card.id === 'TEK_58' && context?.targetCourseUnderstanding !== undefined) {
    const undCap = getCourseUnderstandingCap(characterId, context.targetCourseName)
    if (context.targetCourseUnderstanding < Math.ceil(undCap * 0.5)) {
      if (locale === 'id') return 'Wajib Pemahaman Matkul ≥ 50%'
      if (locale === 'zh') return '要求课程理解度 ≥ 50%'
      if (locale === 'ja') return '講義理解度 ≥ 50% 必要'
      if (locale === 'es-MX') return 'Requiere Comprensión del Curso ≥ 50%'
      if (locale === 'en-slang') return 'Need Subject Understanding ≥ 50%'
      return 'Requires Course Understanding ≥ 50%'
    }
  }
  if (allowedCardId !== undefined && allowedCardId !== null && card.id !== allowedCardId) {
    if (locale === 'id') return 'Terkunci Tutorial'
    if (locale === 'zh') return '教程锁定'
    if (locale === 'ja') return 'チュートリアル固定'
    if (locale === 'es-MX') return 'Bloqueado por Tutorial'
    return 'Locked by Tutorial'
  }
  if (card.timeRequirement !== 'Bebas' && card.timeRequirement !== phase) {
    if (locale === 'id') return `Wajib Babak ${card.timeRequirement}`
    const localizedPhase = tPhase(card.timeRequirement, locale)
    if (locale === 'zh') return `需要${localizedPhase}时段`
    if (locale === 'ja') return `${localizedPhase}限定`
    if (locale === 'es-MX') return `Requiere Turno de ${localizedPhase}`
    if (locale === 'en-slang') return `Needs ${localizedPhase} Phase`
    return `Requires ${localizedPhase} Phase`
  }
  const reqEnergy = getTechniqueRequiredEnergy(card, phase, isFree, effectiveEnergy)
  if (currentEnergy < reqEnergy) {
    if (locale === 'id') return `Energi Kurang (${currentEnergy}/${reqEnergy})`
    if (locale === 'zh') return `能量不足 (${currentEnergy}/${reqEnergy})`
    if (locale === 'ja') return `エネルギー不足 (${currentEnergy}/${reqEnergy})`
    if (locale === 'es-MX') return `Energía Insuficiente (${currentEnergy}/${reqEnergy})`
    if (locale === 'en-slang') return `Out of Energy (${currentEnergy}/${reqEnergy})`
    return `Low Energy (${currentEnergy}/${reqEnergy})`
  }
  return null
}

export const drawCards = (
  drawPile: TechniqueId[],
  discardPile: TechniqueId[],
  count: number,
  rng: () => number,
  phase?: Phase
): { drawn: TechniqueId[]; drawPile: TechniqueId[]; discardPile: TechniqueId[] } => {
  let curDraw = [...drawPile]
  let curDiscard = [...discardPile]
  const drawn: TechniqueId[] = []
  const skipped: TechniqueId[] = []

  let attempts = 0
  const maxAttempts = (curDraw.length + curDiscard.length) * 2

  while (drawn.length < count && attempts < maxAttempts) {
    attempts++
    if (curDraw.length === 0) {
      if (curDiscard.length === 0) break
      curDraw = shufflePile(curDiscard, rng)
      curDiscard = []
    }
    const card = curDraw.shift()
    if (!card) continue
    if (isCardEligibleForPhase(card, phase) && !drawn.includes(card)) {
      drawn.push(card)
    } else {
      skipped.push(card)
    }
  }

  // Fallback: If not enough phase-matching cards exist in deck/discard to satisfy count,
  // draw from unique skipped cards so hand is never starved and never duplicated.
  while (drawn.length < count && skipped.length > 0) {
    const fallbackCard = skipped.shift()!
    if (!drawn.includes(fallbackCard)) {
      drawn.push(fallbackCard)
    } else {
      curDraw.push(fallbackCard)
    }
  }

  // Preserve skipped cards in draw pile for future matching phases
  curDraw = [...curDraw, ...skipped]

  return { drawn, drawPile: curDraw, discardPile: curDiscard }
}

export const drawHand = (
  drawPile: TechniqueId[],
  discardPile: TechniqueId[],
  count: number = HAND_SIZE,
  rng: () => number,
  phase?: Phase
): { hand: TechniqueId[]; drawPile: TechniqueId[]; discardPile: TechniqueId[] } => {
  const result = drawCards(drawPile, discardPile, count, rng, phase)
  return {
    hand: result.drawn,
    drawPile: result.drawPile,
    discardPile: result.discardPile,
  }
}

export const rerollHand = (
  hand: TechniqueId[],
  drawPile: TechniqueId[],
  discardPile: TechniqueId[],
  count: number = HAND_SIZE,
  rng: () => number,
  phase?: Phase
): { hand: TechniqueId[]; drawPile: TechniqueId[]; discardPile: TechniqueId[] } => {
  const nextDiscard = [...discardPile, ...hand]
  return drawHand(drawPile, nextDiscard, count, rng, phase)
}

export const isNonCyclingCard = (cardId: TechniqueId | string): boolean => {
  return ['TEK_36', 'TEK_37', 'TEK_39', 'TEK_54', 'TEK_58'].includes(cardId as string) || isSenjaNegativeThoughtCard(cardId)
}

export const resolveCardPlayed = (
  cardId: TechniqueId,
  discardPile: TechniqueId[],
  exhaustPile: TechniqueId[],
  longTermMemoryPile: TechniqueId[] = []
): { discardPile: TechniqueId[]; exhaustPile: TechniqueId[]; longTermMemoryPile: TechniqueId[] } => {
  if (cardId === 'TEK_24' || cardId === 'TEK_58' || cardId === 'TEK_59' || cardId === 'TEK_60') {
    return {
      discardPile,
      exhaustPile: exhaustPile.includes(cardId) ? exhaustPile : [...exhaustPile, cardId],
      longTermMemoryPile,
    }
  }
  if (cardId === 'TEK_39') {
    return {
      discardPile,
      exhaustPile,
      longTermMemoryPile: longTermMemoryPile.includes(cardId) ? longTermMemoryPile : [...longTermMemoryPile, cardId],
    }
  }
  if (cardId === 'TEK_54' || (PER_CHAPTER_COOLDOWN_CARDS as readonly string[]).includes(cardId)) {
    // Spaced echo / per-chapter cooldown is handled via deferredReturnCards, not immediately into discard
    return {
      discardPile,
      exhaustPile,
      longTermMemoryPile,
    }
  }
  return {
    discardPile: [...discardPile, cardId],
    exhaustPile,
    longTermMemoryPile,
  }
}

export interface SanitizedPilesResult {
  deck: TechniqueId[]
  hand: TechniqueId[]
  drawPile: TechniqueId[]
  discardPile: TechniqueId[]
}

export const sanitizeDeckPiles = (
  deck: TechniqueId[],
  hand: TechniqueId[],
  drawPile: TechniqueId[],
  discardPile: TechniqueId[],
  exhaustPile: TechniqueId[] = [],
  characterId?: string,
  isCourtActive?: boolean,
  longTermMemoryPile: TechniqueId[] = [],
  deferredReturnPile: TechniqueId[] = []
): SanitizedPilesResult => {
  const isRendraCourt = characterId === 'CHR-09' && isCourtActive

  const poolCards = Array.from(
    new Set([...(deck || []), ...(drawPile || []), ...(discardPile || []), ...(hand || [])])
  ).filter((c) => !isSenjaNegativeThoughtCard(c))
  const rawDeckSource = (deck && deck.length > 0 ? deck : poolCards).filter(
    (c) => !isSenjaNegativeThoughtCard(c) && (characterId !== 'CHR-14' || !isSenjaBannedCard(c))
  )
  const cleanDeck = Array.from(new Set(rawDeckSource))

  const cleanHand: TechniqueId[] = []
  const handSet = new Set<TechniqueId>()
  for (const c of hand || []) {
    if (isRendraCourt && c === 'TEK_38') {
      cleanHand.push(c)
    } else if (!handSet.has(c)) {
      handSet.add(c)
      cleanHand.push(c)
    }
  }

  // If hand lost duplicate cards, replenish hand up to previous length with unique cards from pool
  if (cleanHand.length < (hand || []).length && poolCards.length > 0) {
    const held = new Set([...cleanHand, ...exhaustPile, ...(longTermMemoryPile || []), ...(deferredReturnPile || [])])
    for (const c of poolCards) {
      if (cleanHand.length >= (hand || []).length) break
      if (!held.has(c)) {
        cleanHand.push(c)
        held.add(c)
      }
    }
  }

  const alreadyInPlay = new Set([...cleanHand, ...exhaustPile, ...(longTermMemoryPile || []), ...(deferredReturnPile || [])])
  const cleanDraw: TechniqueId[] = []
  for (const c of drawPile || []) {
    if (isRendraCourt && c === 'TEK_38') {
      cleanDraw.push(c)
    } else if (!alreadyInPlay.has(c)) {
      cleanDraw.push(c)
      alreadyInPlay.add(c)
    }
  }

  const cleanDiscard: TechniqueId[] = []
  for (const c of discardPile || []) {
    if (isRendraCourt && c === 'TEK_38') {
      cleanDiscard.push(c)
    } else if (!alreadyInPlay.has(c)) {
      cleanDiscard.push(c)
      alreadyInPlay.add(c)
    }
  }

  // Restore any missing cards from cleanDeck to cleanDraw
  for (const c of cleanDeck) {
    if (!alreadyInPlay.has(c)) {
      cleanDraw.push(c)
      alreadyInPlay.add(c)
    }
  }

  return {
    deck: cleanDeck,
    hand: cleanHand,
    drawPile: cleanDraw,
    discardPile: cleanDiscard,
  }
}

export const getCardLockBadges = (
  run: Pick<ActiveRunState, 'cycle' | 'deferredReturnCards' | 'longTermMemoryPile' | 'exhaustPile'>
): CardLockBadge[] => {
  const badges: CardLockBadge[] = []
  const seen = new Set<TechniqueId>()

  for (const d of run.deferredReturnCards ?? []) {
    if (seen.has(d.techniqueId)) continue
    seen.add(d.techniqueId)
    const isChapter = (PER_CHAPTER_COOLDOWN_CARDS as readonly string[]).includes(d.techniqueId)
    badges.push({
      techniqueId: d.techniqueId,
      kind: isChapter ? 'chapter' : 'deferred',
      cyclesLeft: Math.max(1, d.returnAtCycle - run.cycle),
    })
  }

  const nextChapterStartCycle = getChapter(run.cycle) * CYCLES_PER_CHAPTER + 1
  for (const id of run.longTermMemoryPile ?? []) {
    if (seen.has(id)) continue
    seen.add(id)
    badges.push({
      techniqueId: id,
      kind: 'chapter',
      cyclesLeft: Math.max(1, nextChapterStartCycle - run.cycle),
    })
  }

  for (const id of run.exhaustPile ?? []) {
    if (seen.has(id)) continue
    seen.add(id)
    badges.push({
      techniqueId: id,
      kind: 'permanent',
      cyclesLeft: null,
    })
  }

  return badges
}

