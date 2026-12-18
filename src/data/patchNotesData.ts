// src/data/patchNotesData.ts — Trimmed to ID + EN for Expo Version
import type { LocaleId } from './locales/types';
import type { WartaLocaleContent } from './locales/wartaTypes';
import { WARTA_ID } from './locales/warta_id';
import { WARTA_EN } from './locales/warta_en';

export function getWartaContent(locale: LocaleId): WartaLocaleContent {
  return locale === 'en' ? WARTA_EN : WARTA_ID;
}
