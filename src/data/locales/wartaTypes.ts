// src/data/locales/wartaTypes.ts — Modular Multi-Page Schema for Warta (Developer Update Notes)

export type BulletinTabId = 'latest' | 'systems' | 'cards' | 'app';

export type SystemCategoryKey = 'CHARACTER' | 'EVENT' | 'RULE' | 'FIX';

export type CardNoteType = 'NEW' | 'BUFF' | 'ADJUST' | 'REWORK';

export interface WartaTabMeta {
  id: BulletinTabId;
  label: string;
  sub: string;
}

export interface WartaShellMeta {
  buttonLabel: string;
  title: string;
  versionTag: string;
  prevLabel: string;
  nextLabel: string;
  pageCounterTemplate: string;
  closeTitle: string;
  closeButton: string;
}

export interface WartaLatestHighlight {
  tag: string;
  title: string;
  desc: string;
}

export interface WartaLatestChangeItem {
  title: string;
  tag: string;
  desc: string;
}

export interface WartaLatestPage {
  subtitle: string;
  headline: string;
  summary: string;
  highlightsTitle: string;
  highlights: WartaLatestHighlight[];
  detailsTitle: string;
  details: WartaLatestChangeItem[];
}

export interface WartaSystemItem {
  title: string;
  categoryKey: SystemCategoryKey;
  categoryLabel: string;
  desc: string;
}

export interface WartaSystemsPage {
  headline: string;
  summary: string;
  filterAllLabel: string;
  categoryLabels: Record<SystemCategoryKey, string>;
  items: WartaSystemItem[];
}

export interface WartaCardPatchNote {
  name: string;
  type: CardNoteType;
  scope: string;
  before?: string;
  after: string;
  reason: string;
}

export interface WartaCardsPage {
  headline: string;
  filterLabels: Record<'ALL' | CardNoteType, string>;
  typeBadges: Record<CardNoteType, string>;
  searchPlaceholder: string;
  emptyTemplate: string;
  beforeLabel: string;
  afterLabel: string;
  notes: WartaCardPatchNote[];
}

export interface WartaAppFeature {
  title: string;
  desc: string;
}

export interface WartaAppPage {
  headline: string;
  summary: string;
  features: WartaAppFeature[];
  cardTitle: string;
  cardSub: string;
  quote: string;
  transparencyText: string;
  ctaLabel: string;
  urlLabel: string;
}

export interface WartaLocaleContent {
  shell: WartaShellMeta;
  tabs: WartaTabMeta[];
  latest: WartaLatestPage;
  systems: WartaSystemsPage;
  cards: WartaCardsPage;
  app: WartaAppPage;
}
