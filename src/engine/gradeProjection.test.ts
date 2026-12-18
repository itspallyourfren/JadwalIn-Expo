// src/engine/gradeProjection.test.ts
import { describe, it, expect } from 'vitest';
import { getPointsToNextGrade, getProjectedGpaRange, resolveMidRunCourseGrades } from './gradeProjection';

describe('Mid-Run Grade & GPA Projection Engine', () => {
  it('calculates points to next grade correctly', () => {
    // 0 pemahaman butuh 11 poin untuk D
    const p1 = getPointsToNextGrade(0);
    expect(p1).toEqual({ pointsNeeded: 11, nextGrade: 'D' });

    // 15 pemahaman butuh 11 poin lagi untuk mencapai 26 (C)
    const p2 = getPointsToNextGrade(15);
    expect(p2).toEqual({ pointsNeeded: 11, nextGrade: 'C' });

    // 50 pemahaman butuh 21 poin lagi untuk mencapai 71 (A-)
    const p3 = getPointsToNextGrade(50);
    expect(p3).toEqual({ pointsNeeded: 21, nextGrade: 'A-' });

    // 85 pemahaman butuh 6 poin lagi untuk mencapai 91 (A)
    const p4 = getPointsToNextGrade(85);
    expect(p4).toEqual({ pointsNeeded: 6, nextGrade: 'A' });

    // 120 pemahaman sudah mentok
    const p5 = getPointsToNextGrade(120);
    expect(p5).toBeNull();
  });

  it('calculates projected GPA range properly across courses', () => {
    const courses = [
      { name: 'Matkul A', sks: 3 },
      { name: 'Matkul B', sks: 3 },
    ];
    const und = { 'Matkul A': 120, 'Matkul B': 120 };
    const range = getProjectedGpaRange(courses, und, []);

    expect(range.projectedGpa).toBe(4.0);
    expect(range.minGpa).toBe(4.0);
    expect(range.maxGpa).toBe(4.0);
  });

  it('handles low understanding correctly with estimated ranges', () => {
    const courses = [
      { name: 'Matkul X', sks: 4 },
      { name: 'Matkul Y', sks: 2 },
    ];
    const und = { 'Matkul X': 0, 'Matkul Y': 0 };
    const range = getProjectedGpaRange(courses, und, []);

    expect(range.projectedGpa).toBe(0.0);
    expect(range.minGpa).toBe(0.0);
    expect(range.maxGpa).toBeGreaterThanOrEqual(0.0);
  });

  it('derives passive course projected grade from active courses average and includes competition IPK bonus', () => {
    const courses = [
      { name: 'Matkul Aktif 1', sks: 3, isPassive: false, taskCount: 2 },
      { name: 'Matkul Aktif 2', sks: 3, isPassive: false, taskCount: 2 },
      { name: 'Matkul Pasif', sks: 2, isPassive: true, taskCount: 0 },
    ];
    // Both active courses at 0 understanding -> 'E' (0.0); passive must also be 'E', NOT hardcoded 'A-'!
    const zeroMap = resolveMidRunCourseGrades(courses, { 'Matkul Aktif 1': 0, 'Matkul Aktif 2': 0, 'Matkul Pasif': 0 });
    expect(zeroMap['Matkul Pasif']).toBe('E');
    expect(getPointsToNextGrade(0, true, 0)).toBeNull();

    const zeroRange = getProjectedGpaRange(courses, { 'Matkul Aktif 1': 0, 'Matkul Aktif 2': 0 }, []);
    expect(zeroRange.projectedGpa).toBe(0.0);

    // Active 1 at 120 ('A' = 4.0) & Active 2 at 59 ('B+' = 3.3 via split band 59-70) -> avg 3.65 -> 'A-' for Passive
    const mixedUnd = { 'Matkul Aktif 1': 120, 'Matkul Aktif 2': 59 };
    const mixedMap = resolveMidRunCourseGrades(courses, mixedUnd);
    expect(mixedMap['Matkul Aktif 1']).toBe('A');
    expect(mixedMap['Matkul Aktif 2']).toBe('B+');
    expect(resolveMidRunCourseGrades(courses, { 'Matkul Aktif 1': 120, 'Matkul Aktif 2': 46 })['Matkul Aktif 2']).toBe('B');
    expect(mixedMap['Matkul Pasif']).toBe('A-');

    const baseRange = getProjectedGpaRange(courses, mixedUnd, []);
    const boostedRange = getProjectedGpaRange(courses, mixedUnd, [], 0.15);
    expect(boostedRange.projectedGpa).toBeCloseTo(Math.min(4.0, baseRange.projectedGpa + 0.15), 2);
  });
});
