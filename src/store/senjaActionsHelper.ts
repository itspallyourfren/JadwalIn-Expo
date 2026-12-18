// src/store/senjaActionsHelper.ts - Store orchestration helpers for CHR-14 Senja (Memoire)
import { SENJA_HELPLESSNESS_LOCK_TURNS, SENJA_ICEBERG_FLAT_BONUS, SENJA_MEMORABILIA_LOCK_TURNS, SENJA_TITLED_NORMAL_TURNS } from '../data/constants'
import { isFallacyCard } from '../data/fallacyCards'
import { getSenjaNegativeThoughtCard, isSenjaNegativeThoughtCard, SENJA_TITLES_META } from '../data/senjaCards'
import type { ActiveRunState, Phase, SenjaNegativeThoughtId, TechniqueId } from '../data/types'
import { isTechniquePlayable } from '../engine/deck'
import { clampStat } from '../engine/formula'
import { createRng } from '../engine/rng'
import {
  advanceSenjaResilience,
  applyAvoidantRuminationSetback,
  calcSenjaStartOfPhasePassiveStress,
  captureSenjaPhotoSnapshot,
  exhaustHandForClaustrum,
  pickNextSenjaTitle,
  resolveSenjaMemoryTagStatus,
  resolveSenjaNostalgiaTimeLeap,
} from '../engine/senjaMechanics'
import { getTechniqueData } from '../engine/technique'

type FloatingAlert = { text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info'; staggerMs?: number }

export function applySenjaPhotoCapture(run: ActiveRunState): ActiveRunState {
  if (run.characterId !== 'CHR-14') return run
  const cap = captureSenjaPhotoSnapshot(run)
  if (!cap.ok) {
    return {
      ...run,
      pendingFloatingAlerts: [
        ...(run.pendingFloatingAlerts ?? []),
        { text: '📷 Roll Film Habis (0/5)', type: 'loss' },
      ],
    }
  }
  const alert: FloatingAlert = cap.burned
    ? { text: `🎞️ Film Hangus! Album Penuh (3/3) • Sisa Film ${cap.filmRollsLeft}/5`, type: 'loss' }
    : { text: `📷 Potret Tersimpan: Hari ${run.cycle} (${run.phase}) • Sisa Film ${cap.filmRollsLeft}/5`, type: 'gain' }

  return {
    ...run,
    senjaFilmRollsLeft: cap.filmRollsLeft,
    senjaAlbum: cap.album,
    senjaLastCaptureFlashSeq: (run.senjaLastCaptureFlashSeq ?? 0) + 1,
    pendingFloatingAlerts: [...(run.pendingFloatingAlerts ?? []), alert],
  }
}

export function applySenjaNostalgiaLeap(run: ActiveRunState, photoId: string): ActiveRunState {
  const res = resolveSenjaNostalgiaTimeLeap(run, photoId)
  return res.ok ? res.nextRun : run
}

export function applySenjaHandEffectsOnDraw(
  run: ActiveRunState,
  drawnHand: TechniqueId[],
  negCard: SenjaNegativeThoughtId | null,
  rng: () => number
): ActiveRunState {
  if (run.characterId !== 'CHR-14') return run

  let nextStats = { ...run.stats }
  let nextConditions = [...(run.activeConditions ?? [])]
  const alerts: FloatingAlert[] = [...(run.pendingFloatingAlerts ?? [])]
  const isRumination = (run.senjaRuminationTurnsLeft ?? 0) > 0

  let senjaRuminationSeenNegatives = isRumination ? [...(run.senjaRuminationSeenNegatives ?? [])] : []
  let senjaMemoryTaggedActive = isRumination ? (run.senjaMemoryTaggedActive ?? false) : false
  let senjaClaustrumActiveThisTurn = false
  let senjaHelplessnessLockTurns = isRumination ? 0 : (run.senjaHelplessnessLockTurns ?? 0)
  let senjaHelplessnessRuminationPending = isRumination ? (run.senjaHelplessnessRuminationPending ?? false) : false
  let senjaHelplessnessForcedCardIdx: number | null = null
  let senjaFightBackPenaltyNextTurn = isRumination ? (run.senjaFightBackPenaltyNextTurn ?? false) : false
  let senjaNextTurnSingleTechOnly = false
  let senjaNextTurnNoTechCards = false
  let senjaMemorabiliaLockedHand = isRumination ? null : (run.senjaMemorabiliaLockedHand ?? null)
  let senjaTitledFlatOnlyTurns = isRumination ? 0 : (run.senjaTitledFlatOnlyTurns ?? 0)

  // 1. Handle Energy 10 forced card for Learned Helplessness Rumination (ONLY in Rumination!) or Normal Lock (ONLY outside Rumination!)
  if (isRumination && senjaHelplessnessRuminationPending) {
    senjaHelplessnessRuminationPending = false
    nextStats = { ...nextStats, energy: 10 }
    const playableIndices: number[] = []
    drawnHand.forEach((id, idx) => {
      const card = getTechniqueData(id)
      if (card && isTechniquePlayable(card, 10, run.phase, false, null, 'CHR-14')) {
        playableIndices.push(idx)
      }
    })
    if (playableIndices.length > 0) {
      const pick = playableIndices[Math.floor(rng() * playableIndices.length)]
      senjaHelplessnessForcedCardIdx = pick
      alerts.push({ text: '⛓️ Helplessness: Energi 10 & 1 Kartu Wajib Terpilih!', type: 'stress' })
    }
  } else if (!isRumination && senjaHelplessnessLockTurns > 0) {
    nextStats = { ...nextStats, energy: 3 }
  }

  // 2. Process newly infiltrated Negative Thought card
  if (negCard) {
    const negCardName = getSenjaNegativeThoughtCard(negCard)?.name ?? negCard
    alerts.push({ text: `🌑 Pikiran Negatif Masuk: ${negCardName}`, type: 'stress' })

    if (isRumination && !senjaRuminationSeenNegatives.includes(negCard)) {
      senjaRuminationSeenNegatives.push(negCard)
    }

    if (negCard === 'NEG_01') {
      if (isRumination) {
        senjaMemoryTaggedActive = true
        alerts.push({ text: '📸 Memorabilia (Ruminasi): Semua Kartu Ditandai Memori!', type: 'stress' })
      } else {
        nextStats = { ...nextStats, joy: clampStat(nextStats.joy - 3) }
        const techCards = drawnHand.filter((id) => !isSenjaNegativeThoughtCard(id))
        senjaMemorabiliaLockedHand = {
          cards: techCards,
          turnsLeft: SENJA_MEMORABILIA_LOCK_TURNS,
        }
        alerts.push({ text: '📸 Memorabilia: -3 Joy & Tangan Dikunci 2 Babak', type: 'loss' })
      }
    } else if (negCard === 'NEG_02') {
      if (isRumination) {
        senjaClaustrumActiveThisTurn = true
        alerts.push({ text: '📦 Claustrum: Semua Kartu Tangan Akan Exhaust!', type: 'stress' })
      } else {
        senjaNextTurnSingleTechOnly = true
        alerts.push({ text: '📦 Claustrophobia: Babak Depan Hanya 1 Kartu Teknik', type: 'loss' })
      }
    } else if (negCard === 'NEG_03') {
      if (isRumination) {
        if ((run.senjaRuminationTurnsLeft ?? 0) > 1) {
          senjaHelplessnessRuminationPending = true
          alerts.push({ text: '⛓️ Helplessness (Ruminasi): Paksaan Kartu Babak Depan!', type: 'stress' })
        }
      } else {
        senjaHelplessnessLockTurns = SENJA_HELPLESSNESS_LOCK_TURNS
        nextStats = { ...nextStats, energy: 3 }
        alerts.push({ text: '⛓️ Learned Helplessness: Energi Terkunci di 3 (2 Babak)', type: 'loss' })
      }
    } else if (negCard === 'NEG_04') {
      if (isRumination) {
        alerts.push({ text: '🚪 Avoidant (Ruminasi): Tugas Meja Terlepas & -20 Progres!', type: 'stress' })
      } else {
        senjaNextTurnNoTechCards = true
        alerts.push({ text: '🚪 Avoidant: Babak Depan Tanpa Kartu Teknik', type: 'loss' })
      }
    } else if (negCard === 'NEG_05') {
      if (isRumination) {
        alerts.push({ text: '🏷️ Titled (Ruminasi): Stempel Gelar Negatif Mengintai!', type: 'stress' })
      } else {
        senjaTitledFlatOnlyTurns = SENJA_TITLED_NORMAL_TURNS
        alerts.push({ text: '🏷️ Titled: Efek Khusus Kartu Mati 2 Babak', type: 'loss' })
      }
    }
  }

  return {
    ...run,
    stats: nextStats,
    activeConditions: nextConditions,
    pendingFloatingAlerts: alerts,
    senjaRuminationSeenNegatives,
    senjaMemoryTaggedActive,
    senjaClaustrumActiveThisTurn,
    senjaHelplessnessLockTurns,
    senjaHelplessnessRuminationPending,
    senjaHelplessnessForcedCardIdx,
    senjaFightBackPenaltyNextTurn,
    senjaNextTurnSingleTechOnly,
    senjaNextTurnNoTechCards,
    senjaMemorabiliaLockedHand,
    senjaTitledFlatOnlyTurns,
  }
}

export function applySenjaPostAction(
  prevRun: ActiveRunState,
  nextRun: ActiveRunState,
  actionKind: 'CARD' | 'REST',
  options?: {
    playedCardId?: TechniqueId
    playedHandIndex?: number
    effectiveEnergyCost?: number
  }
): ActiveRunState {
  if (prevRun.characterId !== 'CHR-14') return nextRun

  const rng = createRng(prevRun.seed + prevRun.cycle * 41 + (prevRun.actionHistory?.length ?? 0) * 19)
  let updatedStats = { ...nextRun.stats }
  let updatedTasks = [...nextRun.activeTasks]
  let updatedPinnedIds = [...(nextRun.pinnedTaskIds ?? [])]
  let updatedSelectedTaskId = nextRun.selectedTaskId
  let updatedDiscard = [...nextRun.discardPile]
  let updatedExhaust = [...nextRun.exhaustPile]
  let updatedDeferred = [...(nextRun.deferredReturnCards ?? [])]
  let updatedConditions = [...(nextRun.activeConditions ?? [])]
  let updatedTitles = [...(nextRun.senjaPermanentTitles ?? prevRun.senjaPermanentTitles ?? [])]
  const alerts: FloatingAlert[] = [...(nextRun.pendingFloatingAlerts ?? [])]
  const extraSpecialEffects: string[] = []

  const isRumination = (prevRun.senjaRuminationTurnsLeft ?? 0) > 0

  // 1. Learned Helplessness Rumination Fight-Back check (strictly Rumination-only)
  let fightBackPenaltyNextTurn = isRumination ? (nextRun.senjaFightBackPenaltyNextTurn ?? false) : false
  if (
    isRumination &&
    prevRun.senjaHelplessnessForcedCardIdx !== null &&
    prevRun.senjaHelplessnessForcedCardIdx !== undefined
  ) {
    const isMatch =
      actionKind === 'CARD' && options?.playedHandIndex === prevRun.senjaHelplessnessForcedCardIdx
    if (!isMatch) {
      fightBackPenaltyNextTurn = true
      alerts.push({ text: '⚡ Melawan Paksaan! Babak Depan Energi Menjadi 0', type: 'stress' })
      extraSpecialEffects.push('Fight-Back Learned Helplessness: Energi babak berikutnya turun ke 0')
    }
  }

  // 2. Learned Helplessness Normal Lock: Energy stays locked at 3 (strictly outside Rumination)
  if (!isRumination && (prevRun.senjaHelplessnessLockTurns ?? 0) > 0) {
    updatedStats = { ...updatedStats, energy: 3 }
  }

  // 3. Rumination or Memori Negatif auto-exhaust of played card (Memori strictly inside Rumination)
  if (actionKind === 'CARD' && options?.playedCardId) {
    const cardId = options.playedCardId
    const cardName = getTechniqueData(cardId)?.name ?? cardId
    const isMemoriNeg =
      isRumination &&
      Boolean(prevRun.senjaMemoryTaggedActive) &&
      resolveSenjaMemoryTagStatus(prevRun.stats.stress, options.effectiveEnergyCost ?? 0) === 'NEGATIVE_EXHAUST'

    if (isRumination || isMemoriNeg) {
      if (!updatedExhaust.includes(cardId)) {
        updatedExhaust.push(cardId)
      }
      updatedDiscard = updatedDiscard.filter((id) => id !== cardId)
      updatedDeferred = updatedDeferred.filter((d) => d.techniqueId !== cardId)
      if (isMemoriNeg) {
        alerts.push({ text: `🌑 Memori Terkutuk (3×): ${cardName} Hangus (Exhaust)!`, type: 'loss' })
        extraSpecialEffects.push(`Memori Negatif (Terkutuk 3×): ${cardName} tetap x3 lalu langsung Exhaust permanen`)
      } else if (isRumination) {
        alerts.push({ text: `🔥 Kartu Keluar (Exhaust): ${cardName}`, type: 'loss' })
        extraSpecialEffects.push('Ruminasi Memori: Kartu yang dimainkan langsung Exhaust permanen')
      }
    }
  }

  // 4. Rumination Claustrum: exhaust all remaining cards in hand (including Fallacy, except NEG_*)
  if (isRumination && (prevRun.senjaClaustrumActiveThisTurn || prevRun.hand.includes('NEG_02'))) {
    const clRes = exhaustHandForClaustrum(prevRun.hand, updatedExhaust, updatedDiscard)
    updatedExhaust = clRes.nextExhaustPile
    updatedDiscard = clRes.nextDiscardPile
    if (clRes.exhaustedCards.length > 0) {
      const exhaustedNames = clRes.exhaustedCards
        .map((id) => getTechniqueData(id)?.name ?? id)
        .join(', ')
      alerts.push({ text: `📦 Claustrum: ${clRes.exhaustedCards.length} Kartu Langsung Exhaust!`, type: 'loss' })
      alerts.push({ text: `🔥 Kartu Keluar (Exhaust): ${exhaustedNames}`, type: 'loss' })
      extraSpecialEffects.push(`Claustrum Ruminasi: ${clRes.exhaustedCards.length} kartu di tangan langsung Exhaust (${exhaustedNames})`)
    }
  }

  if (isRumination && prevRun.hand.includes('NEG_04')) {
    const avRes = applyAvoidantRuminationSetback(
      updatedTasks,
      updatedPinnedIds,
      updatedSelectedTaskId,
      2,
      20,
      rng
    )
    updatedTasks = avRes.nextTasks
    updatedPinnedIds = avRes.nextPinnedTaskIds
    updatedSelectedTaskId = avRes.nextSelectedTaskId
    updatedStats = { ...updatedStats, stress: clampStat(updatedStats.stress + 2) }
    const affectedNames = avRes.affectedTasks.map((t) => t.name).join(' & ')
    alerts.push({
      text: '🚪 Avoidant: Tugas Meja Terlepas & -20 Progres (+2 Stres)',
      type: 'stress',
    })
    extraSpecialEffects.push(
      affectedNames
        ? `Avoidant Ruminasi: Tugas meja dikembalikan ke laci, +2 Stres, & -20 Progres pada ${affectedNames}`
        : 'Avoidant Ruminasi: Tugas meja dikembalikan ke laci & +2 Stres'
    )
  }

  // 6. Rumination Titled: grant 1 permanent title
  if (isRumination && prevRun.hand.includes('NEG_05')) {
    const newTitle = pickNextSenjaTitle(updatedTitles, rng)
    if (newTitle) {
      updatedTitles.push(newTitle)
      const meta = SENJA_TITLES_META[newTitle]
      if (newTitle === 'anak_bodoh' && !updatedConditions.some((c) => c.key === 'senja_title_bodoh')) {
        updatedConditions.push({
          key: 'senja_title_bodoh',
          name: `${meta.name}: ${meta.effectDesc}`,
          durationTurns: -1,
        })
      }
      alerts.push({ text: `🏷️ Gelar Permanen: ${meta.name}`, type: 'loss' })
      extraSpecialEffects.push(`Titled Ruminasi — ${meta.name}: ${meta.effectDesc}`)
    }
  }

  // 7. Rest penalties from Titled permanent titles (Anak Jelek -1 Joy, Anak Kotor -1 Energy)
  if (actionKind === 'REST') {
    if (updatedTitles.includes('anak_jelek')) {
      updatedStats = { ...updatedStats, joy: clampStat(updatedStats.joy - 1) }
      extraSpecialEffects.push('Gelar Anak Jelek: Joy istirahat berkurang -1')
    }
    if (updatedTitles.includes('anak_kotor')) {
      updatedStats = { ...updatedStats, energy: clampStat(updatedStats.energy - 1) }
      extraSpecialEffects.push('Gelar Anak Kotor: Energi istirahat berkurang -1')
    }
  }

  // 8. Iceberg stack sync (+3 flat Understanding & Progress per exhausted card)
  const prevStacks = prevRun.senjaIcebergStacks ?? prevRun.exhaustPile?.length ?? 0
  const nextStacks = updatedExhaust.length
  if (nextStacks > prevStacks) {
    const totalFlat = nextStacks * SENJA_ICEBERG_FLAT_BONUS
    alerts.push({
      text: `🧊 Iceberg +${nextStacks - prevStacks} (Total +${totalFlat} Flat Paham & Progres)`,
      type: 'gain',
    })
    extraSpecialEffects.push(`Iceberg: Total +${totalFlat} Flat Pemahaman & Progres (${nextStacks} kartu Exhaust)`)
  }

  // Append extra special effects to latest action history entry
  const updatedHistory = [...(nextRun.actionHistory ?? [])]
  if (updatedHistory.length > 0 && extraSpecialEffects.length > 0) {
    updatedHistory[0] = {
      ...updatedHistory[0],
      specialEffects: [...(updatedHistory[0].specialEffects ?? []), ...extraSpecialEffects],
    }
  }

  return {
    ...nextRun,
    stats: updatedStats,
    activeTasks: updatedTasks,
    pinnedTaskIds: updatedPinnedIds,
    selectedTaskId: updatedSelectedTaskId,
    discardPile: updatedDiscard,
    exhaustPile: updatedExhaust,
    deferredReturnCards: updatedDeferred,
    activeConditions: updatedConditions,
    senjaPermanentTitles: updatedTitles,
    senjaIcebergStacks: nextStacks,
    senjaHelplessnessForcedCardIdx: null,
    senjaFightBackPenaltyNextTurn: fightBackPenaltyNextTurn,
    senjaClaustrumActiveThisTurn: false,
    pendingFloatingAlerts: alerts,
    actionHistory: updatedHistory,
  }
}

export function applySenjaPhaseAdvance(
  prevRun: ActiveRunState,
  targetCycle: number,
  targetPhase: Phase,
  step: number,
  currentStats: { energy: number; joy: number; stress: number },
  pinnedActiveCount: number
): {
  stats: { energy: number; joy: number; stress: number }
  resilience: ReturnType<typeof advanceSenjaResilience>
  ruminationTurnsLeft: number
  helplessnessLockTurns: number
  titledFlatOnlyTurns: number
  memoryTaggedActive: boolean
  helplessnessRuminationPending: boolean
  helplessnessForcedCardIdx: number | null
  claustrumActiveThisTurn: boolean
  fightBackPenaltyNextTurn: boolean
  alerts: FloatingAlert[]
} {
  const resilience = advanceSenjaResilience(
    prevRun.senjaVisitedPhases,
    prevRun.senjaResilienceBonusPct,
    targetCycle,
    targetPhase
  )

  let nextStats = { ...currentStats }
  const alerts: FloatingAlert[] = []

  // Start-of-phase passive stress rules (Rule 1: Malam Joy <= 4, Rule 4: 3 tasks on desk)
  const passiveStress = calcSenjaStartOfPhasePassiveStress({
    targetPhase,
    joy: nextStats.joy,
    pinnedActiveCount,
  })
  if (passiveStress.extraStress > 0) {
    nextStats = {
      ...nextStats,
      stress: clampStat(nextStats.stress + passiveStress.extraStress),
    }
    for (const reason of passiveStress.reasons) {
      alerts.push({ text: `🌧️ ${reason}`, type: 'stress' })
    }
  }

  const nextRumination = Math.max(0, (prevRun.senjaRuminationTurnsLeft ?? 0) - step)
  const isStillRumination = nextRumination > 0
  const nextHelplessnessLock = isStillRumination
    ? 0
    : Math.max(0, (prevRun.senjaHelplessnessLockTurns ?? 0) - step)
  const nextTitledFlatOnly = isStillRumination
    ? 0
    : Math.max(0, (prevRun.senjaTitledFlatOnlyTurns ?? 0) - step)

  if (!isStillRumination && nextHelplessnessLock > 0) {
    nextStats = { ...nextStats, energy: 3 }
  }
  let nextFightBack = isStillRumination ? (prevRun.senjaFightBackPenaltyNextTurn ?? false) : false
  if (nextFightBack) {
    nextStats = { ...nextStats, energy: 0 }
    nextFightBack = false
    alerts.push({ text: '⚡ Efek Fight-Back: Energi Drop ke 0!', type: 'loss' })
  }

  return {
    stats: nextStats,
    resilience,
    ruminationTurnsLeft: nextRumination,
    helplessnessLockTurns: nextHelplessnessLock,
    titledFlatOnlyTurns: nextTitledFlatOnly,
    memoryTaggedActive: isStillRumination ? (prevRun.senjaMemoryTaggedActive ?? false) : false,
    helplessnessRuminationPending: isStillRumination ? (prevRun.senjaHelplessnessRuminationPending ?? false) : false,
    helplessnessForcedCardIdx: null,
    claustrumActiveThisTurn: false,
    fightBackPenaltyNextTurn: nextFightBack,
    alerts,
  }
}

export function sanitizeSenjaHandPiles(
  hand: TechniqueId[],
  drawPile: TechniqueId[],
  discardPile: TechniqueId[]
): { hand: TechniqueId[]; drawPile: TechniqueId[]; discardPile: TechniqueId[] } {
  return {
    hand,
    drawPile: drawPile.filter((id) => !isFallacyCard(id) && !isSenjaNegativeThoughtCard(id)),
    discardPile: discardPile.filter((id) => !isFallacyCard(id) && !isSenjaNegativeThoughtCard(id)),
  }
}
