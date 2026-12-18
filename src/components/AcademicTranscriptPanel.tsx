// src/components/AcademicTranscriptPanel.tsx - Official Academic Transcript (KHS) & Task Completion Panel
import React, { useMemo } from 'react';
import { CheckCircle, XCircle, GraduationCap } from 'lucide-react';
import jadwalKuliahJson from '../data/jadwal_kuliah.json';
import type { ActiveRunState, Grade } from '../data/types';
import { calcPartialGrade, calcPassiveCourseGrade, getProjectedGrade } from '../engine/grade';
import { getCourseUnderstandingCap } from '../engine/formula';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tCourse, tScale, localizeTask } from '../engine/i18n';

interface AcademicTranscriptPanelProps {
  currentRun: ActiveRunState;
}

const GRADE_COLOR_MAP: Record<string, string> = {
  A: 'bg-[#E8F5E9] text-[#2D6A4F] border-[#81C784]',
  'A-': 'bg-[#E8F5E9] text-[#2D6A4F] border-[#81C784]',
  'B+': 'bg-[#EBF5FB] text-[#1D4ED8] border-[#93C5FD]',
  B: 'bg-[#EBF5FB] text-[#1D4ED8] border-[#93C5FD]',
  'B-': 'bg-[#EBF5FB] text-[#1D4ED8] border-[#93C5FD]',
  'C+': 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
  C: 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
  'C-': 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
  D: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]',
  E: 'bg-[#FEE2E2] text-[#991B1B] border-[#EF4444]',
};

export const AcademicTranscriptPanel: React.FC<AcademicTranscriptPanelProps> = ({ currentRun }) => {
  const locale = useSettingsStore((s) => s.locale);
  // Extract Course Transcript Data
  const characterCourses = useMemo(() => {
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

    const baseEntries = uniqueCourseNames.map((courseName) => {
      const matchedCourse = matched.find((j) => j.course === courseName);
      const sks = matchedCourse?.sks ?? 3;
      const isPassive =
        matchedCourse?.totalActiveSessions === 0 ||
        Boolean(matchedCourse?.sessionType && matchedCourse.sessionType.includes('Story-Through'));
      const val = currentRun.courseUnderstanding[courseName] ?? 0;
      const tasksForCourse = currentRun.activeTasks.filter(
        (t) => t.course === courseName && t.status !== 'QUEUED' && !t.isOptionalTask && !t.isCourseStudyTask
      );
      const completedTasks = tasksForCourse.filter((t) => t.status === 'COMPLETED');

      let grade: Grade | null = currentRun.courseGrades?.[courseName] ?? null;
      if (!grade && !(isPassive && tasksForCourse.length === 0)) {
        if (completedTasks.length > 0 && completedTasks[0].finalGrade) {
          grade = completedTasks[0].finalGrade;
        } else if (tasksForCourse.length > 0) {
          const topTask = tasksForCourse[0];
          grade =
            topTask.finalGrade ??
            calcPartialGrade(topTask.progress, topTask.targetProgress, val, topTask.targetUnderstanding);
        } else {
          grade = getProjectedGrade(val, isPassive, tasksForCourse.length, undefined);
        }
      }

      return {
        name: courseName,
        sks,
        understanding: val,
        isPassive,
        taskCount: tasksForCourse.length,
        completedCount: completedTasks.length,
        grade,
      };
    });

    const activeGradeMap: Record<string, Grade> = {};
    for (const entry of baseEntries) {
      if (!(entry.isPassive && entry.taskCount === 0) && entry.grade) {
        activeGradeMap[entry.name] = entry.grade;
      }
    }

    return baseEntries.map((entry) => ({
      name: entry.name,
      sks: entry.sks,
      understanding: entry.understanding,
      grade:
        entry.grade ??
        (Object.keys(activeGradeMap).length > 0 ? calcPassiveCourseGrade(activeGradeMap) : 'E'),
      isPassive: entry.isPassive,
      taskCount: entry.taskCount,
      completedCount: entry.completedCount,
    }));
  }, [currentRun.characterId, currentRun.courseUnderstanding, currentRun.activeTasks, currentRun.courseGrades]);

  // Tasks Analysis
  const relevantTasks = useMemo(
    () => currentRun.activeTasks.filter((t) => t.status !== 'QUEUED'),
    [currentRun.activeTasks]
  );
  const completedTaskCount = relevantTasks.filter((t) => t.status === 'COMPLETED').length;
  const totalTaskCount = relevantTasks.length;
  const taTask = relevantTasks.find((t) => t.scale === 'Tugas Akhir');
  const hasCompletedTA = taTask?.status === 'COMPLETED';
  const hasClutchTA = Boolean(
    taTask &&
    taTask.status !== 'COMPLETED' &&
    taTask.progress >= 85
  );

  return (
    <div className="relative z-10 grid grid-cols-2 gap-8 my-2.5 flex-1 min-h-0 items-stretch">
      {/* KOLOM KIRI: Transkrip Mata Kuliah & Skor */}
      <div className="w-full h-full bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-6 flex flex-col shadow-md overflow-hidden">
        {/* Header KHS */}
        <div className="border-b-2 border-[#EADBCE] pb-3 flex items-center justify-between shrink-0">
          <div>
            <h4 className="font-black text-base tracking-widest text-[#3D2614] uppercase">
              {t('transcriptPanel.docTitle', undefined, locale)}
            </h4>
            <p className="text-sm text-[#6F5643] font-bold mt-0.5">
              {t('transcriptPanel.univName', undefined, locale)}
            </p>
          </div>
          <span className="text-xs font-black text-[#6F5643] uppercase bg-[#EADBCE] px-2.5 py-1 rounded-md border border-[#D4C3A3]">
            {t('transcriptPanel.docNumber', undefined, locale)}
          </span>
        </div>

        {/* GPA & Score Display Box */}
        <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] shrink-0 mt-3.5">
          <div>
            <span className="text-xs font-black text-[#8C6D53] block uppercase tracking-wider">
              {t('transcriptPanel.gpaLabel', undefined, locale)}
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-6xl font-black tracking-tight text-[#2D6A4F] leading-none">
                {currentRun.finalGpa.toFixed(2)}
              </span>
              <span className="text-sm text-[#8C6D53] font-black">
                / 4.00
              </span>
            </div>
          </div>

          <div>
            <span className="text-xs font-black text-[#8C6D53] block uppercase tracking-wider">
              {t('transcriptPanel.totalScoreLabel', undefined, locale)}
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-6xl font-black tracking-tight text-[#B45309] leading-none">
                {currentRun.finalScore}
              </span>
              <span className="text-sm text-[#8C6D53] font-black">
                {t('transcriptPanel.ptsUnit', undefined, locale)}
              </span>
            </div>
          </div>
        </div>

        {/* Course Breakdown Section: Expands dynamically to fill available height without hard cutoff */}
        <div className="flex-1 min-h-0 flex flex-col mt-3.5">
          <div className="flex items-center justify-between mb-2 shrink-0">
            <span className="text-xs font-black text-[#6F5643] block uppercase tracking-wider">
              {t('transcriptPanel.coursesTitle', { count: characterCourses.length }, locale)}
            </span>
            <span className="text-sm text-[#8C6D53] font-bold">
              {t('transcriptPanel.weightSub', undefined, locale)}
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-1.5 custom-scrollbar">
            {characterCourses.map((c, idx) => (
              <div
                key={idx}
                className="p-3.5 bg-[#FAF6EE] border border-[#D4C3A3] rounded-xl flex items-center justify-between shadow-xs hover:border-[#8C6D53] transition-colors"
              >
                <div className="min-w-0 mr-3 flex-1">
                  <h5 className="font-black text-base text-[#3D2614] leading-snug">
                    {tCourse(c.name, locale)}
                  </h5>
                  <div className="flex items-center gap-2 mt-1 text-sm text-[#6F5643] font-semibold">
                    <span className="px-2 py-0.5 rounded bg-[#EADBCE] border border-[#D4C3A3] text-xs font-black text-[#3D2614]">
                      {`${c.sks} SKS`}
                    </span>
                    <span>•</span>
                    <span>
                      {c.isPassive && c.taskCount === 0
                        ? t('transcriptPanel.selfStudyInterpolation', undefined, locale)
                        : `${t('common.understanding', undefined, locale)}: ${c.understanding}/${getCourseUnderstandingCap(currentRun.characterId, c.name)}`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div
                    className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center font-black text-lg shadow-sm ${
                      GRADE_COLOR_MAP[c.grade] ?? GRADE_COLOR_MAP.C
                    }`}
                  >
                    {c.grade}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Note */}
        <div className="pt-2.5 text-xs text-[#8C6D53] font-semibold italic border-t-2 border-[#EADBCE] shrink-0 mt-3">
          {t('transcriptPanel.coursesFooterNote', undefined, locale)}
        </div>
      </div>

      {/* KOLOM KANAN: Status Ketuntasan Tugas & Skripsi */}
      <div className="w-full h-full bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-6 flex flex-col shadow-md overflow-hidden">
        {/* Header Task */}
        <div className="border-b-2 border-[#EADBCE] pb-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 text-[#5C3D28]">
            <GraduationCap size={22} />
            <h4 className="font-black text-base tracking-widest uppercase">
              {t('transcriptPanel.courseworkHeader', undefined, locale)}
            </h4>
          </div>
          <span className="text-xs font-black text-[#6F5643] bg-[#EADBCE] px-2.5 py-1 rounded-md border border-[#D4C3A3]">
            {t('transcriptPanel.completedCount', { done: completedTaskCount, total: totalTaskCount }, locale)}
          </span>
        </div>

        {/* Task List Section: Expands dynamically to fill available height */}
        <div className="flex-1 min-h-0 flex flex-col mt-3.5">
          <div className="flex items-center justify-between mb-2 shrink-0">
            <span className="text-xs font-black text-[#6F5643] block uppercase tracking-wider">
              {t('transcriptPanel.completedTasksTitle', { count: relevantTasks.length }, locale)}
            </span>
            <span className="text-sm text-[#8C6D53] font-bold">
              {t('transcriptPanel.finalProgressGrade', undefined, locale)}
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-1.5 custom-scrollbar flex flex-col">
            {relevantTasks.length === 0 ? (
              <div className="p-8 text-center bg-[#F5EFE6] border border-[#D4C3A3] rounded-xl text-sm text-[#8C6D53] font-semibold">
                {t('transcriptPanel.noTasksCompleted', undefined, locale)}
              </div>
            ) : (
              relevantTasks.map((tItem) => {
                const tLoc = localizeTask(tItem, locale);
                const isCompleted = tItem.status === 'COMPLETED';
                const grade =
                  tItem.finalGrade ??
                  (isCompleted
                    ? 'A'
                    : calcPartialGrade(
                        tItem.progress,
                        tItem.targetProgress,
                        currentRun.courseUnderstanding[tItem.course] ?? 0,
                        tItem.targetUnderstanding
                      ));
                const progressPct = Math.min(
                  100,
                  Math.round((tItem.progress / tItem.targetProgress) * 100)
                );

                return (
                  <div
                    key={tItem.id}
                    className="p-3.5 bg-[#FAF6EE] border border-[#D4C3A3] rounded-xl flex items-center justify-between text-sm shadow-xs hover:border-[#8C6D53] transition-colors shrink-0"
                  >
                    <div className="truncate mr-3 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {isCompleted ? (
                          <CheckCircle
                            size={18}
                            className="text-[#2D6A4F] shrink-0"
                          />
                        ) : (
                          <XCircle
                            size={18}
                            className="text-[#B91C1C] shrink-0"
                          />
                        )}
                        <span className="font-black text-[#3D2614] truncate text-base">
                          {tLoc.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-sm text-[#6F5643] font-semibold">
                        <span>{tCourse(tItem.course, locale)}</span>
                        <span>•</span>
                        <span className="text-[#8C6D53]">{tScale(tItem.scale, locale)}</span>
                      </div>

                      {/* Mini Progress Bar */}
                      <div className="w-full h-2.5 rounded-full bg-[#EADBCE] overflow-hidden border border-[#D4C3A3] mt-2">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isCompleted
                              ? 'bg-[#2D6A4F]'
                              : 'bg-[#FF73FE]'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-sm font-bold text-[#6F5643] block">
                          {tItem.progress}/{tItem.targetProgress}
                        </span>
                        <span className="text-xs text-[#8C6D53] font-black uppercase">
                          {t(isCompleted ? 'transcriptPanel.statusCompleted' : 'transcriptPanel.statusPending', undefined, locale)}
                        </span>
                      </div>
                      <div
                        className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center font-black text-lg shadow-sm ${
                          GRADE_COLOR_MAP[grade] ?? GRADE_COLOR_MAP.E
                        }`}
                      >
                        {grade}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {/* Semester Task Performance Summary Card: Fills and anchors the column naturally */}
            {relevantTasks.length > 0 && (
              <div className="p-4 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] space-y-2.5 mt-auto shrink-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-[#8C6D53]">
                    {t('transcriptPanel.loadSummaryTitle', undefined, locale)}
                  </span>
                  <span className="text-xs font-black px-2 py-0.5 rounded bg-[#EADBCE] border border-[#D4C3A3] text-[#5C3D28]">
                    {t('transcriptPanel.doneDroppedSummary', { done: completedTaskCount, dropped: totalTaskCount - completedTaskCount }, locale)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="p-2.5 rounded-lg bg-[#FAF6EE] border border-[#D4C3A3] flex items-center justify-between">
                    <span className="text-[#6F5643] font-bold">{t('transcriptPanel.completionRatioLabel', undefined, locale)}</span>
                    <strong className="text-[#2D6A4F] font-black">
                      {totalTaskCount > 0 ? Math.round((completedTaskCount / totalTaskCount) * 100) : 0}%
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#FAF6EE] border border-[#D4C3A3] flex items-center justify-between">
                    <span className="text-[#6F5643] font-bold">{t('transcriptPanel.thesisStatusLabel', undefined, locale)}</span>
                    <strong className={hasCompletedTA ? 'text-[#2D6A4F] font-black' : hasClutchTA ? 'text-[#B45309] font-black' : 'text-[#B91C1C] font-black'}>
                      {hasCompletedTA
                        ? t('transcriptPanel.thesisStatusComplete', undefined, locale)
                        : hasClutchTA
                        ? t('transcriptPanel.thesisStatusClutch', undefined, locale)
                        : taTask
                        ? `${taTask.progress}/${taTask.targetProgress}`
                        : t('transcriptPanel.thesisStatusPending', undefined, locale)}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Note */}
        <div className="pt-2.5 text-xs text-[#8C6D53] font-semibold italic border-t-2 border-[#EADBCE] shrink-0 mt-3">
          {t('transcriptPanel.tasksFooterNote', undefined, locale)}
        </div>
      </div>
    </div>
  );
};
