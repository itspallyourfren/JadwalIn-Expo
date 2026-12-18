// src/components/DrawerSplashPopup.tsx - Lightweight Pop-up for Splash Progress on Tasks in Drawer
import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, FolderOpen } from 'lucide-react';
import type { TaskId, TaskScale } from '../data/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { localizeTask, t, tCourse } from '../engine/i18n';
import { TaskScaleBadge } from './TaskScaleBadge';
import { soundManager } from './AudioPlayer';

export interface DrawerSplashItem {
  taskId: TaskId;
  name: string;
  course: string;
  scale: TaskScale;
  prevProgress: number;
  newProgress: number;
  targetProgress: number;
}

interface DrawerSplashPopupProps {
  items: DrawerSplashItem[];
  onDismiss: () => void;
}

export const DrawerSplashPopup: React.FC<DrawerSplashPopupProps> = ({ items, onDismiss }) => {
  const locale = useSettingsStore((s) => s.locale);

  useEffect(() => {
    if (items.length === 0) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 4800);
    return () => window.clearTimeout(timer);
  }, [items, onDismiss]);

  const headerTitle = t('docket.splashDrawerTitle', undefined, locale);
  const subHint = t('docket.splashDrawerHint', undefined, locale);
  const progressLabel = t('common.progress', undefined, locale);

  return (
    <AnimatePresence>
      {items.length > 0 && (
        <motion.div
          key="drawer-splash-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => {
            soundManager.playSfx('click');
            onDismiss();
          }}
          className="fixed inset-0 z-[125] flex items-start justify-center pt-14 bg-[#241711]/30 pointer-events-auto cursor-pointer select-none"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="w-[520px] max-w-[92vw] rounded-2xl bg-[#FAF6EE] border-2 border-[#3D2614] p-5 shadow-2xl flex flex-col gap-3.5"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b-2 border-[#D4C3A3] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#FDF4FF] border-2 border-[#C026D3] flex items-center justify-center text-[#C026D3] shrink-0">
                  <FolderOpen size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-[#3D2614] leading-tight">
                    {headerTitle}
                  </h3>
                  <span className="text-xs font-bold text-[#7A583A]">
                    {subHint}
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#EADBCE] border border-[#CBB59D] text-xs font-black text-[#3D2614] uppercase tracking-wider shrink-0">
                {t('docket.splashDrawerCount', { count: items.length }, locale)}
              </span>
            </div>

            {/* Vertical List of Affected Drawer Tasks */}
            <div className="flex flex-col gap-2.5 max-h-[380px] overflow-y-auto pr-0.5">
              {items.map((item, idx) => {
                const delta = Math.max(0, item.newProgress - item.prevProgress);
                const prevPct = Math.min(
                  100,
                  Math.round((item.prevProgress / Math.max(1, item.targetProgress)) * 100)
                );
                const newPct = Math.min(
                  100,
                  Math.round((item.newProgress / Math.max(1, item.targetProgress)) * 100)
                );
                const localizedTitle = localizeTask(
                  { id: item.taskId, name: item.name, course: item.course },
                  locale
                ).title;
                const isDone = newPct >= 100;

                return (
                  <motion.div
                    key={item.taskId}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.06, duration: 0.2 }}
                    className="rounded-xl bg-[#FFFDF9] border-2 border-[#D4C3A3] p-3.5 flex flex-col gap-2 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <TaskScaleBadge scale={item.scale} />
                        <span className="text-xs font-black text-[#7A583A] truncate">
                          {tCourse(item.course, locale)}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-fuchsia-100 border border-fuchsia-400 text-fuchsia-900 text-xs font-black flex items-center gap-1 shrink-0">
                        <Sparkles size={12} className="text-fuchsia-700" />
                        <span>+{delta} {progressLabel}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base font-black text-[#3D2614] truncate leading-snug">
                        {localizedTitle}
                      </h4>
                      <span className={`text-sm font-black shrink-0 ${isDone ? 'text-emerald-700' : 'text-[#C026D3]'}`}>
                        {item.prevProgress} ➔ {item.newProgress}/{item.targetProgress} ({newPct}%)
                      </span>
                    </div>

                    {/* Animated Progress Bar */}
                    <div className="w-full h-3 bg-[#EADBCE] border border-[#CBB59D] rounded-full overflow-hidden relative">
                      {/* Base Previous Progress */}
                      <div
                        className={`h-full rounded-l-full ${isDone ? 'bg-emerald-600' : 'bg-[#D946EF]/45'}`}
                        style={{ width: `${prevPct}%` }}
                      />
                      {/* Animated Splash Gain Fill */}
                      <motion.div
                        initial={{ width: `${prevPct}%` }}
                        animate={{ width: `${newPct}%` }}
                        transition={{ duration: 0.55, delay: 0.1 + idx * 0.06, ease: 'easeOut' }}
                        className={`absolute top-0 left-0 bottom-0 rounded-full ${
                          isDone ? 'bg-emerald-600' : 'bg-[#FF73FE]'
                        }`}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
