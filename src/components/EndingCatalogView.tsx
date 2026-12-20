// src/components/EndingCatalogView.tsx - Student Notebook Ending Codex (10 Endings Showcase)
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import endingJson from '../data/ending.json';
import type { EndingData, EndingId } from '../data/types';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeEnding } from '../engine/i18n';

const TIER_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  S: {
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#92400E]',
    border: 'border-[#FDE68A]',
  },
  A: {
    bg: 'bg-[#E0F2FE]',
    text: 'text-[#075985]',
    border: 'border-[#BAE6FD]',
  },
  B: {
    bg: 'bg-[#E8F5E9]',
    text: 'text-[#2D5A27]',
    border: 'border-[#C8E6C9]',
  },
  C: {
    bg: 'bg-[#EADBCE]',
    text: 'text-[#5C3D24]',
    border: 'border-[#CBB59D]',
  },
  F: {
    bg: 'bg-[#FEE2E2]',
    text: 'text-[#991B1B]',
    border: 'border-[#FECACA]',
  },
};

export interface EndingCatalogViewProps {
  unlockAll?: boolean;
}

export const EndingCatalogView: React.FC<EndingCatalogViewProps> = ({ unlockAll = false }) => {
  const archive = useGameStore((s) => s.archive);
  const locale = useSettingsStore((s) => s.locale);
  const [selectedEndingId, setSelectedEndingId] = useState<EndingId>('END_01');

  const allEndings = endingJson as EndingData[];

  // Set of unlocked ending IDs from player's archive
  const unlockedEndingIds = new Set<string>(
    (archive?.completedRuns ?? []).map((r) => r.endingId)
  );

  const selectedEnding =
    allEndings.find((e) => e.id === selectedEndingId) ?? allEndings[0];
  const locSelectedEnding = localizeEnding(selectedEnding, locale);
  const isSelectedUnlocked = unlockAll || unlockedEndingIds.has(selectedEnding.id);
  const selectedTier = TIER_COLORS[selectedEnding.tierRank] ?? TIER_COLORS.C;

  return (
    <div className="grid grid-cols-12 gap-6 flex-1 min-h-0 overflow-hidden text-[#3D2614]">
      {/* Left Column: 10 Endings List (5 Cols) */}
      <div className="col-span-5 flex flex-col gap-2.5 overflow-y-auto pr-2 h-full">
        {allEndings.map((ending) => {
          const locEnding = localizeEnding(ending, locale);
          const isUnlocked = unlockAll || unlockedEndingIds.has(ending.id);
          const isSelected = ending.id === selectedEndingId;
          const tier = TIER_COLORS[ending.tierRank] ?? TIER_COLORS.C;

          return (
            <motion.button
              key={ending.id}
              type="button"
              whileHover={{ scale: 1.01, x: 2 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => {
                soundManager.playSfx('hover');
                setSelectedEndingId(ending.id as EndingId);
              }}
              className={`w-full p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                isSelected
                  ? 'bg-[#FAF6EE] border-2 border-[#3D2614] shadow-sm'
                  : isUnlocked
                  ? 'bg-[#F4EBE1] border border-[#D4C3A3] hover:border-[#8C6D52]'
                  : 'bg-[#EADBCE]/50 border border-[#D4C3A3]/60 opacity-60 hover:opacity-80'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* Tier Badge */}
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center font-black text-sm shrink-0 ${tier.bg} ${tier.border} ${tier.text}`}
                >
                  {ending.tierRank}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#8C6D52]">
                      Ending {parseInt(ending.id.replace('END_', ''), 10)}
                    </span>
                    <span
                      className={`text-xs font-black uppercase px-1.5 py-0.2 rounded border ${
                        ending.category === 'Victory'
                          ? 'bg-[#E8F5E9] text-[#2D5A27] border border-[#C8E6C9]'
                          : 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]'
                      }`}
                    >
                      {ending.category === 'Victory' ? t('endingCatalog.passBadge', undefined, locale) : t('endingCatalog.failBadge', undefined, locale)}
                    </span>
                  </div>
                  <h4 className="text-base font-extrabold text-[#3D2614] truncate mt-0.5">
                    {isUnlocked ? locEnding.title : t('endingCatalog.lockedName', undefined, locale)}
                  </h4>
                </div>
              </div>

              {/* Status Icon */}
              <div className="shrink-0">
                {isUnlocked ? (
                  <CheckCircle2 size={18} className="text-[#2D5A27]" />
                ) : (
                  <Lock size={16} className="text-[#8C6D52]" />
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Right Column: Detail Panel (7 Cols) */}
      <div className="col-span-7 flex flex-col justify-between p-6 bg-[#F4EBE1] border border-[#D4C3A3] rounded-2xl overflow-y-auto h-full relative">
        <div className="space-y-4 relative z-10">
          {/* Header Detail: Ending Title & Tier */}
          <div className="flex items-start justify-between gap-4 border-b border-[#D4C3A3] pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-xs font-black text-[#5C3D24] px-2 py-0.5 rounded bg-[#EADBCE] border border-[#CBB59D]">
                  Ending {parseInt(selectedEnding.id.replace('END_', ''), 10)}
                </span>
                <span
                  className={`text-xs font-black uppercase px-2.5 py-0.5 rounded-md border ${
                    selectedEnding.category === 'Victory'
                      ? 'bg-[#E8F5E9] text-[#2D5A27] border border-[#C8E6C9]'
                      : 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]'
                  }`}
                >
                  {selectedEnding.category === 'Victory' ? t('endingCatalog.semesterPass', undefined, locale) : t('endingCatalog.semesterFail', undefined, locale)}
                </span>
              </div>
              <h3 className="text-2xl font-black text-[#3D2614] leading-tight">
                {isSelectedUnlocked ? locSelectedEnding.title : t('endingCatalog.lockedTitle', undefined, locale)}
              </h3>
            </div>

            {/* Tier Rank Box */}
            <div
              className={`w-16 h-16 rounded-xl border-2 flex flex-col items-center justify-center shrink-0 ${selectedTier.bg} ${selectedTier.border}`}
            >
              <span className={`text-2xl font-black leading-none ${selectedTier.text}`}>
                {selectedEnding.tierRank}
              </span>
              <span className="text-xs font-black tracking-widest uppercase text-[#8C6D52] mt-0.5">
                TIER
              </span>
            </div>
          </div>

          {/* Requirements Card */}
          <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] space-y-2.5">
            <span className="text-sm font-black text-[#5C3D24] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={15} />
              <span>{t('endingCatalog.reqTitle', undefined, locale)}</span>
            </span>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="p-2.5 rounded-lg bg-[#F4EBE1] border border-[#D4C3A3] flex justify-between">
                <span className="text-[#8C6D52]">{t('endingCatalog.targetTa', undefined, locale)}</span>
                <strong className="text-[#3D2614]">
                  {String(selectedEnding.finalProjectReq) === '1'
                    ? t('endingCatalog.done100', undefined, locale)
                    : String(selectedEnding.finalProjectReq)}
                </strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F4EBE1] border border-[#D4C3A3] flex justify-between">
                <span className="text-[#8C6D52]">{t('endingCatalog.targetGpa', undefined, locale)}</span>
                <strong className="text-[#3D2614]">{selectedEnding.gpaReq}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F4EBE1] border border-[#D4C3A3] flex justify-between">
                <span className="text-[#8C6D52]">{t('endingCatalog.targetJoy', undefined, locale)}</span>
                <strong className="text-[#3D2614]">{selectedEnding.joyReq}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F4EBE1] border border-[#D4C3A3] flex justify-between">
                <span className="text-[#8C6D52]">{t('endingCatalog.stressLimit', undefined, locale)}</span>
                <strong className="text-[#3D2614]">{selectedEnding.stressReq}</strong>
              </div>
            </div>

            {selectedEnding.specialReq !== '-' && (
              <div className="p-3 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-sm text-[#92400E]">
                <strong className="text-[#92400E] mr-1.5 font-bold">{t('endingCatalog.specialReq', undefined, locale)}</strong>
                {selectedEnding.specialReq}
              </div>
            )}
          </div>

          {/* Epilogue Story (Unlocked vs Locked) */}
          {isSelectedUnlocked ? (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] max-h-48 overflow-y-auto">
                <span className="text-sm font-black text-[#8C6D52] uppercase tracking-wider block mb-1.5">
                  {t('endingCatalog.flashbackTitle', undefined, locale)}
                </span>
                <p className="text-base text-[#3D2614] leading-relaxed font-medium italic">
                  "{locSelectedEnding.epilogue}"
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#E0F2FE] border border-[#BAE6FD] text-base leading-relaxed text-[#075985]">
                <strong className="text-[#075985] mr-1.5 font-bold">{t('endingCatalog.reflectionTitle', undefined, locale)}</strong>
                {locSelectedEnding.reflection}
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-xl bg-[#FAF6EE] border-2 border-dashed border-[#D4C3A3] text-center flex flex-col items-center justify-center gap-2">
              <Lock size={28} className="text-[#8C6D52] mb-1" />
              <h5 className="text-base font-bold text-[#3D2614]">
                {t('endingCatalog.lockedDocTitle', undefined, locale)}
              </h5>
              <p className="text-sm text-[#5C3D24] max-w-md leading-relaxed">
                {t('endingCatalog.lockedDocDesc', undefined, locale)}
              </p>
            </div>
          )}
        </div>

        {/* Footer Note */}
        <div className="pt-3 border-t border-[#D4C3A3] flex items-center justify-between text-sm text-[#8C6D52] relative z-10">
          <span className="flex items-center gap-1.5">
            <AlertCircle size={14} className="text-[#5C3D24]" />
            <span>{t('endingCatalog.footerAutoSaved', undefined, locale)}</span>
          </span>
          <span className="font-bold text-[#5C3D24]">
            {isSelectedUnlocked ? t('endingCatalog.statusUnlocked', undefined, locale) : t('endingCatalog.statusLocked', undefined, locale)}
          </span>
        </div>
      </div>
    </div>
  );
};
