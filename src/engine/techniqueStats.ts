// src/engine/techniqueStats.ts - Deterministic 5-Stat WYSIWYG & Visual State Calculator
import type { ActiveRunState, KarsaSinId, TaskId, TechniqueData, TechniqueId } from '../data/types'
import {
  CLOSING_PHASE_ENERGY_COST_MULT,
  CLOSING_PHASE_UNDERSTANDING_MULT,
  MENTAL_BURDEN_PENALTY_CAP,
  MENTAL_BURDEN_PENALTY_PER_POINT,
  MENTAL_BURDEN_THRESHOLD,
} from '../data/constants'
import { applyEventTechniqueModifiers } from './campusEvent'
import { applyExpertTechniqueAdjustments, type ExpertAdjustmentRun } from './expertMechanics'
import { calcHandFallacyModifiers } from './fallacy'
import { isFallacyCard } from '../data/fallacyCards'
import { isKarsaSinCard } from '../data/karsaCards'
import { isSenjaNegativeThoughtCard } from '../data/senjaCards'
import teknikJson from '../data/teknik.json'
import { calcMentalBurden, calcProgressMultiplier, getCourseUnderstandingCap, getTaskEffectiveRemainingBabak } from './formula'
import { resolveKarsaGluttonyAggregate } from './karsaMechanics'
import { checkIsPreviousActionStudy } from './technique'

export const getEnergyColor = (baseEnergy: number, currentEnergy: number): string => {
  // Positive energy gain (when base was non-positive) -> Green
  if (currentEnergy > 0 && baseEnergy <= 0) return '#16a34a'

  const baseCost = baseEnergy < 0 ? Math.abs(baseEnergy) : 0
  const currentCost = currentEnergy < 0 ? Math.abs(currentEnergy) : 0

  // Cost reduced / cheaper (diskon energi) -> Green (#16a34a)
  if (currentCost < baseCost) return '#16a34a'

  // Cost increased / more expensive (penalti energi) -> Red (#ff3600)
  if (currentCost > baseCost) return '#ff3600'

  // Standard unaltered cost -> Blue (#5170ff)
  return '#5170ff'
}

export type StatOutcomeStatus = 'buff' | 'debuff' | 'neutral'

export interface EffectiveCardStats {
  energy: number
  joy: number
  stress: number
  understanding: number
  progress: number
  status: {
    energy: StatOutcomeStatus
    joy: StatOutcomeStatus
    stress: StatOutcomeStatus
    understanding: StatOutcomeStatus
    progress: StatOutcomeStatus
  }
}

export const getStatColor = (
  statType: 'energy' | 'joy' | 'stress' | 'understanding' | 'progress',
  status: StatOutcomeStatus
): string => {
  if (status === 'buff') return '#16a34a'
  if (status === 'debuff') return '#ff3600'
  switch (statType) {
    case 'energy': return '#5170ff'
    case 'joy': return '#f0e714'
    case 'stress': return '#ff3600'
    case 'understanding': return '#ff976a'
    case 'progress': return '#ff73fe'
  }
}

export const calcEffectiveCardEnergy = (
  card: TechniqueData,
  run: Pick<ActiveRunState, 'characterId' | 'phase' | 'activeConditions' | 'activeTasks' | 'stats' | 'actionHistory' | 'endgamePhase'> &
    Partial<
      Pick<
        ActiveRunState,
        | 'pinnedTaskIds'
        | 'isStudioCharrette'
        | 'isStudioHangover'
        | 'cycle'
        | 'isOverwhelmed'
        | 'judgementCyclesLeft'
        | 'piaActiveReaction'
        | 'senjaRuminationTurnsLeft'
        | 'senjaTitledFlatOnlyTurns'
        | 'karsaActiveMask'
        | 'karsaIsInFinale'
      >
    > & { hand?: TechniqueId[] },
  targetTaskId?: TaskId | null,
  isFree?: boolean,
  _karsaMaskOverride?: KarsaSinId | null
): number => {
  // Only the currently equipped run.karsaActiveMask governs card Energy (hand mask equips after play).
  const effectiveRun = run
  const isTitledFlatOnly =
    run.characterId === 'CHR-14' &&
    (run.senjaRuminationTurnsLeft ?? 0) === 0 &&
    (run.senjaTitledFlatOnlyTurns ?? 0) > 0
  if ((!isTitledFlatOnly && isFree) || card.id === 'TEK_36') return 0

  let energyCost = card.energy
  const hasBuff = (key: string) => run.activeConditions?.some((c) => c.key === key)

  // 1. General character & condition modifications
  if (run.characterId === 'CHR-01' && run.phase === 'Malam') energyCost -= 1
  if (hasBuff('debuff_binge_watch') && energyCost < 0) energyCost -= 1
  if (hasBuff('debuff_late_hangout') && energyCost < 0) energyCost = energyCost * 2
  if (hasBuff('theZone') && energyCost < 0) energyCost += 1
  if (run.characterId === 'CHR-06' && hasBuff('theZone') && energyCost < 0) energyCost += 2
  if (hasBuff('buff_time_blocking') && energyCost < 0) energyCost += 1

  if (run.phase === 'Pagi' && hasBuff('buff_ivy_lee') && energyCost < 0) {
    energyCost = Math.min(0, energyCost + 1)
  }

  // 2. Specific card overrides (disabled if Senja Titled Normal flat-only debuff is active)
  const targetTask = run.activeTasks?.find((t) => t.id === targetTaskId) ??
    run.activeTasks?.find((t) => t.status === 'ACTIVE')

  if (!isTitledFlatOnly) {
    if (card.id === 'TEK_31') {
      const curProg = targetTask?.progress ?? 0
      const targetProg = targetTask?.targetProgress ?? 100
      if (targetProg > 0 && curProg / targetProg < 0.25) {
        energyCost = 0
      }
    }

    if (card.id === 'TEK_32' && checkIsPreviousActionStudy(run as ActiveRunState)) {
      energyCost = 2 // +2 energy refund
    }

    if (card.id === 'TEK_33') {
      if (run.phase === 'Sore') {
        energyCost = 6
      } else if (run.phase === 'Malam') {
        energyCost = 4
      } else if (run.phase === 'Siang') {
        energyCost = 1
      } else {
        energyCost = 0
      }
    }
  }

  // 3. Event technique modifiers
  if (run.activeConditions && run.stats) {
    const evtMod = applyEventTechniqueModifiers(run.activeConditions, run.phase, targetTask, run.stats, {
      progressGain: card.progress,
      extraUnderstanding: card.understanding,
      energyCost,
      nextJoy: run.stats.joy,
      nextStress: run.stats.stress,
    })
    energyCost = evtMod.energyCost
  }
  if (!isFallacyCard(card.id)) {
    energyCost -= calcHandFallacyModifiers(run.hand).extraEnergyCost
  }
  const isClosingPhase = Boolean(run.endgamePhase?.isActive && run.endgamePhase.choiceMode === 'CONTINUE')
  if (isClosingPhase && energyCost < 0) {
    energyCost = -Math.floor(Math.abs(energyCost) * CLOSING_PHASE_ENERGY_COST_MULT)
  }
  const curStats = run.stats ?? { energy: 5, joy: 5, stress: 0 }
  const expAdj = applyExpertTechniqueAdjustments(
    effectiveRun as ExpertAdjustmentRun,
    targetTask,
    {
      energyCost,
      progressGain: card.progress,
      extraUnderstanding: card.understanding,
      nextJoy: curStats.joy,
      nextStress: curStats.stress,
    },
    { isFreeEnergy: isFree }
  )
  return expAdj.energyCost
}

const applySharedUnderstandingModifiers = (
  baseUnderstanding: number,
  run: Pick<ActiveRunState, 'characterId' | 'phase'>,
  hasBuff: (key: string) => boolean,
  card?: Pick<TechniqueData, 'progress'>
): number => {
  let understanding = baseUnderstanding
  if (run.characterId === 'CHR-02' && run.phase === 'Malam') understanding = Math.round(understanding * 1.5)
  if (run.characterId === 'CHR-03' && card && card.progress >= 10) {
    understanding += Math.max(1, Math.round(understanding * 0.1))
  }
  if (hasBuff('in_a_mood')) understanding = Math.round(understanding * 1.15)
  if (run.characterId === 'CHR-02' && run.phase === 'Siang') understanding = Math.round(understanding * 0.9)
  if (hasBuff('buff_feynman')) understanding = Math.round(understanding * 1.25)
  if (hasBuff('buff_novel_reading')) understanding = Math.round(understanding * 1.1)
  if (hasBuff('debuff_doomscrolling') && understanding > 0) understanding = Math.round(understanding * 0.8)
  if (hasBuff('buff_premortem')) understanding = Math.round(understanding * 1.75)
  if (hasBuff('nsdr_alertness')) understanding = Math.round(understanding * 1.20)
  if (hasBuff('tahu_celah')) understanding = Math.round(understanding * 1.25)
  if (hasBuff('buff_sleep_clarity')) understanding = Math.round(understanding * 1.25)
  if (hasBuff('buff_prime_focus')) understanding = Math.round(understanding * 1.35)
  if (hasBuff('jam_terbang')) understanding = Math.round(understanding * 1.15)
  return understanding
}

const applySharedProgressModifiers = (
  baseProgress: number,
  card: TechniqueData,
  run: Pick<ActiveRunState, 'characterId' | 'phase' | 'stats'> & Partial<Pick<ActiveRunState, 'activeTasks' | 'activeConditions' | 'pinnedTaskIds' | 'senjaTitledFlatOnlyTurns' | 'senjaRuminationTurnsLeft'>>,
  targetTask: ActiveRunState['activeTasks'][number] | undefined,
  curUnderstanding: number,
  hasBuff: (key: string) => boolean,
  extraUnmultipliedBonus: number = 0
): number => {
  const isTitledFlatOnly =
    run.characterId === 'CHR-14' &&
    (run.senjaRuminationTurnsLeft ?? 0) === 0 &&
    (run.senjaTitledFlatOnlyTurns ?? 0) > 0
  const baseMult = calcProgressMultiplier(curUnderstanding, run.stats?.stress ?? 0, run.characterId)
  let bonusMult = 0

  if (run.characterId === 'CHR-02' && run.phase === 'Malam') bonusMult += 0.5
  if (hasBuff('in_a_mood')) bonusMult += 0.15
  if (run.characterId === 'CHR-05' && card.understanding === 0) bonusMult -= 0.20
  if (run.characterId === 'CHR-06' && hasBuff('theZone')) bonusMult += 0.3
  if (run.characterId === 'CHR-06' && targetTask?.scale === 'Kecil') bonusMult += 0.1
  if (hasBuff('buff_mind_mapping')) bonusMult += 0.33
  if (hasBuff('buff_time_blocking')) bonusMult += 0.25
  if (hasBuff('buff_premortem')) bonusMult += 0.75
  if (hasBuff('buff_sleep_clarity')) bonusMult += 0.25
  if (hasBuff('buff_prime_focus')) bonusMult += 0.35
  if (hasBuff('jam_terbang')) bonusMult += 0.15
  if (hasBuff('debuff_food_coma')) bonusMult -= 0.10
  if (hasBuff('exercise_snack_focus')) bonusMult += 0.10
  if (hasBuff('sleep_inertia')) bonusMult -= 0.30
  const burden = calcMentalBurden(run.activeTasks ?? [], run.activeConditions, run.pinnedTaskIds, undefined, undefined, run.characterId)
  if (burden > MENTAL_BURDEN_THRESHOLD && run.characterId !== 'CHR-11') {
    bonusMult -= Math.min(MENTAL_BURDEN_PENALTY_CAP, (burden - MENTAL_BURDEN_THRESHOLD) * MENTAL_BURDEN_PENALTY_PER_POINT)
  }
  if (!isTitledFlatOnly && card.id === 'TEK_07' && run.phase === 'Malam') bonusMult += 1.0
  if (hasBuff('adrenalineRush') && run.phase === 'Malam') bonusMult += 1.0

  const mult = Math.max(0.5, baseMult + bonusMult)
  const curTargetProg = targetTask?.targetProgress ?? 100
  const curTaskProg = targetTask?.progress ?? 0
  const tek24Progress =
    targetTask?.scale === 'Tugas Akhir'
      ? (curTargetProg > 0 && curTaskProg * 100 >= curTargetProg * 85 ? 0 : 30)
      : 70
  let effProgress = !isTitledFlatOnly && card.id === 'TEK_24' ? tek24Progress : Math.round(baseProgress * mult)
  if (run.characterId === 'CHR-03' && targetTask?.scale === 'Tugas Akhir' && (isTitledFlatOnly || card.id !== 'TEK_24')) {
    effProgress = Math.round(effProgress * 0.95)
  }
  effProgress += extraUnmultipliedBonus

  const tekNum = parseInt(card.id.replace('TEK_', ''), 10)
  const isV2 = !Number.isNaN(tekNum) && tekNum >= 39
  const allowFlatProgressBonuses = (isTitledFlatOnly || card.id !== 'TEK_24') && (!isV2 || baseProgress > 0)

  if (allowFlatProgressBonuses) {
    if (hasBuff('theZone')) effProgress += 5
    if (hasBuff('meja_bersih')) effProgress += 3
    if (hasBuff('buff_eisenhower') && effProgress > 0) effProgress += 8
    if (run.phase === 'Pagi' && hasBuff('buff_ivy_lee')) effProgress += 6
  }

  return effProgress
}

const applySharedJoyStressModifiers = (
  baseJoy: number,
  baseStress: number,
  card: TechniqueData,
  run: Pick<ActiveRunState, 'characterId' | 'stats'>,
  hasBuff: (key: string) => boolean
): { joy: number; stress: number } => {
  let joy = baseJoy
  if (hasBuff('buff_temptation_bundling') && joy < 0) {
    joy = 0
  }

  let stress = baseStress
  if (run.characterId === 'CHR-03' && card.progress > 10) stress += 1
  if (hasBuff('buff_woop') && stress > 1) stress = 1
  if (hasBuff('buff_flow_state') && stress > 0) stress = 0
  if (hasBuff('buff_premortem')) stress = 9 - (run.stats?.stress ?? 0)
  if (hasBuff('meja_bersih') && stress > 0) stress = Math.max(0, stress - 1)

  return { joy, stress }
}

export const calcEffectiveCardStats = (
  card: TechniqueData,
  run?: ActiveRunState | null,
  targetTaskId?: TaskId | null,
  isFree?: boolean,
  karsaMaskOverride?: KarsaSinId | null,
  handIndex?: number,
  skipGluttonyPreview?: boolean
): EffectiveCardStats => {
  if (!run) {
    return {
      energy: card.energy,
      joy: card.joy,
      stress: card.stress,
      understanding: card.understanding,
      progress: card.progress,
      status: {
        energy: 'neutral',
        joy: 'neutral',
        stress: 'neutral',
        understanding: 'neutral',
        progress: 'neutral',
      },
    }
  }

  const effectiveRun = run

  // 1. Effective Energy
  let effEnergy = calcEffectiveCardEnergy(card, effectiveRun, targetTaskId, isFree, karsaMaskOverride)

  // 2. Target task determination
  const targetTask = run.activeTasks?.find((t) => t.id === targetTaskId) ??
    run.activeTasks?.find((t) => (run.pinnedTaskIds ?? []).includes(t.id)) ??
    run.activeTasks?.find((t) => t.status === 'ACTIVE')

  const course = targetTask?.course ?? 'Umum'
  const curUnderstanding = targetTask?.isOptionalTask && targetTask.optionalCategory === 'Perlombaan'
    ? (targetTask.optionalUnderstanding ?? 0)
    : (run.courseUnderstanding?.[course] ?? 0)
  const curProgress = targetTask?.progress ?? 0
  const targetProgress = targetTask?.targetProgress ?? 100

  const hasBuff = (key: string) => run.activeConditions?.some((c) => c.key === key) ?? false

  const tekNum = parseInt(card.id.replace('TEK_', ''), 10)
  const isV2 = !Number.isNaN(tekNum) && tekNum >= 39
  const isTitledFlatOnly = run.characterId === 'CHR-14' && (run.senjaTitledFlatOnlyTurns ?? 0) > 0

  let effProgress = 0
  let effUnderstanding = 0
  let effJoy = card.joy
  let effStress = card.stress

  if (isV2) {
    let baseProg = card.progress
    let extraProgBonus = 0
    let baseUnd = card.understanding
    let baseJoy = card.joy
    let baseStress = card.stress

    if (!isTitledFlatOnly) {
      switch (card.id) {
      case 'TEK_42': { // Nature Break
        if (checkIsPreviousActionStudy(run)) {
          baseJoy = 3
          baseStress = -3
        } else {
          baseJoy = 2
          baseStress = -2
        }
        break
      }
      case 'TEK_43': { // Peer Teaching
        const isSameCourse = run.lastStudiedCourse && course && run.lastStudiedCourse === course
        if (isSameCourse) {
          baseUnd = 18
          baseStress = 2
        } else {
          baseUnd = 6
          baseStress = 4
        }
        break
      }
      case 'TEK_46': { // Error Log
        const undCap = getCourseUnderstandingCap(run.characterId)
        const poolPercent = Math.min(100, Math.round((curUnderstanding / undCap) * 100))
        const missingTenPercents = Math.max(0, Math.floor((100 - poolPercent) / 10))
        const lowPoolBonus = Math.min(8, missingTenPercents)
        baseUnd = 4 + lowPoolBonus
        break
      }
      case 'TEK_51': { // Cornell Notes
        const isSoreOrMalam = run.phase === 'Sore' || run.phase === 'Malam'
        const studiedToday = run.lastStudiedCourse && course && run.lastStudiedCourse === course
        baseUnd = isSoreOrMalam && studiedToday ? 11 : 7
        break
      }
      case 'TEK_52': { // Freewriting Sprint
        if (curProgress === 0) {
          extraProgBonus = Math.round(card.progress * 0.5)
        }
        baseUnd = 0
        break
      }
      case 'TEK_54': { // Spaced Echo
        const currentStages = run.echoStages || {}
        const stage = currentStages['TEK_54'] ?? 1
        baseUnd = 9 + (stage - 1) * 3
        break
      }
      case 'TEK_55': { // Desirable Difficulty
        const undCap = getCourseUnderstandingCap(run.characterId)
        const poolPercent = Math.min(100, Math.round((curUnderstanding / undCap) * 100))
        if (poolPercent >= 20 && poolPercent <= 70) {
          baseUnd = 18
        } else if (poolPercent > 70) {
          baseUnd = 4
        } else {
          baseUnd = 10
        }
        break
      }
      case 'TEK_58': { // Deliberate Practice
        const hasRecentOfficeHours =
          run.recentOfficeHoursCycle !== undefined &&
          run.recentOfficeHoursCycle !== null &&
          Math.abs(run.cycle - run.recentOfficeHoursCycle) <= 1
        if (hasRecentOfficeHours) {
          baseUnd = 15
          baseProg = Math.round(card.progress * 1.5)
        } else {
          baseUnd = 10
        }
        break
      }
      }
    }

    effProgress = baseProg > 0
      ? applySharedProgressModifiers(baseProg, card, run, targetTask, curUnderstanding, hasBuff, extraProgBonus)
      : 0
    effUnderstanding = applySharedUnderstandingModifiers(baseUnd, run, hasBuff, card)
    const js = applySharedJoyStressModifiers(baseJoy, baseStress, card, run, hasBuff)
    effJoy = js.joy
    effStress = js.stress
  } else {
    // 3-5. Shared V1 Progress, Understanding, Joy, Stress modifiers
    effProgress = applySharedProgressModifiers(card.progress, card, run, targetTask, curUnderstanding, hasBuff)
    effUnderstanding = applySharedUnderstandingModifiers(card.understanding, run, hasBuff, card)
    const js = applySharedJoyStressModifiers(card.joy, card.stress, card, run, hasBuff)
    effJoy = js.joy
    effStress = js.stress

    // 6. V1 card-specific deterministic modifications
    if (!isTitledFlatOnly) {
      switch (card.id) {
      case 'TEK_01': // Pomodoro
        effUnderstanding += Math.max(1, Math.round(curUnderstanding * 0.15))
        break
      case 'TEK_04': // Zeigarnik Effect
        if (curUnderstanding < 30) effUnderstanding += 12
        break
      case 'TEK_05': { // Seinfeld Strategy
        const streakCond = run.activeConditions?.find((c) => c.key === 'seinfeld_streak')
        const match = streakCond?.name.match(/x(\d+)/)
        const streak = match ? parseInt(match[1], 10) + 1 : 1
        if (streak >= 2) {
          effProgress += streak * 2
        }
        break
      }
      case 'TEK_06': { // Rule of 85: +22 base progress on non-TA < 85%; drops to 1 on non-TA >= 85% or any Tugas Akhir
        const isAtOrOver85 = targetProgress > 0 && curProgress * 100 >= targetProgress * 85
        if (targetTask?.scale === 'Tugas Akhir' || isAtOrOver85) {
          effProgress = 1
        }
        break
      }
      case 'TEK_09': { // Eat That Frog
        const ratio = targetProgress > 0 ? curProgress / targetProgress : 0
        if (ratio < 0.25) {
          effProgress += 12
          effStress -= 2
        } else if (ratio < 0.60) {
          effProgress += 6
        } else {
          effProgress += 2
        }
        break
      }
      case 'TEK_10': // Pareto 80/20
        if (curUnderstanding < 80) effUnderstanding += Math.min(25, Math.round(curUnderstanding * 0.5))
        break
      case 'TEK_13': { // WOOP
        const stressToConvert = Math.min(3, run.stats?.stress ?? 0)
        effStress -= stressToConvert
        effJoy += stressToConvert
        break
      }
      case 'TEK_14': // Premortem
        effStress = 9 - (run.stats?.stress ?? 0)
        break
      case 'TEK_15': // Feynman Technique
        if ((run.stats?.stress ?? 0) <= 3) effUnderstanding += 2
        break
      case 'TEK_16': // Active Recall
        effUnderstanding += Math.max(1, Math.round(curUnderstanding * 0.17))
        break
      case 'TEK_20': { // Leitner System
        const leitnerCond = run.activeConditions?.find((c) => c.key === 'leitner_box_count')
        const match = leitnerCond?.name.match(/Kotak (\d+)/)
        const currentBox = match ? parseInt(match[1], 10) : 0
        const nextBox = Math.min(3, currentBox + 1)
        if (nextBox === 1) {
          effUnderstanding = 11
        } else if (nextBox === 2) {
          effUnderstanding = 16
          effJoy += 1
        } else {
          effUnderstanding = 21
          effJoy += 2
          effStress -= 1
        }
        break
      }
      case 'TEK_26': // Structured Procrastination
        effJoy += 2
        effStress -= 1
        break
      case 'TEK_27': // Action Method Sprint
        if ((run.stats?.energy ?? 0) >= 8) effProgress += 6
        effUnderstanding = 0
        break
      case 'TEK_29': // Flow State Sprint
        if ((run.stats?.stress ?? 0) < 4) {
          effProgress += 10
        }
        break
      case 'TEK_30': { // Kanban Focus
        const activeCount = run.activeTasks?.filter((t) => t.status === 'ACTIVE').length ?? 1
        effProgress += activeCount * 4
        break
      }
      case 'TEK_31': { // 5-Second Rule
        if (targetProgress > 0 && curProgress / targetProgress < 0.25) {
          effProgress *= 2
        }
        break
      }
      case 'TEK_32': { // Rubber Duck Debugging
        if (checkIsPreviousActionStudy(run)) {
          effUnderstanding *= 2
          effStress -= 3
          effJoy += 2
        }
        break
      }
      case 'TEK_33': { // Biological Prime Time: 0 Cost, 1x per Chapter Adaptive Peak Boost
        if (run.phase === 'Pagi') {
          effJoy = 3
          effUnderstanding = 15
          effProgress = 0
          effStress = 0
        } else if (run.phase === 'Siang') {
          effJoy = 0
          effStress = 0
          effProgress = 18
          effUnderstanding = 12
        } else if (run.phase === 'Sore') {
          effJoy = 2
          effStress = -4
          effProgress = 0
          effUnderstanding = 0
        } else if (run.phase === 'Malam') {
          effJoy = 2
          effStress = -7
          effProgress = 8
          effUnderstanding = 0
        }
        break
      }
      case 'TEK_34': { // Hukum Parkinson
        const effRemaining = targetTask ? getTaskEffectiveRemainingBabak(targetTask, run.cycle, run.phase) : Infinity
        if (targetTask && effRemaining <= 8) {
          effProgress += 12
          effStress += 4
        }
        break
      }
      case 'TEK_35': { // Habit Stacking
        const habitCond = run.activeConditions?.find((c) => c.key === 'habit_stacking_count')
        const count = habitCond ? parseInt(habitCond.name.match(/\d+/)?.[0] ?? '0', 10) : 0
        const nextCount = count + 1
        if (nextCount >= 2) {
          effProgress += (nextCount - 1) * 6
        }
        break
      }
      }
    }
  }

  if (run.pendingHandMods?.understandingMult && effUnderstanding > 0) {
    effUnderstanding = Math.round(effUnderstanding * run.pendingHandMods.understandingMult)
  }

  // 7. Event modifiers
  if (run.activeConditions && run.stats) {
    const curStats = run.stats
    const evtMod = applyEventTechniqueModifiers(run.activeConditions, run.phase, targetTask, curStats, {
      progressGain: effProgress,
      extraUnderstanding: effUnderstanding,
      energyCost: effEnergy,
      nextJoy: curStats.joy + effJoy,
      nextStress: curStats.stress + effStress,
    })
    effProgress = evtMod.progressGain
    effUnderstanding = evtMod.extraUnderstanding
    effJoy = evtMod.nextJoy - curStats.joy
    effStress = evtMod.nextStress - curStats.stress
  }

  const fMods = calcHandFallacyModifiers(run.hand)
  if (fMods.hasAnyFallacy && !isFallacyCard(card.id)) {
    effUnderstanding = fMods.zeroUnderstanding ? 0 : effUnderstanding
    effProgress = Math.floor(effProgress * fMods.progressMultiplier)
    effStress += fMods.extraStressCost
    effJoy -= fMods.extraJoyDrain
  }
  const isClosingPhase = Boolean(run.endgamePhase?.isActive && run.endgamePhase.choiceMode === 'CONTINUE')
  if (isClosingPhase) {
    if (effUnderstanding > 0) {
      effUnderstanding = Math.floor(effUnderstanding * CLOSING_PHASE_UNDERSTANDING_MULT)
    }
    if (targetTask?.isCourseStudyTask) {
      effProgress = 0
    }
  }

  const curStats = effectiveRun.stats ?? { energy: 5, joy: 5, stress: 0 }
  const expAdj = applyExpertTechniqueAdjustments(
    effectiveRun as ExpertAdjustmentRun,
    targetTask,
    {
      energyCost: effEnergy,
      progressGain: effProgress,
      extraUnderstanding: effUnderstanding,
      nextJoy: curStats.joy + effJoy,
      nextStress: curStats.stress + effStress,
    },
    { isFreeEnergy: isFree || card.id === 'TEK_36' }
  )
  effProgress = expAdj.progressGain
  effUnderstanding = expAdj.extraUnderstanding
  effJoy = expAdj.nextJoy - curStats.joy
  effStress = expAdj.nextStress - curStats.stress

  // 7b. Karsa Gluttony WYSIWYG 3-card aggregate preview on cards in hand
  const effectiveMask = run.karsaActiveMask ?? null
  if (
    run.characterId === 'CHR-15' &&
    !skipGluttonyPreview &&
    effectiveMask === 'gluttony' &&
    card.isPlayable !== false &&
    !isFallacyCard(card.id) &&
    !isSenjaNegativeThoughtCard(card.id) &&
    !isKarsaSinCard(card.id) &&
    Array.isArray(run.hand) &&
    run.hand.length > 1
  ) {
    const clickedIdx =
      handIndex !== undefined && handIndex >= 0 && handIndex < run.hand.length
        ? handIndex
        : run.hand.indexOf(card.id)
    if (clickedIdx >= 0) {
      const selectedIndices: number[] = [clickedIdx]
      for (let i = 0; i < run.hand.length && selectedIndices.length < 3; i++) {
        if (i === clickedIdx) continue
        const cid = run.hand[i]
        if (!cid || isFallacyCard(cid) || isSenjaNegativeThoughtCard(cid) || isKarsaSinCard(cid)) continue
        const cData = (teknikJson as TechniqueData[]).find((t) => t.id === cid)
        if (!cData || cData.isPlayable === false) continue
        selectedIndices.push(i)
      }
      if (selectedIndices.length > 1) {
        const snapshots = selectedIndices.map((idx, pos) => {
          if (pos === 0) {
            return {
              energy: effEnergy,
              joy: effJoy,
              stress: effStress,
              understanding: effUnderstanding,
              progress: effProgress,
            }
          }
          const cid = run.hand[idx]
          const cData = (teknikJson as TechniqueData[]).find((t) => t.id === cid)!
          const compStats = calcEffectiveCardStats(
            cData,
            effectiveRun,
            targetTaskId,
            false,
            !run.karsaIsInFinale ? (run.karsaHandMasks?.[idx] ?? null) : null,
            idx,
            true
          )
          return {
            energy: compStats.energy,
            joy: compStats.joy,
            stress: compStats.stress,
            understanding: compStats.understanding,
            progress: compStats.progress,
          }
        })
        const agg = resolveKarsaGluttonyAggregate(snapshots, Boolean(run.karsaIsInFinale))
        effEnergy = agg.energy
        effJoy = agg.joy
        effStress = agg.stress
        effUnderstanding = agg.understanding
        effProgress = agg.progress
      }
    }
  }

  // 8. Calculate status: 'buff' | 'debuff' | 'neutral'
  const energyStatus: StatOutcomeStatus = (() => {
    if (effEnergy > 0 && card.energy <= 0) return 'buff'
    const baseCost = card.energy < 0 ? Math.abs(card.energy) : 0
    const effCost = effEnergy < 0 ? Math.abs(effEnergy) : 0
    if (effCost < baseCost) return 'buff'
    if (effCost > baseCost) return 'debuff'
    return 'neutral'
  })()

  const joyStatus: StatOutcomeStatus =
    effJoy > card.joy ? 'buff' : effJoy < card.joy ? 'debuff' : 'neutral'

  const stressStatus: StatOutcomeStatus =
    effStress < card.stress ? 'buff' : effStress > card.stress ? 'debuff' : 'neutral'

  const understandingStatus: StatOutcomeStatus =
    effUnderstanding > card.understanding ? 'buff' : effUnderstanding < card.understanding ? 'debuff' : 'neutral'

  const progressStatus: StatOutcomeStatus =
    effProgress > card.progress ? 'buff' : effProgress < card.progress ? 'debuff' : 'neutral'

  return {
    energy: effEnergy,
    joy: effJoy,
    stress: effStress,
    understanding: effUnderstanding,
    progress: effProgress,
    status: {
      energy: energyStatus,
      joy: joyStatus,
      stress: stressStatus,
      understanding: understandingStatus,
      progress: progressStatus,
    },
  }
}

/**
 * Applies the shared WYSIWYG character/condition/event modifiers to a V2 card's
 * resolved base deltas (excluding hand fallacy modifiers, which gameTurn applies separately).
 */
export const applySharedV2Modifiers = (
  card: TechniqueData,
  run: ActiveRunState,
  targetTaskId: TaskId | null,
  baseDeltas: { energy: number; joy: number; stress: number; understanding: number; progress: number },
  isFreeEnergy?: boolean
): { energy: number; joy: number; stress: number; understanding: number; progress: number } => {
  const targetTask = run.activeTasks?.find((t) => t.id === targetTaskId) ??
    run.activeTasks?.find((t) => t.status === 'ACTIVE')
  const course = targetTask?.course ?? 'Umum'
  const curUnderstanding = targetTask?.isOptionalTask && targetTask.optionalCategory === 'Perlombaan'
    ? (targetTask.optionalUnderstanding ?? 0)
    : (run.courseUnderstanding?.[course] ?? 0)
  const hasBuff = (key: string) => run.activeConditions?.some((c) => c.key === key) ?? false

  // Energy (same rules as calcEffectiveCardEnergy without fallacy double-count)
  let energy = isFreeEnergy ? 0 : baseDeltas.energy
  if (!isFreeEnergy && energy < 0) {
    if (run.characterId === 'CHR-01' && run.phase === 'Malam') energy -= 1
    if (hasBuff('debuff_binge_watch')) energy -= 1
    if (hasBuff('debuff_late_hangout')) energy *= 2
    if (hasBuff('theZone')) energy += 1
    if (run.characterId === 'CHR-06' && hasBuff('theZone')) energy += 2
    if (hasBuff('buff_time_blocking')) energy += 1
    if (run.phase === 'Pagi' && hasBuff('buff_ivy_lee')) {
      energy = Math.min(0, energy + 1)
    }
  } else if (!isFreeEnergy && run.characterId === 'CHR-01' && run.phase === 'Malam') {
    energy -= 1
  }

  // Progress
  let progress = baseDeltas.progress > 0
    ? applySharedProgressModifiers(
        card.id === 'TEK_52' ? card.progress : baseDeltas.progress,
        card,
        run,
        targetTask,
        curUnderstanding,
        hasBuff,
        card.id === 'TEK_52' ? baseDeltas.progress - card.progress : 0
      )
    : 0

  // Understanding
  let understanding = applySharedUnderstandingModifiers(baseDeltas.understanding, run, hasBuff, card)
  if (run.pendingHandMods?.understandingMult && understanding > 0) {
    understanding = Math.round(understanding * run.pendingHandMods.understandingMult)
  }

  // Joy & Stress
  const js = applySharedJoyStressModifiers(baseDeltas.joy, baseDeltas.stress, card, run, hasBuff)
  let joy = js.joy
  let stress = js.stress

  if (run.activeConditions && run.stats) {
    const evtMod = applyEventTechniqueModifiers(run.activeConditions, run.phase, targetTask, run.stats, {
      progressGain: progress,
      extraUnderstanding: understanding,
      energyCost: energy,
      nextJoy: run.stats.joy + joy,
      nextStress: run.stats.stress + stress,
    })
    progress = evtMod.progressGain
    understanding = evtMod.extraUnderstanding
    energy = isFreeEnergy ? 0 : evtMod.energyCost
    joy = evtMod.nextJoy - run.stats.joy
    stress = evtMod.nextStress - run.stats.stress
  }

  const isClosingPhase = Boolean(run.endgamePhase?.isActive && run.endgamePhase.choiceMode === 'CONTINUE')
  if (isClosingPhase) {
    if (energy < 0) {
      energy = -Math.floor(Math.abs(energy) * CLOSING_PHASE_ENERGY_COST_MULT)
    }
    if (understanding > 0) {
      understanding = Math.floor(understanding * CLOSING_PHASE_UNDERSTANDING_MULT)
    }
    if (targetTask?.isCourseStudyTask) {
      progress = 0
    }
  }

  return { energy, joy, stress, understanding, progress }
}
