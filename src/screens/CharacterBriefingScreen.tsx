// src/screens/CharacterBriefingScreen.tsx — Single-page Profile & Ability Briefing for Expo Version
import React, { useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Sparkles,
  Check,
  ShieldAlert,
  Award,
  BookOpen,
  ArrowRight,
  Lightbulb,
} from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { CrystalBackdrop } from '../components/CrystalBackdrop';
import { getCharacterAsset } from '../data/assetMap';
import { CHARACTER_BRIEFINGS, CHARACTER_THEMES } from '../data/characterBriefingData';
import { EXPO_CHARACTER_UI_OVERRIDES, isExpoCharacterId, type ExpoCharacterId } from '../data/expoConfig';
import { getMbtiCampusInsight } from '../data/mbtiProfileData';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import karakterJson from '../data/karakter.json';
import type { CharacterData, CharacterId } from '../data/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeCharacter, localizeBriefing } from '../engine/i18n';

interface CharacterBriefingScreenProps {
  characterId: CharacterId;
  onBack: () => void;
  onConfirmStart: (characterId: CharacterId) => void;
}

const Paperclip: React.FC<{ className?: string; color?: string }> = ({ className = '', color = '#8C6D53' }) => (
  <svg viewBox="0 0 20 42" fill="none" className={`w-3.5 h-8 select-none pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)] ${className}`}>
    <path d="M10 3 C5 3 3 6 3 12 L3 32 C3 37 6 40 10.5 40 C15 40 17.5 37 17.5 32 L17.5 10 C17.5 7 15.5 5 12 5 C8.5 5 7 7 7 10 L7 28 C7 30 8 31 10 31 C12 31 13 30 13 28 L13 11" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CharacterBriefingScreen: React.FC<CharacterBriefingScreenProps> = ({
  characterId,
  onBack,
  onConfirmStart,
}) => {
  const locale = useSettingsStore((s) => s.locale);

  const allCharacters = [...(karakterJson as CharacterData[]), ...EXPERT_CHARACTERS];
  const charData = allCharacters.find((c) => c.id === characterId) ?? allCharacters[0];
  const localizedChar = localizeCharacter(charData, locale);
  const asset = getCharacterAsset(characterId);
  const theme = CHARACTER_THEMES[characterId];
  const rawBriefing = CHARACTER_BRIEFINGS[characterId];
  const expoOverride = isExpoCharacterId(characterId)
    ? EXPO_CHARACTER_UI_OVERRIDES[characterId as ExpoCharacterId]
    : undefined;
  const displaySks = expoOverride ? expoOverride.sks : charData.totalSks;

  const mbtiInsight = useMemo(() => getMbtiCampusInsight(charData.mbti, locale), [charData.mbti, locale]);
  const briefingInfo = useMemo(() => {
    if (!rawBriefing) return undefined;
    return localizeBriefing(rawBriefing, locale);
  }, [rawBriefing, locale]);

  useEffect(() => {
    if (charData?.isComingSoon || !isExpoCharacterId(characterId)) {
      onBack();
    }
  }, [charData?.isComingSoon, characterId, onBack]);

  const positiveSummary = expoOverride
    ? (locale === 'en' ? expoOverride.positiveEn : expoOverride.positiveId)
    : (briefingInfo?.laymanSkill.summary ?? localizedChar.positiveTrait ?? charData.positiveTrait);

  const negativeSummary = expoOverride
    ? (locale === 'en' ? expoOverride.negativeEn : expoOverride.negativeId)
    : (briefingInfo?.laymanSkill.challengeDesc ?? localizedChar.negativeTrait ?? charData.negativeTrait);

  return (
    <div className="relative w-full h-full flex flex-col justify-between px-10 py-5 bg-[var(--color-paper-cream)] overflow-hidden select-none">
      <div className="absolute inset-0 pointer-events-none">
        <CrystalBackdrop src={asset.bg} />
      </div>

      {/* Header Plaque */}
      <div className="relative z-30 flex items-center justify-between pb-1 shrink-0">
        <div className="relative group">
          <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#D4C3A3] rounded-2xl -z-10" />
          <div className="flex items-center gap-5 px-5 py-2.5 rounded-2xl bg-[#FAF6EE] border-2 border-[#D4C3A3] shadow-xs">
            <button
              type="button"
              onClick={() => { soundManager.playSfx('click'); onBack(); }}
              className="px-5 h-11 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#3D2614] text-sm font-black flex items-center gap-2 cursor-pointer transition-all flat-sheen"
            >
              <ArrowLeft size={18} />
              <span>{t('characterBriefing.backToSelect', undefined, locale)}</span>
            </button>
            <div className="h-7 w-0.5 bg-[#D4C3A3]" />
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-black tracking-widest text-[#FAF6EE] px-3 py-0.5 rounded uppercase" style={{ backgroundColor: theme.primary }}>
                  {t('characterBriefing.headerTag', undefined, locale)}
                </span>
                <h2 className="text-2xl font-black text-[#3D2614] tracking-wide">
                  {t('characterBriefing.tabProfile', undefined, locale)}
                </h2>
              </div>
              <span className="text-sm text-[#7A583A] font-bold tracking-wider">
                {t('expo.charSelect.missionNote', undefined, locale)}
              </span>
            </div>
          </div>
        </div>

        {/* Character Quick Identity Badge */}
        <div className="relative">
          <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#D4C3A3] rounded-2xl -z-10" />
          <div className="flex items-center gap-4 px-5 py-2 rounded-2xl bg-[#FAF6EE] border-2 border-[#D4C3A3] shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-white border border-[#D4C3A3] overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
              <img src={asset.sprite} alt={localizedChar.name} className="h-full w-auto object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xl font-black text-[#3D2614]">{localizedChar.name}</span>
                <span className="text-xs font-black px-2.5 py-0.5 rounded text-white" style={{ backgroundColor: theme.primary }}>{localizedChar.faculty}</span>
                <span className="text-xs font-black px-2.5 py-0.5 rounded bg-[#EADBCE] text-[#5C3D28]">{charData.mbti}</span>
              </div>
              <p className="text-sm font-bold text-[#7A583A]">{localizedChar.major} &mdash; <strong className="text-[#3D2614]">{t('common.totalSks', { sks: displaySks }, locale)}</strong></p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Single-Page Container */}
      <div className="relative z-20 flex-1 flex flex-col min-h-0 mt-3 mb-2">
        <div className="relative flex-1 bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-6 shadow-xl flex flex-col min-h-0 overflow-hidden">
          <Paperclip className="absolute -top-2 right-6 z-40" color={theme.primary} />

          <div className="flex-1 flex gap-8 items-stretch min-h-0">
            {/* Left Column: Sprite & Vitality */}
            <div className="w-[430px] shrink-0 flex flex-col justify-between rounded-2xl bg-[#F5EFE6] border-2 border-[#CBB59D] p-5 shadow-xs">
              <div className="relative flex-1 flex items-center justify-center overflow-hidden rounded-xl bg-white border-2 border-[#D4C3A3] mb-4">
                <img
                  src={asset.sprite}
                  alt={charData.name}
                  className="h-[430px] w-auto max-w-none object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.25)] scale-110 -translate-y-2 pointer-events-none"
                />
                <div className="absolute top-3 left-3 bg-[#3D2614] text-white px-3.5 py-1 rounded-lg text-sm font-black shadow-xs">
                  {charData.mbti} &middot; {charData.faculty}
                </div>
              </div>

              <div className="space-y-3 bg-[#FAF6EE] p-4 rounded-xl border border-[#D4C3A3]">
                <span className="text-xs font-black uppercase tracking-wider text-[#8C6D53] block mb-1">
                  {t('characterBriefing.vitalityTitle', undefined, locale)}
                </span>
                {[
                  { label: t('characterBriefing.vitalInitialEnergy', undefined, locale), val: charData.initialEnergy, icon: '⚡', bar: 'bg-[#1D4ED8]', text: 'text-[#1D4ED8]' },
                  { label: t('characterBriefing.vitalInitialJoy', undefined, locale), val: charData.initialJoy, icon: '★', bar: 'bg-[#D97706]', text: 'text-[#D97706]' },
                  { label: t('characterBriefing.vitalInitialStress', undefined, locale), val: charData.initialStress, icon: '⚠', bar: 'bg-[#B91C1C]', text: 'text-[#B91C1C]' },
                ].map((s) => (
                  <div key={s.label} className="flex items-center gap-2 text-base font-black">
                    <span className={`w-36 flex items-center gap-1.5 ${s.text}`}><span>{s.icon}</span><span>{s.label}</span></span>
                    <div className="flex-1 h-4 bg-[#EADBCE] rounded-full overflow-hidden border border-[#D4C3A3]">
                      <div className={`h-full ${s.bar} rounded-full`} style={{ width: `${(s.val / 10) * 100}%` }} />
                    </div>
                    <span className="w-12 text-right text-[#3D2614] font-black text-base">{s.val}/10</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Background, MBTI, Concise Trait & Advice */}
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-3 space-y-4">
              <div className="p-5 rounded-xl bg-white border-2 border-[#D4C3A3] shadow-xs">
                <div className="flex items-center gap-2.5 mb-2">
                  <Sparkles size={20} style={{ color: theme.primary }} />
                  <h3 className="text-lg font-black text-[#3D2614] uppercase tracking-wider">
                    {t('characterBriefing.backgroundTitle', undefined, locale)}
                  </h3>
                </div>
                <p className="text-base text-[#3D2614] leading-relaxed font-semibold">
                  {localizedChar.description ?? charData.description}
                </p>
              </div>

              {mbtiInsight && (
                <div className="p-5 rounded-xl bg-[#F5EFE6] border-2 border-[#D4C3A3] shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b-2 border-[#D4C3A3] pb-2">
                    <div className="flex items-center gap-2.5">
                      <BookOpen size={20} style={{ color: theme.primary }} />
                      <h4 className="text-lg font-black text-[#3D2614] uppercase tracking-wider">
                        {t('characterBriefing.mbtiSectionTitle', { mbti: mbtiInsight.mbti }, locale)}
                      </h4>
                    </div>
                    <span className="text-sm font-black px-3 py-0.5 rounded text-white" style={{ backgroundColor: theme.primary }}>
                      {mbtiInsight.mbti}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3]">
                      <span className="block text-sm font-black uppercase tracking-wider text-[#5C3D24] mb-1">
                        {t('characterBriefing.mbtiEnergyFocusLabel', undefined, locale)}
                      </span>
                      <p className="text-base font-semibold text-[#3D2614] leading-snug">
                        {mbtiInsight.energyAndFocus}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
                      <span className="block text-sm font-black uppercase tracking-wider text-[#991B1B] mb-1">
                        {t('characterBriefing.mbtiTrapLabel', undefined, locale)}
                      </span>
                      <p className="text-base font-semibold text-[#7F1D1D] leading-snug">
                        {mbtiInsight.procrastinationTrap}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Concise Trait Card */}
              <div className="p-5 rounded-xl bg-[#FFFBEB] border-2 border-[#FDE68A] space-y-3 shadow-xs">
                <div className="flex items-center justify-between border-b-2 border-[#FDE68A] pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <Award size={22} className="text-[#B45309]" />
                    <h3 className="text-xl font-black text-[#92400E]">
                      {briefingInfo?.laymanSkill.skillName ?? localizedChar.traitName ?? charData.traitName}
                    </h3>
                  </div>
                  <span className="text-xs font-black uppercase text-[#B45309] bg-white px-3 py-1 rounded border border-[#FDE68A]">
                    {t('characterBriefing.laymanGuideBadge', undefined, locale)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#86EFAC]">
                    <div className="flex items-center gap-1.5 text-[#166534] font-black text-sm uppercase mb-1">
                      <Check size={17} className="shrink-0" />
                      <span>{t('characterBriefing.advantageTitle', undefined, locale)}</span>
                    </div>
                    <p className="text-base font-semibold text-[#14532D] leading-snug">
                      {positiveSummary}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
                    <div className="flex items-center gap-1.5 text-[#991B1B] font-black text-sm uppercase mb-1">
                      <ShieldAlert size={17} className="shrink-0" />
                      <span>{t('characterBriefing.challengeTitle', undefined, locale)}</span>
                    </div>
                    <p className="text-base font-semibold text-[#7F1D1D] leading-snug">
                      {negativeSummary}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#86EFAC] flex items-start gap-3.5 shadow-xs">
                <Lightbulb size={22} className="text-[#15803D] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-[#15803D] block mb-0.5">
                    {t('characterBriefing.adviceTitle', undefined, locale)}
                  </span>
                  <p className="text-base font-bold text-[#14532D] leading-snug">
                    {briefingInfo?.laymanSkill.studentAdvice ?? 'Jaga keseimbangan antara energi dan progres tugas setiap hari.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Dock */}
      <div className="relative z-30 flex items-center justify-between pt-1 shrink-0">
        <button
          type="button"
          onClick={() => { soundManager.playSfx('click'); onBack(); }}
          className="px-7 h-14 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#3D2614] text-base font-black flex items-center gap-2.5 cursor-pointer transition-all flat-sheen"
        >
          <ArrowLeft size={20} />
          <span>{t('characterSelect.backToMenu', undefined, locale)}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundManager.playCue('select');
            onConfirmStart(characterId);
          }}
          className="px-10 h-14 rounded-xl bg-[#3D2614] hover:bg-[#5C3D28] text-[#FAF6EE] text-lg font-black uppercase tracking-wider flex items-center gap-3 cursor-pointer flat-sheen shadow-lg"
          style={{ borderLeft: `4px solid ${theme.primary}` }}
        >
          <span>{t('expo.home.startCta', undefined, locale)}</span>
          <ArrowRight size={22} />
        </button>
      </div>
    </div>
  );
};
