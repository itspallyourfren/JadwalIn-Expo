// src/components/CardInspectorPanel.tsx - Glassy Anime Asymmetric Geometric Card Inspector
import React from 'react';
import { motion } from 'framer-motion';
import { Clock, Sparkles, Pin, AlertTriangle } from 'lucide-react';
import { isFallacyCard } from '../data/fallacyCards';
import { getSenjaNegativeThoughtSpecialEffect, isSenjaNegativeThoughtCard } from '../data/senjaCards';
import type { KarsaSinId, SeruniNoteType, TechniqueData } from '../data/types';
import { KARSA_MASK_ICONS } from '../data/assetMap';
import { KARSA_SINS_META } from '../data/karsaCards';
import { getCardTier, getCardTierBadgeStyle } from '../engine/deck';
import { getStatColor, type EffectiveCardStats, type StatOutcomeStatus } from '../engine/technique';
import { useSettingsStore } from '../store/useSettingsStore';
import { localizeTechnique, cleanCardName, t, tTier, tPhase } from '../engine/i18n';
import { SERUNI_NOTE_COLORS, SeruniNoteGlyphSvg, TrebleClefSvg } from './SeruniMusicNotesSvg';

interface CardInspectorPanelProps {
  card: TechniqueData;
  isLocked: boolean;
  isFree?: boolean;
  effectiveEnergy?: number;
  effectiveStats?: EffectiveCardStats;
  seruniNote?: SeruniNoteType | null;
  seruniIsScoreReady?: boolean;
  isSenjaRumination?: boolean;
  isSenjaTitledActive?: boolean;
  senjaMemoryStatus?: 'POSITIVE_3X' | 'NEGATIVE_EXHAUST' | null;
  isSenjaForcedCard?: boolean;
  isSenjaClaustrum?: boolean;
  karsaMask?: KarsaSinId | null;
  isKarsaFinale?: boolean;
}

export const CardInspectorPanel: React.FC<CardInspectorPanelProps> = ({
  card: rawCard,
  isLocked,
  isFree,
  effectiveEnergy,
  effectiveStats,
  seruniNote,
  seruniIsScoreReady,
  isSenjaRumination,
  isSenjaTitledActive,
  senjaMemoryStatus,
  isSenjaForcedCard,
  isSenjaClaustrum,
  karsaMask,
  isKarsaFinale,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const card = localizeTechnique(rawCard, locale);
  const isDisguisedDevil = card.id === 'TEK_38';
  const isNegThought = isSenjaNegativeThoughtCard(card.id);
  const isFallacy = isFallacyCard(card.id) || isNegThought || card.isPlayable === false;
  const cardTier = getCardTier(card.rarity);

  const effEnergy = effectiveStats?.energy ?? (effectiveEnergy !== undefined ? effectiveEnergy : (isFree ? 0 : card.energy));
  const effJoy = effectiveStats?.joy ?? card.joy;
  const effStress = effectiveStats?.stress ?? card.stress;
  const effUnd = effectiveStats?.understanding ?? card.understanding;
  const effProg = effectiveStats?.progress ?? card.progress;

  const energyStatus: StatOutcomeStatus = effectiveStats?.status.energy ?? (
    effEnergy !== card.energy ? (effEnergy > card.energy ? 'buff' : 'debuff') : 'neutral'
  );
  const joyStatus: StatOutcomeStatus = effectiveStats?.status.joy ?? (
    effJoy !== card.joy ? (effJoy > card.joy ? 'buff' : 'debuff') : 'neutral'
  );
  const stressStatus: StatOutcomeStatus = effectiveStats?.status.stress ?? (
    effStress !== card.stress ? (effStress < card.stress ? 'buff' : 'debuff') : 'neutral'
  );
  const undStatus: StatOutcomeStatus = effectiveStats?.status.understanding ?? (
    effUnd !== card.understanding ? (effUnd > card.understanding ? 'buff' : 'debuff') : 'neutral'
  );
  const progStatus: StatOutcomeStatus = effectiveStats?.status.progress ?? (
    effProg !== card.progress ? (effProg > card.progress ? 'buff' : 'debuff') : 'neutral'
  );

  const getPulseClass = (status: StatOutcomeStatus) => {
    if (status === 'buff') return 'stat-pulse-buff';
    if (status === 'debuff') return 'stat-pulse-debuff';
    return '';
  };

  const energyColor = isDisguisedDevil ? '#5170FF' : getStatColor('energy', energyStatus);
  const joyColor = isDisguisedDevil ? '#854D0E' : (joyStatus === 'buff' ? '#16a34a' : (joyStatus === 'debuff' ? '#ff3600' : '#854D0E'));
  const stressColor = isDisguisedDevil ? '#FF3600' : (stressStatus === 'buff' ? '#16a34a' : (stressStatus === 'debuff' ? '#ff3600' : '#FF3600'));
  const undColor = isDisguisedDevil ? '#EA580C' : (undStatus === 'buff' ? '#16a34a' : (undStatus === 'debuff' ? '#ff3600' : '#EA580C'));
  const progColor = isDisguisedDevil ? '#C026D3' : (progStatus === 'buff' ? '#16a34a' : (progStatus === 'debuff' ? '#ff3600' : '#C026D3'));

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.96 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`w-[580px] max-w-full rounded-2xl p-6 text-left select-none relative overflow-hidden transition-colors duration-150 border-2 bg-[var(--color-paper-cream)] ${
        isLocked
          ? 'border-[var(--color-accent-amber)]'
          : 'border-[var(--color-coffee-roast)]'
      }`}
    >
      {/* Top Paper Header Border */}
      <div
        className={`absolute top-0 inset-x-0 h-1.5 transition-colors ${
          isLocked ? 'bg-[var(--color-accent-amber)]' : 'bg-[var(--color-coffee-roast)]'
        }`}
      />

      {/* Header: Title & Badges */}
      <div id="tutorial-inspector-header" className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--color-coffee-roast)]/20 mt-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-leather-cedar)] mb-1">
            {isLocked && <Pin size={16} className="text-[var(--color-accent-amber)]" />}
            <span
              className={`px-2 py-0.5 rounded border text-sm font-black uppercase ${
                isNegThought
                  ? 'border-stone-700 bg-stone-200 text-stone-900'
                  : isFallacy
                  ? 'border-rose-500 bg-rose-100 text-rose-900'
                  : isDisguisedDevil
                  ? 'border-purple-400 bg-purple-100 text-purple-900'
                  : getCardTierBadgeStyle(cardTier)
              }`}
            >
              {isNegThought ? t('senja.negThoughtBadge', undefined, locale) : isFallacy ? t('cardInspector.fallacyBadge', undefined, locale) : isDisguisedDevil ? '???' : tTier(cardTier, locale)}
            </span>
          </div>
          <h3 className="text-2xl font-black text-[var(--color-ink)] leading-tight truncate">
            {isDisguisedDevil ? 'The Devil Himself' : cleanCardName(card.name)}
          </h3>
          {(seruniIsScoreReady || seruniNote) && (
            <div
              className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-xs font-black"
              style={
                seruniIsScoreReady
                  ? { backgroundColor: '#FEF3C7', borderColor: '#B45309', color: '#78350F' }
                  : {
                      backgroundColor: SERUNI_NOTE_COLORS[seruniNote!].bg,
                      borderColor: SERUNI_NOTE_COLORS[seruniNote!].fill,
                      color: SERUNI_NOTE_COLORS[seruniNote!].ink,
                    }
              }
            >
              {seruniIsScoreReady ? (
                <>
                  <TrebleClefSvg size={13} color="#B45309" />
                  <span>{t('seruni.inspectorConductorBadge', undefined, locale)}</span>
                </>
              ) : (
                <>
                  <SeruniNoteGlyphSvg note={seruniNote!} size={16} />
                  <span>{t('seruni.inspectorNoteBadge', { note: seruniNote! }, locale)}</span>
                </>
              )}
            </div>
          )}
          {karsaMask && (() => {
            const kMeta = KARSA_SINS_META[karsaMask];
            const kName = t(`karsa.sin_${karsaMask}_name`, undefined, locale);
            return (
              <div
                className="mt-1.5 rounded-xl border-2 px-2.5 py-1.5 flex items-center gap-2"
                style={{ backgroundColor: kMeta.paperTintHex, borderColor: kMeta.borderHex }}
              >
                <span
                  className="w-6 h-6 rounded-md border flex items-center justify-center bg-[#FAF6EE] shrink-0"
                  style={{ borderColor: kMeta.borderHex }}
                >
                  <img src={KARSA_MASK_ICONS[karsaMask]} alt={kName} className="w-5 h-5 object-contain" />
                </span>
                <div className="min-w-0 text-xs leading-tight">
                  <span className="font-black uppercase tracking-wider" style={{ color: kMeta.accentHex }}>
                    {t('karsa.maskBadgeCard', { sin: kName }, locale)}
                  </span>
                  <span className="block font-bold text-[#065F46] leading-snug">
                    + {t(`karsa.sin_${karsaMask}_pos`, undefined, locale)}
                  </span>
                  {isKarsaFinale && (
                    <span className="block font-black text-[#047857]">
                      {t('karsa.finaleBuffOnlyTag', undefined, locale)}
                    </span>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        <div className="shrink-0 flex items-center gap-1.5 text-sm font-bold text-[var(--color-ink)] bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 px-3 py-1.5 rounded-lg mt-0.5">
          {isFallacy ? (
            <>
              <AlertTriangle size={16} className={isNegThought ? 'text-stone-800' : 'text-rose-700'} />
              <span className={`${isNegThought ? 'text-stone-900' : 'text-rose-800'} font-black`}>
                {isNegThought ? t('senja.negThoughtBadge', undefined, locale) : t('cardInspector.fallacyBadge', undefined, locale)}
              </span>
            </>
          ) : (
            <>
              <Clock size={16} className="text-[var(--color-leather-cedar)]" />
              <span>{isDisguisedDevil ? t('common.all', undefined, locale) : card.timeRequirement === 'Bebas' ? t('common.all', undefined, locale) : `${t('common.phase', undefined, locale)} ${tPhase(card.timeRequirement, locale)}`}</span>
            </>
          )}
        </div>
      </div>

      {isFallacy ? (
        <div className="py-3 border-b border-[var(--color-coffee-roast)]/20">
          <div className="rounded-xl bg-rose-50/90 border border-rose-300 px-4 py-3 text-base font-bold italic text-rose-950 leading-relaxed">
            "{card.description}"
          </div>
        </div>
      ) : (
        <>
          {/* Vital Stats Mini Badge Stamps: Energy, Joy, Stress */}
          <div id="tutorial-inspector-vitals" className="grid grid-cols-3 gap-3 py-3 border-b border-[var(--color-coffee-roast)]/20">
        <div
          className="border rounded-xl p-2.5 text-center transition-colors duration-150"
          style={{
            backgroundColor: `${energyColor}18`,
            borderColor: `${energyColor}66`,
          }}
        >
          <span className="block text-sm font-black mb-0.5" style={{ color: energyColor }}>
            {t('common.energy', undefined, locale).toUpperCase()}
          </span>
          <span
            className={`text-2xl font-black ${getPulseClass(energyStatus)}`}
            style={{
              color: energyColor,
              ['--stat-base-color' as any]: '#5170FF',
            }}
          >
            {isDisguisedDevil ? '0⚡' : isFree ? `${t('common.free', undefined, locale)} (0⚡)` : effEnergy > 0 ? `+${effEnergy}` : effEnergy}
          </span>
        </div>
        <div
          className="border rounded-xl p-2.5 text-center transition-colors duration-150"
          style={{
            backgroundColor: joyStatus === 'buff' ? '#16a34a18' : joyStatus === 'debuff' ? '#ff360018' : '#F0E71420',
            borderColor: joyStatus === 'buff' ? '#16a34a66' : joyStatus === 'debuff' ? '#ff360066' : '#F0E71480',
          }}
        >
          <span className="block text-sm font-black mb-0.5" style={{ color: joyColor }}>
            {t('common.joy', undefined, locale).toUpperCase()}
          </span>
          <span
            className={`text-2xl font-black ${getPulseClass(joyStatus)}`}
            style={{
              color: joyColor,
              ['--stat-base-color' as any]: '#854D0E',
            }}
          >
            {isDisguisedDevil ? '???' : effJoy > 0 ? `+${effJoy}` : effJoy}
          </span>
        </div>
        <div
          className="border rounded-xl p-2.5 text-center transition-colors duration-150"
          style={{
            backgroundColor: stressStatus === 'buff' ? '#16a34a18' : stressStatus === 'debuff' ? '#ff360018' : '#FF360015',
            borderColor: stressStatus === 'buff' ? '#16a34a66' : stressStatus === 'debuff' ? '#ff360066' : '#FF360060',
          }}
        >
          <span className="block text-sm font-black mb-0.5" style={{ color: stressColor }}>
            {t('common.stress', undefined, locale).toUpperCase()}
          </span>
          <span
            className={`text-2xl font-black ${getPulseClass(stressStatus)}`}
            style={{
              color: stressColor,
              ['--stat-base-color' as any]: '#FF3600',
            }}
          >
            {isDisguisedDevil ? '???' : effStress > 0 ? `+${effStress}` : effStress}
          </span>
        </div>
      </div>

      {/* Output Points Row: Pemahaman & Progres */}
      <div id="tutorial-inspector-output" className="grid grid-cols-2 gap-3 py-3 border-b border-[var(--color-coffee-roast)]/20">
        <div
          className="border rounded-xl px-4 py-2.5 flex items-center justify-between transition-colors duration-150"
          style={{
            backgroundColor: undStatus === 'buff' ? '#16a34a18' : undStatus === 'debuff' ? '#ff360018' : '#FF976A18',
            borderColor: undStatus === 'buff' ? '#16a34a66' : undStatus === 'debuff' ? '#ff360066' : '#FF976A66',
          }}
        >
          <span className="text-base font-bold text-[#9A3412]">
            {t('common.understanding', undefined, locale)}
          </span>
          <span
            className={`text-xl font-black ${getPulseClass(undStatus)}`}
            style={{
              color: undColor,
              ['--stat-base-color' as any]: '#EA580C',
            }}
          >
            {isDisguisedDevil ? '??? pt' : `+${effUnd} pt`}
          </span>
        </div>
        <div
          className="border rounded-xl px-4 py-2.5 flex items-center justify-between transition-colors duration-150"
          style={{
            backgroundColor: progStatus === 'buff' ? '#16a34a18' : progStatus === 'debuff' ? '#ff360018' : '#FF73FE18',
            borderColor: progStatus === 'buff' ? '#16a34a66' : progStatus === 'debuff' ? '#ff360066' : '#FF73FE66',
          }}
        >
          <span className="text-base font-bold text-[#86198F]">
            {t('common.progress', undefined, locale)}
          </span>
          <span
            className={`text-xl font-black ${getPulseClass(progStatus)}`}
            style={{
              color: progColor,
              ['--stat-base-color' as any]: '#C026D3',
            }}
          >
            {isDisguisedDevil ? '??? pt' : `+${effProg} pt`}
          </span>
        </div>
      </div>
        </>
      )}

      {/* Special Effect & Mechanics Footer */}
      <div id="tutorial-inspector-footer" className="py-3 space-y-2">
        {isSenjaTitledActive && !isFallacy && !isDisguisedDevil && (
          <div className="bg-[#EFECE6] border-2 border-[#78716C] rounded-xl px-3.5 py-2 text-xs font-black text-[#292524] flex items-start gap-2">
            <AlertTriangle size={16} className="text-[#57534E] shrink-0 mt-0.5" />
            <span className="leading-snug">{t('senja.titledActiveNotice', undefined, locale)}</span>
          </div>
        )}
        {(() => {
          const displayedSpecialEffect =
            isNegThought && isSenjaRumination !== undefined
              ? (getSenjaNegativeThoughtSpecialEffect(card.id, isSenjaRumination, locale) ?? card.specialEffect)
              : card.specialEffect;
          if (isDisguisedDevil) {
            return (
              <div className="bg-[var(--color-paper-warm)] border border-[#B45309]/50 rounded-xl p-3.5 text-[var(--color-ink)] text-base leading-relaxed flex items-start gap-2.5 shadow-xs">
                <Sparkles size={18} className="text-[#B45309] shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <span className="font-black text-sm text-[#B45309] uppercase tracking-wider block mb-1">
                    {t('cardInspector.specialEffectTitle', undefined, locale)}
                  </span>
                  <p className="text-[var(--color-ink)] font-black text-xl tracking-widest leading-relaxed">
                    ???
                  </p>
                </div>
              </div>
            );
          }
          if (displayedSpecialEffect) {
            const isMutedByTitled = Boolean(isSenjaTitledActive && !isFallacy);
            return (
              <div className="bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 rounded-xl p-3.5 text-[var(--color-ink)] text-base leading-relaxed flex items-start gap-2.5 shadow-xs">
                <Sparkles size={18} className="text-[#B45309] shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <span className="font-black text-sm text-[var(--color-coffee-roast)] uppercase tracking-wider block mb-1">
                    {t('cardInspector.specialEffectTitle', undefined, locale)}
                  </span>
                  <p
                    className={`text-[var(--color-ink)] font-semibold whitespace-pre-line text-base leading-relaxed ${
                      isMutedByTitled ? 'opacity-50 line-through' : ''
                    }`}
                  >
                    {displayedSpecialEffect}
                  </p>
                </div>
              </div>
            );
          }
          return (
            <div className="bg-[var(--color-paper-warm)]/60 border border-[var(--color-coffee-roast)]/20 rounded-xl p-3 text-sm text-[var(--color-ink-muted)] italic">
              {t('cardInspector.noSpecialEffect', undefined, locale)}
            </div>
          );
        })()}
        {(senjaMemoryStatus || isSenjaForcedCard || isSenjaClaustrum) && (
          <div className="bg-[#EEF2FF] border-2 border-[#818CF8] rounded-xl p-3 text-[#1E1B4B] space-y-1.5">
            <span className="font-black text-xs text-[#3730A3] uppercase tracking-wider block">
              {t('senja.badgeInfoTitle', undefined, locale)}
            </span>
            {isSenjaForcedCard && (
              <p className="text-sm font-semibold leading-snug text-[#78350F]">
                • {t('senja.forcedCardInfo', undefined, locale)}
              </p>
            )}
            {senjaMemoryStatus === 'POSITIVE_3X' && (
              <p className="text-sm font-semibold leading-snug text-[#065F46]">
                • {t('senja.memoryPositiveInfo', undefined, locale)}
              </p>
            )}
            {senjaMemoryStatus === 'NEGATIVE_EXHAUST' && (
              <p className="text-sm font-semibold leading-snug text-[#9F1239]">
                • {t('senja.memoryExhaustInfo', undefined, locale)}
              </p>
            )}
            {isSenjaClaustrum && (
              <p className="text-sm font-semibold leading-snug text-[#312E81]">
                • {t('senja.claustrumInfo', undefined, locale)}
              </p>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};
