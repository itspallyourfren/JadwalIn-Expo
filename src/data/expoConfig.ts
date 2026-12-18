// src/data/expoConfig.ts — Single Source of Truth for Jadwal-In! Expo Version
import type { EventId, RestId, TaskId, TaskScale, TechniqueId } from './types'

export const EXPO_CHARACTER_IDS = ['CHR-01', 'CHR-02', 'CHR-07'] as const
export type ExpoCharacterId = (typeof EXPO_CHARACTER_IDS)[number]

export const EXPO_MAX_CYCLES = 2 // 2 hari × 4 babak = 8 babak (~2–3 menit)
export const EXPO_TOTAL_PHASES = EXPO_MAX_CYCLES * 4
export const EXPO_MAIN_GAME_URL = 'https://jadwalin.xyz'
export const EXPO_QR_ASSET_PATH = '/assets/expo/qr-jadwalin.svg'
export const EXPO_ENDING_STORY_ID = 'STR_END_02_UNIV'
export const EXPO_SKS_PER_CHAR = 6

export type ExpoCharacterUiOverride = {
  sks: number
  prologueStoryId: string
  positiveId: string
  positiveEn: string
  negativeId: string
  negativeEn: string
}

export const EXPO_CHARACTER_UI_OVERRIDES: Record<ExpoCharacterId, ExpoCharacterUiOverride> = {
  'CHR-01': {
    sks: EXPO_SKS_PER_CHAR,
    prologueStoryId: 'STR_PRO_01',
    positiveId: 'Istirahat Nongkrong memberi +2 Joy ekstra dan muncul 2× lebih sering.',
    positiveEn: 'Nongkrong rest grants +2 extra Joy and appears 2× more often.',
    negativeId: 'Kartu belajar yang dimainkan di babak Malam butuh +1 Energi ekstra.',
    negativeEn: 'Study cards played at Night cost +1 extra Energy.',
  },
  'CHR-02': {
    sks: EXPO_SKS_PER_CHAR,
    prologueStoryId: 'STR_PRO_02',
    positiveId: 'Perolehan Progres & Pemahaman saat belajar di babak Malam meningkat +50%.',
    positiveEn: 'Progress & Understanding gained from studying at Night increases by +50%.',
    negativeId: 'Pemulihan Energi dari istirahat di babak Pagi berkurang 50%.',
    negativeEn: 'Energy recovery from resting in the Morning is reduced by 50%.',
  },
  'CHR-07': {
    sks: EXPO_SKS_PER_CHAR,
    prologueStoryId: 'STR_PRO_07_A',
    positiveId: 'Energi berlebih disimpan jadi cadangan, dan Stres tinggi bisa diubah menjadi dorongan belajar.',
    positiveEn: 'Overflow Energy banks into reserve, and high Stress converts into study momentum.',
    negativeId: 'Jika tekanan menumpuk terlalu berat, Bhumi rentan kelelahan mendadak dan cadangan Energi terkuras.',
    negativeEn: 'If pressure piles too high, Bhumi can crash and lose his banked Energy reserve.',
  },
}

export type ExpoTaskTemplate = {
  id: TaskId
  course: string
  nameId: string
  nameEn: string
  scale: TaskScale
  targetUnderstanding: number
  targetProgress: number
  lifespanBabak: number
}

// Target 3 tugas per karakter:
// 1. Tugas awal (langsung di meja): cepat tuntas (1x Pomodoro = langsung siap kumpul!)
// 2. Tugas baru 1 (masuk setelah Tugas 1 / Hari 1 Siang)
// 3. Tugas baru 2 (masuk Hari 1 Malam / Hari 2 Pagi)
const TASK_1_TARGETS = {
  scale: 'Kecil' as const,
  targetUnderstanding: 8,
  targetProgress: 9,
  lifespanBabak: EXPO_TOTAL_PHASES,
}

const TASK_2_TARGETS = {
  scale: 'Kecil' as const,
  targetUnderstanding: 10,
  targetProgress: 16,
  lifespanBabak: EXPO_TOTAL_PHASES,
}

const TASK_3_TARGETS = {
  scale: 'Sedang' as const,
  targetUnderstanding: 16,
  targetProgress: 24,
  lifespanBabak: EXPO_TOTAL_PHASES,
}

export const EXPO_TASKS_BY_CHARACTER: Record<ExpoCharacterId, readonly [ExpoTaskTemplate, ExpoTaskTemplate, ExpoTaskTemplate]> = {
  'CHR-01': [
    {
      id: 'TSK-0101',
      course: 'Komunikasi Massa',
      nameId: 'Ringkasan Artikel Media Kampus',
      nameEn: 'Campus Media Article Summary',
      ...TASK_1_TARGETS,
    },
    {
      id: 'TSK-0102',
      course: 'Manajemen PR & Krisis',
      nameId: 'Checklist Simulasi Konferensi Pers',
      nameEn: 'Press Conference Checklist',
      ...TASK_2_TARGETS,
    },
    {
      id: 'TSK-0103',
      course: 'Manajemen PR & Krisis',
      nameId: 'Draf Siaran Pers Acara Fakultas',
      nameEn: 'Faculty Event Press Release Draft',
      ...TASK_3_TARGETS,
    },
  ],
  'CHR-02': [
    {
      id: 'TSK-0201',
      course: 'Teori Kritik Sastra',
      nameId: 'Catatan Ulasan Cerpen Pendek',
      nameEn: 'Short Story Review Notes',
      ...TASK_1_TARGETS,
    },
    {
      id: 'TSK-0202',
      course: 'Teori Kritik Sastra',
      nameId: 'Ringkasan Kajian Puisi Modern',
      nameEn: 'Modern Poetry Analysis Summary',
      ...TASK_2_TARGETS,
    },
    {
      id: 'TSK-0203',
      course: 'Penulisan Prosa Kreatif',
      nameId: 'Draf Esai Naratif Keseharian',
      nameEn: 'Everyday Narrative Essay Draft',
      ...TASK_3_TARGETS,
    },
  ],
  'CHR-07': [
    {
      id: 'TSK-0701',
      course: 'Psikologi Klinis & Konseling Dasar',
      nameId: 'Refleksi Studi Kasus Kebiasaan Belajar',
      nameEn: 'Study Habit Case Reflection',
      ...TASK_1_TARGETS,
    },
    {
      id: 'TSK-0702',
      course: 'Psikologi Klinis & Konseling Dasar',
      nameId: 'Catatan Observasi Wawancara Awal',
      nameEn: 'Intake Interview Observation Notes',
      ...TASK_2_TARGETS,
    },
    {
      id: 'TSK-0703',
      course: 'Psikologi Kognitif & Neurosains',
      nameId: 'Peta Konsep Memori & Fokus',
      nameEn: 'Memory & Focus Concept Map',
      ...TASK_3_TARGETS,
    },
  ],
}

export type ExpoCharacterScript = {
  initialStats: { energy: number; joy: number; stress: number }
  initialHand: readonly [TechniqueId, TechniqueId, TechniqueId]
  drawQueue: readonly TechniqueId[]
  rerollQueue: readonly TechniqueId[]
  draftOptions: readonly [TechniqueId, TechniqueId, TechniqueId]
  scheduledEventId: EventId
  scheduledFallacyId: TechniqueId
  restQueue: readonly RestId[]
}

// Antrean deterministik adaptif: tulang punggung ikonik sama, 1–2 slot disesuaikan dengan pasif karakter
export const EXPO_SCRIPTS: Record<ExpoCharacterId, ExpoCharacterScript> = {
  // Raden (Social Butterfly): Nongkrong pertama (+2 Joy ekstra), hati-hati Malam (+1 Energi)
  'CHR-01': {
    initialStats: { energy: 9, joy: 6, stress: 1 },
    initialHand: ['TEK_01', 'TEK_08', 'TEK_03'],
    drawQueue: [
      'TEK_16', 'TEK_05', 'TEK_10',
      'TEK_01', 'TEK_03', 'TEK_15',
      'TEK_08', 'TEK_16', 'TEK_06',
      'TEK_05', 'TEK_01', 'TEK_10',
      'TEK_13', 'TEK_08', 'TEK_03',
    ],
    rerollQueue: ['TEK_05', 'TEK_16', 'TEK_01', 'TEK_10', 'TEK_03', 'TEK_08'],
    draftOptions: ['TEK_15', 'TEK_06', 'TEK_10'],
    scheduledEventId: 'EVT_05',
    scheduledFallacyId: 'FAL_03', // Survivorship Bias
    restQueue: ['IST_06', 'IST_01', 'IST_04', 'IST_08'],
  },
  // Nirmala (Midnight Muse): bonus 1.5x saat Malam → sisipkan TEK_17 (SQ3R) di antrean malam
  'CHR-02': {
    initialStats: { energy: 8, joy: 5, stress: 1 },
    initialHand: ['TEK_01', 'TEK_08', 'TEK_16'],
    drawQueue: [
      'TEK_03', 'TEK_05', 'TEK_16',
      'TEK_17', 'TEK_01', 'TEK_15',
      'TEK_08', 'TEK_10', 'TEK_05',
      'TEK_03', 'TEK_16', 'TEK_06',
      'TEK_17', 'TEK_01', 'TEK_08',
    ],
    rerollQueue: ['TEK_03', 'TEK_10', 'TEK_05', 'TEK_16', 'TEK_01', 'TEK_08'],
    draftOptions: ['TEK_15', 'TEK_06', 'TEK_10'],
    scheduledEventId: 'EVT_05',
    scheduledFallacyId: 'FAL_05', // False Dilemma
    restQueue: ['IST_08', 'IST_01', 'IST_04', 'IST_06'],
  },
  // Bhumi (Adaptive Mind — Mahir): stres awal 4 & TEK_13 (WOOP) agar mekanik konversi stres cepat terasa
  'CHR-07': {
    initialStats: { energy: 8, joy: 5, stress: 4 },
    initialHand: ['TEK_01', 'TEK_13', 'TEK_08'],
    drawQueue: [
      'TEK_16', 'TEK_04', 'TEK_05',
      'TEK_10', 'TEK_01', 'TEK_03',
      'TEK_15', 'TEK_16', 'TEK_13',
      'TEK_08', 'TEK_06', 'TEK_05',
      'TEK_01', 'TEK_10', 'TEK_16',
    ],
    rerollQueue: ['TEK_03', 'TEK_16', 'TEK_05', 'TEK_10', 'TEK_01', 'TEK_13'],
    draftOptions: ['TEK_15', 'TEK_06', 'TEK_10'],
    scheduledEventId: 'EVT_05',
    scheduledFallacyId: 'FAL_01', // Ad Hominem
    restQueue: ['IST_01', 'IST_04', 'IST_08', 'IST_06'],
  },
}

export type ExpoGallerySlide = {
  id: string
  image: string
  titleKey: string
  descKey: string
}

export const EXPO_GALLERY_SLIDES: readonly ExpoGallerySlide[] = [
  {
    id: 'slide_1',
    image: '/assets/expo/gallery/slide_1.webp',
    titleKey: 'expo.result.gallery.slide1Title',
    descKey: 'expo.result.gallery.slide1Desc',
  },
  {
    id: 'slide_2',
    image: '/assets/expo/gallery/slide_2.webp',
    titleKey: 'expo.result.gallery.slide2Title',
    descKey: 'expo.result.gallery.slide2Desc',
  },
  {
    id: 'slide_3',
    image: '/assets/expo/gallery/slide_3.webp',
    titleKey: 'expo.result.gallery.slide3Title',
    descKey: 'expo.result.gallery.slide3Desc',
  },
  {
    id: 'slide_4',
    image: '/assets/expo/gallery/slide_4.webp',
    titleKey: 'expo.result.gallery.slide4Title',
    descKey: 'expo.result.gallery.slide4Desc',
  },
]

export const isExpoCharacterId = (id: string): id is ExpoCharacterId =>
  (EXPO_CHARACTER_IDS as readonly string[]).includes(id)
