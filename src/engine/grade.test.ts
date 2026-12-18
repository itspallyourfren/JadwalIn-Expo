import { describe, expect, it } from 'vitest'
import type { TaskRunState } from '../data/types'
import {
  calcFinalScore,
  calcGpa,
  calcPartialGrade,
  evaluateCourseGradesAndGpa,
  getProjectedGrade,
  pointsToGrade,
  reconcileArchiveRunScore,
  rollGrade,
} from './grade'
import { createRng } from './rng'

describe('grade engine', () => {
  it('rollGrade returns E for very low understanding (0-10)', () => {
    const rng = createRng(1)
    const grade = rollGrade(5, false, 5, 2, rng)
    expect(grade).toBe('E')
  })

  it('rollGrade returns A or A- for mastery understanding (101-119), and strictly A for 120%', () => {
    const rng = createRng(42)
    for (let i = 0; i < 20; i++) {
      const grade = rollGrade(110, false, 5, 2, rng)
      expect(['A', 'A-']).toContain(grade)
    }
    // 120% understanding: fix nilai A
    for (let i = 0; i < 20; i++) {
      const grade120 = rollGrade(120, false, 5, 2, rng)
      expect(grade120).toBe('A')
    }
  })

  it('rollGrade applies clutch submit penalty (-1 tier / 2 steps)', () => {
    // If rng gives A (index 0) from 110 understanding, clutch downgrades to B+ (index 2)
    const mockRng = () => 0.99 // sample A, no stress penalty
    const gradeNormal = rollGrade(110, false, 5, 2, mockRng)
    const gradeClutch = rollGrade(110, true, 5, 2, mockRng)
    expect(gradeNormal).toBe('A')
    expect(gradeClutch).toBe('B+')
  })

  it('calcGpa computes weighted average by course SKS', () => {
    const tasks: Partial<TaskRunState>[] = [
      { course: 'Algoritma', status: 'COMPLETED', finalGrade: 'A' },  // 4.0 * 3 = 12.0
      { course: 'Basis Data', status: 'COMPLETED', finalGrade: 'B+' }, // 3.3 * 3 = 9.9
      { course: 'Pancasila', status: 'EXPIRED', finalGrade: undefined }, // 0.0 * 2 = 0.0
    ]
    const sksMap = { 'Algoritma': 3, 'Basis Data': 3, 'Pancasila': 2 }
    // Total weighted: 21.9 / 8 = 2.7375 -> 2.74
    const gpa = calcGpa(tasks as TaskRunState[], sksMap)
    expect(gpa).toBe(2.74)
  })

  it('calcFinalScore applies victory bonus and crisis penalties', () => {
    const tasks: Partial<TaskRunState>[] = [
      { status: 'COMPLETED', progress: 100 },
      { status: 'COMPLETED', progress: 80 },
    ]
    const scoreVictory = calcFinalScore(
      3.5,
      tasks as TaskRunState[],
      { 'Matkul A': 50 },
      8, // joy
      2, // stress
      1, // remaining cycle
      false, // not clutch
      true // victory
    )
    expect(scoreVictory).toBeGreaterThan(0)
  })

  it('calcGpa correctly evaluates multiple chunked tasks in the same course without multiplying SKS', () => {
    const tasks: Partial<TaskRunState>[] = [
      { course: 'Algoritma', status: 'COMPLETED', finalGrade: 'A' }, // 4.0
      { course: 'Algoritma', status: 'COMPLETED', finalGrade: 'B' }, // 3.0
      // Algoritma avg pts: (4.0 + 3.0) / 2 = 3.5. Course SKS: 4 -> weighted: 14.0
      { course: 'Basis Data', status: 'COMPLETED', finalGrade: 'A' }, // 4.0 * 2 = 8.0
    ]
    const sksMap = { 'Algoritma': 4, 'Basis Data': 2 }
    // Total SKS: 6. Total weighted: 22.0 / 6 = 3.666... -> 3.67
    const gpa = calcGpa(tasks as TaskRunState[], sksMap)
    expect(gpa).toBe(3.67)
  })

  it('calcGpa factors in lecture courseUnderstanding to prevent unfair 0.0 collapse on attended courses with expired tasks', () => {
    const tasks: Partial<TaskRunState>[] = [
      { course: 'Algoritma', status: 'COMPLETED', finalGrade: 'A' },
      { course: 'Basis Data', status: 'COMPLETED', finalGrade: 'A' },
      { course: 'Riset', status: 'COMPLETED', finalGrade: 'A' },
      { course: 'PR Krisis', status: 'COMPLETED', finalGrade: 'C+' },
      { course: 'Etika Pers', status: 'EXPIRED', finalGrade: undefined },
      { course: 'Hukum', status: 'EXPIRED', finalGrade: undefined },
    ]
    const sksMap = {
      'Algoritma': 3,
      'Basis Data': 3,
      'Riset': 4,
      'PR Krisis': 3,
      'Etika Pers': 3,
      'Hukum': 3,
    }
    const understandingMap = {
      'Algoritma': 85,
      'Basis Data': 75,
      'Riset': 90,
      'PR Krisis': 50,
      'Etika Pers': 45,
      'Hukum': 40,
    }
    const gpa = calcGpa(tasks as TaskRunState[], sksMap, understandingMap)
    expect(gpa).toBeGreaterThanOrEqual(3.0)
  })

  describe('calcPartialGrade (toleransi tugas tidak tuntas / gagal)', () => {
    it('returns E if progress is < 20% even if understanding is high', () => {
      // "E tuh berarti emang ga diapa apain atau cuman dikit banget. tapi ini fokus utama liat di progres ya"
      expect(calcPartialGrade(0, 100, 100, 100)).toBe('E')
      expect(calcPartialGrade(15, 100, 100, 100)).toBe('E')
      expect(calcPartialGrade(19, 100, 50, 50)).toBe('E')
    })

    it('returns D for progress around 20% - 49%', () => {
      expect(calcPartialGrade(25, 100, 10, 50)).toBe('D')
      expect(calcPartialGrade(40, 100, 30, 50)).toBe('D')
    })

    it('returns C- for progress around 50% - 74%', () => {
      expect(calcPartialGrade(55, 100, 40, 50)).toBe('C-')
      expect(calcPartialGrade(70, 100, 50, 50)).toBe('C-')
    })

    it('returns C for high progress (>= 75%) and caps at C', () => {
      // "cuman nilai max dari mekanik sistem ini cuman hingga nilai C aja"
      expect(calcPartialGrade(80, 100, 60, 50)).toBe('C')
      expect(calcPartialGrade(95, 100, 100, 100)).toBe('C')
      expect(calcPartialGrade(100, 100, 100, 100)).toBe('C')
    })
  })

  it('calcGpa computes realistic GPA incorporating partial and failed tasks', () => {
    // Matkul A (3 SKS): 1 task completed A (4.0) -> 12.0
    // Matkul B (3 SKS): 1 task uncompleted with 80% progress -> C (2.0) -> 6.0
    // Matkul C (2 SKS): 1 task uncompleted with 10% progress -> E (0.0) -> 0.0
    // Total SKS: 8. Total weighted: 12 + 6 + 0 = 18.
    // GPA = 18 / 8 = 2.25
    const tasks: Partial<TaskRunState>[] = [
      { course: 'Matkul A', status: 'COMPLETED', finalGrade: 'A' },
      { course: 'Matkul B', status: 'EXPIRED', progress: 80, targetProgress: 100, finalGrade: 'C' },
      { course: 'Matkul C', status: 'DROPPED', progress: 10, targetProgress: 100, finalGrade: 'E' },
    ]
    const sksMap = { 'Matkul A': 3, 'Matkul B': 3, 'Matkul C': 2 }
    const gpa = calcGpa(tasks as TaskRunState[], sksMap)
    expect(gpa).toBe(2.25)
  })

  describe('interpolated gpa & task average evaluation', () => {
    it('sets course grade equal to single task grade when course has exactly 1 task', () => {
      const tasks: Partial<TaskRunState>[] = [
        { course: 'Algoritma', status: 'COMPLETED', finalGrade: 'B+' },
      ]
      const sksMap = { 'Algoritma': 3 }
      const res = evaluateCourseGradesAndGpa(tasks as TaskRunState[], sksMap)
      expect(res.courseGrades['Algoritma']).toBe('B+')
      expect(res.gpa).toBe(3.3)
    })

    it('averages task grades when course has multiple tasks', () => {
      const tasks: Partial<TaskRunState>[] = [
        { course: 'Algoritma', status: 'COMPLETED', finalGrade: 'A' }, // 4.0
        { course: 'Algoritma', status: 'COMPLETED', finalGrade: 'B' }, // 3.0
      ]
      // Average: 3.5 -> pointsToGrade(3.5) = 'A-' (3.7) or according to point threshold
      const sksMap = { 'Algoritma': 4 }
      const res = evaluateCourseGradesAndGpa(tasks as TaskRunState[], sksMap)
      expect(res.courseGrades['Algoritma']).toBe('A-')
    })

    it('interpolates empty passive courses within min and max grade range of other courses', () => {
      const tasks: Partial<TaskRunState>[] = [
        { course: 'Desain Identitas Visual', status: 'COMPLETED', finalGrade: 'A' }, // 4 SKS, A
        { course: 'Tipografi Aplikatif', status: 'COMPLETED', finalGrade: 'B-' }, // 3 SKS, B-
      ]
      const sksMap = {
        'Desain Identitas Visual': 4,
        'Tipografi Aplikatif': 3,
        'Sejarah Seni Rupa Modern': 4, // Empty passive course
      }
      const passiveCourses = ['Sejarah Seni Rupa Modern']
      const rng = createRng(123)
      const res = evaluateCourseGradesAndGpa(tasks as TaskRunState[], sksMap, {}, passiveCourses, rng)
      // Candidates are: ['A', 'A-', 'B+', 'B', 'B-']
      const emptyGrade = res.courseGrades['Sejarah Seni Rupa Modern']
      expect(['A', 'A-', 'B+', 'B', 'B-']).toContain(emptyGrade)
      expect(res.gpa).toBeGreaterThanOrEqual(2.7)
      expect(res.gpa).toBeLessThanOrEqual(4.0)
    })

    it('guarantees 100% A for empty passive courses when all other evaluated courses are A', () => {
      const tasks: Partial<TaskRunState>[] = [
        { course: 'Desain Identitas Visual', status: 'COMPLETED', finalGrade: 'A' },
        { course: 'Tipografi Aplikatif', status: 'COMPLETED', finalGrade: 'A' },
      ]
      const sksMap = {
        'Desain Identitas Visual': 4,
        'Tipografi Aplikatif': 3,
        'Sejarah Seni Rupa Modern': 4,
        'Fotografi Komersial': 3,
      }
      const passiveCourses = ['Sejarah Seni Rupa Modern', 'Fotografi Komersial']
      const rng = createRng(999)
      const res = evaluateCourseGradesAndGpa(tasks as TaskRunState[], sksMap, {}, passiveCourses, rng)
      expect(res.courseGrades['Sejarah Seni Rupa Modern']).toBe('A')
      expect(res.courseGrades['Fotografi Komersial']).toBe('A')
      expect(res.gpa).toBe(4.0)
    })

    it('scales understanding proportionally in rollGrade when passiveTargetUnderstanding is provided', () => {
      const rng = createRng(42)
      for (let i = 0; i < 10; i++) {
        const grade = rollGrade(40, false, 5, 2, rng, 40)
        expect(['A', 'A-']).toContain(grade)
      }
    })

    it('getProjectedGrade provides estimation during active gameplay', () => {
      expect(getProjectedGrade(0, true, 0)).toBe('A-')
      expect(getProjectedGrade(0, true, 0, undefined, { A: 'C', B: 'D' })).toBe('C-')
      expect(getProjectedGrade(0, false, 0)).toBe('E')
      expect(getProjectedGrade(75, false, 1)).toBe('A-')
      expect(getProjectedGrade(85, false, 1)).toBe('A')
    })

    it('rollGrade clips understanding above 120 (Rendra 200) and calcFinalScore awards normalized OVERCAP_SCORE_PER_10 bonus', () => {
      const rng = createRng(77)
      expect(rollGrade(200, false, 5, 2, rng)).toBe('A')
      const scoreAt100 = calcFinalScore(3.8, [], { Hukum: 100 }, 6, 2, 0, false, true, 0, 0, 'CHR-09')
      const scoreAt200 = calcFinalScore(3.8, [], { Hukum: 200 }, 6, 2, 0, false, true, 0, 0, 'CHR-09')
      // Normalized to 4 canonical courses: 100->120 canonical = +80 understanding (+400) + 8*50 overcap (+400) = +800 raw * 1.25 = +1000
      expect(scoreAt200 - scoreAt100).toBe(1000)
    })

    it('normalizes calcFinalScore fairly across Regular and Expert characters regardless of task count, targetProgress volume, or course cap', () => {
      // Raden (CHR-01): 4 courses @ 120 cap, 10 tasks with 740 total progress
      const radenTasks = [
        { characterId: 'CHR-01', course: 'M1', status: 'COMPLETED', progress: 740, targetProgress: 740 },
      ] as TaskRunState[]
      const radenScore = calcFinalScore(
        4.0,
        radenTasks,
        { M1: 120, M2: 120, M3: 120, M4: 120 },
        10,
        0,
        0,
        false,
        true,
        0,
        0,
        'CHR-01'
      )

      // Seruni (CHR-13): 6 courses (TA @ 250 cap), 8 tasks with 449 total progress
      const seruniTasks = [
        {
          characterId: 'CHR-13',
          course: 'Komposisi & Orkestrasi Modern',
          status: 'COMPLETED',
          progress: 449,
          targetProgress: 449,
          targetUnderstanding: 250,
        },
      ] as TaskRunState[]
      const seruniScore = calcFinalScore(
        4.0,
        seruniTasks,
        {
          'Komposisi & Orkestrasi Modern': 250,
          M2: 120,
          M3: 120,
          M4: 120,
        },
        10,
        0,
        0,
        false,
        true,
        0,
        0,
        'CHR-13'
      )

      // Mahika (CHR-08): 3 active courses @ 120 cap, 19 tasks with 1472 total progress
      const mahikaTasks = [
        { characterId: 'CHR-08', course: 'K1', status: 'COMPLETED', progress: 1472, targetProgress: 1472 },
      ] as TaskRunState[]
      const mahikaScore = calcFinalScore(
        4.0,
        mahikaTasks,
        { K1: 120, K2: 120, K3: 120 },
        10,
        0,
        0,
        false,
        true,
        0,
        0,
        'CHR-08'
      )

      // Senja (CHR-14): 26 tasks with 1738 total progress, TA course @ 300 cap
      const senjaTasks = [
        {
          characterId: 'CHR-14',
          course: 'Sinematografi & Tata Kamera Analog',
          status: 'COMPLETED',
          progress: 1738,
          targetProgress: 1738,
          targetUnderstanding: 300,
        },
      ] as TaskRunState[]
      const senjaScore = calcFinalScore(
        4.0,
        senjaTasks,
        {
          'Sinematografi & Tata Kamera Analog': 300,
          S2: 120,
          S3: 120,
          S4: 120,
        },
        10,
        0,
        0,
        false,
        true,
        0,
        0,
        'CHR-14'
      )

      expect(radenScore).toBe(19125)
      expect(seruniScore).toBe(19125)
      expect(mahikaScore).toBe(19125)
      expect(senjaScore).toBe(19125)

      // Reconciles legacy inflated archive scores & 850 early bonus down to fair normalized scale
      const reconciled = reconcileArchiveRunScore({
        runId: 'RUN-LEGACY',
        characterId: 'CHR-14',
        endingId: 'END_01',
        finalGpa: 4.0,
        finalScore: 39999,
        finalJoy: 10,
        finalStress: 0,
        completedTasksCount: 26,
        date: '17/11/2026',
        isVictory: true,
        earlyCompletionBonusPoints: 850 * 4,
        activeTasks: senjaTasks,
        courseUnderstanding: {
          'Sinematografi & Tata Kamera Analog': 300,
          S2: 120,
          S3: 120,
          S4: 120,
        },
      })
      expect(reconciled.earlyCompletionBonusPoints).toBe(250 * 4)
      expect(reconciled.finalScore).toBe(Math.round(19125 + 250 * 4 * 1.25))
    })

    it('calcFinalScore awards +500 bonus per completed Closing Study task and +250 per completed Optional task (pre-victory multiplier)', () => {
      const score0 = calcFinalScore(3.8, [], {}, 6, 2, 0, false, true, 0, 0)
      const score2 = calcFinalScore(3.8, [], {}, 6, 2, 0, false, true, 0, 2)
      expect(score2 - score0).toBe(Math.round(2 * 500 * 1.25))

      const scoreOpt = calcFinalScore(3.8, [], {}, 6, 2, 0, false, true, 0, 0, 'CHR-01', 2)
      expect(scoreOpt - score0).toBe(Math.round(2 * 250 * 1.25))
    })

    it('pointsToGrade maps points correctly across hierarchy boundaries', () => {
      expect(pointsToGrade(4.0)).toBe('A')
      expect(pointsToGrade(3.85)).toBe('A')
      expect(pointsToGrade(3.7)).toBe('A-')
      expect(pointsToGrade(3.3)).toBe('B+')
      expect(pointsToGrade(3.0)).toBe('B')
      expect(pointsToGrade(2.7)).toBe('B-')
      expect(pointsToGrade(2.0)).toBe('C')
      expect(pointsToGrade(1.0)).toBe('D')
      expect(pointsToGrade(0.0)).toBe('E')
    })
  })
})


