import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Play, Sparkles, Check, ShieldAlert, Award, Lock, Maximize, Minimize, ExternalLink } from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { CrystalBackdrop } from '../components/CrystalBackdrop';
import { getCharacterAsset } from '../data/assetMap';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import karakterJson from '../data/karakter.json';
import type { CharacterData, CharacterId } from '../data/types';
import { toggleFullscreen, isFullscreenActive, addFullscreenChangeListener } from '../engine/fullscreen';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeCharacter, localizeBriefing } from '../engine/i18n';

// Flat Stationery Accessories (School Utility & Student Notebook)
const Paperclip: React.FC<{ className?: string; color?: string }> = ({ className = '', color = '#8C6D53' }) => (
  <svg viewBox="0 0 20 42" fill="none" className={`w-3.5 h-8 select-none pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)] ${className}`}>
    <path d="M10 3 C5 3 3 6 3 12 L3 32 C3 37 6 40 10.5 40 C15 40 17.5 37 17.5 32 L17.5 10 C17.5 7 15.5 5 12 5 C8.5 5 7 7 7 10 L7 28 C7 30 8 31 10 31 C12 31 13 30 13 28 L13 11" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

import { CHARACTER_THEMES, CHARACTER_BRIEFINGS } from '../data/characterBriefingData';
import { EXPO_CHARACTER_UI_OVERRIDES, EXPO_MAIN_GAME_URL, isExpoCharacterId, type ExpoCharacterId } from '../data/expoConfig';

interface CharacterSelectScreenProps {
  onProceedToBriefing: (charId: CharacterId) => void;
  onBack: () => void;
}

export const CharacterSelectScreen: React.FC<CharacterSelectScreenProps> = ({
  onProceedToBriefing,
  onBack,
}) => {
  const [rosterTab, setRosterTab] = useState<'all' | 'regular' | 'expert'>('all');
  const locale = useSettingsStore((s) => s.locale);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [showInitialConfirmModal, setShowInitialConfirmModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => isFullscreenActive());

  useEffect(() => {
    return addFullscreenChangeListener((active) => setIsFullscreen(active));
  }, []);

  const regularRoster = (karakterJson as CharacterData[]).slice(0, 6);
  // Pisahkan: Expert Asli (CHR-07..12) + V3 (CHR-13..15) + Expert Varian (CHR-16..21)
  const expertRoster = EXPERT_CHARACTERS.filter((c) => ['CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12', 'CHR-13', 'CHR-14', 'CHR-15', 'CHR-16', 'CHR-17', 'CHR-18', 'CHR-19', 'CHR-20', 'CHR-21'].includes(c.id));
  // Santai / Reguler Varian (CHR-22..24) digabung ke Roster Reguler
  const easyRoster = EXPERT_CHARACTERS.filter((c) => ['CHR-22', 'CHR-23', 'CHR-24'].includes(c.id));
  const fullRegularRoster = [...regularRoster, ...easyRoster];

  const rawCharacters =
    rosterTab === 'regular'
      ? fullRegularRoster
      : rosterTab === 'expert'
      ? expertRoster
      : [...regularRoster, ...EXPERT_CHARACTERS];

  // Urutkan karakter yang terbuka di versi Expo (Raden, Nirmala, Bhumi) paling atas, lalu karakter Versi Penuh, lalu Coming Soon
  const characters = [...rawCharacters].sort((a, b) => {
    const aExpo = isExpoCharacterId(a.id) ? 0 : 1;
    const bExpo = isExpoCharacterId(b.id) ? 0 : 1;
    if (aExpo !== bExpo) return aExpo - bExpo;
    return Number(Boolean(a.isComingSoon)) - Number(Boolean(b.isComingSoon));
  });

  const current = characters[selectedIdx] ?? characters[0];
  const isCurrentExpoLocked = !isExpoCharacterId(current.id) || Boolean(current.isComingSoon);
  const currentExpoOverride = isExpoCharacterId(current.id) ? EXPO_CHARACTER_UI_OVERRIDES[current.id as ExpoCharacterId] : undefined;
  const currentDisplaySks = currentExpoOverride ? currentExpoOverride.sks : current.totalSks;
  const localizedCurrent = localizeCharacter(current, locale);
  const rawBrief = CHARACTER_BRIEFINGS[current.id];
  const currentBrief = rawBrief ? localizeBriefing(rawBrief, locale) : undefined;
  const currentAsset = getCharacterAsset(current.id);
  const currentTheme = CHARACTER_THEMES[current.id];

  const handleSelect = (idx: number) => {
    soundManager.playSfx('click');
    setSelectedIdx(idx);
  };

  const handleConfirm = () => {
    soundManager.playSfx('click');
    setShowInitialConfirmModal(true);
  };

  const prewarmCharacterAssets = (charId: CharacterId) => {
    try {
      const asset = getCharacterAsset(charId);
      const urls = [asset.bg, asset.splash, asset.sprite].filter(Boolean);
      if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'PREWARM_ASSETS',
          urls,
        });
      } else {
        urls.forEach((src) => {
          const img = new Image();
          img.src = src;
        });
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between px-10 pt-5 pb-4 bg-[var(--color-paper-cream)] overflow-hidden select-none">
      <div className="absolute inset-0 pointer-events-none">
        <CrystalBackdrop src={currentAsset.bg} />
      </div>

      {/* Header Plaque */}
      <div className="relative z-30 flex items-center justify-between pb-2 shrink-0">
        <div className="relative group">
          <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#D4C3A3] rounded-2xl -z-10" />
          <div className="flex items-center gap-5 px-5 py-3 rounded-2xl bg-[#FAF6EE] border-2 border-[#D4C3A3] shadow-xs">
            <button
              onClick={() => { soundManager.playSfx('click'); onBack(); }}
              className="px-4 h-10 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#3D2614] text-xs font-black flex items-center gap-2 cursor-pointer transition-all flat-sheen"
            >
              <ArrowLeft size={16} />
              <span>{t('characterSelect.backToMenu', undefined, locale)}</span>
            </button>
            <div className="h-6 w-0.5 bg-[#D4C3A3]" />
            <div>
              <h2 className="text-xl font-black text-[#3D2614] tracking-wide">
                {t('characterSelect.title', undefined, locale)}
              </h2>
              <span className="text-xs text-[#7A583A] font-bold tracking-wider">
                {t('characterSelect.subtitle', undefined, locale)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Header Cluster: Fullscreen Toggle */}
        <div className="flex items-center gap-3">
          <div className="relative group">
            <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#D4C3A3] rounded-2xl -z-10 group-hover:translate-x-2 group-hover:translate-y-2 transition-transform" />
            <button
              type="button"
              onClick={async () => {
                soundManager.playSfx('click');
                await toggleFullscreen();
              }}
              className="h-[46px] px-3.5 rounded-2xl bg-[#FAF6EE] hover:bg-[#F5EFE6] border-2 border-[#D4C3A3] hover:border-[#8C6D53] text-xs font-black text-[#5C3D24] flex items-center gap-1.5 cursor-pointer shadow-xs transition-all flat-sheen"
              title={isFullscreen ? t('characterSelect.fullscreenExit', undefined, locale) : t('characterSelect.fullscreenEnter', undefined, locale)}
            >
              {isFullscreen ? <Minimize size={16} className="text-[#B45309]" /> : <Maximize size={16} className="text-[#B45309]" />}
              <span className="text-xs uppercase tracking-wider">{isFullscreen ? t('characterSelect.fullscreenExit', undefined, locale) : t('characterSelect.fullscreenEnter', undefined, locale)}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-20 flex-1 flex gap-8 items-stretch min-h-0 mt-3 mb-1">
        {/* Kolom Kiri: Roster Mahasiswa */}
        <div className="w-[660px] shrink-0 flex flex-col justify-start pt-1 min-h-0">
          <div className="flex items-center gap-2 mb-2 px-1 shrink-0">
            <button
              type="button"
              onClick={() => { if (rosterTab !== 'all') { soundManager.playSfx('click'); setRosterTab('all'); setSelectedIdx(0); } }}
              className={`px-3 py-1 rounded-xl text-xs font-black tracking-wider transition-all cursor-pointer ${rosterTab === 'all' ? 'bg-[#3D2614] text-[#FAF6EE] shadow-xs' : 'bg-[#FAF6EE] text-[#7A583A] hover:bg-[#EADBCE] border border-[#CBB59D]'}`}
            >
              {t('characterSelect.allFilter', undefined, locale)} ({regularRoster.length + EXPERT_CHARACTERS.length})
            </button>
            <button
              type="button"
              onClick={() => { if (rosterTab !== 'regular') { soundManager.playSfx('click'); setRosterTab('regular'); setSelectedIdx(0); } }}
              className={`px-3 py-1 rounded-xl text-xs font-black tracking-wider transition-all cursor-pointer ${rosterTab === 'regular' ? 'bg-[#3D2614] text-[#FAF6EE] shadow-xs' : 'bg-[#FAF6EE] text-[#7A583A] hover:bg-[#EADBCE] border border-[#CBB59D]'}`}
            >
              {t('characterSelect.regularFilter', undefined, locale)} ({fullRegularRoster.length})
            </button>
            <button
              type="button"
              onClick={() => { if (rosterTab !== 'expert') { soundManager.playSfx('click'); setRosterTab('expert'); setSelectedIdx(0); } }}
              className={`px-3 py-1 rounded-xl text-xs font-black tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${rosterTab === 'expert' ? 'bg-[#3D2614] text-[#FAF6EE] shadow-xs' : 'bg-[#FAF6EE] text-[#7A583A] hover:bg-[#EADBCE] border border-[#CBB59D]'}`}
            >
              <span>{t('characterSelect.expertFilter', undefined, locale)} ({expertRoster.length})</span>
            </button>
            <div className="h-0.5 flex-1 bg-[#D4C3A3]/60 rounded-full" />
          </div>

          <div className="flex-1 overflow-y-auto pr-2 pb-6 pt-7 max-h-[860px]">
            <div className="grid grid-cols-3 gap-x-4 gap-y-7">
              {characters.map((c, i) => {
                const isSelected = i === selectedIdx;
                const localizedC = localizeCharacter(c, locale);
                const asset = getCharacterAsset(c.id);
                const theme = CHARACTER_THEMES[c.id];
                const isRegularMode =
                  regularRoster.some((r) => r.id === c.id) ||
                  easyRoster.some((r) => r.id === c.id);
                const isExpoLocked = !isExpoCharacterId(c.id) || Boolean(c.isComingSoon);

                return (
                  <div
                    key={c.id}
                    onMouseEnter={() => { if (!isSelected) soundManager.playSfx('hover'); }}
                    onClick={() => handleSelect(i)}
                    className={`relative group select-none transition-all duration-200 ${
                      isSelected
                        ? '-translate-y-3 z-30 cursor-pointer'
                        : 'hover:-translate-y-2 opacity-90 hover:opacity-100 z-10 hover:z-20 cursor-pointer'
                    }`}
                  >
                    <div
                      className={`absolute inset-0 rounded-2xl -z-10 transition-all duration-200 ${
                        isSelected
                          ? 'translate-x-2.5 translate-y-2.5 shadow-md'
                          : isExpoLocked
                          ? 'bg-[#B8B2A8] translate-x-1 translate-y-1'
                          : 'bg-[#D4C3A3] translate-x-1 translate-y-1 group-hover:translate-x-1.5 group-hover:translate-y-1.5 group-hover:bg-[#CBB59D]'
                      }`}
                      style={isSelected ? { backgroundColor: isExpoLocked ? '#78716C' : theme.primary } : undefined}
                    />
                    {isSelected && <Paperclip className="absolute -top-5 left-3 z-40" color={isExpoLocked ? '#78716C' : theme.primary} />}
                    <div
                      className={`relative h-[280px] w-full rounded-2xl flex flex-col justify-between transition-all duration-200 ${
                        isExpoLocked
                          ? isSelected
                            ? 'border-[3px] border-[#78716C] bg-[#EAE6DF] shadow-xl'
                            : 'border-2 border-[#C2BBB0] bg-[#EAE6DF] hover:border-[#78716C] hover:shadow-md'
                          : isSelected
                          ? 'border-[3px] bg-white shadow-xl'
                          : 'border-2 border-[#D4C3A3] bg-[#F5EFE6] hover:border-[#8C6D53] hover:shadow-md'
                      }`}
                      style={isSelected && !isExpoLocked ? { borderColor: theme.primary } : undefined}
                    >
                      <div className={`absolute inset-x-0 top-0 bottom-[62px] rounded-t-[13px] overflow-hidden transition-colors ${isExpoLocked ? 'bg-[#DCD8D0]' : isSelected ? 'bg-white' : theme.photoBg}`} />
                      <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between pointer-events-none">
                        <span
                          className={`text-xs font-black px-2 py-0.5 rounded border tracking-wider uppercase shadow-2xs ${
                            isExpoLocked
                              ? 'bg-[#D6D2CA] border-[#B2ACA2] text-[#57534E]'
                              : isRegularMode
                              ? 'bg-[#DCFCE7] border-[#4ADE80] text-[#166534]'
                              : 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
                          }`}
                        >
                          {isRegularMode
                            ? t('characterSelect.modeRegular', undefined, locale)
                            : t('characterSelect.modeExpert', undefined, locale)}
                        </span>
                        {isSelected ? (
                          <span className="text-white px-2 py-0.5 text-xs font-black tracking-widest uppercase rounded rotate-[-2deg] shadow-xs flex items-center gap-1 border border-white/60" style={{ backgroundColor: isExpoLocked ? '#57534E' : theme.primary }}>
                            {isExpoLocked ? <Lock size={12} /> : <span>★</span>}
                            <span>{isExpoLocked ? t('characterSelect.lockedBadge', undefined, locale) : t('characterSelect.selectedBadge', undefined, locale)}</span>
                          </span>
                        ) : (
                          <span className={`text-xs font-black px-2 py-0.5 rounded border flex items-center gap-1 ${isExpoLocked ? 'border-[#B2ACA2] bg-[#E5E2DC] text-[#57534E]' : `border-[#CBB59D]/60 ${theme.badgeBg} ${theme.badgeText}`}`}>
                            {isExpoLocked && <Lock size={11} />}
                            <span>{c.mbti}</span>
                          </span>
                        )}
                      </div>

                      {isExpoLocked && (
                        <div className="absolute bottom-[68px] right-2 z-30 pointer-events-none">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#44403C] text-[#FAF6EE] border border-[#A8A29E] text-xs font-black uppercase tracking-wider whitespace-nowrap shadow-sm">
                            <Lock size={11} className="text-[#E7E5E4]" />
                            <span>{t('expo.charSelect.fullVersionBadge', undefined, locale)}</span>
                          </span>
                        </div>
                      )}

                      <div className="absolute inset-x-0 -top-5 bottom-[58px] flex items-start justify-center pointer-events-none z-25 overflow-visible">
                        <img
                          src={asset.sprite}
                          alt={localizedC.name}
                          decoding="async"
                          className={`h-[248px] w-auto max-w-none object-contain pointer-events-none transition-transform duration-200 ${
                            isExpoLocked ? 'grayscale contrast-90 opacity-70' : ''
                          } ${
                            isSelected ? 'scale-108 -translate-y-1.5 drop-shadow-[0_8px_16px_rgba(0,0,0,0.25)]' : 'group-hover:scale-105 group-hover:-translate-y-1 drop-shadow-[0_4px_8px_rgba(0,0,0,0.15)]'
                          }`}
                        />
                      </div>
                      <div className="flex-1" />
                      <div
                        className={`relative z-30 px-3.5 py-2.5 rounded-b-[13px] border-t transition-all ${
                          isExpoLocked
                            ? isSelected
                              ? 'bg-[#44403C] border-t-2 border-t-[#78716C]'
                              : 'bg-[#E5E2DC] border-[#C2BBB0]'
                            : isSelected
                            ? 'bg-[#2B1810] border-t-2'
                            : 'bg-[#FAF6EE] group-hover:bg-[#F5EFE6] border-[#D4C3A3]'
                        }`}
                        style={isSelected && !isExpoLocked ? { borderTopColor: theme.primary } : undefined}
                      >
                        <div className="flex items-center justify-between">
                          <h4 className={`text-base font-black truncate ${isSelected ? 'text-[#FAF6EE]' : isExpoLocked ? 'text-[#44403C]' : 'text-[#3D2614]'}`}>{localizedC.name}</h4>
                          <span className={`text-xs font-black px-2 py-0.5 rounded ${isSelected ? 'bg-white/20 text-white' : isExpoLocked ? 'bg-[#D6D2CA] text-[#57534E]' : 'bg-[#EADBCE] text-[#5C3D28]'}`}>
                            {t('common.totalSks', { sks: isExpoCharacterId(c.id) ? EXPO_CHARACTER_UI_OVERRIDES[c.id as ExpoCharacterId].sks : c.totalSks }, locale)}
                          </span>
                        </div>
                        <p className={`text-xs font-bold truncate mt-0.5 ${isSelected ? 'text-[#D6D3D1]' : isExpoLocked ? 'text-[#78716C]' : 'text-[#7A583A]'}`}>
                          {localizedC.traitName} · {localizedC.major}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Showcase + Trait Dossier + Podium Dock */}
        <div className="relative flex-1 flex flex-col justify-end h-full min-h-0">
          <div className="absolute inset-y-0 left-0 right-[390px] bottom-2 flex items-center justify-center pointer-events-none z-10">
            <AnimatePresence mode="wait">
              <motion.img
                key={current.id}
                src={currentAsset.splash}
                alt={current.name}
                decoding="async"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className={`h-[880px] max-h-[95%] w-auto aspect-square object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.2)] transition-all ${isCurrentExpoLocked ? 'grayscale opacity-75' : ''}`}
              />
            </AnimatePresence>
          </div>

          <div className="absolute top-1 right-0 w-[390px] z-20 flex flex-col justify-start select-none">
            <div className="relative group/panel">
              <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-2xl -z-10 transition-colors duration-200" style={{ backgroundColor: currentTheme.primary }} />
              <div className="w-full bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 shadow-xl">
                <Paperclip className="absolute -top-3.5 right-6 z-30" color={currentTheme.primary} />
                <div className="border-b border-[#D4C3A3] pb-2 mb-2.5">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-black text-[#8C6D53] tracking-widest uppercase">{t('characterSelect.traitDossierTitle', undefined, locale)}</span>
                  </div>
                  <h3 className="text-xl font-black text-[#3D2614] tracking-tight leading-tight flex items-center gap-1.5">
                    <Sparkles size={18} style={{ color: currentTheme.primary }} className="shrink-0" />
                    <span className="break-words">{currentBrief?.laymanSkill?.skillName ?? localizedCurrent.traitName}</span>
                  </h3>
                </div>

                <div className="space-y-2.5 text-xs leading-relaxed max-h-[520px] overflow-y-auto pr-1">
                  {[
                    {
                      title: t('characterSelect.positiveTrait', undefined, locale),
                      icon: Check,
                      desc: currentExpoOverride
                        ? (locale === 'en' ? currentExpoOverride.positiveEn : currentExpoOverride.positiveId)
                        : (currentBrief?.laymanSkill?.summary ?? currentBrief?.laymanSkill?.coreMechanicDesc ?? localizedCurrent.positiveTrait),
                      bg: 'bg-[#F0FDF4]',
                      border: 'border-[#86EFAC]',
                      titleCol: 'text-[#166534]',
                      textCol: 'text-[#14532D]',
                    },
                    {
                      title: t('characterSelect.negativeTrait', undefined, locale),
                      icon: ShieldAlert,
                      desc: currentExpoOverride
                        ? (locale === 'en' ? currentExpoOverride.negativeEn : currentExpoOverride.negativeId)
                        : (currentBrief?.laymanSkill?.challengeDesc ?? localizedCurrent.negativeTrait),
                      bg: 'bg-[#FEF2F2]',
                      border: 'border-[#FECACA]',
                      titleCol: 'text-[#991B1B]',
                      textCol: 'text-[#7F1D1D]',
                    },
                    {
                      title: t('characterSelect.finalProjectReq', undefined, locale),
                      icon: Award,
                      desc: t('expo.charSelect.missionNote', undefined, locale),
                      bg: 'bg-[#FFFBEB]',
                      border: 'border-[#FDE68A]',
                      titleCol: 'text-[#92400E]',
                      textCol: 'text-[#78350F]',
                    },
                  ].map((tr) => (
                    <div key={tr.title} className={`p-2.5 ${tr.bg} border ${tr.border} rounded-xl`}>
                      <div className={`flex items-center gap-1.5 ${tr.titleCol} font-black text-xs uppercase tracking-wider mb-0.5`}><tr.icon size={14} className="shrink-0" /><span>{tr.title}</span></div>
                      <p className={`${tr.textCol} font-bold text-sm leading-snug`}>{tr.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Integrated Podium Dock */}
          <div className="relative z-20 w-full mb-1 group select-none">
            <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#CBB59D] rounded-2xl -z-10" />
            <div className="w-full h-[142px] bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl flex items-stretch overflow-hidden shadow-md">
              <div className="flex-1 flex flex-col justify-center px-7 py-2 min-w-0 border-r border-[#D4C3A3] relative">
                <div className="absolute left-2.5 top-0 bottom-0 flex flex-col justify-around py-3">
                  {[1, 2, 3].map((k) => (
                    <div key={k} className="w-2 h-2 rounded-full bg-[#1A0F0A] border border-[#CBB59D]/80 shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]" />
                  ))}
                </div>
                <AnimatePresence mode="wait">
                  <motion.div key={current.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                    <div className="flex items-center gap-3">
                      <h3 className="text-3xl font-black text-[#3D2614] tracking-tight">{localizedCurrent.name}</h3>
                      <span className="text-sm font-black text-white px-2.5 py-0.5 rounded shadow-xs" style={{ backgroundColor: currentTheme.primary }}>{current.mbti}</span>
                      <span className="text-sm font-black text-[#5C3D28] px-2.5 py-0.5 rounded bg-[#EADBCE] border border-[#CBB59D]">{t('common.totalSks', { sks: currentDisplaySks }, locale)}</span>
                    </div>
                    <p className="text-sm font-bold tracking-wide mt-1" style={{ color: currentTheme.primary }}>{localizedCurrent.faculty} &mdash; {localizedCurrent.major}</p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="w-[390px] shrink-0 flex flex-col justify-center px-6 py-2 border-r border-[#D4C3A3] bg-[#F5EFE6]/50">
                <div className="space-y-1.5">
                  {[
                    { label: t('characterSelect.vitalEnergy', undefined, locale), icon: '⚡', val: current.initialEnergy, bar: 'bg-[#1D4ED8]', text: 'text-[#1D4ED8]' },
                    { label: t('characterSelect.vitalJoy', undefined, locale), icon: '★', val: current.initialJoy, bar: 'bg-[#D97706]', text: 'text-[#D97706]' },
                    { label: t('characterSelect.vitalStress', undefined, locale), icon: '⚠', val: current.initialStress, bar: 'bg-[#B91C1C]', text: 'text-[#B91C1C]' },
                  ].map((stat) => (
                    <div key={stat.label} className="flex items-center gap-2 text-sm font-black">
                      <span className={`w-20 flex items-center gap-1 ${stat.text}`}><span>{stat.icon}</span><span>{stat.label}</span></span>
                      <div className="flex-1 h-4 bg-[#EADBCE] rounded-full overflow-hidden border border-[#D4C3A3]">
                        <div className={`h-full ${stat.bar} rounded-full transition-all duration-300`} style={{ width: current.isComingSoon ? '0%' : `${(stat.val / 10) * 100}%` }} />
                      </div>
                      <span className="w-12 text-right text-[#3D2614] font-black text-sm">{current.isComingSoon ? '??/10' : `${stat.val}/10`}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              {isCurrentExpoLocked ? (
                <a
                  href={EXPO_MAIN_GAME_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flat-sheen relative shrink-0 min-w-[290px] h-full bg-[#F4EBE1] hover:bg-[#EADBCE] border-l-4 border-l-[#D97706] flex flex-col items-center justify-center gap-1.5 px-6 font-black text-[#3D2614] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 text-base font-black tracking-wide text-[#92400E]">
                    <Lock size={17} className="text-[#B45309]" />
                    <span>{current.isComingSoon ? t('characterSelect.actionLocked', undefined, locale) : t('expo.charSelect.fullVersionLockedTitle', undefined, locale)}</span>
                  </div>
                  <span className="text-xs font-black text-[#5C3D24] tracking-wider uppercase flex items-center gap-1">
                    <span>{current.isComingSoon ? t('characterSelect.actionLockedSub', undefined, locale) : t('expo.charSelect.fullVersionLockedSub', undefined, locale)}</span>
                    {!current.isComingSoon && <ExternalLink size={13} />}
                  </span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="relative shrink-0 min-w-[290px] h-full bg-[#3D2614] hover:bg-[#4F321B] border-l-4 flex flex-col items-center justify-center gap-1.5 px-6 font-black text-[#FAF6EE] cursor-pointer transition-all flat-sheen group/btn"
                  style={{ borderLeftColor: currentTheme.primary }}
                >
                  <div className="flex items-center gap-2.5 text-lg font-black tracking-wide">
                    <span>{t('characterSelect.actionChoose', undefined, locale)}</span>
                    <Play size={20} fill="currentColor" style={{ color: currentTheme.primary }} className="group-hover/btn:translate-x-0.5 transition-transform" />
                  </div>
                  <span className="text-xs font-bold text-[#D4C3A3] tracking-widest uppercase">
                    {t('characterSelect.actionSub', undefined, locale)}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Konfirmasi Memilih Karakter (Nama, Jurusan, SKS) */}
      <AnimatePresence>
        {showInitialConfirmModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0F0A]/80 p-6">
            <motion.div initial={{ scale: 0.96, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 8 }} className="w-[620px] max-w-full bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-7 shadow-2xl space-y-5">
              <div className="flex items-start justify-between border-b-2 border-[#EADBCE] pb-3.5">
                <div>
                  <span className="text-xs font-black uppercase tracking-widest text-white px-3 py-1 rounded" style={{ backgroundColor: currentTheme.primary }}>
                    {t('characterSelect.confirmModalTag', { faculty: localizedCurrent.faculty }, locale)}
                  </span>
                  <h3 className="text-2xl font-black text-[#3D2614] mt-2 tracking-tight">
                    {t('characterSelect.confirmModalTitle', { name: localizedCurrent.name }, locale)}
                  </h3>
                </div>
              </div>
              <div className="flex items-center gap-5 p-4 rounded-2xl bg-[#F5EFE6] border-2 border-[#CBB59D]">
                <div className="w-20 h-20 rounded-xl bg-white border border-[#D4C3A3] overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                  <img src={currentAsset.sprite} alt={localizedCurrent.name} className="h-full w-auto object-contain" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl font-black text-[#3D2614] truncate">{localizedCurrent.name}</span>
                    <span className="text-xs font-black px-2.5 py-0.5 rounded bg-white text-[#5C3D28] border border-[#D4C3A3]">{current.mbti}</span>
                  </div>
                  <p className="text-sm font-bold text-[#7A583A] truncate mt-0.5">{localizedCurrent.faculty} &mdash; {localizedCurrent.major}</p>
                  <p className="text-sm font-black text-[#3D2614] mt-1">{t('common.academicBurden', { sks: currentDisplaySks }, locale)}</p>
                </div>
              </div>
              <p className="text-sm font-semibold text-[#5C3D28] leading-relaxed">
                {t('characterSelect.confirmModalDesc', undefined, locale)}
              </p>
              <div className="flex items-center justify-end gap-3.5 pt-3.5 border-t border-[#EADBCE]">
                <button type="button" onClick={() => setShowInitialConfirmModal(false)} className="px-5 py-3 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] text-[#3D2614] text-sm font-black cursor-pointer">
                  {t('characterSelect.confirmModalCancel', undefined, locale)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowInitialConfirmModal(false);
                    soundManager.playSfx('success');
                    prewarmCharacterAssets(current.id);
                    onProceedToBriefing(current.id);
                  }}
                  className="px-6 py-3 rounded-xl bg-[#3D2614] hover:bg-[#5C3D28] text-[#FAF6EE] text-sm font-black flex items-center gap-2.5 cursor-pointer flat-sheen"
                >
                  <span>{t('characterSelect.confirmModalProceed', undefined, locale)}</span>
                  <Play size={16} fill="currentColor" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
