// src/components/PinnedTasksDocket.tsx - Left Desk Vertical Academic Docket (Pinned Tasks & Dossier Launcher)
import React from 'react';
import { motion } from 'framer-motion';
import { Pin, X, Sparkles, FolderOpen, Clock, CheckCircle2, Bot, Cpu, Ruler, Activity } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import type { ActiveRunState, TaskId, TaskRunState } from '../data/types';
import { NINDYA_ASSISTANCE_PROGRESS_THRESHOLD } from '../data/constants';
import { getTaskEffectiveRemainingBabak, calcTaskDeadlineInfo, canClutchSubmitTask, getCourseUnderstandingCap } from '../engine/formula';
import { getMahikaTaskTriageInfo, getNindyaEasyNextCheckpointCap } from '../engine/expertMechanics';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeTask, tCourse, tPhase, tOptionalCategory, tCompetitionTier } from '../engine/i18n';
import { TaskScaleBadge } from './TaskScaleBadge';
import { LivingBinderOverlay } from './LivingBinderOverlay';

export interface PinnedTasksDocketProps {
  run: ActiveRunState;
  isTutorialMode?: boolean;
  previewUnderstandingDelta?: number;
  previewProgressDelta?: number;
  previewCourseName?: string;
  onSelectTaskId: (taskId: TaskId) => void;
  onOpenSidebar: () => void;
  onTurnInClick?: (task: TaskRunState) => void;
}

export const PinnedTasksDocket: React.FC<PinnedTasksDocketProps> = ({
  run,
  isTutorialMode = false,
  previewUnderstandingDelta,
  previewProgressDelta,
  previewCourseName,
  onSelectTaskId,
  onOpenSidebar,
  onTurnInClick,
}) => {
  let locale = 'id' as any;
  try {
    locale = useSettingsStore((s) => s.locale);
  } catch {
    locale = useSettingsStore.getState?.()?.locale ?? 'id';
  }
  const isRasheed = run.characterId === 'CHR-10';
  const isNindya = run.characterId === 'CHR-11';
  const isNindyaEasy = run.characterId === 'CHR-24';
  const isMahika = run.characterId === 'CHR-08';
  const isKarsaFinaleLocked = run.characterId === 'CHR-15' && Boolean(run.karsaIsInFinale);
  const slotCount = isRasheed ? 2 : 3;

  const pinnedTaskIds = (run.pinnedTaskIds ?? []).filter((id) => {
    const t = run.activeTasks.find((task) => task.id === id);
    return t && t.status === 'ACTIVE';
  });

  // Fixed slots resolution (2 Slots for Rasheed, strictly 3 Fixed Slots for others)
  const slotTasks: (TaskRunState | null)[] = isRasheed
    ? [
        pinnedTaskIds[0] ? run.activeTasks.find((t) => t.id === pinnedTaskIds[0] && t.status === 'ACTIVE') ?? null : null,
        run.aiSlotTaskId ? run.activeTasks.find((t) => t.id === run.aiSlotTaskId && t.status === 'ACTIVE') ?? null : null,
      ]
    : [0, 1, 2].map((slotIdx) => {
        const id = pinnedTaskIds[slotIdx];
        if (!id) return null;
        return run.activeTasks.find((t) => t.id === id && t.status === 'ACTIVE') ?? null;
      });

  const activePinnedCount = slotTasks.filter(Boolean).length;
  const isClosingContinue = Boolean(run.endgamePhase?.isActive && run.endgamePhase.choiceMode === 'CONTINUE');

  const handleUnpinSlot = (slotIdx: number, task: TaskRunState) => {
    soundManager.playCue('collapse');
    if (isRasheed) {
      if (slotIdx === 1) {
        useGameStore.getState().assignRasheedDocketSlot(2, null);
      } else {
        useGameStore.getState().assignRasheedDocketSlot(1, null);
      }
    } else {
      useGameStore.getState().unpinTask(task.id);
    }
  };

  return (
    <div
      id="tutorial-active-tasks"
      className="absolute left-6 top-[138px] z-20 w-[352px] flex flex-col gap-4 pointer-events-auto select-none"
    >
      {/* Header Docket + Optional Karsa Finale Lock Banner */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#FAF6EE]/85 border border-[#D4C3A3] rounded-lg shadow-xs">
          <span className="flex items-center gap-1.5 text-xs font-black tracking-wider text-[#3D2614] uppercase">
            {isRasheed ? <Bot size={15} className="text-[#0369A1]" /> : <Pin size={14} className="text-[#B45309]" />}
            <span>{isRasheed ? t('docket.titleRasheed', undefined, locale) : t('docket.title', undefined, locale)}</span>
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {isClosingContinue && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playCue('success');
                  useGameStore.getState().resolveFinalRun();
                }}
                className="px-2 py-0.5 rounded bg-[#059669] hover:bg-[#047857] text-white text-xs font-black tracking-wide transition-colors cursor-pointer"
              >
                {t('endgameChoice.wrapUpNowBtn', undefined, locale)}
              </button>
            )}
            <span className="text-xs font-black text-[#5C3D28] bg-[#EADBCE] px-2 py-0.5 rounded border border-[#CBB59D]">
              {activePinnedCount}/{slotCount} {t('docket.activeBadge', undefined, locale)}
            </span>
          </div>
        </div>

        {/* Karsa Finale Performance Lock Notice */}
        {isKarsaFinaleLocked && (
          <div className="px-3 py-2 rounded-xl bg-[#FEF3C7] border-2 border-[#B45309] text-[#78350F] text-xs font-bold leading-snug shadow-xs">
            <span className="block font-black uppercase tracking-wider text-[#92400E]">
              🎭 {t('karsa.finaleLockDocket', undefined, locale)}
            </span>
            <span className="block mt-0.5">{t('karsa.finaleLockDocketDesc', undefined, locale)}</span>
          </div>
        )}
      </div>

      {/* Fixed Slots List (2 Slots for Rasheed, 3 Slots for Others) */}
      <div id="tutorial-pin-slots" className={`flex flex-col gap-4 pt-1 ${isKarsaFinaleLocked ? 'opacity-75 pointer-events-none' : ''}`}>
        {slotTasks.map((task, slotIndex) => {
          const isAiSlot = isRasheed && slotIndex === 1;

          if (!task) {
            return (
              <motion.button
                key={`empty-slot-${slotIndex}`}
                id={`tutorial-empty-pin-slot-${slotIndex}`}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  if (isAiSlot && run.isAiCatastrophicCrash) {
                    soundManager.playCue('warning');
                    useGameStore.getState().openSudokuDebug();
                    return;
                  }
                  soundManager.playCue('open');
                  onOpenSidebar();
                }}
                className={`rounded-xl border-2 border-dashed p-3 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer group select-none shadow-xs flat-sheen ${
                  isAiSlot && run.isAiCatastrophicCrash
                    ? 'h-[104px] border-rose-500 bg-rose-50/80 hover:bg-rose-100 hover:border-rose-600'
                    : isAiSlot
                    ? 'h-[104px] border-[#0284C7]/50 bg-[#F0F9FF]/70 hover:bg-[#F0F9FF] hover:border-[#0284C7]'
                    : 'h-[96px] border-[#8C6D53]/40 bg-[#FAF6EE]/60 hover:bg-[#FAF6EE] hover:border-[#8C6D53]'
                }`}
                title={
                  isAiSlot && run.isAiCatastrophicCrash
                    ? t('docket.aiCrashTitle', undefined, locale)
                    : isAiSlot
                    ? t('docket.aiSlotTitle', undefined, locale)
                    : t('docket.manualSlotTitle', undefined, locale)
                }
              >
                <div
                  className={`flex items-center gap-1.5 text-xs font-black tracking-wider uppercase ${
                    isAiSlot ? 'text-[#0369A1]' : 'text-[#3D2614]'
                  }`}
                >
                  {isAiSlot ? (
                    <Cpu size={16} className="text-[#0284C7] group-hover:text-[#0369A1] transition-colors" />
                  ) : (
                    <Pin size={15} className="text-[#8C6D53] group-hover:text-[#B45309] transition-colors" />
                  )}
                  <span>
                    {isAiSlot
                      ? t('docket.assignAiSlot', undefined, locale)
                      : isRasheed
                      ? t('docket.assignManualSlot', undefined, locale)
                      : t('docket.assignSlot', { slot: slotIndex + 1 }, locale)}
                  </span>
                </div>
                <span className="text-xs font-bold text-[#7A583A]">
                  {isAiSlot ? (
                    t('docket.aiOnlyHint', undefined, locale)
                  ) : (
                    <>
                      {t('docket.chooseFromDrawer', undefined, locale)}{' '}
                      <span className="px-1.5 py-0.5 bg-[#EADBCE] rounded border border-[#CBB59D] font-black">
                        [TAB]
                      </span>
                    </>
                  )}
                </span>
              </motion.button>
            );
          }

          const isSelected = !isAiSlot && (run.selectedTaskId === task.id || (isRasheed && slotIndex === 0));
          const isClosingStudy = Boolean(task.isCourseStudyTask);
          const isOptional = Boolean(task.isOptionalTask);
          const isCompetition = isOptional && task.optionalCategory === 'Perlombaan';
          const isProgressOnlyOptional = isOptional && !isCompetition;
          const currentUnderstanding = isCompetition
            ? (task.optionalUnderstanding ?? 0)
            : (run.courseUnderstanding[task.course] ?? 0);
          const reqUnderstanding = task.targetUnderstanding || 1;
          const understandingPercent = Math.min(
            100,
            Math.round((currentUnderstanding / reqUnderstanding) * 100)
          );
          const isUnderstandingMet = currentUnderstanding >= reqUnderstanding;

          const isCelyn = run.characterId === 'CHR-03';
          const isTA = task.scale === 'Tugas Akhir';
          const isReady = isClosingStudy
            ? false
            : isCompetition
            ? task.progress >= task.targetProgress && currentUnderstanding >= reqUnderstanding
            : task.progress >= task.targetProgress &&
              (!task.requiresScoreExplosion || Boolean(task.isScoreExplosionMet)) &&
              (!task.requiresFinalPerformance || Boolean(task.isFinalPerformanceMet));
          const isClutchEligible = !isClosingStudy && !isOptional && !isReady && canClutchSubmitTask(run, task);
          const maxProgCap = isCelyn ? 1.2 : 1.0;
          const isNindyaLockedAt70 =
            isNindya &&
            task.scale !== 'Kecil' &&
            !task.isAccApproved &&
            task.progress >= Math.ceil(task.targetProgress * 0.70);
          const progressPercent = isNindyaLockedAt70
            ? 70
            : task.progress < task.targetProgress
            ? Math.floor((task.progress / task.targetProgress) * 100)
            : Math.min(
                100 * maxProgCap,
                Math.round((task.progress / task.targetProgress) * 100)
              );
          const rem = getTaskEffectiveRemainingBabak(task, run.cycle, run.phase);
          const deadlineInfo = calcTaskDeadlineInfo(task, run.cycle, run.phase);
          const driftRisk = run.aiDriftRisk ?? 0;
          const triageInfo = isMahika ? getMahikaTaskTriageInfo(rem, task.lifespanBabak || 28) : null;
          const isAiCappedAt75 = Boolean(
            isRasheed && isAiSlot && task.scale === 'Tugas Akhir' && task.progress >= Math.floor(task.targetProgress * 0.75) && task.progress < task.targetProgress
          );

          return (
            <motion.div
              key={task.id}
              id={`tutorial-task-card-${task.id}`}
              whileHover={{ scale: isSelected ? 1.015 : 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                if (isAiSlot && run.isAiCatastrophicCrash) {
                  soundManager.playCue('warning');
                  useGameStore.getState().openSudokuDebug();
                  return;
                }
                if (isAiSlot) {
                  soundManager.playCue('focus');
                  return;
                }
                soundManager.playCue('select');
                onSelectTaskId(task.id);
              }}
              className={`rounded-xl py-3 pr-3 ${isAiSlot ? 'pl-3.5' : 'pl-7'} flex flex-col justify-between transition-all duration-200 select-none cursor-pointer relative group border-2 ${
                isAiSlot && run.isAiCatastrophicCrash
                  ? 'bg-rose-50/90 border-rose-500 shadow-sm'
                  : isAiSlot
                  ? 'bg-[#F0F9FF] border-[#0284C7] shadow-sm'
                  : isSelected
                  ? 'bg-[var(--color-paper-white)] border-[#B45309] border-l-[6px] border-l-[#B45309] shadow-lg ring-2 ring-[#B45309]/25 translate-x-1.5'
                  : isReady
                  ? 'bg-emerald-50/90 border-emerald-600 shadow-xs opacity-85 hover:opacity-100'
                  : isTA
                  ? 'bg-[var(--color-paper-warm)] border-[var(--color-accent-amber)]/60 shadow-xs opacity-85 hover:opacity-100'
                  : 'bg-[var(--color-paper-cream)] border-[#D4C3A3] hover:border-[#8C6D53] shadow-xs opacity-85 hover:opacity-100'
              }`}
              title={
                isAiSlot
                  ? run.isAiCatastrophicCrash
                    ? t('rasheed.docketAiTooltipCrash', undefined, locale)
                    : t('rasheed.docketAiTooltipActive', undefined, locale)
                  : isRasheed
                  ? t('rasheed.slot1UnpinTooltip', undefined, locale)
                  : t('docket.activeFocusHint', undefined, locale)
              }
            >
              {!isClosingStudy && (
                <LivingBinderOverlay
                  progressPct={Math.min(100, progressPercent)}
                  understanding={currentUnderstanding}
                  variant={isAiSlot ? 'ai' : 'manual'}
                />
              )}
              {/* Sticky Note Penanda Fokus / AI Co-Pilot */}
              {isAiSlot ? (
                <div
                  className={`absolute -top-2.5 left-4 z-20 px-2 py-0.5 rounded-t-md text-xs font-black tracking-wider uppercase flex items-center gap-1 shadow-xs pointer-events-none select-none border-t-2 border-x-2 ${
                    run.isAiCatastrophicCrash
                      ? 'bg-rose-100 border-rose-500 text-rose-800'
                      : isAiCappedAt75
                      ? 'bg-amber-100 border-amber-500 text-amber-900'
                      : 'bg-[#E0F2FE] border-[#0284C7] text-[#0369A1]'
                  }`}
                >
                  <Bot size={13} className={run.isAiCatastrophicCrash ? 'text-rose-600' : isAiCappedAt75 ? 'text-amber-700' : 'text-[#0284C7]'} />
                  <span>
                    {run.isAiCatastrophicCrash
                      ? t('rasheed.crashDebugTooltip', undefined, locale)
                      : isAiCappedAt75
                      ? 'MAX AI 75%'
                      : (run.activeAiIssues && run.activeAiIssues.length > 0)
                      ? `${t('rasheed.docketAiNeedsDebug', undefined, locale)} (${run.activeAiIssues.length} ${t('rasheed.docketIssuesLabel', undefined, locale)})`
                      : t('rasheed.docketSlot2Active', undefined, locale)}
                  </span>
                </div>
              ) : isSelected ? (
                <div
                  className={`absolute -top-2.5 left-4 z-20 px-2 py-0.5 rounded-t-md text-xs font-black tracking-wider uppercase flex items-center gap-1 shadow-xs pointer-events-none select-none border-t-2 border-x-2 ${
                    isReady
                      ? 'bg-emerald-100 border-emerald-600 text-emerald-800'
                      : 'bg-[#FEF3C7] border-[#B45309] text-[#92400E]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full animate-pulse ${
                      isReady ? 'bg-emerald-600' : 'bg-[#B45309]'
                    }`}
                  />
                  <span>
                    {isReady
                      ? t('docket.readyToSubmit', undefined, locale)
                      : isRasheed
                      ? t('docket.slot1ManualInProgress', undefined, locale)
                      : t('common.selected', undefined, locale)}
                  </span>
                </div>
              ) : null}

              {/* Sticky Note / Penanda Halaman Triase Klinis Mahika di Bagian Bawah */}
              {isMahika && triageInfo && (
                <div
                  className={`absolute -bottom-2.5 right-6 z-20 px-2.5 py-0.5 rounded-b-md text-xs font-black tracking-wider uppercase flex items-center gap-1 shadow-xs pointer-events-none select-none border-b-2 border-x-2 transition-all ${
                    triageInfo.tier === 'DARURAT'
                      ? 'bg-rose-100 border-rose-600 text-rose-900 animate-pulse'
                      : triageInfo.tier === 'PRIORITAS'
                      ? 'bg-[#FEF3C7] border-amber-500 text-amber-900'
                      : 'bg-emerald-100 border-emerald-500 text-emerald-900'
                  }`}
                  title={`${t('docket.triageTitle', undefined, locale)}: ${triageInfo.label} — Bonus +${triageInfo.bonusPercent}% ${t('common.progress', undefined, locale)}`}
                >
                  <Activity size={12} className={triageInfo.tier === 'DARURAT' ? 'text-rose-600' : triageInfo.tier === 'PRIORITAS' ? 'text-amber-600' : 'text-emerald-600'} />
                  <span>
                    {triageInfo.tier === 'DARURAT'
                      ? t('docket.triageEmergency', undefined, locale)
                      : triageInfo.tier === 'PRIORITAS'
                      ? t('docket.triagePriority', undefined, locale)
                      : t('docket.triageStable', undefined, locale)}
                  </span>
                </div>
              )}

              {/* Sticky Note Tahap Asistensi Otomatis Nindya Santai (CHR-24) */}
              {isNindyaEasy && (() => {
                const easyCap = getNindyaEasyNextCheckpointCap(task);
                if (easyCap === null) return null;
                const capPct = Math.round((easyCap / Math.max(1, task.targetProgress)) * 100);
                return (
                  <div className="absolute -bottom-2.5 right-6 z-20 px-2.5 py-0.5 rounded-b-md text-xs font-black tracking-wider uppercase flex items-center gap-1 shadow-xs pointer-events-none select-none border-b-2 border-x-2 bg-blue-100 border-blue-500 text-blue-900">
                    <Ruler size={12} className="text-blue-600" />
                    <span>{`ACC ${capPct}%`}</span>
                  </div>
                );
              })()}

              {/* Klip Pembatas Binder di Kanan (Index Tab / Bookmark Clip untuk Kumpul Tugas 100% atau 85% Nekat) */}
              {isReady ? (
                <motion.button
                  id={task.id === 'TSK-0101' || task.id === 'TSK-0201' || task.id === 'TSK-0701' ? 'tutorial-turnin-button' : undefined}
                  whileHover={{ x: 4, scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    soundManager.playCue('open');
                    onTurnInClick?.(task);
                  }}
                  className="pointer-events-auto absolute left-full -ml-1.5 top-3.5 z-30 flex items-center gap-1.5 px-3.5 py-1.5 rounded-r-xl border-y-2 border-r-2 shadow-md cursor-pointer select-none transition-colors flat-sheen bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 shadow-emerald-950/20"
                  title={t('docket.readySubmitTooltip', undefined, locale)}
                >
                  <Sparkles size={14} className="shrink-0 text-white" />
                  <div className="flex flex-col items-start leading-none gap-0.5">
                    <span className="text-xs font-extrabold tracking-wider uppercase opacity-85">
                      {t('docket.readyTargetLabel', undefined, locale)}
                    </span>
                    <span className="text-xs font-black tracking-wider uppercase flex items-center gap-1">
                      <span>{t('docket.readySubmitBtn', undefined, locale)}</span>
                      <span className="text-xs leading-none">➔</span>
                    </span>
                  </div>
                </motion.button>
              ) : isClutchEligible ? (
                <motion.button
                  whileHover={{ x: 4, scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    soundManager.playCue('open');
                    onTurnInClick?.(task);
                  }}
                  className="pointer-events-auto absolute left-full -ml-1.5 top-3.5 z-30 flex items-center gap-1.5 px-3.5 py-1.5 rounded-r-xl border-y-2 border-r-2 shadow-md cursor-pointer select-none transition-colors flat-sheen bg-rose-600 hover:bg-rose-500 text-white border-rose-400 shadow-rose-950/20"
                  title={t('docket.clutchSubmitTooltip', undefined, locale)}
                >
                  <Sparkles size={14} className="shrink-0 text-white" />
                  <div className="flex flex-col items-start leading-none gap-0.5">
                    <span className="text-xs font-extrabold tracking-wider uppercase opacity-85">
                      {t('docket.clutchTargetLabel', undefined, locale)}
                    </span>
                    <span className="text-xs font-black tracking-wider uppercase flex items-center gap-1">
                      <span>{t('docket.clutchSubmitBtn', undefined, locale)}</span>
                      <span className="text-xs leading-none">➔</span>
                    </span>
                  </div>
                </motion.button>
              ) : null}

              {/* Top Row: Scale Tag di Kiri, Deadline & Unpin di Kanan */}
              <div className="flex items-center justify-between text-xs font-black tracking-wider uppercase mb-1.5 leading-none">
                <div className="flex items-center gap-1.5 min-w-0">
                  <TaskScaleBadge scale={task.scale} />
                  {isOptional && task.optionalCategory && (
                    <span className="px-1.5 py-0.5 rounded bg-[#E0F2FE] border border-[#0284C7]/40 text-[#0369A1] text-xs font-black whitespace-nowrap">
                      {isCompetition
                        ? `${tOptionalCategory(task.optionalCategory, locale)} · ${tCompetitionTier(task.optionalTier ?? 'Universitas', locale)}`
                        : tOptionalCategory(task.optionalCategory, locale)}
                    </span>
                  )}
                  {task.isAiCompatible ? (
                    <span className="px-1.5 py-0.5 rounded bg-[#E0F2FE] border border-[#7DD3FC] text-[#0369A1] text-xs font-black">
                      AI
                    </span>
                  ) : isRasheed ? (
                    <span className="px-1.5 py-0.5 rounded bg-stone-100 border border-stone-300 text-stone-700 text-xs font-black">
                      MANUAL
                    </span>
                  ) : null}
                  {isAiCappedAt75 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-400 text-amber-900 text-xs font-black">
                      MAX AI 75%
                    </span>
                  )}
                  {task.isAccApproved && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 border border-emerald-400 text-emerald-800 text-xs font-black">
                      ACC
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isClosingStudy ? (
                    <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-black shrink-0 bg-[#ECFDF5] text-[#047857] border border-[#10B981]/50">
                      <Clock size={12} /> {t('optionalTask.noDeadline', undefined, locale)}
                    </span>
                  ) : (() => {
                    const deadlinePhaseTranslated = tPhase(deadlineInfo.deadlinePhase, locale);
                    const localizedShortDeadline = t(
                      'docket.shortDeadline',
                      { cycle: deadlineInfo.deadlineCycle, phase: deadlinePhaseTranslated },
                      locale
                    );
                    const localizedRemainingBabak = t('docket.remainingUnit', { rem }, locale);
                    const deadlineTooltip = t(
                      'docket.deadlineTooltip',
                      { cycle: deadlineInfo.deadlineCycle, phase: deadlinePhaseTranslated, rem },
                      locale
                    );
                    return (
                      <span
                        title={deadlineTooltip}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-black shrink-0 ${
                          rem <= 2
                            ? 'bg-rose-100 text-rose-700 border border-rose-300'
                            : rem <= 4
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'text-[#5C3D24] bg-[#FAF6EE] border border-[#D4C3A3]'
                        }`}
                      >
                        <Clock size={12} /> {localizedShortDeadline} · {localizedRemainingBabak}
                      </span>
                    );
                  })()}
                  {!isTutorialMode && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUnpinSlot(slotIndex, task);
                      }}
                      className="w-8 h-8 -mr-1.5 -my-1.5 rounded-lg hover:bg-rose-100 text-stone-500 hover:text-rose-700 flex items-center justify-center transition-colors cursor-pointer"
                      title={isAiSlot ? t('docket.unpinAiTooltip', undefined, locale) : t('docket.unpinTooltip', undefined, locale)}
                    >
                      <X size={15} className="stroke-[2.5]" />
                    </button>
                  )}
                </div>
              </div>

              {/* Judul Tugas */}
              <h4
                className="font-black text-base text-[var(--color-ink)] truncate leading-snug mb-2"
                title={localizeTask(task, locale).title}
              >
                {localizeTask(task, locale).title}
              </h4>

              {/* AI Co-Pilot Telemetry Status Pill & Drift Risk Bar (Only for Slot 2) */}
              {isAiSlot && (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    soundManager.playCue('warning');
                    useGameStore.getState().openSudokuDebug();
                  }}
                  className={`mb-2 p-1.5 rounded-lg border flex flex-col gap-1 text-xs font-bold transition-all cursor-pointer hover:brightness-95 shadow-xs ${
                    run.isAiCatastrophicCrash
                      ? 'bg-rose-100 border-rose-400 hover:bg-rose-200'
                      : (run.activeAiIssues?.length ?? 0) > 0
                      ? 'bg-amber-50 border-amber-400 hover:bg-amber-100'
                      : 'bg-[#E0F2FE] border-[#BAE6FD] hover:bg-[#BAE6FD]/40'
                  }`}
                  title={
                    run.isAiCatastrophicCrash
                      ? t('rasheed.docketAiTooltipCrash', undefined, locale)
                      : (run.activeAiIssues?.length ?? 0) > 0
                      ? t('rasheed.docketAiTooltipDegraded', { count: run.activeAiIssues!.length }, locale)
                      : t('rasheed.docketAiTooltipReady', undefined, locale)
                  }
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          run.isAiCatastrophicCrash
                            ? 'bg-rose-600 animate-ping'
                            : driftRisk > 50
                            ? 'bg-amber-500 animate-pulse'
                            : 'bg-emerald-600'
                        }`}
                      />
                      <span className={run.isAiCatastrophicCrash ? 'text-rose-900 font-black' : 'text-[#0369A1] font-black'}>
                        {run.isAiCatastrophicCrash
                          ? t('rasheed.docketAiCrashBtn', undefined, locale)
                          : driftRisk > 50
                          ? (locale === 'id' ? 'DRIFT TINGGI' : 'HIGH DRIFT')
                          : 'BOT RUNNING'}
                      </span>
                    </div>

                    <span
                      className={`px-1.5 py-0.5 rounded border text-xs font-black ${
                        run.isAiCatastrophicCrash
                          ? 'bg-rose-200 text-rose-900 border-rose-400'
                          : driftRisk < 20
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : driftRisk < 50
                          ? 'bg-amber-100 text-amber-900 border-amber-300'
                          : 'bg-rose-100 text-rose-900 border-rose-300'
                      }`}
                    >
                      {run.isAiCatastrophicCrash ? t('rasheed.docketClickDebug', undefined, locale) : `DRIFT: ${driftRisk}%`}
                    </span>
                  </div>

                  {/* Drift Risk Visual Progress Bar */}
                  <div className="w-full h-1 bg-white/70 border border-[#BAE6FD] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        run.isAiCatastrophicCrash
                          ? 'bg-rose-600 animate-pulse w-full'
                          : driftRisk > 65
                          ? 'bg-rose-600'
                          : driftRisk >= 35
                          ? 'bg-amber-500'
                          : 'bg-emerald-600'
                      }`}
                      style={{ width: run.isAiCatastrophicCrash ? '100%' : `${Math.min(100, driftRisk)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Dual Objectives: Pemahaman Matkul & Progres Tugas */}
              <div className="space-y-1.5">
                {/* 1. Pemahaman Matkul */}
                {!isProgressOnlyOptional && (() => {
                  const isCourseSharedMatch = !isCompetition && Boolean(previewCourseName && task.course === previewCourseName);
                  const hasUndDelta = (isSelected || isCourseSharedMatch) && !isAiSlot && previewUnderstandingDelta !== undefined && previewUnderstandingDelta > 0;
                  const undCap = getCourseUnderstandingCap(run.characterId, task.course);
                  const projectedUnd = hasUndDelta ? Math.min(undCap, currentUnderstanding + previewUnderstandingDelta) : currentUnderstanding;
                  const projectedUndPercent = Math.min(100, Math.round((projectedUnd / reqUnderstanding) * 100));

                  return (
                    <div className="space-y-0.5">
                      <div className="flex justify-between items-center gap-2 text-xs font-bold leading-none">
                        <span
                          className="text-[var(--color-ink-muted)] min-w-0 flex-1 flex items-center gap-1"
                          title={`${t('docket.objectiveUnderstanding', undefined, locale)} (${tCourse(task.course, locale)})`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isUnderstandingMet ? 'bg-emerald-600' : 'bg-[#FF976A]'
                            }`}
                          />
                          <span className="truncate">{t('docket.objectiveUnderstanding', undefined, locale)}</span>
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={
                              isUnderstandingMet
                                ? 'text-emerald-700 font-black flex items-center gap-0.5'
                                : 'text-[#C2410C] font-black'
                            }
                          >
                            {currentUnderstanding}/{task.targetUnderstanding} pt ({understandingPercent}%)
                            {isUnderstandingMet && <CheckCircle2 size={12} className="text-emerald-600 inline" />}
                          </span>
                          {hasUndDelta && (
                            <motion.span
                              animate={{ opacity: [0.6, 1, 0.6] }}
                              transition={{ repeat: Infinity, duration: 1.2 }}
                              className="text-xs font-black px-1.5 py-0.5 rounded border bg-emerald-100 text-emerald-800 border-emerald-300 shadow-2xs leading-none"
                            >
                              +{previewUnderstandingDelta} pt
                            </motion.span>
                          )}
                        </div>
                      </div>
                      <div className="w-full h-2 bg-[#EADBCE] border border-[#CBB59D] rounded-full overflow-hidden relative">
                        <div
                          className={`h-full transition-all rounded-full ${
                            isUnderstandingMet ? 'bg-emerald-600' : 'bg-[#FF976A]'
                          }`}
                          style={{ width: `${understandingPercent}%` }}
                        />
                        {hasUndDelta && projectedUndPercent > understandingPercent && (
                          <div
                            className="absolute top-0 bottom-0 bg-emerald-500/50 border border-emerald-400 animate-pulse rounded-full"
                            style={{
                              left: `${understandingPercent}%`,
                              width: `${projectedUndPercent - understandingPercent}%`,
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* 2. Progres Tugas */}
                {!isClosingStudy && (() => {
                  const hasProgDelta = isSelected && !isAiSlot && previewProgressDelta !== undefined && previewProgressDelta > 0;
                  const projectedProg = hasProgDelta ? Math.min(task.targetProgress, task.progress + previewProgressDelta) : task.progress;
                  const projectedProgPercent = Math.min(100, Math.round((projectedProg / task.targetProgress) * 100));

                  return (
                    <div className="space-y-0.5">
                      <div className="flex justify-between items-center text-xs font-bold leading-none">
                        <span className="text-[var(--color-ink-muted)] flex items-center gap-1">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              progressPercent >= 100 ? 'bg-emerald-600' : 'bg-[#FF73FE]'
                            }`}
                          />
                          <span>{t('docket.objectiveProgress', undefined, locale)}</span>
                        </span>
                        <div className="flex items-center gap-1">
                          <span
                            className={
                              progressPercent >= 100
                                ? 'text-emerald-700 font-black'
                                : isNindyaLockedAt70 || isAiCappedAt75
                                ? 'text-amber-800 font-black'
                                : 'text-[#C026D3] font-black'
                            }
                          >
                            {task.progress}/{task.targetProgress} ({progressPercent}%{isNindyaLockedAt70 ? (locale === 'id' ? ' · WAJIB ACC' : ' · ACC REQ') : ''}{isAiCappedAt75 ? (locale === 'id' ? ' · MAX AI 75%' : ' · MAX AI 75%') : ''}) {progressPercent >= 100 && '✓'}
                          </span>
                          {hasProgDelta && (
                            <motion.span
                              animate={{ opacity: [0.6, 1, 0.6] }}
                              transition={{ repeat: Infinity, duration: 1.2 }}
                              className="text-xs font-black px-1.5 py-0.5 rounded border bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300 shadow-2xs leading-none"
                            >
                              +{previewProgressDelta} pt
                            </motion.span>
                          )}
                        </div>
                      </div>
                      <div className="w-full h-2 bg-[#EADBCE] border border-[#CBB59D] rounded-full overflow-hidden relative">
                        <div
                          className={`h-full transition-all rounded-full ${
                            progressPercent >= 100 ? 'bg-emerald-600' : isNindyaLockedAt70 || isAiCappedAt75 ? 'bg-amber-500' : 'bg-[#FF73FE]'
                          }`}
                          style={{ width: `${Math.min(100, progressPercent)}%` }}
                        />
                        {hasProgDelta && projectedProgPercent > progressPercent && (
                          <div
                            className="absolute top-0 bottom-0 bg-fuchsia-500/50 border border-fuchsia-400 animate-pulse rounded-full"
                            style={{
                              left: `${Math.min(100, progressPercent)}%`,
                              width: `${projectedProgPercent - Math.min(100, progressPercent)}%`,
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* 3. Syarat Khusus Ledakan Partitur (Seruni TA-2) */}
                {task.requiresScoreExplosion && (
                  <div className="space-y-0.5" title={t('seruni.scoreExplosionReqTooltip', undefined, locale)}>
                    <div className="flex justify-between items-center text-xs font-bold leading-none">
                      <span className="text-[var(--color-ink-muted)] flex items-center gap-1">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            task.isScoreExplosionMet ? 'bg-emerald-600' : 'bg-[#D97706]'
                          }`}
                        />
                        <span>🎼 {t('seruni.scoreExplosionObj', undefined, locale)}</span>
                      </span>
                      <span className={task.isScoreExplosionMet ? 'text-emerald-700 font-black' : 'text-[#B45309] font-black'}>
                        {task.isScoreExplosionMet ? '1/1 ✓' : '0/1'}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#EADBCE] border border-[#CBB59D] rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all rounded-full ${
                          task.isScoreExplosionMet ? 'bg-emerald-600' : 'bg-[#D97706]'
                        }`}
                        style={{ width: task.isScoreExplosionMet ? '100%' : '0%' }}
                      />
                    </div>
                  </div>
                )}

                {/* 3b. Syarat Khusus Final Performance (Karsa TA) */}
                {task.requiresFinalPerformance && (
                  <div className="space-y-0.5" title={t('karsa.finalPerformanceReqTooltip', undefined, locale)}>
                    <div className="flex justify-between items-center text-xs font-bold leading-none">
                      <span className="text-[var(--color-ink-muted)] flex items-center gap-1">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            task.isFinalPerformanceMet ? 'bg-emerald-600' : 'bg-[#D97706]'
                          }`}
                        />
                        <span>🎭 {t('karsa.finalPerformanceObj', undefined, locale)}</span>
                      </span>
                      <span className={task.isFinalPerformanceMet ? 'text-emerald-700 font-black' : 'text-[#B45309] font-black'}>
                        {task.isFinalPerformanceMet ? '1/1 ✓' : '0/1'}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#EADBCE] border border-[#CBB59D] rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all rounded-full ${
                          task.isFinalPerformanceMet ? 'bg-emerald-600' : 'bg-[#D97706]'
                        }`}
                        style={{ width: task.isFinalPerformanceMet ? '100%' : '0%' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Nindya Asistensi Dosen Action Chip */}
              {isNindya && task.scale !== 'Kecil' && (isNindyaLockedAt70 || progressPercent >= NINDYA_ASSISTANCE_PROGRESS_THRESHOLD) && !task.isAccApproved && (
                <div className="mt-2 pt-1.5 border-t border-[#D4C3A3]/60 flex justify-end">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      soundManager.playCue('open');
                      useGameStore.setState((s) => ({
                        currentRun: s.currentRun ? { ...s.currentRun, selectedTaskId: task.id } : null,
                      }));
                      useGameStore.getState().pushModal('LECTURER_ASSISTANCE');
                    }}
                    className="px-2.5 py-1 rounded bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-900 text-xs font-black tracking-wider flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
                    title="Ajukan lembar kalkir ke meja dosen pembimbing"
                  >
                    <Ruler size={13} className="text-amber-800" />
                    <span>{locale === 'id' ? 'ASISTENSI DOSEN [70%+]' : 'PROFESSOR ADVICE [70%+]'}</span>
                  </motion.button>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Tombol Terintegrasi Laci Tugas di Dasar Papan Tugas */}
      <motion.button
        id="tutorial-dossier-launcher"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => {
          soundManager.playCue('open');
          onOpenSidebar();
        }}
        className="w-full py-2.5 px-3.5 rounded-xl bg-[#FAF6EE] hover:bg-[#F5EFE6] border-2 border-[#D4C3A3] hover:border-[#8C6D53] flex items-center justify-center gap-2 text-sm font-black text-[#3D2614] shadow-xs cursor-pointer transition-all flat-sheen"
        title="Buka Laci Tugas & Lembar Akademik (Shortcut: TAB)"
      >
        <FolderOpen size={18} className="text-[#B45309]" />
        <span>{t('docket.openDrawerBtn', undefined, locale)}</span>
        <span className="px-2 py-0.5 rounded bg-[#3D2614] text-[#FAF6EE] text-xs font-black tracking-wider leading-none">
          TAB
        </span>
      </motion.button>
    </div>
  );
};
