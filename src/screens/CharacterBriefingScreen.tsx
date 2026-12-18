import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Play,
  Sparkles,
  Check,
  ShieldAlert,
  Award,
  BookOpen,
  Calendar,
  FileText,
  Clock,
  ArrowRight,
  GraduationCap,
  Lightbulb,
} from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { CrystalBackdrop } from '../components/CrystalBackdrop';
import { getCharacterAsset } from '../data/assetMap';
import { CHARACTER_BRIEFINGS, CHARACTER_THEMES, getSpecialReference } from '../data/characterBriefingData';
import { getMbtiCampusInsight } from '../data/mbtiProfileData';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import jadwalKuliahJson from '../data/jadwal_kuliah.json';
import karakterJson from '../data/karakter.json';
import tugasJson from '../data/tugas_karakter.json';
import type { CharacterData, CharacterId, RawTaskData } from '../data/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tDay, tScale, localizeCharacter, localizeBriefing, localizeTask, tCourse, tPhase } from '../engine/i18n';

interface CharacterBriefingScreenProps {
  characterId: CharacterId;
  onBack: () => void;
  onConfirmStart: (characterId: CharacterId) => void;
}

type BriefingTab = 'profile' | 'schedule' | 'tasks';

const Paperclip: React.FC<{ className?: string; color?: string }> = ({ className = '', color = '#8C6D53' }) => (
  <svg viewBox="0 0 20 42" fill="none" className={`w-3.5 h-8 select-none pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)] ${className}`}>
    <path d="M10 3 C5 3 3 6 3 12 L3 32 C3 37 6 40 10.5 40 C15 40 17.5 37 17.5 32 L17.5 10 C17.5 7 15.5 5 12 5 C8.5 5 7 7 7 10 L7 28 C7 30 8 31 10 31 C12 31 13 30 13 28 L13 11" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const renderFormulaBadges = (formula: string, defaultColor: string) => {
  const matches = formula.match(/(\[H⁺\]|\[OH⁻\]|\[Cat\]|\[H\+\]|\[OH\-\])/g);
  if (matches && matches.length > 0) {
    return (
      <div className="flex items-center gap-1 shrink-0">
        {matches.map((token, i) => {
          let bg = '#9333EA';
          let border = '#7E22CE';
          if (token.includes('H⁺') || token.includes('H+')) {
            bg = '#DC2626';
            border = '#B91C1C';
          } else if (token.includes('OH⁻') || token.includes('OH-')) {
            bg = '#2563EB';
            border = '#1D4ED8';
          } else if (token.includes('Cat')) {
            bg = '#D97706';
            border = '#B45309';
          }
          return (
            <span
              key={i}
              className="text-xs font-black px-2 py-0.5 rounded text-white tracking-wider shadow-2xs border"
              style={{ backgroundColor: bg, borderColor: border }}
            >
              {token}
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <span
      className="text-xs font-black px-2.5 py-1 rounded text-white shrink-0 tracking-wider shadow-2xs"
      style={{ backgroundColor: defaultColor }}
    >
      {formula}
    </span>
  );
};

export const CharacterBriefingScreen: React.FC<CharacterBriefingScreenProps> = ({
  characterId,
  onBack,
  onConfirmStart,
}) => {
  const [activeTab, setActiveTab] = useState<BriefingTab>('profile');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const locale = useSettingsStore((s) => s.locale);

  const allCharacters = [...(karakterJson as CharacterData[]), ...EXPERT_CHARACTERS];
  const charData = allCharacters.find((c) => c.id === characterId) ?? allCharacters[0];
  const localizedChar = localizeCharacter(charData, locale);
  const asset = getCharacterAsset(characterId);
  const theme = CHARACTER_THEMES[characterId];
  const rawBriefing = CHARACTER_BRIEFINGS[characterId];
  const mbtiInsight = useMemo(() => getMbtiCampusInsight(charData.mbti, locale), [charData.mbti, locale]);
  const briefingInfo = useMemo(() => {
    if (!rawBriefing) return undefined;
    const loc = localizeBriefing(rawBriefing, locale);
    const specRef = getSpecialReference(characterId, locale);
    return specRef ? { ...loc, specialReference: specRef } : loc;
  }, [rawBriefing, characterId, locale]);

  // Defensive lock guard: redirect to character selection if character is not yet playable
  useEffect(() => {
    if (charData?.isComingSoon) {
      onBack();
    }
  }, [charData?.isComingSoon, onBack]);

  // Helper to resolve task name without displaying technical database codes (Hukum 13)
  const getTaskNameById = (taskId: string) => {
    const found = (tugasJson as RawTaskData[]).find((t) => t.id === taskId);
    return found ? localizeTask(found, locale).title : 'Tugas Prasyarat Terkait';
  };

  // Raw schedules & tasks
  const rawSchedules = (jadwalKuliahJson as Array<{
    characterId: string;
    course: string;
    sks: number;
    day: string;
    activeCycles: string;
    passiveSchedule: string;
    phase: string;
    sessionType: string;
    impact: string;
  }>).filter((s) => s.characterId === characterId);

  const activeCourses = rawSchedules.filter((s) => s.sessionType === 'Playable (In-Cycle)');
  const passiveCourses = rawSchedules.filter((s) => s.sessionType === 'Story-Through (Off-Cycle)');

  const rawTasks = (tugasJson as RawTaskData[]).filter((t) => t.characterId === characterId);
  const guaranteedTasks = rawTasks.filter((t) => t.probability === 'Pasti' || t.probability === 'Pasti (Tunggal)' || t.probability === 'Pool TA (Pasti)');
  const taTasks = rawTasks.filter((t) => t.scale === 'Tugas Akhir');

  // Multi-tier tasks with prerequisite chains (e.g. Mahika CHR-08, Rasheed CHR-10)
  const tasksWithPrereq = rawTasks.filter((t) => t.prerequisiteTaskIds && t.prerequisiteTaskIds.length > 0);
  const hasPrereqChain = tasksWithPrereq.length > 0;

  const handleTabChange = (tab: BriefingTab) => {
    soundManager.playSfx('click');
    setActiveTab(tab);
  };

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
                  {t('characterBriefing.headerTitle', undefined, locale)}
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
              <p className="text-sm font-bold text-[#7A583A]">{localizedChar.major} &mdash; <strong className="text-[#3D2614]">{t('common.totalSks', { sks: charData.totalSks }, locale)}</strong></p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Container: Binder Notebook */}
      <div className="relative z-20 flex-1 flex flex-col min-h-0 mt-2 mb-1.5">
        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-2 px-2 shrink-0 z-30">
          <button
            type="button"
            onClick={() => handleTabChange('profile')}
            className={`px-7 py-3.5 rounded-t-xl text-base font-black tracking-wide transition-all cursor-pointer flex items-center gap-2.5 border-t-2 border-x-2 ${
              activeTab === 'profile'
                ? 'bg-[#FAF6EE] text-[#3D2614] border-[#D4C3A3] shadow-xs -mb-[2px] pb-4'
                : 'bg-[#EADBCE] text-[#7A583A] hover:bg-[#FAF6EE]/80 border-[#CBB59D]'
            }`}
          >
            <BookOpen size={20} style={{ color: activeTab === 'profile' ? theme.primary : undefined }} />
            <span>{t('characterBriefing.tabProfile', undefined, locale)}</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('schedule')}
            className={`px-7 py-3.5 rounded-t-xl text-base font-black tracking-wide transition-all cursor-pointer flex items-center gap-2.5 border-t-2 border-x-2 ${
              activeTab === 'schedule'
                ? 'bg-[#FAF6EE] text-[#3D2614] border-[#D4C3A3] shadow-xs -mb-[2px] pb-4'
                : 'bg-[#EADBCE] text-[#7A583A] hover:bg-[#FAF6EE]/80 border-[#CBB59D]'
            }`}
          >
            <Calendar size={20} style={{ color: activeTab === 'schedule' ? theme.primary : undefined }} />
            <span>{t('characterBriefing.tabSchedule', { active: activeCourses.length, passive: passiveCourses.length }, locale)}</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('tasks')}
            className={`px-7 py-3.5 rounded-t-xl text-base font-black tracking-wide transition-all cursor-pointer flex items-center gap-2.5 border-t-2 border-x-2 ${
              activeTab === 'tasks'
                ? 'bg-[#FAF6EE] text-[#3D2614] border-[#D4C3A3] shadow-xs -mb-[2px] pb-4'
                : 'bg-[#EADBCE] text-[#7A583A] hover:bg-[#FAF6EE]/80 border-[#CBB59D]'
            }`}
          >
            <FileText size={20} style={{ color: activeTab === 'tasks' ? theme.primary : undefined }} />
            <span>{t('characterBriefing.tabTasks', undefined, locale)}</span>
          </button>
        </div>

        {/* Tab Paper Body Container */}
        <div className="relative flex-1 bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl rounded-tl-none p-6 shadow-xl flex flex-col min-h-0 overflow-hidden">
          <Paperclip className="absolute top-2 right-6 z-40" color={theme.primary} />

          {/* TAB 1: PROFIL & PANDUAN KEMAMPUAN MENYELURUH */}
          {activeTab === 'profile' && (
            <div className="flex-1 flex gap-8 items-stretch min-h-0">
              {/* Kolom Kiri: Ilustrasi Standing Sprite & Vitalitas */}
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

                {/* Starting Vitality Gauges */}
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

              {/* Kolom Kanan: Paragraf Latar Belakang & Panduan Kemampuan Mahasiswa */}
              <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-3 space-y-4">
                {/* Lore Mendalam */}
                <div className="p-5 rounded-xl bg-white border-2 border-[#D4C3A3] shadow-xs">
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <Sparkles size={20} style={{ color: theme.primary }} />
                    <h3 className="text-lg font-black text-[#3D2614] uppercase tracking-wider">
                      {t('characterBriefing.backgroundTitle', undefined, locale)}
                    </h3>
                  </div>
                  <p className="text-lg text-[#3D2614] leading-relaxed font-semibold">
                    {briefingInfo?.extendedLore ?? localizedChar.description ?? charData.description}
                  </p>
                </div>

                {/* Profil Psikologi & Jebakan Prokrastinasi MBTI */}
                {mbtiInsight && (
                  <div className="p-5 rounded-xl bg-[#F5EFE6] border-2 border-[#D4C3A3] shadow-xs space-y-3.5">
                    <div className="flex items-center justify-between border-b-2 border-[#D4C3A3] pb-2.5">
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
                        <span className="block text-sm font-black uppercase tracking-wider text-[#5C3D24] mb-1.5">
                          {t('characterBriefing.mbtiEnergyFocusLabel', undefined, locale)}
                        </span>
                        <p className="text-base font-semibold text-[#3D2614] leading-relaxed">
                          {mbtiInsight.energyAndFocus}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
                        <span className="block text-sm font-black uppercase tracking-wider text-[#991B1B] mb-1.5">
                          {t('characterBriefing.mbtiTrapLabel', undefined, locale)}
                        </span>
                        <p className="text-base font-semibold text-[#7F1D1D] leading-relaxed">
                          {mbtiInsight.procrastinationTrap}
                        </p>
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE]">
                      <span className="block text-sm font-black uppercase tracking-wider text-[#3730A3] mb-1.5">
                        {t('characterBriefing.mbtiEffectLabel', undefined, locale)}
                      </span>
                      <div className="grid grid-cols-2 gap-3 text-base font-semibold text-[#1E1B4B] leading-relaxed">
                        <p>&bull; {mbtiInsight.restAffinityDesc}</p>
                        <p>&bull; {mbtiInsight.turnInAffinityDesc}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Penjelasan Kemampuan Karakter */}
                <div className="p-5 rounded-xl bg-[#FFFBEB] border-2 border-[#FDE68A] space-y-3.5 shadow-xs">
                  <div className="flex items-center justify-between border-b-2 border-[#FDE68A] pb-3">
                    <div className="flex items-center gap-2.5">
                      <Award size={24} className="text-[#B45309]" />
                      <h3 className="text-2xl font-black text-[#92400E]">
                        {briefingInfo?.laymanSkill.skillName ?? localizedChar.traitName ?? charData.traitName}
                      </h3>
                    </div>
                    <span className="text-xs font-black uppercase text-[#B45309] bg-white px-3 py-1 rounded border border-[#FDE68A]">
                      {t('characterBriefing.laymanGuideBadge', undefined, locale)}
                    </span>
                  </div>

                  <p className="text-base font-bold text-[#78350F] leading-relaxed">
                    {briefingInfo?.laymanSkill.summary ?? localizedChar.positiveTrait ?? charData.positiveTrait}
                  </p>

                  {/* Kotak Cara Kerja Kemampuan Karakter */}
                  <div className="p-4 rounded-xl bg-white border border-[#FDE68A] shadow-xs">
                    <div className="flex items-center gap-2 text-[#92400E] font-black text-sm uppercase mb-1.5">
                      <Sparkles size={16} className="shrink-0 text-[#B45309]" />
                      <span>{t('characterBriefing.coreMechanicTitle', undefined, locale)}</span>
                    </div>
                    <p className="text-base font-semibold text-[#78350F] leading-relaxed">
                      {briefingInfo?.laymanSkill.coreMechanicDesc ?? charData.positiveTrait}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5 pt-1">
                    {/* Keunggulan Positif */}
                    <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#86EFAC]">
                      <div className="flex items-center gap-1.5 text-[#166534] font-black text-sm uppercase mb-1.5">
                        <Check size={18} className="shrink-0" />
                        <span>{t('characterBriefing.advantageTitle', undefined, locale)}</span>
                      </div>
                      <p className="text-base font-semibold text-[#14532D] leading-relaxed">
                        {briefingInfo?.laymanSkill.advantageDesc ?? charData.positiveTrait}
                      </p>
                    </div>

                    {/* Tantangan Utama */}
                    <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
                      <div className="flex items-center gap-1.5 text-[#991B1B] font-black text-sm uppercase mb-1.5">
                        <ShieldAlert size={18} className="shrink-0" />
                        <span>{t('characterBriefing.challengeTitle', undefined, locale)}</span>
                      </div>
                      <p className="text-base font-semibold text-[#7F1D1D] leading-relaxed">
                        {briefingInfo?.laymanSkill.challengeDesc ?? charData.negativeTrait}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Tabel Referensi Khusus / Matriks Reaksi Kimia / Tarot (Jika Ada) */}
                {briefingInfo?.specialReference && (
                  <div className="p-5 rounded-xl bg-white border-2 border-[#D4C3A3] space-y-3.5 shadow-xs">
                    <div className="flex items-center justify-between border-b-2 border-[#EADBCE] pb-3">
                      <div className="flex items-center gap-2.5">
                        <Sparkles size={20} style={{ color: theme.primary }} />
                        <h4 className="text-lg font-black text-[#3D2614] tracking-wide">
                          {briefingInfo.specialReference.title}
                        </h4>
                      </div>
                      <span className="text-xs font-black uppercase text-[#7A583A] bg-[#FAF6EE] px-3 py-1 rounded border border-[#D4C3A3]">
                        {briefingInfo.specialReference.subtitle}
                      </span>
                    </div>

                    {/* Legend 3 Reagen Kimia Pia */}
                    {characterId === 'CHR-12' && (
                      <div className="flex items-center gap-4 text-sm font-black px-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] text-[#5C3D28]">
                        <span className="text-[#7A583A] uppercase tracking-wider text-xs">
                          {locale === 'id' ? '3 BOTOL REAGEN DASAR:' : locale === 'zh' ? '3种基础试剂:' : locale === 'ja' ? '3本の基本試薬:' : locale === 'es-MX' ? '3 REACTIVOS BÁSICOS:' : '3 BASE REAGENT BOTTLES:'}
                        </span>
                        <span className="flex items-center gap-1.5 text-[#B91C1C]">
                          <span className="px-2 py-0.5 rounded bg-[#DC2626] border border-[#B91C1C] text-white text-xs font-black">[H⁺]</span>
                          <span>{locale === 'id' ? 'Proton Asam Kuat (Progres)' : locale === 'zh' ? '强酸质子 (进度)' : locale === 'ja' ? '強酸プロトン (進捗)' : locale === 'es-MX' ? 'Protón Ácido (Progreso)' : 'Strong Acid Proton (Progress)'}</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-[#1D4ED8]">
                          <span className="px-2 py-0.5 rounded bg-[#2563EB] border border-[#1D4ED8] text-white text-xs font-black">[OH⁻]</span>
                          <span>{locale === 'id' ? 'Hidroksida (Energi & Stres)' : locale === 'zh' ? '氢氧根 (精力与压力)' : locale === 'ja' ? '水酸化物 (活力・ストレス)' : locale === 'es-MX' ? 'Hidróxido (Energía y Estrés)' : 'Hydroxide (Energy & Stress)'}</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-[#B45309]">
                          <span className="px-2 py-0.5 rounded bg-[#D97706] border border-[#B45309] text-white text-xs font-black">[Cat]</span>
                          <span>{locale === 'id' ? 'Katalis (Pemahaman & Joy)' : locale === 'zh' ? '催化剂 (理解度与心情)' : locale === 'ja' ? '触媒 (理解度・気力)' : locale === 'es-MX' ? 'Catalizador (Comprensión y Joy)' : 'Catalyst (Comprehension & Joy)'}</span>
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3.5 pt-1">
                      {briefingInfo.specialReference.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] flex flex-col justify-between shadow-2xs space-y-2.5"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2 gap-2">
                              <span className="text-base font-black text-[#3D2614] leading-tight">
                                {item.name}
                              </span>
                              {item.formula && renderFormulaBadges(item.formula, theme.primary)}
                            </div>
                            <div className="text-sm text-[#166534] font-semibold bg-[#F0FDF4] p-2.5 rounded-lg border border-[#86EFAC] leading-relaxed">
                              <strong className="font-black text-[#15803D]">{locale === 'id' ? 'Efek Positif:' : locale === 'zh' ? '正面效果:' : locale === 'ja' ? '正の効果:' : locale === 'es-MX' ? 'Efecto Positivo:' : 'Positive Effect:'}</strong> {item.positiveEffect}
                            </div>
                          </div>
                          <div className="text-sm text-[#991B1B] font-semibold bg-[#FEF2F2] p-2.5 rounded-lg border border-[#FECACA] leading-relaxed">
                            <strong className="font-black text-[#B91C1C]">{locale === 'id' ? 'Efek Negatif:' : locale === 'zh' ? '负面效果:' : locale === 'ja' ? '負の効果:' : locale === 'es-MX' ? 'Efecto Negativo:' : 'Negative Effect:'}</strong> {item.negativeEffect}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tips Mahasiswa */}
                <div className="p-4.5 rounded-xl bg-[#F0FDF4] border border-[#86EFAC] flex items-start gap-4 shadow-xs">
                  <Lightbulb size={24} className="text-[#15803D] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-[#15803D] block mb-1">
                      {t('characterBriefing.adviceTitle', undefined, locale)}
                    </span>
                    <p className="text-base font-bold text-[#14532D] leading-relaxed">
                      {briefingInfo?.laymanSkill.studentAdvice ?? 'Jaga keseimbangan antara energi dan progres tugas setiap hari.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: JADWAL & MATA KULIAH AKTIF / PASIF */}
          {activeTab === 'schedule' && (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-3 space-y-4">
              {/* Panduan Ramah Awam Perbedaan Aktif vs Pasif */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4.5 rounded-xl bg-white border-2 border-[#D4C3A3] shadow-xs">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-4 h-4 rounded-full bg-[#1D4ED8]" />
                    <h4 className="text-base font-black uppercase tracking-wider text-[#1E3A8A]">
                      {t('characterBriefing.activeCourseGuideTitle', undefined, locale)}
                    </h4>
                  </div>
                  <p className="text-base text-[#3D2614] leading-relaxed font-semibold">
                    {t('characterBriefing.activeCourseGuideDesc', undefined, locale)}
                  </p>
                </div>

                <div className="p-4.5 rounded-xl bg-white border-2 border-[#D4C3A3] shadow-xs">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-4 h-4 rounded-full bg-[#16A34A]" />
                    <h4 className="text-base font-black uppercase tracking-wider text-[#166534]">
                      {t('characterBriefing.passiveCourseGuideTitle', undefined, locale)}
                    </h4>
                  </div>
                  <p className="text-base text-[#3D2614] leading-relaxed font-semibold">
                    {t('characterBriefing.passiveCourseGuideDesc', undefined, locale)}
                  </p>
                </div>
              </div>

              {/* Daftar Mata Kuliah Aktif */}
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-sm font-black uppercase tracking-widest text-white px-3.5 py-1.5 rounded bg-[#1D4ED8]">
                    {t('characterBriefing.activeCoursesSection', { count: activeCourses.length }, locale)}
                  </span>
                  <span className="text-base font-bold text-[#5C3D28]">{t('characterBriefing.activeCoursesSub', undefined, locale)}</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {activeCourses.map((c) => (
                    <div key={c.course} className="p-4 rounded-xl bg-white border-2 border-[#D4C3A3] flex flex-col justify-between shadow-xs">
                      <div className="flex items-start justify-between">
                        <div>
                          <h5 className="text-lg font-black text-[#3D2614]">{tCourse(c.course, locale)}</h5>
                          <span className="text-base font-bold text-[#5C3D28]">{tDay(c.day, locale)} &middot; {t('common.phase', undefined, locale)} {tPhase(c.phase as any, locale)}</span>
                        </div>
                        <span className="text-sm font-black px-3 py-1 rounded bg-[#E0F2FE] text-[#0369A1]">{c.sks} SKS</span>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-[#EADBCE] flex items-center justify-between text-sm font-bold text-[#5C3D28]">
                        <span className="flex items-center gap-2"><Clock size={16} /><span className="font-black">{c.activeCycles}</span></span>
                        <span className="text-[#1D4ED8] font-black text-sm">{c.impact.split('|')[0]?.trim()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Daftar Mata Kuliah Pasif */}
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-sm font-black uppercase tracking-widest text-white px-3.5 py-1.5 rounded bg-[#16A34A]">
                    {t('characterBriefing.passiveCoursesSection', { count: passiveCourses.length }, locale)}
                  </span>
                  <span className="text-base font-bold text-[#5C3D28]">{t('characterBriefing.passiveCoursesSub', undefined, locale)}</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {passiveCourses.map((c) => (
                    <div key={c.course} className="p-4 rounded-xl bg-[#F0FDF4] border-2 border-[#86EFAC] flex items-center justify-between shadow-xs">
                      <div>
                        <h5 className="text-lg font-black text-[#14532D]">{tCourse(c.course, locale)}</h5>
                        <span className="text-base font-bold text-[#15803D]">{c.passiveSchedule !== '-' ? c.passiveSchedule : `${tDay(c.day, locale)} (Off-Cycle)`}</span>
                      </div>
                      <span className="text-sm font-black px-3 py-1 rounded bg-[#DCFCE7] text-[#166534]">{c.sks} SKS</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PETA TUGAS & ALUR KELULUSAN */}
          {activeTab === 'tasks' && (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-3 space-y-4">
              {/* Info Syarat Tugas Akhir */}
              <div className="p-5 rounded-xl bg-[#FFFBEB] border-2 border-[#FDE68A] flex items-start gap-4 shadow-xs">
                <GraduationCap size={32} className="text-[#B45309] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-black uppercase tracking-wider text-[#92400E]">
                      {t('characterBriefing.taReqTitle', undefined, locale)}
                    </h4>
                    <span className="text-sm font-black text-[#B45309] bg-white px-3.5 py-1 rounded border border-[#FDE68A]">
                      {t('characterBriefing.taTarget', undefined, locale)}
                    </span>
                  </div>
                  <p className="text-base font-bold text-[#78350F] leading-relaxed mt-1.5">
                    {t('expo.charSelect.missionNote', undefined, locale)}
                  </p>
                  {taTasks.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      {taTasks.map((ta) => {
                        const locTa = localizeTask(ta, locale);
                        return (
                          <span key={ta.id} className="text-sm font-black px-3.5 py-1.5 rounded bg-white text-[#92400E] border border-[#FDE68A]">
                            ★ {locTa.title} (Target: {ta.targetProgress})
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Rantai Prasyarat Khusus (Tanpa Kode Teknis, Menampilkan Nama Tugas Nyata) */}
              {characterId === 'CHR-11' && (
                <div className="p-5 rounded-xl bg-white border-2 border-[#D4C3A3] space-y-3.5 shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <ArrowRight size={22} style={{ color: theme.primary }} />
                    <h4 className="text-lg font-black text-[#3D2614] uppercase tracking-wider">
                      {locale === 'id' ? 'ALUR KELULUSAN & GERBANG STUDIO (SCALE LOCK)' : locale === 'zh' ? '设计课阶段进度锁与毕业路径' : locale === 'ja' ? '製図スタジオ進行制限＆卒業ルート' : locale === 'es-MX' ? 'BLOQUEO DE ESCALA DE ESTUDIO Y RUTA DE GRADUACIÓN' : 'STUDIO SCALE LOCK & GRADUATION PATH'}
                    </h4>
                  </div>
                  <p className="text-base text-[#3D2614] font-semibold leading-relaxed">
                    {locale === 'id'
                      ? 'Nindya memiliki aturan kurikulum studio arsitektur terstruktur. Selesaikan 3 tugas studio dasar terlebih dahulu untuk membuka akses tugas lanjutan dan Tugas Akhir:'
                      : locale === 'zh'
                      ? '宁迪雅受建筑系严格的制图工作室课程约束。必须先完成3个基础小作业，方能解锁中大型设计课与毕业设计：'
                      : locale === 'ja'
                      ? 'ニンディヤには建築学科の厳格な課題制限があります。まず3つの基礎小課題を完了して、中規模・大規模課題と卒業設計を解放してください：'
                      : locale === 'es-MX'
                      ? 'Nindya tiene un plan de estudios estructurado de arquitectura. Completa 3 tareas básicas de taller para desbloquear tareas avanzadas y la tesis:'
                      : 'Nindya follows a structured architectural studio curriculum. Complete 3 introductory studio tasks first to unlock advanced assignments and thesis:'}
                  </p>
                  <div className="grid grid-cols-3 gap-3.5">
                    <div className="p-4 rounded-xl bg-[#EFF6FF] border-2 border-[#93C5FD] flex flex-col justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-[#1D4ED8] block mb-1">
                          {locale === 'id' ? 'TAHAP 1 (CYCLE 1 - 4)' : 'STAGE 1 (CYCLE 1 - 4)'}
                        </span>
                        <h6 className="text-base font-black text-[#1E3A8A]">
                          {locale === 'id' ? '3 Tugas Kecil Studio Dasar' : locale === 'zh' ? '3个基础工作室小作业' : locale === 'ja' ? '3つの基礎スタジオ小課題' : locale === 'es-MX' ? '3 Tareas Básicas de Taller' : '3 Foundation Studio Tasks'}
                        </h6>
                        <p className="text-xs font-bold text-[#1E40AF] mt-1.5 leading-relaxed">
                          {locale === 'id'
                            ? 'Wajib menuntaskan 3 tugas kecil studio di awal semester untuk membuka gerbang tugas skala Sedang, Besar, dan Tugas Akhir.'
                            : locale === 'zh'
                            ? '学期初必须完成3项基础小任务，以解锁后续中型、大型及毕业设计。'
                            : locale === 'ja'
                            ? '学期初めに3つの小課題を終えることで中規模・大規模・卒論が解放されます。'
                            : locale === 'es-MX'
                            ? 'Obligatorio terminar 3 tareas pequeñas para abrir proyectos medianos, grandes y tesis.'
                            : 'Must finish 3 small studio tasks early to unlock Medium, Large, and Final Project gates.'}
                        </p>
                      </div>
                      <span className="mt-3 text-xs font-black px-2.5 py-1 rounded bg-[#DBEAFE] text-[#1E40AF] self-start border border-[#93C5FD]">
                        {locale === 'id' ? 'Syarat Buka Kunci' : 'Prerequisite'}
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#FEF3C7] border-2 border-[#FCD34D] flex flex-col justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-[#B45309] block mb-1">
                          {locale === 'id' ? 'TAHAP 2 (CYCLE 5+)' : 'STAGE 2 (CYCLE 5+)'}
                        </span>
                        <h6 className="text-base font-black text-[#92400E]">
                          {locale === 'id' ? 'Asistensi Dosen 70%' : locale === 'zh' ? '70% 导师审图答疑' : locale === 'ja' ? '70% 教授アドバイス' : locale === 'es-MX' ? 'Asesoría Docente 70%' : '70% Lecturer Assistance'}
                        </h6>
                        <p className="text-xs font-bold text-[#78350F] mt-1.5 leading-relaxed">
                          {locale === 'id'
                            ? 'Tugas Sedang dan Besar terbuka. Pada progres 70%, ajukan asistensi dosen pembimbing. Tingkatkan pemahaman matkul agar lolos ACC!'
                            : locale === 'zh'
                            ? '中大型任务解锁。达到70%进度时申请导师辅导。提升课程理解度以顺利过审ACC！'
                            : locale === 'ja'
                            ? '中・大規模課題が解放。進捗70%で教授の講評を申請。理解度を高めて合格(ACC)を勝ち取れ！'
                            : locale === 'es-MX'
                            ? 'Proyectos medianos y grandes disponibles. Al 70%, pide asesoría docente. ¡Sube tu comprensión!'
                            : 'Medium & Large tasks unlocked. At 70% progress, request lecturer assistance. Boost comprehension to pass ACC!'}
                        </p>
                      </div>
                      <span className="mt-3 text-xs font-black px-2.5 py-1 rounded bg-[#FDE68A] text-[#92400E] self-start border border-[#FCD34D]">
                        {locale === 'id' ? 'Gerbang Asistensi' : 'Assistance Gate'}
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#F0FDF4] border-2 border-[#86EFAC] flex flex-col justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-[#166534] block mb-1">
                          {locale === 'id' ? 'TAHAP 3 (CYCLE 9 - 16)' : 'STAGE 3 (CYCLE 9 - 16)'}
                        </span>
                        <h6 className="text-base font-black text-[#14532D]">
                          {locale === 'id' ? 'Tugas Akhir Studio & Maket' : locale === 'zh' ? '毕业设计与实体模型' : locale === 'ja' ? '卒業設計＆建築模型' : locale === 'es-MX' ? 'Tesis de Taller y Maqueta' : 'Studio Thesis & Model'}
                        </h6>
                        <p className="text-xs font-bold text-[#15803D] mt-1.5 leading-relaxed">
                          {locale === 'id'
                            ? 'Tugas Akhir muncul di Cycle 9. Manfaatkan Karantina Studio Abadi (Cycle 4, 8, 12, 16) untuk menuntaskan progres karya hingga 100%.'
                            : locale === 'zh'
                            ? '毕业设计在第9天出现。利用工作室通宵冲刺（周期4、8、12、16）将作品进度推进至100%。'
                            : locale === 'ja'
                            ? '卒論はDay 9に出現。合宿制作(Cycle 4,8,12,16)を活かして作品を100%完成させよう。'
                            : locale === 'es-MX'
                            ? 'La tesis aparece en el Ciclo 9. Usa las noches de taller (Ciclos 4, 8, 12, 16) para llegar al 100%.'
                            : 'Thesis spawns on Cycle 9. Leverage Studio All-Nighter Charette (Cycles 4, 8, 12, 16) to reach 100%.'}
                        </p>
                      </div>
                      <span className="mt-3 text-xs font-black px-2.5 py-1 rounded bg-[#DCFCE7] text-[#166534] self-start border border-[#86EFAC]">
                        {locale === 'id' ? 'Karya Kelulusan' : 'Graduation Work'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Rantai Prasyarat Khusus (Tanpa Kode Teknis, Menampilkan Nama Tugas Nyata) */}
              {hasPrereqChain ? (
                <div className="p-5 rounded-xl bg-white border-2 border-[#D4C3A3] space-y-3.5">
                  <div className="flex items-center gap-2.5">
                    <ArrowRight size={22} style={{ color: theme.primary }} />
                    <h4 className="text-lg font-black text-[#3D2614] uppercase tracking-wider">
                      {locale === 'id' ? 'BAGAN ALUR PRASYARAT TUGAS BERANTAI' : locale === 'zh' ? '前置任务链解锁流程图' : locale === 'ja' ? '前提課題チェーン進行チャート' : locale === 'es-MX' ? 'FLUJOGRAMA DE PRERREQUISITOS DE TAREAS' : 'PREREQUISITE TASK SEQUENCE'}
                    </h4>
                  </div>
                  <p className="text-base text-[#3D2614] font-semibold">
                    {locale === 'id'
                      ? 'Karakter ini memiliki urutan tugas prasyarat khusus. Selesaikan tugas awal untuk membuka akses ke tugas lanjutan dan Tugas Akhir:'
                      : locale === 'zh'
                      ? '该角色拥有特定的前置课程任务链。完成初始任务以解锁进阶作业和毕业设计：'
                      : locale === 'ja'
                      ? 'このキャラクターには特定の前提課題チェーンがあります。初期課題を完了して上級課題と卒業設計を解放してください：'
                      : locale === 'es-MX'
                      ? 'Este personaje tiene cadenas de tareas prerrequisito. Completa las tareas iniciales para desbloquear cursos avanzados y la tesis:'
                      : 'This character has specialized prerequisite assignment chains. Complete initial tasks to unlock advanced coursework and final projects:'}
                  </p>

                  <div className="space-y-3.5">
                    {tasksWithPrereq.map((task) => (
                      <div key={task.id} className="p-4 rounded-xl bg-[#F5EFE6] border-2 border-[#CBB59D] flex items-center gap-5">
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-black uppercase tracking-wider text-[#8C6D53] block mb-1">
                            {locale === 'id' ? 'Wajib Menyelesaikan Tugas Prasyarat:' : locale === 'zh' ? '必须完成前置任务:' : locale === 'ja' ? '前提課題の完了が必要:' : locale === 'es-MX' ? 'Requiere Completar Prerrequisito:' : 'Prerequisite Assignments Required:'}
                          </span>
                          <span className="text-base font-black text-[#B91C1C] block">
                            {task.prerequisiteTaskIds?.map((pId) => getTaskNameById(pId)).join(locale === 'id' ? ' dan ' : locale === 'zh' ? ' 与 ' : locale === 'ja' ? ' と ' : locale === 'es-MX' ? ' y ' : ' and ')}
                          </span>
                        </div>
                        <ArrowRight size={24} className="text-[#8C6D53] shrink-0" />
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-black uppercase tracking-wider text-[#166534] block mb-1">
                            {locale === 'id' ? 'Membuka Akses Tugas Lanjutan:' : locale === 'zh' ? '解锁后续进阶任务:' : locale === 'ja' ? '解放される後続課題:' : locale === 'es-MX' ? 'Desbloquea Tarea Avanzada:' : 'Unlocks Advanced Coursework:'}
                          </span>
                          <span className="text-base font-black text-[#15803D] block truncate">{localizeTask(task, locale).title}</span>
                          <span className="text-sm font-bold text-[#5C3D28]">{tScale(task.scale, locale)} &middot; Target: {task.targetProgress}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Tugas-Tugas Pasti Muncul Lainnya */}
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-sm font-black uppercase tracking-widest text-white px-3.5 py-1.5 rounded" style={{ backgroundColor: theme.primary }}>
                    {t('characterBriefing.guaranteedTasksSection', { count: guaranteedTasks.length }, locale)}
                  </span>
                  <span className="text-base font-bold text-[#5C3D28]">{t('characterBriefing.guaranteedTasksSub', undefined, locale)}</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {guaranteedTasks.map((tItem) => {
                    const locTask = localizeTask(tItem, locale);
                    return (
                      <div key={tItem.id} className="p-4 rounded-xl bg-white border-2 border-[#D4C3A3] flex flex-col justify-between shadow-xs">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-black uppercase px-3 py-1 rounded bg-[#F5EFE6] text-[#5C3D28] border border-[#D4C3A3]">
                              {tScale(locTask.scale as any, locale)}
                            </span>
                            <span className="text-sm font-black text-[#8C6D53]">
                              Cycle {tItem.spawnRange.minCycle} - {tItem.spawnRange.maxCycle}
                            </span>
                          </div>
                          <h5 className="text-lg font-black text-[#3D2614] line-clamp-1">{locTask.title}</h5>
                          <p className="text-base font-bold text-[#5C3D28] mt-0.5">{tCourse(tItem.course, locale)}</p>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[#EADBCE] flex items-center justify-between text-base font-black">
                          <span className="text-[#FF73FE]">{t('common.progress', undefined, locale)}: {tItem.targetProgress}</span>
                          <span className="text-[#FF976A]">{t('common.understanding', undefined, locale)}: {tItem.targetUnderstanding}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action Dock: Step-by-Step 3-Page Flow */}
      <div className="relative z-30 flex items-center justify-between pt-2 shrink-0">
        {/* Tombol Kiri */}
        {activeTab === 'profile' ? (
          <button
            type="button"
            onClick={() => { soundManager.playSfx('click'); onBack(); }}
            className="px-7 h-14 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#3D2614] text-base font-black flex items-center gap-2.5 cursor-pointer transition-all flat-sheen"
          >
            <ArrowLeft size={20} />
            <span>{t('characterSelect.backToMenu', undefined, locale)}</span>
          </button>
        ) : activeTab === 'schedule' ? (
          <button
            type="button"
            onClick={() => handleTabChange('profile')}
            className="px-7 h-14 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#3D2614] text-base font-black flex items-center gap-2.5 cursor-pointer transition-all flat-sheen"
          >
            <ArrowLeft size={20} />
            <span>{t('common.back', undefined, locale)} (1)</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleTabChange('schedule')}
            className="px-7 h-14 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#3D2614] text-base font-black flex items-center gap-2.5 cursor-pointer transition-all flat-sheen"
          >
            <ArrowLeft size={20} />
            <span>{t('common.back', undefined, locale)} (2)</span>
          </button>
        )}

        {/* Tombol Kanan — Expo: langsung 1-klik Mulai Demo dari halaman mana pun */}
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

      {/* Pop-up Konfirmasi Cepat Memulai Semester */}
      <AnimatePresence>
        {showConfirmModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0F0A]/80 p-6">
            <motion.div initial={{ scale: 0.96, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 8 }} className="w-[620px] max-w-full bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-8 shadow-2xl space-y-6">
              <div className="flex items-start justify-between border-b-2 border-[#EADBCE] pb-4">
                <div>
                  <span className="text-xs font-black uppercase tracking-widest text-white px-3 py-1 rounded" style={{ backgroundColor: theme.primary }}>
                    {t('characterBriefing.confirmStartTag', undefined, locale)}
                  </span>
                  <h3 className="text-2xl font-black text-[#3D2614] mt-2 tracking-tight">
                    {t('characterBriefing.confirmStartTitle', undefined, locale)}
                  </h3>
                </div>
              </div>

              <p className="text-lg font-semibold text-[#5C3D28] leading-relaxed">
                {t('characterBriefing.confirmStartDesc', { name: localizedChar.name, major: localizedChar.major, sks: charData.totalSks }, locale)}
              </p>

              <div className="flex items-center justify-end gap-4 pt-4 border-t border-[#EADBCE]">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="px-6 py-3.5 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] text-[#3D2614] text-base font-black cursor-pointer"
                >
                  {t('characterBriefing.confirmStartReview', undefined, locale)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowConfirmModal(false);
                    soundManager.playSfx('success');
                    onConfirmStart(characterId);
                  }}
                  className="px-8 py-3.5 rounded-xl bg-[#3D2614] hover:bg-[#5C3D28] text-[#FAF6EE] text-base font-black flex items-center gap-3 cursor-pointer flat-sheen"
                >
                  <span>{t('characterBriefing.confirmStartProceed', undefined, locale)}</span>
                  <Play size={18} fill="currentColor" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
