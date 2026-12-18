// src/data/locales/guidebookTypes.ts - Type definitions for the 8-chapter Guidebook
export type GuidebookChapterId =
  | 'basics'
  | 'vitals'
  | 'lectures'
  | 'tasks'
  | 'rest'
  | 'cards'
  | 'characters'
  | 'endings'

export type CharacterCategoryFilter = 'all' | 'regular' | 'expert'
export type RestValenceFilter = 'all' | 'Positif' | 'Netral' | 'Negatif'

export interface GuideCardItem {
  title: string
  badge?: string
  tone?: 'neutral' | 'amber' | 'emerald' | 'rose' | 'sky' | 'purple'
  summary: string
  bullets?: string[]
}

export interface GuideGradeRow {
  range: string
  breakdown: string
  tone: 'emerald' | 'sky' | 'amber' | 'orange' | 'rose' | 'neutral'
}

export interface GuideRestItem {
  name: string
  valence: 'Positif' | 'Netral' | 'Negatif'
  rarity: string
  stats: string
  effect: string
  mbti: string
}

export interface GuideCharacterItem {
  name: string
  role: string
  category: 'regular' | 'expert'
  traitName: string
  initialStats: string
  mechanics: string[]
  strategy: string
}

export interface GuideEndingItem {
  label: string
  title: string
  rank: string
  category: 'Victory' | 'Defeat'
  requirement: string
}

export interface AcademicGuideContent {
  headerTitle: string
  headerDesc: string
  closeTooltip: string
  readyBtn: string
  chapterLabel: string
  chapters: Array<{
    id: GuidebookChapterId
    num: string
    label: string
    subtitle: string
  }>
  filters: {
    all: string
    regular: string
    expert: string
    positive: string
    neutral: string
    negative: string
    charStrategyLabel: string
  }
  basics: {
    intro: string
    cards: GuideCardItem[]
  }
  vitals: {
    intro: string
    vitalCards: GuideCardItem[]
    burdenCard: GuideCardItem
    conditionsTitle: string
    conditionCards: GuideCardItem[]
  }
  lectures: {
    intro: string
    lectureCards: GuideCardItem[]
    formulaCard: GuideCardItem
    gradeTableTitle: string
    gradeTableNote: string
    gradeRows: GuideGradeRow[]
  }
  tasks: {
    intro: string
    scaleCards: GuideCardItem[]
    specialCards: GuideCardItem[]
    optionalTitle: string
    optionalCards: GuideCardItem[]
    closingCard: GuideCardItem
  }
  rest: {
    intro: string
    mechanicCards: GuideCardItem[]
    catalogTitle: string
    items: GuideRestItem[]
  }
  cards: {
    intro: string
    cycleCards: GuideCardItem[]
    comboCards: GuideCardItem[]
    fallacyTitle: string
    fallacyCards: GuideCardItem[]
  }
  characters: {
    intro: string
    items: GuideCharacterItem[]
  }
  endings: {
    intro: string
    scoreCard: GuideCardItem
    victoryTitle: string
    defeatTitle: string
    items: GuideEndingItem[]
  }
}
