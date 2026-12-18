// src/components/AnimeCardView.tsx - 1:1 Modular Figma Anime Card View with In-game Exclusive Aura
import React from 'react';
import { Aperture, Crosshair, Flame, Sparkles } from 'lucide-react';
import type { LocaleId } from '../data/locales/types';
import type { CharacterId, KarsaSinId, SeruniNoteType, TechniqueData } from '../data/types';
import { isFallacyCard } from '../data/fallacyCards';
import type { EffectiveCardStats } from '../engine/technique';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import { CardAuraEffect } from './CardAuraEffect';
import { SeruniCardNoteBadge } from './SeruniMusicNotesSvg';
import { isSenjaNegativeThoughtCard } from '../data/senjaCards';
import { t } from '../engine/i18n';

export interface AnimeCardViewProps {
  card: TechniqueData;
  isPlayable: boolean;
  isPlayed: boolean;
  isHovered: boolean;
  width?: number;
  disabledReason?: string | null;
  effectiveEnergy?: number;
  effectiveStats?: EffectiveCardStats;
  characterId?: CharacterId | string;
  seruniNote?: SeruniNoteType | null;
  seruniIsScoreReady?: boolean;
  seruniIsGugup?: boolean;
  senjaMemoryStatus?: 'POSITIVE_3X' | 'NEGATIVE_EXHAUST' | null;
  isSenjaForcedCard?: boolean;
  isSenjaClaustrum?: boolean;
  karsaMask?: KarsaSinId | null;
  locale?: LocaleId;
}

const AnimeCardViewComponent: React.FC<AnimeCardViewProps> = ({
  card,
  isPlayable,
  isPlayed,
  isHovered,
  width = 246,
  disabledReason,
  effectiveEnergy,
  effectiveStats,
  characterId,
  seruniNote,
  seruniIsScoreReady,
  seruniIsGugup,
  senjaMemoryStatus,
  isSenjaForcedCard,
  isSenjaClaustrum,
  karsaMask,
  locale,
}) => {
  const isTechCard = !isFallacyCard(card.id) && !isSenjaNegativeThoughtCard(card.id);
  const canBeClaustrum = !isSenjaNegativeThoughtCard(card.id);
  const activeSenjaMemory = characterId === 'CHR-14' && isTechCard ? senjaMemoryStatus : null;
  const activeSenjaForced = characterId === 'CHR-14' && isTechCard && Boolean(isSenjaForcedCard);
  const activeSenjaClaustrum = characterId === 'CHR-14' && canBeClaustrum && Boolean(isSenjaClaustrum);

  return (
    <div className="relative inline-block overflow-visible">
      {/* 1. LAYER BELAKANG: Ambient Glow, Embers/Dust & Back Leaves */}
      <CardAuraEffect
        cardId={card.id}
        isHovered={isHovered}
        isPlayed={isPlayed}
        isPlayable={isPlayable}
        layer="back"
      />

      {/* 2. LAYER TENGAH: Fisik Kartu Anime */}
      <FigmaCardView
        card={card}
        width={width}
        isPlayable={isPlayable}
        isPlayed={isPlayed}
        isHovered={isHovered}
        disabledReason={disabledReason}
        effectiveEnergy={effectiveEnergy}
        effectiveStats={effectiveStats}
        karsaMaskOverride={karsaMask}
      />

      {/* 3. LAYER DEPAN: Front Sheen Sweep, Sparkles & Front Leaves */}
      <CardAuraEffect
        cardId={card.id}
        isHovered={isHovered}
        isPlayed={isPlayed}
        isPlayable={isPlayable}
        layer="front"
      />

      {/* 4. BADGE NADA SERUNI (CHR-13 Magical Melody — hanya kartu teknik, bukan Fallacy) */}
      {characterId === 'CHR-13' && !isFallacyCard(card.id) && (
        <SeruniCardNoteBadge
          note={seruniNote}
          isScoreReady={seruniIsScoreReady}
          isGugup={seruniIsGugup}
          locale={locale}
        />
      )}

      {/* 5. SEGEL FILM ANALOG SENJA (CHR-14 Memoire — Memori / Claustrum / Wajib Main) */}
      {(activeSenjaMemory || activeSenjaForced || activeSenjaClaustrum) && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center justify-center gap-1.5 pointer-events-none whitespace-nowrap">
          {activeSenjaForced && (
            <div className="rounded-lg border-2 border-[#F59E0B] bg-[#451A03] text-[#FEF3C7] flex items-stretch overflow-hidden shadow-[0_2px_0_#1A0F0A]">
              <span className="px-1.5 bg-[#B45309] border-r border-[#F59E0B]/70 flex items-center justify-center text-[#FFFBEB]">
                <Crosshair size={13} />
              </span>
              <span className="px-2 py-0.5 text-xs font-black uppercase tracking-wider">
                {t('senja.forcedBadge', undefined, locale)}
              </span>
            </div>
          )}
          {activeSenjaMemory === 'POSITIVE_3X' && (
            <div className="rounded-lg border-2 border-[#34D399] bg-[#064E3B] text-[#ECFDF5] flex items-stretch overflow-hidden shadow-[0_2px_0_#022C22]">
              <span className="px-1.5 bg-[#047857] border-r border-[#34D399]/70 flex items-center justify-center text-[#FDE68A]">
                <Sparkles size={13} />
              </span>
              <span className="px-2 py-0.5 text-xs font-black uppercase tracking-wider">
                {t('senja.memoryPositiveBadge', undefined, locale)}
              </span>
              <span className="px-1.5 py-0.5 bg-[#FDE68A] text-[#78350F] border-l border-[#34D399] text-xs font-black">
                ★
              </span>
            </div>
          )}
          {activeSenjaMemory === 'NEGATIVE_EXHAUST' && (
            <div className="rounded-lg border-2 border-[#FB7185] bg-[#4C0519] text-[#FFE4E6] flex items-stretch overflow-hidden shadow-[0_2px_0_#24020B]">
              <span className="px-1.5 bg-[#9F1239] border-r border-[#FB7185]/70 flex items-center justify-center text-[#FECDD3]">
                <Flame size={13} />
              </span>
              <span className="px-2 py-0.5 text-xs font-black uppercase tracking-wider">
                {t('senja.memoryExhaustBadge', undefined, locale)}
              </span>
            </div>
          )}
          {activeSenjaClaustrum && (
            <div className="rounded-lg border-2 border-[#818CF8] bg-[#1E1B4B] text-[#E0E7FF] flex items-stretch overflow-hidden shadow-[0_2px_0_#0F0D2E]">
              <span className="px-1.5 bg-[#3730A3] border-r border-[#818CF8]/70 flex items-center justify-center text-[#C7D2FE]">
                <Aperture size={13} />
              </span>
              <span className="px-2 py-0.5 text-xs font-black uppercase tracking-wider">
                {t('senja.claustrumBadge', undefined, locale)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const AnimeCardView = React.memo(AnimeCardViewComponent);
