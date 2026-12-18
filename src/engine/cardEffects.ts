import type {
  ActiveRunState,
  CourseName,
  Phase,
  TaskId,
  TechniqueData,
  TechniqueId,
} from '../data/types'
import {
  UNDERSTANDING_CAP,
} from '../data/constants'
import { clampStat, clampCourseUnderstanding } from './formula'
import { createRng } from './rng'
import { checkIsPreviousActionStudy } from './technique'
import { getClosingPhaseCard } from '../data/closingPhaseCards'
import { getFallacyCard } from '../data/fallacyCards'
import { getKarsaSinCard } from '../data/karsaCards'
import { getSenjaNegativeThoughtCard } from '../data/senjaCards'
import teknikJson from '../data/teknik.json'

const allTechniques = teknikJson as TechniqueData[]
const techniqueMap = new Map<TechniqueId, TechniqueData>(
  allTechniques.map((t) => [t.id, t])
)

export function getCardData(id: TechniqueId | string): TechniqueData | undefined {
  return (
    techniqueMap.get(id as TechniqueId) ??
    getFallacyCard(id) ??
    getClosingPhaseCard(id) ??
    getSenjaNegativeThoughtCard(id) ??
    getKarsaSinCard(id)
  )
}

export interface CardEffectOutcome {
  run: ActiveRunState
  deltaUnderstanding: number
  deltaProgress: number
  deltaStats: {
    energy: number
    joy: number
    stress: number
  }
  logMessage: string
  riskProfile?: 'Aman' | 'Seimbang' | 'Taruhan' | 'Paripurna'
  isSuccess?: boolean
  secondaryTaskProgress?: { taskId: TaskId; courseName: CourseName; progress: number; understanding: number }
}

/**
 * Checks if Jaring Pengaman is triggered for Taruhan (🔴) cards.
 * If 2 consecutive Taruhan cards failed, the 3rd roll is guaranteed to succeed.
 */
export function isSafetyNetActive(riskFailStreak: number): boolean {
  return riskFailStreak >= 2
}

/**
 * TEK_47 Practice Test retrieval roll.
 */
export function rollRetrieval(
  run: ActiveRunState,
  difficulty: 'Mudah' | 'Sedang' | 'Sulit',
  rng: () => number,
  poolPercent: number
): { isSuccess: boolean; understanding: number; progress: number; extraJoy: number; extraStress: number; failStreak: number } {
  let baseChance = 0.6
  if (difficulty === 'Mudah') baseChance = 0.85
  else if (difficulty === 'Sulit') baseChance = 0.35

  // Modifier: +1% per 10% course understanding (max +10%)
  const poolBonus = Math.min(0.1, Math.floor(poolPercent / 10) * 0.01)
  // Penalty if Stress >= 8: -15% (Senja CHR-14 immune)
  const stressPenalty = run.characterId !== 'CHR-14' && run.stats.stress >= 8 ? 0.15 : 0

  const finalChance = Math.max(0.05, Math.min(0.98, baseChance + poolBonus - stressPenalty))
  const currentFailStreak = run.riskFailStreak ?? 0
  const isGuaranteed = isSafetyNetActive(currentFailStreak)

  const isSuccess = isGuaranteed || rng() < finalChance
  const nextFailStreak = isSuccess ? 0 : currentFailStreak + 1

  if (difficulty === 'Mudah') {
    return {
      isSuccess,
      understanding: isSuccess ? 8 : 3,
      progress: isSuccess ? 4 : 0,
      extraJoy: 0,
      extraStress: 0,
      failStreak: nextFailStreak,
    }
  }

  if (difficulty === 'Sedang') {
    return {
      isSuccess,
      understanding: isSuccess ? 14 : 6,
      progress: isSuccess ? 6 : 0,
      extraJoy: 0,
      extraStress: 0,
      failStreak: nextFailStreak,
    }
  }

  // Sulit
  return {
    isSuccess,
    understanding: isSuccess ? 22 : 8,
    progress: isSuccess ? 8 : 0,
    extraJoy: isSuccess ? 1 : 0,
    extraStress: isSuccess ? 0 : 2,
    failStreak: nextFailStreak,
  }
}

/**
 * TEK_56 Incubation Walk insight roll.
 */
export function rollInsight(
  run: ActiveRunState,
  isPreviousActionRest: boolean,
  currentJoy: number,
  rng: () => number
): { isSuccess: boolean; progress: number; understanding: number; failStreak: number } {
  let chance = 0.3
  if (isPreviousActionRest) chance += 0.3
  if (currentJoy >= 7) chance += 0.15
  chance = Math.min(0.75, chance)

  const currentFailStreak = run.riskFailStreak ?? 0
  const isGuaranteed = isSafetyNetActive(currentFailStreak)
  const isSuccess = isGuaranteed || rng() < chance
  const nextFailStreak = isSuccess ? 0 : currentFailStreak + 1

  return {
    isSuccess,
    progress: isSuccess ? 25 : 4,
    understanding: isSuccess ? 6 : 2,
    failStreak: nextFailStreak,
  }
}

/**
 * TEK_44 Study Group roll.
 */
export function rollStudyGroup(
  run: ActiveRunState,
  taskScale: string,
  rng: () => number
): { isChatterOnly: boolean; progress: number; understanding: number; extraJoy: number; failStreak: number } {
  const isLargeOrFinal = taskScale === 'Besar' || taskScale === 'Tugas Akhir'
  const chatterChance = isLargeOrFinal ? 0.4 : 0.25

  const currentFailStreak = run.riskFailStreak ?? 0
  const isGuaranteed = isSafetyNetActive(currentFailStreak)
  const isChatterOnly = !isGuaranteed && rng() < chatterChance
  const nextFailStreak = isChatterOnly ? currentFailStreak + 1 : 0

  if (isChatterOnly) {
    return {
      isChatterOnly: true,
      progress: 0,
      understanding: 4,
      extraJoy: 3,
      failStreak: nextFailStreak,
    }
  }

  return {
    isChatterOnly: false,
    progress: 10,
    understanding: 6,
    extraJoy: 0,
    failStreak: nextFailStreak,
  }
}

/**
 * TEK_40 Power Nap roll (sleep inertia check).
 */
export function rollPowerNap(
  run: ActiveRunState,
  rng: () => number
): { isDizzy: boolean; energyGain: number } {
  const energyGain = run.stats.energy >= 8 ? 1 : 4
  const isDizzy = rng() < 0.25
  return { isDizzy, energyGain }
}

export interface CardEffectOptions {
  targetTaskId?: TaskId | null
  choiceOptionId?: string
  rng?: () => number
}

/**
 * Resolves pure effects for cards TEK_39 .. TEK_58.
 */
export function resolveCardEffects(
  run: ActiveRunState,
  techniqueId: TechniqueId,
  optionsOrTargetTaskId?: CardEffectOptions | TaskId | null,
  maybeRng?: () => number,
  optionChoiceIdParam?: string
): CardEffectOutcome {
  let targetTaskId: TaskId | null = null
  let optionChoiceId: string | undefined = undefined
  let rngFunc: (() => number) | undefined = undefined

  if (typeof optionsOrTargetTaskId === 'string') {
    targetTaskId = optionsOrTargetTaskId
    optionChoiceId = optionChoiceIdParam
    rngFunc = maybeRng
  } else if (optionsOrTargetTaskId && typeof optionsOrTargetTaskId === 'object') {
    targetTaskId = optionsOrTargetTaskId.targetTaskId ?? null
    optionChoiceId = optionsOrTargetTaskId.choiceOptionId
    rngFunc = optionsOrTargetTaskId.rng
  }
  const rng = rngFunc ?? createRng(run.seed + run.cycle * 13 + run.stats.energy * 3)

  const card = getCardData(techniqueId)
  let nextRun = { ...run }
  let deltaU = card?.understanding ?? 0
  let deltaP = card?.progress ?? 0
  let deltaE = card?.energy ?? 0
  let deltaJ = card?.joy ?? 0
  let deltaS = card?.stress ?? 0
  let logMessage = `${card?.name ?? techniqueId} dieksekusi.`
  let secondaryTask: CardEffectOutcome['secondaryTaskProgress'] = undefined
  let isSuccess: boolean | undefined = undefined
  const cardAlerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []

  const targetTask = run.activeTasks.find((t) => t.id === targetTaskId)
  const courseName = targetTask?.course ?? (Object.keys(run.courseUnderstanding)[0] as CourseName)
  const poolVal = targetTask?.isOptionalTask && targetTask.optionalCategory === 'Perlombaan'
    ? (targetTask.optionalUnderstanding ?? 0)
    : courseName ? (run.courseUnderstanding[courseName] ?? 0) : 0
  const poolPercent = Math.min(100, Math.round((poolVal / UNDERSTANDING_CAP) * 100))

  switch (techniqueId) {
    // 🟣 TEK_39 Sleep Consolidation
    case 'TEK_39': {
      // Immediate stats
      deltaE = 5
      deltaJ = 3
      deltaS = -5

      // Universal Purify: remove active negative conditions & grant Pikiran Jernih (Beban Mental = 1 & +25% U/P for 4 phases)
      const purifiableDebuffs = new Set([
        'sleepDebt',
        'highStress',
        'taskFreeze',
        'chronicBurnout',
        'absencePanic',
        'sleep_inertia',
      ])
      const nextConditions = [
        ...(nextRun.activeConditions || []).filter(
          (c) =>
            !purifiableDebuffs.has(c.key) &&
            !c.key.startsWith('debuff_') &&
            c.key !== 'buff_sleep_clarity'
        ),
        {
          key: 'buff_sleep_clarity',
          name: 'Pikiran Jernih (Beban Mental = 1, +25% Pemahaman & Progres)',
          durationTurns: 4,
        },
      ]

      // Card enters longTermMemoryPile (exhaust until chapter)
      const currentLtm = nextRun.longTermMemoryPile || []
      const nextLtm: TechniqueId[] = currentLtm.includes('TEK_39')
        ? currentLtm
        : [...currentLtm, 'TEK_39' as TechniqueId]

      // Delayed effect: next cycle Pagi (no high-stress penalty for Paripurna rescue)
      const pendingEffects = [...(nextRun.pendingEffects || [])]
      pendingEffects.push({
        id: `delayed-${Date.now()}-TEK_39`,
        dueAtCycle: run.cycle + 1,
        dueAtPhase: 'Pagi',
        sourceTechniqueId: 'TEK_39',
        type: 'sleepConsolidation',
        createdAtCycle: run.cycle,
        createdAtPhase: run.phase,
        payload: {
          isHighStressSleep: false,
          studyActionsToday: run.studyActionsToday ?? 0,
          targetCourse: run.lastStudiedCourse ?? courseName ?? null,
        },
      })

      nextRun = {
        ...nextRun,
        activeConditions: nextConditions,
        longTermMemoryPile: nextLtm,
        pendingEffects,
        sleepDebtNights: 0,
      }
      cardAlerts.push({ text: '🌙 Konsolidasi Tidur & Pembersihan Beban Terjadwal', type: 'info' })
      cardAlerts.push({ text: `🧠 Kartu Disimpan Sementara: ${card?.name ?? 'Sleep Consolidation'}`, type: 'info' })
      logMessage = `Sleep Consolidation: Membersihkan seluruh beban pikiran, memulihkan energi, dan menyimpan kartu di Memori Jangka Panjang hingga akhir Bab.`
      break
    }

    // 🟡 TEK_40 Power Nap (NSDR)
    case 'TEK_40': {
      const { isDizzy, energyGain } = rollPowerNap(run, rng)
      deltaE = energyGain
      deltaS = -2
      deltaU = 2

      const nextConditions = [...(nextRun.activeConditions || [])]
      if (isDizzy) {
        nextConditions.push({
          key: 'sleep_inertia',
          name: 'Pusing Tidur Siang (Progres ×0.7 aksi berikutnya)',
          durationTurns: 1,
        })
        cardAlerts.push({ text: '😵 Pusing Tidur Siang (Progres ×0.7)', type: 'loss' })
        logMessage = `Power Nap: Bangun sedikit pusing (Sleep Inertia), energi pulih +${energyGain}.`
      } else {
        nextConditions.push({
          key: 'nsdr_alertness',
          name: 'Kewaspadaan NSDR (Pemahaman ×1.2 aksi berikutnya)',
          durationTurns: 1,
        })
        cardAlerts.push({ text: '⚡ Kewaspadaan NSDR (Pemahaman ×1.2)', type: 'gain' })
        logMessage = `Power Nap: Tidur siang 20 menit menyegarkan otak, energi pulih +${energyGain}.`
      }

      nextRun = { ...nextRun, activeConditions: nextConditions }
      break
    }

    // 🟢 TEK_41 Exercise Snack
    case 'TEK_41': {
      deltaE = -1
      deltaJ = 2
      deltaS = -3
      deltaU = 1

      // Hand queue for next phase (disabled for Bhumi CHR-07)
      if (run.characterId !== 'CHR-07') {
        const currentMods = nextRun.pendingHandMods ?? { expiresInPhases: 2 }
        nextRun.pendingHandMods = {
          ...currentMods,
          handSizeBonus: 1,
          expiresInPhases: Math.max(currentMods.expiresInPhases, 2),
        }
      }

      // Action boost buff for next phase
      const nextConditions = [
        ...(nextRun.activeConditions || []),
        {
          key: 'exercise_snack_focus',
          name: 'Fokus Olahraga (+10% Progres aksi pertama)',
          durationTurns: 1,
        },
      ]

      nextRun = { ...nextRun, activeConditions: nextConditions }
      cardAlerts.push({ text: '🏃 Fokus Olahraga (+1 Kartu & +10% Progres)', type: 'gain' })
      logMessage = `Exercise Snack: Peregangan fisik menyegarkan tubuh. Babak berikutnya tanganmu +1 kartu!`
      break
    }

    // 🟢 TEK_42 Nature Break
    case 'TEK_42': {
      const wasStudy = checkIsPreviousActionStudy(run)

      if (wasStudy) {
        deltaJ = 3
        deltaS = -3
      } else {
        deltaJ = 2
        deltaS = -2
      }
      deltaE = 1

      // Free reroll in next phase
      const currentMods = nextRun.pendingHandMods ?? { expiresInPhases: 2 }
      nextRun.pendingHandMods = {
        ...currentMods,
        freeRerolls: (currentMods.freeRerolls ?? 0) + 1,
        expiresInPhases: Math.max(currentMods.expiresInPhases, 2),
      }
      cardAlerts.push({ text: '🌳 Udara Segar (+1 Cari Ide Lain)', type: 'gain' })
      logMessage = `Nature Break: Menikmati udara segar. Babak berikutnya kamu mendapat 1 Cari Ide Lain gratis!`
      break
    }

    // 🔴 TEK_43 Peer Teaching
    case 'TEK_43': {
      deltaE = -5
      deltaJ = 2
      deltaS = 2

      const isSameCourseCombo =
        run.lastStudiedCourse && courseName && run.lastStudiedCourse === courseName

      if (isSameCourseCombo) {
        deltaU = 18 // x1.5
        isSuccess = true
        nextRun.riskFailStreak = 0
        cardAlerts.push({ text: '👥 Sinergi Peer Teaching (+18 Pemahaman)', type: 'gain' })
        logMessage = `Peer Teaching Berhasil: Karena baru mempelajari matkul ini, pemahaman melejit +18!`
      } else {
        deltaU = 6 // x0.5
        deltaS += 2
        isSuccess = false
        const currentFailStreak = run.riskFailStreak ?? 0
        nextRun.riskFailStreak = currentFailStreak + 1

        const nextConditions = [
          ...(nextRun.activeConditions || []),
          {
            key: 'tahu_celah',
            name: 'Tahu Celah (+25% Pemahaman aksi belajar berikutnya)',
            durationTurns: 1,
          },
        ]
        nextRun.activeConditions = nextConditions
        cardAlerts.push({ text: '💡 Tahu Celah (+25% Pemahaman Berikutnya)', type: 'gain' })
        logMessage = `Peer Teaching Tersendat: Belum matang mempelajari materi, tapi kamu Tahu Celah untuk belajar berikutnya.`
      }
      break
    }

    // 🔴 TEK_44 Study Group
    case 'TEK_44': {
      deltaE = -4
      deltaJ = 3
      deltaS = -1

      const { isChatterOnly, progress, understanding, extraJoy, failStreak } =
        rollStudyGroup(run, targetTask?.scale ?? 'Sedang', rng)

      nextRun.riskFailStreak = failStreak
      isSuccess = !isChatterOnly

      if (isChatterOnly) {
        deltaP = 0
        deltaU = 4
        deltaJ += extraJoy
        cardAlerts.push({ text: '🗣️ Kebanyakan Ngobrol (Kurang Fokus)', type: 'info' })
        logMessage = `Study Group: Kebanyakan ngobrol! Tugas tidak bergerak, tapi suasana menyenangkan (+Joy).`
      } else {
        deltaP = progress
        deltaU = understanding

        // Advance 1 other active task from a DIFFERENT course
        const otherTask = run.activeTasks.find(
          (t) => t.id !== targetTaskId && t.course !== courseName
        )
        if (otherTask) {
          secondaryTask = {
            taskId: otherTask.id,
            courseName: otherTask.course,
            progress: 6,
            understanding: 4,
          }
        }
        cardAlerts.push({ text: '👥 Diskusi Kelompok Produktif!', type: 'gain' })
        logMessage = `Study Group Efektif: Berdiskusi lancar! Tugas utama dan tugas rekan kelompok ikut maju.`
      }
      break
    }

    // 🟡 TEK_45 Office Hours
    case 'TEK_45': {
      deltaU = 5
      deltaP = 6
      deltaJ = 1
      deltaS = -2

      const isMeetingConflict = rng() < 0.15
      if (isMeetingConflict) {
        deltaE = -1
        cardAlerts.push({ text: '⚠️ Rapat Mendadak Dosen (Konsultasi Singkat)', type: 'info' })
        logMessage = `Office Hours: Dosen sedang ada rapat mendadak. Konsultasi selesai lebih awal (Energi -1).`
      } else {
        deltaE = -3
        const currentMods = nextRun.pendingHandMods ?? { expiresInPhases: 2 }
        nextRun.pendingHandMods = {
          ...currentMods,
          reservedCategory: [
            'Metode Belajar Kognitif',
            'Metakognisi & Refleksi',
          ],
          expiresInPhases: Math.max(currentMods.expiresInPhases, 2),
        }
        nextRun.recentOfficeHoursCycle = run.cycle
        cardAlerts.push({ text: '🎓 Bimbingan Dosen: Jaminan Kartu Kognitif', type: 'gain' })
        logMessage = `Office Hours: Diskusi membuka wawasan! Babak berikutnya terjamin kartu Metode Belajar/Metakognisi.`
      }
      break
    }

    // 🟢 TEK_46 Error Log
    case 'TEK_46': {
      deltaE = -3
      deltaJ = -1
      deltaS = 0
      deltaP = 3

      // Bonus Pemahaman based on low pool
      const missingTenPercents = Math.max(0, Math.floor((100 - poolPercent) / 10))
      const lowPoolBonus = Math.min(8, missingTenPercents)
      deltaU = 4 + lowPoolBonus

      // Queue focusCap = 1 (or 2 for Rendra) and x1.5 multiplier
      const currentMods = nextRun.pendingHandMods ?? { expiresInPhases: 2 }
      nextRun.pendingHandMods = {
        ...currentMods,
        focusCap: 1,
        understandingMult: 1.5,
        reservedStudyCard: true,
        expiresInPhases: Math.max(currentMods.expiresInPhases, 2),
      }
      cardAlerts.push({ text: '🔍 Error Log: Fokus 1 Kartu (Efek ×1.5)', type: 'gain' })
      logMessage = `Error Log: Menemukan celah kesalahan (+${deltaU} Pemahaman). Babak berikutnya fokus satu kartu dengan efek ×1.5!`
      break
    }

    // 🔴 TEK_47 Practice Test
    case 'TEK_47': {
      deltaE = -5
      deltaJ = -2
      deltaS = 2

      const diff =
        (optionChoiceId as 'Mudah' | 'Sedang' | 'Sulit') || 'Sedang'
      const {
        isSuccess: success,
        understanding,
        progress,
        extraJoy,
        extraStress,
        failStreak,
      } = rollRetrieval(run, diff, rng, poolPercent)

      deltaU = understanding
      deltaP = progress
      deltaJ += extraJoy
      deltaS += extraStress
      nextRun.riskFailStreak = failStreak
      isSuccess = success

      if (success) {
        cardAlerts.push({ text: '💯 Uji Mandiri Berhasil!', type: 'gain' })
      } else {
        cardAlerts.push({ text: '📝 Evaluasi Soal Keliru', type: 'info' })
      }

      logMessage = success
        ? `Practice Test (${diff}): Uji mandiri tuntas! Memahami materi dengan solid (+${deltaU} Pemahaman).`
        : `Practice Test (${diff}): Banyak soal keliru (+${deltaU} Pemahaman sebagai bahan evaluasi).`
      break
    }

    // 🟡 TEK_48 Judgment of Learning
    case 'TEK_48': {
      deltaE = -3
      deltaS = 1

      // Accurate ranges: Yakin >= 60%, Ragu 30-59%, Belum < 30%
      const actualRange =
        poolPercent >= 60 ? 'Yakin' : poolPercent >= 30 ? 'Ragu' : 'Belum'
      const guess = optionChoiceId || 'Ragu'
      const isAccurate = guess === actualRange
      isSuccess = isAccurate

      if (isAccurate) {
        deltaU = 10
        deltaP = 6
        deltaJ = 2
        const currentMods = nextRun.pendingHandMods ?? { expiresInPhases: 2 }
        nextRun.pendingHandMods = {
          ...currentMods,
          freeRerolls: (currentMods.freeRerolls ?? 0) + 1,
          expiresInPhases: Math.max(currentMods.expiresInPhases, 2),
        }
        logMessage = `Judgment of Learning: Tebakan metakognisi tepat! Pemahaman menguat (+10) dan dapat 1 Cari Ide Lain gratis.`
      } else {
        deltaU = 4
        deltaP = 0
        deltaJ = 0
        if (guess === 'Yakin' && poolPercent < 60) {
          deltaS += 2
          logMessage = `Judgment of Learning: Terlalu percaya diri (Overconfident)! Materi aslinya belum dikuasai (Stres +2).`
        } else {
          logMessage = `Judgment of Learning: Kalibrasi meleset (+4 Pemahaman). Pemahaman asli sekarang terlihat.`
        }
      }
      break
    }

    // 🟡 TEK_49 If-Then Plan
    case 'TEK_49': {
      deltaE = -2
      deltaJ = 0
      deltaS = -1
      deltaP = 4
      deltaU = 0

      const pendingEffects = [...(nextRun.pendingEffects || [])]
      pendingEffects.push({
        id: `delayed-${Date.now()}-TEK_49`,
        dueAtCycle: run.cycle + 2,
        dueAtPhase: 'Malam',
        sourceTechniqueId: 'TEK_49',
        type: 'ifThenCheck',
        createdAtCycle: run.cycle,
        createdAtPhase: run.phase,
        payload: {
          commitmentChoice: optionChoiceId ?? 'study_after_lecture',
          targetTaskId,
        },
      })
      nextRun.pendingEffects = pendingEffects
      logMessage = `If-Then Plan: Janji komitmen dipasang. Selesaikan dalam 2 Siklus untuk meraih bonus +12 Progres.`
      break
    }

    // 🟢 TEK_50 Environment Design
    case 'TEK_50': {
      deltaE = -2
      deltaJ = 1
      deltaS = -1
      deltaU = 0
      deltaP = 0

      const nextConditions = [
        ...(nextRun.activeConditions || []).filter((c) => c.key !== 'meja_bersih'),
        {
          key: 'meja_bersih',
          name: 'Meja Bersih (+3 Progres Belajar & Reduksi Stres)',
          durationTurns: 3,
        },
      ]
      nextRun.activeConditions = nextConditions
      cardAlerts.push({ text: '✨ Meja Bersih Bebas Distraksi', type: 'gain' })
      logMessage = `Environment Design: Meja belajar bersih & bebas distraksi selama 3 Babak ke depan.`
      break
    }

    // 🟢 TEK_51 Cornell Notes
    case 'TEK_51': {
      deltaE = -4
      deltaJ = -1
      deltaS = 1
      deltaP = 8

      const isSoreOrMalam = run.phase === 'Sore' || run.phase === 'Malam'
      const studiedToday =
        run.lastStudiedCourse && courseName && run.lastStudiedCourse === courseName
      if (isSoreOrMalam && studiedToday) {
        deltaU = 11 // 7 + 4
      } else {
        deltaU = 7
      }

      // Queue 1 study card from discard in next phase
      const currentMods = nextRun.pendingHandMods ?? { expiresInPhases: 2 }
      nextRun.pendingHandMods = {
        ...currentMods,
        reservedStudyCard: true,
        expiresInPhases: Math.max(currentMods.expiresInPhases, 2),
      }
      cardAlerts.push({ text: '📑 Catatan Cornell: Jaminan Kartu Belajar', type: 'gain' })
      logMessage = `Cornell Notes: Format catatan terstruktur rapi (+${deltaU} Pemahaman). Menjamin kartu belajar ditarik berikutnya.`
      break
    }

    // 🟢 TEK_52 Freewriting Sprint
    case 'TEK_52': {
      deltaE = -4
      deltaJ = 1
      deltaS = -2
      deltaU = 0

      const isZeroProgress = targetTask ? targetTask.progress === 0 : false
      if (isZeroProgress) {
        deltaP = 21 // 14 * 1.5
        cardAlerts.push({ text: '⚡ Atasi Kertas Kosong (+21 Progres)', type: 'gain' })
        logMessage = `Freewriting Sprint: Mengatasi kertas kosong! Progres melonjak 1.5x menjadi +21!`
      } else {
        deltaP = 14
        cardAlerts.push({ text: '⚡ Menulis Cepat (+14 Progres)', type: 'gain' })
        logMessage = `Freewriting Sprint: Menulis tanpa jeda menghasilkan +14 Progres.`
      }
      break
    }

    // 🟢 TEK_53 Self-Compassion Break
    case 'TEK_53': {
      deltaE = 1
      deltaJ = 2
      deltaS = -5
      deltaU = 0
      deltaP = 0

      // Remove 1 whitelisted debuff condition
      const whitelist = ['taskFreeze', 'highStress', 'sleepDebt']
      let removedName = ''
      const filteredConditions = (nextRun.activeConditions || []).filter((c) => {
        if (!removedName && whitelist.includes(c.key)) {
          removedName = c.name
          return false
        }
        return true
      })
      nextRun.activeConditions = filteredConditions

      if (removedName) {
        cardAlerts.push({ text: `🕊️ Beban '${removedName}' Dihapus`, type: 'gain' })
      } else {
        cardAlerts.push({ text: '🕊️ Self-Compassion: Stres Mereda', type: 'gain' })
      }

      logMessage = removedName
        ? `Self-Compassion Break: Memaafkan diri sendiri, menghapus beban '${removedName}'.`
        : `Self-Compassion Break: Menenangkan batin dan meredakan stres (-5 Stres).`
      break
    }

    // 🟡 TEK_54 Spaced Echo
    case 'TEK_54': {
      deltaE = -3
      deltaJ = -1
      deltaS = 1
      deltaP = 3

      const currentStages = { ...(nextRun.echoStages || {}) }
      const currentStage = currentStages['TEK_54'] ?? 1
      deltaU = 9 + (currentStage - 1) * 3

      // Card leaves hand and returns at next cycle morning
      if (currentStage >= 3) {
        // Permanent exhaust + mastery
        const currentExhaust = nextRun.exhaustPile || []
        nextRun.exhaustPile = currentExhaust.includes('TEK_54')
          ? currentExhaust
          : [...currentExhaust, 'TEK_54']
        cardAlerts.push({ text: '👑 Spaced Echo Tuntas: +5 Penguasaan Materi', type: 'gain' })
        cardAlerts.push({ text: `🔥 Kartu Keluar (Exhaust): ${card?.name ?? 'Spaced Echo'}`, type: 'info' })
        logMessage = `Spaced Echo: Pengulangan ke-3 selesai! Kartu hangus permanen dan memberikan +5 Penguasaan Materi.`
      } else {
        const nextStage = currentStage + 1
        currentStages['TEK_54'] = nextStage
        const nextDeferred = [...(nextRun.deferredReturnCards || [])]
        nextDeferred.push({
          techniqueId: 'TEK_54',
          returnAtCycle: run.cycle + 1,
          returnAtPhase: 'Pagi',
          echoStage: nextStage,
        })
        nextRun.deferredReturnCards = nextDeferred
        nextRun.echoStages = currentStages

        // Queue reservedFromDiscard for next phase
        const currentMods = nextRun.pendingHandMods ?? { expiresInPhases: 2 }
        nextRun.pendingHandMods = {
          ...currentMods,
          reservedFromDiscard: 1,
          expiresInPhases: Math.max(currentMods.expiresInPhases, 2),
        }
        cardAlerts.push({ text: `🔄 Spaced Echo (Tahap ${currentStage}): Kembali Besok`, type: 'info' })
        logMessage = `Spaced Echo (Tahap ${currentStage}): Menguatkan ingatan (+${deltaU} Pemahaman). Kartu akan kembali besok pagi lebih kuat!`
      }
      break
    }

    // 🔴 TEK_55 Desirable Difficulty
    case 'TEK_55': {
      deltaE = -6
      deltaJ = -3
      deltaS = 3
      deltaP = 2

      if (poolPercent >= 20 && poolPercent <= 70) {
        // Optimal learning zone
        deltaU = 18
        isSuccess = true
        nextRun.riskFailStreak = 0
        cardAlerts.push({ text: '🎯 Zona Pas Belajar (+18 Pemahaman)', type: 'gain' })
        logMessage = `Desirable Difficulty: Berada di Zona Pas (20–70%)! Pemahaman melonjak +18 poin!`
      } else if (poolPercent > 70) {
        deltaU = 4
        isSuccess = true
        cardAlerts.push({ text: '📖 Materi Terlalu Mudah', type: 'info' })
        logMessage = `Desirable Difficulty: Materi terlalu mudah (>70%). Pemahaman hanya bertambah +4 poin.`
      } else {
        // Too difficult (< 20%)
        const isOverwhelmed = rng() < 0.4
        if (isOverwhelmed) {
          deltaU = 5
          deltaS += 2
          isSuccess = false
          const currentFailStreak = run.riskFailStreak ?? 0
          nextRun.riskFailStreak = currentFailStreak + 1
          cardAlerts.push({ text: '⚠️ Materi Terlalu Sulit (+2 Stres)', type: 'stress' })
          logMessage = `Desirable Difficulty: Materi terlalu sulit (<20%) dan kamu kewalahan (+2 Stres tambahan).`
        } else {
          deltaU = 10
          isSuccess = true
          cardAlerts.push({ text: '💡 Konsep Sulit Ditembus (+10 Pemahaman)', type: 'gain' })
          logMessage = `Desirable Difficulty: Berhasil menembus konsep sulit (+10 Pemahaman)!`
        }
      }
      break
    }

    // 🔴 TEK_56 Incubation Walk
    case 'TEK_56': {
      deltaE = -2
      deltaJ = 2
      deltaS = -2

      const lastAction = run.actionHistory[run.actionHistory.length - 1]
      const wasRest = lastAction?.type === 'REST'
      const { isSuccess: success, progress, understanding, failStreak } =
        rollInsight(run, wasRest, run.stats.joy, rng)

      deltaP = progress
      deltaU = understanding
      nextRun.riskFailStreak = failStreak
      isSuccess = success

      if (success) {
        cardAlerts.push({ text: '💡 Ide Cemerlang Muncul! (+25 Progres)', type: 'gain' })
      } else {
        cardAlerts.push({ text: '🚶 Jalan Sore Santai (+4 Progres)', type: 'gain' })
      }

      logMessage = success
        ? `Incubation Walk: Ide cemerlang muncul saat jalan sore! Tugas melonjak +25 Progres!`
        : `Incubation Walk: Menikmati udara sore kampus (+4 Progres, stres reda).`
      break
    }

    // 🟡 TEK_57 Elaborative Interrogation
    case 'TEK_57': {
      deltaE = -4
      deltaJ = -2
      deltaS = 2
      deltaP = 0

      const choice = optionChoiceId || 'why_true'
      if (choice === 'why_true') {
        deltaU = 10
        cardAlerts.push({ text: '🧠 Menyelidiki Fakta (+10 Pemahaman)', type: 'gain' })
        logMessage = `Elaborative Interrogation: Menyelidiki fakta menghasilkan pemahaman stabil (+10).`
      } else if (choice === 'why_difference') {
        const studiedOtherCourse =
          run.lastStudiedCourse && courseName && run.lastStudiedCourse !== courseName
        deltaU = studiedOtherCourse ? 11 : 7
        cardAlerts.push({ text: '🔄 Membedakan Konsep Antar-Matkul', type: 'gain' })
        logMessage = studiedOtherCourse
          ? `Elaborative Interrogation: Membedakan konsep antar-matkul memperkuat pemahaman (+11).`
          : `Elaborative Interrogation: Memetakan perbedaan materi (+7 Pemahaman).`
      } else {
        // when_invalid
        deltaU = 14
        deltaS += 3
        cardAlerts.push({ text: '⚠️ Menguji Batas Materi (+14 Pemahaman, +3 Stres)', type: 'gain' })
        logMessage = `Elaborative Interrogation: Menguji batas materi (+14 Pemahaman, Stres +3).`
      }
      break
    }

    // 🟣 TEK_58 Deliberate Practice
    case 'TEK_58': {
      deltaE = -7
      deltaJ = -3
      deltaS = 3

      const hasRecentOfficeHours =
        run.recentOfficeHoursCycle !== undefined &&
        run.recentOfficeHoursCycle !== null &&
        Math.abs(run.cycle - run.recentOfficeHoursCycle) <= 1

      if (hasRecentOfficeHours) {
        deltaU = 15 // 10 * 1.5
        deltaP = 57 // 38 * 1.5
        const nextConditions = [
          ...(nextRun.activeConditions || []).filter((c) => c.key !== 'jam_terbang'),
          {
            key: 'jam_terbang',
            name: 'Jam Terbang (+15% Pemahaman & Progres hingga akhir semester)',
            durationTurns: -1,
          },
        ]
        nextRun.activeConditions = nextConditions
        cardAlerts.push({ text: '🔥 Sinergi Konsultasi Dosen: Jam Terbang Aktif!', type: 'gain' })
        logMessage = `Deliberate Practice Sempurna! Sinergi Konsultasi Dosen melipatgandakan hasil (U +15, P +57) dan membuka Jam Terbang!`
      } else {
        deltaU = 10
        deltaP = 38
        cardAlerts.push({ text: '💪 Latihan Terarah di Batas Kemampuan', type: 'gain' })
        logMessage = `Deliberate Practice: Latihan terarah di batas kemampuan memberikan +10 Pemahaman dan +38 Progres.`
      }

      // Exhaust permanent
      const currentExhaust = nextRun.exhaustPile || []
      nextRun.exhaustPile = currentExhaust.includes('TEK_58')
        ? currentExhaust
        : [...currentExhaust, 'TEK_58']
      cardAlerts.push({ text: `🔥 Kartu Keluar (Exhaust): ${card?.name ?? 'Deliberate Practice'}`, type: 'info' })
      break
    }

    // 🏡 TEK_59 Homecoming Break (Pulang Kampung - Fase Penutup)
    case 'TEK_59': {
      deltaE = 8
      deltaJ = 5
      deltaS = -6
      deltaU = 0
      deltaP = 0
      const removable = new Set([
        'taskFreeze',
        'highStress',
        'sleepDebt',
        'debuff_doomscrolling',
        'debuff_late_hangout',
        'debuff_binge_watch',
        'debuff_food_coma',
        'competition_fail_stress',
      ])
      nextRun.activeConditions = (nextRun.activeConditions || []).filter(
        (c) => !removable.has(c.key)
      )
      const currentExhaust = nextRun.exhaustPile || []
      nextRun.exhaustPile = currentExhaust.includes('TEK_59')
        ? currentExhaust
        : [...currentExhaust, 'TEK_59']
      cardAlerts.push({
        text: '🏡 Pulang Kampung! Melewati 2 Siklus (Bebas Bolos)',
        type: 'gain',
      })
      cardAlerts.push({
        text: `🔥 Kartu Keluar (Exhaust): ${card?.name ?? 'Homecoming Break'}`,
        type: 'info',
      })
      logMessage =
        'Homecoming Break: Pulang kampung meredakan beban pikiran (+8 Energi, +5 Joy, -6 Stres) & melompati 2 Siklus penuh!'
      break
    }

    // 🎧 TEK_60 Me Time (Fase Penutup)
    case 'TEK_60': {
      deltaE = 4
      deltaJ = 4
      deltaS = -4
      deltaU = 0
      deltaP = 0
      const removable = [
        'taskFreeze',
        'highStress',
        'sleepDebt',
        'debuff_doomscrolling',
        'debuff_late_hangout',
        'debuff_binge_watch',
        'debuff_food_coma',
        'competition_fail_stress',
      ]
      const currentConds = nextRun.activeConditions || []
      const targetCond = currentConds.find((c) => removable.includes(c.key))
      if (targetCond) {
        nextRun.activeConditions = currentConds.filter((c) => c.key !== targetCond.key)
      }
      nextRun.rerollsLeft = (nextRun.rerollsLeft ?? 0) + 1
      const currentExhaust = nextRun.exhaustPile || []
      nextRun.exhaustPile = currentExhaust.includes('TEK_60')
        ? currentExhaust
        : [...currentExhaust, 'TEK_60']
      cardAlerts.push({
        text: '☕ Me Time: Relaksasi & +1 Cari Ide Lain',
        type: 'gain',
      })
      cardAlerts.push({
        text: `🔥 Kartu Keluar (Exhaust): ${card?.name ?? 'Me Time'}`,
        type: 'info',
      })
      logMessage = targetCond
        ? `Me Time: Menghapus kondisi ${targetCond.name}, +4 Energi, +4 Joy, -4 Stres, dan +1 Cari Ide Lain!`
        : 'Me Time: Waktu santai pribadi memulihkan +4 Energi, +4 Joy, -4 Stres, dan +1 Cari Ide Lain!'
      break
    }

    default:
      break
  }

  if (cardAlerts.length > 0) {
    nextRun.pendingFloatingAlerts = [
      ...(nextRun.pendingFloatingAlerts ?? []),
      ...cardAlerts,
    ]
  }

  // Update tracking stats on run
  if (courseName && deltaU > 0) {
    nextRun.lastStudiedCourse = courseName
    nextRun.studyActionsToday = (nextRun.studyActionsToday ?? 0) + 1
  }

  return {
    run: nextRun,
    deltaUnderstanding: deltaU,
    deltaProgress: deltaP,
    deltaStats: {
      energy: deltaE,
      joy: deltaJ,
      stress: deltaS,
    },
    logMessage,
    riskProfile: card?.riskProfile,
    isSuccess,
    secondaryTaskProgress: secondaryTask,
  }
}

/**
 * Resolves delayed effects scheduled for the current cycle and phase.
 */
const PHASES_ORDER: Record<Phase, number> = { Pagi: 0, Siang: 1, Sore: 2, Malam: 3 }

export function resolveDelayedEffectsForPhase(
  run: ActiveRunState
): { run: ActiveRunState; logMessages: string[] } {
  if (!run.pendingEffects || run.pendingEffects.length === 0) {
    return { run, logMessages: [] }
  }

  const dueEffects = run.pendingEffects.filter((e) => {
    if (e.dueAtCycle < run.cycle) return true
    if (e.dueAtCycle === run.cycle) {
      return (PHASES_ORDER[run.phase] ?? 0) >= (PHASES_ORDER[e.dueAtPhase] ?? 0)
    }
    return false
  })

  if (dueEffects.length === 0) {
    return { run, logMessages: [] }
  }

  const remainingEffects = run.pendingEffects.filter(
    (e) => !dueEffects.includes(e)
  )

  let nextRun = { ...run, pendingEffects: remainingEffects }
  const logMessages: string[] = []

  for (const effect of dueEffects) {
    if (effect.type === 'sleepConsolidation') {
      const { studyActionsToday, targetCourse } =
        effect.payload ?? {}
      const gain = Math.min(24, 12 + 4 * (studyActionsToday ?? 0))

      // Ensure Pikiran Jernih lasts a full 4 phases (Pagi, Siang, Sore, Malam) in the new day
      nextRun.activeConditions = [
        ...(nextRun.activeConditions || []).filter((c) => c.key !== 'buff_sleep_clarity'),
        {
          key: 'buff_sleep_clarity',
          name: 'Pikiran Jernih (Beban Mental = 1, +25% Pemahaman & Progres)',
          durationTurns: 4,
        },
      ]

      if (targetCourse && gain > 0) {
        const curUnderstanding = nextRun.courseUnderstanding[targetCourse] ?? 0
        const clampedVal = clampCourseUnderstanding(
          curUnderstanding + gain,
          nextRun.characterId
        )
        nextRun.courseUnderstanding = {
          ...nextRun.courseUnderstanding,
          [targetCourse]: clampedVal,
        }
        logMessages.push(
          `Sleep Consolidation Berbuah Hasil: Pemahaman ${targetCourse} bertambah +${gain} setelah tidur nyenyak!`
        )
      }

      nextRun.pendingFloatingAlerts = [
        ...(nextRun.pendingFloatingAlerts ?? []),
        ...(targetCourse && gain > 0
          ? [{ text: `✨ Konsolidasi Tidur: +${gain} Pemahaman (${targetCourse})`, type: 'gain' as const }]
          : []),
        { text: '🧠 Pikiran Jernih: Beban Mental = 1', type: 'gain' as const },
      ]
    }

    if (effect.type === 'ifThenCheck') {
      const { targetTaskId } = effect.payload ?? {}
      if (targetTaskId) {
        const taskIdx = nextRun.activeTasks.findIndex((t) => t.id === targetTaskId)
        if (taskIdx !== -1) {
          const task = nextRun.activeTasks[taskIdx]
          const nextProgress = Math.min(task.targetProgress, task.progress + 12)
          const updatedTasks = [...nextRun.activeTasks]
          updatedTasks[taskIdx] = { ...task, progress: nextProgress }
          nextRun.activeTasks = updatedTasks
          nextRun.stats = {
            ...nextRun.stats,
            stress: clampStat(nextRun.stats.stress - 1),
          }
          nextRun.pendingFloatingAlerts = [
            ...(nextRun.pendingFloatingAlerts ?? []),
            { text: `🎯 Komitmen Ditepati: +12 Progres`, type: 'progress' as const },
            { text: '-1 Stres', type: 'gain' as const },
          ]
          logMessages.push(`If-Then Plan Terpenuhi: Komitmen ditepati! Tugas ${task.name} bertambah +12 Progres gratis.`)
        }
      }
    }
  }

  return { run: nextRun, logMessages }
}

/**
 * Handles Chapter transition for Long Term Memory cards (e.g. TEK_39).
 * Returns cards from longTermMemoryPile to discardPile.
 */
export function resolveChapterTransitionEffects(
  run: ActiveRunState
): { run: ActiveRunState; recoveredCards: TechniqueId[] } {
  const ltm = run.longTermMemoryPile || []
  if (ltm.length === 0) {
    return { run, recoveredCards: [] }
  }

  const cleanDiscard = [...run.discardPile, ...ltm]
  const recoveredNames = ltm.map((id) => getCardData(id)?.name ?? id).join(', ')
  return {
    run: {
      ...run,
      discardPile: cleanDiscard,
      longTermMemoryPile: [],
      pendingFloatingAlerts: [
        ...(run.pendingFloatingAlerts ?? []),
        { text: `✨ Kartu Kembali ke Dek: ${recoveredNames}`, type: 'gain' },
      ],
    },
    recoveredCards: [...ltm],
  }
}
