// src/components/GameplayTopBar.tsx - Floating Asymmetric RPG HUD & 3 Pinned Quick-Dock
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Info, X, Sparkles } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import { CardLockBadges } from './CardLockBadges';
import { ConditionTray } from './ConditionTray';
import { GlassPanel } from './GlassPanel';
import { ModalBackdrop } from './ModalBackdrop';
import { StatGauge } from './StatGauge';
import { getCharacterAsset } from '../data/assetMap';
import { EXPO_MAX_CYCLES } from '../data/expoConfig';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import { CHARACTER_BRIEFINGS } from '../data/characterBriefingData';
import karakterJson from '../data/karakter.json';
import type { ActiveRunState, CharacterData, TaskId, TaskRunState } from '../data/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeCharacter, localizeBriefing } from '../engine/i18n';

export interface GameplayTopBarProps {
  run: ActiveRunState;
  targetTask: TaskRunState | undefined;
  chapter: number;
  mentalBurden: number;
  isTutorialMode?: boolean;
  isKarsaFinale?: boolean;
  previewDeltas?: { energy?: number; joy?: number; stress?: number };
  onSelectTaskId: (taskId: TaskId) => void;
  onOpenSidebar: () => void;
  onOpenPause: () => void;
  onTurnInClick?: (task: TaskRunState) => void;
}

const GameplayTopBarComponent: React.FC<GameplayTopBarProps> = ({
  run,
  targetTask: _targetTask,
  chapter,
  mentalBurden,
  isTutorialMode: _isTutorialMode = false,
  isKarsaFinale = false,
  previewDeltas,
  onSelectTaskId: _onSelectTaskId,
  onOpenSidebar: _onOpenSidebar,
  onOpenPause: _onOpenPause,
  onTurnInClick: _onTurnInClick,
}) => {
  const [showCharModal, setShowCharModal] = useState(false);
  const locale = useSettingsStore((s) => s.locale);
  const charAsset = getCharacterAsset(run.characterId);
  const allChars = [...(karakterJson as CharacterData[]), ...EXPERT_CHARACTERS];
  const rawChar = allChars.find((c) => c.id === run.characterId);
  const charData = rawChar ? localizeCharacter(rawChar, locale) : undefined;
  const rawBrief = run.characterId ? CHARACTER_BRIEFINGS[run.characterId] : undefined;
  const localizedBrief = rawBrief ? localizeBriefing(rawBrief, locale) : undefined;

  React.useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      setShowCharModal(Boolean(detail));
    };
    window.addEventListener('jadwalin:tutorial-char-modal', handler);
    return () => window.removeEventListener('jadwalin:tutorial-char-modal', handler);
  }, []);

  const isCriticalDanger = (run.stats.stress >= 10 && run.burnoutStreak >= 2) || (run.stats.joy === 0 && run.apathyStreak >= 3);

  return (
    <div className="relative z-30 w-full mb-2 flex flex-col gap-2 pointer-events-none">
      {/* 1. Floating Asymmetric RPG HUD: Left Character Crest & Right Vitality Cluster */}
      <div className="flex items-start justify-between gap-3 w-full min-w-0">
        {/* Kluster Kiri: Character Crest */}
        <div className={`min-w-0 shrink transition-opacity duration-300 ${isKarsaFinale ? 'hidden sm:block sm:opacity-0 pointer-events-none' : 'pointer-events-auto'}`}>
          <GlassPanel
            shape="cutTR"
            tone="glass-strong"
            className="h-22 max-w-full"
            innerClassName="px-4 py-2.5 flex items-center gap-3"
          >
            {/* Avatar & Nama Karakter */}
            <div id="tutorial-char-crest" className="flex items-center gap-3.5 shrink-0">
              <div className="relative group cursor-pointer" onClick={() => setShowCharModal(true)}>
                <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-[var(--color-coffee-roast)] shadow-xs group-hover:border-[var(--color-accent-amber)] transition-colors">
                  <img
                    src={charAsset.avatar}
                    alt={charAsset.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border border-[var(--color-coffee-dark)] flex items-center justify-center text-xs font-bold text-white shadow-xs"
                  style={{ backgroundColor: charAsset.themeColor }}
                >
                  ★
                </span>
                {isCriticalDanger && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 border border-white text-white font-black text-xs flex items-center justify-center animate-bounce z-10 shadow-sm">
                    !
                  </span>
                )}
              </div>

              {/* Nama & Fakultas */}
              <div className="flex flex-col justify-center">
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-xl text-[var(--color-ink)] leading-none">
                    {charAsset.name}
                  </h3>
                  <button
                    onClick={() => {
                      soundManager.playSfx('click');
                      setShowCharModal(true);
                    }}
                    className="w-8 h-8 rounded-lg hover:bg-[var(--color-paper-card)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] flex items-center justify-center transition-colors cursor-pointer"
                    title={t('topBar.charModalTitle', undefined, locale)}
                  >
                    <Info size={17} />
                  </button>
                </div>
                <p className="text-base text-[var(--color-ink-muted)] font-black tracking-wide mt-1.5 leading-none">
                  {charData?.major ?? ''} ·{' '}
                  {run.isExpoMode ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="text-[var(--color-leather-cedar)] font-black">
                        {t('expo.dayCounter', { cycle: run.cycle, max: EXPO_MAX_CYCLES }, locale)}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#3D2614] text-[#FAF6EE] text-xs font-black uppercase tracking-wider">
                        {t('expo.pill', undefined, locale)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-[var(--color-leather-cedar)] font-black">{t('common.chapter', { chapter }, locale)}</span>
                  )}
                </p>
              </div>
            </div>

            {/* Mini Condition Tray */}
            <div id="tutorial-condition-tray" className="ml-2 pl-3 border-l border-[var(--color-coffee-roast)]/20 shrink-0">
              <ConditionTray
                conditions={run.activeConditions}
                characterId={run.characterId}
                mentalBurden={mentalBurden}
                stress={run.stats.stress}
                burnoutStreak={run.burnoutStreak}
                joy={run.stats.joy}
                apathyStreak={run.apathyStreak}
                run={run}
              />
            </div>
          </GlassPanel>
        </div>

        {/* Kluster Tengah: Kartu Terkunci / Jeda (terpisah dari Kondisi) */}
        <div className={`flex-1 min-w-0 items-center justify-center px-2 pointer-events-none ${isKarsaFinale ? 'hidden sm:flex sm:opacity-0' : 'flex'}`}>
          <CardLockBadges run={run} />
        </div>

        {/* Kluster Kanan: Vitality Gauges */}
        <div id="tutorial-vitals" className={`pointer-events-auto shrink-0 ${isKarsaFinale ? 'w-full sm:w-auto flex justify-end' : ''}`}>
          <GlassPanel
            shape="cutBL"
            tone="glass-strong"
            className="min-h-22 h-auto"
            innerClassName="px-6 py-2.5 flex items-center gap-4"
          >
            <div id="tutorial-stat-energy" className="w-42">
              <StatGauge
                label={t('common.energy', undefined, locale)}
                value={run.stats.energy}
                reserve={run.energyReserve ?? 0}
                type="energy"
                delta={previewDeltas?.energy}
              />
            </div>
            <div id="tutorial-stat-joy" className="w-42">
              <StatGauge
                label={t('common.joy', undefined, locale)}
                value={run.stats.joy}
                reserve={run.characterId === 'CHR-13' ? (run.seruniOverchargeJoy ?? 0) : (run.joyReserve ?? 0)}
                type="joy"
                delta={previewDeltas?.joy}
                dangerBadge={run.stats.joy === 0 ? t('topBar.dangerApathy', { streak: Math.min(run.apathyStreak + 1, 4) }, locale) : undefined}
              />
            </div>
            <div id="tutorial-stat-stress" className="w-42">
              <StatGauge
                label={t('common.stress', undefined, locale)}
                value={run.stats.stress}
                type="stress"
                delta={previewDeltas?.stress}
                dangerBadge={run.stats.stress >= 10 ? t('topBar.dangerBurnout', { streak: Math.min(run.burnoutStreak + 1, 3) }, locale) : undefined}
              />
            </div>
            {!isKarsaFinale && (
              <div id="tutorial-stat-burden" className="w-42">
                <StatGauge label={t('common.mentalBurden', undefined, locale)} value={mentalBurden} max={6} type="burden" />
              </div>
            )}
          </GlassPanel>
        </div>
      </div>

      {/* Character Profile Modal Pop-up (Flat School Dossier) */}
      {showCharModal && (
        <div className="pointer-events-auto">
          <ModalBackdrop zIndex="z-50" onClose={() => setShowCharModal(false)}>
            <div id="tutorial-char-modal-card" className="w-[720px] max-w-[95%] rounded-2xl bg-[var(--color-paper-cream)] border-2 border-[var(--color-coffee-roast)] p-8 space-y-5 select-none text-left">
              <div className="flex items-center justify-between border-b border-[var(--color-coffee-roast)]/20 pb-4">
                <div className="flex items-center gap-3.5">
                  <img
                    src={charAsset.avatar}
                    alt={charData?.name ?? charAsset.name}
                    className="w-16 h-16 rounded-xl border-2 border-[var(--color-coffee-roast)] object-cover shadow-xs"
                  />
                  <div>
                    <h3 className="font-black text-2xl text-[var(--color-ink)]">
                      {charData?.name ?? charAsset.name} ({charData?.mbti})
                    </h3>
                    <p className="text-base text-[var(--color-leather-cedar)] font-black mt-0.5">
                      {charData?.faculty} — {charData?.major}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCharModal(false)}
                  aria-label={t('common.close', undefined, locale)}
                  className="p-2 rounded hover:bg-[var(--color-paper-warm)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-4 bg-[var(--color-paper-card)] rounded-xl text-base text-[var(--color-ink)] leading-relaxed border border-[var(--color-coffee-roast)]/20 font-medium">
                {charData?.description}
              </div>

              <div className="space-y-3.5 text-base">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300">
                  <span className="font-black text-sm text-emerald-800 flex items-center gap-1.5 uppercase tracking-wide">
                    <Sparkles size={16} /> {localizedBrief?.laymanSkill?.skillName ? `${t('topBar.positiveTrait', undefined, locale)}: ${localizedBrief.laymanSkill.skillName}` : t('topBar.positiveTrait', undefined, locale)}
                  </span>
                  <p className="text-[var(--color-ink)] mt-1 font-bold text-sm leading-relaxed">
                    {localizedBrief?.laymanSkill?.coreMechanicDesc ?? localizedBrief?.laymanSkill?.summary ?? charData?.positiveTrait}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300">
                  <span className="font-black text-sm text-rose-800 uppercase tracking-wide">{t('topBar.negativeTrait', undefined, locale)}</span>
                  <p className="text-[var(--color-ink)] mt-1 font-bold text-sm leading-relaxed">
                    {localizedBrief?.laymanSkill?.challengeDesc ?? charData?.negativeTrait}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300">
                  <span className="font-black text-sm text-amber-800 uppercase tracking-wide">
                    {t('topBar.thesisSpawn', undefined, locale)}
                  </span>
                  <p className="text-[var(--color-ink)] mt-1 font-bold text-sm leading-relaxed">{charData?.finalProjectSpawn}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--color-coffee-roast)]/20 flex justify-end">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowCharModal(false)}
                  className="px-7 py-2.5 rounded-xl bg-[var(--color-coffee-roast)] hover:bg-[var(--color-coffee-umber)] text-[var(--color-paper-cream)] font-black text-base cursor-pointer transition-colors flat-sheen"
                >
                  {t('topBar.charModalClose', undefined, locale)}
                </motion.button>
              </div>
            </div>
          </ModalBackdrop>
        </div>
      )}
    </div>
  );
};

export const GameplayTopBar = React.memo(GameplayTopBarComponent);
