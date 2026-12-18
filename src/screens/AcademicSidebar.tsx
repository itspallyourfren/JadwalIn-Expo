// src/screens/AcademicSidebar.tsx - Unified Student Academic Dossier [TAB / M]
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Brain, GraduationCap, Award, BookOpen, Layers, ChevronDown } from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { drawerVariants } from '../components/motion';
import { TaskSidebarItem } from '../components/TaskSidebarItem';
import { TurnInModal } from '../components/TurnInModal';
import { MENTAL_BURDEN_THRESHOLD, SENJA_TA_COURSE, SERUNI_TA_COURSE, UNDERSTANDING_CAP_SENJA, UNDERSTANDING_CAP_SERUNI } from '../data/constants';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import jadwalKuliahJson from '../data/jadwal_kuliah.json';
import karakterJson from '../data/karakter.json';
import type { ActiveRunState, CharacterData, TaskId, TaskRunState, TaskScale } from '../data/types';
import { calcMentalBurden, getCourseUnderstandingCap } from '../engine/formula';
import { getPointsToNextGrade, getProjectedGpaRange, resolveMidRunCourseGrades } from '../engine/gradeProjection';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tCourse, tScale } from '../engine/i18n';

export interface AcademicSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTask: (taskId: TaskId) => void;
  selectedTaskId: TaskId | null;
  run?: ActiveRunState | null;
}

const SCALE_WEIGHT: Record<TaskScale, number> = {
  'Tugas Akhir': 4,
  Besar: 3,
  Sedang: 2,
  Kecil: 1,
};

const GRADE_COLOR_MAP: Record<string, string> = {
  A: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  'A-': 'bg-emerald-100 text-emerald-800 border-emerald-300',
  'B+': 'bg-blue-100 text-blue-800 border-blue-300',
  B: 'bg-blue-100 text-blue-800 border-blue-300',
  'B-': 'bg-blue-100 text-blue-800 border-blue-300',
  'C+': 'bg-amber-100 text-amber-800 border-amber-300',
  C: 'bg-amber-100 text-amber-800 border-amber-300',
  'C-': 'bg-amber-100 text-amber-800 border-amber-300',
  D: 'bg-rose-100 text-rose-800 border-rose-300',
  E: 'bg-rose-200 text-rose-900 border-rose-400',
};

export const AcademicSidebar: React.FC<AcademicSidebarProps> = ({
  isOpen,
  onClose,
  onSelectTask,
  selectedTaskId,
  run: propRun,
}) => {
  const storeRun = useGameStore((s) => s.currentRun);
  const currentRun = propRun !== undefined ? propRun : storeRun;
  const locale = useSettingsStore((s) => s.locale);
  const turnInTask = useGameStore((s) => s.turnInTask);
  const submitClutchFinalProject = useGameStore((s) => s.submitClutchFinalProject);
  const pinTask = useGameStore((s) => s.pinTask);
  const unpinTask = useGameStore((s) => s.unpinTask);

  const [filterScale, setFilterScale] = useState<TaskScale | 'ALL'>('ALL');
  const [isCoursesOpen, setIsCoursesOpen] = useState<boolean>(false);
  const [turnInTarget, setTurnInTarget] = useState<TaskRunState | null>(null);
  const taskListRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isOpen && taskListRef.current) {
      taskListRef.current.scrollTop = 0;
    }
  }, [isOpen]);

  const charInfo = useMemo(() => {
    if (!currentRun) return null;
    return (
      (karakterJson as CharacterData[]).find((c) => c.id === currentRun.characterId) ??
      EXPERT_CHARACTERS.find((c) => c.id === currentRun.characterId) ??
      null
    );
  }, [currentRun?.characterId]);

  // Specific courses for the active character
  const characterCourses = useMemo(() => {
    if (!currentRun) return [];
    const matched = (
      jadwalKuliahJson as {
        characterId: string;
        course: string;
        sks: number;
        sessionType?: string;
        totalActiveSessions?: number;
      }[]
    ).filter((j) => j.characterId === currentRun.characterId && j.course);
    const uniqueCourseNames = Array.from(new Set(matched.map((j) => j.course)));
    const descriptors = uniqueCourseNames.map((courseName) => {
      const matchedCourse = matched.find((j) => j.course === courseName);
      const sks = matchedCourse?.sks ?? 3;
      const isPassive =
        matchedCourse?.totalActiveSessions === 0 ||
        Boolean(matchedCourse?.sessionType && matchedCourse.sessionType.includes('Story-Through'));
      const tasksForCourse = currentRun.activeTasks.filter(
        (t) => t.course === courseName && t.status !== 'QUEUED' && !t.isOptionalTask && !t.isCourseStudyTask
      );
      const isSeruniTaCourse = currentRun.characterId === 'CHR-13' && courseName === SERUNI_TA_COURSE;
      const isSenjaTaCourse = currentRun.characterId === 'CHR-14' && courseName === SENJA_TA_COURSE;
      return {
        name: courseName,
        sks,
        isPassive,
        taskCount: tasksForCourse.length,
        targetUnderstanding: isSeruniTaCourse
          ? UNDERSTANDING_CAP_SERUNI
          : isSenjaTaCourse
          ? UNDERSTANDING_CAP_SENJA
          : tasksForCourse[0]?.targetUnderstanding,
        finalCourseGrade: currentRun.courseGrades?.[courseName],
        completedCount: tasksForCourse.filter((t) => t.status === 'COMPLETED').length,
      };
    });

    const midGrades = resolveMidRunCourseGrades(
      descriptors,
      currentRun.courseUnderstanding,
      currentRun.activeTasks
    );

    const activeUndVals = descriptors
      .filter((d) => !(d.isPassive && d.taskCount === 0))
      .map((d) => currentRun.courseUnderstanding[d.name] ?? 0);
    const avgActiveUnderstanding =
      activeUndVals.length > 0
        ? Math.round(activeUndVals.reduce((acc, v) => acc + v, 0) / activeUndVals.length)
        : 0;

    return descriptors.map((d) => {
      const val =
        d.isPassive && d.taskCount === 0
          ? avgActiveUnderstanding
          : (currentRun.courseUnderstanding[d.name] ?? 0);
      const grade = d.finalCourseGrade ?? midGrades[d.name] ?? 'E';
      const nextGradeInfo = getPointsToNextGrade(
        val,
        d.isPassive,
        d.taskCount,
        d.targetUnderstanding
      );
      return {
        name: d.name,
        sks: d.sks,
        understanding: val,
        projectedGrade: grade,
        pointsToNextGrade: nextGradeInfo?.pointsNeeded ?? null,
        nextGrade: nextGradeInfo?.nextGrade ?? null,
        isPassive: d.isPassive,
        taskCount: d.taskCount,
        completedCount: d.completedCount,
        targetUnderstanding: d.targetUnderstanding,
      };
    });
  }, [currentRun?.characterId, currentRun?.courseUnderstanding, currentRun?.activeTasks, currentRun?.courseGrades]);

  const projectedGpaRange = useMemo(() => {
    if (!currentRun) return { minGpa: 0, projectedGpa: 0, maxGpa: 4.0 };
    return getProjectedGpaRange(
      characterCourses,
      currentRun.courseUnderstanding,
      currentRun.activeTasks,
      currentRun.competitionIpkBonus ?? 0
    );
  }, [characterCourses, currentRun?.courseUnderstanding, currentRun?.activeTasks, currentRun?.competitionIpkBonus]);

  if (!currentRun) return null;
  const rasheedExtraBurden = (currentRun.characterId === 'CHR-10' && !currentRun.isAiCatastrophicCrash)
    ? Math.floor((currentRun.aiDriftRisk ?? 0) / 25)
    : 0;
  const mentalBurden = calcMentalBurden(
    currentRun.activeTasks,
    currentRun.activeConditions,
    currentRun.pinnedTaskIds,
    currentRun.characterId === 'CHR-10' ? currentRun.aiSlotTaskId : null,
    rasheedExtraBurden
  );
  const isCelyn = currentRun.characterId === 'CHR-03';
  const pinnedIds = [
    ...(currentRun.pinnedTaskIds ?? []),
    ...(currentRun.characterId === 'CHR-10' && currentRun.aiSlotTaskId ? [currentRun.aiSlotTaskId] : []),
  ].filter((id) =>
    currentRun.activeTasks.some((t) => t.id === id && t.status === 'ACTIVE')
  );

  const filteredTasks = currentRun.activeTasks.filter((t) => {
    if (t.status === 'QUEUED') return false;
    if (filterScale !== 'ALL' && t.scale !== filterScale) return false;
    return true;
  });

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    // 1. Tugas ACTIVE selalu berada di atas tugas yang sudah tuntas / non-aktif
    const aActive = a.status === 'ACTIVE';
    const bActive = b.status === 'ACTIVE';
    if (aActive && !bActive) return -1;
    if (!aActive && bActive) return 1;

    // 2. Jika sesama ACTIVE: dahulukan yang belum tersemat agar mudah di-pin
    if (aActive && bActive) {
      const aPinned = pinnedIds.includes(a.id);
      const bPinned = pinnedIds.includes(b.id);
      if (!aPinned && bPinned) return -1;
      if (aPinned && !bPinned) return 1;

      // 3. Urutkan sisa babak yang paling mendesak lebih dulu
      if (a.remainingBabak !== b.remainingBabak) {
        return a.remainingBabak - b.remainingBabak;
      }
      return (SCALE_WEIGHT[b.scale] ?? 0) - (SCALE_WEIGHT[a.scale] ?? 0);
    }

    // 4. Jika sesama non-aktif: COMPLETED lebih di atas dibanding EXPIRED / DROPPED
    if (a.status === 'COMPLETED' && b.status !== 'COMPLETED') return -1;
    if (a.status !== 'COMPLETED' && b.status === 'COMPLETED') return 1;

    return (SCALE_WEIGHT[b.scale] ?? 0) - (SCALE_WEIGHT[a.scale] ?? 0);
  });

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <div key="academic-sidebar-root" className="fixed inset-0 z-40 pointer-events-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-40 pointer-events-auto bg-[var(--color-coffee-dark)]/75"
            />
            <motion.div
              variants={drawerVariants}
            initial="closed"
            animate="open"
            exit="closed"
            className="absolute top-0 right-0 w-[820px] max-w-[95%] h-full z-[100] p-4 select-none pointer-events-auto flex flex-col"
          >
            <div className="w-full h-full rounded-2xl bg-[var(--color-paper-cream)] border-2 border-[var(--color-coffee-roast)] flex-1 flex flex-col p-6 text-[var(--color-ink)] overflow-hidden shadow-lg">
              {/* 1. Header with Character Info & Close button */}
              <div className="flex items-center justify-between border-b border-[var(--color-coffee-roast)]/20 pb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[var(--color-paper-card)] border border-[var(--color-coffee-roast)]/40 flex items-center justify-center text-[var(--color-coffee-dark)]">
                    <BookOpen size={24} />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-[var(--color-ink)] leading-tight">
                      {t('academicDrawer.title', undefined, locale)}
                    </h3>
                    <span className="text-sm text-[var(--color-leather-cedar)] font-black tracking-wider">
                      {charInfo?.name ?? 'Mahasiswa'} · {charInfo?.faculty ?? 'Akademik'} ({charInfo?.major ?? 'Semester 1'})
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    soundManager.playCue('close');
                    onClose();
                  }}
                  className="p-2 rounded-xl bg-[var(--color-paper-card)] hover:bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 text-[var(--color-ink)] cursor-pointer transition-colors"
                  title={t('common.close', undefined, locale)}
                >
                  <X size={24} />
                </button>
              </div>

              {/* 2. Top Section: Laci Dropdown Mata Kuliah & Estimasi IPK */}
              <div id="tutorial-dossier-courses" className="mt-4 shrink-0">
                <button
                  type="button"
                  aria-expanded={isCoursesOpen}
                  aria-controls="courses-drawer-panel"
                  aria-label={t('academicDrawer.coursesTab', { count: characterCourses.length }, locale)}
                  onClick={() => {
                    const next = !isCoursesOpen;
                    soundManager.playCue(next ? 'open' : 'collapse');
                    setIsCoursesOpen(next);
                  }}
                  className={`w-full flex flex-col items-center px-3.5 py-2.5 rounded-xl border-2 transition-colors cursor-pointer select-none flat-sheen ${
                    isCoursesOpen
                      ? 'bg-[#EDE3D5] border-[var(--color-coffee-roast)]/45 rounded-b-none'
                      : 'bg-[#F5EFE6] hover:bg-[#EDE3D5] border-[var(--color-coffee-roast)]/30 shadow-xs'
                  }`}
                >
                  <div className="w-full flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-[var(--color-coffee-roast)] uppercase tracking-wider flex items-center gap-2">
                      <GraduationCap size={19} />
                      <span>{t('academicDrawer.coursesTab', { count: characterCourses.length }, locale)}</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[var(--color-paper-card)] border border-[var(--color-coffee-roast)]/30 text-xs font-black text-[var(--color-ink)] flex items-center gap-1.5 shadow-2xs">
                        <span>IPK:</span>
                        <span className="text-amber-800 text-sm font-black">
                          {projectedGpaRange.projectedGpa.toFixed(2)}
                        </span>
                        <span className="text-[var(--color-ink-muted)] text-xs font-bold">
                          ({projectedGpaRange.minGpa.toFixed(2)}–{projectedGpaRange.maxGpa.toFixed(2)})
                        </span>
                      </span>
                      <span className="w-7 h-7 rounded-lg bg-[#FAF6EE] border border-[var(--color-coffee-roast)]/30 flex items-center justify-center text-[var(--color-coffee-roast)]">
                        <ChevronDown
                          size={18}
                          className={`transition-transform duration-200 ${isCoursesOpen ? 'rotate-180' : 'rotate-0'}`}
                        />
                      </span>
                    </div>
                  </div>
                  {/* Pegangan Laci Fisik (Drawer Pull Handle) */}
                  <span className="mt-1.5 w-12 h-1 rounded-full bg-[var(--color-coffee-roast)]/25" />
                </button>

                <AnimatePresence initial={false}>
                  {isCoursesOpen && (
                    <motion.div
                      id="courses-drawer-panel"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                      className="overflow-hidden border-x-2 border-b-2 border-[var(--color-coffee-roast)]/45 rounded-b-xl bg-[#FAF6EE]"
                    >
                      <div className="p-3 grid grid-cols-2 gap-3.5">
                        {characterCourses.map((course) => {
                          const courseCap = getCourseUnderstandingCap(currentRun?.characterId, course.name);
                          const visualPercent = Math.min(100, Math.round((course.understanding / courseCap) * 100));
                          const isOvercap = courseCap > 120 ? course.understanding >= courseCap : course.understanding > 100;
                          const gradeStyle = GRADE_COLOR_MAP[course.projectedGrade] ?? 'bg-[var(--color-paper-card)] text-[var(--color-ink)] border-[var(--color-coffee-roast)]/30';

                          return (
                            <div
                              key={course.name}
                              className="p-4 rounded-xl bg-[var(--color-paper-white)] border border-[var(--color-coffee-roast)]/30 transition-all flex flex-col justify-between shadow-xs"
                            >
                              {/* Top: Course Name & SKS */}
                              <div className="flex items-start justify-between gap-1.5 mb-1.5">
                                <div className="min-w-0 flex-1">
                                  <h4
                                    className="font-black text-lg text-[var(--color-ink)] truncate leading-tight"
                                    title={tCourse(course.name, locale)}
                                  >
                                    {tCourse(course.name, locale)}
                                  </h4>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="px-2 py-0.5 bg-[var(--color-paper-card)] border border-[var(--color-coffee-roast)]/30 rounded text-sm font-black text-[var(--color-ink)]">
                                      {course.sks} SKS
                                    </span>
                                    <span className="text-sm text-[var(--color-ink-muted)] font-bold">
                                      {course.isPassive && course.taskCount === 0
                                        ? t('academicDrawer.selfStudy', undefined, locale)
                                        : course.taskCount > 0
                                          ? t('academicDrawer.tasksCount', { completed: course.completedCount, total: course.taskCount }, locale)
                                          : t('academicDrawer.noTasksYet', undefined, locale)}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex flex-col items-end gap-1 shrink-0">
                                  <span className={`px-2.5 py-1 border rounded text-sm font-black uppercase tracking-wider flex items-center gap-1.5 ${gradeStyle}`}>
                                    <Award size={16} />
                                    <span>{course.projectedGrade}</span>
                                  </span>
                                  {course.pointsToNextGrade !== null ? (
                                    <span className="text-xs font-bold text-[#C2410C] bg-[#FFF7ED] px-1.5 py-0.5 rounded border border-[#FDBA74]/50 leading-none">
                                      +{course.pointsToNextGrade} pt → {course.nextGrade}
                                    </span>
                                  ) : course.isPassive && course.taskCount === 0 ? (
                                    <span className="text-xs font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-300 leading-none">
                                      {t('academicDrawer.creditInterpolation', undefined, locale)}
                                    </span>
                                  ) : (
                                    <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-300 leading-none">
                                      {t('academicDrawer.targetMax', undefined, locale)}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Bottom: Mini Gauge */}
                              <div className="space-y-1">
                                <div className="flex justify-between text-sm font-black leading-none">
                                  <span className="text-[var(--color-ink-muted)]">
                                    {course.isPassive && course.taskCount === 0 ? t('academicDrawer.evaluation', undefined, locale) : t('common.understanding', undefined, locale)}
                                  </span>
                                  <span className={course.isPassive && course.taskCount === 0 ? 'text-amber-800 font-black' : isOvercap ? 'text-amber-700 font-black' : visualPercent >= 100 ? 'text-emerald-700 font-black' : 'text-[#C2410C] font-black'}>
                                    {course.isPassive && course.taskCount === 0
                                      ? t('academicDrawer.creditInterpolation', undefined, locale)
                                      : `${course.understanding}/${courseCap} pt ${isOvercap ? '★' : ''}`}
                                  </span>
                                </div>
                                <div className="w-full h-2.5 bg-[var(--color-paper-card)] rounded overflow-hidden border border-[var(--color-coffee-roast)]/20">
                                  <div
                                    className={`h-full transition-all duration-300 ${visualPercent >= 100 ? 'bg-emerald-600' : 'bg-[#FF976A]'}`}
                                    style={{ width: `${visualPercent}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 3. Middle Section: Tasks Header, Mental Burden & Scale Filters */}
              <div id="tutorial-dossier-tasks" className="mt-4 shrink-0 border-t border-[var(--color-coffee-roast)]/20 pt-3">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <Layers size={19} className="text-[var(--color-coffee-roast)]" />
                    <span className="text-sm font-black text-[var(--color-ink)] uppercase tracking-wider">
                      {t('academicDrawer.tasksTab', { count: currentRun.activeTasks.filter((t) => t.status === 'ACTIVE').length }, locale)}
                    </span>
                  </div>

                  {/* Compact Mental Burden Chip */}
                  <div
                    className={`px-3 py-1 text-sm font-black flex items-center gap-1.5 border rounded-lg ${
                      mentalBurden > MENTAL_BURDEN_THRESHOLD
                        ? 'bg-rose-100 border-rose-400 text-rose-800'
                        : 'bg-[var(--color-paper-card)] border-[var(--color-coffee-roast)]/30 text-[var(--color-ink)]'
                    }`}
                  >
                    <Brain size={16} />
                    <span>
                      Beban: {mentalBurden}/{MENTAL_BURDEN_THRESHOLD} pt{' '}
                      {mentalBurden > MENTAL_BURDEN_THRESHOLD && '(OVER!)'}
                    </span>
                  </div>
                </div>

                {/* Scale Filters */}
                <div className="flex items-center gap-2 pb-2 overflow-x-auto">
                  {(['ALL', 'Kecil', 'Sedang', 'Besar', 'Tugas Akhir'] as const).map(
                    (sc) => (
                      <button
                        key={sc}
                        onClick={() => setFilterScale(sc)}
                        className={`px-3.5 py-1 text-sm font-black uppercase transition-all whitespace-nowrap cursor-pointer rounded-lg border flat-sheen ${
                          filterScale === sc
                            ? 'bg-[var(--color-coffee-roast)] text-[var(--color-paper-cream)] border-[var(--color-coffee-umber)]'
                            : 'bg-[var(--color-paper-card)] border-[var(--color-coffee-roast)]/30 text-[var(--color-ink)] hover:bg-[var(--color-paper-warm)]'
                        }`}
                      >
                        {sc === 'ALL' ? t('common.all', undefined, locale) : tScale(sc, locale)}
                      </button>
                    ))}
                </div>
              </div>

              {/* 4. Bottom Section: Tasks List - Fills All Remaining Vertical Height down to footer! */}
              <div ref={taskListRef} className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1.5 mt-1">
                {sortedTasks.length === 0 ? (
                  <div className="py-12 px-4 rounded-xl border border-dashed border-[var(--color-coffee-roast)]/30 bg-[var(--color-paper-card)]/50 flex flex-col items-center justify-center text-center select-none">
                    <BookOpen size={30} className="text-[var(--color-coffee-roast)]/40 mb-2" />
                    <span className="text-sm font-black uppercase tracking-wider text-[var(--color-ink)]">
                      {t('academicDrawer.emptyTasksTitle', undefined, locale)}
                    </span>
                    <span className="text-xs text-[var(--color-ink-muted)] font-semibold mt-1 max-w-[340px] leading-relaxed">
                      {t('academicDrawer.emptyTasksDesc', undefined, locale)}
                    </span>
                  </div>
                ) : (
                  sortedTasks.map((t) => {
                    const isRasheed = currentRun.characterId === 'CHR-10';
                    const isSlot1 = Boolean(isRasheed && t.status === 'ACTIVE' && currentRun.pinnedTaskIds?.includes(t.id));
                    const isSlot2 = Boolean(isRasheed && t.status === 'ACTIVE' && currentRun.aiSlotTaskId === t.id);
                    return (
                      <TaskSidebarItem
                        key={t.id}
                        task={t}
                        currentUnderstanding={currentRun.courseUnderstanding[t.course] ?? 0}
                        isSelected={selectedTaskId === t.id}
                        isCelyn={isCelyn}
                        isPinned={pinnedIds.includes(t.id)}
                        isRasheedSlot1={isSlot1}
                        isRasheedSlot2={isSlot2}
                        onPinSlot1={() => {
                          if (isSlot1) {
                            soundManager.playCue('collapse');
                            useGameStore.getState().assignRasheedDocketSlot(1, null);
                          } else {
                            soundManager.playCue('snap');
                            useGameStore.getState().assignRasheedDocketSlot(1, t.id);
                          }
                        }}
                        onPinSlot2={() => {
                          if (isSlot2) {
                            soundManager.playCue('collapse');
                            useGameStore.getState().assignRasheedDocketSlot(2, null);
                          } else {
                            soundManager.playCue('snap');
                            useGameStore.getState().assignRasheedDocketSlot(2, t.id);
                          }
                        }}
                        onSelect={() => {
                          if (t.status === 'ACTIVE') {
                            soundManager.playCue('select');
                            onSelectTask(t.id);
                          }
                        }}
                        onTurnIn={() => {
                          setTurnInTarget(t);
                        }}
                        onClutch={() => {
                          setTurnInTarget(t);
                        }}
                        onTogglePin={() => {
                          if (pinnedIds.includes(t.id)) {
                            soundManager.playCue('collapse');
                            if (currentRun.characterId === 'CHR-10') {
                              if (currentRun.pinnedTaskIds?.includes(t.id)) {
                                useGameStore.getState().assignRasheedDocketSlot(1, null);
                              }
                              if (currentRun.aiSlotTaskId === t.id) {
                                useGameStore.getState().assignRasheedDocketSlot(2, null);
                              }
                            } else {
                              unpinTask(t.id);
                            }
                          } else {
                            soundManager.playCue('snap');
                            if (currentRun.characterId === 'CHR-10') {
                              if (!currentRun.pinnedTaskIds || currentRun.pinnedTaskIds.length === 0) {
                                useGameStore.getState().assignRasheedDocketSlot(1, t.id);
                              } else if (!currentRun.aiSlotTaskId || !currentRun.activeTasks.some((a) => a.id === currentRun.aiSlotTaskId && a.status === 'ACTIVE')) {
                                useGameStore.getState().assignRasheedDocketSlot(2, t.id);
                              } else {
                                useGameStore.getState().assignRasheedDocketSlot(1, t.id);
                              }
                            } else {
                              pinTask(t.id);
                            }
                          }
                        }}
                      />
                    );
                  })
                )}
              </div>

              {/* 5. Bottom Footer Bar */}
              <div className="pt-2 border-t border-[var(--color-coffee-roast)]/20 text-center text-xs text-[var(--color-ink-muted)] font-bold shrink-0 mt-2">
                {t('academicDrawer.tasksFooterHint', undefined, locale)}
              </div>
            </div>
          </motion.div>
          </div>
        )}
      </AnimatePresence>

      <TurnInModal
        task={turnInTarget}
        currentUnderstanding={turnInTarget ? (currentRun.courseUnderstanding[turnInTarget.course] ?? 0) : 0}
        isOpen={!!turnInTarget}
        isCelyn={isCelyn}
        onClose={() => setTurnInTarget(null)}
        onConfirm={(id) => {
          turnInTask(id);
          setTurnInTarget(null);
        }}
        onConfirmClutch={() => {
          submitClutchFinalProject();
          setTurnInTarget(null);
        }}
      />
    </>
  );
};
