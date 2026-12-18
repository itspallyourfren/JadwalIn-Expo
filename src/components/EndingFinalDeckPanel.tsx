// src/components/EndingFinalDeckPanel.tsx - Final Deck Composition Viewer for Ending Screen
import React, { useState, useMemo } from 'react';
import { Layers, Star, Archive, AlertTriangle } from 'lucide-react';
import type {
  ActiveRunState,
  RunSummary,
  TechniqueId,
  CardTier,
} from '../data/types';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import { getCardAsset } from '../data/assetMap';
import { getCardTier, getCardTierBadgeStyle } from '../engine/deck';
import { getTechniqueData } from '../engine/technique';
import { isFallacyCard } from '../data/fallacyCards';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tTier, localizeTechnique } from '../engine/i18n';

interface EndingFinalDeckPanelProps {
  currentRun: ActiveRunState;
  summary: RunSummary;
}

type DeckFilterType = 'ALL' | CardTier | 'FALLACY';

export const EndingFinalDeckPanel: React.FC<EndingFinalDeckPanelProps> = ({
  currentRun,
  summary,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const [filter, setFilter] = useState<DeckFilterType>('ALL');

  const history = useMemo(() => {
    return summary.actionHistory ?? currentRun.actionHistory ?? [];
  }, [summary.actionHistory, currentRun.actionHistory]);

  const top3Map = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of history) {
      if (a.type === 'CARD' && a.techniqueId) {
        counts[a.techniqueId] = (counts[a.techniqueId] ?? 0) + 1;
      }
    }
    const sorted = Object.entries(counts)
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    const map = new Map<string, { rank: number; count: number }>();
    sorted.forEach((item, index) => {
      map.set(item.id, { rank: index + 1, count: item.count });
    });
    return map;
  }, [history]);

  const finalDeck = useMemo(() => {
    return summary.finalDeck ?? currentRun.deck ?? [];
  }, [summary.finalDeck, currentRun.deck]);

  const hasFallacyInDeck = useMemo(() => {
    return finalDeck.some((id) => isFallacyCard(id));
  }, [finalDeck]);

  const filteredFinalDeck = useMemo(() => {
    return finalDeck.filter((cardId) => {
      if (filter === 'ALL') return true;
      const isFallacy = isFallacyCard(cardId);
      if (filter === 'FALLACY') return isFallacy;
      if (isFallacy) return false;

      const card = getTechniqueData(cardId as TechniqueId);
      const tier = card ? getCardTier(card.rarity) : 'Biasa';
      return tier === filter;
    });
  }, [finalDeck, filter]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 my-2 select-none text-[#3D2614] shadow-sm">
      {/* Sub-Header & Controls */}
      <div className="flex items-center justify-between pb-3.5 border-b-2 border-[#D4C3A3] shrink-0 gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Layers size={20} className="text-[#5C3D28]" />
            <h4 className="text-lg font-black text-[#3D2614] uppercase tracking-wide">
              {t('finalDeckPanel.title', { count: finalDeck.length }, locale)}
            </h4>
          </div>

          <div className="flex items-center gap-2 ml-4 border-l-2 border-[#D4C3A3] pl-4">
            <span className="text-xs font-black text-[#7A583A] uppercase tracking-wider">
              {t('finalDeckPanel.filterLabel', undefined, locale)}
            </span>
            {(['ALL', 'Biasa', 'Langka', 'Epik', 'Paripurna'] as const).map((tOpt) => (
              <button
                key={tOpt}
                type="button"
                onClick={() => setFilter(tOpt)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer border-2 ${
                  filter === tOpt
                    ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                    : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
                }`}
              >
                {tOpt === 'ALL' ? t('common.all', undefined, locale) : tTier(tOpt, locale)}
              </button>
            ))}

            {hasFallacyInDeck && (
              <button
                type="button"
                onClick={() => setFilter('FALLACY')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer border-2 flex items-center gap-1.5 ${
                  filter === 'FALLACY'
                    ? 'bg-[#B91C1C] text-[#FAF6EE] border-[#B91C1C]'
                    : 'bg-[#FEE2E2] text-[#991B1B] border-[#F87171] hover:bg-[#FCA5A5]'
                }`}
              >
                <AlertTriangle size={13} />
                <span>{t('finalDeckPanel.fallacyBtn', undefined, locale)}</span>
              </button>
            )}
          </div>
        </div>

        {/* Notice Info: Tersimpan di Arsip */}
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] text-xs font-bold shadow-2xs">
          <Archive size={15} className="text-[#B45309] shrink-0" />
          <span>
            {t('finalDeckPanel.noticeArchive', undefined, locale)}
          </span>
        </div>
      </div>

      {/* Cards Grid: 2 Kolom Luas & Berisi */}
      <div className="flex-1 overflow-y-auto pr-1.5 pt-4 custom-scrollbar">
        {filteredFinalDeck.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-12 text-[#8C6D53]">
            <Layers size={44} className="mb-3 opacity-40" />
            <p className="text-base font-bold">{t('finalDeckPanel.emptyFilter', undefined, locale)}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredFinalDeck.map((cardId, index) => {
              const rawCard = getTechniqueData(cardId as TechniqueId);
              const card = rawCard ? localizeTechnique(rawCard, locale) : undefined;
              const isFallacy = isFallacyCard(cardId);
              const tier = isFallacy
                ? t('finalDeckPanel.fallacyBtn', undefined, locale)
                : rawCard
                ? tTier(getCardTier(rawCard.rarity), locale)
                : tTier('Biasa', locale);
              const tierStyle = isFallacy
                ? 'bg-[#FEE2E2] text-[#991B1B] border-[#EF4444]'
                : getCardTierBadgeStyle(rawCard ? getCardTier(rawCard.rarity) : 'Biasa');
              const topInfo = top3Map.get(cardId);

              // Ambil nama dan deskripsi bersih tanpa kode sistem
              const cardName = card?.name ?? (isFallacy ? t('finalDeckPanel.fallacyBtn', undefined, locale) : (locale === 'id' ? 'Kartu Belajar' : 'Study Card'));
              const cardDesc =
                card?.specialEffect ||
                card?.description ||
                (isFallacy
                  ? t('finalDeckPanel.fallacyCardDefault', undefined, locale)
                  : t('finalDeckPanel.studyCardDefault', undefined, locale));

              return (
                <div
                  key={`${cardId}-${index}`}
                  className={`bg-[#F5EFE6] border-2 rounded-2xl p-4 flex items-center gap-4.5 shadow-xs transition-all hover:border-[#8C6D53] ${
                    isFallacy ? 'border-[#FCA5A5] bg-[#FFF5F5]' : 'border-[#D4C3A3]'
                  }`}
                >
                  {/* Visual Card (Proporsional & Jelas) */}
                  <div className="w-28 aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#D4C3A3] bg-[#FAF6EE] shrink-0 flex items-center justify-center shadow-2xs">
                    {card ? (
                      <div className="pointer-events-none scale-100 origin-center">
                        <FigmaCardView card={card} width={112} />
                      </div>
                    ) : (
                      <img
                        src={getCardAsset(cardId as TechniqueId)}
                        alt={cardName}
                        className="w-full h-full object-contain"
                      />
                    )}
                  </div>

                  {/* Card Info Column */}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wider border ${tierStyle}`}>
                        {tier}
                      </span>
                      {topInfo && (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B] text-xs font-black flex items-center gap-1">
                          <Star size={12} className="fill-[#F59E0B]" />
                          <span>#{topInfo.rank} ({topInfo.count}x)</span>
                        </span>
                      )}
                    </div>

                    <h5 className="text-base font-black text-[#3D2614] tracking-tight leading-snug">
                      {cardName}
                    </h5>

                    <p className="text-sm font-semibold text-[#5C3D24] line-clamp-3 leading-relaxed">
                      {cardDesc}
                    </p>

                    {/* Quick Stats Pill */}
                    {card && !isFallacy && (
                      <div className="flex items-center gap-2 pt-1 border-t border-[#D4C3A3]/60 text-xs font-bold text-[#7A583A]">
                        <span>⚡ {card.energy} {t('common.energy', undefined, locale)}</span>
                        <span>•</span>
                        <span>✨ +{card.understanding} {t('common.understanding', undefined, locale)}</span>
                        {card.progress > 0 && (
                          <>
                            <span>•</span>
                            <span>🎯 +{card.progress} {t('common.progress', undefined, locale)}</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
