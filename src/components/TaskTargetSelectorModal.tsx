// src/components/TaskTargetSelectorModal.tsx - Task Target Selector Modal with GlassPanel
import React from 'react';
import { Target, X, Check } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { ModalBackdrop } from './ModalBackdrop';
import type { TaskId, TaskRunState } from '../data/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tCourse, tScale, localizeTask } from '../engine/i18n';

interface TaskTargetSelectorModalProps {
  isOpen: boolean;
  activeTasks: TaskRunState[];
  selectedTaskId: TaskId | null;
  onSelectTask: (id: TaskId) => void;
  onClose?: () => void;
}

export const TaskTargetSelectorModal: React.FC<TaskTargetSelectorModalProps> = ({
  isOpen,
  activeTasks,
  selectedTaskId,
  onSelectTask,
  onClose,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  if (!isOpen) return null;

  const selectableTasks = activeTasks.filter((t) => t.status === 'ACTIVE');

  return (
    <ModalBackdrop zIndex="z-[120]" onClose={onClose}>
      <div className="relative w-full max-w-2xl">
        <GlassPanel
          shape="cutBoth"
          tone="glass-strong"
          className="w-full"
          innerClassName="p-7 flex flex-col gap-4 text-[var(--color-coffee-roast)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--color-coffee-umber)]/20 pb-4">
            <div className="flex items-center gap-3">
              <Target size={24} className="text-[var(--color-burden)]" />
              <div>
                <span className="text-xs font-black text-[var(--color-burden)] tracking-wider uppercase">
                  {t('targetSelector.tag', undefined, locale)}
                </span>
                <h2 className="text-2xl font-black text-[var(--color-coffee-roast)] mt-0.5">
                  {t('targetSelector.title', undefined, locale)}
                </h2>
              </div>
            </div>
            {onClose && (
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg bg-[var(--color-paper-card)] hover:bg-[var(--color-peanut-tan)]/30 text-[var(--color-coffee-umber)] border border-[var(--color-coffee-umber)]/20 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <p className="text-xs text-[var(--color-coffee-umber)] leading-relaxed">
            {t('targetSelector.desc', undefined, locale)}
          </p>

          {/* Task List */}
          <div className="flex flex-col gap-2.5 max-h-96 overflow-y-auto pr-1">
            {selectableTasks.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--color-coffee-umber)] bg-[var(--color-paper-card)] rounded-2xl border border-[var(--color-coffee-umber)]/20">
                {t('targetSelector.empty', undefined, locale)}
              </div>
            ) : (
              selectableTasks.map((task) => {
                const isSelected = selectedTaskId === task.id;
                return (
                  <button
                    key={task.id}
                    onClick={() => onSelectTask(task.id)}
                    className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer relative overflow-hidden flat-sheen ${
                      isSelected
                        ? 'bg-[var(--color-paper-light)] border-2 border-[var(--color-coffee-roast)]'
                        : 'bg-[var(--color-paper-card)] hover:bg-[var(--color-paper-light)] border border-[var(--color-coffee-umber)]/25'
                    }`}
                  >
                    <div className="flex flex-col gap-1 truncate mr-3">
                      <span className="text-xs text-[var(--color-burden)] font-black uppercase tracking-wider">
                        {tCourse(task.course, locale)} · {tScale(task.scale, locale)}
                      </span>
                      <span className="text-base font-black text-[var(--color-coffee-roast)] truncate">
                        {localizeTask(task, locale).title}
                      </span>
                      <span className="text-xs text-[var(--color-coffee-umber)] font-bold">
                        {task.isCourseStudyTask
                          ? `${t('common.understanding', undefined, locale)}`
                          : `${t('common.progress', undefined, locale)}: ${task.progress}/${task.targetProgress} pt`}
                      </span>
                    </div>

                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase flex items-center gap-1.5 shrink-0 ${
                        isSelected
                          ? 'bg-[var(--color-coffee-roast)] text-white'
                          : 'bg-[var(--color-peanut-tan)]/35 text-[var(--color-coffee-umber)]'
                      }`}
                    >
                      {isSelected && <Check size={14} strokeWidth={3} />}
                      <span>{isSelected ? t('targetSelector.selectedBadge', undefined, locale) : t('targetSelector.selectBtn', undefined, locale)}</span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </GlassPanel>
      </div>
    </ModalBackdrop>
  );
};
