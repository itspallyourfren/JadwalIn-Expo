import React from 'react';
import { Clock, Zap, X, Pin, Lock, Bot, Cpu, Activity, Ruler } from 'lucide-react';
import type { TaskRunState } from '../data/types';
import { calcProgressPercent, getTaskEffectiveRemainingBabak, calcTaskDeadlineInfo, canClutchSubmitTask } from '../engine/formula';
import { isNindyaScaleLocked, getMahikaTaskTriageInfo, getNindyaEasyNextCheckpointCap } from '../engine/expertMechanics';
import { useGameStore } from '../store/useGameStore';
import { soundManager } from './AudioPlayer';
import { TaskScaleBadge } from './TaskScaleBadge';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tCourse, localizeTask, tPhase, tOptionalCategory, tCompetitionTier } from '../engine/i18n';
import tugasJson from '../data/tugas_karakter.json';

interface TaskSidebarItemProps {
  task: TaskRunState;
  currentUnderstanding?: number;
  isSelected: boolean;
  isCelyn: boolean;
  isPinned?: boolean;
  onSelect: () => void;
  onTurnIn: () => void;
  onClutch: () => void;
  onTogglePin?: () => void;
  isRasheedSlot1?: boolean;
  isRasheedSlot2?: boolean;
  onPinSlot1?: () => void;
  onPinSlot2?: () => void;
}

export const TaskSidebarItem: React.FC<TaskSidebarItemProps> = ({
  task,
  currentUnderstanding = 0,
  isSelected,
  isCelyn,
  isPinned = false,
  onSelect,
  onTurnIn,
  onClutch,
  onTogglePin,
  isRasheedSlot1 = false,
  isRasheedSlot2 = false,
  onPinSlot1,
  onPinSlot2,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const isTA = task.scale === 'Tugas Akhir';
  const isExpired = task.status === 'EXPIRED';
  const isCompleted = task.status === 'COMPLETED';
  const isDropped = task.status === 'DROPPED' || !!task.isSubmittedInvalid;

  const cycle = useGameStore((s) => s.currentRun?.cycle ?? 1);
  const phase = useGameStore((s) => s.currentRun?.phase ?? 'Pagi');
  const characterId = useGameStore((s) => s.currentRun?.characterId);
  const allTasks = useGameStore((s) => s.currentRun?.activeTasks ?? []);

  // Determine prerequisites and scale locks
  const rawTask = (tugasJson as Array<{ id: string; name: string; prerequisiteTaskIds?: string[] }>).find((rt) => rt.id === task.id);
  const prereqIds = task.prerequisiteTaskIds ?? rawTask?.prerequisiteTaskIds ?? [];
  const completedTaskIds = new Set<string>(allTasks.filter((t) => t.status === 'COMPLETED').map((t) => t.id));
  const unmetPrereqIds = prereqIds.filter((id) => !completedTaskIds.has(id));
  const unmetPrereqNames = unmetPrereqIds.map((id) => {
    const found = (tugasJson as Array<{ id: string; name: string }>).find((rt) => rt.id === id);
    return found ? found.name : id;
  });

  const isPrereqLocked = (characterId === 'CHR-08' || characterId === 'CHR-10') && unmetPrereqNames.length > 0;
  const isNindyaLocked = characterId === 'CHR-11' && isNindyaScaleLocked(allTasks) && task.scale !== 'Kecil';
  const isLocked = isPrereqLocked || isNindyaLocked;
  const isAiCompatible = Boolean(task.isAiCompatible || task.name.includes('[AI]'));
  const isCrash = Boolean(useGameStore((s) => s.currentRun?.isAiCatastrophicCrash));
  const aiSlotTaskId = useGameStore((s) => s.currentRun?.aiSlotTaskId);
  const isAiSlot = aiSlotTaskId === task.id;

  const remainingBabak = getTaskEffectiveRemainingBabak(task, cycle, phase);
  const deadlineInfo = calcTaskDeadlineInfo(task, cycle, phase);

  const isClosingStudy = Boolean(task.isCourseStudyTask);
  const isOptional = Boolean(task.isOptionalTask);
  const isCompetition = isOptional && task.optionalCategory === 'Perlombaan';
  const isProgressOnlyOptional = isOptional && !isCompetition;

  // Use frozen snapshots if already turned in
  const effectiveProgress = task.submittedProgress ?? task.progress;
  const effectiveUnderstanding =
    task.submittedUnderstanding ?? (isCompetition ? (task.optionalUnderstanding ?? 0) : currentUnderstanding);

  const canClutch =
    !isClosingStudy &&
    !isOptional &&
    canClutchSubmitTask(
      { characterId, cycle },
      { ...task, progress: effectiveProgress }
    );
  const showCelynClutchBlockedNote =
    isTA &&
    isCelyn &&
    !isCompleted &&
    !isExpired &&
    !isDropped &&
    task.targetProgress > 0 &&
    effectiveProgress < task.targetProgress &&
    effectiveProgress * 100 >= task.targetProgress * 85;

  // Dual Objectives calculations
  const targetUnd = task.targetUnderstanding || 1;
  const undPct = Math.min(100, Math.round((effectiveUnderstanding / targetUnd) * 100));
  const isUndMet = effectiveUnderstanding >= targetUnd;

  const isNindyaLockedAt70 =
    characterId === 'CHR-11' &&
    task.scale !== 'Kecil' &&
    !task.isAccApproved &&
    effectiveProgress >= Math.ceil(task.targetProgress * 0.70);
  const isAiCappedAt75 = Boolean(
    characterId === 'CHR-10' &&
    isAiSlot &&
    task.scale === 'Tugas Akhir' &&
    effectiveProgress >= Math.floor(task.targetProgress * 0.75) &&
    effectiveProgress < task.targetProgress
  );
  const progPct = isNindyaLockedAt70 ? 70 : calcProgressPercent(effectiveProgress, task.targetProgress);
  const isProgMet = effectiveProgress >= task.targetProgress;
  const isReadyToSubmit = isClosingStudy
    ? false
    : isCompetition
    ? isProgMet && isUndMet
    : isProgMet &&
      (!task.requiresScoreExplosion || Boolean(task.isScoreExplosionMet)) &&
      (!task.requiresFinalPerformance || Boolean(task.isFinalPerformanceMet));

  const isAvailable = task.status === 'ACTIVE';
  const canPin = isAvailable && !isPinned && !isLocked;
  const canUnpin = isPinned;
  const isMahika = characterId === 'CHR-08';
  const triageInfo = isMahika && isAvailable
    ? getMahikaTaskTriageInfo(remainingBabak, task.lifespanBabak || 28)
    : null;

  if (isExpired) {
    return (
      <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-sm select-none">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[var(--color-ink-muted)] line-through truncate max-w-[240px]">
            {localizeTask(task, locale).title}
          </span>
          <span className="text-xs font-black text-rose-700 bg-rose-100 px-2 py-0.5 rounded border border-rose-300">
            GUGUR
          </span>
        </div>
        <div className="text-xs text-rose-800 mt-1 font-semibold">
          {tCourse(task.course, locale)} · {locale === 'id' ? 'Batas waktu habis (Nilai E)' : locale === 'en-slang' ? 'Past deadline (Grade F)' : locale === 'zh' ? '截止期已过（成绩 E）' : locale === 'ja' ? '期限切れ（評価 E）' : locale === 'es-MX' ? 'Plazo vencido (Calif. E)' : 'Past deadline (Grade F)'}
        </div>
        {isPinned && onTogglePin && (
          <div className="mt-2.5 pt-2 border-t border-rose-200 flex justify-between items-center">
            <span className="text-xs text-rose-700 italic">
              {locale === 'id' ? 'Tugas telah gugur' :
               locale === 'en-slang' ? 'Task is cooked' :
               locale === 'zh' ? '任务已作废' :
               locale === 'ja' ? '課題期限切れ' :
               locale === 'es-MX' ? 'Tarea expirada' :
               'Task expired'}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin();
              }}
              className="px-2.5 py-1 text-xs font-black flex items-center gap-1 cursor-pointer transition-colors border border-rose-300 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded flat-sheen"
            >
              <X size={13} />
              <span>
                {locale === 'id' ? 'LEPAS PIN' :
                 locale === 'en-slang' ? 'UNPIN' :
                 locale === 'zh' ? '移出书桌' :
                 locale === 'ja' ? 'ピン解除' :
                 locale === 'es-MX' ? 'DESFIJAR' :
                 'UNPIN'}
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={isAvailable && !isLocked ? onSelect : undefined}
      className={`p-4 rounded-xl border-1.5 text-base transition-all select-none ${!isAvailable || isLocked
        ? 'opacity-85 bg-[var(--color-paper-card)] border-[var(--color-coffee-roast)]/30 cursor-default'
        : isSelected
          ? 'bg-[var(--color-paper-white)] border-2 border-[var(--color-accent-amber)] shadow-xs cursor-pointer'
          : isProgMet || (canClutch && !isCelyn)
            ? 'bg-emerald-50 border-2 border-emerald-600 cursor-pointer'
            : 'bg-[var(--color-paper-white)] border-[var(--color-coffee-roast)]/30 hover:border-[var(--color-coffee-roast)] cursor-pointer'
        }`}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-black text-[var(--color-ink)] text-lg truncate max-w-[480px]">
          {localizeTask(task, locale).title}
        </span>
        <span
          className={`text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded ${isCompleted
            ? 'text-emerald-800 bg-emerald-100 border border-emerald-300'
            : isDropped
              ? 'text-rose-800 bg-rose-100 border border-rose-300'
              : task.status === 'ACTIVE'
                ? (isReadyToSubmit ? 'text-emerald-800 bg-emerald-100 border border-emerald-300' : 'text-[var(--color-coffee-roast)] bg-[var(--color-paper-card)] border border-[var(--color-coffee-roast)]/30')
                : 'text-[var(--color-ink-muted)] bg-[var(--color-paper-card)]'
            }`}
        >
          {isCompleted
            ? (locale === 'id' ? '✓ DITERIMA' : locale === 'zh' ? '✓ 已提交' : locale === 'ja' ? '✓ 提出済' : locale === 'es-MX' ? '✓ ENTREGADA' : '✓ SUBMITTED')
            : isDropped
              ? (locale === 'id' ? '✕ DITOLAK (INVALID)' : locale === 'zh' ? '✕ 已驳回 (无效)' : locale === 'ja' ? '✕ 却下 (無効)' : locale === 'es-MX' ? '✕ RECHAZADA' : '✕ REJECTED')
              : isReadyToSubmit
                ? (locale === 'id' ? 'SIAP KUMPUL' : locale === 'zh' ? '可提交' : locale === 'ja' ? '提出可能' : locale === 'es-MX' ? 'LISTA' : 'READY')
                : (locale === 'id' ? 'AKTIF' : locale === 'zh' ? '进行中' : locale === 'ja' ? '進行中' : locale === 'es-MX' ? 'ACTIVA' : 'ACTIVE')}
        </span>
      </div>

      <div className="flex items-center justify-between text-sm font-bold mb-2">
        <div className="flex items-center gap-2">
          <span className="text-[#5C3D24] font-black">{tCourse(task.course, locale)}</span>
          <TaskScaleBadge scale={task.scale} />
          {isOptional && task.optionalCategory && (
            <span className="text-xs font-black tracking-wider px-2 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] border border-[#7DD3FC] whitespace-nowrap">
              {isCompetition
                ? `${tOptionalCategory(task.optionalCategory, locale)} · ${tCompetitionTier(task.optionalTier ?? 'Universitas', locale)}`
                : tOptionalCategory(task.optionalCategory, locale)}
            </span>
          )}
          {characterId === 'CHR-10' && (
            isAiCompatible ? (
              <span className="text-xs font-black tracking-wider px-2 py-0.5 rounded bg-sky-100 text-sky-800 border border-sky-300 flex items-center gap-1 whitespace-nowrap">
                <Bot size={12} className="text-sky-600 shrink-0" />
                <span>{t('rasheed.aiCompatibleBadge', undefined, locale)}</span>
              </span>
            ) : (
              <span className="text-xs font-black tracking-wider px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-300 flex items-center gap-1 whitespace-nowrap">
                <span>{t('rasheed.manualNoAiBadge', undefined, locale)}</span>
              </span>
            )
          )}
          {isMahika && triageInfo && (
            <span
              className={`text-xs font-black tracking-wider px-2 py-0.5 rounded flex items-center gap-1 border shadow-2xs ${
                triageInfo.tier === 'DARURAT'
                  ? 'bg-rose-100 text-rose-900 border-rose-500 animate-pulse'
                  : triageInfo.tier === 'PRIORITAS'
                  ? 'bg-amber-100 text-amber-900 border-amber-400'
                  : 'bg-emerald-100 text-emerald-900 border-emerald-400'
              }`}
              title={`Triase Klinis: ${triageInfo.label} — Bonus +${triageInfo.bonusPercent}% Progres Kartu`}
            >
              <Activity size={12} className={triageInfo.tier === 'DARURAT' ? 'text-rose-600' : triageInfo.tier === 'PRIORITAS' ? 'text-amber-600' : 'text-emerald-600'} />
              <span>{triageInfo.tier === 'DARURAT' ? '🚨 DARURAT (+45%)' : triageInfo.tier === 'PRIORITAS' ? '⚠️ PRIORITAS (+30%)' : '🩺 STABIL (+15%)'}</span>
            </span>
          )}
          {characterId === 'CHR-24' && isAvailable && (() => {
            const easyCap = getNindyaEasyNextCheckpointCap(task);
            if (easyCap === null) return null;
            const capPct = Math.round((easyCap / Math.max(1, task.targetProgress)) * 100);
            return (
              <span className="text-xs font-black tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-900 border border-blue-400 flex items-center gap-1 whitespace-nowrap">
                <Ruler size={12} className="text-blue-600 shrink-0" />
                <span>{`ACC ${capPct}%`}</span>
              </span>
            );
          })()}
        </div>
        <span className="flex items-center gap-1 text-[#B45309] font-black bg-[#FEF3C7]/80 border border-[#FCD34D] px-2 py-0.5 rounded shadow-2xs text-xs">
          <Clock size={12} />
          <span>
            {isClosingStudy
              ? t('optionalTask.noDeadline', undefined, locale)
              : (() => {
                  const deadlinePhaseTranslated = tPhase(deadlineInfo.deadlinePhase, locale);
                  if (locale === 'zh') return `第${deadlineInfo.deadlineCycle}天 (${deadlinePhaseTranslated}) · ${remainingBabak}回合`;
                  if (locale === 'ja') return `${deadlineInfo.deadlineCycle}日目 (${deadlinePhaseTranslated}) · ${remainingBabak}フェーズ`;
                  if (locale === 'es-MX') return `Día ${deadlineInfo.deadlineCycle} (${deadlinePhaseTranslated}) · ${remainingBabak} fases`;
                  if (locale === 'en' || locale === 'en-slang') return `Day ${deadlineInfo.deadlineCycle} (${deadlinePhaseTranslated}) · ${remainingBabak} phases`;
                  return `${deadlineInfo.label} · ${remainingBabak} babak`;
                })()}
          </span>
        </span>
      </div>

      {isPrereqLocked && (
        <div className="flex items-center gap-1.5 px-3 py-1.5 mb-2 bg-amber-50 border border-amber-300 rounded-lg text-xs font-black text-amber-900 select-none">
          <Lock size={14} className="text-amber-800 shrink-0 stroke-[2.5]" />
          <span className="truncate">
            {locale === 'id' ? 'Wajib selesaikan: ' :
             locale === 'en-slang' ? 'Need to clear: ' :
             locale === 'zh' ? '必须先完成：' :
             locale === 'ja' ? '必須クリア：' :
             locale === 'es-MX' ? 'Debes terminar: ' :
             'Prerequisite: '}
            <strong>{unmetPrereqNames.join(' & ')}</strong>
          </span>
        </div>
      )}
      {isNindyaLocked && (
        <div className="flex items-center gap-1.5 px-3 py-1.5 mb-2 bg-amber-50 border border-amber-300 rounded-lg text-xs font-black text-amber-900 select-none">
          <Lock size={14} className="text-amber-800 shrink-0 stroke-[2.5]" />
          <span>
            {locale === 'id' ? <>Asistensi terkunci: Selesaikan minimal <strong>3 Tugas Kecil</strong> terlebih dahulu</> :
             locale === 'en-slang' ? <>Desk check locked: Clear at least <strong>3 Small Tasks</strong> first</> :
             locale === 'zh' ? <>指导锁定：请先完成至少 <strong>3个小型作业</strong></> :
             locale === 'ja' ? <>講評ロック：先に <strong>小課題を3つ</strong> 完了してください</> :
             locale === 'es-MX' ? <>Asesoría bloqueada: Completa al menos <strong>3 Tareas Pequeñas</strong> primero</> :
             <>Critique locked: Complete at least <strong>3 Small Tasks</strong> first</>}
          </span>
        </div>
      )}

      {/* Dual Objectives (Atas-Bawah): 1. Pemahaman Matkul, 2. Progres Tugas */}
      <div className="space-y-2.5 my-3">
        {/* Row 1 (Atas): Pemahaman Matkul */}
        {!isProgressOnlyOptional && (
        <div className="space-y-1">
          <div className="flex justify-between items-center text-sm font-bold leading-tight">
            <span className="text-[var(--color-ink-muted)] flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full inline-block ${isUndMet ? 'bg-emerald-600' : 'bg-[#FF976A]'}`} />
              <span>{t('docket.objectiveUnderstanding', undefined, locale)} ({tCourse(task.course, locale)}):</span>
            </span>
            <span className={isUndMet ? 'text-emerald-700 text-sm font-black' : 'text-[#C2410C] text-sm font-black'}>
              {effectiveUnderstanding}/{task.targetUnderstanding} pt ({undPct}%) {isUndMet && '✓'}
            </span>
          </div>
          <div className="w-full h-2.5 bg-[var(--color-paper-card)] rounded overflow-hidden border border-[var(--color-coffee-roast)]/20">
            <div
              className={`h-full transition-all duration-200 ${isUndMet ? 'bg-emerald-600' : 'bg-[#FF976A]'
                }`}
              style={{ width: `${undPct}%` }}
            />
          </div>
        </div>
        )}

        {/* Row 2 (Bawah): Progres Pengerjaan Tugas */}
        {!isClosingStudy && (
        <div className="space-y-1">
          <div className="flex justify-between items-center text-sm font-bold leading-tight">
            <span className="text-[var(--color-ink-muted)] flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full inline-block ${isProgMet ? 'bg-emerald-600' : 'bg-[#FF73FE]'}`} />
              <span>{t('docket.objectiveProgress', undefined, locale)}:</span>
            </span>
            <span className={isProgMet ? 'text-emerald-700 text-sm font-black' : isNindyaLockedAt70 || isAiCappedAt75 ? 'text-amber-800 text-sm font-black' : 'text-[#C026D3] text-sm font-black'}>
              {effectiveProgress}/{task.targetProgress} ({progPct}%{isNindyaLockedAt70 ? ' · WAJIB ACC DOSEN' : ''}{isAiCappedAt75 ? ' · MAX AI 75%' : ''}) {isProgMet && '✓'}
            </span>
          </div>
          <div className="w-full h-2.5 bg-[var(--color-paper-card)] rounded overflow-hidden border border-[var(--color-coffee-roast)]/20">
            <div
              className={`h-full transition-all duration-200 ${isProgMet
                ? 'bg-emerald-600'
                : isNindyaLockedAt70 || isAiCappedAt75
                  ? 'bg-amber-500'
                  : 'bg-[#FF73FE]'
                }`}
              style={{ width: `${Math.min(100, progPct)}%` }}
            />
          </div>
        </div>
        )}

        {/* Row 3 (Khusus TA-2 Seruni): Wajib 1x Ledakan Partitur */}
        {task.requiresScoreExplosion && (
          <div className="space-y-1">
            <div className="flex justify-between items-center text-sm font-bold leading-tight">
              <span className="text-[var(--color-ink-muted)] flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full inline-block ${task.isScoreExplosionMet ? 'bg-emerald-600' : 'bg-[#D97706]'}`} />
                <span>🎼 {t('seruni.scoreExplosionObj', undefined, locale)}:</span>
              </span>
              <span className={task.isScoreExplosionMet ? 'text-emerald-700 text-sm font-black' : 'text-[#B45309] text-sm font-black'}>
                {task.isScoreExplosionMet ? '1/1 (100%) ✓' : '0/1 (0%)'}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[var(--color-paper-card)] rounded overflow-hidden border border-[var(--color-coffee-roast)]/20">
              <div
                className={`h-full transition-all duration-200 ${task.isScoreExplosionMet ? 'bg-emerald-600' : 'bg-[#D97706]'}`}
                style={{ width: task.isScoreExplosionMet ? '100%' : '0%' }}
              />
            </div>
          </div>
        )}

        {/* Row 3b (Khusus TA Karsa): Wajib 1x Final Performance */}
        {task.requiresFinalPerformance && (
          <div className="space-y-1">
            <div className="flex justify-between items-center text-sm font-bold leading-tight">
              <span className="text-[var(--color-ink-muted)] flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full inline-block ${task.isFinalPerformanceMet ? 'bg-emerald-600' : 'bg-[#D97706]'}`} />
                <span>🎭 {t('karsa.finalPerformanceObj', undefined, locale)}:</span>
              </span>
              <span className={task.isFinalPerformanceMet ? 'text-emerald-700 text-sm font-black' : 'text-[#B45309] text-sm font-black'}>
                {task.isFinalPerformanceMet ? '1/1 (100%) ✓' : '0/1 (0%)'}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[var(--color-paper-card)] rounded overflow-hidden border border-[var(--color-coffee-roast)]/20">
              <div
                className={`h-full transition-all duration-200 ${task.isFinalPerformanceMet ? 'bg-emerald-600' : 'bg-[#D97706]'}`}
                style={{ width: task.isFinalPerformanceMet ? '100%' : '0%' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Actions (Pin, Drop, Clutch) */}
      <div className="mt-2.5 pt-2 border-t border-[var(--color-coffee-roast)]/20 flex items-center justify-between shrink-0">
        {isLocked && !isPinned ? (
          <div
            id={`task-pin-button-${task.id}`}
            className="px-3 py-1.5 text-xs font-black flex items-center gap-1.5 border border-amber-300 bg-amber-50 text-amber-900 rounded-lg cursor-not-allowed select-none shadow-2xs"
            title={
              isPrereqLocked
                ? `Terkunci: Wajib menyelesaikan "${unmetPrereqNames.join(', ')}" terlebih dahulu sebelum dapat ditaruh di meja belajar.`
                : 'Terkunci: Wajib menyelesaikan minimal 3 Tugas Kecil terlebih dahulu untuk membuka asistensi tugas skala ini.'
            }
          >
            <Lock size={14} className="text-amber-800 shrink-0 stroke-[2.5]" />
            <span className="tracking-wider truncate max-w-[210px]">
              {isPrereqLocked ? `BUTUH: ${unmetPrereqNames[0]}` : 'BUTUH: 3 TUGAS KECIL'}
            </span>
          </div>
        ) : characterId === 'CHR-10' && onPinSlot1 && onPinSlot2 && isAvailable ? (
          <div className="flex items-center gap-1.5">
            <button
              id={`task-pin-slot1-${task.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onPinSlot1();
              }}
              className={`px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors border rounded-lg flat-sheen ${isRasheedSlot1
                ? 'border-[var(--color-accent-amber)] bg-amber-100 text-amber-900 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 group'
                : 'border-[var(--color-coffee-roast)]/40 bg-[var(--color-paper-card)] text-[var(--color-ink)] hover:bg-[var(--color-paper-warm)]'
              }`}
              title={isRasheedSlot1 ? t('rasheed.slot1UnpinTooltip', undefined, locale) : t('rasheed.slot1PinTooltip', undefined, locale)}
            >
              {isRasheedSlot1 ? (
                <>
                  <X size={14} className="text-rose-700" />
                  <span className="tracking-wider">
                    {locale === 'id' ? 'LEPAS [MEJA 1]' :
                     locale === 'en-slang' ? 'UNPIN [SLOT 1]' :
                     locale === 'zh' ? '移出 [工位1]' :
                     locale === 'ja' ? '解除 [手動1]' :
                     locale === 'es-MX' ? 'DESFIJAR [MESA 1]' :
                     'UNPIN [DESK 1]'}
                  </span>
                </>
              ) : (
                <>
                  <Pin size={14} className="text-[var(--color-coffee-roast)]" />
                  <span className="tracking-wider">
                    {locale === 'id' ? '+ MEJA MANUAL' :
                     locale === 'en-slang' ? '+ PIN TO DESK' :
                     locale === 'zh' ? '+ 手动作业' :
                     locale === 'ja' ? '+ 手動デスク' :
                     locale === 'es-MX' ? '+ MESA MANUAL' :
                     '+ MANUAL DESK'}
                  </span>
                </>
              )}
            </button>

            {!isAiCompatible ? (
              <div
                className="px-2.5 py-1.5 text-xs font-black flex items-center gap-1 border border-stone-300 bg-stone-100 text-stone-400 rounded-lg cursor-not-allowed select-none whitespace-nowrap"
                title={t('rasheed.noAiLockTooltip', undefined, locale)}
              >
                <Lock size={14} className="text-stone-400 stroke-[2.5]" />
                <span>{t('rasheed.noAiShort', undefined, locale)}</span>
              </div>
            ) : isCrash ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  soundManager.playCue('warning');
                  useGameStore.getState().openSudokuDebug();
                }}
                className="px-3 py-1.5 text-xs font-black flex items-center gap-1.5 border border-rose-400 bg-rose-100 text-rose-800 rounded-lg cursor-pointer hover:bg-rose-200 select-none shadow-2xs flat-sheen whitespace-nowrap"
                title={t('rasheed.crashDebugTooltip', undefined, locale)}
              >
                <Cpu size={14} className="text-rose-700" />
                <span>{t('rasheed.crashDebugBtn', undefined, locale)}</span>
              </button>
            ) : (
              <button
                id={`task-pin-slot2-${task.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onPinSlot2();
                }}
                className={`px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors border rounded-lg flat-sheen whitespace-nowrap ${isRasheedSlot2
                  ? 'border-sky-500 bg-sky-100 text-sky-900 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 group'
                  : 'border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100'
                }`}
                title={isRasheedSlot2 ? t('rasheed.slot2UnpinTooltip', undefined, locale) : t('rasheed.slot2PinTooltip', undefined, locale)}
              >
                {isRasheedSlot2 ? (
                  <>
                    <X size={14} className="text-rose-700" />
                    <span className="tracking-wider">{t('rasheed.unpinAiSlotBtn', undefined, locale)}</span>
                  </>
                ) : (
                  <>
                    <Bot size={14} className="text-sky-600" />
                    <span className="tracking-wider">{t('rasheed.pinAiSlotBtn', undefined, locale)}</span>
                  </>
                )}
              </button>
            )}
          </div>
        ) : onTogglePin && (canPin || canUnpin) ? (
          <button
            id={`task-pin-button-${task.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin();
            }}
            className={`px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors border rounded-lg flat-sheen ${isPinned
              ? 'border-[var(--color-accent-amber)] bg-amber-50 text-amber-900 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 group'
              : 'border-[var(--color-coffee-roast)]/40 bg-[var(--color-paper-card)] text-[var(--color-ink)] hover:bg-[var(--color-paper-warm)]'
              }`}
            title={isPinned ? 'Klik untuk mengembalikan tugas ini ke laci' : 'Sematkan tugas ini ke meja belajar'}
          >
            {isPinned ? (
              <>
                <Pin size={14} className="fill-current text-amber-800 group-hover:hidden" />
                <X size={14} className="hidden group-hover:inline text-rose-700" />
                <span className="group-hover:hidden tracking-wider">
                  {locale === 'id' ? 'TERSEMAT' :
                   locale === 'en-slang' ? 'PINNED' :
                   locale === 'zh' ? '已在书桌' :
                   locale === 'ja' ? '机上に配置中' :
                   locale === 'es-MX' ? 'FIJADA' :
                   'PINNED'}
                </span>
                <span className="hidden group-hover:inline tracking-wider">
                  {locale === 'id' ? 'KEMBALIKAN KE LACI' :
                   locale === 'en-slang' ? 'BACK TO DRAWER' :
                   locale === 'zh' ? '收回抽屉' :
                   locale === 'ja' ? '引き出しに戻す' :
                   locale === 'es-MX' ? 'VOLVER AL CAJÓN' :
                   'RETURN TO DRAWER'}
                </span>
              </>
            ) : (
              <>
                <Pin size={14} className="text-[var(--color-coffee-roast)]" />
                <span className="tracking-wider">{t('academicDrawer.pinToDesk', undefined, locale)}</span>
              </>
            )}
          </button>
        ) : (
          <div className="text-sm font-bold italic">
            {isCompleted ? (
              <span className="text-emerald-700">
                {locale === 'id' ? '✓ Tugas telah diterima' :
                 locale === 'en-slang' ? '✓ Assignment handed in' :
                 locale === 'zh' ? '✓ 作业已提交验收' :
                 locale === 'ja' ? '✓ 課題提出済み' :
                 locale === 'es-MX' ? '✓ Tarea entregada' :
                 '✓ Assignment accepted'}
              </span>
            ) : isDropped ? (
              <span className="text-rose-700">
                {locale === 'id' ? '✕ Tugas invalid (Nilai E)' :
                 locale === 'en-slang' ? '✕ Invalid task (Grade F)' :
                 locale === 'zh' ? '✕ 作业失效（成绩 E）' :
                 locale === 'ja' ? '✕ 無効な課題（評価 E）' :
                 locale === 'es-MX' ? '✕ Tarea inválida (Calif. E)' :
                 '✕ Invalid task (Grade F)'}
              </span>
            ) : (
              ''
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          {task.status === 'ACTIVE' && isNindyaLockedAt70 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                soundManager.playCue('open');
                useGameStore.setState((s) => ({
                  currentRun: s.currentRun ? { ...s.currentRun, selectedTaskId: task.id } : null,
                }));
                useGameStore.getState().pushModal('LECTURER_ASSISTANCE');
              }}
              className="px-3.5 py-1.5 bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-900 rounded-lg text-xs font-black tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors flat-sheen shadow-2xs"
            >
              <Ruler size={14} className="text-amber-800" />
              <span>ASISTENSI DOSEN [70%]</span>
            </button>
          )}
          {task.status === 'ACTIVE' && !isClosingStudy && (
            <>
              {isReadyToSubmit ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onTurnIn();
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-lg text-sm flex items-center gap-1.5 cursor-pointer transition-colors flat-sheen shadow-2xs"
                >
                  <Zap size={15} />
                  <span>{t('academicDrawer.submitNow', undefined, locale)}</span>
                </button>
              ) : canClutch ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onClutch();
                  }}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white border border-rose-700 font-black rounded-lg text-sm flex items-center gap-1.5 cursor-pointer transition-colors flat-sheen shadow-2xs"
                >
                  <Zap size={15} />
                  <span>{t('academicDrawer.clutchSubmit', undefined, locale)}</span>
                </button>
              ) : task.scale === 'Tugas Akhir' ? (
                <span className="text-xs text-[var(--color-ink-muted)] font-black italic px-2.5 py-1.5 bg-[var(--color-paper-card)] rounded-lg border border-[var(--color-coffee-roast)]/20">
                  {locale === 'id' ? 'Tugas Akhir Wajib Tuntas' :
                   locale === 'en-slang' ? 'Thesis Must Be 100%' :
                   locale === 'zh' ? '毕业设计必须100%完成' :
                   locale === 'ja' ? '卒業制作は100%完了必須' :
                   locale === 'es-MX' ? 'Tesis Requiere 100%' :
                   'Final Project Must Be 100%'}
                </span>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onTurnIn();
                  }}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 rounded-lg text-xs flex items-center gap-1 cursor-pointer font-black flat-sheen"
                  title={locale === 'id' ? 'Batalkan pengerjaan tugas ini (Tugas akan berstatus Ditolak / Nilai E)' : 'Drop this assignment (Grade F)'}
                >
                  <X size={14} />
                  <span>
                    {locale === 'id' ? 'Batalkan Tugas (Drop)' :
                     locale === 'en-slang' ? 'Drop Homework' :
                     locale === 'zh' ? '放弃任务 (Drop)' :
                     locale === 'ja' ? '課題破棄 (Drop)' :
                     locale === 'es-MX' ? 'Abandonar Tarea (Drop)' :
                     'Drop Assignment'}
                  </span>
                </button>
              )}
            </>
          )}
          {showCelynClutchBlockedNote && (
            <span className="text-xs text-[var(--color-stress)] font-black italic">
              {locale === 'id' ? '[Trait Celyn: Tolak 85%]' :
               locale === 'en-slang' ? '[Celyn Trait: Rejects 85% Rule]' :
               locale === 'zh' ? '[Celyn特质：拒绝85%规则]' :
               locale === 'ja' ? '[Celyn特性：85%ルール無効]' :
               locale === 'es-MX' ? '[Rasgo de Celyn: Rechaza 85%]' :
               '[Celyn Trait: Rejects 85% Rule]'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
