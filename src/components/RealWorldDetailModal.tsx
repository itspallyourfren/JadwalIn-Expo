// src/components/RealWorldDetailModal.tsx - Pop-up Detail Terpusat Sains & Teori Dunia Nyata
import React, { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, BookOpen, Brain, GraduationCap, Gamepad2, User } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { ModalBackdrop } from './ModalBackdrop';
import { getCardAsset } from '../data/assetMap';
import { getClosingPhaseCard } from '../data/closingPhaseCards';
import { getFallacyCard } from '../data/fallacyCards';
import { getKarsaSinCard } from '../data/karsaCards';
import { getSenjaNegativeThoughtCard } from '../data/senjaCards';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeTechnique, localizeRealWorldTechnique, tCardCategory } from '../engine/i18n';
import teknikJson from '../data/teknik.json';
import type { RealWorldTechnique, TechniqueData } from '../data/types';

interface RealWorldDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  technique: RealWorldTechnique | null;
  onNext: () => void;
  onPrev: () => void;
  currentIndex: number;
  totalCount: number;
}

export const RealWorldDetailModal: React.FC<RealWorldDetailModalProps> = ({
  isOpen,
  onClose,
  technique: rawTechnique,
  onNext,
  onPrev,
  currentIndex,
  totalCount,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const technique = rawTechnique ? localizeRealWorldTechnique(rawTechnique, locale) : null;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        onNext();
      } else if (e.key === 'ArrowLeft') {
        onPrev();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onNext, onPrev, onClose]);

  if (!isOpen || !technique) return null;

  const cardImg = getCardAsset(technique.id);
  const fallacyCard = getFallacyCard(technique.id) ?? getSenjaNegativeThoughtCard(technique.id) ?? getKarsaSinCard(technique.id);
  const rawFullCard = (teknikJson as TechniqueData[]).find((t) => t.id === technique.id) ?? fallacyCard ?? getClosingPhaseCard(technique.id);
  const fullCard = rawFullCard ? localizeTechnique(rawFullCard, locale) : null;

  return (
    <ModalBackdrop zIndex="z-[140]" onClose={onClose}>
      <div className="relative w-[1280px] max-w-[95%] h-[880px] max-h-[900px] select-none">
        <GlassPanel
          shape="cutBoth"
          tone="glass-strong"
          className="w-full h-full"
          innerClassName="p-8 flex flex-col gap-5 h-full text-[var(--color-coffee-roast)]"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-[var(--color-coffee-umber)]/20 pb-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-[var(--color-accent-amber)]/20 text-[var(--color-coffee-roast)] border border-[var(--color-accent-amber)]/40">
                <BookOpen size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black tracking-wider uppercase px-2.5 py-0.5 rounded-md bg-[var(--color-accent-amber)]/20 text-[var(--color-coffee-roast)] border border-[var(--color-accent-amber)]/40">
                    {fallacyCard ? t('realWorldModal.fallacyTag', undefined, locale) : tCardCategory(technique.category, locale)}
                  </span>
                </div>
                <h2 className="text-3xl font-black text-[var(--color-coffee-roast)] mt-1">
                  {fullCard ? fullCard.name : technique.name}
                </h2>
              </div>
            </div>

            {/* Navigation & Controls */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-[var(--color-paper-card)] border border-[var(--color-coffee-umber)]/25 rounded-xl p-1.5">
                <button
                  type="button"
                  onClick={onPrev}
                  className="px-3 py-1.5 rounded-lg hover:bg-[var(--color-peanut-tan)]/30 text-[var(--color-coffee-roast)] transition-colors cursor-pointer flex items-center gap-1.5 text-sm font-black"
                  title="Prev"
                >
                  <ChevronLeft size={18} />
                  <span>{t('realWorldModal.prev', undefined, locale)}</span>
                </button>
                <span className="px-2.5 text-sm font-black text-[var(--color-coffee-roast)] tracking-wider tabular-nums">
                  {currentIndex + 1} / {totalCount}
                </span>
                <button
                  type="button"
                  onClick={onNext}
                  className="px-3 py-1.5 rounded-lg hover:bg-[var(--color-peanut-tan)]/30 text-[var(--color-coffee-roast)] transition-colors cursor-pointer flex items-center gap-1.5 text-sm font-black"
                  title="Next"
                >
                  <span>{t('realWorldModal.next', undefined, locale)}</span>
                  <ChevronRight size={18} />
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-[var(--color-paper-card)] hover:bg-[var(--color-peanut-tan)]/30 text-[var(--color-coffee-umber)] border border-[var(--color-coffee-umber)]/20 transition-colors cursor-pointer"
                title={t('common.close', undefined, locale)}
              >
                <X size={22} />
              </button>
            </div>
          </div>

          {/* Body Content: 2-Column Split */}
          <div className="flex-1 overflow-hidden flex gap-6">
            {/* Left Column: Visual Card & Origin Card */}
            <div className="w-[320px] shrink-0 flex flex-col gap-3.5">
              <div className="w-full aspect-[3/4] rounded-2xl overflow-hidden border-2 border-[var(--color-coffee-umber)]/25 bg-white relative flex items-center justify-center">
                {fullCard ? (
                  <div className="pointer-events-none flex items-center justify-center w-full h-full">
                    <FigmaCardView
                      card={fullCard}
                      width={316}
                    />
                  </div>
                ) : (
                  <img
                    src={cardImg}
                    alt={technique.name}
                    className="w-full h-full object-contain"
                  />
                )}
              </div>

              {/* Creator & Literature Box */}
              <div className="bg-[var(--color-paper-card)] border border-[var(--color-coffee-umber)]/25 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-black uppercase text-[var(--color-burden)] tracking-wider">
                  <User size={16} />
                  <span>{t('realWorldModal.creatorHeading', undefined, locale)}</span>
                </div>

                <div>
                  <span className="text-sm text-[var(--color-coffee-umber)] block font-semibold">{t('realWorldModal.author', undefined, locale)}</span>
                  <span className="text-lg font-black text-[var(--color-coffee-roast)] leading-snug block mt-0.5">{technique.creator}</span>
                  <span className="text-sm text-[var(--color-coffee-umber)] block font-bold mt-0.5">({technique.originYear})</span>
                </div>

                <div className="border-t border-[var(--color-coffee-umber)]/15 pt-2.5">
                  <span className="text-sm text-[var(--color-coffee-umber)] block font-semibold">{t('realWorldModal.work', undefined, locale)}</span>
                  <span className="text-sm font-bold text-[var(--color-coffee-roast)] italic leading-relaxed block mt-0.5">
                    {technique.sourceBookOrPaper}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Deep Explanation Scrollable Panel */}
            <div className="flex-1 overflow-y-auto pr-2 space-y-4 h-full max-h-[660px]">
              {/* Section 1: Real-World Definition */}
              <div className="bg-[var(--color-paper-card)] border border-[var(--color-coffee-umber)]/20 rounded-2xl p-5 space-y-2">
                <div className="flex items-center gap-2 text-[var(--color-burden)]">
                  <BookOpen size={18} />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {t('realWorldModal.secDefinition', undefined, locale)}
                  </h3>
                </div>
                <p className="text-base text-[var(--color-coffee-roast)] font-medium leading-relaxed">
                  {technique.realDefinition}
                </p>
              </div>

              {/* Section 2: Cognitive Mechanism */}
              <div className="bg-[var(--color-paper-card)] border border-[var(--color-coffee-umber)]/20 rounded-2xl p-5 space-y-2">
                <div className="flex items-center gap-2 text-[var(--color-understanding)]">
                  <Brain size={18} />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {t('realWorldModal.secCognitive', undefined, locale)}
                  </h3>
                </div>
                <p className="text-base text-[var(--color-coffee-roast)] font-medium leading-relaxed">
                  {technique.cognitiveMechanism}
                </p>
              </div>

              {/* Section 3: Practical Student Application */}
              <div className="bg-[var(--color-paper-card)] border border-[var(--color-coffee-umber)]/20 rounded-2xl p-5 space-y-2">
                <div className="flex items-center gap-2 text-[var(--color-coffee-roast)]">
                  <GraduationCap size={18} />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {t('realWorldModal.secPractical', undefined, locale)}
                  </h3>
                </div>
                <p className="text-base text-[var(--color-coffee-roast)] font-semibold leading-relaxed bg-[var(--color-paper-light)] p-3.5 rounded-xl border border-[var(--color-coffee-umber)]/15">
                  {technique.practicalApplication}
                </p>
              </div>

              {/* Section 4: Game Adaptation Context */}
              <div className="bg-[var(--color-peanut-tan)]/30 border border-[var(--color-coffee-umber)]/25 rounded-2xl p-5 space-y-2">
                <div className="flex items-center gap-2 text-[var(--color-coffee-roast)]">
                  <Gamepad2 size={18} />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {t('realWorldModal.secGameContext', undefined, locale)}
                  </h3>
                </div>
                <p className="text-base text-[var(--color-coffee-roast)] font-semibold leading-relaxed">
                  {technique.gameplayContext}
                </p>
              </div>
            </div>
          </div>
        </GlassPanel>
      </div>
    </ModalBackdrop>
  );
};
