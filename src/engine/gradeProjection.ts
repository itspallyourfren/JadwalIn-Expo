// src/engine/gradeProjection.ts - Real-time Mid-Run Grade & GPA Projection
import { GRADE_POINT_MAP } from '../data/constants';
import type { CourseName, Grade, TaskRunState } from '../data/types';
import { calcPassiveCourseGrade, getProjectedGrade } from './grade';

export interface CourseGradeProjection {
  courseName: CourseName;
  understanding: number;
  projectedGrade: Grade;
  pointsToNextGrade: number | null;
  nextGrade: Grade | null;
  isMaxGrade: boolean;
}

export interface ProjectedGpaRange {
  minGpa: number;
  projectedGpa: number;
  maxGpa: number;
}

// Batas minimum poin pemahaman untuk mencapai tier berikutnya secara deterministik/prediktif
// Disesuaikan dengan rentang GRADE_TABLE di src/engine/grade.ts:
// [0-10: E], [11-25: D/C-], [26-45: C/C+], [46-70: B/B+], [71-90: B+/A-], [91-100: A-/A], [101-119: A-/A], [120: A]
const THRESHOLDS: { minUnd: number; grade: Grade }[] = [
  { minUnd: 11, grade: 'D' },
  { minUnd: 26, grade: 'C' },
  { minUnd: 46, grade: 'B' },
  { minUnd: 71, grade: 'A-' },
  { minUnd: 91, grade: 'A' },
  { minUnd: 120, grade: 'A' },
];

/**
 * Menghitung selisih poin pemahaman untuk naik ke grade berikutnya.
 * Mengembalikan null jika sudah mencapai target pemahaman maksimal / Grade A.
 */
export const getPointsToNextGrade = (
  understanding: number,
  isPassive = false,
  taskCount = 1,
  passiveTargetUnderstanding?: number
): { pointsNeeded: number; nextGrade: Grade } | null => {
  // Matkul pasif tanpa kuliah & tanpa tugas tidak punya ambang pemahaman sendiri (nilainya mengikuti rata-rata matkul aktif)
  if (isPassive && taskCount === 0) {
    return null;
  }

  const isHighCap = Boolean(passiveTargetUnderstanding && passiveTargetUnderstanding > 120);
  const effectiveUnd = isHighCap
    ? Math.min(120, Math.round((Math.max(0, understanding) / passiveTargetUnderstanding!) * 120))
    : isPassive && passiveTargetUnderstanding && passiveTargetUnderstanding > 0
      ? Math.min(120, Math.round((Math.max(0, understanding) / passiveTargetUnderstanding) * 100))
      : Math.max(0, Math.min(120, understanding));

  if (effectiveUnd >= 120) {
    return null; // Sudah di puncak
  }

  // Cari threshold berikutnya yang lebih tinggi dari effectiveUnd
  for (const t of THRESHOLDS) {
    if (t.minUnd > effectiveUnd) {
      const ptsNeeded = isHighCap
        ? Math.max(1, Math.ceil((t.minUnd / 120) * passiveTargetUnderstanding!) - Math.max(0, understanding))
        : t.minUnd - effectiveUnd;
      return {
        pointsNeeded: ptsNeeded,
        nextGrade: t.grade,
      };
    }
  }

  return null;
};

export type MidRunCourseDescriptor = {
  name: CourseName;
  sks: number;
  isPassive?: boolean;
  taskCount?: number;
  targetUnderstanding?: number;
  finalCourseGrade?: Grade;
};

/**
 * Memproyeksikan nilai huruf seluruh mata kuliah (aktif terlebih dahulu, lalu pasif mengikuti rata-rata aktif).
 */
export const resolveMidRunCourseGrades = (
  courses: MidRunCourseDescriptor[],
  courseUnderstanding: Record<CourseName, number>,
  tasks: TaskRunState[] = []
): Record<CourseName, Grade> => {
  const result: Record<CourseName, Grade> = {};
  const activeGrades: Record<CourseName, Grade> = {};

  for (const c of courses) {
    const courseTasks = tasks.filter(
      (t) => t.course === c.name && t.status !== 'QUEUED' && !t.isOptionalTask && !t.isCourseStudyTask
    );
    const tCount = c.taskCount ?? courseTasks.length;
    const isPassiveEmpty = Boolean(c.isPassive && tCount === 0);
    if (isPassiveEmpty) continue;

    const und = courseUnderstanding[c.name] ?? 0;
    const g =
      c.finalCourseGrade ??
      getProjectedGrade(und, Boolean(c.isPassive), Math.max(1, tCount), c.targetUnderstanding ?? courseTasks[0]?.targetUnderstanding);
    result[c.name] = g;
    activeGrades[c.name] = g;
  }

  for (const c of courses) {
    const courseTasks = tasks.filter(
      (t) => t.course === c.name && t.status !== 'QUEUED' && !t.isOptionalTask && !t.isCourseStudyTask
    );
    const tCount = c.taskCount ?? courseTasks.length;
    if (!(c.isPassive && tCount === 0)) continue;

    result[c.name] =
      c.finalCourseGrade ??
      (Object.keys(activeGrades).length > 0 ? calcPassiveCourseGrade(activeGrades) : 'E');
  }

  return result;
};

/**
 * Memproyeksikan rentang IPK berdasarkan kondisi pemahaman matkul saat ini.
 * Matkul pasif tanpa tugas mengikuti proyeksi rata-rata matkul aktif secara real-time.
 */
export const getProjectedGpaRange = (
  courses: MidRunCourseDescriptor[],
  courseUnderstanding: Record<CourseName, number>,
  tasks: TaskRunState[] = [],
  competitionIpkBonus: number = 0
): ProjectedGpaRange => {
  if (!courses || courses.length === 0) {
    return { minGpa: 0, projectedGpa: 0, maxGpa: 4.0 };
  }

  const gradeByCourse = resolveMidRunCourseGrades(courses, courseUnderstanding, tasks);

  let totalSks = 0;
  let totalProjectedWeightedPts = 0;
  let totalMinWeightedPts = 0;
  let totalMaxWeightedPts = 0;

  let activeWeightedPts = 0;
  let activeMinWeightedPts = 0;
  let activeMaxWeightedPts = 0;
  let activeSks = 0;
  const passiveCoursesList: { name: CourseName; sks: number }[] = [];

  for (const c of courses) {
    const sks = c.sks || 3;
    totalSks += sks;
    const courseTasks = tasks.filter(
      (t) => t.course === c.name && t.status !== 'QUEUED' && !t.isOptionalTask && !t.isCourseStudyTask
    );
    const tCount = c.taskCount ?? courseTasks.length;
    if (c.isPassive && tCount === 0) {
      passiveCoursesList.push({ name: c.name, sks });
      continue;
    }

    const und = courseUnderstanding[c.name] ?? 0;
    const highCap = c.targetUnderstanding && c.targetUnderstanding > 120 ? c.targetUnderstanding : 120;
    const projGrade = gradeByCourse[c.name] ?? 'E';
    const projectedPoint = GRADE_POINT_MAP[projGrade] ?? 0;
    const minPoint = Math.max(0, projectedPoint - (und >= highCap ? 0 : 0.35));
    const maxPoint = Math.min(4.0, projectedPoint + (und >= highCap ? 0 : 0.35));

    totalProjectedWeightedPts += projectedPoint * sks;
    totalMinWeightedPts += minPoint * sks;
    totalMaxWeightedPts += maxPoint * sks;

    activeWeightedPts += projectedPoint * sks;
    activeMinWeightedPts += minPoint * sks;
    activeMaxWeightedPts += maxPoint * sks;
    activeSks += sks;
  }

  for (const pc of passiveCoursesList) {
    const passiveGrade = gradeByCourse[pc.name] ?? 'E';
    const passivePoint = GRADE_POINT_MAP[passiveGrade] ?? 0;
    const avgMin = activeSks > 0 ? activeMinWeightedPts / activeSks : passivePoint;
    const avgMax = activeSks > 0 ? activeMaxWeightedPts / activeSks : passivePoint;
    totalProjectedWeightedPts += passivePoint * pc.sks;
    totalMinWeightedPts += avgMin * pc.sks;
    totalMaxWeightedPts += avgMax * pc.sks;
  }

  const bonus = Math.max(0, competitionIpkBonus);
  const projectedGpa =
    totalSks > 0 ? Math.min(4.0, Number(((totalProjectedWeightedPts / totalSks) + bonus).toFixed(2))) : 0;
  const minGpa =
    totalSks > 0 ? Math.min(4.0, Number(((totalMinWeightedPts / totalSks) + bonus).toFixed(2))) : 0;
  const maxGpa =
    totalSks > 0 ? Math.min(4.0, Number(((totalMaxWeightedPts / totalSks) + bonus).toFixed(2))) : 4.0;

  return {
    minGpa: Math.min(minGpa, projectedGpa),
    projectedGpa,
    maxGpa: Math.max(maxGpa, projectedGpa),
  };
};
