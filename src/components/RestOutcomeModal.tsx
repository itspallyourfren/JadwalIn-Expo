import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, Moon, Sparkles, BookOpen, X, Zap, Heart, AlertTriangle } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import type { RestResult, RestValence } from '../data/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeRest, tCourse, formatActionLogEffect } from '../engine/i18n';

interface RestOutcomeModalProps {
  result: RestResult | null;
  onClose: () => void;
}

export const RestOutcomeModal: React.FC<RestOutcomeModalProps> = ({ result, onClose }) => {
  const [secondsLeft, setSecondsLeft] = useState(4);
  const locale = useSettingsStore((s) => s.locale);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!result) return;
    soundManager.playSfx('rest');
    setSecondsLeft(4);

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onCloseRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearInterval(interval);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [result]);

  if (!result) return null;
  const locRest = localizeRest(result, locale);
  const valence: RestValence | undefined = result.valence;
  const valenceBadgeClass =
    valence === 'Positif'
      ? 'bg-[#D1FAE5] text-[#065F46] border-[#6EE7B7]'
      : valence === 'Negatif'
      ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]'
      : 'bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]';

  return (
    <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[110] w-full max-w-xl px-4 pointer-events-none select-none">
      <AnimatePresence>
        <motion.div
          key={result.id || result.name}
          initial={{ opacity: 0, y: -16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.98 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="pointer-events-auto cursor-pointer"
          onClick={onClose}
          title={t('restOutcomeModal.clickToClose', undefined, locale)}
        >
          <div
            id="tutorial-rest-outcome-card"
            onClick={onClose}
            className="w-full bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl shadow-xl overflow-hidden p-6 flex flex-col gap-3.5 relative select-none cursor-pointer pointer-events-auto"
          >
            {/* Top Bar: Icon, Title, and Close Button */}
            <div className="flex items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#EADBCE] border border-[#CBB59D] flex items-center justify-center text-[#5C3D24] relative shrink-0">
                  <div className="absolute -top-1.5 -right-1.5">
                    <Sparkles size={14} className="text-[#B45309]" />
                  </div>
                  {result.id === 'IST_02' ? <Moon size={22} /> : <Coffee size={22} />}
                </div>

                <div className="flex flex-col">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase tracking-[0.15em] text-[#8C6D52] bg-[#EADBCE] px-2.5 py-0.5 rounded border border-[#CBB59D]">
                      {t('restOutcomeModal.title', undefined, locale)}
                    </span>
                    {valence && (
                      <span className={`text-xs font-black px-2 py-0.5 rounded border ${valenceBadgeClass}`}>
                        {t(`restOutcomeModal.valence${valence}`, undefined, locale)}
                      </span>
                    )}
                    <span className="text-xs text-[#8C6D52] font-bold">
                      {t('restOutcomeModal.sub', undefined, locale)}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-[#3D2614] tracking-wide mt-0.5 leading-snug">
                    {locRest.name}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span
                  className="px-2.5 py-1 rounded-md bg-[#EADBCE] border border-[#CBB59D] text-xs font-bold text-[#5C3D24] tracking-wider"
                >
                  {secondsLeft}s
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                  }}
                  className="w-8 h-8 rounded-lg bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#5C3D24] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Description Text */}
            <p className="text-sm text-[#5C3D24] font-medium leading-relaxed relative z-10 pl-0.5">
              {locRest.description}
            </p>

            {/* Stat Deltas Row */}
            <div className="flex flex-wrap items-center gap-2.5 relative z-10">
              {/* Energy */}
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-sm font-black text-[#92400E]">
                <Zap size={16} fill="currentColor" />
                <span>{result.energy >= 0 ? `+${result.energy}` : result.energy} {t('common.energy', undefined, locale)}</span>
              </div>

              {/* Joy */}
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#FEE2E2] border border-[#FECACA] text-sm font-black text-[#991B1B]">
                <Heart size={16} fill="currentColor" />
                <span>{result.joy >= 0 ? `+${result.joy}` : result.joy} {t('common.joy', undefined, locale)}</span>
              </div>

              {/* Stress */}
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#E0E7FF] border border-[#C7D2FE] text-sm font-black text-[#3730A3]">
                <AlertTriangle size={16} />
                <span>{result.stress <= 0 ? `${result.stress}` : `+${result.stress}`} {t('common.stress', undefined, locale)}</span>
              </div>

              {/* Understanding Bonus if present */}
              {result.understandingBonus && (
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#E0F2FE] border border-[#BAE6FD] text-sm font-black text-[#075985]">
                  <BookOpen size={16} className="text-[#0284C7] shrink-0" />
                  <span>+{result.understandingBonus.amount} {t('common.understanding', undefined, locale)} ({tCourse(result.understandingBonus.course, locale)})</span>
                </div>
              )}
            </div>

            {/* Special Conditions or Effects if present */}
            {result.specialEffects && result.specialEffects.length > 0 && (
              <div className="flex flex-col gap-1.5 relative z-10 pt-2 border-t border-[#D4C3A3]">
                {result.specialEffects.map((eff, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-xs text-[#5C3D24] font-bold leading-snug"
                  >
                    <Sparkles size={14} className="text-[#B45309] shrink-0 mt-0.5" />
                    <span>{formatActionLogEffect(eff, locale)}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Auto-Dismiss Notice Footer */}
            <div className="flex items-center justify-between text-xs text-[#8C6D52] pt-2 border-t border-[#D4C3A3] relative z-10">
              <span>{t('common.log', undefined, locale)}</span>
              <span className="flex items-center gap-1.5">
                <strong className="text-[#3D2614] font-bold">{secondsLeft}s</strong>
                <span className="opacity-70">· {t('restOutcomeModal.clickToClose', undefined, locale)}</span>
              </span>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
