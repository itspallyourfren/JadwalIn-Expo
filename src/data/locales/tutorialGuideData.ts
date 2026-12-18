// src/data/locales/tutorialGuideData.ts — Trimmed to ID + EN for Expo Version
import type { LocaleId } from './types'
import type { AcademicGuideContent } from './guidebookTypes'
import { GUIDEBOOK_ID } from './guidebook_id'
import { GUIDEBOOK_EN } from './guidebook_en'

export type { AcademicGuideContent } from './guidebookTypes'

export const ACADEMIC_GUIDE_DATA: Partial<Record<LocaleId, AcademicGuideContent>> & { id: AcademicGuideContent; en: AcademicGuideContent } = {
  id: GUIDEBOOK_ID,
  en: GUIDEBOOK_EN,
}
