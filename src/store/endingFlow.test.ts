import { beforeEach, describe, expect, it } from 'vitest'
import { evaluateMaps15, generateTelemetryCode } from '../engine/mapsReflection'
import { advanceNightTransition } from './gameNight'
import { useGameStore } from './useGameStore'

describe('Ending & Return to Main Menu Flow', () => {
  beforeEach(() => {
    useGameStore.setState({
      currentRun: null,
      archive: { unlockedEndings: [], completedRuns: [] },
      isTutorialMode: false,
    })
  })

  it('resolves final run and transitions to STATE_RUN_COMPLETE', () => {
    useGameStore.getState().initRun('CHR-01', 9999)
    useGameStore.getState().resolveFinalRun()

    const run = useGameStore.getState().currentRun
    expect(run).not.toBeNull()
    expect(['STATE_RUN_COMPLETE', 'STATE_GAME_OVER']).toContain(run?.gameState)
    expect(run?.finalEndingId).toBeDefined()
    expect(run?.finalGpa).toBeGreaterThanOrEqual(0)
    expect(run?.finalScore).toBeGreaterThanOrEqual(0)

    const archive = useGameStore.getState().archive
    expect(archive.unlockedEndings.length).toBeGreaterThan(0)
    expect(archive.completedRuns.length).toBe(1)
  })

  it('quitToMainMenu safely resets currentRun to null while preserving unlocked archive', () => {
    useGameStore.getState().initRun('CHR-01', 9999)
    useGameStore.getState().resolveFinalRun()

    const endingId = useGameStore.getState().currentRun?.finalEndingId
    expect(endingId).toBeDefined()

    // Player clicks 'KEMBALI KE MENU UTAMA'
    useGameStore.getState().quitToMainMenu()

    // Current run is null (ready for main menu)
    expect(useGameStore.getState().currentRun).toBeNull()

    // Archive retains unlocked endings
    const archive = useGameStore.getState().archive
    expect(archive.unlockedEndings).toContain(endingId)
    expect(archive.completedRuns.length).toBe(1)
  })

  it('records both lecture skips in actionHistory when triggering END_09 and evaluates MAPS-15 telemetry with TOP:NONE', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    useGameStore.getState().handleLectureAction(false)
    expect(useGameStore.getState().currentRun?.absenceCount).toBe(1)
    expect(useGameStore.getState().currentRun?.actionHistory).toHaveLength(1)

    useGameStore.getState().handleLectureAction(false)
    const run = useGameStore.getState().currentRun!
    expect(run.gameState).toBe('STATE_GAME_OVER')
    expect(run.finalEndingId).toBe('END_09')
    expect(run.actionHistory).toHaveLength(2)
    expect(run.actionHistory[0].decisionTimeMs).toBeGreaterThanOrEqual(100)

    const evalData = evaluateMaps15(run)
    expect(evalData.actionCounts).toEqual({ card: 0, rest: 0, lecture: 2 })
    expect(evalData.topCards).toEqual([])
    const code = generateTelemetryCode(run, evalData, 'KEL-04', 1)
    expect(code).toContain('JADWALIN-V2|KEL:04|R:1|CHR:CHR-01|')
    expect(code).toContain('|RATIO:0C/0R/2L|TOP:NONE|')
  })

  it('advanceNightTransition logs Overload (>= 8) in specialEffects and evaluateMaps15 counts overloadNights', () => {
    useGameStore.getState().initRun('CHR-01', 1234)
    const run = useGameStore.getState().currentRun!
    const overloadedTasks = run.activeTasks.map((t, idx) =>
      idx < 4 ? { ...t, status: 'ACTIVE' as const, scale: 'Besar' as const, progress: 10, firstTouchedDelayBabak: 0 } : t
    )
    const deskPins = overloadedTasks.slice(0, 3).map((t) => t.id)
    const { nextRun } = advanceNightTransition(
      { ...run, activeTasks: overloadedTasks, pinnedTaskIds: deskPins },
      overloadedTasks,
      true,
      'Pagi'
    )
    const evalData = evaluateMaps15(nextRun)
    expect(evalData.timeManagement.secondaryFact).toContain('1 malam dengan tumpukan Beban Mental berlebih (Overload ≥ 8)')
  })

  it('resolves passive courses fairly: interpolates untasked passive courses within active range and scales completed passive tasks', () => {
    useGameStore.getState().initRun('CHR-03', 4242)
    const run = useGameStore.getState().currentRun!

    // Setup Celyn's courses:
    // Active courses with high lecture understanding + completed TA
    // Fotografi Komersial (passive): 1 completed task with targetUnderstanding 30, achieved 30 -> scaled to 100 (A/A-)
    // Sejarah Seni Rupa Modern (passive): QUEUED only (0 active tasks) -> interpolated from other courses
    let hasFoto = false
    const customTasks = run.activeTasks.map((t) => {
      if (t.scale === 'Tugas Akhir') {
        return { ...t, course: 'Desain Identitas Visual', status: 'COMPLETED' as const, progress: 100, targetProgress: 100, targetUnderstanding: 100, submittedUnderstanding: 100 }
      }
      if (t.course === 'Fotografi Komersial') {
        hasFoto = true
        return { ...t, status: 'COMPLETED' as const, progress: 50, targetProgress: 50, targetUnderstanding: 30, submittedUnderstanding: 30 }
      }
      if (t.course === 'Sejarah Seni Rupa Modern') {
        return { ...t, status: 'QUEUED' as const }
      }
      return { ...t, status: 'COMPLETED' as const, progress: t.targetProgress, submittedUnderstanding: 90 }
    })
    if (!hasFoto) {
      customTasks.push({
        ...run.activeTasks[0],
        id: 'TSK-0399',
        course: 'Fotografi Komersial',
        scale: 'Sedang',
        status: 'COMPLETED',
        progress: 50,
        targetProgress: 50,
        targetUnderstanding: 30,
        submittedUnderstanding: 30,
      })
    }

    useGameStore.setState({
      currentRun: {
        ...run,
        stats: { energy: 8, joy: 8, stress: 2 },
        courseUnderstanding: {
          'Desain Identitas Visual': 100,
          'Tipografi Aplikatif': 85,
          'Ilustrasi Digital': 85,
          'UI/UX Dasar': 85,
          'Fotografi Komersial': 30,
          'Sejarah Seni Rupa Modern': 0,
        },
        activeTasks: customTasks,
      },
    })

    useGameStore.getState().resolveFinalRun()
    const resolved = useGameStore.getState().currentRun!
    // Fotografi Komersial task should roll A or A- via relative scaling (30/30 -> 100)
    const fotoTask = resolved.activeTasks.find((t) => t.course === 'Fotografi Komersial' && t.status === 'COMPLETED')
    expect(['A', 'A-']).toContain(fotoTask?.finalGrade)
    // Sejarah Seni Rupa Modern (0 active tasks) is interpolated so GPA stays Cum Laude (>= 3.51)
    expect(resolved.courseGrades).toBeDefined()
    expect(['A', 'A-']).toContain(resolved.courseGrades?.['Sejarah Seni Rupa Modern'])
    expect(resolved.finalGpa).toBeGreaterThanOrEqual(3.51)
    expect(resolved.finalEndingId).toBe('END_01')
  })

  it('quitToMainMenu preserves mid-game active run and abandonCurrentRun resets it', () => {
    useGameStore.getState().initRun('CHR-01', 5555)
    expect(useGameStore.getState().currentRun).not.toBeNull()
    const cycle = useGameStore.getState().currentRun!.cycle

    // Player presses Escape -> Keluar ke Menu Utama during mid-game
    useGameStore.getState().quitToMainMenu()

    // Active run must NOT be deleted
    expect(useGameStore.getState().currentRun).not.toBeNull()
    expect(useGameStore.getState().currentRun!.cycle).toBe(cycle)

    // Player explicitly resets via abandonCurrentRun
    useGameStore.getState().abandonCurrentRun()
    expect(useGameStore.getState().currentRun).toBeNull()
  })

  it('strictly prevents dropping Tugas Akhir when not ready and preserves non-droppable rule', () => {
    useGameStore.getState().initRun('CHR-01', 4444)
    const run = useGameStore.getState().currentRun!
    const taTask = run.activeTasks.find((t) => t.scale === 'Tugas Akhir')!
    expect(taTask).toBeDefined()

    // Attempting to drop TA while progress < targetProgress (and < 85%) must be rejected
    useGameStore.getState().dropTask(taTask.id)
    const afterDrop = useGameStore.getState().currentRun!.activeTasks.find((t) => t.id === taTask.id)!
    expect(afterDrop.status).not.toBe('DROPPED')
    expect(afterDrop.status).toBe(taTask.status)
  })

  it('stores Run 1 training baseline automatically and saves LK-01 commitment plan for Run 2 comparison', () => {
    useGameStore.getState().setActiveTrainingSession({
      code: 'JI-03-1',
      groupCode: '03',
      runNumber: 1,
    })
    useGameStore.getState().initRun('CHR-01', 7777)
    expect(useGameStore.getState().currentRun?.trainingSession?.code).toBe('JI-03-1')

    useGameStore.getState().resolveFinalRun()
    const backup = useGameStore.getState().trainingArchive['03']
    expect(backup).toBeDefined()
    expect(backup.groupCode).toBe('03')
    expect(backup.characterId).toBe('CHR-01')

    useGameStore.getState().saveRunCommitmentPlan('03', {
      focusDimension: 'initiation',
      ifCondition: 'Tugas baru diterima dari dosen',
      thenAction: 'Langsung kerjakan minimal 1 babak di hari yang sama',
      committedCardIds: ['TEK_31', 'TEK_02', 'TEK_01'],
    })

    const updatedBackup = useGameStore.getState().trainingArchive['03']
    expect(updatedBackup.plan?.committedCardIds).toEqual(['TEK_31', 'TEK_02', 'TEK_01'])

    // Returning to main menu after Run 1 automatically advances session to Run 2 (JI-03-2)
    useGameStore.getState().quitToMainMenu()
    expect(useGameStore.getState().activeTrainingSession).toEqual({
      code: 'JI-03-2',
      groupCode: '03',
      runNumber: 2,
    })

    // Playing Run 2 and returning to main menu clears activeTrainingSession so subsequent casual runs are clean
    useGameStore.getState().initRun('CHR-01', 7778)
    expect(useGameStore.getState().currentRun?.trainingSession?.runNumber).toBe(2)
    useGameStore.getState().resolveFinalRun()
    useGameStore.getState().quitToMainMenu()
    expect(useGameStore.getState().activeTrainingSession).toBeNull()
  })

  it('casual run without training activation code has trainingSession null and does not set trainingGroupCode', () => {
    useGameStore.getState().setActiveTrainingSession(null)
    useGameStore.getState().initRun('CHR-01', 1111)
    expect(useGameStore.getState().currentRun?.trainingSession).toBeNull()

    useGameStore.getState().resolveFinalRun()
    const summary = useGameStore.getState().archive.completedRuns[0]
    expect(summary.trainingGroupCode).toBeUndefined()
    expect(summary.trainingRunNumber).toBeUndefined()
  })

  it('upserts trainingArchive when saveRunCommitmentPlan is called even if Run 1 was played without activation code', () => {
    useGameStore.getState().setActiveTrainingSession(null)
    useGameStore.getState().initRun('CHR-02', 8888)
    useGameStore.getState().resolveFinalRun()

    // Group enters groupCode '07' on Page 3 of Ending Screen
    useGameStore.getState().saveRunCommitmentPlan('07', {
      focusDimension: 'timeManagement',
      ifCondition: 'Beban pikiran mendekati batas aman (>= 6)',
      thenAction: 'Pecah tugas dengan Task Chunking atau susun prioritas',
      committedCardIds: ['TEK_02', 'TEK_25', 'TEK_12'],
    })

    const saved = useGameStore.getState().trainingArchive['07']
    expect(saved).toBeDefined()
    expect(saved.groupCode).toBe('07')
    expect(saved.characterId).toBe('CHR-02')
    expect(saved.plan?.focusDimension).toBe('timeManagement')
    expect(saved.plan?.committedCardIds).toEqual(['TEK_02', 'TEK_25', 'TEK_12'])
  })

  it('archives full run data (finalDeck, actionHistory, avgCardDecisionMs, topCards, courseGrades) and supports togglePinRun', () => {
    useGameStore.getState().initRun('CHR-01', 9999)
    const run = useGameStore.getState().currentRun!
    useGameStore.setState({
      currentRun: {
        ...run,
        deck: ['TEK_01', 'TEK_02', 'TEK_05'],
        actionHistory: [
          {
            id: 'act-1',
            cycle: 1,
            phase: 'Pagi',
            type: 'CARD',
            techniqueId: 'TEK_01',
            title: 'Pomodoro',
            description: 'Belajar fokus',
            decisionTimeMs: 4400,
          },
          {
            id: 'act-2',
            cycle: 1,
            phase: 'Siang',
            type: 'REST',
            title: 'Istirahat Sejenak',
            description: 'Rehat',
            decisionTimeMs: 2200,
          },
        ],
      },
    })

    useGameStore.getState().resolveFinalRun()
    const summary = useGameStore.getState().archive.completedRuns[0]

    expect(summary.isBestRun).toBe(true)
    expect(summary.finalDeck).toEqual(['TEK_01', 'TEK_02', 'TEK_05'])
    expect(summary.actionHistory).toHaveLength(2)
    expect(summary.avgCardDecisionMs).toBe(4400)
    expect(summary.avgRestDecisionMs).toBe(2200)
    expect(summary.maps15?.topCards[0]).toEqual({ id: 'TEK_01', count: 1 })
    expect(summary.courseGrades).toBeDefined()
    expect(summary.activeTasks?.length).toBeGreaterThan(0)

    const pinRes = useGameStore.getState().togglePinRun(summary.runId)
    expect(pinRes).toBe('PINNED')
    expect(useGameStore.getState().archive.completedRuns[0].isPinned).toBe(true)

    const unpinRes = useGameStore.getState().togglePinRun(summary.runId)
    expect(unpinRes).toBe('UNPINNED')
    expect(useGameStore.getState().archive.completedRuns[0].isPinned).toBe(false)
  })
})

