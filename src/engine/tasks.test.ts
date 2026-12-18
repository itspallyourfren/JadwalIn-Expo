// src/engine/tasks.test.ts - Unit & Store Integration Tests for Sistem Tugas V2, Tugas Opsional Universal, & Fase Penutup
import { describe, expect, it, beforeEach } from 'vitest'
import { createRng } from './rng'
import {
  rollMandatoryTaskAppearance,
  processMandatoryTaskRolls,
  checkAllMandatoryTasksCompleted,
  splashResearchReward,
  rollOptionalTaskOffer,
  advanceOptionalCompetitionTier,
  calcRemainingPhasesUntilEnd,
  getActiveCoursesForCharacter,
  resolveEarlyCompletion,
  createClosingStudyTasks,
} from './tasks'
import { calcPassiveCourseGrade, evaluateCourseGradesAndGpa, calcFinalScore } from './grade'
import { calcMentalBurden } from './formula'
import { calcEffectiveCardStats } from './techniqueStats'
import { rollRandomRest } from './rest'
import { getClosingPhaseCard, isClosingPhaseCard } from '../data/closingPhaseCards'
import {
  EARLY_COMPLETION_PHASE_BONUS,
  EARLY_COMPLETION_UNDERSTANDING_PER_PHASE,
  HOMECOMING_SKIP_CYCLES,
} from '../data/constants'
import tugasJson from '../data/tugas_karakter.json'
import jadwalJson from '../data/jadwal_kuliah.json'
import { useGameStore } from '../store/useGameStore'
import { sanitizePinsAndSelected } from '../store/gameActionsHelper'
import type { ActiveRunState, RawTaskData, TaskRunState, TechniqueData } from '../data/types'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { OptionalTaskArrivalModal } from '../components/OptionalTaskArrivalModal'
import { EndgameChoiceModal } from '../components/EndgameChoiceModal'
import { PinnedTasksDocket } from '../components/PinnedTasksDocket'
import { ArchiveRunDetailModal } from '../components/ArchiveRunDetailModal'
import { formatActionLogTitle, formatActionLogDescription, localizeTask, tCourse, tOptionalCategory, tCompetitionTier, t } from './i18n'
import { AcademicSidebar } from '../screens/AcademicSidebar'
import teknikJson from '../data/teknik.json'

const makeMandatoryTask = (overrides: Partial<TaskRunState> = {}): TaskRunState => ({
  id: 'TSK-0101',
  characterId: 'CHR-01',
  course: 'Komunikasi Massa',
  courseId: 'Komunikasi Massa',
  name: 'Review Jurnal',
  scale: 'Kecil',
  targetUnderstanding: 20,
  targetProgress: 30,
  progress: 0,
  lifespanBabak: 16,
  remainingBabak: 16,
  status: 'ACTIVE',
  spawnRange: { minCycle: 1, maxCycle: 4 },
  probability: 'Pasti',
  appearanceWindow: {
    startCycle: 1,
    endCycle: 3,
    endPhase: 'Malam',
    appearChance: 0.35,
  },
  ...overrides,
})

describe('Sistem Tugas V2: Sinkronisasi Matkul Aktif/Pasif & Window Kemunculan', () => {
  it('ensures every mandatory task in tugas_karakter.json belongs to an active course (totalActiveSessions > 0)', () => {
    const activeCoursesByChar = new Map<string, Set<string>>()
    for (const j of jadwalJson as Array<{
      characterId: string
      course: string
      totalActiveSessions?: number
      sessionType?: string
    }>) {
      if ((j.totalActiveSessions ?? 0) > 0 || j.sessionType?.includes('Playable')) {
        if (!activeCoursesByChar.has(j.characterId)) {
          activeCoursesByChar.set(j.characterId, new Set())
        }
        activeCoursesByChar.get(j.characterId)!.add(j.course)
      }
    }

    const rawTasks = tugasJson as RawTaskData[]
    for (const task of rawTasks) {
      const charActive = activeCoursesByChar.get(task.characterId)
      expect(charActive?.has(task.course)).toBe(true)
      expect(task.appearanceWindow).toBeDefined()
    }
  })

  it('derives passive course grade from the average of active course grades and prevents SKS duplication', () => {
    const t1 = makeMandatoryTask({ id: 'TSK-0101', course: 'Komunikasi Massa', status: 'COMPLETED', finalGrade: 'A' })
    const t2 = makeMandatoryTask({ id: 'TSK-0102', course: 'Metode Riset', status: 'COMPLETED', finalGrade: 'B' })
    const optTask = makeMandatoryTask({
      id: 'TSK-OPT-ORG',
      course: 'Kegiatan Mahasiswa',
      name: 'Panitia Seminar Kampus',
      status: 'COMPLETED',
      isOptionalTask: true,
      optionalCategory: 'Organisasi',
    })
    const studyTask = makeMandatoryTask({
      id: 'TSK-STUDY-1',
      course: 'Komunikasi Massa',
      name: 'Lanjut Mempelajari Komunikasi Massa',
      status: 'ACTIVE',
      isCourseStudyTask: true,
    })

    const res = evaluateCourseGradesAndGpa(
      [t1, t2, optTask, studyTask],
      { 'Komunikasi Massa': 3, 'Metode Riset': 3, 'Matkul Pasif': 2 },
      { 'Komunikasi Massa': 70, 'Metode Riset': 60, 'Matkul Pasif': 0 },
      ['Matkul Pasif'],
      createRng(42),
      0.1
    )

    expect(res.courseGrades['Komunikasi Massa']).toBe('A')
    expect(res.courseGrades['Metode Riset']).toBe('B')
    // Average of A (4.0) and B (3.0) = 3.5 -> A-
    expect(res.courseGrades['Matkul Pasif']).toBe(
      calcPassiveCourseGrade({ 'Komunikasi Massa': 'A', 'Metode Riset': 'B' })
    )
    expect(res.courseGrades['Kegiatan Mahasiswa']).toBeUndefined()
    // Base GPA ~ (4*3 + 3*3 + 3.7*2)/8 = 3.55 + 0.10 bonus = 3.65
    expect(res.gpa).toBeCloseTo(3.65, 2)
  })

  it('enforces soft cap 4 for random rolls while allowing guaranteed beat tasks through', () => {
    const activeOnes = [1, 2, 3, 4].map((i) =>
      makeMandatoryTask({ id: `TSK-010${i}` as TaskRunState['id'], status: 'ACTIVE' })
    )
    const nonGuaranteedQueued = makeMandatoryTask({
      id: 'TSK-0105',
      status: 'QUEUED',
      appearanceWindow: { startCycle: 1, endCycle: 6, endPhase: 'Malam', appearChance: 1.0 },
    })
    const guaranteedQueued = makeMandatoryTask({
      id: 'TSK-0106',
      status: 'QUEUED',
      appearanceWindow: { startCycle: 1, endCycle: 3, endPhase: 'Siang', appearChance: 0.25 },
    })

    const res = processMandatoryTaskRolls(
      [...activeOnes, nonGuaranteedQueued, guaranteedQueued],
      3,
      'Siang',
      createRng(1)
    )
    expect(res.newlyAppeared.map((t) => t.id)).toEqual(['TSK-0106'])
    expect(res.guaranteedIds).toEqual(['TSK-0106'])
    expect(res.stillPending.map((t) => t.id)).toEqual(['TSK-0105'])
  })

  it('freezes non-guaranteed mandatory rolls from cycle 14 onwards', () => {
    const res = rollMandatoryTaskAppearance(
      {
        scale: 'Sedang',
        probability: 'Tinggi',
        spawnRange: { minCycle: 10, maxCycle: 16 },
        appearanceWindow: { startCycle: 10, endCycle: 16, endPhase: 'Malam', appearChance: 1.0 },
      },
      14,
      'Pagi',
      () => 0.0
    )
    expect(res).toEqual({ shouldAppear: false, isGuaranteed: false })
  })

  it('excludes optional tasks and closing study tasks from calcMentalBurden', () => {
    const active = [
      makeMandatoryTask({ scale: 'Kecil' }), // burden 1
      makeMandatoryTask({
        id: 'TSK-OPT-1',
        scale: 'Sedang',
        isOptionalTask: true,
        optionalCategory: 'Organisasi',
      }),
      makeMandatoryTask({
        id: 'TSK-STUDY-1',
        scale: 'Kecil',
        isCourseStudyTask: true,
      }),
    ]
    expect(calcMentalBurden(active)).toBe(1)
  })
})

describe('Tugas Opsional Universal (Organisasi, Penelitian, Perlombaan)', () => {
  it('splashes Penelitian rewards (+20 Understanding & +15 Progress) across active mandatory tasks and wastes 0 when empty', () => {
    const t1 = makeMandatoryTask({ id: 'TSK-0101', status: 'ACTIVE' })
    const t2 = makeMandatoryTask({ id: 'TSK-0102', status: 'ACTIVE' })
    const splash = splashResearchReward([t1, t2], 20, 15, createRng(7))

    const sumUnd = Object.values(splash).reduce((acc, s) => acc + s.understanding, 0)
    const sumProg = Object.values(splash).reduce((acc, s) => acc + s.progress, 0)
    expect(sumUnd).toBe(20)
    expect(sumProg).toBe(15)

    const emptySplash = splashResearchReward([], 20, 15, createRng(7))
    expect(emptySplash).toEqual({})
  })

  it('advances Perlombaan through 5 tiers cleanly and respects minCycle/max-2 cap on offers', () => {
    const offer = rollOptionalTaskOffer(5, [], [], false, false, () => 0.0)
    expect(offer).not.toBeNull()
    expect(rollOptionalTaskOffer(1, [], [], false, false, () => 0.0)).toBeNull()
    expect(rollOptionalTaskOffer(5, [], [], true, false, () => 0.0)).toBeNull()

    const comp = advanceOptionalCompetitionTier({
      id: 'TSK-OPT-LOMBA',
      definitionId: 'OPT_LOMBA_ESSAY',
      category: 'Perlombaan',
      name: 'Lomba Esai Nasional',
      description: 'Menulis esai ilmiah.',
      status: 'ACTIVE',
      progress: 50,
      targetProgress: 50,
      understanding: 25,
      targetUnderstanding: 25,
      currentTier: 'Universitas',
      completedTiers: ['Universitas'],
      ipaBoostAccumulated: 0.03,
      remainingBabak: 5,
      lifespanBabak: 16,
    })
    expect(comp?.currentTier).toBe('Kota')
    expect(comp?.targetProgress).toBe(55)
    expect(comp?.targetUnderstanding).toBe(35)
  })

  it('applies Organisasi joy/stress, Perlombaan exclusive understanding + IPK bonus, and failure stress via store actions', () => {
    useGameStore.getState().initRun('CHR-01', 999)
    const run = useGameStore.getState().currentRun!

    // 1. Organisasi turn-in: Joy +2, Stress -2
    const orgTask = makeMandatoryTask({
      id: 'TSK-OPT-ORG',
      course: 'Kegiatan Mahasiswa',
      name: 'Panitia Expo Kampus',
      status: 'ACTIVE',
      progress: 40,
      targetProgress: 40,
      targetUnderstanding: 0,
      isOptionalTask: true,
      optionalCategory: 'Organisasi',
    })
    useGameStore.setState({
      currentRun: {
        ...run,
        stats: { energy: 8, joy: 4, stress: 5 },
        activeTasks: [...run.activeTasks, orgTask],
        activeOptionalTasks: [
          {
            id: orgTask.id,
            definitionId: 'OPT_ORG_EVENT',
            category: 'Organisasi',
            name: orgTask.name,
            description: 'Organisasi',
            status: 'ACTIVE',
            progress: 40,
            targetProgress: 40,
            remainingBabak: 12,
            lifespanBabak: 12,
          },
        ],
      },
    })
    useGameStore.getState().turnInTask('TSK-OPT-ORG')
    const afterOrg = useGameStore.getState().currentRun!
    expect(afterOrg.stats.joy).toBe(6)
    expect(afterOrg.stats.stress).toBe(3)

    // 2. Drop incomplete Perlombaan -> Stres +1 permanent for 8 phases condition + no IPK gain
    const compTask = makeMandatoryTask({
      id: 'TSK-OPT-COMP',
      course: 'Kegiatan Mahasiswa',
      name: 'Kompetisi Debat',
      status: 'ACTIVE',
      progress: 10,
      targetProgress: 50,
      optionalUnderstanding: 5,
      targetUnderstanding: 25,
      isOptionalTask: true,
      optionalCategory: 'Perlombaan',
      currentTier: 'Universitas',
    })
    useGameStore.setState({
      currentRun: {
        ...useGameStore.getState().currentRun!,
        activeTasks: [...useGameStore.getState().currentRun!.activeTasks, compTask],
      },
    })
    useGameStore.getState().turnInTask('TSK-OPT-COMP')
    const afterDropComp = useGameStore.getState().currentRun!
    expect(afterDropComp.stats.stress).toBe(4)
    expect(
      afterDropComp.activeConditions.some((c) => c.key === 'competition_fail_stress' && c.durationTurns === 8)
    ).toBe(true)
  })
})

describe('Fase Penutup (250 Poin/Babak vs Lanjut Bermain) & Kartu Life Quality Baru', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null })
  })

  it('detects allMandatoryTasksCompleted accurately ignoring optional & closing study tasks', () => {
    const tasks = [
      makeMandatoryTask({ id: 'TSK-0101', status: 'COMPLETED' }),
      makeMandatoryTask({ id: 'TSK-OPT-1', status: 'ACTIVE', isOptionalTask: true }),
      makeMandatoryTask({ id: 'TSK-STUDY-1', status: 'ACTIVE', isCourseStudyTask: true }),
    ]
    expect(checkAllMandatoryTasksCompleted(tasks)).toBe(true)
  })

  it('computes 250 bonus points + 2 understanding per remaining phase when choosing Finish Early', () => {
    // Cycle 15 Pagi -> remaining phases until Cycle 16 Malam = 7 phases (Siang, Sore, Malam on day 15 + 4 on day 16)
    const remaining = calcRemainingPhasesUntilEnd(15, 'Pagi')
    expect(remaining).toBe(7)
    const resolved = resolveEarlyCompletion(
      ['Komunikasi Massa', 'Metode Riset'],
      { 'Komunikasi Massa': 50, 'Metode Riset': 40 },
      15,
      'Pagi',
      'CHR-01',
      createRng(12)
    )
    expect(resolved.bonusPoints).toBe(7 * EARLY_COMPLETION_PHASE_BONUS)
    expect(resolved.bonusPoints).toBe(1750)
    expect(resolved.bonusUnderstandingTotal).toBe(7 * EARLY_COMPLETION_UNDERSTANDING_PER_PHASE)

    const scoreWithEarlyBonus = calcFinalScore(3.8, [], {}, 6, 2, 0, false, true, resolved.bonusPoints)
    const scoreWithout = calcFinalScore(3.8, [], {}, 6, 2, 0, false, true, 0)
    expect(scoreWithEarlyBonus - scoreWithout).toBe(Math.round(1750 * 1.25))
  })

  it('injects Homecoming Break & Me Time, creates Lanjut Mempelajari tasks, and enforces x0.7/x0.5/0-progress/no-neg-rest rules', () => {
    useGameStore.getState().initRun('CHR-01', 321)
    const baseRun = useGameStore.getState().currentRun!
    const allCompletedMandatory = baseRun.activeTasks.map((t) => ({
      ...t,
      status: 'COMPLETED' as const,
      finalGrade: 'A' as const,
      progress: t.targetProgress,
    }))
    useGameStore.setState({
      currentRun: {
        ...baseRun,
        cycle: 14,
        phase: 'Pagi',
        activeTasks: allCompletedMandatory,
        pendingEndgameChoice: true,
        modalQueue: ['ENDGAME_CHOICE'],
      },
    })

    useGameStore.getState().enterClosingPhase()
    const closingRun = useGameStore.getState().currentRun!

    expect(closingRun.endgamePhase?.isActive).toBe(true)
    expect(closingRun.endgamePhase?.choiceMode).toBe('CONTINUE')
    expect(closingRun.deck).toContain('TEK_59')
    expect(closingRun.deck).toContain('TEK_60')
    expect(closingRun.activeTasks.some((t) => t.isCourseStudyTask && t.name.startsWith('Lanjut Mempelajari'))).toBe(true)

    const studyTask = closingRun.activeTasks.find((t) => t.isCourseStudyTask)!
    const pomodoro = (teknikJson as TechniqueData[]).find((t) => t.id === 'TEK_01')!
    // Check Closing Phase WYSIWYG stats: Energy halved (ceil(-4 * 0.5) = -2), Understanding * 0.7, Progress 0 on study task
    const effStats = calcEffectiveCardStats(pomodoro, closingRun, studyTask.id)
    expect(effStats.energy).toBe(Math.ceil(pomodoro.energy * 0.5))
    expect(effStats.understanding).toBe(Math.round(pomodoro.understanding * 0.7))
    expect(effStats.progress).toBe(0)

    // Check Rest blocks negative events in Closing Phase across 20 seeds
    const negIds = new Set(['IST_03', 'IST_05', 'IST_07', 'IST_09', 'IST_10', 'IST_11', 'IST_12'])
    for (let s = 1; s <= 20; s++) {
      const rolled = rollRandomRest('Malam', createRng(s), closingRun.characterId, 5, true)
      expect(negIds.has(rolled.id)).toBe(false)
    }
  })

  it('plays Homecoming Break (skip 2 cycles zero absence + exhaust) and Me Time (+4/+4/-4 +1 reroll + exhaust)', () => {
    expect(getClosingPhaseCard('TEK_59')?.id).toBe('TEK_59')
    expect(getClosingPhaseCard('TEK_60')?.id).toBe('TEK_60')
    expect(isClosingPhaseCard('TEK_59')).toBe(true)
    expect(isClosingPhaseCard('TEK_60')).toBe(true)

    useGameStore.getState().initRun('CHR-01', 777)
    const run = useGameStore.getState().currentRun!
    useGameStore.setState({
      currentRun: {
        ...run,
        cycle: 10,
        phase: 'Siang',
        stats: { energy: 2, joy: 3, stress: 8 },
        rerollsLeft: 1,
        deck: [...run.deck, 'TEK_59', 'TEK_60'],
        hand: ['TEK_59', 'TEK_60'],
        activeConditions: [
          {
            id: 'tmp-1',
            name: 'Doomscrolling',
            key: 'doomscrolling_penalty',
            type: 'Debuff',
            description: 'Debuff sementara',
            remainingPhases: 3,
          },
        ],
      },
    })

    // Play Me Time first (no cycle skip)
    useGameStore.getState().executePlayCard('TEK_60', undefined, 1)
    const afterMeTime = useGameStore.getState().currentRun!
    expect(afterMeTime.exhaustPile).toContain('TEK_60')
    expect(afterMeTime.stats.joy).toBeGreaterThanOrEqual(7)
    expect(afterMeTime.rerollsLeft).toBeGreaterThanOrEqual(1)
    expect(afterMeTime.activeConditions.some((c) => c.key === 'doomscrolling_penalty')).toBe(false)
    expect(afterMeTime.activeConditions.some((c) => c.key === 'theZone')).toBe(true)

    // Play Homecoming Break -> skips 2 full cycles (+2 days) with 0 absence penalty
    const cycleBeforeHc = afterMeTime.cycle
    const absenceBeforeHc = afterMeTime.absenceCount
    useGameStore.getState().executePlayCard('TEK_59', undefined, 0)
    const afterHc = useGameStore.getState().currentRun!
    expect(afterHc.cycle).toBe(cycleBeforeHc + HOMECOMING_SKIP_CYCLES)
    expect(afterHc.absenceCount).toBe(absenceBeforeHc)
    expect(afterHc.exhaustPile).toContain('TEK_59')
    expect(afterHc.stats.energy).toBe(10)
    expect(afterHc.stats.stress).toBe(0)
  })

  it('auto-completes Lanjut Mempelajari study task at 120 understanding in createClosingStudyTasks / gameplay', () => {
    const activeCourses = getActiveCoursesForCharacter('CHR-01')
    expect(activeCourses.length).toBeGreaterThanOrEqual(2)
    const [firstCourse, secondCourse] = activeCourses
    const created = createClosingStudyTasks('CHR-01', {
      [firstCourse]: 120,
      [secondCourse]: 60,
    })
    expect(created.closingStudyTasks.some((s) => s.courseName === firstCourse)).toBe(false)
    expect(created.closingStudyTasks.some((s) => s.courseName === secondCourse)).toBe(true)

    // Verify playing a study card targeting Lanjut Mempelajari gives 0 progress and completes at 120 understanding
    useGameStore.getState().initRun('CHR-01', 404)
    const r = useGameStore.getState().currentRun!
    const completedAll = r.activeTasks.map((t) => ({
      ...t,
      status: 'COMPLETED' as const,
      finalGrade: 'A' as const,
      progress: t.targetProgress,
    }))
    useGameStore.setState({
      currentRun: {
        ...r,
        cycle: 14,
        phase: 'Pagi',
        stats: { energy: 10, joy: 8, stress: 1 },
        courseUnderstanding: { ...r.courseUnderstanding, [secondCourse]: 116 },
        activeTasks: completedAll,
        pendingEndgameChoice: true,
        modalQueue: ['ENDGAME_CHOICE'],
      },
    })
    useGameStore.getState().enterClosingPhase()
    const inClosing = useGameStore.getState().currentRun!
    const studyTarget = inClosing.activeTasks.find((t) => t.isCourseStudyTask && t.course === secondCourse)!
    useGameStore.setState({
      currentRun: {
        ...inClosing,
        hand: ['TEK_01'],
        selectedTaskId: studyTarget.id,
      },
    })
    useGameStore.getState().executePlayCard('TEK_01', studyTarget.id, 0)
    const afterStudy = useGameStore.getState().currentRun!
    const updatedStudy = afterStudy.activeTasks.find((t) => t.id === studyTarget.id)!
    expect(updatedStudy.progress).toBe(0)
    expect(afterStudy.courseUnderstanding[secondCourse]).toBe(120)
    expect(updatedStudy.status).toBe('COMPLETED')
  })

  it('renders OptionalTaskArrivalModal, EndgameChoiceModal, and enforces strictly fixed 3-slot Meja in PinnedTasksDocket', () => {
    useGameStore.getState().initRun('CHR-01', 111)
    const run = useGameStore.getState().currentRun!
    const extraTasks = [1, 2, 3, 4].map((i) =>
      makeMandatoryTask({ id: `TSK-010${i}` as TaskRunState['id'], name: `Tugas Tumpuk ${i}` })
    )
    const sanitized = sanitizePinsAndSelected(
      extraTasks,
      extraTasks.map((t) => t.id),
      null,
      null,
      'CHR-01'
    )
    expect(sanitized.pinnedTaskIds).toHaveLength(3)

    const stackedRun: ActiveRunState = {
      ...run,
      activeTasks: extraTasks,
      pinnedTaskIds: extraTasks.map((t) => t.id),
    }

    const docketHtml = renderToString(
      React.createElement(PinnedTasksDocket, {
        run: stackedRun,
        onSelectTaskId: () => {},
        onOpenSidebar: () => {},
      })
    ).replace(/<!-- -->/g, '')
    expect(docketHtml).not.toContain('overflow-y-auto')
    expect(docketHtml).toContain('3/3')
    expect(docketHtml).toContain('Tugas Tumpuk 3')
    expect(docketHtml).not.toContain('Tugas Tumpuk 4')

    const endgameHtml = renderToString(
      React.createElement(EndgameChoiceModal, {
        isOpen: true,
        cycle: 14,
        phase: 'Pagi',
        onFinishEarly: () => {},
        onContinueClosing: () => {},
      })
    )
    expect(endgameHtml).toContain('250')

    const offerHtml = renderToString(
      React.createElement(OptionalTaskArrivalModal, {
        offer: {
          id: 'TSK-OPT-1',
          definitionId: 'OPT_ORG_BEM',
          category: 'Organisasi',
          name: 'Proker BEM',
          description: 'Mengelola acara mahasiswa.',
          status: 'ACTIVE',
          progress: 0,
          targetProgress: 40,
          remainingBabak: 12,
          lifespanBabak: 12,
        },
        competitionContinue: null,
        onAcceptOffer: () => {},
        onRejectOffer: () => {},
        onResolveCompetitionContinue: () => {},
      })
    )
    expect(offerHtml).toContain('Proker BEM')
  })

  it('balancing: excludes Penelitian offers in Closing Phase and applies +10 Understanding fallback when 0 active mandatory tasks remain', () => {
    const researchOnlyPool = [
      {
        id: 'OPT_RES_TEST',
        category: 'Penelitian' as const,
        name: 'Riset Penutup',
        description: 'Tes riset.',
        targetProgress: 30,
        minCycle: 2,
      },
    ]
    // In Closing Phase, Penelitian must NOT be offered
    expect(rollOptionalTaskOffer(14, [], [], false, true, () => 0.0, researchOnlyPool)).toBeNull()
    // Outside Closing Phase with active mandatory tasks, Penelitian IS offered
    expect(rollOptionalTaskOffer(5, [], [], false, false, () => 0.0, researchOnlyPool, true)).not.toBeNull()
    // Outside Closing Phase if 0 active mandatory tasks remain, Penelitian is skipped
    expect(rollOptionalTaskOffer(5, [], [], false, false, () => 0.0, researchOnlyPool, false)).toBeNull()

    // Fallback when an active Penelitian task finishes with 0 mandatory tasks active: +10 Understanding to lowest course
    useGameStore.getState().initRun('CHR-01', 808)
    const base = useGameStore.getState().currentRun!
    const [cLow, ...cOthers] = getActiveCoursesForCharacter('CHR-01')
    const customUnd = { ...base.courseUnderstanding, [cLow]: 15 }
    cOthers.forEach((c) => {
      customUnd[c] = 90
    })
    const completedMand = base.activeTasks.map((t) => ({
      ...t,
      status: 'COMPLETED' as const,
      finalGrade: 'A' as const,
    }))
    const optRes = makeMandatoryTask({
      id: 'TSK-OPT-RES',
      course: 'Kegiatan Mahasiswa',
      name: 'Survei Lapangan Mahasiswa',
      status: 'ACTIVE',
      progress: 35,
      targetProgress: 35,
      targetUnderstanding: 0,
      isOptionalTask: true,
      optionalCategory: 'Penelitian',
    })
    useGameStore.setState({
      currentRun: {
        ...base,
        courseUnderstanding: customUnd,
        activeTasks: [...completedMand, optRes],
      },
    })
    useGameStore.getState().turnInTask('TSK-OPT-RES')
    const afterRes = useGameStore.getState().currentRun!
    expect(afterRes.courseUnderstanding[cLow]).toBe(25)

    // Verify AcademicSidebar renders Mata Kuliah section as collapsible drawer collapsed by default
    const curRunAfter = useGameStore.getState().currentRun!
    const sidebarHtml = renderToString(
      React.createElement(AcademicSidebar, {
        isOpen: true,
        onClose: () => {},
        onSelectTask: () => {},
        selectedTaskId: null,
        run: curRunAfter,
      })
    )
    expect(sidebarHtml).toContain('aria-expanded="false"')
    expect(sidebarHtml).not.toContain('id="courses-drawer-panel"')
  })

  it('records all V2 player choices (optional offer accept/reject, competition continue/stop, endgame choice) in actionHistory and RunSummary', () => {
    useGameStore.getState().initRun('CHR-01', 909)
    const base = useGameStore.getState().currentRun!

    // 1. Reject optional task should be logged in actionHistory
    useGameStore.setState({
      currentRun: {
        ...base,
        pendingOptionalTaskOffer: {
          id: 'OPT-REJECT-1' as TaskId,
          definitionId: 'OPT_ORG_1',
          category: 'Organisasi',
          name: 'Panitia Acara Kampus',
          targetProgress: 30,
          progress: 0,
          lifespanBabak: 10,
          remainingBabak: 10,
          status: 'ACTIVE',
        },
        modalQueue: ['OPTIONAL_TASK_ARRIVAL'],
      },
    })
    useGameStore.getState().rejectOptionalTask()
    const afterReject = useGameStore.getState().currentRun!
    expect(afterReject.actionHistory.some((a) => a.title.includes('Tolak Tugas Opsional'))).toBe(true)

    // 2. Competition continue (true) and stop (false) should both be logged in actionHistory
    useGameStore.setState({
      currentRun: {
        ...afterReject,
        pendingCompetitionContinue: {
          id: 'OPT-COMP-1' as TaskId,
          category: 'Perlombaan',
          name: 'Lomba Debat Mahasiswa',
          targetProgress: 40,
          progress: 40,
          lifespanBabak: 12,
          remainingBabak: 12,
          status: 'COMPLETED',
          currentTier: 'Universitas',
        },
        modalQueue: ['COMPETITION_CONTINUE'],
      },
    })
    useGameStore.getState().resolveCompetitionContinue(true)
    const afterCompYes = useGameStore.getState().currentRun!
    expect(afterCompYes.actionHistory.some((a) => a.title.includes('Lanjut Lomba'))).toBe(true)

    useGameStore.setState({
      currentRun: {
        ...afterCompYes,
        pendingCompetitionContinue: {
          id: 'OPT-COMP-2' as TaskId,
          category: 'Perlombaan',
          name: 'Hackathon Kampus',
          targetProgress: 40,
          progress: 40,
          lifespanBabak: 12,
          remainingBabak: 12,
          status: 'COMPLETED',
          currentTier: 'Regional',
        },
        modalQueue: ['COMPETITION_CONTINUE'],
      },
    })
    useGameStore.getState().resolveCompetitionContinue(false)
    const afterCompNo = useGameStore.getState().currentRun!
    expect(afterCompNo.actionHistory.some((a) => a.title.includes('Berhenti Lomba'))).toBe(true)

    // 3. Endgame choice ('CONTINUE') is recorded in actionHistory and persisted in RunSummary
    const completedMand = afterCompNo.activeTasks.map((t) => ({
      ...t,
      status: 'COMPLETED' as const,
      finalGrade: 'A' as const,
      progress: t.targetProgress,
    }))
    useGameStore.setState({
      currentRun: {
        ...afterCompNo,
        cycle: 14,
        phase: 'Pagi',
        activeTasks: completedMand,
        pendingEndgameChoice: true,
        modalQueue: ['ENDGAME_CHOICE'],
      },
    })
    useGameStore.getState().enterClosingPhase()
    const inClosing = useGameStore.getState().currentRun!
    expect(inClosing.actionHistory.some((a) => a.title.includes('Memasuki Fase Penutup Semester'))).toBe(true)

    useGameStore.getState().resolveFinalRun()
    const completedRuns = useGameStore.getState().archive.completedRuns
    expect(completedRuns[0]?.endgameChoiceMode).toBe('CONTINUE')

    // 4. Verify i18n translation of choice logs & ArchiveRunDetailModal rendering
    const rejectLog = inClosing.actionHistory.find((a) => a.title.includes('Tolak Tugas Opsional'))!
    expect(formatActionLogTitle(rejectLog, 'en')).toContain('Optional Task Declined')
    expect(formatActionLogDescription(rejectLog, 'en')).toContain('decline optional task offer')

    const compContLog = inClosing.actionHistory.find((a) => a.title.includes('Lanjut Lomba'))!
    expect(formatActionLogTitle(compContLog, 'en')).toContain('Continue Competition')

    const compStopLog = inClosing.actionHistory.find((a) => a.title.includes('Berhenti Lomba'))!
    expect(formatActionLogTitle(compStopLog, 'en')).toContain('Stopped Competition')

    const closingLog = inClosing.actionHistory.find((a) => a.title.includes('Memasuki Fase Penutup Semester'))!
    expect(formatActionLogTitle(closingLog, 'en')).toContain('Entered Post-Task Closing Phase')

    const detailHtml = renderToString(
      React.createElement(ArchiveRunDetailModal, {
        run: completedRuns[0],
        onClose: () => {},
        onTogglePin: () => {},
      })
    )
    expect(detailHtml).toContain('Jalur: Fase Penutup Santai')
    expect(detailHtml).toContain('Homecoming Break')
  })

  it('localizes Rasheed (CHR-10) badges/buttons and Optional Tasks (course, category, tier, title, description) in all non-id locales', () => {
    expect(tCourse('Kegiatan Mahasiswa', 'en')).toBe('Student Activities')
    expect(tCourse('Kegiatan Mahasiswa', 'ja')).toBe('課外活動・イベント')

    const optLoc = localizeTask(
      {
        id: 'OPT-170000-01',
        name: 'Buat Proposal Kegiatan Kampus',
        description: 'Menyusun proposal anggaran dan susunan acara untuk program kerja himpunan mahasiswa.',
        course: 'Kegiatan Mahasiswa',
      },
      'en'
    )
    expect(optLoc.name).not.toBe('Buat Proposal Kegiatan Kampus')
    expect(optLoc.description).not.toContain('Menyusun proposal')
    expect(optLoc.course).toBe('Student Activities')

    const compLoc = localizeTask(
      {
        id: 'OPT-170000-02-Kota',
        name: 'Kompetisi Esai & Karya Ilmiah (Kota)',
        course: 'Kegiatan Mahasiswa',
      },
      'en'
    )
    expect(compLoc.name).not.toContain('Kompetisi Esai')
    expect(compLoc.name).toContain('City')

    for (const loc of ['en', 'en-slang', 'zh', 'ja', 'es-MX'] as const) {
      expect(tOptionalCategory('Organisasi', loc)).not.toBe('Organisasi')
      expect(tOptionalCategory('Penelitian', loc)).not.toBe('Penelitian')
      expect(tOptionalCategory('Perlombaan', loc)).not.toBe('Perlombaan')
      expect(tCompetitionTier('Universitas', loc)).not.toBe('Universitas')
      expect(tCompetitionTier('Kota', loc)).not.toBe('Kota')

      expect(t('rasheed.manualNoAiBadge', undefined, loc)).not.toContain('MANDIRI')
      expect(t('rasheed.aiCompatibleBadge', undefined, loc)).not.toContain('BISA AI')
      expect(t('rasheed.unpinAiSlotBtn', undefined, loc)).not.toContain('LEPAS')
      expect(t('rasheed.pinAiSlotBtn', undefined, loc)).not.toContain('+ SLOT AI')
    }
  })
})
