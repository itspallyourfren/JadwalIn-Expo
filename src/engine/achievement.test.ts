// src/engine/achievement.test.ts - Vitest Test Suite for Achievement Engine
import { describe, expect, it } from 'vitest'
import {
  evaluateRuntimeAchievements,
  evaluateRunEndAchievements,
  reconcileRetroactiveAchievements,
  type RunEndAchievementContext,
} from './achievement'
import { createInitialRunState } from '../store/gameInit'
import { ACHIEVEMENTS_DATA } from '../data/achievementsData'
import type { AchievementId, CharacterId, EndingId, RunSummary } from '../data/types'

describe('Achievement Engine (Sistem Capaian Mahasiswa)', () => {
  describe('Master Data Integrity', () => {
    it('has exactly 158 achievements loaded', () => {
      expect(ACHIEVEMENTS_DATA.length).toBe(158)
    })

    it('has unique IDs and names across all achievements', () => {
      const ids = new Set<string>()
      const names = new Set<string>()
      for (const a of ACHIEVEMENTS_DATA) {
        expect(ids.has(a.id)).toBe(false)
        expect(names.has(a.name)).toBe(false)
        ids.add(a.id)
        names.add(a.name)
      }
    })
  })

  describe('Runtime Achievements (evaluateRuntimeAchievements)', () => {
    it('unlocks ACH_001 (Langkah Pertama Terencana) when a task is completed', () => {
      const run = createInitialRunState('CHR-01', 12345)
      const unlocked = new Set<AchievementId>()

      run.activeTasks[0].status = 'COMPLETED'
      const res = evaluateRuntimeAchievements(run, unlocked, {
        actionType: 'TASK',
        completedTaskId: run.activeTasks[0].id,
      })
      expect(res).toContain('ACH_001')
    })

    it('unlocks ACH_002 (Ritme Fokus Pomodoro) after 5 plays of TEK_01', () => {
      const run = createInitialRunState('CHR-01', 12345)
      const unlocked = new Set<AchievementId>()

      // 4 plays -> not yet
      run.techniqueUsageCount = { TEK_01: 4 }
      const res1 = evaluateRuntimeAchievements(run, unlocked, { cardId: 'TEK_01', actionType: 'CARD' })
      expect(res1).not.toContain('ACH_002')

      // 5 plays -> unlocked
      run.techniqueUsageCount = { TEK_01: 5 }
      const res2 = evaluateRuntimeAchievements(run, unlocked, { cardId: 'TEK_01', actionType: 'CARD' })
      expect(res2).toContain('ACH_002')
    })

    it('unlocks ACH_011 (Taklukkan Tugas Paling Sulit) when playing Eat That Frog in Pagi phase 3 times', () => {
      const run = createInitialRunState('CHR-01', 12345)
      run.phase = 'Pagi'
      run.morningFrogPlayedCount = { TEK_09: 3 }
      const unlocked = new Set<AchievementId>()

      const res = evaluateRuntimeAchievements(run, unlocked, { cardId: 'TEK_09', actionType: 'CARD' })
      expect(res).toContain('ACH_011')
    })

    it('unlocks rest achievements (Power Nap ACH_031, Novel Ringan ACH_033, Rehat Beragam ACH_023, Zero Stress ACH_039)', () => {
      const run = createInitialRunState('CHR-01', 12345)
      const unlocked = new Set<AchievementId>()

      // 3x Power Nap (IST_01) -> ACH_031
      run.restUsageCount = { IST_01: 3 }
      const resNap = evaluateRuntimeAchievements(run, unlocked, { restId: 'IST_01', actionType: 'REST' })
      expect(resNap).toContain('ACH_031')

      // 3x Membaca Novel Ringan (IST_08) -> ACH_033
      run.restUsageCount = { IST_08: 3 }
      const resNovel = evaluateRuntimeAchievements(run, unlocked, { restId: 'IST_08', actionType: 'REST' })
      expect(resNovel).toContain('ACH_033')

      // 4 distinct rest types -> ACH_023
      run.restUsageCount = { IST_01: 1, IST_02: 1, IST_03: 1, IST_04: 1 }
      const resVar = evaluateRuntimeAchievements(run, unlocked, { restId: 'IST_04', actionType: 'REST' })
      expect(resVar).toContain('ACH_023')

      // Selesai istirahat saat stres 0 -> ACH_039
      run.stats.stress = 0
      const resStress0 = evaluateRuntimeAchievements(run, unlocked, { restId: 'IST_01', actionType: 'REST' })
      expect(resStress0).toContain('ACH_039')
    })

    it('unlocks V2 card interactive choice achievements (ACH_129, ACH_131, ACH_133, ACH_135, ACH_146, ACH_147, ACH_152)', () => {
      const run = createInitialRunState('CHR-01', 12345)
      const unlocked = new Set<AchievementId>()

      // ACH_135: Sleep consolidation payout
      const resSleep = evaluateRuntimeAchievements(run, unlocked, { sleepConsolidationPaid: true })
      expect(resSleep).toContain('ACH_135')

      // ACH_133: Practice test hard success
      const resTest = evaluateRuntimeAchievements(run, unlocked, { practiceTestHardSuccess: true })
      expect(resTest).toContain('ACH_133')

      // ACH_131: Judgment of learning accurate
      const resJudg = evaluateRuntimeAchievements(run, unlocked, { judgmentAccurate: true })
      expect(resJudg).toContain('ACH_131')

      // ACH_129: If-then fulfilled
      const resIfThen = evaluateRuntimeAchievements(run, unlocked, { ifThenFulfilled: true })
      expect(resIfThen).toContain('ACH_129')

      // ACH_146: Freewriting broke freeze
      const resFree = evaluateRuntimeAchievements(run, unlocked, { freewritingClearedFreeze: true })
      expect(resFree).toContain('ACH_146')

      // ACH_147: Self compassion used
      const resSelf = evaluateRuntimeAchievements(run, unlocked, { selfCompassionUsed: true })
      expect(resSelf).toContain('ACH_147')

      // ACH_152: Deliberate practice raised lowest course
      const resDelib = evaluateRuntimeAchievements(run, unlocked, { deliberateRaisedLowest: true })
      expect(resDelib).toContain('ACH_152')
    })

    it('unlocks fallacy thinning achievements ACH_122 and ACH_126', () => {
      const run = createInitialRunState('CHR-01', 12345)
      const unlocked = new Set<AchievementId>()

      // 1st fallacy thinned -> ACH_122
      run.thinnedFallacyCount = 1
      const res1 = evaluateRuntimeAchievements(run, unlocked, {
        actionType: 'THINNING',
        thinnedFallacyId: 'FAL_01',
      })
      expect(res1).toContain('ACH_122')
      expect(res1).not.toContain('ACH_126')

      unlocked.add('ACH_122')

      // 2 unique fallacies thinned -> ACH_126
      run.thinnedUniqueFallacies = ['FAL_01', 'FAL_02']
      const res2 = evaluateRuntimeAchievements(run, unlocked, {
        actionType: 'THINNING',
        thinnedFallacyId: 'FAL_02',
      })
      expect(res2).toContain('ACH_126')
    })

    it('unlocks character specific feats (Fabian ACH_076, Divan ACH_077, Bhumi ACH_079, Rendra ACH_081, Rasheed ACH_082, Pia ACH_084)', () => {
      const unlocked = new Set<AchievementId>()

      // Fabian Joki (ACH_076)
      const runFabian = createInitialRunState('CHR-04', 123)
      const resFabian = evaluateRuntimeAchievements(runFabian, unlocked, { fabianJokiSuccess: true })
      expect(resFabian).toContain('ACH_076')

      // Divan Educative Rest (ACH_077)
      const runDivan = createInitialRunState('CHR-05', 123)
      runDivan.divanEducativeRestCount = 3
      const resDivan = evaluateRuntimeAchievements(runDivan, unlocked, { divanEducativeRest: true })
      expect(resDivan).toContain('ACH_077')

      // Bhumi Stress Zero (ACH_079)
      const runBhumi = createInitialRunState('CHR-07', 123)
      const resBhumi = evaluateRuntimeAchievements(runBhumi, unlocked, { bhumiStressZero: true })
      expect(resBhumi).toContain('ACH_079')

      // Rendra Carpe Diem (ACH_081)
      const runRendra = createInitialRunState('CHR-09', 123)
      const resRendra = evaluateRuntimeAchievements(runRendra, unlocked, { rendraCarpeDiem: true })
      expect(resRendra).toContain('ACH_081')

      // Rasheed Sudoku (ACH_082)
      const runRasheed = createInitialRunState('CHR-10', 123)
      const resRasheed = evaluateRuntimeAchievements(runRasheed, unlocked, { rasheedSudokuClean: true })
      expect(resRasheed).toContain('ACH_082')

      // Pia Reactions (ACH_084)
      const runPia = createInitialRunState('CHR-12', 123)
      const resPia = evaluateRuntimeAchievements(runPia, unlocked, { piaReactionCount: 5 })
      expect(resPia).toContain('ACH_084')
    })
  })

  describe('Run-End Achievements (evaluateRunEndAchievements)', () => {
    it('unlocks academic GPA achievements (IPK 4.00 ACH_045, Tier S ACH_044, Tier A ACH_048, 100% Tugas ACH_046, Presensi 0 ACH_041)', () => {
      const unlocked = new Set<AchievementId>()
      const ctx: RunEndAchievementContext = {
        characterId: 'CHR-01',
        endingId: 'END_01',
        finalGpa: 4.0,
        tierRank: 'S',
        absenceCount: 0,
        isVictory: true,
        completedTasksRatio: 1.0,
        courseGrades: {
          'Mata Kuliah A': 'A',
          'Mata Kuliah B': 'A',
          'Mata Kuliah C': 'A',
          'Mata Kuliah D': 'A',
        },
      }

      const res = evaluateRunEndAchievements(ctx, unlocked)
      expect(res).toContain('ACH_041') // Presensi 0
      expect(res).toContain('ACH_044') // Tier S
      expect(res).toContain('ACH_045') // IPK 4.00
      expect(res).toContain('ACH_046') // 100% Tugas
      expect(res).toContain('ACH_048') // Tier A / S qualifies
      expect(res).toContain('ACH_060') // Wisudawan Teladan (Quadruple Crown)
      expect(res).toContain('ACH_061') // Lulus Bersama Raden
    })

    it('evaluates speedrun continuous progression rationally', () => {
      const unlocked = new Set<AchievementId>()

      // 14 minutes (under 15m -> ACH_101)
      const res14m = evaluateRunEndAchievements(
        {
          characterId: 'CHR-01',
          endingId: 'END_01',
          finalGpa: 3.5,
          tierRank: 'A',
          absenceCount: 0,
          isVictory: true,
          completedTasksRatio: 0.8,
          runDurationMs: 14 * 60 * 1000,
        },
        unlocked
      )
      expect(res14m).toContain('ACH_101')
      expect(res14m).not.toContain('ACH_102')

      // 4.5 minutes (under 5m -> unlocks 15m, 10m, 7m, 5m)
      const res4m = evaluateRunEndAchievements(
        {
          characterId: 'CHR-01',
          endingId: 'END_01',
          finalGpa: 3.5,
          tierRank: 'A',
          absenceCount: 0,
          isVictory: true,
          completedTasksRatio: 0.8,
          runDurationMs: 4.5 * 60 * 1000,
        },
        unlocked
      )
      expect(res4m).toContain('ACH_101')
      expect(res4m).toContain('ACH_102')
      expect(res4m).toContain('ACH_103')
      expect(res4m).toContain('ACH_104')
    })

    it('evaluates Tier S speedrun rational progression', () => {
      const unlocked = new Set<AchievementId>()
      // 9 minutes with Tier S
      const res = evaluateRunEndAchievements(
        {
          characterId: 'CHR-01',
          endingId: 'END_01',
          finalGpa: 3.8,
          tierRank: 'S',
          absenceCount: 0,
          isVictory: true,
          completedTasksRatio: 0.9,
          runDurationMs: 9 * 60 * 1000,
        },
        unlocked
      )
      expect(res).toContain('ACH_105') // Tier S under 15m
      expect(res).toContain('ACH_106') // Tier S under 10m
      expect(res).not.toContain('ACH_107') // Tier S under 7m (was 9m)
    })

    it('unlocks fallacy run-end achievements ACH_121 and ACH_127', () => {
      const unlocked = new Set<AchievementId>()

      // Zero fallacy in deck on victory -> ACH_121
      const resClean = evaluateRunEndAchievements(
        {
          characterId: 'CHR-02',
          endingId: 'END_01',
          finalGpa: 3.5,
          tierRank: 'A',
          absenceCount: 0,
          isVictory: true,
          completedTasksRatio: 0.8,
          fallaciesInflowCount: 0,
        },
        unlocked
      )
      expect(resClean).toContain('ACH_121')

      // Tier S or A with fallacy in deck at run end -> ACH_127
      const resFallacyEnd = evaluateRunEndAchievements(
        {
          characterId: 'CHR-02',
          endingId: 'END_01',
          finalGpa: 3.5,
          tierRank: 'A',
          absenceCount: 0,
          isVictory: true,
          completedTasksRatio: 0.8,
          deckContainsFallacy: true,
        },
        unlocked
      )
      expect(resFallacyEnd).toContain('ACH_127')
    })
  })

  describe('Retroactive Reconciliation (reconcileRetroactiveAchievements)', () => {
    it('reconciles completed runs count (ACH_109 to ACH_112)', () => {
      const mockRuns: RunSummary[] = Array.from({ length: 16 }, (_, i) => ({
        runId: `RUN-${i}`,
        characterId: 'CHR-01',
        endingId: 'END_01',
        finalGpa: 3.5,
        finalScore: 80,
        finalStress: 2,
        finalEnergy: 5,
        finalJoy: 7,
        completedTasksCount: 4,
        date: '2026-11-10',
        isVictory: true,
        finalCycle: 16,
        finalPhase: 'Malam',
        absenceCount: 0,
        finalDeck: ['TEK_01'],
      }))

      const archive = {
        unlockedEndings: ['END_01' as EndingId],
        completedRuns: mockRuns,
      }

      const unlocked = reconcileRetroactiveAchievements(archive)
      expect(unlocked).toContain('ACH_109') // 5 runs
      expect(unlocked).toContain('ACH_110') // 15 runs
      expect(unlocked).not.toContain('ACH_111') // 30 runs
    })

    it('reconciles all 6 regular and 6 expert character completions', () => {
      const regularChars: CharacterId[] = ['CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06']
      const expertChars: CharacterId[] = ['CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12']

      const runs: RunSummary[] = [...regularChars, ...expertChars].map((cid, i) => ({
        runId: `RUN-${i}`,
        characterId: cid,
        endingId: 'END_01',
        finalGpa: 3.5,
        finalScore: 80,
        finalStress: 2,
        finalEnergy: 5,
        finalJoy: 7,
        completedTasksCount: 4,
        date: '2026-11-10',
        isVictory: true,
        finalCycle: 16,
        finalPhase: 'Malam',
        absenceCount: 0,
        finalDeck: [],
      }))

      const archive = {
        unlockedEndings: ['END_01' as EndingId],
        completedRuns: runs,
      }

      const unlocked = reconcileRetroactiveAchievements(archive)
      expect(unlocked).toContain('ACH_085') // Regular team completed
      expect(unlocked).toContain('ACH_086') // Expert team completed
      expect(unlocked).toContain('ACH_087') // All 12 characters completed
    })

    it('unlocks ACH_100 (Mahasiswa Legendaris Kampus) when all other achievements are unlocked', () => {
      const allOtherIds = ACHIEVEMENTS_DATA.filter((a) => a.id !== 'ACH_100').map((a) => a.id)
      const archive = {
        unlockedEndings: ['END_01' as EndingId],
        completedRuns: [],
        unlockedAchievements: allOtherIds,
      }

      const unlocked = reconcileRetroactiveAchievements(archive)
      expect(unlocked).toContain('ACH_100')
    })
  })
})
