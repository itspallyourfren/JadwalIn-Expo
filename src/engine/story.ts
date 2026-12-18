// src/engine/story.ts - Pure engine logic to resolve Visual Novel story dialogue scenes
import storyDialogueData from '../data/storyDialogue.json'
import type { CharacterId, EndingId, PlayerStats, StoryDialogueLine } from '../data/types'
import type { LocaleId } from '../data/locales/types'
import { translateStoryLine } from './storyTranslationHelper'
import { getActiveLocale } from './i18n'
import { createRng } from './rng'

export type MentalCondition = 'Kewalahan' | 'Santai' | 'Produktif' | 'Stabil'

const allLines = storyDialogueData as StoryDialogueLine[]

/**
 * Returns all dialogue lines for a specific Story_Id, sorted by Urutan_Dialog ascending, localized by locale.
 */
export function getStorySceneLines(storyId: string, locale: LocaleId = getActiveLocale()): StoryDialogueLine[] {
  if (!storyId) return []
  return allLines
    .filter((line) => line.Story_Id === storyId)
    .sort((a, b) => a.Urutan_Dialog - b.Urutan_Dialog)
    .map((line) => translateStoryLine(line, locale))
}

/**
 * Evaluates the player's psychological and workload status to determine the narrative tone.
 */
export function determineMentalCondition(
  stats: PlayerStats,
  mentalBurden: number,
  rng: () => number = createRng(42)
): MentalCondition {
  if (stats.stress >= 8 || mentalBurden >= 6) {
    return 'Kewalahan'
  }
  const isJoyful = stats.joy >= 7 && stats.stress <= 3
  const isEnergetic = stats.energy >= 7 && stats.stress <= 5

  if (isJoyful && isEnergetic) {
    if (stats.energy > stats.joy) return 'Produktif'
    if (stats.joy > stats.energy) return 'Santai'
    return rng() < 0.5 ? 'Santai' : 'Produktif'
  }

  if (isJoyful) {
    return 'Santai'
  }
  if (isEnergetic) {
    return 'Produktif'
  }
  return 'Stabil'
}

const STORY_CHARACTER_FALLBACK: Partial<Record<CharacterId, CharacterId>> = {
  'CHR-22': 'CHR-07',
  'CHR-23': 'CHR-10',
  'CHR-24': 'CHR-11',
}

const resolveStoryCharacterId = (charId: CharacterId): CharacterId =>
  STORY_CHARACTER_FALLBACK[charId] ?? charId

/**
 * Resolves the Prologue story ID for a given character using seeded or deterministic RNG.
 */
export function resolvePrologueStoryId(charId: CharacterId, rng: () => number = createRng(42)): string {
  const effectiveCharId = resolveStoryCharacterId(charId)
  const matchingScenes = Array.from(
    new Set(
      allLines
        .filter((l) => l.Kategori === 'Prologue' && (l.Character_Id === effectiveCharId || l.Character_Id === 'ALL'))
        .map((l) => l.Story_Id)
    )
  )

  if (matchingScenes.length === 0) {
    const charNum = effectiveCharId.replace('CHR-', '')
    return `STR_PRO_${charNum}`
  }

  const index = Math.floor(rng() * matchingScenes.length)
  return matchingScenes[index] ?? matchingScenes[0]
}

/**
 * Resolves the Chapter Transition story ID for the specified character, chapter boundary, and mental condition.
 * @param fromChapter Chapter number that just finished (1, 2, or 3)
 */
export function resolveChapterTransitionStoryId(
  charId: CharacterId,
  fromChapter: number,
  stats: PlayerStats,
  mentalBurden: number,
  rng: () => number = createRng(42)
): string {
  const effectiveCharId = resolveStoryCharacterId(charId)
  const condition = determineMentalCondition(stats, mentalBurden, rng)
  const isMatchingChapter = (ch: string | number) => {
    const parsed = parseFloat(String(ch))
    return parsed === fromChapter || String(ch) === `${fromChapter}.0` || String(ch) === String(fromChapter)
  }

  // Look for exact character + chapter + condition match
  let matchingScenes = Array.from(
    new Set(
      allLines
        .filter(
          (l) =>
            l.Kategori === 'Chapter_Transition' &&
            (l.Character_Id === effectiveCharId || l.Character_Id === 'ALL') &&
            isMatchingChapter(l.Chapter) &&
            l.Kondisi_Pemicu === condition
        )
        .map((l) => l.Story_Id)
    )
  )

  // Fallback to 'Stabil' condition if the specific condition is not present
  if (matchingScenes.length === 0) {
    matchingScenes = Array.from(
      new Set(
        allLines
          .filter(
            (l) =>
              l.Kategori === 'Chapter_Transition' &&
              (l.Character_Id === effectiveCharId || l.Character_Id === 'ALL') &&
              isMatchingChapter(l.Chapter) &&
              l.Kondisi_Pemicu === 'Stabil'
          )
          .map((l) => l.Story_Id)
      )
    )
  }

  // General fallback to any transition for this chapter
  if (matchingScenes.length === 0) {
    matchingScenes = Array.from(
      new Set(
        allLines
          .filter(
            (l) =>
              l.Kategori === 'Chapter_Transition' &&
              (l.Character_Id === effectiveCharId || l.Character_Id === 'ALL') &&
              isMatchingChapter(l.Chapter)
          )
          .map((l) => l.Story_Id)
      )
    )
  }

  if (matchingScenes.length === 0) {
    const charNum = effectiveCharId.replace('CHR-', '')
    return `STR_CH${fromChapter}_${charNum}_STABIL`
  }

  const index = Math.floor(rng() * matchingScenes.length)
  return matchingScenes[index] ?? matchingScenes[0]
}

/**
 * Resolves the universal campus ending narrative scene (e.g. STR_END_01_UNIV).
 */
export function resolveEndingUniversalStoryId(endingId: EndingId | string): string {
  const normEnding = endingId.toUpperCase()
  const matching = allLines.find(
    (l) => l.Kategori === 'Ending_Universal' && l.Kondisi_Pemicu === normEnding
  )
  if (matching) return matching.Story_Id

  const endingNum = normEnding.replace('END_', '')
  return `STR_END_${endingNum.padStart(2, '0')}_UNIV`
}

/**
 * Resolves the character's personal epilogue narrative scene for the given ending.
 */
export function resolveEndingEpilogueStoryId(
  charId: CharacterId,
  endingId: EndingId | string,
  rng: () => number = createRng(42)
): string {
  const effectiveCharId = resolveStoryCharacterId(charId)
  const normEnding = endingId.toUpperCase()
  const matchingScenes = Array.from(
    new Set(
      allLines
        .filter(
          (l) =>
            l.Kategori === 'Ending_Epilogue' &&
            l.Character_Id === effectiveCharId &&
            l.Kondisi_Pemicu === normEnding
        )
        .map((l) => l.Story_Id)
    )
  )
  if (matchingScenes.length > 0) {
    const idx = Math.floor(rng() * matchingScenes.length)
    return matchingScenes[idx] ?? matchingScenes[0]
  }

  // Fallback to any epilogue for this character
  const charEpilogues = Array.from(
    new Set(
      allLines
        .filter((l) => l.Kategori === 'Ending_Epilogue' && l.Character_Id === effectiveCharId)
        .map((l) => l.Story_Id)
    )
  )
  if (charEpilogues.length > 0) {
    const idx = Math.floor(rng() * charEpilogues.length)
    return charEpilogues[idx] ?? charEpilogues[0]
  }

  return resolveEndingUniversalStoryId(endingId)
}
