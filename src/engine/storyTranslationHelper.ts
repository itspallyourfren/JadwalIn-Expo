// src/engine/storyTranslationHelper.ts — No-op stub for Expo Version (VN story disabled)
import type { LocaleId } from '../data/locales/types';
import type { StoryDialogueLine } from '../data/types';

export function preloadStoryLocale(_locale: LocaleId): Promise<void> {
  return Promise.resolve();
}

export function translateStoryLine(line: StoryDialogueLine, _locale?: LocaleId): StoryDialogueLine {
  return line;
}
