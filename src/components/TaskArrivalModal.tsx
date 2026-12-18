// src/components/TaskArrivalModal.tsx - Task Arrival Notification Modal with GlassPanel
import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ClipboardList, Pin, FolderOpen, Clock, Target, Brain } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import { GlassPanel } from './GlassPanel';
import { ModalBackdrop } from './ModalBackdrop';
import { modalVariants } from './motion';
import { MENTAL_BURDEN_BY_SCALE } from '../data/constants';
import type { TaskRunState } from '../data/types';
import { calcTaskDeadlineInfo } from '../engine/formula';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeTask, tCourse } from '../engine/i18n';
import { TaskScaleBadge } from './TaskScaleBadge';

interface TaskArrivalModalProps {
  task: TaskRunState | null;
  onAccept: (pinToDesk: boolean) => void;
  canPinToDesk?: boolean;
}

export const TaskArrivalModal: React.FC<TaskArrivalModalProps> = ({
  task,
  onAccept,
  canPinToDesk = true,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  useEffect(() => {
    if (task) {
      soundManager.playSfx('card');
    }
  }, [task?.id]);

  const cycle = useGameStore((s) => s.currentRun?.cycle ?? 1);
  const phase = useGameStore((s) => s.currentRun?.phase ?? 'Pagi');

  const locTask = task ? localizeTask(task, locale) : null;
  const burden = task ? (MENTAL_BURDEN_BY_SCALE[task.scale] ?? 1) : 1;
  const deadlineInfo = task ? calcTaskDeadlineInfo(task, cycle, phase) : null;

  return (
    <AnimatePresence>
      {task && locTask && deadlineInfo ? (
        <ModalBackdrop zIndex="z-[120]" onClose={() => onAccept(false)}>
          <motion.div
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-[660px] max-w-[95%] select-none"
          >
        <GlassPanel
          shape="cutBoth"
          tone="glass-strong"
          className="w-full"
          innerClassName="p-8 flex flex-col gap-5 text-[#241711]"
        >
          {/* 1. Header Pengumuman Tugas */}
          <div className="flex items-center justify-between border-b-2 border-[#4A3325]/15 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#6B21A8]/10 text-[#6B21A8] border border-[#6B21A8]/25 flex items-center justify-center shrink-0">
                <ClipboardList size={22} />
              </div>
              <div>
                <span className="text-xs font-black text-[#6B21A8] tracking-widest uppercase block">
                  {t('taskArrival.noticeTag', undefined, locale)}
                </span>
                <span className="text-xs font-bold text-[#5C3D24]">
                  {t('taskArrival.noticeSub', undefined, locale)}
                </span>
              </div>
            </div>

            {/* Stacked 2-Line Badge: Skala Tugas (Atas) & Beban Pikiran (Bawah) */}
            <div className="flex flex-col items-end gap-1 shrink-0">
              <TaskScaleBadge scale={task.scale} locale={locale} />
              <span className="flex items-center gap-1 text-xs font-bold text-[#6B21A8] bg-[#F3E8FF] border border-[#D8B4FE] px-2.5 py-0.5 rounded shadow-2xs">
                <Brain size={13} className="text-[#6B21A8]" />
                <span>{t('taskArrival.mentalBurdenTag', { burden }, locale)}</span>
              </span>
            </div>
          </div>

          {/* 2. Informasi Mata Kuliah & Judul Tugas */}
          <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col gap-1.5 shadow-sm">
            <span className="text-xs font-black uppercase tracking-wider text-[#8B5235]">
              {t('taskArrival.courseLabel', { course: tCourse(task.course, locale) }, locale)}
            </span>
            <h2 className="text-2xl font-black text-[#241711] leading-tight mt-0.5">
              {locTask.title}
            </h2>
            <p className="text-xs font-bold text-[#5C3D24] leading-relaxed mt-1">
              {t('taskArrival.guideHint', undefined, locale)}
            </p>
          </div>

          {/* 3. Grid 3 Indikator Target Tugas */}
          <div className="grid grid-cols-3 gap-3.5 text-center">
            {/* Target Progres */}
            <div className="p-4 rounded-xl bg-[#FAF6EE] border-2 border-[#D4C3A3] flex flex-col items-center gap-1.5 shadow-xs">
              <span className="text-xs text-[#C026D3] uppercase font-black flex items-center gap-1.5">
                <Target size={14} className="text-[#C026D3]" /> {t('taskArrival.targetProgress', undefined, locale)}
              </span>
              <span className="text-2xl font-black text-[#C026D3]">
                {task.targetProgress} <span className="text-sm font-bold text-[#C026D3]">pt</span>
              </span>
              <span className="text-xs text-[#5C3D24] font-bold">{t('taskArrival.progressSub', undefined, locale)}</span>
            </div>

            {/* Syarat Paham */}
            <div className="p-4 rounded-xl bg-[#FAF6EE] border-2 border-[#D4C3A3] flex flex-col items-center gap-1.5 shadow-xs">
              <span className="text-xs text-[#C2410C] uppercase font-black flex items-center gap-1.5">
                <Brain size={14} className="text-[#C2410C]" /> {t('taskArrival.targetUnderstanding', undefined, locale)}
              </span>
              <span className="text-2xl font-black text-[#C2410C]">
                {task.targetUnderstanding} <span className="text-sm font-bold text-[#C2410C]">pt</span>
              </span>
              <span className="text-xs text-[#5C3D24] font-bold">{t('taskArrival.understandingSub', undefined, locale)}</span>
            </div>

            {/* Batas Waktu dengan Hari & Babak */}
            <div className="p-4 rounded-xl bg-[#FAF6EE] border-2 border-[#D4C3A3] flex flex-col items-center gap-1.5 shadow-xs">
              <span className="text-xs text-[#B45309] uppercase font-black flex items-center gap-1.5">
                <Clock size={14} className="text-[#B45309]" /> {t('taskArrival.deadlineLabel', undefined, locale)}
              </span>
              <span className="text-lg font-black text-[#B45309] leading-tight">
                {deadlineInfo.label}
              </span>
              <span className="text-xs text-[#5C3D24] font-bold">
                {t('taskArrival.remainingBabak', { count: deadlineInfo.effectiveRemainingBabak }, locale)}
              </span>
            </div>
          </div>

          {/* 4. Pilihan Aksi: Taruh di Meja vs Simpan di Laci */}
          <div className="flex flex-col gap-2.5 pt-2 border-t-2 border-[#4A3325]/15">
            {canPinToDesk ? (
              <div className="grid grid-cols-2 gap-3.5 w-full">
                {/* Opsi 1: Pasang Langsung di Meja */}
                <button
                  id="expo-task-arrival-pin"
                  onClick={() => onAccept(true)}
                  className="pointer-events-auto relative overflow-hidden py-3.5 px-4 bg-[#4A3325] hover:bg-[#362217] text-white rounded-xl flex items-center justify-center gap-2.5 cursor-pointer transition-all shadow-md active:scale-[0.98] flat-sheen"
                >
                  <Pin size={17} className="shrink-0" />
                  <div className="flex flex-col text-left">
                    <span className="text-xs font-black tracking-wider uppercase">{t('taskArrival.pinToDesk', undefined, locale)}</span>
                    <span className="text-xs text-white/90 font-bold">{t('taskArrival.pinToDeskSub', undefined, locale)}</span>
                  </div>
                </button>

                {/* Opsi 2: Simpan di Laci Tugas */}
                <button
                  id="expo-task-arrival-drawer"
                  onClick={() => onAccept(false)}
                  className="pointer-events-auto relative overflow-hidden py-3.5 px-4 bg-[#FAF6EE] border-2 border-[#4A3325]/40 hover:border-[#4A3325] hover:bg-[#F5EDE0] text-[#241711] rounded-xl flex items-center justify-center gap-2.5 cursor-pointer transition-colors active:scale-[0.98] flat-sheen"
                >
                  <FolderOpen size={17} className="text-[#4A3325] shrink-0" />
                  <div className="flex flex-col text-left">
                    <span className="text-xs font-black tracking-wider uppercase">{t('taskArrival.saveToDrawer', undefined, locale)}</span>
                    <span className="text-xs text-[#5C3D24] font-bold">{t('taskArrival.saveToDrawerSub', undefined, locale)}</span>
                  </div>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 w-full">
                <button
                  onClick={() => onAccept(false)}
                  className="relative overflow-hidden w-full py-4 px-5 bg-[#4A3325] hover:bg-[#362217] text-white rounded-xl flex items-center justify-between cursor-pointer transition-all shadow-md active:scale-[0.99] flat-sheen"
                >
                  <div className="flex items-center gap-3">
                    <FolderOpen size={20} className="shrink-0" />
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-black tracking-wider uppercase">{t('taskArrival.deskFullSave', undefined, locale)}</span>
                      <span className="text-xs text-white/90 font-bold">
                        {t('taskArrival.deskFullSaveSub', undefined, locale)}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-black bg-white/20 px-2.5 py-1 rounded">{t('taskArrival.acceptBtn', undefined, locale)}</span>
                </button>
              </div>
            )}
          </div>
        </GlassPanel>
      </motion.div>
    </ModalBackdrop>
      ) : null}
    </AnimatePresence>
  );
};
