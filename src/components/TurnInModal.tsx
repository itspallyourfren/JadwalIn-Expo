// src/components/TurnInModal.tsx - Anime RPG Crystal Confirmation Modal for Turn In with Receipt & Stamp Ceremony
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertTriangle, X, Sparkles, Flame, Stamp } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import { GlassPanel } from './GlassPanel';
import { ModalBackdrop } from './ModalBackdrop';
import type { TaskId, TaskRunState } from '../data/types';
import { MENTAL_BURDEN_BY_SCALE } from '../data/constants';
import { useSettingsStore } from '../store/useSettingsStore';
import { useGameStore } from '../store/useGameStore';
import { canClutchSubmitTask, getTaskEffectiveRemainingBabak } from '../engine/formula';
import { getProjectedGrade } from '../engine/grade';
import { t, localizeTask, tCourse, tScale } from '../engine/i18n';

interface TurnInModalProps {
  task: TaskRunState | null;
  currentUnderstanding?: number;
  isOpen: boolean;
  isCelyn?: boolean;
  isTutorialMode?: boolean;
  onClose: () => void;
  onConfirm: (taskId: TaskId) => void;
  onConfirmClutch?: (taskId: TaskId) => void;
}

export const TurnInModal: React.FC<TurnInModalProps> = ({
  task,
  currentUnderstanding = 0,
  isOpen,
  isCelyn: _isCelyn = false,
  isTutorialMode = false,
  onClose,
  onConfirm,
  onConfirmClutch,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const currentRun = useGameStore((s) => s.currentRun);
  const [isStamped, setIsStamped] = useState(false);

  useEffect(() => {
    setIsStamped(false);
  }, [isOpen, task?.id]);

  if (!isOpen || !task) return null;

  const locTask = localizeTask(task, locale);
  const isProgReady = task.progress >= task.targetProgress;
  const isUndReady = task.optionalCategory === 'Perlombaan' ? currentUnderstanding >= task.targetUnderstanding : true;
  const isScoreExpReady = !task.requiresScoreExplosion || Boolean(task.isScoreExplosionMet);
  const isFinalPerfReady = !task.requiresFinalPerformance || Boolean(task.isFinalPerformanceMet);
  const isReady = isProgReady && isUndReady && isScoreExpReady && isFinalPerfReady;
  const isClutchMode = !isReady && !task.isOptionalTask && Boolean(currentRun && canClutchSubmitTask(currentRun, task));
  const percent = isReady ? 100 : task.targetProgress > 0 ? Math.min(99, Math.floor((task.progress / task.targetProgress) * 100)) : 0;

  const rem = currentRun
    ? getTaskEffectiveRemainingBabak(task, currentRun.cycle, currentRun.phase)
    : task.remainingBabak;
  const isEarly = rem >= 4;
  const isNearDeadline = rem <= 1;
  const projectedGrade = currentRun?.isExpoMode
    ? currentUnderstanding >= task.targetUnderstanding
      ? 'A'
      : currentUnderstanding >= Math.round(task.targetUnderstanding * 0.7)
        ? 'B+'
        : 'B'
    : getProjectedGrade(currentUnderstanding);
  const reliefBurden = task.isOptionalTask ? 0 : (MENTAL_BURDEN_BY_SCALE[task.scale] ?? 1);

  const timingBadge = isEarly
    ? t('turnInModal.timingEarly', { rem }, locale)
    : isNearDeadline
      ? t('turnInModal.timingClutch', { rem }, locale)
      : t('turnInModal.timingNormal', { rem }, locale);
  const timingClass = isEarly
    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
    : isNearDeadline
      ? 'bg-rose-100 text-rose-800 border-rose-300'
      : 'bg-amber-100 text-amber-900 border-amber-300';

  const lecturerNoteKey =
    currentUnderstanding >= 85 && isEarly
      ? 'turnInModal.noteHighEarly'
      : currentUnderstanding >= 85
        ? 'turnInModal.noteHigh'
        : isEarly
          ? 'turnInModal.noteEarly'
          : isNearDeadline && currentUnderstanding < 45
            ? 'turnInModal.noteClutchLow'
            : isNearDeadline
              ? 'turnInModal.noteClutch'
              : 'turnInModal.noteDefault';

  const reactionKey = isEarly
    ? 'turnInModal.reactEarly'
    : isNearDeadline
      ? 'turnInModal.reactClutch'
      : 'turnInModal.reactDefault';

  const handleFinishStamped = () => {
    onConfirm(task.id);
    onClose();
  };

  return (
    <AnimatePresence>
      <ModalBackdrop
        zIndex={isTutorialMode ? 'z-[50000]' : 'z-[130]'}
        onClose={isStamped ? handleFinishStamped : onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 12 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative z-10 w-full max-w-2xl select-none"
        >
          <GlassPanel
            shape="cutBoth"
            tone="glass-strong"
            className={`border-2 relative overflow-hidden ${
              isReady
                ? 'border-[var(--color-understanding)]'
                : isClutchMode
                  ? 'border-rose-600'
                  : 'border-[var(--color-stress)]'
            }`}
            innerClassName="p-7 flex flex-col gap-5 text-[var(--color-coffee-roast)]"
          >
            {/* Stempel Fisik Jatuh Saat Pengumpulan Dikonfirmasi */}
            <AnimatePresence>
              {isStamped && (
                <motion.div
                  initial={{ scale: 2.3, opacity: 0, rotate: -18 }}
                  animate={{ scale: 1, opacity: 1, rotate: -7 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                  className="absolute right-8 top-4 z-30 pointer-events-none px-4 py-2 rounded-xl border-4 border-emerald-700 bg-emerald-50/95 text-emerald-800 shadow-lg"
                >
                  <div className="flex items-center gap-2">
                    <Stamp size={22} className="text-emerald-700" />
                    <div className="leading-none">
                      <span className="block text-xl font-black tracking-widest uppercase">
                        {t('turnInModal.stampTitle', undefined, locale)}
                      </span>
                      <span className="block text-xs font-bold uppercase tracking-wider text-emerald-700">
                        {t('turnInModal.stampSub', undefined, locale)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[var(--color-coffee-umber)]/20">
              <div className="flex items-center gap-3.5">
                {isReady ? (
                  <div className="w-11 h-11 rounded-xl bg-[var(--color-understanding)]/15 border border-[var(--color-understanding)]/40 flex items-center justify-center text-[var(--color-understanding)] shrink-0">
                    <CheckCircle2 size={22} />
                  </div>
                ) : isClutchMode ? (
                  <div className="w-11 h-11 rounded-xl bg-rose-600/15 border border-rose-600/40 flex items-center justify-center text-rose-600 shrink-0">
                    <Flame size={22} />
                  </div>
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-[var(--color-stress)]/15 border border-[var(--color-stress)]/40 flex items-center justify-center text-[var(--color-stress)] shrink-0">
                    <AlertTriangle size={22} />
                  </div>
                )}
                <div>
                  <h3 className="font-black text-xl tracking-wide text-[var(--color-coffee-roast)] uppercase">
                    {isStamped
                      ? t('turnInModal.receiptTitle', undefined, locale)
                      : isReady
                        ? t('turnInModal.readyTitle', undefined, locale)
                        : isClutchMode
                          ? t('turnInModal.clutchTitle', undefined, locale)
                          : t('turnInModal.unreadyTitle', undefined, locale)}
                  </h3>
                  <span className="text-xs font-bold text-[var(--color-coffee-umber)] mt-0.5 block">
                    {tCourse(task.course, locale)} · {tScale(task.scale, locale)}
                  </span>
                </div>
              </div>
              {!isTutorialMode && !isStamped && (
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg bg-[var(--color-paper-card)] hover:bg-[var(--color-peanut-tan)]/30 text-[var(--color-coffee-umber)] border border-[var(--color-coffee-umber)]/20 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {/* Task Card Info */}
            <div className="p-4 rounded-xl border border-[var(--color-coffee-umber)]/25 bg-[var(--color-paper-card)]">
              <div className="flex justify-between items-start gap-2 mb-2.5">
                <span className="font-black text-base text-[var(--color-coffee-roast)]">{locTask.title}</span>
                {isReady ? (
                  <span className={`text-xs font-black px-2.5 py-1 rounded border shrink-0 ${timingClass}`}>
                    {timingBadge}
                  </span>
                ) : (
                  <span className="text-xs font-black uppercase px-2.5 py-1 rounded border bg-[var(--color-stress)]/15 text-[var(--color-stress)] border-[var(--color-stress)]/30 shrink-0">
                    {`${percent}%`}
                  </span>
                )}
              </div>

              {isReady ? (
                <div className="grid grid-cols-3 gap-3 text-xs pt-2.5 border-t border-[var(--color-coffee-umber)]/15">
                  <div className="p-2.5 rounded-lg bg-[var(--color-paper-warm)] border border-[var(--color-coffee-umber)]/15">
                    <span className="text-[var(--color-coffee-umber)] block font-bold">
                      {t('turnInModal.predictedGrade', undefined, locale)}
                    </span>
                    <span className="font-black text-[var(--color-coffee-roast)] text-xl">
                      {projectedGrade}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--color-paper-warm)] border border-[var(--color-coffee-umber)]/15">
                    <span className="text-[var(--color-coffee-umber)] block font-bold">
                      {t('common.understanding', undefined, locale)}
                    </span>
                    <span className="font-black text-[var(--color-understanding)] text-xl">
                      {currentUnderstanding} pt
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F3E8FF] border border-[#D8B4FE]">
                    <span className="text-[#6B21A8] block font-bold">
                      {t('turnInModal.deskRelief', undefined, locale)}
                    </span>
                    <span className="font-black text-[#6B21A8] text-xl">
                      {t('turnInModal.burdenDelta', { count: reliefBurden }, locale)}
                    </span>
                    <span className="block text-xs font-semibold text-[#7E22CE]">
                      {t('turnInModal.burdenLighter', undefined, locale)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 text-xs pt-2.5 border-t border-[var(--color-coffee-umber)]/15">
                  <div>
                    <span className="text-[var(--color-coffee-umber)] block font-bold">{t('common.progress', undefined, locale)}</span>
                    <span className="font-black text-[var(--color-coffee-roast)] text-base">
                      {task.progress} / {task.targetProgress} ({percent}%)
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--color-coffee-umber)] block font-bold">{t('common.understanding', undefined, locale)}</span>
                    <span className="font-black text-[var(--color-understanding)] text-base">
                      {currentUnderstanding} pt
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Detailed Explanation OR Lecturer Note & Reaction after Stamp */}
            {isStamped ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col gap-2.5"
              >
                <div className="p-3.5 rounded-xl bg-[#FEF3C7] border-2 border-[#F59E0B]/60 text-[#78350F]">
                  <span className="block text-xs font-black uppercase tracking-wider text-[#92400E] mb-1">
                    📝 {t('turnInModal.lecturerNoteLabel', undefined, locale)}
                  </span>
                  <p className="text-base font-bold leading-snug">"{t(lecturerNoteKey, undefined, locale)}"</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900">
                  <span className="block text-xs font-black uppercase tracking-wider text-emerald-700 mb-0.5">
                    💬 {t('turnInModal.reactionLabel', undefined, locale)}
                  </span>
                  <p className="text-sm font-semibold">"{t(reactionKey, undefined, locale)}"</p>
                </div>
              </motion.div>
            ) : (
              <div className="text-xs leading-relaxed text-[var(--color-coffee-umber)]">
                {isReady ? (
                  <p className="text-sm font-semibold">{t('turnInModal.readyBody', undefined, locale)}</p>
                ) : isClutchMode ? (
                  <div className="space-y-1.5 p-3 rounded-xl bg-rose-600/10 border border-rose-600/30 text-[var(--color-coffee-roast)]">
                    <p className="font-bold text-sm text-rose-700">
                      {t('turnInModal.clutchBody', undefined, locale)}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5 p-3 rounded-xl bg-[var(--color-stress)]/10 border border-[var(--color-stress)]/25 text-[var(--color-coffee-roast)]">
                    <p className="font-black text-xs text-[var(--color-stress)] uppercase">
                      {t('turnInModal.unreadyWarning', undefined, locale)}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--color-coffee-umber)]/20">
              {isStamped ? (
                <button
                  id="tutorial-turnin-continue"
                  type="button"
                  onClick={() => {
                    soundManager.playCue('select');
                    handleFinishStamped();
                  }}
                  className="relative overflow-hidden px-6 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl flex items-center gap-2 cursor-pointer transition-colors flat-sheen bg-[var(--color-coffee-roast)] hover:bg-[var(--color-coffee-umber)] text-white"
                >
                  <CheckCircle2 size={15} />
                  <span>{t('turnInModal.continueBtn', undefined, locale)}</span>
                </button>
              ) : (
                <>
                  {!isTutorialMode && (
                    <button
                      onClick={() => {
                        soundManager.playCue('cancel');
                        onClose();
                      }}
                      className="px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[var(--color-coffee-umber)] hover:text-[var(--color-coffee-roast)] rounded-xl bg-[var(--color-paper-card)] border border-[var(--color-coffee-umber)]/25 hover:border-[var(--color-coffee-roast)] transition-colors cursor-pointer"
                    >
                      {t('common.cancel', undefined, locale)}
                    </button>
                  )}
                  <button
                    id="tutorial-confirm-turnin"
                    onClick={() => {
                      if (isReady && !isTutorialMode) {
                        soundManager.playCue('complete');
                        setIsStamped(true);
                        return;
                      }
                      if (isReady) {
                        soundManager.playCue('complete');
                        onConfirm(task.id);
                      } else if (isClutchMode) {
                        soundManager.playCue('complete');
                        if (onConfirmClutch) onConfirmClutch(task.id);
                        else onConfirm(task.id);
                      } else {
                        soundManager.playCue('warning');
                        onConfirm(task.id);
                      }
                      onClose();
                    }}
                    className={`relative overflow-hidden px-6 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl flex items-center gap-2 cursor-pointer transition-colors flat-sheen ${
                      isReady
                        ? 'bg-[var(--color-coffee-roast)] hover:bg-[var(--color-coffee-umber)] text-white'
                        : isClutchMode
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : 'bg-[var(--color-stress)] hover:bg-[var(--color-stress)]/90 text-white'
                    }`}
                  >
                    {isReady ? (
                      <>
                        <Sparkles size={15} />
                        <span>{t('turnInModal.confirmReady', undefined, locale)}</span>
                      </>
                    ) : isClutchMode ? (
                      <>
                        <Flame size={15} />
                        <span>{t('turnInModal.confirmClutch', undefined, locale)}</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={15} />
                        <span>{t('turnInModal.confirmUnready', undefined, locale)}</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </GlassPanel>
        </motion.div>
      </ModalBackdrop>
    </AnimatePresence>
  );
};
