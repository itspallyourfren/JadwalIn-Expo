// src/engine/storyTranslationHelper.ts — Visual Novel Scene Translation Helper (ID + EN)
import type { LocaleId } from '../data/locales/types';
import type { StoryDialogueLine } from '../data/types';
import { getActiveLocale } from './i18n';

interface LocaleStoryData {
  speakers?: Record<string, string>;
  scenes?: Record<string, { speaker?: string; text: string }[]>;
  textFallbacks?: Record<string, string>;
}

const storyLocaleCache: Partial<Record<LocaleId, LocaleStoryData>> = {};
const storyLocalePromises: Partial<Record<LocaleId, Promise<void>>> = {};

export function preloadStoryLocale(locale: LocaleId): Promise<void> {
  if (locale !== 'en' || storyLocaleCache.en) return Promise.resolve();
  if (storyLocalePromises.en) return storyLocalePromises.en;

  const loader = import('../data/locales/story_en.json').then((m) => {
    storyLocaleCache.en = m.default as unknown as LocaleStoryData;
  });

  storyLocalePromises.en = loader;
  return loader;
}

export function translateStoryLine(line: StoryDialogueLine, locale: LocaleId = getActiveLocale()): StoryDialogueLine {
  if (locale !== 'en') return line;

  const localeData = storyLocaleCache.en;
  if (!localeData) {
    void preloadStoryLocale('en');
    return line;
  }

  const directScene = localeData.scenes?.[line.Story_Id];
  if (directScene && directScene[line.Urutan_Dialog - 1]) {
    const match = directScene[line.Urutan_Dialog - 1];
    return {
      ...line,
      Nama_Pembicara: match.speaker ?? localeData.speakers?.[line.Nama_Pembicara] ?? line.Nama_Pembicara,
      Teks_Dialog: match.text ?? line.Teks_Dialog,
    };
  }

  return {
    ...line,
    Nama_Pembicara: localeData.speakers?.[line.Nama_Pembicara] ?? line.Nama_Pembicara,
  };
}
