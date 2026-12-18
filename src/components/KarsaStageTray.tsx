// src/components/KarsaStageTray.tsx - Right-Side Stage Script Ledger & Mask HUD for CHR-15 Karsa
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Drama, Flame, ShieldCheck, Sparkles, X } from 'lucide-react';
import { KARSA_MASK_ICONS } from '../data/assetMap';
import { KARSA_FP_THRESHOLD, KARSA_SINS_ORDER } from '../data/constants';
import { KARSA_SINS_META } from '../data/karsaCards';
import type { ActiveRunState, KarsaSinId } from '../data/types';
import { calcKarsaFpCounter } from '../engine/karsaMechanics';
import { t } from '../engine/i18n';
import { useSettingsStore } from '../store/useSettingsStore';
import { soundManager } from './AudioPlayer';
import { ModalBackdrop } from './ModalBackdrop';

interface KarsaStageTrayProps {
  run: ActiveRunState;
  disabled?: boolean;
}

export const KarsaStageTray: React.FC<KarsaStageTrayProps> = ({ run, disabled = false }) => {
  const locale = useSettingsStore((s) => s.locale);
  const [isGuideOpen, setGuideOpen] = useState(false);

  const activeMask = run.karsaActiveMask ?? null;
  const meta = activeMask ? KARSA_SINS_META[activeMask] : null;
  const isFinale = Boolean(run.karsaIsInFinale);
  const turnsLeft = run.karsaFinaleTurnsLeft ?? 0;
  const idStacks = run.karsaIdStacks ?? 0;
  const superegoStacks = run.karsaSuperegoStacks ?? 0;
  const egoStacks = run.karsaEgoStacks ?? 0;
  const fpCounter = calcKarsaFpCounter(idStacks, superegoStacks, egoStacks);
  const fpRatioPct = Math.min(100, Math.round((fpCounter / KARSA_FP_THRESHOLD) * 100));

  const poolProg = run.karsaFinalePoolProgress ?? 0;
  const poolUnd = run.karsaFinalePoolUnderstanding ?? 0;

  const sinLabel = (sin: KarsaSinId) => t(`karsa.sin_${sin}_name`, undefined, locale);
  const sinPos = (sin: KarsaSinId) => t(`karsa.sin_${sin}_pos`, undefined, locale);
  const sinNeg = (sin: KarsaSinId) => t(`karsa.sin_${sin}_neg`, undefined, locale);
  const sinTrig = (sin: KarsaSinId) => t(`karsa.sin_${sin}_trig`, undefined, locale);

  return (
    <>
      <div
        id="tutorial-karsa-tray"
        className={`relative z-30 w-[412px] max-w-[92vw] pointer-events-auto select-none transition-opacity duration-150 ${
          disabled ? 'opacity-65 pointer-events-none' : ''
        }`}
      >
        {/* School Utility × Stage Script Binder Card */}
        <div
          className="relative rounded-2xl border-2 bg-[#FAF6EE] shadow-[0_6px_0_#241711] overflow-hidden"
          style={{ borderColor: isFinale ? '#B45309' : (meta?.borderHex ?? '#3D2614') }}
        >
          {/* Top Theater Curtain Perforated Ribbon */}
          <div
            className="px-3 py-1.5 flex items-center justify-between gap-2 border-b-2"
            style={{
              backgroundColor: isFinale ? '#78350F' : (meta?.accentHex ?? '#3D2614'),
              borderColor: '#241711',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-6 h-6 rounded-md bg-[#FAF6EE] border border-[#241711] flex items-center justify-center text-[#241711] shrink-0">
                <Drama size={14} />
              </span>
              <span className="text-xs font-black uppercase tracking-wider text-[#FAF6EE] truncate">
                {isFinale
                  ? t('karsa.finaleBanner', { turns: 5 - Math.max(1, turnsLeft) }, locale)
                  : t('karsa.trayTitle', undefined, locale)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                soundManager.playCue('open');
                setGuideOpen(true);
              }}
              className="shrink-0 min-h-[28px] px-2.5 py-0.5 rounded-lg bg-[#FAF6EE] hover:bg-[#FEF3C7] border border-[#241711] text-[#241711] text-xs font-black uppercase tracking-wide flex items-center gap-1 cursor-pointer transition-colors"
            >
              <BookOpen size={13} className="text-[#92400E]" />
              <span>{t('karsa.guideBtn', undefined, locale)}</span>
            </button>
          </div>

          {/* Body: Mask Medallion + Active Buff/Debuff Strips */}
          <div className="p-2.5 flex items-start gap-2.5">
            {/* Ornate Stage Medallion (uses animal mask/7ds clear bg) */}
            <div
              className="w-[68px] h-[68px] rounded-xl border-2 shrink-0 flex flex-col items-center justify-center relative overflow-hidden p-1"
              style={{
                backgroundColor: meta ? meta.paperTintHex : '#F5EFE6',
                borderColor: meta ? meta.borderHex : '#8C6D53',
              }}
            >
              <span className="absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-[#B45309]/50" />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#B45309]/50" />
              {activeMask ? (
                <img
                  src={KARSA_MASK_ICONS[activeMask]}
                  alt={sinLabel(activeMask)}
                  className="w-12 h-12 object-contain pointer-events-none drop-shadow-xs"
                  draggable={false}
                />
              ) : (
                <Drama size={30} className="text-[#8C6D53]" />
              )}
            </div>

            {/* Active Persona Summary */}
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-sm font-black text-[#2C1810] leading-tight">
                  {activeMask ? sinLabel(activeMask) : t('karsa.noMaskTitle', undefined, locale)}
                </span>
                {isFinale && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#ECFDF5] border border-[#059669] text-[#065F46] text-xs font-black uppercase tracking-wide">
                    <ShieldCheck size={12} />
                    <span>{t('karsa.finaleBuffOnlyTag', undefined, locale)}</span>
                  </span>
                )}
              </div>

              {activeMask ? (
                <div className="space-y-1">
                  {/* Buff Stamp Strip */}
                  <div className="px-2 py-1 rounded-md bg-[#ECFDF5] border border-[#10B981]/70 text-[#065F46] text-xs font-bold leading-snug flex items-start gap-1.5">
                    <Sparkles size={12} className="shrink-0 mt-0.5 text-[#059669]" />
                    <span>{sinPos(activeMask)}</span>
                  </div>
                  {/* Debuff Stamp Strip */}
                  <div
                    className={`px-2 py-1 rounded-md border text-xs font-bold leading-snug flex items-start gap-1.5 ${
                      isFinale
                        ? 'bg-[#F5EFE6] border-[#CBB59D] text-[#78716C] line-through'
                        : 'bg-[#FFF1F2] border-[#FB7185] text-[#9F1239]'
                    }`}
                  >
                    <Flame size={12} className="shrink-0 mt-0.5" />
                    <span>{isFinale ? t('karsa.debuffNegated', undefined, locale) : sinNeg(activeMask)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs font-semibold text-[#5C3D28] leading-snug">
                  {t('karsa.noMaskDesc', undefined, locale)}
                </p>
              )}
            </div>
          </div>

          {/* Footer: Freud Ledger (Id / Superego / Ego) + FP Progress or Finale Pool */}
          <div className="px-3 pb-3 pt-1.5 border-t border-[#D4C3A3] bg-[#F5EFE6] space-y-2">
            {isFinale ? (
              <div className="px-2.5 py-1.5 rounded-lg bg-[#FEF3C7] border-2 border-[#D97706] flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#92400E] uppercase tracking-wide">
                  {t('karsa.finalePoolLabel', undefined, locale)}
                </span>
                <span className="text-xs font-black text-[#78350F]">
                  {t('karsa.finalePoolStats', { prog: poolProg, und: poolUnd }, locale)}
                </span>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between text-xs font-black text-[#3D2614] mb-1">
                  <span>{t('karsa.fpCounterLabel', undefined, locale)}</span>
                  <span className={fpCounter >= KARSA_FP_THRESHOLD ? 'text-[#B45309]' : ''}>
                    {fpCounter}/{KARSA_FP_THRESHOLD}{' '}
                    {fpCounter >= KARSA_FP_THRESHOLD ? `· ${t('karsa.fpReadyTag', undefined, locale)}` : ''}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#EADBCE] border border-[#8C6D53] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${fpRatioPct}%`,
                      backgroundColor: fpCounter >= KARSA_FP_THRESHOLD ? '#D97706' : '#15803D',
                    }}
                  />
                </div>
              </div>
            )}

            {/* Freud 3-Stack Notebook Cells */}
            <div className="grid grid-cols-3 gap-1.5">
              <div className="px-2 py-1 rounded-md bg-[#FFF1F2] border border-[#FDA4AF] text-center">
                <span className="block text-xs font-black text-[#9F1239] truncate">
                  {t('karsa.idLabel', undefined, locale)}
                </span>
                <span className="text-sm font-black text-[#881337]">{idStacks}</span>
              </div>
              <div className="px-2 py-1 rounded-md bg-[#EFF6FF] border border-[#93C5FD] text-center">
                <span className="block text-xs font-black text-[#1E40AF] truncate">
                  {t('karsa.superegoLabel', undefined, locale)}
                </span>
                <span className="text-sm font-black text-[#1E3A8A]">{superegoStacks}</span>
              </div>
              <div className="px-2 py-1 rounded-md bg-[#ECFDF5] border border-[#6EE7B7] text-center">
                <span className="block text-xs font-black text-[#065F46] truncate">
                  {t('karsa.egoLabel', undefined, locale)}
                </span>
                <span className="text-sm font-black text-[#064E3B]">{egoStacks}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 7 Deadly Sins Guide Drawer Modal (Touch & Mobile Friendly) */}
      <AnimatePresence>
        {isGuideOpen && (
          <ModalBackdrop zIndex="z-[120]" onClose={() => setGuideOpen(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              className="w-[820px] max-w-[94vw] max-h-[86vh] flex flex-col bg-[#FAF6EE] border-2 border-[#3D2614] rounded-3xl shadow-2xl overflow-hidden select-none"
            >
              <div className="px-6 py-4 bg-[#3D2614] text-[#FAF6EE] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5">
                  <Drama size={20} className="text-[#FDE68A]" />
                  <h3 className="text-lg font-black tracking-tight">
                    {t('karsa.guideModalTitle', undefined, locale)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FAF6EE] hover:bg-[#FEF3C7] text-[#241711] text-xs font-black uppercase flex items-center gap-1 cursor-pointer"
                >
                  <X size={16} />
                  <span>{t('karsa.guideClose', undefined, locale)}</span>
                </button>
              </div>

              <div className="p-5 overflow-y-auto custom-scrollbar space-y-3">
                <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#D97706] text-xs font-bold text-[#78350F]">
                  {t('karsa.fpFormulaHint', undefined, locale)}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {KARSA_SINS_ORDER.map((sin) => {
                    const m = KARSA_SINS_META[sin];
                    const isCurrent = activeMask === sin;
                    return (
                      <div
                        key={sin}
                        className="rounded-2xl border-2 p-3 flex items-start gap-3"
                        style={{
                          backgroundColor: isCurrent ? m.paperTintHex : '#F5EFE6',
                          borderColor: isCurrent ? m.borderHex : '#D4C3A3',
                        }}
                      >
                        <div
                          className="w-14 h-14 rounded-xl border-2 shrink-0 flex items-center justify-center p-1 bg-[#FAF6EE]"
                          style={{ borderColor: m.borderHex }}
                        >
                          <img
                            src={KARSA_MASK_ICONS[sin]}
                            alt={sinLabel(sin)}
                            className="w-11 h-11 object-contain"
                            draggable={false}
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-black text-[#2C1810]">{sinLabel(sin)}</span>
                            <span className="text-xs font-extrabold text-[#5C3D28]">{sinTrig(sin)}</span>
                          </div>
                          <p className="text-xs font-bold text-[#065F46] leading-snug">
                            + {sinPos(sin)}
                          </p>
                          <p className="text-xs font-bold text-[#9F1239] leading-snug">
                            − {sinNeg(sin)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </ModalBackdrop>
        )}
      </AnimatePresence>
    </>
  );
};
