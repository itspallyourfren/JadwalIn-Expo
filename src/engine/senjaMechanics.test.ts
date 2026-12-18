// src/engine/senjaMechanics.test.ts - Comprehensive Pure Engine Tests for CHR-14 Senja (Memoire)
import { describe, it, expect } from 'vitest'
import { createRng } from './rng'
import { calcProgressMultiplier, canClutchSubmitTask } from './formula'
import { rollGrade } from './grade'
import {
  advanceSenjaResilience,
  applyAvoidantRuminationSetback,
  calcSenjaCardStressDelta,
  calcSenjaIcebergFlatBonus,
  calcSenjaStartOfPhasePassiveStress,
  captureSenjaPhotoSnapshot,
  exhaustHandForClaustrum,
  getSenjaNostalgiaStatus,
  isSenjaBannedCard,
  isSenjaHighStressImmune,
  isSenjaNostalgiaReady,
  pickNextSenjaTitle,
  resolveSenjaMemoryTagStatus,
  resolveSenjaNostalgiaTimeLeap,
  rollSenjaNegativeThought,
} from './senjaMechanics'
import type { ActiveRunState } from '../data/types'

const makeSenjaRun = (overrides: Partial<ActiveRunState> = {}): ActiveRunState => ({
  seed: 12345,
  rngState: 12345,
  gameState: 'STATE_ACTION_SELECT',
  characterId: 'CHR-14',
  cycle: 5,
  phase: 'Siang',
  stats: { energy: 4, joy: 4, stress: 7 },
  activeTasks: [
    {
      id: 'TSK-1401',
      characterId: 'CHR-14',
      course: 'Sinematografi & Tata Kamera Analog',
      name: 'Uji Exposure Film 35mm',
      scale: 'Kecil',
      targetUnderstanding: 12,
      targetProgress: 12,
      progress: 8,
      lifespanBabak: 32,
      remainingBabak: 20,
      status: 'ACTIVE',
      spawnRange: { minCycle: 1, maxCycle: 3 },
      probability: 'Pasti',
    },
    {
      id: 'TSK-1426',
      characterId: 'CHR-14',
      course: 'Sinematografi & Tata Kamera Analog',
      name: 'Produksi Film Pendek 16mm',
      scale: 'Tugas Akhir',
      targetUnderstanding: 200,
      targetProgress: 240,
      progress: 210,
      lifespanBabak: 64,
      remainingBabak: 45,
      status: 'ACTIVE',
      spawnRange: { minCycle: 3, maxCycle: 16 },
      probability: 'Pool TA (Pasti)',
    },
  ],
  pinnedTaskIds: ['TSK-1401', 'TSK-1426'],
  courseUnderstanding: {
    'Sinematografi & Tata Kamera Analog': 150,
  },
  deck: ['TEK_01', 'TEK_03', 'TEK_04', 'TEK_07', 'TEK_08', 'TEK_09', 'TEK_10'],
  drawPile: ['TEK_07', 'TEK_08', 'TEK_09', 'TEK_10'],
  hand: ['TEK_01', 'TEK_03', 'TEK_04'],
  discardPile: [],
  exhaustPile: [],
  rerollsLeft: 2,
  thinningUsed: false,
  absenceCount: 0,
  burnoutStreak: 0,
  apathyStreak: 0,
  activeConditions: [],
  selectedTaskId: 'TSK-1401',
  lectureActive: false,
  pendingEventId: null,
  actionHistory: [],
  finalEndingId: null,
  finalGpa: 0,
  finalScore: 0,
  senjaFilmRollsLeft: 5,
  senjaAlbum: [],
  senjaVisitedPhases: { '1-Pagi': 1, '5-Siang': 1 },
  senjaResilienceBonusPct: 10,
  senjaIcebergStacks: 0,
  senjaRuminationTurnsLeft: 0,
  senjaRuminationSeenNegatives: [],
  senjaPermanentTitles: [],
  ...overrides,
})

describe('CHR-14 Senja (Memoire) Pure Engine', () => {
  it('enforces high-stress immunity on progress multiplier, grade rolling, and locks 85% clutch submit', () => {
    expect(isSenjaHighStressImmune('CHR-14')).toBe(true)
    expect(calcProgressMultiplier(0, 10, 'CHR-14')).toBe(1.0)
    expect(calcProgressMultiplier(0, 10, 'CHR-01')).toBe(0.65)

    // Roll grade with stress 10 & understanding 120 stays A for CHR-14 (unlike regular characters capped at 100%)
    const rng = createRng(99)
    expect(rollGrade(120, false, 4, 10, rng, undefined, 'CHR-14')).toBe('A')

    const run = makeSenjaRun()
    expect(canClutchSubmitTask(run, run.activeTasks[1])).toBe(false)
  })

  it('identifies the 5 banned study technique cards for Senja', () => {
    expect(isSenjaBannedCard('TEK_02')).toBe(true)
    expect(isSenjaBannedCard('TEK_06')).toBe(true)
    expect(isSenjaBannedCard('TEK_15')).toBe(true)
    expect(isSenjaBannedCard('TEK_19')).toBe(true)
    expect(isSenjaBannedCard('TEK_24')).toBe(true)
    expect(isSenjaBannedCard('TEK_01')).toBe(false)
  })

  it('captures up to 3 photos in Album across 5 film rolls and burns excess shots', () => {
    let run = makeSenjaRun()
    for (let i = 1; i <= 3; i++) {
      const cap = captureSenjaPhotoSnapshot({ ...run, cycle: i })
      expect(cap.ok).toBe(true)
      expect(cap.burned).toBe(false)
      expect(cap.album).toHaveLength(i)
      run = { ...run, senjaFilmRollsLeft: cap.filmRollsLeft, senjaAlbum: cap.album }
    }
    expect(run.senjaFilmRollsLeft).toBe(2)

    // 4th photo when album is 3/3 burns the film roll!
    const burnedShot = captureSenjaPhotoSnapshot(run)
    expect(burnedShot.ok).toBe(true)
    expect(burnedShot.burned).toBe(true)
    expect(burnedShot.filmRollsLeft).toBe(1)
    expect(burnedShot.album).toHaveLength(3)
  })

  it('activates Nostalgia at Stress 10 step 2/3 (burnoutStreak >= 1) and reports exact readiness status across all states', () => {
    const photoRun = makeSenjaRun({ cycle: 2, phase: 'Pagi', stats: { energy: 6, joy: 7, stress: 2 }, hand: ['TEK_01', 'TEK_03', 'TEK_08'] })
    const cap = captureSenjaPhotoSnapshot(photoRun)

    // Idle with & without photo
    expect(getSenjaNostalgiaStatus(makeSenjaRun({ senjaAlbum: [] })).state).toBe('IDLE_NO_PHOTO')
    expect(getSenjaNostalgiaStatus(makeSenjaRun({ senjaAlbum: cap.album })).state).toBe('IDLE_HAS_PHOTO')

    // Phase 1 at Stress 10 (burnoutStreak: 0 -> HUD 1/3): still charging
    const firstStressRun = makeSenjaRun({
      cycle: 7,
      phase: 'Malam',
      stats: { energy: 1, joy: 2, stress: 10 },
      burnoutStreak: 0,
      senjaAlbum: cap.album,
    })
    expect(isSenjaNostalgiaReady(firstStressRun)).toBe(false)
    expect(getSenjaNostalgiaStatus(firstStressRun)).toMatchObject({
      ready: false,
      state: 'CHARGING_STRESS',
      stressStep: 1,
      isImminentFail: false,
    })

    // Phase 2 at Stress 10 (burnoutStreak: 1 -> HUD 2/3): Nostalgia unlocks safely before Burnout 3/3!
    const readyRun = { ...firstStressRun, burnoutStreak: 1 }
    expect(isSenjaNostalgiaReady(readyRun)).toBe(true)
    expect(getSenjaNostalgiaStatus(readyRun)).toMatchObject({
      ready: true,
      state: 'READY_STREAK',
      stressStep: 2,
      isImminentFail: false,
    })

    // Phase 3 at Stress 10 (burnoutStreak: 2 -> HUD 3/3): Still ready, flagged as imminent fail
    const criticalRun = { ...firstStressRun, burnoutStreak: 2 }
    expect(isSenjaNostalgiaReady(criticalRun)).toBe(true)
    expect(getSenjaNostalgiaStatus(criticalRun)).toMatchObject({
      ready: true,
      state: 'READY_CRITICAL',
      stressStep: 3,
      isImminentFail: true,
    })

    // Dual crash (Stress 10 & Joy 0 simultaneously) unlocks immediately
    const dualRun = {
      ...firstStressRun,
      stats: { energy: 4, joy: 0, stress: 10 },
      burnoutStreak: 0,
      apathyStreak: 0,
    }
    expect(isSenjaNostalgiaReady(dualRun)).toBe(true)
    expect(getSenjaNostalgiaStatus(dualRun).state).toBe('READY_DUAL')

    // Joy 0 charging (1/4) -> ready at 2/4 (apathyStreak: 1) -> critical at 4/4 (apathyStreak: 3)
    expect(
      getSenjaNostalgiaStatus({
        ...firstStressRun,
        stats: { energy: 4, joy: 0, stress: 2 },
        burnoutStreak: 0,
        apathyStreak: 0,
      })
    ).toMatchObject({ ready: false, state: 'CHARGING_JOY', joyStep: 1 })
    expect(
      getSenjaNostalgiaStatus({
        ...firstStressRun,
        stats: { energy: 4, joy: 0, stress: 2 },
        burnoutStreak: 0,
        apathyStreak: 1,
      })
    ).toMatchObject({ ready: true, state: 'READY_STREAK', joyStep: 2, isImminentFail: false })
    expect(
      getSenjaNostalgiaStatus({
        ...firstStressRun,
        stats: { energy: 4, joy: 0, stress: 2 },
        burnoutStreak: 0,
        apathyStreak: 3,
      })
    ).toMatchObject({ ready: true, state: 'READY_CRITICAL', joyStep: 4, isImminentFail: true })

    // Trigger met but Album empty -> locked with NEED_PHOTO explanation
    const missingPhotoStatus = getSenjaNostalgiaStatus({
      ...firstStressRun,
      stats: { energy: 4, joy: 0, stress: 10 },
      burnoutStreak: 2,
      apathyStreak: 2,
      senjaAlbum: [],
    })
    expect(missingPhotoStatus.ready).toBe(false)
    expect(missingPhotoStatus.state).toBe('NEED_PHOTO')
    expect(missingPhotoStatus.isImminentFail).toBe(true)

    const leap = resolveSenjaNostalgiaTimeLeap(
      {
        ...readyRun,
        activeTasks: [
          {
            ...readyRun.activeTasks[0],
            hardDeadlineCycle: 9,
            hardDeadlinePhase: 'Siang',
            remainingBabak: 1,
          },
          {
            id: 'TSK-1409',
            characterId: 'CHR-14',
            course: 'Penyutradaraan Film Fiksi',
            name: 'Expired Task Before Leap',
            scale: 'Sedang',
            targetUnderstanding: 20,
            targetProgress: 24,
            progress: 5,
            lifespanBabak: 40,
            remainingBabak: 0,
            status: 'EXPIRED',
            hardDeadlineCycle: 6,
            hardDeadlinePhase: 'Malam',
            spawnRange: { minCycle: 3, maxCycle: 8 },
            probability: 'Pasti',
          },
          readyRun.activeTasks[1],
        ],
      },
      cap.album[0].id
    )
    expect(leap.ok).toBe(true)
    expect(leap.nextRun.cycle).toBe(2)
    expect(leap.nextRun.phase).toBe('Pagi')
    expect(leap.nextRun.stats).toEqual({ energy: 6, joy: 7, stress: 2 })
    expect(leap.nextRun.hand).toEqual(['TEK_01', 'TEK_03', 'TEK_08'])
    // Progress & course understanding preserved, and stage-bound deadlines recalculate to Cycle 2 Pagi!
    expect(leap.nextRun.activeTasks[0].progress).toBe(8)
    expect(leap.nextRun.activeTasks[0].remainingBabak).toBe(30) // C2 Pagi -> C9 Siang = 30 babak
    expect(leap.nextRun.activeTasks[1].status).toBe('ACTIVE') // Expired at C7, reopened at C2 Pagi!
    expect(leap.nextRun.activeTasks[1].remainingBabak).toBe(20) // C2 Pagi -> C6 Malam = 20 babak
    expect(leap.nextRun.courseUnderstanding['Sinematografi & Tata Kamera Analog']).toBe(150)
    // Photo consumed & Rumination activated for 4 turns
    expect(leap.nextRun.senjaAlbum).toHaveLength(0)
    expect(leap.nextRun.senjaRuminationTurnsLeft).toBe(4)
    expect(leap.nextRun.burnoutStreak).toBe(0)
    // Revisiting 2-Pagi grants +1.5% Resilience (base 1% + 0.5% revisit) if visited before, or +1% if first time
    expect(leap.nextRun.senjaResilienceBonusPct).toBeGreaterThanOrEqual(11)
  })

  it('stacks Resilience (+1% new phase, +1.5%+ repeat phase, capped at 80%) and Iceberg (+2 flat per exhaust)', () => {
    const step1 = advanceSenjaResilience({}, 0, 3, 'Pagi')
    expect(step1.gainPct).toBe(1)
    expect(step1.isRevisit).toBe(false)

    const step2 = advanceSenjaResilience(step1.nextVisitedPhases, step1.nextResilienceBonusPct, 3, 'Pagi')
    expect(step2.gainPct).toBe(1.5)
    expect(step2.isRevisit).toBe(true)
    expect(step2.nextResilienceBonusPct).toBe(2.5)

    // Cap at 80%
    const capped = advanceSenjaResilience({}, 79.5, 4, 'Siang')
    expect(capped.nextResilienceBonusPct).toBe(80)
    expect(capped.gainPct).toBe(0.5)

    expect(calcSenjaIcebergFlatBonus(['TEK_01', 'TEK_03'])).toBe(4)
  })

  it('applies Senja 4 stress vulnerability rules accurately', () => {
    expect(calcSenjaCardStressDelta(-2, 'Pagi')).toBe(-1)
    expect(calcSenjaCardStressDelta(-1, 'Siang')).toBe(0)
    expect(calcSenjaCardStressDelta(2, 'Sore')).toBe(3)
    expect(calcSenjaCardStressDelta(2, 'Pagi')).toBe(2)

    const passive = calcSenjaStartOfPhasePassiveStress({
      targetPhase: 'Malam',
      joy: 4,
      pinnedActiveCount: 3,
    })
    expect(passive.extraStress).toBe(2)
  })

  it('handles Negative Thought rolling (20% normal vs 100% unique during Rumination) & Rumination effects', () => {
    const rng = createRng(42)
    const seen: ('NEG_01' | 'NEG_02' | 'NEG_03' | 'NEG_04' | 'NEG_05')[] = []
    for (let i = 0; i < 5; i++) {
      const picked = rollSenjaNegativeThought(true, seen, rng)
      expect(picked).not.toBeNull()
      if (picked) {
        expect(seen.includes(picked)).toBe(false)
        seen.push(picked)
      }
    }
    expect(seen).toHaveLength(5)
    expect(rollSenjaNegativeThought(true, seen, rng)).toBeNull()

    // Memorabilia Memory tag check
    expect(resolveSenjaMemoryTagStatus(2, -3)).toBe('POSITIVE_3X')
    expect(resolveSenjaMemoryTagStatus(5, -3)).toBe('NEGATIVE_EXHAUST')

    // Claustrum exhausts all non-NEG cards in hand
    const claustrum = exhaustHandForClaustrum(['TEK_01', 'FAL_01', 'NEG_02'], [], ['TEK_01', 'TEK_04'])
    expect(claustrum.exhaustedCards).toEqual(['TEK_01', 'FAL_01'])
    expect(claustrum.nextExhaustPile).toEqual(['TEK_01', 'FAL_01'])
    expect(claustrum.nextDiscardPile).toEqual(['TEK_04'])

    // Avoidant Rumination unpins desk and applies -20 progress setback without dropping any task or touching Tugas Akhir
    const baseTasks = makeSenjaRun().activeTasks
    const run = makeSenjaRun({
      activeTasks: [
        { ...baseTasks[0], progress: 25 },
        { ...baseTasks[1], scale: 'Tugas Akhir', status: 'ACTIVE', progress: 210 },
        {
          id: 'TSK-1402',
          characterId: 'CHR-14',
          course: 'Penyutradaraan Film Fiksi',
          name: 'Storyboard',
          scale: 'Kecil',
          targetUnderstanding: 12,
          targetProgress: 30,
          progress: 24,
          lifespanBabak: 32,
          remainingBabak: 20,
          status: 'ACTIVE',
          spawnRange: { minCycle: 1, maxCycle: 4 },
          probability: 'Pasti',
        },
      ],
    })
    const av = applyAvoidantRuminationSetback(
      run.activeTasks,
      run.pinnedTaskIds,
      run.selectedTaskId,
      2,
      20,
      rng
    )
    expect(av.affectedTasks).toHaveLength(2)
    expect(av.affectedTasks.some((t) => t.scale === 'Tugas Akhir')).toBe(false)
    expect(av.nextTasks.filter((t) => t.status === 'DROPPED')).toHaveLength(0)
    expect(av.nextPinnedTaskIds).toEqual([])
    expect(av.nextSelectedTaskId).toBeNull()
    expect(av.nextTasks.find((t) => t.id === 'TSK-1401')!.progress).toBe(5)
    expect(av.nextTasks.find((t) => t.id === 'TSK-1402')!.progress).toBe(4)
    expect(av.nextTasks.find((t) => t.scale === 'Tugas Akhir')!.progress).toBe(210)

    // Titled picks unique permanent title
    const title1 = pickNextSenjaTitle([], rng)
    expect(title1).not.toBeNull()
    const title2 = pickNextSenjaTitle([title1!], rng)
    expect(title2).not.toBe(title1)
  })
})
