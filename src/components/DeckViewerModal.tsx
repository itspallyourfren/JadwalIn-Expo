// src/components/DeckViewerModal.tsx - Academic Notebook Compendium: Deck, Techniques, Rest & Events
import React, { useState } from 'react';
import {
  Layers, X, Zap, Sparkles, BookOpen, Coffee, Landmark, ArrowUpRight, User,
  ChevronLeft, ChevronRight, Maximize2, Bookmark, Paperclip, Trophy, Award,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ModalBackdrop } from './ModalBackdrop';
import { RealWorldDetailModal } from './RealWorldDetailModal';
import { RestCatalogView } from './RestCatalogView';
import { CampusEventCatalogView } from './CampusEventCatalogView';
import { TechniqueCatalogView } from './TechniqueCatalogView';
import { EndingCatalogView } from './EndingCatalogView';
import { AchievementGalleryView } from './AchievementGalleryView';
import { getCardAsset } from '../data/assetMap';
import { CLOSING_PHASE_CARDS, CLOSING_PHASE_REAL_WORLD_ENTRIES, getClosingPhaseCard } from '../data/closingPhaseCards';
import { FALLACY_REAL_WORLD_ENTRIES, getFallacyCard, isFallacyCard } from '../data/fallacyCards';
import { SENJA_NEGATIVE_THOUGHT_IDS } from '../data/constants';
import { getSenjaNegativeThoughtCard, isSenjaNegativeThoughtCard, SENJA_REAL_WORLD_ENTRIES } from '../data/senjaCards';
import { getKarsaSinCard, KARSA_REAL_WORLD_ENTRIES } from '../data/karsaCards';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import eventJson from '../data/event_kampus.json';
import istirahatJson from '../data/istirahat.json';
import teknikJson from '../data/teknik.json';
import teknikRealitaJson from '../data/teknik_realita.json';
import type { TechniqueData, TechniqueId, RealWorldTechnique, RealWorldCategory, CampusEventData, RestData } from '../data/types';
import { getCardTier, getCardTierBadgeStyle } from '../engine/deck';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeTechnique, localizeRealWorldTechnique, cleanCardName, tTier, tPhase, tCardCategory, getActiveLocale, type LocaleId } from '../engine/i18n';

export type TabType =
  | 'ALL'
  | 'DRAW'
  | 'HAND'
  | 'DISCARD'
  | 'EXHAUST'
  | 'CATALOG'
  | 'REST_CATALOG'
  | 'EVENT_CATALOG'
  | 'REAL_WORLD'
  | 'ENDING_CATALOG'
  | 'ACHIEVEMENT_CATALOG';

interface DeckViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  deck: TechniqueId[];
  drawPile: TechniqueId[];
  hand: TechniqueId[];
  discardPile: TechniqueId[];
  exhaustPile: TechniqueId[];
  characterId?: string;
  isSenjaRumination?: boolean;
  initialTab?: TabType;
  allowRealWorldCatalog?: boolean;
  unlockAllEndings?: boolean;
  locale?: LocaleId;
}

export const DeckViewerModal: React.FC<DeckViewerModalProps> = ({
  isOpen,
  onClose,
  deck,
  drawPile,
  hand,
  discardPile,
  exhaustPile,
  characterId,
  initialTab = 'ALL',
  allowRealWorldCatalog = false,
  unlockAllEndings = false,
  locale: propLocale,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [selectedCardId, setSelectedCardId] = useState<TechniqueId | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<RealWorldCategory | 'Semua'>('Semua');
  const [selectedRealWorldCardId, setSelectedRealWorldCardId] = useState<TechniqueId | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [fullCardViewId, setFullCardViewId] = useState<TechniqueId | null>(null);

  const archive = useGameStore((s) => s.archive);
  const storeLocale = useSettingsStore((s) => s.locale);
  const locale = propLocale ?? (typeof window === 'undefined' ? (getActiveLocale() || storeLocale) : storeLocale);
  const unlockedEndingsCount = unlockAllEndings
    ? 10
    : (archive?.completedRuns ?? []).length > 0
      ? new Set((archive?.completedRuns ?? []).map((r) => r.endingId)).size
      : 0;
  const unlockedAchievementsCount = archive?.unlockedAchievements?.length ?? 0;

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setSelectedCardId(null);
      setFullCardViewId(null);
      setIsSidebarCollapsed(true);
    }
  }, [isOpen, initialTab]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && fullCardViewId) {
        e.stopPropagation();
        setFullCardViewId(null);
      }
    };
    if (fullCardViewId) {
      window.addEventListener('keydown', handleKeyDown, true);
      return () => window.removeEventListener('keydown', handleKeyDown, true);
    }
  }, [fullCardViewId]);

  if (!isOpen) return null;

  const allTeknik: TechniqueData[] = [...(teknikJson as TechniqueData[]), ...CLOSING_PHASE_CARDS];
  const allRealWorld: RealWorldTechnique[] = [
    ...(teknikRealitaJson as RealWorldTechnique[]),
    ...FALLACY_REAL_WORLD_ENTRIES,
    ...CLOSING_PHASE_REAL_WORLD_ENTRIES,
    ...SENJA_REAL_WORLD_ENTRIES,
    ...KARSA_REAL_WORLD_ENTRIES,
  ];
  const allCampusEvents = eventJson as unknown as CampusEventData[];
  const allRests = istirahatJson as RestData[];

  const filteredRealWorld = selectedCategory === 'Semua'
    ? allRealWorld
    : allRealWorld.filter((t) => t.category === selectedCategory);

  const currentRealWorldIndex = selectedRealWorldCardId
    ? filteredRealWorld.findIndex((t) => t.id === selectedRealWorldCardId)
    : -1;

  const handleNextRealWorld = () => {
    if (filteredRealWorld.length === 0) return;
    const nextIdx = (currentRealWorldIndex + 1) % filteredRealWorld.length;
    setSelectedRealWorldCardId(filteredRealWorld[nextIdx].id);
  };

  const handlePrevRealWorld = () => {
    if (filteredRealWorld.length === 0) return;
    const prevIdx = (currentRealWorldIndex - 1 + filteredRealWorld.length) % filteredRealWorld.length;
    setSelectedRealWorldCardId(filteredRealWorld[prevIdx].id);
  };

  const ownedDeckCards: TechniqueId[] =
    characterId === 'CHR-14'
      ? [...deck, ...SENJA_NEGATIVE_THOUGHT_IDS.filter((id) => !deck.includes(id))]
      : deck;

  const getCardList = (): TechniqueId[] => {
    switch (activeTab) {
      case 'DRAW':
        return drawPile;
      case 'HAND':
        return hand;
      case 'DISCARD':
        return discardPile;
      case 'EXHAUST':
        return exhaustPile;
      default:
        return ownedDeckCards;
    }
  };

  const currentCards = getCardList();
  const activeDetailCard = selectedCardId
    ? allTeknik.find((t) => t.id === selectedCardId) ?? getFallacyCard(selectedCardId) ?? getClosingPhaseCard(selectedCardId) ?? getSenjaNegativeThoughtCard(selectedCardId) ?? getKarsaSinCard(selectedCardId) ?? null
    : null;

  const realWorldSelectedCard = selectedRealWorldCardId
    ? allRealWorld.find((t) => t.id === selectedRealWorldCardId) ?? null
    : null;

  const getHeaderCategoryTag = () => {
    switch (activeTab) {
      case 'REST_CATALOG':
        return locale === 'id' ? 'ENSIKLOPEDIA REHAT & PEMULIHAN' : locale === 'zh' ? '休息与恢复百科' : locale === 'ja' ? '休息＆回復百科' : locale === 'es-MX' ? 'ENCICLOPEDIA DE DESCANSO Y RECUPERACIÓN' : 'REST & RECHARGE COMPENDIUM';
      case 'EVENT_CATALOG':
        return locale === 'id' ? 'KOMPENDIUM DILEMA KAMPUS' : locale === 'zh' ? '校园两难总编' : locale === 'ja' ? '学内ジレンマ・コンペンディウム' : locale === 'es-MX' ? 'COMPENDIO DE DILEMAS DEL CAMPUS' : 'CAMPUS DILEMMAS COMPENDIUM';
      case 'REAL_WORLD':
        return locale === 'id' ? 'STUDI LITERATUR & SAINS PSIKOLOGI' : locale === 'zh' ? '文献研究与心理科学' : locale === 'ja' ? '文献研究＆心理科学' : locale === 'es-MX' ? 'ESTUDIO DE LITERATURA Y CIENCIA' : 'LITERATURE STUDY & PSYCH SCIENCE';
      case 'CATALOG':
        return locale === 'id' ? 'ARSIP LENGKAP KARTU TEKNIK' : locale === 'zh' ? '学习技巧卡全档案' : locale === 'ja' ? '学習テクニック全カード記録' : locale === 'es-MX' ? 'ARCHIVO COMPLETO DE TÉCNICAS' : 'STUDY TECHNIQUE ARCHIVES';
      case 'ENDING_CATALOG':
        return locale === 'id' ? 'ENSIKLOPEDIA 10 ENDING MAHASISWA' : locale === 'zh' ? '十大学期结局百科' : locale === 'ja' ? '学期10大エンディング百科' : locale === 'es-MX' ? 'ENCICLOPEDIA DE 10 FINALES' : 'ALL 10 SEMESTER ENDINGS';
      case 'ACHIEVEMENT_CATALOG':
        return locale === 'id' ? 'PIAGAM PRESTASI & PENGHARGAAN MAHASISWA' : locale === 'zh' ? '学生成就与荣誉展厅' : locale === 'ja' ? '学生実績＆栄誉殿堂' : locale === 'es-MX' ? 'REGISTRO DE LOGROS ACADÉMICOS' : 'HALL OF ACHIEVEMENTS';
      default:
        return locale === 'id' ? 'DEK BELAJAR AKTIF PEMAIN' : locale === 'zh' ? '当前有效研习卡组' : locale === 'ja' ? '現在の学習デッキ' : locale === 'es-MX' ? 'MAZO DE ESTUDIO ACTIVO' : 'ACTIVE STUDY DECK';
    }
  };

  const getHeaderTitle = () => {
    switch (activeTab) {
      case 'REST_CATALOG':
        return locale === 'id'
          ? `Katalog Ragam Istirahat (${allRests.length} Opsi & Efek Vitalitas)`
          : locale === 'zh'
          ? `休息方式目录 (${allRests.length} 个选项及恢复效果)`
          : locale === 'ja'
          ? `休息カタログ (${allRests.length} 種の選択肢＆回復効果)`
          : locale === 'es-MX'
          ? `Catálogo de Descanso (${allRests.length} Opciones y Efectos)`
          : `Rest & Chill Compendium (${allRests.length} Options & Vitals)`;
      case 'EVENT_CATALOG':
        return locale === 'id'
          ? `Katalog Dilema Event Kampus (${allCampusEvents.length} Event & Pilihan A vs B)`
          : locale === 'zh'
          ? `校园事件两难目录 (${allCampusEvents.length} 个事件与 A/B 抉择)`
          : locale === 'ja'
          ? `学内イベント・ジレンマ (${allCampusEvents.length} 事件＆A/B選択)`
          : locale === 'es-MX'
          ? `Catálogo de Dilemas del Campus (${allCampusEvents.length} Eventos y Decisiones A vs B)`
          : `Campus Dilemmas Catalog (${allCampusEvents.length} Events & A vs B Choices)`;
      case 'REAL_WORLD':
        return locale === 'id' ? 'Ensiklopedia Teknik Belajar' : locale === 'zh' ? '学习技巧百科' : locale === 'ja' ? '学習テクニック百科' : locale === 'es-MX' ? 'Enciclopedia de Técnicas de Estudio' : 'Evidence-Based Study Strategies';
      case 'CATALOG':
        return locale === 'id' ? 'Galeri Kartu' : locale === 'zh' ? '卡牌全集' : locale === 'ja' ? 'カード全集' : locale === 'es-MX' ? 'Galería de Cartas' : 'Card Compendium';
      case 'ENDING_CATALOG':
        return locale === 'id'
          ? `Galeri 10 Ending Semester (${unlockedEndingsCount}/10 Terbuka)`
          : locale === 'zh'
          ? `十大学期结局图鉴 (已解锁 ${unlockedEndingsCount}/10)`
          : locale === 'ja'
          ? `学期10大エンディング図鑑 (${unlockedEndingsCount}/10 解放済)`
          : locale === 'es-MX'
          ? `Galería de 10 Finales (${unlockedEndingsCount}/10 Desbloqueados)`
          : `All 10 Semester Endings (${unlockedEndingsCount}/10 Unlocked)`;
      case 'ACHIEVEMENT_CATALOG':
        return locale === 'id'
          ? `Piagam Prestasi Mahasiswa (${unlockedAchievementsCount}/158 Terbuka)`
          : locale === 'zh'
          ? `学生荣誉成就奖章 (已解锁 ${unlockedAchievementsCount}/158)`
          : locale === 'ja'
          ? `学生実績アチーブメント (${unlockedAchievementsCount}/158 解放済)`
          : locale === 'es-MX'
          ? `Registro de Logros Académicos (${unlockedAchievementsCount}/158 Desbloqueados)`
          : `Student Hall of Fame (${unlockedAchievementsCount}/158 Unlocked)`;
      default:
        return locale === 'id'
          ? `Daftar Catatan Belajar (${ownedDeckCards.length} Kartu Aktif)`
          : locale === 'zh'
          ? `研习笔记清单 (${ownedDeckCards.length} 张活动卡)`
          : locale === 'ja'
          ? `学習ノートリスト (${ownedDeckCards.length} 枚の活動中カード)`
          : locale === 'es-MX'
          ? `Lista de Apuntes de Estudio (${ownedDeckCards.length} Cartas Activas)`
          : `Active Study Notebook (${ownedDeckCards.length} Cards in Play)`;
    }
  };

  const showActiveDeckTabs = ownedDeckCards.length > 0;
  const isDeckActive = ['ALL', 'DRAW', 'HAND', 'DISCARD', 'EXHAUST'].includes(activeTab);

  const bookmarkItems = [
    ...(showActiveDeckTabs
      ? [
          {
            id: 'ALL' as TabType,
            title: t('deckViewer.tabAll', undefined, locale),
            subtitle: `${ownedDeckCards.length} ${t('common.deck', undefined, locale)}`,
            count: ownedDeckCards.length,
            isActive: isDeckActive,
            bg: 'bg-[#9A3412]',
            hoverBg: 'hover:bg-[#7C2D12]',
            border: 'border-[#7C2D12]',
            badgeBg: 'bg-[#7C2D12]',
            icon: Layers,
          },
        ]
      : []),
    {
      id: 'CATALOG' as TabType,
      title: t('deckViewer.tabCatalog', undefined, locale),
      subtitle: t('mainMenu.galleryTitle', undefined, locale),
      count: allTeknik.length,
      isActive: activeTab === 'CATALOG',
      bg: 'bg-[#2D6A4F]',
      hoverBg: 'hover:bg-[#1B4332]',
      border: 'border-[#1B4332]',
      badgeBg: 'bg-[#1B4332]',
      icon: Sparkles,
    },
    {
      id: 'REST_CATALOG' as TabType,
      title: t('deckViewer.tabRest', undefined, locale),
      subtitle: t('hud.quickRestBtn', undefined, locale),
      count: allRests.length,
      isActive: activeTab === 'REST_CATALOG',
      bg: 'bg-[#B45309]',
      hoverBg: 'hover:bg-[#92400E]',
      border: 'border-[#92400E]',
      badgeBg: 'bg-[#92400E]',
      icon: Coffee,
    },
    {
      id: 'EVENT_CATALOG' as TabType,
      title: t('deckViewer.tabEvent', undefined, locale),
      subtitle: locale === 'zh' ? '校园两难' : locale === 'ja' ? '学内ジレンマ' : locale === 'es-MX' ? 'Dilemas del Campus' : (locale === 'en' || locale === 'en-slang') ? 'A vs B Dilemmas' : 'Dilema Kampus',
      count: allCampusEvents.length,
      isActive: activeTab === 'EVENT_CATALOG',
      bg: 'bg-[#6B21A8]',
      hoverBg: 'hover:bg-[#581C87]',
      border: 'border-[#581C87]',
      badgeBg: 'bg-[#581C87]',
      icon: Landmark,
    },
    ...(allowRealWorldCatalog
      ? [
          {
            id: 'REAL_WORLD' as TabType,
            title: t('deckViewer.tabRealWorld', undefined, locale),
            subtitle: 'Evidence & Research',
            count: allRealWorld.length,
            isActive: activeTab === 'REAL_WORLD',
            bg: 'bg-[#1D4ED8]',
            hoverBg: 'hover:bg-[#1E3A8A]',
            border: 'border-[#1E3A8A]',
            badgeBg: 'bg-[#1E3A8A]',
            icon: BookOpen,
          },
        ]
      : []),
    {
      id: 'ENDING_CATALOG' as TabType,
      title: t('deckViewer.tabEnding', undefined, locale),
      subtitle: t('mainMenu.gallerySub', undefined, locale),
      count: `${unlockedEndingsCount}/10`,
      isActive: activeTab === 'ENDING_CATALOG',
      bg: 'bg-[#C2410C]',
      hoverBg: 'hover:bg-[#9A3412]',
      border: 'border-[#9A3412]',
      badgeBg: 'bg-[#9A3412]',
      icon: Trophy,
    },
    {
      id: 'ACHIEVEMENT_CATALOG' as TabType,
      title: t('deckViewer.tabAchievement', undefined, locale),
      subtitle: t('mainMenu.bulletinSub', undefined, locale),
      count: `${unlockedAchievementsCount}/158`,
      isActive: activeTab === 'ACHIEVEMENT_CATALOG',
      bg: 'bg-[#4338CA]',
      hoverBg: 'hover:bg-[#3730A3]',
      border: 'border-[#3730A3]',
      badgeBg: 'bg-[#3730A3]',
      icon: Award,
    },
  ];

  return (
    <ModalBackdrop zIndex="z-[120]" onClose={onClose}>
      <div className="relative w-[1240px] max-w-[90%] h-[880px] max-h-[920px] select-none ml-14">
        {/* Outward Colorful Bookmark Tabs & Slide-Out Sidebar (Mencuat Keluar & Keluar ke Samping, Tidak Mengambil Spot di Dalam Kotak) */}
        <aside
          aria-label={t('deckViewer.openBookmark', undefined, locale)}
          className="absolute right-full top-7 -mr-1 z-10 flex flex-col items-end gap-2.5"
        >
          {/* Toggle Handle Bookmark (Bentuk Tab Klem Sekat Pembatas) */}
          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            title={isSidebarCollapsed ? t('deckViewer.openBookmark', undefined, locale) : t('deckViewer.closeBookmark', undefined, locale)}
            style={{
              clipPath: 'polygon(14px 0%, 100% 0%, 100% 100%, 14px 100%, 0% 50%)',
              filter: 'drop-shadow(-3px 3px 0px rgba(36, 23, 17, 0.4))',
            }}
            className="flat-sheen pl-4 pr-3.5 py-1.5 bg-[#3D2614] hover:bg-[#5C3D28] text-[#FAF6EE] flex items-center gap-1.5 text-xs font-black tracking-wider uppercase cursor-pointer transition-all select-none"
          >
            <Bookmark size={14} className="text-[#F59E0B] fill-[#F59E0B]" />
            {!isSidebarCollapsed && <span>{t('deckViewer.closeBookmark', undefined, locale)}</span>}
            {isSidebarCollapsed ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
          </button>

          {/* Colorful Physical Bookmark Strips (Siluet Pita Pembatas Panah Chevron Fisik dengan Jahitan & Keling Kuningan) */}
          {bookmarkItems.map((bm) => {
            const IconComp = bm.icon;
            const expandedWidth = 296;
            const collapsedWidth = bm.isActive ? 104 : 96;

            return (
              <motion.button
                key={bm.id}
                type="button"
                initial={false}
                animate={{
                  width: isSidebarCollapsed ? collapsedWidth : expandedWidth,
                  x: bm.isActive ? -8 : 0,
                }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => {
                  if (isSidebarCollapsed) {
                    setIsSidebarCollapsed(false);
                    setActiveTab(bm.id);
                    setSelectedCardId(null);
                  } else if (bm.isActive) {
                    setIsSidebarCollapsed(true);
                  } else {
                    setActiveTab(bm.id);
                    setSelectedCardId(null);
                  }
                }}
                title={`${bm.title} (${bm.count})`}
                style={{
                  clipPath: 'polygon(24px 0%, 100% 0%, 100% 100%, 24px 100%, 0% 50%)',
                  filter: 'drop-shadow(-4px 4px 0px rgba(36, 23, 17, 0.45))',
                }}
                className={`flat-sheen relative ${bm.bg} ${bm.hoverBg} text-[#FAF6EE] py-3 pl-3 pr-4 flex items-center justify-between gap-2.5 cursor-pointer overflow-hidden text-left transition-colors select-none ${
                  bm.isActive ? 'brightness-110' : 'opacity-95 hover:opacity-100'
                }`}
              >
                {/* Stitched Seam Detail (Garis Jahitan Benang Putih-Krem Sepanjang Tepi Atas & Bawah Pita) */}
                <div className="absolute inset-y-1 left-7 right-0 border-y border-dashed border-white/30 pointer-events-none" />

                {/* Left Tip Geometry: Brass Eyelet Ring inside Chevron Head + Category Icon */}
                <div className="flex items-center gap-2.5 min-w-0 pl-3.5 relative z-10">
                  {/* Brass Eyelet Ring (Mata Ayam / Cincin Keling Kuningan di Ujung Pita) */}
                  <div
                    className="w-4 h-4 rounded-full bg-[#E5C158] border-2 border-[#5C3D24] shadow-inner flex items-center justify-center shrink-0"
                    title={t('deckViewer.ribbonRing', undefined, locale)}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-[#241711] shadow-xs" />
                  </div>

                  {/* Icon Badge */}
                  <div className={`p-1.5 rounded-xl shrink-0 ${bm.badgeBg} text-[#FAF6EE] border border-white/25 shadow-xs`}>
                    <IconComp size={18} />
                  </div>

                  {!isSidebarCollapsed && (
                    <div className="min-w-0 pr-1">
                      <div className="text-sm font-black leading-tight truncate text-[#FAF6EE]">
                        {bm.title}
                      </div>
                      <div className="text-xs font-bold text-[#FAF6EE]/80 truncate mt-0.5">
                        {bm.subtitle}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Side: Count Pill */}
                {!isSidebarCollapsed && (
                  <span className={`text-xs font-black px-2 py-0.5 rounded-full shrink-0 ${bm.badgeBg} text-[#FAF6EE] border border-white/25 shadow-xs relative z-10`}>
                    {bm.count}
                  </span>
                )}

                {/* Active Bookmark Pinned Paperclip on Top Right (Klip Kertas Penanda Aktif) */}
                {bm.isActive && (
                  <div className="absolute top-1 right-2 pointer-events-none opacity-90 z-20">
                    <Paperclip size={15} className="text-[#FDE68A] rotate-45 drop-shadow-xs" />
                  </div>
                )}
              </motion.button>
            );
          })}
        </aside>

        {/* Main Clean Notebook Box (100% Dedicated to Main Component) */}
        <div className="relative z-20 w-full h-full bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-7 flex flex-col gap-4 shadow-xl">
          {/* Header (Clean without Sekat Button) */}
          <div className="flex items-center justify-between border-b-2 border-[#EADBCE] pb-4 shrink-0">
            <div className="flex items-center gap-3">
              {activeTab === 'ENDING_CATALOG' ? (
                <Trophy size={26} className="text-[#C2410C]" />
              ) : activeTab === 'ACHIEVEMENT_CATALOG' ? (
                <Award size={26} className="text-[#4338CA]" />
              ) : activeTab === 'REST_CATALOG' ? (
                <Coffee size={26} className="text-[#B45309]" />
              ) : activeTab === 'EVENT_CATALOG' ? (
                <Landmark size={26} className="text-[#6B21A8]" />
              ) : activeTab === 'REAL_WORLD' ? (
                <BookOpen size={26} className="text-[#1D4ED8]" />
              ) : activeTab === 'CATALOG' ? (
                <Sparkles size={26} className="text-[#2D6A4F]" />
              ) : (
                <Layers size={26} className="text-[#5C3D28]" />
              )}
              <div>
                <span className="text-xs font-black text-[#8C6D53] tracking-wider uppercase">
                  {getHeaderCategoryTag()}
                </span>
                <h2 className="text-3xl font-black text-[#3D2614] mt-0.5">
                  {getHeaderTitle()}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border border-[#D4C3A3] text-[#3D2614] cursor-pointer transition-colors flat-sheen"
            >
              <X size={20} />
            </button>
          </div>

          {/* Body Container: 100% Full Width Main Content Area */}
          <div className="flex-1 flex min-h-0 overflow-hidden relative">
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
              {/* Tab Content Display */}
              {activeTab === 'REST_CATALOG' ? (
                <RestCatalogView />
              ) : activeTab === 'EVENT_CATALOG' ? (
                <CampusEventCatalogView />
              ) : activeTab === 'CATALOG' ? (
                <TechniqueCatalogView
                  onOpenRealWorld={(id) => {
                    setActiveTab('REAL_WORLD');
                    setSelectedRealWorldCardId(id);
                  }}
                  onViewCardImage={(id) => setFullCardViewId(id)}
                />
              ) : activeTab === 'ENDING_CATALOG' ? (
                <EndingCatalogView unlockAll={unlockAllEndings} />
              ) : activeTab === 'ACHIEVEMENT_CATALOG' ? (
                <AchievementGalleryView />
              ) : activeTab === 'REAL_WORLD' ? (
                /* REAL_WORLD Tab View */
                <div className="flex-1 overflow-hidden flex flex-col gap-3.5">
                  {/* Category Filter Chips */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 shrink-0">
                    <span className="text-sm font-black text-[#8C6D53] uppercase tracking-wider mr-1">
                      {t('deckViewer.categoryLabel', undefined, locale)}
                    </span>
                    {(['Semua', 'Manajemen Waktu', 'Metode Belajar Kognitif', 'Regulasi Diri & Psikologi', 'Strategi Eksekusi & Fokus', 'Kesehatan & Pemulihan'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`flat-sheen shrink-0 px-3.5 py-1.5 rounded-lg text-sm font-black tracking-wide transition-colors cursor-pointer whitespace-nowrap border ${
                          selectedCategory === cat
                            ? 'bg-[#3D2614] text-[#FAF6EE] border-[#8C6D53]'
                            : 'bg-[#FAF6EE] text-[#6F5643] border-[#D4C3A3] hover:border-[#8C6D53] hover:text-[#3D2614]'
                        }`}
                      >
                        {tCardCategory(cat, locale)} {cat === 'Semua' ? `(${allRealWorld.length})` : ''}
                      </button>
                    ))}
                  </div>

                  {/* Real World Cards Grid */}
                  <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-5 gap-4 h-full max-h-[640px] content-start auto-rows-max">
                    {filteredRealWorld.map((rawItem) => {
                      const item = localizeRealWorldTechnique(rawItem, locale);
                      const cardImg = getCardAsset(item.id);
                      const fallacyCard = getFallacyCard(item.id) ?? getSenjaNegativeThoughtCard(item.id);
                      const closingCard = getClosingPhaseCard(item.id);
                      const rawCardData = allTeknik.find((t) => t.id === item.id) ?? fallacyCard ?? closingCard;
                      const cardData = rawCardData ? localizeTechnique(rawCardData, locale) : undefined;

                      return (
                        <div
                          key={item.id}
                          data-card-asset={cardImg}
                          onClick={() => setSelectedRealWorldCardId(item.id)}
                          className="group bg-[#FAF6EE] border-2 border-[#D4C3A3] hover:border-[#8C6D53] rounded-2xl p-3.5 flex flex-col transition-colors cursor-pointer shadow-xs hover:bg-[#F5EFE6] h-fit"
                        >
                          <div>
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                setFullCardViewId(item.id);
                              }}
                              title={t('deckViewer.zoomCardTooltip', undefined, locale)}
                              className="w-full aspect-[3/4] rounded-xl overflow-hidden mb-2.5 shadow-xs bg-[#EADBCE] relative border border-[#D4C3A3] cursor-zoom-in group flex items-center justify-center"
                            >
                              {cardData ? (
                                <div className="pointer-events-none flex items-center justify-center w-full h-full">
                                  <FigmaCardView
                                    card={cardData}
                                    width={158}
                                  />
                                </div>
                              ) : (
                                <img
                                  src={cardImg}
                                  alt={item.name}
                                  className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                                />
                              )}
                              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                                <span className="p-1.5 rounded-full bg-black/60 text-white shadow-sm">
                                  <Maximize2 size={16} />
                                </span>
                              </div>
                            </div>

                            <h4 className="font-black text-[#3D2614] text-base leading-snug line-clamp-1 group-hover:text-[#5C3D28] transition-colors">
                              {cleanCardName(item.name)}
                            </h4>

                            <div className="flex items-center gap-1.5 text-xs text-[#6F5643] font-bold mt-1 truncate">
                              <User size={13} className="text-[#8C6D53] shrink-0" />
                              <span className="truncate">{item.creator}</span>
                            </div>
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-[#EADBCE] flex items-center justify-between text-xs text-[#5C3D28] font-black">
                            <span className="truncate max-w-[140px]">{tCardCategory(item.category, locale)}</span>
                            <ArrowUpRight size={15} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Active Run Player Deck View */
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                  {/* Horizontal Sub-Filter Tabs (5 tabs, shrink-0, zero clipping, 1 row) */}
                  <div className="flex items-center gap-2 border-b-2 border-[#EADBCE] pb-3 mb-3 overflow-x-auto shrink-0">
                    {[
                      { id: 'ALL' as TabType, label: `${t('deckViewer.tabAll', undefined, locale)} (${ownedDeckCards.length})` },
                      { id: 'DRAW' as TabType, label: `${t('deckViewer.tabDraw', undefined, locale)} (${drawPile.length})` },
                      { id: 'HAND' as TabType, label: `${t('deckViewer.tabHand', undefined, locale)} (${hand.length})` },
                      { id: 'DISCARD' as TabType, label: `${t('deckViewer.tabDiscard', undefined, locale)} (${discardPile.length})` },
                      { id: 'EXHAUST' as TabType, label: `${t('deckViewer.tabExhaust', undefined, locale)} (${exhaustPile.length})` },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setSelectedCardId(null);
                        }}
                        className={`flat-sheen shrink-0 px-4 py-2 rounded-xl text-sm font-black transition-colors cursor-pointer whitespace-nowrap border ${
                          activeTab === tab.id
                            ? 'bg-[#3D2614] text-[#FAF6EE] border-[#8C6D53]'
                            : 'bg-[#F5EFE6] text-[#6F5643] hover:text-[#3D2614] border-[#D4C3A3]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Cards Grid & Inspector Sheet */}
                  <div className="flex-1 overflow-hidden flex gap-5">
                    {/* Cards Grid */}
                    <div className={`flex-1 overflow-y-auto pr-2 grid gap-4 content-start auto-rows-max h-full max-h-[640px] ${
                      activeDetailCard ? 'grid-cols-4' : 'grid-cols-5'
                    }`}>
                      {currentCards.length === 0 ? (
                        <div className="col-span-full p-12 text-center text-base font-semibold text-[#8C6D53] bg-[#F5EFE6] rounded-2xl border border-[#D4C3A3]">
                          {t('deckViewer.emptySection', undefined, locale)}
                        </div>
                      ) : (
                        currentCards.map((cardId, index) => {
                          const rawCard = allTeknik.find((t) => t.id === cardId) ?? getFallacyCard(cardId) ?? getClosingPhaseCard(cardId) ?? getSenjaNegativeThoughtCard(cardId);
                          if (!rawCard) return null;
                          const card = localizeTechnique(rawCard, locale);
                          const isPureFallacy = isFallacyCard(card.id);
                          const isNegThought = isSenjaNegativeThoughtCard(card.id);
                          const cardImg = getCardAsset(card.id);
                          const isSelected = selectedCardId === card.id;

                          return (
                            <div
                              key={`${cardId}-${index}`}
                              data-card-asset={cardImg}
                              onClick={() => setSelectedCardId(card.id)}
                              className={`border-2 rounded-2xl p-3 flex flex-col transition-colors cursor-pointer shadow-xs h-fit ${
                                isSelected
                                  ? 'border-[#8C6D53] bg-[#EADBCE]'
                                  : 'border-[#D4C3A3] bg-[#FAF6EE] hover:bg-[#F5EFE6]'
                              }`}
                            >
                              <div
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedCardId(card.id);
                                  setFullCardViewId(card.id);
                                }}
                                title={t('deckViewer.zoomCardTooltip', undefined, locale)}
                                className="w-full aspect-[3/4] rounded-xl overflow-hidden mb-2.5 shadow-xs bg-[#EADBCE] border border-[#D4C3A3] cursor-zoom-in group relative flex items-center justify-center"
                              >
                                <div className="pointer-events-none flex items-center justify-center w-full h-full">
                                  <FigmaCardView
                                    card={card}
                                    width={158}
                                  />
                                </div>
                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                                  <span className="p-1.5 rounded-full bg-black/60 text-white shadow-sm">
                                    <Maximize2 size={16} />
                                  </span>
                                </div>
                              </div>

                              <h4 className="font-black text-[#3D2614] text-base truncate">
                                {card.name}
                              </h4>
                              <div className="flex justify-between items-center text-xs font-black mt-2 pt-2 border-t border-[#D4C3A3]/60 gap-1">
                                {isNegThought ? (
                                  <span className="text-stone-700 font-black truncate">{t('senja.passiveThoughtSub', undefined, locale)}</span>
                                ) : isPureFallacy ? (
                                  <span className="text-[#991B1B] font-black truncate">{t('deckViewer.passiveInHand', undefined, locale)}</span>
                                ) : (
                                  <span className="flex items-center gap-1 text-[#1D4ED8] shrink-0">
                                    <Zap size={13} /> {card.energy} {t('common.energy', undefined, locale)}
                                  </span>
                                )}
                                <span
                                  className={`text-xs font-black px-2 py-0.5 rounded border shrink-0 ${
                                    isNegThought
                                      ? 'bg-stone-200 text-stone-900 border-stone-600'
                                      : isPureFallacy
                                      ? 'bg-red-50 text-red-900 border-red-200'
                                      : getCardTierBadgeStyle(getCardTier(card.rarity))
                                  }`}
                                >
                                  {isNegThought
                                    ? t('senja.negThoughtBadge', undefined, locale)
                                    : isPureFallacy
                                    ? t('cardInspector.fallacyBadge', undefined, locale)
                                    : tTier(getCardTier(card.rarity), locale)}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Sidebar Detail Card Info (When Selected or Default) */}
                    {activeDetailCard && (() => {
                      const detailCard = localizeTechnique(activeDetailCard, locale);
                      const isDetailNeg = isSenjaNegativeThoughtCard(detailCard.id);
                      const isDetailFallacy = isFallacyCard(detailCard.id);
                      return (
                      <div className="w-80 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col justify-between overflow-y-auto h-full max-h-[640px] shadow-xs shrink-0">
                        <div className="space-y-3">
                          <div
                            onClick={() => setFullCardViewId(detailCard.id)}
                            title={t('deckViewer.zoomCardTooltip', undefined, locale)}
                            className="w-36 aspect-[3/4] mx-auto rounded-xl overflow-hidden shadow-xs border-2 border-[#D4C3A3] cursor-zoom-in group relative hover:border-[#8C6D53] transition-all flex items-center justify-center"
                          >
                            <div className="pointer-events-none flex items-center justify-center w-full h-full">
                              <FigmaCardView
                                card={detailCard}
                                width={142}
                              />
                            </div>
                            <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-black pointer-events-none">
                              <Maximize2 size={16} />
                              <span>{t('catalog.fullZoom', undefined, locale)}</span>
                            </div>
                          </div>

                          <div className="text-center">
                            <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider block">
                              {isDetailNeg
                                ? t('senja.negThoughtBadge', undefined, locale)
                                : isDetailFallacy
                                ? t('deckViewer.fallacyPassive', undefined, locale)
                                : `${t('catalog.timeReq', undefined, locale)}: ${detailCard.timeRequirement === 'Bebas' ? t('common.all', undefined, locale) : `${t('common.phase', undefined, locale)} ${tPhase(detailCard.timeRequirement, locale)}`}`}
                            </span>
                            <h3 className="font-black text-xl text-[#3D2614] mt-0.5">
                              {cleanCardName(detailCard.name)}
                            </h3>
                          </div>

                          {isDetailNeg ? (
                            <div className="p-3 bg-stone-200 rounded-xl border border-stone-500 text-sm font-bold text-stone-900">
                              "{detailCard.description}"
                            </div>
                          ) : isDetailFallacy ? (
                            <div className="p-3 bg-[#FEF2F2] rounded-xl border border-[#FCA5A5] text-sm font-bold text-[#991B1B]">
                              "{detailCard.description}"
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2 text-sm font-black p-3 bg-[#FAF6EE] rounded-xl border border-[#D4C3A3]">
                              <span className="text-[#1D4ED8]">⚡ {t('common.energy', undefined, locale)}: {detailCard.energy}</span>
                              <span className="text-[#B45309]">★ {tTier(getCardTier(detailCard.rarity), locale)}</span>
                              <span className="text-[#D97706]">📈 {t('common.progress', undefined, locale)}: +{detailCard.progress}</span>
                              <span className="text-[#2D6A4F]">📖 {t('common.understanding', undefined, locale)}: +{detailCard.understanding}</span>
                            </div>
                          )}

                          {detailCard.specialEffect && detailCard.specialEffect !== 'Tidak Ada' ? (
                            <div className="p-3.5 bg-[#EFE6D8] border border-[#C5B294] rounded-xl shadow-xs">
                              <div className="flex items-center gap-1.5 text-[#5C3D28] text-xs font-black uppercase mb-1">
                                <Sparkles size={15} className="text-[#B45309]" />
                                <span>
                                  {isDetailNeg
                                    ? t('senja.negThoughtBadge', undefined, locale)
                                    : isDetailFallacy
                                    ? t('deckViewer.passiveImpact', undefined, locale)
                                    : t('cardInspector.specialEffectTitle', undefined, locale)}
                                </span>
                              </div>
                              <p className="text-sm text-[#3D2614] leading-relaxed font-semibold whitespace-pre-line">
                                {detailCard.specialEffect}
                              </p>
                            </div>
                          ) : (
                            <p className="text-sm text-[#6F5643] italic bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D4C3A3]">
                              {t('cardInspector.noSpecialEffect', undefined, locale)}
                            </p>
                          )}
                        </div>

                        <div className="pt-2.5 text-center text-sm text-[#8C6D53] border-t-2 border-[#EADBCE] mt-3 font-semibold">
                          {t('deckViewer.clickCardHint', undefined, locale)}
                        </div>
                      </div>
                    );})()}
                  </div>
                </div>
              )}
            </main>
          </div>
        </div>
      </div>

      {/* Pop-up Detail Modal Terpusat untuk Teori Sains & Realita */}
      <RealWorldDetailModal
        isOpen={Boolean(realWorldSelectedCard)}
        onClose={() => setSelectedRealWorldCardId(null)}
        technique={realWorldSelectedCard}
        onNext={handleNextRealWorld}
        onPrev={handlePrevRealWorld}
        currentIndex={currentRealWorldIndex}
        totalCount={filteredRealWorld.length}
      />

      {/* Pop-up Full Card Image Viewer (Tanpa Frame, High-Res Card Image Full) */}
      <AnimatePresence>
        {fullCardViewId && (
          <div
            className="fixed inset-0 z-[150] flex flex-col items-center justify-center bg-black/80 select-none p-4"
            onClick={() => setFullCardViewId(null)}
          >
            <motion.div
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="relative flex flex-col items-center max-h-[960px] max-w-[96%]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Floating Close Button Top Right */}
              <button
                type="button"
                onClick={() => setFullCardViewId(null)}
                title={t('common.close', undefined, locale)}
                className="absolute -top-12 right-0 p-2 rounded-full bg-black/70 hover:bg-black/90 text-white/90 hover:text-white border border-white/20 transition-all cursor-pointer hover:scale-110 active:scale-95 shadow-lg"
              >
                <X size={22} />
              </button>

              {/* Full FigmaCardView for all cards */}
              {(() => {
                const zoomCard = allTeknik.find((t) => t.id === fullCardViewId) ?? getFallacyCard(fullCardViewId) ?? getClosingPhaseCard(fullCardViewId) ?? getSenjaNegativeThoughtCard(fullCardViewId) ?? getKarsaSinCard(fullCardViewId);
                if (zoomCard) {
                  return (
                    <div
                      onClick={() => setFullCardViewId(null)}
                      title={t('deckViewer.closeEscHint', undefined, locale)}
                      className="cursor-zoom-out select-none flex items-center justify-center"
                    >
                      <FigmaCardView
                        card={localizeTechnique(zoomCard, locale)}
                        width={560}
                      />
                    </div>
                  );
                }
                return (
                  <img
                    src={getCardAsset(fullCardViewId)}
                    alt={fullCardViewId}
                    onClick={() => setFullCardViewId(null)}
                    title={t('deckViewer.closeEscHint', undefined, locale)}
                    className="h-[780px] max-h-[840px] w-auto aspect-[3/4] object-contain rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.7)] cursor-zoom-out select-none transition-transform hover:scale-[1.01]"
                  />
                );
              })()}

              {/* Minimal Hint Underneath */}
              <span className="mt-3 text-xs font-bold text-white/85 tracking-wide bg-black/60 px-3.5 py-1 rounded-full border border-white/15 shadow-sm">
                {t('deckViewer.closeEscHint', undefined, locale)}
              </span>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ModalBackdrop>
  );
};
