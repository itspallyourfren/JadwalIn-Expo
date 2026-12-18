import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import type { TaskRunState } from '../data/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeTask } from '../engine/i18n';

interface TaskReadyPopupProps {
  task: TaskRunState | null;
  isCelyn?: boolean;
  isTutorialMode?: boolean;
  onClose: () => void;
  onTurnIn: (task: TaskRunState) => void;
}

export const TaskReadyPopup: React.FC<TaskReadyPopupProps> = ({
  task,
  isCelyn: _isCelyn = false,
  isTutorialMode = false,
  onClose,
  onTurnIn,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(6);
  const locale = useSettingsStore((s) => s.locale);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!task) return;
    soundManager.playSfx('success');
    setSecondsLeft(6);

    // In tutorial mode, avoid auto-dismissing so player has time to learn
    if (isTutorialMode) return;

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

    const handleGlobalPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('#tutorial-task-ready-turnin-button')) return;
      onCloseRef.current();
    };

    const listenerTimer = window.setTimeout(() => {
      window.addEventListener('mousedown', handleGlobalPointerDown);
      window.addEventListener('touchstart', handleGlobalPointerDown, { passive: true });
    }, 120);

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearInterval(interval);
      window.clearTimeout(listenerTimer);
      window.removeEventListener('mousedown', handleGlobalPointerDown);
      window.removeEventListener('touchstart', handleGlobalPointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [task, isTutorialMode]);

  if (!task) return null;
  const locTask = localizeTask(task, locale);
  const percent = Math.min(100, Math.round((task.progress / task.targetProgress) * 100));

  return (
    <div
      id="tutorial-task-ready-popup"
      className={`fixed top-8 left-1/2 -translate-x-1/2 ${
        isTutorialMode ? 'z-[50000]' : 'z-[110]'
      } w-full max-w-xl px-4 pointer-events-none select-none`}
    >
      <AnimatePresence>
        <motion.div
          key={task.id}
          initial={{ opacity: 0, y: -16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.98 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          onClick={onClose}
          title={t('restOutcomeModal.clickToClose', undefined, locale)}
          className="pointer-events-auto cursor-pointer"
        >
          <div
            onClick={onClose}
            className="w-full bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl shadow-xl overflow-hidden p-6 flex flex-col gap-3.5 relative select-none cursor-pointer pointer-events-auto"
          >
            {/* Top Row: Icon, Badges, Title & Close Button */}
            <div className="flex items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#EADBCE] border border-[#CBB59D] flex items-center justify-center text-[#2D5A27] relative shrink-0">
                  <div className="absolute -top-1.5 -right-1.5">
                    <Sparkles size={14} className="text-[#B45309]" />
                  </div>
                  <CheckCircle2 size={22} />
                </div>

                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-[0.15em] text-[#2D5A27] bg-[#E8F5E9] px-2.5 py-0.5 rounded border border-[#C8E6C9]">
                      {t('taskReady.tag', undefined, locale)}
                    </span>
                    <span className="text-xs text-[#2D5A27] font-extrabold">
                      {t('taskReady.sub', undefined, locale)}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-[#3D2614] tracking-wide mt-0.5 leading-snug">
                    {locTask.title}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!isTutorialMode && (
                  <span
                    className="px-2.5 py-1 rounded-md bg-[#EADBCE] border border-[#CBB59D] text-xs font-bold text-[#5C3D24] tracking-wider"
                    title="Waktu hitung mundur otomatis menutup"
                  >
                    {secondsLeft}s
                  </span>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                  }}
                  className="w-8 h-8 rounded-lg bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#5C3D24] flex items-center justify-center cursor-pointer transition-colors"
                  title={t('taskReady.closeTooltip', undefined, locale)}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#D4C3A3] relative z-10">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-bold text-[#5C3D24]">
                  {percent}% {t('common.score', undefined, locale)}
                </span>
                <span className="text-xs text-[#8C6D52] font-medium">
                  {t('restOutcomeModal.clickToClose', undefined, locale)}
                </span>
              </div>

              <button
                id="tutorial-task-ready-turnin-button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTurnIn(task);
                  onClose();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#2D5A27] hover:bg-[#1E3F1A] text-white text-xs font-black tracking-wider uppercase flex items-center gap-2 cursor-pointer transition-all shadow-md flat-sheen"
              >
                <Sparkles size={14} />
                <span>{t('taskReady.submitBtn', undefined, locale)}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
