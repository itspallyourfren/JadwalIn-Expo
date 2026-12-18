// src/components/CardDetailTouchModal.tsx - Focused Touch Inspection Pop-up for Mobile & Tablets
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Sparkles } from 'lucide-react';
import { AnimeCardView } from './AnimeCardView';
import { ModalBackdrop } from './ModalBackdrop';
import { modalVariants } from './motion';
import type { KarsaSinId, TechniqueData, TechniqueId } from '../data/types';
import { KARSA_MASK_ICONS } from '../data/assetMap';
import { KARSA_SINS_META } from '../data/karsaCards';
import { isFallacyCard } from '../data/fallacyCards';
import { getSenjaNegativeThoughtSpecialEffect, isSenjaNegativeThoughtCard } from '../data/senjaCards';
import type { EffectiveCardStats } from '../engine/technique';
import { getCardTier, getCardTierBadgeStyle } from '../engine/deck';
import { soundManager } from './AudioPlayer';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tTier, localizeTechnique, cleanCardName } from '../engine/i18n';

export interface CardDetailTouchModalProps {
  card: TechniqueData | null;
  isOpen: boolean;
  isPlayable: boolean;
  disabledReason?: string | null;
  isFree?: boolean;
  effectiveEnergy?: number;
  effectiveStats?: EffectiveCardStats;
  isSenjaRumination?: boolean;
  isSenjaTitledActive?: boolean;
  characterId?: string;
  senjaMemoryStatus?: 'POSITIVE_3X' | 'NEGATIVE_EXHAUST' | null;
  isSenjaForcedCard?: boolean;
  isSenjaClaustrum?: boolean;
  karsaMask?: KarsaSinId | null;
  isKarsaFinale?: boolean;
  onPlaceOnTable: (cardId: TechniqueId) => void;
  onClose: () => void;
}

export const CardDetailTouchModal: React.FC<CardDetailTouchModalProps> = ({
  card: rawCard,
  isOpen,
  isPlayable,
  disabledReason,
  isFree,
  effectiveEnergy,
  effectiveStats,
  isSenjaRumination,
  isSenjaTitledActive,
  characterId,
  senjaMemoryStatus,
  isSenjaForcedCard,
  isSenjaClaustrum,
  karsaMask,
  isKarsaFinale,
  onPlaceOnTable,
  onClose,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const card = rawCard ? localizeTechnique(rawCard, locale) : null;
  if (!isOpen || !card) return null;

  const cardTier = getCardTier(card.rarity);
  const isDevil = card.id === 'TEK_38';

  const handleConfirm = () => {
    soundManager.playSfx('card');
    onPlaceOnTable(card.id);
    onClose();
  };

  const handleCancel = () => {
    soundManager.playCue('close');
    onClose();
  };

  return (
    <AnimatePresence>
      <ModalBackdrop zIndex="z-[110]" onClose={handleCancel}>
        <motion.div
          variants={modalVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="w-[680px] max-w-[95%] max-h-[920px] flex flex-col bg-[#FAF6EE] border-2 border-[#8C6D53] rounded-3xl p-6 shadow-2xl relative select-none overflow-hidden"
        >
          {/* Top Paper Highlight Stripe */}
          <div className="absolute top-0 inset-x-0 h-2 bg-[#8C6D53]" />

          {/* Header Bar */}
          <div className="flex items-center justify-between pb-3.5 border-b border-[#D4C3A3] mt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider">
                {t('cardDetailTouch.title', undefined, locale)}
              </span>
              <span
                className={`px-2 py-0.5 rounded border text-xs font-black uppercase ${
                  isDevil
                    ? 'border-purple-400 bg-purple-100 text-purple-900'
                    : getCardTierBadgeStyle(cardTier)
                }`}
              >
                {isDevil ? t('common.exclusive', undefined, locale) : tTier(cardTier, locale)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="p-1.5 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] text-[#3D2614] border border-[#CBB59D] transition-colors cursor-pointer"
              title={t('common.close', undefined, locale)}
            >
              <X size={18} />
            </button>
          </div>

          {/* Body Content: Card Visual + Details */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 py-4 overflow-y-auto custom-scrollbar flex-1">
            {/* Card Graphic View */}
            <div className="shrink-0 drop-shadow-md">
              <AnimeCardView
                card={card}
                isPlayable={isPlayable}
                isPlayed={false}
                isHovered={false}
                width={170}
                disabledReason={disabledReason}
                effectiveEnergy={effectiveEnergy}
                effectiveStats={effectiveStats}
                characterId={characterId}
                senjaMemoryStatus={senjaMemoryStatus}
                isSenjaForcedCard={isSenjaForcedCard}
                isSenjaClaustrum={isSenjaClaustrum}
                karsaMask={karsaMask}
                locale={locale}
              />
            </div>

            {/* Description & Attributes */}
            <div className="flex-1 flex flex-col gap-3 min-w-0 text-left">
              <div>
                <h3 className="text-xl sm:text-2xl font-black text-[#3D2614] leading-tight">
                  {cleanCardName(card.name)}
                </h3>
                <p className="text-xs font-bold text-[#7A583A] mt-0.5">
                  {card.description}
                </p>
                {characterId === 'CHR-15' && karsaMask && (() => {
                  const meta = KARSA_SINS_META[karsaMask];
                  const sinName = t(`karsa.sin_${karsaMask}_name`, undefined, locale);
                  return (
                    <div
                      className="mt-2 rounded-xl border-2 p-2.5 flex items-start gap-2.5"
                      style={{ backgroundColor: meta.paperTintHex, borderColor: meta.borderHex }}
                    >
                      <img src={KARSA_MASK_ICONS[karsaMask]} alt={sinName} className="w-8 h-8 object-contain shrink-0" />
                      <div className="text-xs leading-snug min-w-0">
                        <span className="font-black uppercase tracking-wider block" style={{ color: meta.accentHex }}>
                          {t('karsa.maskBadgeCard', { sin: sinName }, locale)}
                        </span>
                        <span className="block font-bold text-[#065F46]">+ {t(`karsa.sin_${karsaMask}_pos`, undefined, locale)}</span>
                        {!isKarsaFinale && (
                          <span className="block font-bold text-[#9F1239]">− {t(`karsa.sin_${karsaMask}_neg`, undefined, locale)}</span>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Stat Impact Grid (WYSIWYG-synchronized) */}
              {(() => {
                const effE = effectiveStats?.energy ?? effectiveEnergy ?? (isFree ? 0 : card.energy);
                const effJ = effectiveStats?.joy ?? card.joy;
                const effS = effectiveStats?.stress ?? card.stress;
                const effU = effectiveStats?.understanding ?? card.understanding;
                const effP = effectiveStats?.progress ?? card.progress;
                return (
                  <>
                    <div className="grid grid-cols-3 gap-2 text-xs font-black">
                      <div className="p-2 rounded-xl bg-[#5170FF]/10 border border-[#5170FF]/30 text-center">
                        <span className="block text-xs text-[#5170FF] font-black uppercase">
                          {t('common.energy', undefined, locale).toUpperCase()}
                        </span>
                        <span className="text-base text-[#5170FF]">
                          {isFree || effE === 0 ? `${t('common.free', undefined, locale)} (0⚡)` : effE > 0 ? `+${effE}` : effE}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#F0E714]/15 border border-[#F0E714]/40 text-center">
                        <span className="block text-xs text-[#854D0E] font-black uppercase">
                          {t('common.joy', undefined, locale).toUpperCase()}
                        </span>
                        <span className="text-base text-[#854D0E]">
                          {effJ > 0 ? `+${effJ}` : effJ}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#FF3600]/10 border border-[#FF3600]/30 text-center">
                        <span className="block text-xs text-[#FF3600] font-black uppercase">
                          {t('common.stress', undefined, locale).toUpperCase()}
                        </span>
                        <span className="text-base text-[#FF3600]">
                          {effS > 0 ? `+${effS}` : effS}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-black">
                      <div className="p-2 rounded-xl bg-[#FF976A]/10 border border-[#FF976A]/30 flex justify-between items-center px-3">
                        <span className="text-[#9A3412]">{t('common.understanding', undefined, locale)}</span>
                        <span className="text-[#EA580C] text-sm font-black">+{effU} pt</span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#FF73FE]/10 border border-[#FF73FE]/30 flex justify-between items-center px-3">
                        <span className="text-[#86198F]">{t('common.progress', undefined, locale)}</span>
                        <span className="text-[#C026D3] text-sm font-black">+{effP} pt</span>
                      </div>
                    </div>
                  </>
                );
              })()}

              {/* Titled Flat-Only Notice + Special Effect Box */}
              {(() => {
                const isNegThought = isSenjaNegativeThoughtCard(card.id);
                const isSpecialMuted =
                  Boolean(isSenjaTitledActive) && !isNegThought && !isFallacyCard(card.id) && card.isPlayable !== false;
                const displayedSpecialEffect =
                  isNegThought && isSenjaRumination !== undefined
                    ? (getSenjaNegativeThoughtSpecialEffect(card.id, isSenjaRumination, locale) ?? card.specialEffect)
                    : card.specialEffect;
                return (
                  <>
                    {isSpecialMuted && (
                      <div className="p-2.5 rounded-xl bg-[#EFECE6] border border-[#78716C] text-xs font-black text-[#292524]">
                        {t('senja.titledActiveNotice', undefined, locale)}
                      </div>
                    )}
                    {displayedSpecialEffect && (
                      <div className="p-3 rounded-xl bg-[#FAF0E6] border border-[#D4C3A3] text-xs font-bold text-[#3D2614] flex items-start gap-2">
                        <Sparkles size={16} className="text-[#B45309] shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-black text-[#B45309] uppercase tracking-wider block mb-0.5">
                            {t('cardInspector.specialEffectTitle', undefined, locale)}:
                          </span>
                          <p className={`leading-snug whitespace-pre-line ${isSpecialMuted ? 'opacity-50 line-through' : ''}`}>
                            {displayedSpecialEffect}
                          </p>
                        </div>
                      </div>
                    )}
                    {characterId === 'CHR-14' && (senjaMemoryStatus || isSenjaForcedCard || isSenjaClaustrum) && (
                      <div className="p-3 rounded-xl bg-[#EEF2FF] border border-[#818CF8] text-xs font-semibold text-[#1E1B4B] space-y-1.5">
                        <span className="text-xs font-black text-[#3730A3] uppercase tracking-wider block">
                          {t('senja.badgeInfoTitle', undefined, locale)}
                        </span>
                        {isSenjaForcedCard && (
                          <p className="leading-snug">• {t('senja.forcedCardInfo', undefined, locale)}</p>
                        )}
                        {senjaMemoryStatus === 'POSITIVE_3X' && (
                          <p className="leading-snug text-[#065F46]">• {t('senja.memoryPositiveInfo', undefined, locale)}</p>
                        )}
                        {senjaMemoryStatus === 'NEGATIVE_EXHAUST' && (
                          <p className="leading-snug text-[#9F1239]">• {t('senja.memoryExhaustInfo', undefined, locale)}</p>
                        )}
                        {isSenjaClaustrum && (
                          <p className="leading-snug text-[#312E81]">• {t('senja.claustrumInfo', undefined, locale)}</p>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}

              {/* Disabled Alert if cannot be played */}
              {!isPlayable && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-xs font-black text-rose-800 flex items-center gap-2">
                  <span>⚠️</span>
                  <span>{disabledReason ?? t('cardDetailTouch.notEligible', undefined, locale)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons Footer */}
          <div className="pt-3 border-t border-[#D4C3A3] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleCancel}
              className="px-5 py-3 rounded-xl bg-[#FAF6EE] hover:bg-[#F5EFE6] border-2 border-[#D4C3A3] text-xs font-black text-[#5C3D24] uppercase tracking-wider cursor-pointer transition-all active:scale-95"
            >
              {t('cardDetailTouch.returnBtn', undefined, locale)}
            </button>

            <button
              type="button"
              disabled={!isPlayable}
              onClick={handleConfirm}
              className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-md transition-all active:scale-95 ${
                isPlayable
                  ? 'bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] cursor-pointer flat-sheen border border-[#8C6D53]'
                  : 'bg-stone-300 text-stone-500 cursor-not-allowed border border-stone-400'
              }`}
            >
              <Check size={16} />
              <span>{t('cardDetailTouch.placeOnDesk', undefined, locale)}</span>
            </button>
          </div>
        </motion.div>
      </ModalBackdrop>
    </AnimatePresence>
  );
};
