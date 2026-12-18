// src/components/TechniqueCatalogView.tsx - Collector Card Binder Album & Interactive Spotlight Inspector
import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap, Sparkles, BookOpen, User, ArrowUpRight, Filter,
  ShieldAlert, Maximize2, AlertTriangle, X,
  ChevronLeft, ChevronRight, Clock, Heart, Layers,
} from 'lucide-react';
import { soundManager } from './AudioPlayer';
import { getCardAsset } from '../data/assetMap';
import { CLOSING_PHASE_CARDS, CLOSING_PHASE_REAL_WORLD_ENTRIES } from '../data/closingPhaseCards';
import { FALLACY_CARDS, FALLACY_REAL_WORLD_ENTRIES, isFallacyCard } from '../data/fallacyCards';
import { SENJA_NEGATIVE_THOUGHT_CARDS, SENJA_REAL_WORLD_ENTRIES, isSenjaNegativeThoughtCard } from '../data/senjaCards';
import { KARSA_SEVEN_SINS_CARDS, KARSA_REAL_WORLD_ENTRIES, isKarsaSinCard } from '../data/karsaCards';
import { EXCLUSIVE_TECHNIQUE_IDS, getCardTier, getCardTierBadgeStyle } from '../engine/deck';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tTier, tPhase, localizeTechnique, localizeRealWorldTechnique, cleanCardName } from '../engine/i18n';
import teknikJson from '../data/teknik.json';
import teknikRealitaJson from '../data/teknik_realita.json';
import type { CardTier, TechniqueData, TechniqueId, RealWorldTechnique } from '../data/types';

export interface TechniqueCatalogViewProps {
  onOpenRealWorld?: (techniqueId: TechniqueId) => void;
  onViewCardImage?: (techniqueId: TechniqueId) => void;
}

export type TechniqueKindFilter = 'ALL' | 'REAL_WORLD' | 'FICTIONAL' | 'FALLACY';

export const TechniqueCatalogView: React.FC<TechniqueCatalogViewProps> = ({
  onOpenRealWorld,
  onViewCardImage,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const allTeknik = useMemo(() => [...(teknikJson as TechniqueData[]), ...CLOSING_PHASE_CARDS], []);
  const allCatalogCards: TechniqueData[] = useMemo(
    () => [...allTeknik, ...FALLACY_CARDS, ...SENJA_NEGATIVE_THOUGHT_CARDS, ...KARSA_SEVEN_SINS_CARDS],
    [allTeknik]
  );
  const allRealWorld: RealWorldTechnique[] = useMemo(
    () => [
      ...(teknikRealitaJson as RealWorldTechnique[]),
      ...FALLACY_REAL_WORLD_ENTRIES,
      ...CLOSING_PHASE_REAL_WORLD_ENTRIES,
      ...SENJA_REAL_WORLD_ENTRIES,
      ...KARSA_REAL_WORLD_ENTRIES,
    ],
    []
  );

  const [kindFilter, setKindFilter] = useState<TechniqueKindFilter>('ALL');
  const [tierFilter, setTierFilter] = useState<CardTier | 'ALL'>('ALL');
  const [inspectedCardId, setInspectedCardId] = useState<TechniqueId | null>(null);

  const isFictionalCard = (id: TechniqueId): boolean => {
    return EXCLUSIVE_TECHNIQUE_IDS.includes(id) || isKarsaSinCard(id);
  };

  const matchesTier = (card: TechniqueData): boolean => {
    if (tierFilter !== 'ALL') {
      if (isFallacyCard(card.id) || isSenjaNegativeThoughtCard(card.id)) return false;
      if (getCardTier(card.rarity) !== tierFilter) return false;
    }
    return true;
  };

  const realWorldCards = useMemo(
    () => allTeknik.filter((t) => !isFictionalCard(t.id) && matchesTier(t)),
    [allTeknik, tierFilter]
  );
  const fictionalCards = useMemo(
    () => [...allTeknik, ...KARSA_SEVEN_SINS_CARDS].filter((t) => isFictionalCard(t.id) && matchesTier(t)),
    [allTeknik, tierFilter]
  );
  const fallacyCards = useMemo(
    () => [...FALLACY_CARDS, ...SENJA_NEGATIVE_THOUGHT_CARDS].filter((t) => matchesTier(t)),
    [tierFilter]
  );

  // Flat list of currently visible cards for Prev/Next navigation inside the Spotlight Inspector
  const visibleSequence = useMemo((): TechniqueData[] => {
    if (kindFilter === 'REAL_WORLD') return realWorldCards;
    if (kindFilter === 'FICTIONAL') return fictionalCards;
    if (kindFilter === 'FALLACY') return fallacyCards;
    return [...realWorldCards, ...fictionalCards, ...fallacyCards];
  }, [kindFilter, realWorldCards, fictionalCards, fallacyCards]);

  const rawActiveCard = useMemo(() => {
    if (!inspectedCardId) return null;
    return allCatalogCards.find((t) => t.id === inspectedCardId) ?? null;
  }, [inspectedCardId, allCatalogCards]);
  const activeCard = rawActiveCard ? localizeTechnique(rawActiveCard, locale) : null;

  const activeRealWorldTheory = useMemo(() => {
    if (!activeCard) return null;
    return allRealWorld.find((r) => r.id === activeCard.id) ?? null;
  }, [activeCard, allRealWorld]);

  const currentSeqIdx = useMemo(() => {
    if (!activeCard) return -1;
    return visibleSequence.findIndex((c) => c.id === activeCard.id);
  }, [activeCard, visibleSequence]);

  const handleInspectPrev = () => {
    if (visibleSequence.length === 0) return;
    soundManager.playSfx('click');
    const prevIdx = (currentSeqIdx - 1 + visibleSequence.length) % visibleSequence.length;
    setInspectedCardId(visibleSequence[prevIdx].id);
  };

  const handleInspectNext = () => {
    if (visibleSequence.length === 0) return;
    soundManager.playSfx('click');
    const nextIdx = (currentSeqIdx + 1) % visibleSequence.length;
    setInspectedCardId(visibleSequence[nextIdx].id);
  };

  useEffect(() => {
    if (!inspectedCardId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        handleInspectPrev();
      } else if (e.key === 'ArrowRight') {
        e.stopPropagation();
        handleInspectNext();
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        setInspectedCardId(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [inspectedCardId, currentSeqIdx, visibleSequence]);

  const getFictionalLore = (id: TechniqueId): { owner: string; role: string; desc: string } => {
    const isExclRole =
      locale === 'id'
        ? 'Kartu Eksklusif Karakter'
        : locale === 'ja'
        ? 'キャラクター専用カード'
        : locale === 'zh'
        ? '角色专属卡牌'
        : locale === 'es-MX'
        ? 'Carta Exclusiva de Personaje'
        : 'Character Exclusive Card';

    switch (id) {
      case 'TEK_23':
        return {
          owner: 'Fabian',
          role: isExclRole,
          desc:
            locale === 'id'
              ? 'Side Hustle mencerminkan keseharian Fabian yang aktif berjualan dan bisnis sampingan mahasiswa untuk meraup uang jajan.'
              : locale === 'ja'
              ? 'ファビアンの学生起業と副業ビジネスを象徴し、お小遣いを稼ぎつつ気分をリフレッシュする。'
              : locale === 'zh'
              ? '体现法比安积极兼职赚取零花钱的学生日常，兼顾搞钱与调整心情。'
              : locale === 'es-MX'
              ? 'Refleja el emprendimiento estudiantil de Fabian para generar ingresos extra y despejar la mente.'
              : 'Side Hustle reflects Fabian active hustle running side businesses to stack pocket money.',
        };
      case 'TEK_36':
        return {
          owner: 'Bhumi',
          role: isExclRole,
          desc:
            locale === 'id'
              ? 'Adaptasi darurat skenario Bhumi untuk menyusun ulang strategi dan cadangan energi saat menghadapi tekanan kuliah.'
              : locale === 'ja'
              ? '学業の重圧下で戦略と予備体力を再構築する、ブミの緊急シナリオ適応プロトコル。'
              : locale === 'zh'
              ? '布米面对学业高压时重构策略与储备体力的紧急情境适应方案。'
              : locale === 'es-MX'
              ? 'Protocolo de adaptación de emergencia de Bhumi para reestructurar estrategias y reservas ante la presión.'
              : 'Bhumis emergency adaptation to restructure strategies and energy reserves under college pressure.',
        };
      case 'TEK_37':
        return {
          owner: 'Mahika',
          role: isExclRole,
          desc:
            locale === 'id'
              ? 'Protokol resusitasi gawat darurat keperawatan Mahika untuk memulihkan kondisi mental kritis sebelum kolaps.'
              : locale === 'ja'
              ? '限界寸前に追い込まれたメンタルを救命・蘇生させる、看護学生マヒカの緊急プロトコル。'
              : locale === 'zh'
              ? '护理系玛希卡在精神濒临崩溃前实施的重症心肺复苏急救方案。'
              : locale === 'es-MX'
              ? 'Protocolo de reanimación de emergencia de Mahika para recuperar el estado mental crítico antes del colapso.'
              : 'Mahikas emergency resuscitation protocol to restore critical mental health before collapsing.',
        };
      case 'TEK_38':
        return {
          owner: 'Rendra',
          role: isExclRole,
          desc:
            locale === 'id'
              ? 'Taruhan peradilan semu psikologi teater Rendra: Menyamarkan kartu di tangan demi manuver taktik di sidang malam The Court.'
              : locale === 'ja'
              ? '法廷劇の心理的ブラフ：夜の模擬裁判「The Court」での戦術的駆け引きのため、手札を偽装する。'
              : locale === 'zh'
              ? '伦德拉的法庭心理博弈伪装：在深夜法庭「The Court」中掩饰手牌以实施战术反制。'
              : locale === 'es-MX'
              ? 'Farol psicológico judicial de Rendra: Disfraza cartas en mano para maniobras tácticas en The Court.'
              : 'Rendras psychological court bluff: Disguises cards in hand for tactical maneuvers in The Court.',
        };
      case 'SIN_01':
      case 'SIN_02':
      case 'SIN_03':
      case 'SIN_04':
      case 'SIN_05':
      case 'SIN_06':
      case 'SIN_07':
        return {
          owner: 'Karsa',
          role: isExclRole,
          desc:
            locale === 'id'
              ? 'Topeng Seven Deadly Sins Karsa: menyulap kartu teknik menjadi salah satu topeng panggung ekstrem hingga memuncak di Finale Performance.'
              : locale === 'ja'
              ? 'カルサの「七つの大罪」仮面：学習カードを極限の舞台マスクへと変貌させ、フィナーレ演出へ繋げる。'
              : locale === 'zh'
              ? '卡尔萨的七宗罪面具：将学习技巧牌转化为极端戏剧面具，最终积蓄至终章高潮 Finale Performance。'
              : locale === 'es-MX'
              ? 'Máscaras de los Siete Pecados de Karsa: transforma cartas de estudio en máscaras teatrales extremas rumbo al Finale Performance.'
              : 'Karsa’s Seven Deadly Sins stage masks: transforms technique cards into extreme theatrical personas building toward Finale Performance.',
        };
      default:
        return {
          owner: 'Jadwal-In!',
          role:
            locale === 'id'
              ? 'Kartu Khusus RPG'
              : locale === 'ja'
              ? 'RPG特殊カード'
              : locale === 'zh'
              ? 'RPG特殊卡牌'
              : locale === 'es-MX'
              ? 'Carta Especial RPG'
              : 'RPG Special Card',
          desc:
            locale === 'id'
              ? 'Kartu mekanisme fiksi khusus permainan, bukan metode belajar di dunia nyata.'
              : locale === 'ja'
              ? '独自のゲームプレイメカニクスを持つゲーム専用特殊カード。'
              : locale === 'zh'
              ? '具有专属机制的游戏特殊卡牌，非现实学习法。'
              : locale === 'es-MX'
              ? 'Carta con mecánicas de juego especiales, no es un método real.'
              : 'Fictional gameplay mechanic card for Jadwal-In simulation.',
        };
    }
  };

  // Renders a single physical card inside a Binder Sleeve Slot (Zero Cropping, No Double-Box)
  const renderCardSleeve = (rawCard: TechniqueData) => {
    const card = localizeTechnique(rawCard, locale);
    const isFallacy = isFallacyCard(card.id);
    const cardImg = getCardAsset(card.id);
    const tier = isFallacy ? null : getCardTier(card.rarity);
    const tierStyle = tier ? getCardTierBadgeStyle(tier) : 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5] font-black';

    return (
      <div
        key={card.id}
        data-card-asset={cardImg}
        aria-label={card.name}
        onClick={() => {
          soundManager.playSfx('click');
          setInspectedCardId(card.id);
        }}
        className="group relative w-full max-w-[210px] min-w-0 bg-[#F5EFE6] hover:bg-[#FAF6EE] border-2 border-[#D4C3A3] hover:border-[#3D2614] rounded-2xl p-2.5 flex flex-col items-center gap-2 cursor-pointer transition-all duration-200 hover:-translate-y-1.5 shadow-xs hover:shadow-md will-change-transform"
      >
        {/* Top Binder Pocket Tab: Tier & Time Requirement */}
        <div className="w-full min-w-0 flex items-center justify-between gap-1.5 px-1">
          <span className={`shrink-0 px-2 py-0.5 rounded-md text-xs uppercase border ${tierStyle}`}>
            {isFallacy || !tier ? t('common.passive', undefined, locale) : tTier(tier, locale)}
          </span>
          <span className="min-w-0 text-xs font-black text-[#7A583A] flex items-center gap-1">
            <Clock size={12} className="shrink-0" />
            <span className="truncate">{isFallacy ? t('common.passive', undefined, locale) : card.timeRequirement === 'Bebas' ? t('common.all', undefined, locale) : tPhase(card.timeRequirement as any, locale)}</span>
          </span>
        </div>

        {/* Uncropped Physical Card Frame (Exact 1088:1456 Ratio) */}
        <div className="relative flex items-center justify-center rounded-xl overflow-visible">
          <div className="pointer-events-none">
            <FigmaCardView card={card} width={182} />
          </div>

          {/* Subtle Hover Spotlight Prompt */}
          <div className="absolute inset-x-2 bottom-2 py-1.5 px-2.5 rounded-xl bg-[#3D2614]/90 text-[#FAF6EE] opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center gap-1.5 text-xs font-black uppercase tracking-wider pointer-events-none shadow-md">
            <Maximize2 size={13} />
            <span>{t('catalog.inspectPrompt', undefined, locale)}</span>
          </div>
        </div>

        {/* Accessible Screen-Reader / Search Label */}
        <span className="sr-only">{card.name}</span>
      </div>
    );
  };

  return (
    <div className="relative flex-1 overflow-hidden flex flex-col gap-3.5">
      {/* =================================================================== */}
      {/* TOP BINDER CONTROL BAR: Category Tabs + Tier Filter + Search        */}
      {/* =================================================================== */}
      <div className="bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-3 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 shrink-0">
        {/* Category Filter Tabs (Clean, No Cut-Off Counts) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 xl:pb-0">
          <div className="flex items-center gap-1.5 text-xs font-black text-[#7A583A] uppercase tracking-wider mr-1 shrink-0">
            <Filter size={14} />
            <span>{t('catalog.rubric', undefined, locale)}</span>
          </div>
          {(
            [
              { id: 'ALL' as TechniqueKindFilter, label: t('catalog.allCards', undefined, locale) },
              { id: 'REAL_WORLD' as TechniqueKindFilter, label: t('catalog.scientificCards', undefined, locale) },
              { id: 'FICTIONAL' as TechniqueKindFilter, label: t('catalog.characterCards', undefined, locale) },
              { id: 'FALLACY' as TechniqueKindFilter, label: t('catalog.fallacyCards', undefined, locale) },
            ] as const
          ).map((tab) => {
            const isActive = kindFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setKindFilter(tab.id);
                }}
                className={`relative shrink-0 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-black tracking-wide transition-colors cursor-pointer whitespace-nowrap border-2 ${
                  isActive
                    ? 'bg-[#3D2614] text-[#FAF6EE] border-[#241711] shadow-2xs'
                    : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right Controls: Tier Filter Pills (Spacious, No Search Crowding) */}
        {kindFilter !== 'FALLACY' && (
          <div className="flex items-center gap-1 bg-[#FAF6EE] border border-[#D4C3A3] rounded-xl p-1 overflow-x-auto no-scrollbar shrink-0">
            {(['ALL', 'Biasa', 'Langka', 'Epik', 'Paripurna'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setTierFilter(tier);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase transition-colors cursor-pointer shrink-0 ${
                  tierFilter === tier
                    ? 'bg-[#5C3D24] text-[#FAF6EE]'
                    : 'text-[#7A583A] hover:bg-[#EADBCE] hover:text-[#3D2614]'
                }`}
              >
                {tier === 'ALL' ? t('catalog.allTiers', undefined, locale) : tTier(tier, locale)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* FULL-WIDTH COLLECTOR BINDER SLEEVES GRID                            */}
      {/* =================================================================== */}
      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-6 pb-4">
        {visibleSequence.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center bg-[#F5EFE6] border-2 border-dashed border-[#D4C3A3] rounded-2xl p-6">
            <Layers size={28} className="text-[#8C6D53] mb-2" />
            <p className="text-base font-black text-[#3D2614]">
              {t('catalog.emptyTitle', undefined, locale)}
            </p>
            <p className="text-sm font-semibold text-[#7A583A] mt-1">
              {t('catalog.emptyDesc', undefined, locale)}
            </p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${kindFilter}-${tierFilter}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="space-y-6"
            >
              {/* Section 1: Teknik Belajar Ilmiah */}
              {(kindFilter === 'ALL' || kindFilter === 'REAL_WORLD') && realWorldCards.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#E8F5E9] border-2 border-[#81C784]">
                    <span className="text-sm font-black text-[#166534] uppercase tracking-wider flex items-center gap-2">
                      <BookOpen size={16} />
                      <span>{t('catalog.sec1Title', undefined, locale)}</span>
                    </span>
                    <span className="text-xs text-[#2D6A4F] font-bold hidden sm:inline">
                      {t('catalog.sec1Hint', undefined, locale)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5 justify-items-center">
                    {realWorldCards.map(renderCardSleeve)}
                  </div>
                </section>
              )}

              {/* Section 2: Kartu Karakter & Mekanik */}
              {(kindFilter === 'ALL' || kindFilter === 'FICTIONAL') && fictionalCards.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#FEF3C7] border-2 border-[#FCD34D]">
                    <span className="text-sm font-black text-[#92400E] uppercase tracking-wider flex items-center gap-2">
                      <ShieldAlert size={16} />
                      <span>{t('catalog.sec2Title', undefined, locale)}</span>
                    </span>
                    <span className="text-xs text-[#B45309] font-bold hidden sm:inline">
                      {t('catalog.sec2Hint', undefined, locale)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5 justify-items-center">
                    {fictionalCards.map(renderCardSleeve)}
                  </div>
                </section>
              )}

              {/* Section 3: Kesesatan Logika */}
              {(kindFilter === 'ALL' || kindFilter === 'FALLACY') && fallacyCards.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#FEE2E2] border-2 border-[#FCA5A5]">
                    <span className="text-sm font-black text-[#991B1B] uppercase tracking-wider flex items-center gap-2">
                      <AlertTriangle size={16} />
                      <span>{t('catalog.sec3Title', undefined, locale)}</span>
                    </span>
                    <span className="text-xs text-[#991B1B] font-bold hidden sm:inline">
                      {t('catalog.sec3Hint', undefined, locale)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5 justify-items-center">
                    {fallacyCards.map(renderCardSleeve)}
                  </div>
                </section>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* =================================================================== */}
      {/* INTERACTIVE CARD SPOTLIGHT INSPECTOR OVERLAY (SLIDE-OVER STAGE)     */}
      {/* =================================================================== */}
      <AnimatePresence>
        {activeCard && (
          <motion.div
            key="card-spotlight-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setInspectedCardId(null)}
            className="absolute inset-0 z-30 bg-[#241711]/75 rounded-2xl flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              key={activeCard.id}
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-full bg-[#FAF6EE] border-4 border-[#3D2614] rounded-3xl p-4 sm:p-6 shadow-2xl flex flex-col gap-4 overflow-y-auto custom-scrollbar"
            >
              {/* Top Navigation Bar inside Inspector */}
              <div className="flex items-center justify-between gap-2 border-b-2 border-[#D4C3A3] pb-3 shrink-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleInspectPrev}
                    className="px-3 py-1.5 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#D4C3A3] text-[#3D2614] text-xs font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <ChevronLeft size={16} />
                    <span className="hidden sm:inline">{t('catalog.prevCard', undefined, locale)}</span>
                  </button>
                  <span className="px-3 py-1 rounded-xl bg-[#EADBCE] text-[#3D2614] text-xs font-black">
                    {t('catalog.cardCounter', { current: currentSeqIdx + 1, total: visibleSequence.length }, locale)}
                  </span>
                  <button
                    type="button"
                    onClick={handleInspectNext}
                    className="px-3 py-1.5 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#D4C3A3] text-[#3D2614] text-xs font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span className="hidden sm:inline">{t('catalog.nextCard', undefined, locale)}</span>
                    <ChevronRight size={16} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    setInspectedCardId(null);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#3D2614] hover:bg-[#5C3D28] text-[#FAF6EE] text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <X size={16} />
                  <span>{t('catalog.backToAlbum', undefined, locale)}</span>
                </button>
              </div>

              {/* Main Spotlight Content: Left Physical Card + Right Academic Sheet */}
              <div className="flex flex-col md:flex-row items-center md:items-stretch gap-6">
                {/* Left: Full Uncropped Physical Card on Desk Mat */}
                <div className="bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-4 flex flex-col items-center justify-center gap-3 shrink-0">
                  <div className="pointer-events-none">
                    <FigmaCardView card={activeCard} width={224} />
                  </div>

                  {onViewCardImage && (
                    <button
                      type="button"
                      onClick={() => onViewCardImage(activeCard.id)}
                      className="w-full py-2 px-3 rounded-xl bg-[#FAF6EE] hover:bg-[#EADBCE] border-2 border-[#D4C3A3] text-[#3D2614] text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Maximize2 size={14} />
                      <span>{t('catalog.fullZoom', undefined, locale)}</span>
                    </button>
                  )}
                </div>

                {/* Right: Complete Mechanical & Real-World Inspection Sheet */}
                <div className="flex-1 flex flex-col justify-between gap-4 min-w-0 w-full">
                  <div className="space-y-3.5">
                    {/* Badges & Title */}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        {isFallacyCard(activeCard.id) ? (
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] text-xs font-black uppercase">
                            {t('catalog.passiveOnHand', undefined, locale)}
                          </span>
                        ) : (
                          <>
                            <span
                              className={`px-2.5 py-0.5 rounded-lg border text-xs uppercase ${getCardTierBadgeStyle(
                                getCardTier(activeCard.rarity)
                              )}`}
                            >
                              {t('catalog.tierPrefix', undefined, locale)} {tTier(getCardTier(activeCard.rarity), locale)}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-lg bg-[#EADBCE] text-[#3D2614] border border-[#CBB59D] text-xs font-black uppercase">
                              {t('catalog.timeReq', undefined, locale)}: {activeCard.timeRequirement === 'Bebas' ? t('common.all', undefined, locale) : tPhase(activeCard.timeRequirement as any, locale)}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-black text-[#3D2614] leading-tight">
                        {cleanCardName(activeCard.name)}
                      </h3>
                      <p className="text-sm font-semibold text-[#7A583A] mt-1 leading-relaxed">
                        {activeCard.description}
                      </p>
                    </div>

                    {/* 5-Stat Canonical Matrix */}
                    {!isFallacyCard(activeCard.id) && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-2">
                          <span className="block text-xs font-black uppercase text-[#1D4ED8]">{t('common.energy', undefined, locale)}</span>
                          <strong className="text-base font-black text-[#5170FF] flex items-center justify-center gap-1">
                            <Zap size={14} /> {activeCard.energy}
                          </strong>
                        </div>
                        <div className="bg-[#FEFCE8] border border-[#FEF08A] rounded-xl p-2">
                          <span className="block text-xs font-black uppercase text-[#B45309]">{t('common.joy', undefined, locale)}</span>
                          <strong className="text-base font-black text-[#B45309] flex items-center justify-center gap-1">
                            <Heart size={14} /> {activeCard.joy > 0 ? `+${activeCard.joy}` : activeCard.joy}
                          </strong>
                        </div>
                        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-2">
                          <span className="block text-xs font-black uppercase text-[#B91C1C]">{t('common.stress', undefined, locale)}</span>
                          <strong className="text-base font-black text-[#FF3600]">
                            {activeCard.stress > 0 ? `+${activeCard.stress}` : activeCard.stress}
                          </strong>
                        </div>
                        <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-xl p-2">
                          <span className="block text-xs font-black uppercase text-[#C2410C]">{t('common.understanding', undefined, locale)}</span>
                          <strong className="text-base font-black text-[#C2410C]">
                            +{activeCard.understanding}
                          </strong>
                        </div>
                        <div className="bg-[#FDF4FF] border border-[#F5D0FE] rounded-xl p-2 col-span-2 sm:col-span-1">
                          <span className="block text-xs font-black uppercase text-[#A21CAF]">{t('common.progress', undefined, locale)}</span>
                          <strong className="text-base font-black text-[#A21CAF]">
                            +{activeCard.progress}
                          </strong>
                        </div>
                      </div>
                    )}

                    {/* Special Effect Box */}
                    <div className="p-4 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[#5C3D28] text-xs font-black uppercase tracking-wider">
                        <Sparkles size={15} className="text-[#B45309]" />
                        <span>
                          {isFallacyCard(activeCard.id) ? t('catalog.passiveImpact', undefined, locale) : t('catalog.specialEffectTitle', undefined, locale)}
                        </span>
                      </div>
                      <p className="text-base text-[#3D2614] leading-relaxed font-bold whitespace-pre-line">
                        {activeCard.specialEffect && activeCard.specialEffect !== 'Tidak Ada'
                          ? activeCard.specialEffect
                          : t('catalog.defaultNoSpecial', undefined, locale)}
                      </p>
                    </div>
                  </div>

                  {/* Lore / Real-World Scientific Theory Box */}
                  {isFictionalCard(activeCard.id) ? (
                    <div className="p-4 bg-[#FEF3C7]/60 rounded-2xl border-2 border-[#FCD34D] space-y-1">
                      <div className="flex items-center gap-1.5 text-[#B45309] text-xs font-black uppercase">
                        <ShieldAlert size={15} />
                        <span>
                          {getFictionalLore(activeCard.id).role} — {getFictionalLore(activeCard.id).owner}
                        </span>
                      </div>
                      <p className="text-sm text-[#3D2614] leading-relaxed font-semibold">
                        {getFictionalLore(activeCard.id).desc}
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 bg-[#E8F5E9] rounded-2xl border-2 border-[#81C784] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <span className="text-xs font-black uppercase text-[#166534] flex items-center gap-1.5">
                          <User size={14} />
                          <span>{t('catalog.creatorRef', undefined, locale)}</span>
                        </span>
                        <strong className="text-base font-black text-[#3D2614] block">
                          {activeRealWorldTheory
                            ? localizeRealWorldTechnique(activeRealWorldTheory, locale).creator
                            : t('catalog.generalLiterature', undefined, locale)}
                        </strong>
                      </div>

                      {onOpenRealWorld && activeRealWorldTheory && (
                        <button
                          type="button"
                          onClick={() => onOpenRealWorld(activeCard.id)}
                          className="flat-sheen w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF6EE] font-black text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
                        >
                          <BookOpen size={16} />
                          <span>{t('catalog.openTheory', undefined, locale)}</span>
                          <ArrowUpRight size={16} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
