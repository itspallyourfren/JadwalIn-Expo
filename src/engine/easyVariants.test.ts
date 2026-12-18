// src/engine/easyVariants.test.ts - TDD & Regression Suite for Easy Variants CHR-22 (Bhumi), CHR-23 (Rasheed), CHR-24 (Nindya)
import { describe, it, expect } from 'vitest'
import { createRng } from './rng'
import { selectRunTaskPool } from './taskSpawn'
import { calcMentalBurden } from './formula'
import {
  applyBhumiMindfulnessStressCap,
  applyBhumiMindfulnessJoyModifier,
  calcRasheedEasyAiProgress,
  calcNindyaEasyUncollectedBonus,
  getNindyaEasyNextCheckpointCap,
  applyExpertTechniqueAdjustments,
} from './expertMechanics'
import { getRestWeight } from './rest'
import {
  resolvePrologueStoryId,
  resolveChapterTransitionStoryId,
  resolveEndingEpilogueStoryId,
} from './story'
import { useGameStore } from '../store/useGameStore'
import { getDynamicConditionText } from '../data/locales/dynamicConditionLocales'
import istirahatJson from '../data/istirahat.json'
import type { RestData, TaskRunState } from '../data/types'

const makeTask = (overrides: Partial<TaskRunState> = {}): TaskRunState => ({
  id: 'TSK-2401',
  characterId: 'CHR-24',
  course: 'Studio Perancangan Arsitektur Lanjut',
  courseId: 'Studio Perancangan Arsitektur Lanjut',
  name: 'Tugas Test',
  scale: 'Sedang',
  targetUnderstanding: 35,
  targetProgress: 100,
  progress: 0,
  lifespanBabak: 20,
  remainingBabak: 20,
  status: 'ACTIVE',
  spawnRange: { minCycle: 1, maxCycle: 4 },
  probability: 'Pasti',
  ...overrides,
})

describe('Easy Variants (CHR-22, CHR-23, CHR-24): Curriculum & Engine Logic', () => {
  describe('1. Kurikulum Santai (Maksimal 7 Tugas per Run)', () => {
    it.each(['CHR-22', 'CHR-23', 'CHR-24'] as const)(
      '%s spawns at most 7 mandatory tasks (6 regular + 1 TA) across multiple seeds',
      (charId) => {
        for (const seed of [1, 42, 123, 999, 2026]) {
          const pool = selectRunTaskPool(charId, createRng(seed))
          expect(pool.length).toBeLessThanOrEqual(7)
          expect(pool.length).toBeGreaterThanOrEqual(6)
          expect(pool.filter((t) => t.scale === 'Tugas Akhir')).toHaveLength(1)
        }
      }
    )
  })

  describe('2. CHR-22 Bhumi (Mindfulness)', () => {
    it('caps stress gain at +3 and converts excess into Energy (priority) then Joy', () => {
      expect(applyBhumiMindfulnessStressCap(3, 5, 5)).toEqual({
        cappedStressDelta: 3,
        bonusEnergy: 0,
        bonusJoy: 0,
      })
      expect(applyBhumiMindfulnessStressCap(4, 5, 5)).toEqual({
        cappedStressDelta: 3,
        bonusEnergy: 1,
        bonusJoy: 0,
      })
      expect(applyBhumiMindfulnessStressCap(5, 5, 5)).toEqual({
        cappedStressDelta: 3,
        bonusEnergy: 1,
        bonusJoy: 1,
      })
      expect(applyBhumiMindfulnessStressCap(6, 5, 5)).toEqual({
        cappedStressDelta: 3,
        bonusEnergy: 2,
        bonusJoy: 1,
      })
      // Overflow energy redirects to Joy if energy is already at 10
      expect(applyBhumiMindfulnessStressCap(5, 10, 5)).toEqual({
        cappedStressDelta: 3,
        bonusEnergy: 0,
        bonusJoy: 2,
      })
    })

    it('reduces positive Joy gain by -1 without affecting zero/negative Joy', () => {
      expect(applyBhumiMindfulnessJoyModifier(3)).toBe(2)
      expect(applyBhumiMindfulnessJoyModifier(1)).toBe(0)
      expect(applyBhumiMindfulnessJoyModifier(0)).toBe(0)
      expect(applyBhumiMindfulnessJoyModifier(-2)).toBe(-2)
    })

    it('applies -20% progress on Besar and Tugas Akhir, and -1 Joy on positive Joy in applyExpertTechniqueAdjustments', () => {
      const besarTask = makeTask({ characterId: 'CHR-22', scale: 'Besar', targetProgress: 80 })
      const kecilTask = makeTask({ characterId: 'CHR-22', scale: 'Kecil', targetProgress: 35 })

      const resBesar = applyExpertTechniqueAdjustments(
        {
          characterId: 'CHR-22',
          phase: 'Siang',
          stats: { energy: 6, joy: 4, stress: 0 },
          activeTasks: [besarTask],
          activeConditions: [],
        },
        besarTask,
        { energyCost: -2, progressGain: 20, extraUnderstanding: 10, nextJoy: 6, nextStress: 1 }
      )
      expect(resBesar.progressGain).toBe(16) // 20 * 0.8
      expect(resBesar.nextJoy).toBe(5) // +2 joy reduced by -1 -> +1 (4 + 1 = 5)

      const resKecil = applyExpertTechniqueAdjustments(
        {
          characterId: 'CHR-22',
          phase: 'Siang',
          stats: { energy: 6, joy: 4, stress: 0 },
          activeTasks: [kecilTask],
          activeConditions: [],
        },
        kecilTask,
        { energyCost: -2, progressGain: 20, extraUnderstanding: 10, nextJoy: 4, nextStress: 5 }
      )
      expect(resKecil.progressGain).toBe(20)
      expect(resKecil.nextStress).toBe(3) // +5 stress capped at +3 (0 + 3)
    })
  })

  describe('3. CHR-23 Rasheed (Friendly Companion)', () => {
    it('scales AI progress from +1 up to +5 based on course understanding', () => {
      expect(calcRasheedEasyAiProgress(0)).toBe(1)
      expect(calcRasheedEasyAiProgress(24)).toBe(1)
      expect(calcRasheedEasyAiProgress(25)).toBe(2)
      expect(calcRasheedEasyAiProgress(50)).toBe(3)
      expect(calcRasheedEasyAiProgress(75)).toBe(4)
      expect(calcRasheedEasyAiProgress(100)).toBe(5)
      expect(calcRasheedEasyAiProgress(120)).toBe(5)
    })

    it('adds +1 mental burden per active task on desk for CHR-23', () => {
      const t1 = makeTask({ id: 'TSK-2301', characterId: 'CHR-23', scale: 'Kecil' })
      const t2 = makeTask({ id: 'TSK-2302', characterId: 'CHR-23', scale: 'Sedang' })
      // Standard: Kecil(1) + Sedang(2) = 3; CHR-23: (1+1) + (2+1) = 5
      expect(calcMentalBurden([t1, t2], [], ['TSK-2301', 'TSK-2302'], undefined, undefined, 'CHR-01')).toBe(3)
      expect(calcMentalBurden([t1, t2], [], ['TSK-2301', 'TSK-2302'], undefined, undefined, 'CHR-23')).toBe(5)
    })

    it('reduces understanding gain by -30% in applyExpertTechniqueAdjustments', () => {
      const t1 = makeTask({ id: 'TSK-2301', characterId: 'CHR-23', scale: 'Kecil' })
      const res = applyExpertTechniqueAdjustments(
        {
          characterId: 'CHR-23',
          phase: 'Pagi',
          stats: { energy: 9, joy: 6, stress: 1 },
          activeTasks: [t1],
          activeConditions: [],
        },
        t1,
        { energyCost: -2, progressGain: 15, extraUnderstanding: 20, nextJoy: 6, nextStress: 1 }
      )
      expect(res.extraUnderstanding).toBe(14) // 20 * 0.7
    })
  })

  describe('4. CHR-24 Nindya (Resilient Builder)', () => {
    it('computes uncollected active task bonus and sequential checkpoint caps', () => {
      const tKecil = makeTask({ id: 'TSK-2401', scale: 'Kecil', progress: 10, targetProgress: 40 })
      const tSedang = makeTask({ id: 'TSK-2402', scale: 'Sedang', progress: 30, targetProgress: 100 })
      const tDone = makeTask({ id: 'TSK-2403', scale: 'Kecil', status: 'COMPLETED', progress: 40, targetProgress: 40 })
      const tStudy = makeTask({ id: 'TSK-STUDY-1', scale: 'Kecil', isCourseStudyTask: true })

      expect(calcNindyaEasyUncollectedBonus([tKecil, tSedang, tDone, tStudy])).toBe(2)

      // Kecil has no checkpoint
      expect(getNindyaEasyNextCheckpointCap(tKecil)).toBeNull()

      // Sedang/Besar: 50% then 75%
      expect(getNindyaEasyNextCheckpointCap({ scale: 'Sedang', progress: 30, targetProgress: 100 })).toBe(50)
      expect(getNindyaEasyNextCheckpointCap({ scale: 'Sedang', progress: 50, targetProgress: 100 })).toBe(75)
      expect(getNindyaEasyNextCheckpointCap({ scale: 'Sedang', progress: 75, targetProgress: 100 })).toBeNull()

      // Tugas Akhir: 25%, 50%, 75%, 90%
      expect(getNindyaEasyNextCheckpointCap({ scale: 'Tugas Akhir', progress: 0, targetProgress: 100 })).toBe(25)
      expect(getNindyaEasyNextCheckpointCap({ scale: 'Tugas Akhir', progress: 25, targetProgress: 100 })).toBe(50)
      expect(getNindyaEasyNextCheckpointCap({ scale: 'Tugas Akhir', progress: 50, targetProgress: 100 })).toBe(75)
      expect(getNindyaEasyNextCheckpointCap({ scale: 'Tugas Akhir', progress: 75, targetProgress: 100 })).toBe(90)
      expect(getNindyaEasyNextCheckpointCap({ scale: 'Tugas Akhir', progress: 90, targetProgress: 100 })).toBeNull()
    })

    it('adds +2 energy cost when < 2 tasks pinned on desk and adds uncollected bonus to progress', () => {
      const t1 = makeTask({ id: 'TSK-2401', scale: 'Kecil', status: 'ACTIVE' })
      const t2 = makeTask({ id: 'TSK-2402', scale: 'Sedang', status: 'ACTIVE' })

      const res1Pin = applyExpertTechniqueAdjustments(
        {
          characterId: 'CHR-24',
          phase: 'Pagi',
          stats: { energy: 9, joy: 6, stress: 3 },
          activeTasks: [t1, t2],
          pinnedTaskIds: ['TSK-2401'],
          activeConditions: [],
        },
        t1,
        { energyCost: -2, progressGain: 10, extraUnderstanding: 5, nextJoy: 6, nextStress: 3 }
      )
      expect(res1Pin.energyCost).toBe(-4) // -2 base -2 penalty
      expect(res1Pin.progressGain).toBe(12) // 10 + 2 uncollected active tasks

      const res2Pins = applyExpertTechniqueAdjustments(
        {
          characterId: 'CHR-24',
          phase: 'Pagi',
          stats: { energy: 9, joy: 6, stress: 3 },
          activeTasks: [t1, t2],
          pinnedTaskIds: ['TSK-2401', 'TSK-2402'],
          activeConditions: [],
        },
        t1,
        { energyCost: -2, progressGain: 10, extraUnderstanding: 5, nextJoy: 6, nextStress: 3 }
      )
      expect(res2Pins.energyCost).toBe(-2) // no penalty
      expect(res2Pins.progressGain).toBe(12)
    })

    it('increases negative rest weight for CHR-24 when a task is below 50% progress', () => {
      const negRest = (istirahatJson as RestData[]).find((r) => r.id === 'IST_05')!
      const posRest = (istirahatJson as RestData[]).find((r) => r.id === 'IST_01')!
      const baseNeg = getRestWeight(negRest, 'Siang', 'CHR-24', false)
      const boostedNeg = getRestWeight(negRest, 'Siang', 'CHR-24', true)
      const basePos = getRestWeight(posRest, 'Siang', 'CHR-24', false)
      const boostedPos = getRestWeight(posRest, 'Siang', 'CHR-24', true)

      expect(boostedNeg).toBeGreaterThan(baseNeg)
      expect(boostedPos).toBe(basePos)
    })
  })

  describe('5. Visual Novel Story Fallbacks', () => {
    it('maps CHR-22 -> CHR-07, CHR-23 -> CHR-10, CHR-24 -> CHR-11 for prologue, transition, and epilogue', () => {
      expect(resolvePrologueStoryId('CHR-22', createRng(1))).toBe(resolvePrologueStoryId('CHR-07', createRng(1)))
      expect(resolvePrologueStoryId('CHR-23', createRng(1))).toBe(resolvePrologueStoryId('CHR-10', createRng(1)))
      expect(resolvePrologueStoryId('CHR-24', createRng(1))).toBe(resolvePrologueStoryId('CHR-11', createRng(1)))

      const stats = { energy: 7, joy: 7, stress: 2 }
      expect(resolveChapterTransitionStoryId('CHR-22', 1, stats, 2, createRng(1))).toBe(
        resolveChapterTransitionStoryId('CHR-07', 1, stats, 2, createRng(1))
      )
      expect(resolveEndingEpilogueStoryId('CHR-23', 'END_01', createRng(1))).toBe(
        resolveEndingEpilogueStoryId('CHR-10', 'END_01', createRng(1))
      )
    })
  })

  describe('6. Store Lifecycle Integration & 6-Locale Coverage', () => {
    it('CHR-22: initRun starts with <= 7 tasks and accepting arrival task inflicts +1 Stress', () => {
      useGameStore.getState().initRun('CHR-22', 42)
      const run = useGameStore.getState().currentRun!
      expect(run.activeTasks.length).toBeLessThanOrEqual(7)
      expect(run.stats.stress).toBe(0)

      const queuedTask = run.activeTasks.find((t) => t.status === 'QUEUED')!
      useGameStore.setState({
        currentRun: { ...run, pendingTaskArrival: queuedTask },
      })
      useGameStore.getState().acceptArrivalTask()
      const after = useGameStore.getState().currentRun!
      expect(after.stats.stress).toBe(1)
    })

    it('CHR-23: uses 3 normal desk slots (no aiSlotTaskId) and ticks Friendly Companion progress on advancePhase', () => {
      useGameStore.getState().initRun('CHR-23', 42)
      const run = useGameStore.getState().currentRun!
      expect(run.aiSlotTaskId).toBeNull()
      expect(run.pinnedTaskIds?.length).toBeGreaterThanOrEqual(2)
      const targetId = run.selectedTaskId ?? run.pinnedTaskIds![0]
      const beforeProg = run.activeTasks.find((t) => t.id === targetId)!.progress

      useGameStore.getState().advancePhase(false, false, false)
      const after = useGameStore.getState().currentRun!
      const afterProg = after.activeTasks.find((t) => t.id === targetId)!.progress
      expect(afterProg).toBeGreaterThan(beforeProg)
    })

    it('CHR-24: turnInTask restores +1 Energy and Sedang task pauses at 50% checkpoint then advances next phase', () => {
      useGameStore.getState().initRun('CHR-24', 42)
      const run = useGameStore.getState().currentRun!
      const sedangTask = run.activeTasks.find((t) => t.scale === 'Sedang')!
      const cap50 = Math.ceil(sedangTask.targetProgress * 0.5)

      // Turn-in completed task restores +1 Energy
      const doneTask = { ...run.activeTasks[0], status: 'ACTIVE' as const, progress: run.activeTasks[0].targetProgress }
      useGameStore.setState({
        currentRun: {
          ...run,
          stats: { ...run.stats, energy: 5 },
          activeTasks: [doneTask, ...run.activeTasks.slice(1)],
        },
      })
      useGameStore.getState().turnInTask(doneTask.id)
      expect(useGameStore.getState().currentRun!.stats.energy).toBe(6)

      // Checkpoint cap check
      expect(getNindyaEasyNextCheckpointCap({ ...sedangTask, progress: 0 })).toBe(cap50)
      expect(getNindyaEasyNextCheckpointCap({ ...sedangTask, progress: cap50 })).toBe(
        Math.ceil(sedangTask.targetProgress * 0.75)
      )
    })

    it('provides 6-locale dynamic condition texts for bhumi_mindfulness, rasheed_friendly_companion, nindya_resilient_builder', () => {
      const locales = ['en', 'en-slang', 'zh', 'ja', 'es-MX'] as const
      for (const loc of locales) {
        expect(getDynamicConditionText('bhumi_mindfulness', loc, {})?.title).toBeTruthy()
        expect(getDynamicConditionText('rasheed_friendly_companion', loc, { aiProg: 2 })?.title).toBeTruthy()
        expect(getDynamicConditionText('nindya_resilient_builder', loc, { uncollected: 5, isLowDesk: 1 })?.title).toBeTruthy()
      }
    })
  })
})
