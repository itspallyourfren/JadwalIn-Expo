// src/store/gameNight.ts - Night-to-Morning Transition Helper
import { ABSENCE_TOLERANCE, APATHY_STREAK, MAHIKA_CRITICAL_MAX_STACKS, MENTAL_BURDEN_THRESHOLD } from '../data/constants'
import type { ActionLogEntry, ActiveRunState, Phase, TaskRunState } from '../data/types'
import { evaluateNightFallacyInflow } from '../engine/fallacy'
import { calcDailyTransition, calcMentalBurden, checkBurnoutTrigger, clampStat, getChapter } from '../engine/formula'
import { checkLectureScheduled } from './gameTurn'

export type NightAdvanceResult = {
  nextRun: ActiveRunState
  isGameOver: boolean
  isClimax: boolean
}

export const advanceNightTransition = (
  run: ActiveRunState,
  updatedTasks: TaskRunState[],
  tookSleepRest: boolean = false,
  targetPhase: Phase = 'Pagi',
  isSleepDebtTriggered: boolean = false
): NightAdvanceResult => {
  const hasPremortem = run.activeConditions?.some((c) => c.key === 'buff_premortem')
  const malamBurnoutStreak = (run.stats.stress >= 10 && !hasPremortem) ? run.burnoutStreak + 1 : 0
  const malamApathyStreak = run.stats.joy === 0 ? run.apathyStreak + 1 : 0

  if (checkBurnoutTrigger(malamBurnoutStreak, run.characterId, run.isCodeBlue)) {
    return {
      nextRun: { ...run, stats: run.stats, burnoutStreak: malamBurnoutStreak, gameState: 'STATE_GAME_OVER', finalEndingId: 'END_07' },
      isGameOver: true,
      isClimax: false,
    }
  }

  if (malamApathyStreak >= APATHY_STREAK) {
    return {
      nextRun: { ...run, stats: run.stats, apathyStreak: malamApathyStreak, gameState: 'STATE_GAME_OVER', finalEndingId: 'END_08' },
      isGameOver: true,
      isClimax: false,
    }
  }

  const hasAdrenaline = run.activeConditions?.some((c) => c.key === 'adrenalineRush')
  const hasIndustri = run.activeConditions?.some((c) => c.key === 'evt_pengalaman_industri')
  const hasBeasiswa = run.activeConditions?.some((c) => c.key === 'evt_beasiswa_terdaftar')
  const burden = calcMentalBurden(updatedTasks, run.activeConditions, run.pinnedTaskIds)
  const nextStats = calcDailyTransition(run.stats, burden, tookSleepRest)
  if (hasBeasiswa) {
    nextStats.stress = clampStat(nextStats.stress - 1)
  }
  if (run.characterId === 'CHR-04' && nextStats.stress > run.stats.stress) {
    const rawDelta = nextStats.stress - run.stats.stress
    nextStats.stress = clampStat(run.stats.stress + Math.floor(rawDelta * 0.7))
  }
  if (run.characterId === 'CHR-04' && (run.fabianRestsThisCycle ?? 0) === 0) {
    nextStats.energy = clampStat(nextStats.energy - 3)
  }
  if (hasAdrenaline) {
    const adrenalineStress = run.characterId === 'CHR-04' ? 3 : 4
    nextStats.stress = clampStat(nextStats.stress + adrenalineStress)
    nextStats.energy = 1
  }
  if (hasIndustri && nextStats.energy > 9) {
    nextStats.energy = 9
  }

  let nextIsCodeBlue = run.isCodeBlue ?? false
  let nextCriticalStacks = run.criticalStacks ?? 0
  let nextCodeBluePhasesCount = run.codeBluePhasesCount ?? 0

  if (run.characterId === 'CHR-08') {
    if (nextIsCodeBlue) {
      nextCodeBluePhasesCount += 1
      nextStats.energy = 1
      nextStats.joy = 1
    } else {
      if (run.stats.stress >= 10) {
        nextCriticalStacks += 1
      }
      if (nextCriticalStacks >= MAHIKA_CRITICAL_MAX_STACKS) {
        nextIsCodeBlue = true
        nextCriticalStacks = MAHIKA_CRITICAL_MAX_STACKS
        nextCodeBluePhasesCount = 0
        nextStats.energy = 1
        nextStats.joy = 1
      }
    }
  }
  const morningBurnoutStreak = (nextStats.stress >= 10 && !hasPremortem) ? malamBurnoutStreak : 0
  const morningApathyStreak = nextStats.joy === 0 ? malamApathyStreak : 0
  const nextSleepDebtNights = tookSleepRest || isSleepDebtTriggered ? 0 : (run.sleepDebtNights ?? 0) + 1
  const nextCycle = run.cycle + 1

  if (nextCycle > 16) {
    return {
      nextRun: { ...run, cycle: 16, activeTasks: updatedTasks, stats: nextStats, gameState: 'STATE_FINALE_CLIMAX' },
      isGameOver: false,
      isClimax: true,
    }
  }

  const isNewChapter = getChapter(nextCycle) !== getChapter(run.cycle)

  const activeIds = new Set(updatedTasks.filter((t) => t.status === 'ACTIVE').map((t) => t.id))
  const cleanedPins = (run.pinnedTaskIds ?? []).filter((id) => activeIds.has(id))
  const cleanedAiSlotId = run.aiSlotTaskId && activeIds.has(run.aiSlotTaskId) ? run.aiSlotTaskId : null
  let cleanedSelectedId = run.selectedTaskId
  if (!cleanedSelectedId || !cleanedPins.includes(cleanedSelectedId)) {
    cleanedSelectedId = cleanedPins[0] ?? null
  }

  const burdenEffectText =
    burden >= 8
      ? `Beban Mental Overload (${burden} >= 8): Stres meningkat +1 di pagi hari`
      : burden >= MENTAL_BURDEN_THRESHOLD
      ? `Beban Mental Waspada (${burden}/${MENTAL_BURDEN_THRESHOLD}): Stres tertahan netral (0) di pagi hari`
      : `Beban Mental Terkendali (${burden}/${MENTAL_BURDEN_THRESHOLD}): Stres berkurang -1`

  const specialEffects: string[] = [
    tookSleepRest
      ? 'Tidur Cukup: Terhindar dari penalti Begadang, Energi pulih maksimal'
      : 'Penalti Begadang: Kurang tidur menghambat pemulihan energi penuh (-2 Joy, pemulihan energi dibatasi)',
    burdenEffectText,
  ]
  if (hasBeasiswa) {
    specialEffects.push('Beasiswa Terdaftar: Stres berkurang -1 di pergantian hari')
  }
  if (run.characterId === 'CHR-04' && (run.fabianRestsThisCycle ?? 0) === 0) {
    specialEffects.push('Pragmatic Hustler Fabian: Tidak ada istirahat di cycle sebelumnya, penalti -3 Energi di pagi hari!')
  }
  if (hasAdrenaline) {
    specialEffects.push(
      run.characterId === 'CHR-04'
        ? 'Penalti Adrenaline Rush (Reduksi Fabian -30%): +3 Stres dan Energi drop ke 1'
        : 'Penalti Adrenaline Rush: Begadang ekstrem semalam memicu +4 Stres dan Energi drop ke 1'
    )
  }
  if (isSleepDebtTriggered) {
    specialEffects.push('Sleep Debt: Begadang 3 malam berturut-turut! Karakter terlambat bangun dan melewatkan babak Pagi.')
  }

  const inflowResult = evaluateNightFallacyInflow(run, updatedTasks, nextStats, tookSleepRest)
  if (inflowResult.addedFallacy) {
    specialEffects.push(`Kesesatan Logika menyusup ke Catatan: ${inflowResult.addedFallacy.name}`)
  }

  const nightLogEntry: ActionLogEntry = {
    id: `night-${nextCycle}-${Date.now()}`,
    cycle: run.cycle,
    phase: 'Malam',
    type: 'NIGHT' as const,
    title: `Transisi Hari: Hari ${run.cycle} → Hari ${nextCycle}`,
    description: tookSleepRest
      ? `Tidur cukup pada malam hari memulihkan energi penuh (${nextStats.energy}⚡) untuk menyambut Hari ${nextCycle}.`
      : `Begadang semalam! Pemulihan energi terbatas (+3⚡) dan Joy menurun akibat kurang tidur.`,
    deltaStats: {
      energy: nextStats.energy - run.stats.energy,
      joy: nextStats.joy - run.stats.joy,
      stress: nextStats.stress - run.stats.stress,
    },
    specialEffects,
  }

  const nightActionHistory: ActionLogEntry[] = [nightLogEntry, ...(run.actionHistory ?? [])]
  let nextAbsenceCount = run.absenceCount ?? 0
  let isSleepDebtLectureGameOver = false

  if (isSleepDebtTriggered && nextCycle <= 16) {
    const pagiLecture = checkLectureScheduled(run.characterId, nextCycle, 'Pagi')
    if (pagiLecture.isScheduled) {
      nextAbsenceCount += 1
      const sleepDebtLog: ActionLogEntry = {
        id: `act-${Date.now()}`,
        cycle: nextCycle,
        phase: 'Pagi',
        type: 'LECTURE',
        title: `Bolos Paksa (Sleep Debt): ${pagiLecture.course ?? 'Kuliah'}`,
        description: `Terlambat bangun akibat Sleep Debt melewatkan kuliah Pagi (${nextAbsenceCount}/${ABSENCE_TOLERANCE} toleransi)`,
        decisionTimeMs: 0,
        specialEffects: [`Sleep Debt: Terlambat bangun, otomatis membolos kuliah Pagi ${pagiLecture.course ?? 'Kuliah'}`],
      }
      nightActionHistory.unshift(sleepDebtLog)
      if (nextAbsenceCount > ABSENCE_TOLERANCE) {
        isSleepDebtLectureGameOver = true
      }
    }
  }

  if (isSleepDebtLectureGameOver) {
    return {
      nextRun: {
        ...run,
        cycle: nextCycle,
        phase: targetPhase,
        absenceCount: nextAbsenceCount,
        gameState: 'STATE_GAME_OVER',
        finalEndingId: 'END_09',
        actionHistory: nightActionHistory,
      },
      isGameOver: true,
      isClimax: false,
    }
  }

  const nextPendingAlerts = [...(run.pendingFloatingAlerts ?? [])]
  if (hasBeasiswa) {
    nextPendingAlerts.push({ text: '🎓 Beasiswa Terdaftar: -1 Stres Harian', type: 'gain' })
  }
  if (inflowResult.addedFallacy) {
    nextPendingAlerts.push({
      text: `⚠️ Kesesatan Logika Masuk: ${inflowResult.addedFallacy.name}`,
      type: 'loss',
    })
  }
  if (!tookSleepRest) {
    nextPendingAlerts.push({
      text: '⚠️ Penalti Begadang: Joy & Energi Terbatas',
      type: 'loss',
    })
  } else {
    nextPendingAlerts.push({
      text: '✨ Tidur Cukup: Energi Pulih Maksimal',
      type: 'gain',
    })
  }
  if (hasAdrenaline) {
    nextPendingAlerts.push({
      text: '⚠️ Drop Adrenaline Rush: Energi Drop ke 1 & Stres Naik',
      type: 'stress',
    })
  }
  if (isSleepDebtTriggered) {
    nextPendingAlerts.push({
      text: '⚠️ Sleep Debt: Lewatkan Babak Pagi',
      type: 'loss',
    })
  }
  if (run.characterId === 'CHR-04' && (run.fabianRestsThisCycle ?? 0) === 0) {
    nextPendingAlerts.push({
      text: '💼 Hustle Nonstop: Penalti -3 Energi Pagi',
      type: 'loss',
    })
  }

  return {
    nextRun: {
      ...run,
      deck: inflowResult.run.deck,
      discardPile: inflowResult.run.discardPile,
      pendingFloatingAlerts: nextPendingAlerts,
      cycle: nextCycle,
      phase: targetPhase,
      absenceCount: nextAbsenceCount,
      stats: nextStats,
      activeTasks: updatedTasks,
      pinnedTaskIds: cleanedPins,
      aiSlotTaskId: cleanedAiSlotId,
      selectedTaskId: cleanedSelectedId,
      rerollsLeft: 2,
      isCodeBlue: nextIsCodeBlue,
      criticalStacks: nextCriticalStacks,
      codeBluePhasesCount: nextCodeBluePhasesCount,
      burnoutStreak: morningBurnoutStreak,
      apathyStreak: morningApathyStreak,
      sleepDebtNights: nextSleepDebtNights,
      thinningUsed: isNewChapter ? false : run.thinningUsed,
      adaptUsedThisCycle: false,
      adaptOutcome: null,
      fabianRestsThisCycle: 0,
      lastRestResult: run.lastRestResult,
      actionHistory: nightActionHistory,
    },
    isGameOver: false,
    isClimax: false,
  }
}
