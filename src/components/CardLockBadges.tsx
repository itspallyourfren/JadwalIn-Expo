// src/components/CardLockBadges.tsx - Dedicated Stat Bar Strip for Paused/Locked/Exhausted Cards
import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { getCardAsset } from '../data/assetMap';
import type { ActiveRunState, CardLockBadge } from '../data/types';
import { getCardData } from '../engine/cardEffects';
import { getCardLockBadges } from '../engine/deck';
import { localizeTechnique, t } from '../engine/i18n';
import { useSettingsStore } from '../store/useSettingsStore';

export interface CardLockBadgesProps {
  run: Pick<ActiveRunState, 'cycle' | 'deferredReturnCards' | 'longTermMemoryPile' | 'exhaustPile'>;
}

const getBadgeTheme = (kind: CardLockBadge['kind']): string => {
  if (kind === 'permanent') {
    return 'bg-[#F5EFE6] border-[#991B1B]/60 text-[#991B1B]';
  }
  if (kind === 'deferred') {
    return 'bg-[#FAF6EE] border-[#0369A1]/60 text-[#0369A1]';
  }
  return 'bg-[#FAF6EE] border-[#B45309]/60 text-[#B45309]';
};

export const CardLockBadges: React.FC<CardLockBadgesProps> = ({ run }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const locale = useSettingsStore((s) => s.locale);
  const badges = getCardLockBadges(run).filter((b) => b.kind !== 'permanent');

  if (badges.length === 0) return null;

  const MAX_VISIBLE_LOCK_BADGES = 4;
  const visibleBadges = badges.slice(0, MAX_VISIBLE_LOCK_BADGES);
  const overflowBadges = badges.slice(MAX_VISIBLE_LOCK_BADGES);
  const isOverflowHovered = hoveredId === '__overflow__';

  return (
    <div
      id="tutorial-card-lock-badges"
      aria-label={t('topBar.cardLocksTitle', undefined, locale)}
      className="flex flex-nowrap items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--color-paper-cream)] border-2 border-[var(--color-coffee-roast)]/25 shadow-xs pointer-events-auto shrink-0"
    >
      {visibleBadges.map((badge) => {
        const rawCard = getCardData(badge.techniqueId);
        const locCard = rawCard ? localizeTechnique(rawCard, locale) : undefined;
        const cardName = locCard?.name ?? rawCard?.name ?? '';
        const isHovered = hoveredId === badge.techniqueId;

        const tagLabel =
          badge.kind === 'permanent'
            ? t('topBar.cardLockTagPermanent', undefined, locale)
            : badge.kind === 'deferred'
            ? t('topBar.cardLockTagDeferred', undefined, locale)
            : t('topBar.cardLockTagChapter', undefined, locale);

        const detailText =
          badge.kind === 'permanent'
            ? t('topBar.cardLockPermanent', undefined, locale)
            : badge.kind === 'deferred'
            ? t('topBar.cardLockDeferred', { days: badge.cyclesLeft ?? 1 }, locale)
            : t('topBar.cardLockChapter', { days: badge.cyclesLeft ?? 1 }, locale);

        return (
          <div
            key={badge.techniqueId}
            className="relative flex items-center"
            onMouseEnter={() => setHoveredId(badge.techniqueId)}
            onMouseLeave={() => setHoveredId(null)}
          >
            <div
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border-2 cursor-help transition-transform hover:scale-105 ${getBadgeTheme(badge.kind)}`}
            >
              <img
                src={getCardAsset(badge.techniqueId)}
                alt={cardName}
                className="w-5 h-7 rounded object-cover border border-[var(--color-coffee-roast)]/30 shrink-0"
              />
              <div className="flex items-center gap-1 font-black text-xs tabular-nums">
                <Lock size={12} className="shrink-0" />
                <span>{badge.cyclesLeft !== null ? badge.cyclesLeft : '✕'}</span>
              </div>
            </div>

            {isHovered && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-72 z-50 pointer-events-none">
                <GlassPanel shape="cutBoth" tone="paper" className="shadow-xl" innerClassName="p-3.5 text-left">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-black text-sm text-[var(--color-ink)] leading-snug">
                      {cardName}
                    </span>
                    <span className="text-xs font-black px-2 py-0.5 rounded uppercase tracking-wider shrink-0 bg-[#F5EFE6] text-[var(--color-coffee-roast)] border border-[#D4C3A3]">
                      {tagLabel}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-ink-muted)] font-semibold leading-snug">
                    {detailText}
                  </p>
                </GlassPanel>
              </div>
            )}
          </div>
        );
      })}
      {overflowBadges.length > 0 && (
        <div
          className="relative flex items-center"
          onMouseEnter={() => setHoveredId('__overflow__')}
          onMouseLeave={() => setHoveredId(null)}
        >
          <span className="px-2.5 py-1.5 rounded-lg border-2 border-[var(--color-coffee-roast)]/50 bg-[#F5EFE6] text-[var(--color-coffee-roast)] text-xs font-black cursor-help tabular-nums">
            +{overflowBadges.length}
          </span>
          {isOverflowHovered && (
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-80 z-50 pointer-events-none">
              <GlassPanel shape="cutBoth" tone="paper" className="shadow-xl" innerClassName="p-3.5 text-left space-y-2">
                {overflowBadges.map((b) => {
                  const rawCard = getCardData(b.techniqueId);
                  const locCard = rawCard ? localizeTechnique(rawCard, locale) : undefined;
                  const cName = locCard?.name ?? rawCard?.name ?? '';
                  return (
                    <div key={b.techniqueId} className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--color-ink)]">
                      <span className="truncate font-black">{cName}</span>
                      <span className="shrink-0 px-2 py-0.5 rounded bg-[#FAF6EE] border border-[#D4C3A3] tabular-nums">
                        {b.cyclesLeft !== null ? `${b.cyclesLeft}d` : '✕'}
                      </span>
                    </div>
                  );
                })}
              </GlassPanel>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
