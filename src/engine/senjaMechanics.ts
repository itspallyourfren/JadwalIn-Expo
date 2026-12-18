// src/engine/senjaMechanics.ts - Pure deterministic engine for CHR-14 Senja (Memoire)
import {
  SENJA_ALBUM_MAX_SLOTS,
  SENJA_BANNED_CARDS,
  SENJA_ICEBERG_FLAT_BONUS,
  SENJA_NEGATIVE_THOUGHT_IDS,
  SENJA_NEGATIVE_THOUGHT_NORMAL_CHANCE,
  SENJA_RESILIENCE_BASE_PCT,
  SENJA_RESILIENCE_MAX_PCT,
  SENJA_RESILIENCE_REPEAT_EXTRA_PCT,
  SENJA_RUMINATION_TURNS,
} from '../data/constants'
import { isFallacyCard } from '../data/fallacyCards'
import { isSenjaNegativeThoughtCard } from '../data/senjaCards'
import type {
  ActiveRunState,
  Phase,
  SenjaNegativeThoughtId,
  SenjaPhotoSnapshot,
  SenjaTitleKey,
  TaskId,
  TaskRunState,
  TechniqueId,
} from '../data/types'
import { calcSemesterRemainingBabak, clampStat } from './formula'
import { calcHardDeadlineRemainingBabak } from './seruniMechanics'

export function isSenjaBannedCard(cardId: TechniqueId | string): boolean {
  return (SENJA_BANNED_CARDS as readonly string[]).includes(cardId)
}

export function isSenjaHighStressImmune(characterId?: string): boolean {
  return characterId === 'CHR-14'
}

export type SenjaNostalgiaReadinessState =
  | 'READY_CRITICAL'
  | 'READY_DUAL'
  | 'READY_STREAK'
  | 'NEED_PHOTO'
  | 'CHARGING_STRESS'
  | 'CHARGING_JOY'
  | 'IDLE_NO_PHOTO'
  | 'IDLE_HAS_PHOTO'

export interface SenjaNostalgiaStatus {
  ready: boolean
  hasPhoto: boolean
  albumCount: number
  stressFull: boolean
  joyEmpty: boolean
  /** 1-based step aligned with TopBar/ConditionTray (0 when Stress < 10, 1..3 when Stress >= 10) */
  stressStep: number
  /** 1-based step aligned with TopBar/ConditionTray (0 when Joy > 0, 1..4 when Joy <= 0) */
  joyStep: number
  isStressReady: boolean
  isJoyReady: boolean
  isDualCrash: boolean
  /** True at final grace phase before END_07 (3/3) or END_08 (4/4) */
  isImminentFail: boolean
  state: SenjaNostalgiaReadinessState
}

export function getSenjaNostalgiaStatus(
  run: (Pick<ActiveRunState, 'characterId' | 'stats' | 'burnoutStreak' | 'senjaAlbum'> & {
    apathyStreak?: number
  }) | null | undefined
): SenjaNostalgiaStatus {
  if (!run || run.characterId !== 'CHR-14') {
    return {
      ready: false,
      hasPhoto: false,
      albumCount: 0,
      stressFull: false,
      joyEmpty: false,
      stressStep: 0,
      joyStep: 0,
      isStressReady: false,
      isJoyReady: false,
      isDualCrash: false,
      isImminentFail: false,
      state: 'IDLE_NO_PHOTO',
    }
  }
  const albumCount = run.senjaAlbum?.length ?? 0
  const hasPhoto = albumCount > 0
  const stressFull = run.stats.stress >= 10
  const joyEmpty = run.stats.joy <= 0
  const burnoutStreak = run.burnoutStreak ?? 0
  const apathyStreak = run.apathyStreak ?? 0
  const stressStep = stressFull ? Math.min(burnoutStreak + 1, 3) : 0
  const joyStep = joyEmpty ? Math.min(apathyStreak + 1, 4) : 0
  // HUD displays 1-based step (burnoutStreak + 1): step 2/3 corresponds to burnoutStreak >= 1
  const isStressReady = stressFull && burnoutStreak >= 1
  const isJoyReady = joyEmpty && apathyStreak >= 1
  const isDualCrash = stressFull && joyEmpty
  const conditionMet = isStressReady || isJoyReady || isDualCrash
  const ready = hasPhoto && conditionMet
  const isImminentFail = (stressFull && burnoutStreak >= 2) || (joyEmpty && apathyStreak >= 3)

  let state: SenjaNostalgiaReadinessState
  if (ready) {
    if (isImminentFail) state = 'READY_CRITICAL'
    else if (isDualCrash) state = 'READY_DUAL'
    else state = 'READY_STREAK'
  } else if (conditionMet) {
    state = 'NEED_PHOTO'
  } else if (stressFull) {
    state = 'CHARGING_STRESS'
  } else if (joyEmpty) {
    state = 'CHARGING_JOY'
  } else {
    state = hasPhoto ? 'IDLE_HAS_PHOTO' : 'IDLE_NO_PHOTO'
  }

  return {
    ready,
    hasPhoto,
    albumCount,
    stressFull,
    joyEmpty,
    stressStep,
    joyStep,
    isStressReady,
    isJoyReady,
    isDualCrash,
    isImminentFail,
    state,
  }
}

export function isSenjaNostalgiaReady(
  run: (Pick<ActiveRunState, 'characterId' | 'stats' | 'burnoutStreak' | 'senjaAlbum'> & {
    apathyStreak?: number
  }) | null | undefined
): boolean {
  return getSenjaNostalgiaStatus(run).ready
}

export function captureSenjaPhotoSnapshot(
  run: ActiveRunState
): {
  ok: boolean
  reason?: 'NOT_SENJA' | 'NO_FILM'
  burned: boolean
  filmRollsLeft: number
  album: SenjaPhotoSnapshot[]
  snapshot?: SenjaPhotoSnapshot
} {
  if (run.characterId !== 'CHR-14') {
    return {
      ok: false,
      reason: 'NOT_SENJA',
      burned: false,
      filmRollsLeft: run.senjaFilmRollsLeft ?? 0,
      album: run.senjaAlbum ?? [],
    }
  }
  const currentRolls = run.senjaFilmRollsLeft ?? 0
  if (currentRolls <= 0) {
    return {
      ok: false,
      reason: 'NO_FILM',
      burned: false,
      filmRollsLeft: 0,
      album: run.senjaAlbum ?? [],
    }
  }
  const currentAlbum = [...(run.senjaAlbum ?? [])]
  const nextRolls = currentRolls - 1
  if (currentAlbum.length >= SENJA_ALBUM_MAX_SLOTS) {
    return {
      ok: true,
      burned: true,
      filmRollsLeft: nextRolls,
      album: currentAlbum,
    }
  }
  const snapshot: SenjaPhotoSnapshot = {
    id: `photo-${run.cycle}-${run.phase}-${(run.actionHistory?.length ?? 0)}-${currentRolls}`,
    cycle: run.cycle,
    phase: run.phase,
    hand: [...run.hand],
    stats: { ...run.stats },
    activeConditions: run.activeConditions.map((c) => ({ ...c })),
    lastStudiedCourse: run.lastStudiedCourse,
    capturedAtStep: run.actionHistory?.length ?? 0,
  }
  return {
    ok: true,
    burned: false,
    filmRollsLeft: nextRolls,
    album: [...currentAlbum, snapshot],
    snapshot,
  }
}

export function advanceSenjaResilience(
  visitedPhases: Record<string, number> | undefined,
  currentBonusPct: number | undefined,
  cycle: number,
  phase: Phase
): {
  nextVisitedPhases: Record<string, number>
  nextResilienceBonusPct: number
  gainPct: number
  isRevisit: boolean
} {
  const key = `${cycle}-${phase}`
  const prevVisited = { ...(visitedPhases ?? {}) }
  const prevCount = prevVisited[key] ?? 0
  const isRevisit = prevCount >= 1
  const rawGainPct = isRevisit
    ? SENJA_RESILIENCE_BASE_PCT + prevCount * SENJA_RESILIENCE_REPEAT_EXTRA_PCT
    : SENJA_RESILIENCE_BASE_PCT
  const prevTotal = currentBonusPct ?? 0
  const nextResilienceBonusPct = Math.min(
    SENJA_RESILIENCE_MAX_PCT,
    Math.round((prevTotal + rawGainPct) * 10) / 10
  )
  const gainPct = Math.round((nextResilienceBonusPct - prevTotal) * 10) / 10
  prevVisited[key] = prevCount + 1
  return {
    nextVisitedPhases: prevVisited,
    nextResilienceBonusPct,
    gainPct,
    isRevisit,
  }
}

export function calcSenjaIcebergFlatBonus(exhaustPile: readonly TechniqueId[] | undefined): number {
  const stacks = exhaustPile?.length ?? 0
  return stacks * SENJA_ICEBERG_FLAT_BONUS
}

export function resolveSenjaMemoryTagStatus(
  stress: number,
  effectiveEnergyCost: number
): 'POSITIVE_3X' | 'NEGATIVE_EXHAUST' {
  const absCost = effectiveEnergyCost < 0 ? Math.abs(effectiveEnergyCost) : 0
  return stress <= absCost ? 'POSITIVE_3X' : 'NEGATIVE_EXHAUST'
}

export function calcSenjaCardStressDelta(
  rawCardStressDelta: number,
  phase: Phase
): number {
  let delta = rawCardStressDelta
  // Rule 3: All stress-reducing cards lose 1 point of stress reduction (e.g. -2 -> -1)
  if (delta < 0) {
    delta = Math.min(0, delta + 1)
  }
  // Rule 2: Sore & Malam add +1 stress on all positive stress gains
  if (delta > 0 && (phase === 'Sore' || phase === 'Malam')) {
    delta += 1
  }
  return delta
}

export function calcSenjaStartOfPhasePassiveStress(params: {
  targetPhase: Phase
  joy: number
  pinnedActiveCount: number
}): { extraStress: number; reasons: string[] } {
  let extraStress = 0
  const reasons: string[] = []
  if (params.targetPhase === 'Malam' && params.joy <= 4) {
    extraStress += 1
    reasons.push('Melamun Malam Sepi (Joy <= 4): +1 Stres')
  }
  if (params.pinnedActiveCount >= 3) {
    extraStress += 1
    reasons.push('Tekanan 3 Tugas di Meja: +1 Stres')
  }
  return { extraStress, reasons }
}

export function rollSenjaNegativeThought(
  isRumination: boolean,
  seenDuringRumination: readonly SenjaNegativeThoughtId[] | undefined,
  rng: () => number
): SenjaNegativeThoughtId | null {
  if (isRumination) {
    const seen = new Set(seenDuringRumination ?? [])
    const candidates = SENJA_NEGATIVE_THOUGHT_IDS.filter((id) => !seen.has(id))
    if (candidates.length === 0) return null
    const idx = Math.floor(rng() * candidates.length)
    return candidates[Math.min(candidates.length - 1, Math.max(0, idx))]
  }
  if (rng() >= SENJA_NEGATIVE_THOUGHT_NORMAL_CHANCE) return null
  const idx = Math.floor(rng() * SENJA_NEGATIVE_THOUGHT_IDS.length)
  return SENJA_NEGATIVE_THOUGHT_IDS[Math.min(SENJA_NEGATIVE_THOUGHT_IDS.length - 1, Math.max(0, idx))]
}

export function pickNextSenjaTitle(
  existingTitles: readonly SenjaTitleKey[] | undefined,
  rng: () => number
): SenjaTitleKey | null {
  const allTitles: SenjaTitleKey[] = [
    'anak_nakal',
    'anak_jelek',
    'anak_kotor',
    'anak_tidak_berguna',
    'anak_bodoh',
  ]
  const owned = new Set(existingTitles ?? [])
  const remaining = allTitles.filter((t) => !owned.has(t))
  if (remaining.length === 0) return null
  const idx = Math.floor(rng() * remaining.length)
  return remaining[Math.min(remaining.length - 1, Math.max(0, idx))]
}

export function applyAvoidantRuminationSetback(
  tasks: readonly TaskRunState[],
  _pinnedTaskIds: readonly TaskId[] | undefined,
  _selectedTaskId: TaskId | null | undefined,
  count: number,
  progressLoss: number,
  rng: () => number
): {
  nextTasks: TaskRunState[]
  affectedTasks: TaskRunState[]
  nextPinnedTaskIds: TaskId[]
  nextSelectedTaskId: TaskId | null
} {
  const isEligible = (t: TaskRunState) =>
    t.status === 'ACTIVE' && !t.isCourseStudyTask && !t.isOptionalTask
  const regularActive = tasks.filter((t) => isEligible(t) && t.scale !== 'Tugas Akhir')

  const shuffle = (arr: TaskRunState[]) => {
    const copy = [...arr]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      const tmp = copy[i]
      copy[i] = copy[j]
      copy[j] = tmp
    }
    return copy
  }

  // Prioritize active regular tasks with > 0 progress; NEVER apply setback to Tugas Akhir
  const regularWithProgress = shuffle(regularActive.filter((t) => t.progress > 0))
  const regularZeroProgress = shuffle(regularActive.filter((t) => t.progress <= 0))
  const pool = [...regularWithProgress, ...regularZeroProgress]
  const chosen = pool.slice(0, Math.min(count, pool.length))
  const chosenIds = new Set(chosen.map((t) => t.id))

  const nextTasks = tasks.map((t) =>
    chosenIds.has(t.id)
      ? { ...t, progress: Math.max(0, t.progress - progressLoss) }
      : t
  )
  return {
    nextTasks,
    affectedTasks: chosen,
    nextPinnedTaskIds: [],
    nextSelectedTaskId: null,
  }
}

export function exhaustHandForClaustrum(
  hand: readonly TechniqueId[],
  exhaustPile: readonly TechniqueId[],
  discardPile: readonly TechniqueId[]
): {
  exhaustedCards: TechniqueId[]
  nextExhaustPile: TechniqueId[]
  nextDiscardPile: TechniqueId[]
} {
  const nextExhaust = [...exhaustPile]
  const exhaustedCards: TechniqueId[] = []
  const exhaustedSet = new Set<TechniqueId>()
  for (const id of hand) {
    if (isSenjaNegativeThoughtCard(id)) continue
    exhaustedCards.push(id)
    if (!nextExhaust.includes(id)) {
      nextExhaust.push(id)
    }
    exhaustedSet.add(id)
  }
  const nextDiscard = discardPile.filter((id) => !exhaustedSet.has(id))
  return {
    exhaustedCards,
    nextExhaustPile: nextExhaust,
    nextDiscardPile: nextDiscard,
  }
}

export function resolveSenjaNostalgiaTimeLeap(
  run: ActiveRunState,
  photoId: string
): { ok: boolean; nextRun: ActiveRunState; photo?: SenjaPhotoSnapshot } {
  if (run.characterId !== 'CHR-14') return { ok: false, nextRun: run }
  const album = run.senjaAlbum ?? []
  const targetPhoto = album.find((p) => p.id === photoId)
  if (!targetPhoto) return { ok: false, nextRun: run }

  const remainingAlbum = album.filter((p) => p.id !== photoId)
  const resilience = advanceSenjaResilience(
    run.senjaVisitedPhases,
    run.senjaResilienceBonusPct,
    targetPhoto.cycle,
    targetPhoto.phase
  )

  // Tasks & Course Understanding NEVER rewind, but stage-bound deadlines follow the jumped timeline
  const targetSemBabak = calcSemesterRemainingBabak(targetPhoto.cycle, targetPhoto.phase)
  const updatedTasks = run.activeTasks.map((t) => {
    if (t.isCourseStudyTask || t.isOptionalTask) return t
    if (t.hardDeadlineCycle) {
      const stageRemaining = calcHardDeadlineRemainingBabak(
        targetPhoto.cycle,
        targetPhoto.phase,
        t.hardDeadlineCycle,
        t.hardDeadlinePhase ?? 'Malam'
      )
      if (t.status === 'EXPIRED' && stageRemaining > 0) {
        return {
          ...t,
          status: 'ACTIVE' as const,
          remainingBabak: stageRemaining,
          lifespanBabak: Math.max(t.lifespanBabak, stageRemaining),
        }
      }
      if (t.status === 'ACTIVE' || t.status === 'QUEUED') {
        return {
          ...t,
          remainingBabak: stageRemaining,
          lifespanBabak: Math.max(t.lifespanBabak, stageRemaining),
        }
      }
      return t
    }
    if (t.status === 'ACTIVE' && t.scale === 'Tugas Akhir') {
      return {
        ...t,
        remainingBabak: targetSemBabak,
        lifespanBabak: Math.max(t.lifespanBabak, targetSemBabak),
      }
    }
    return t
  })

  // Ensure hand contains photo's cards cleanly without invalidating exhaustPile
  const exhaustedSet = new Set([...(run.exhaustPile ?? []), ...(run.longTermMemoryPile ?? [])])
  const restoredHand = targetPhoto.hand.filter(
    (id) => !isSenjaNegativeThoughtCard(id) && (isFallacyCard(id) || !exhaustedSet.has(id))
  )
  const handSet = new Set(restoredHand)
  const cleanDrawPile = (run.drawPile ?? []).filter((id) => !handSet.has(id) && !exhaustedSet.has(id))
  const cleanDiscardPile = (run.discardPile ?? []).filter((id) => !handSet.has(id) && !exhaustedSet.has(id))

  const nextLastDraftCycle =
    run.lastDraftCycle !== undefined && run.lastDraftCycle > targetPhoto.cycle
      ? Math.max(0, targetPhoto.cycle - 1)
      : run.lastDraftCycle
  const nextThinningUsed =
    Math.ceil(targetPhoto.cycle / 4) < Math.ceil(run.cycle / 4) ? false : run.thinningUsed

  const ruminationCond = {
    key: 'senja_rumination',
    name: 'Ruminasi (Tangan 5, Kartu Main -> Exhaust, Pikiran Negatif Kuat)',
    durationTurns: SENJA_RUMINATION_TURNS,
  }
  const restoredConditions = [
    ...targetPhoto.activeConditions.filter((c) => c.key !== 'senja_rumination'),
    ruminationCond,
  ]

  const nextStats = {
    energy: clampStat(targetPhoto.stats.energy),
    joy: clampStat(targetPhoto.stats.joy),
    stress: clampStat(targetPhoto.stats.stress),
  }

  return {
    ok: true,
    photo: targetPhoto,
    nextRun: {
      ...run,
      cycle: targetPhoto.cycle,
      phase: targetPhoto.phase,
      stats: nextStats,
      hand: restoredHand,
      drawPile: cleanDrawPile,
      discardPile: cleanDiscardPile,
      activeTasks: updatedTasks,
      activeConditions: restoredConditions,
      lastStudiedCourse: targetPhoto.lastStudiedCourse ?? run.lastStudiedCourse,
      burnoutStreak: 0,
      apathyStreak: 0,
      sleepDebtNights: 0,
      rerollsLeft: 2,
      lastDraftCycle: nextLastDraftCycle,
      thinningUsed: nextThinningUsed,
      senjaAlbum: remainingAlbum,
      senjaVisitedPhases: resilience.nextVisitedPhases,
      senjaResilienceBonusPct: resilience.nextResilienceBonusPct,
      senjaRuminationTurnsLeft: SENJA_RUMINATION_TURNS,
      senjaRuminationSeenNegatives: [],
      senjaMemoryTaggedActive: false,
      senjaClaustrumActiveThisTurn: false,
      senjaHelplessnessRuminationPending: false,
      senjaHelplessnessForcedCardIdx: null,
      senjaFightBackPenaltyNextTurn: false,
      senjaHelplessnessLockTurns: 0,
      senjaTitledFlatOnlyTurns: 0,
      senjaNextTurnSingleTechOnly: false,
      senjaNextTurnNoTechCards: false,
      senjaMemorabiliaLockedHand: null,
      senjaNostalgiaCutsceneSeq: (run.senjaNostalgiaCutsceneSeq ?? 0) + 1,
      senjaNostalgiaLeapCount: (run.senjaNostalgiaLeapCount ?? 0) + 1,
      pendingFloatingAlerts: [
        ...(run.pendingFloatingAlerts ?? []),
        { text: `📷 Nostalgia: Kembali ke Hari ${targetPhoto.cycle} (${targetPhoto.phase})!`, type: 'info' },
        { text: `✨ Resiliensi +${resilience.gainPct}% (Total +${resilience.nextResilienceBonusPct}%)`, type: 'gain' },
        { text: '🌀 Ruminasi Aktif (4 Babak)', type: 'stress' },
      ],
      actionHistory: [
        {
          id: `act-nostalgia-${Date.now()}`,
          cycle: run.cycle,
          phase: run.phase,
          type: 'TASK',
          title: `Nostalgia: Kembali ke Hari ${targetPhoto.cycle} (${targetPhoto.phase})`,
          description: `Memutar ulang kenangan foto ke Hari ${targetPhoto.cycle} ${targetPhoto.phase} tanpa mereset progres tugas. Terkena kondisi Ruminasi selama 4 babak.`,
          deltaStats: {
            energy: nextStats.energy - run.stats.energy,
            joy: nextStats.joy - run.stats.joy,
            stress: nextStats.stress - run.stats.stress,
          },
          specialEffects: [
            `Resiliensi: +${resilience.gainPct}% ekstra (Total +${resilience.nextResilienceBonusPct}%)`,
            'Ruminasi (4 Babak): Tangan +2 kartu, kartu yang dimainkan menjadi Exhaust, dan Pikiran Negatif kuat muncul tiap babak.',
          ],
        },
        ...(run.actionHistory ?? []),
      ],
    },
  }
}
