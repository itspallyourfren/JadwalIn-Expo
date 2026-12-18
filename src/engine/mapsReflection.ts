// src/engine/mapsReflection.ts - Pure Engine MAPS-15 Self-Regulation (9 Normalized Ratios) & Decision Latency Evaluator
import {
  ARCHIVE_PINNED_LIMIT,
  ARCHIVE_RECENT_LIMIT,
  HESITATION_DECISION_MS,
  IMPULSIVE_DECISION_MS,
} from '../data/constants'
import type { LocaleId } from '../data/locales/types'
import type {
  ActionLogEntry,
  ActiveRunState,
  DecisionLatencyMetrics,
  Maps15DimensionScore,
  Maps15Evaluation,
  Maps15IndicatorRatios,
  Maps15RegulationLabel,
  ProcrastinationArchetype,
  RunSummary,
  TechniqueId,
  TrainingRunBackup,
} from '../data/types'
import { clampStat, getChapter } from './formula'

export const INITIATION_TECHNIQUES = new Set([
  'TEK_31', 'TEK_08', 'TEK_09', 'TEK_04', 'TEK_27',
  'TEK_40', 'TEK_52', 'TEK_57',
])
export const PLANNING_TECHNIQUES = new Set([
  'TEK_02', 'TEK_10', 'TEK_11', 'TEK_12', 'TEK_25', 'TEK_28', 'TEK_30',
  'TEK_39', 'TEK_46', 'TEK_48', 'TEK_49', 'TEK_50', 'TEK_51', 'TEK_55',
])
export const SHIELD_TECHNIQUES = new Set([
  'TEK_01', 'TEK_05', 'TEK_07', 'TEK_13', 'TEK_14', 'TEK_29', 'TEK_35',
  'TEK_41', 'TEK_42', 'TEK_47', 'TEK_53',
])

const clampRatio = (val: number): number => Math.max(0, Math.min(1, Number.isFinite(val) ? val : 0))

const getDimensionLabel = (score: number): Maps15RegulationLabel => {
  if (score >= 67) return 'Kuat'
  if (score >= 34) return 'Berkembang'
  return 'Perlu Dilatih'
}

const calcLatencyMetrics = (run: ActiveRunState): DecisionLatencyMetrics => {
  const history = run.actionHistory ?? []
  const timedEntries = history.filter(
    (e) => e.type !== 'NIGHT' && typeof e.decisionTimeMs === 'number' && e.decisionTimeMs > 0
  )

  if (timedEntries.length === 0) {
    return {
      avgDecisionSeconds: 0,
      chapterAvgSeconds: [0, 0, 0, 0],
      impulsiveRate: 0,
      impulsiveCount: 0,
      hesitationRate: 0,
      hesitationCount: 0,
      deliberationScore: 100,
      tempoLabel: 'Deliberatif-Seimbang',
    }
  }

  let totalMs = 0
  let impulsiveCount = 0
  let hesitationCount = 0
  const chapterSums = [0, 0, 0, 0]
  const chapterCounts = [0, 0, 0, 0]

  for (const entry of timedEntries) {
    const ms = entry.decisionTimeMs ?? 0
    totalMs += ms
    if (ms < IMPULSIVE_DECISION_MS) impulsiveCount += 1
    if (ms > HESITATION_DECISION_MS) hesitationCount += 1

    const chIdx = Math.min(3, Math.max(0, getChapter(entry.cycle) - 1))
    chapterSums[chIdx] += ms
    chapterCounts[chIdx] += 1
  }

  const totalCount = timedEntries.length
  const avgDecisionSeconds = Number((totalMs / 1000 / totalCount).toFixed(1))
  const chapterAvgSeconds: [number, number, number, number] = [
    chapterCounts[0] > 0 ? Number((chapterSums[0] / 1000 / chapterCounts[0]).toFixed(1)) : 0,
    chapterCounts[1] > 0 ? Number((chapterSums[1] / 1000 / chapterCounts[1]).toFixed(1)) : 0,
    chapterCounts[2] > 0 ? Number((chapterSums[2] / 1000 / chapterCounts[2]).toFixed(1)) : 0,
    chapterCounts[3] > 0 ? Number((chapterSums[3] / 1000 / chapterCounts[3]).toFixed(1)) : 0,
  ]

  const impulsiveRate = Math.round((impulsiveCount / totalCount) * 100)
  const hesitationRate = Math.round((hesitationCount / totalCount) * 100)
  const deliberationScore = clampStat(
    100 - Math.round(impulsiveRate * 0.65) - Math.round(hesitationRate * 0.85),
    0,
    100
  )

  let tempoLabel: DecisionLatencyMetrics['tempoLabel'] = 'Deliberatif-Seimbang'
  if (impulsiveRate >= 35) {
    tempoLabel = 'Pengambil Keputusan Spontan & Tanggap'
  } else if (hesitationRate >= 25) {
    tempoLabel = 'Perencana Analitis & Teliti'
  }

  return {
    avgDecisionSeconds,
    chapterAvgSeconds,
    impulsiveRate,
    impulsiveCount,
    hesitationRate,
    hesitationCount,
    deliberationScore,
    tempoLabel,
  }
}

const resolveArchetype = (
  initiationScore: number,
  timeScore: number,
  focusScore: number,
  overall: number
): ProcrastinationArchetype => {
  const minScore = Math.min(initiationScore, timeScore, focusScore)
  if (minScore >= 67 || (overall >= 70 && minScore >= 55)) {
    return {
      id: 'ARCH_STRATEGIC',
      shortCode: 'STRATEGIC',
      title: 'Strategic Student (Mahasiswa Strategis & Teregulasi)',
      subtitle: 'Regulasi Mandiri Baik · Tempo Terencana',
      psychologicalRoot: 'Efikasi Diri Tinggi & Pengendalian Metakognitif Mandiri',
      strengthFact: 'Mampu memulai tugas tepat waktu, mengatur beban secara berimbang, dan fokus menyelesaikan tugas hingga tuntas.',
      blindSpotFact: 'Tetap waspadai perfeksionisme berlebih saat menghadapi Tugas Akhir berskala besar.',
      discussionPrompt:
        'Strategi pembagian waktu dan pilihan teknik belajar apa yang paling krusial membuat ritme kerjamu tetap seimbang semester ini?',
    }
  }

  const ranked = [
    { key: 'initiation' as const, score: initiationScore },
    { key: 'timeManagement' as const, score: timeScore },
    { key: 'focusPersistence' as const, score: focusScore },
  ].sort((a, b) => a.score - b.score)

  const weakest = ranked[0].key
  if (weakest === 'initiation') {
    return {
      id: 'ARCH_HESITANT',
      shortCode: 'HESITANT',
      title: 'Hesitant Procrastinator (Ragu & Sulit Memulai)',
      subtitle: 'Fokus Latihan: Inisiasi Tugas',
      psychologicalRoot: 'Kecemasan Memulai & Keengganan Langkah Pertama (Task Aversion)',
      strengthFact: 'Saat tugas sudah berhasil disentuh melewati langkah pertama, kamu mampu mengejar ketertinggalan progres.',
      blindSpotFact: 'Sering membiarkan tugas baru mengendap di 0% terlalu lama hingga memicu tambahan beban pikiran.',
      discussionPrompt:
        'Mengapa tugas baru kerap dibiarkan 0% di awal? Pilih kartu teknik pemicu langkah pertama (seperti 5-Second Rule atau The 10-Minute Rule) di rencana berikutnya!',
    }
  }

  if (weakest === 'timeManagement') {
    return {
      id: 'ARCH_DEADLINER',
      shortCode: 'DEADLINER',
      title: 'Deadliner (Fokus Tinggi di Detik Terakhir)',
      subtitle: 'Fokus Latihan: Manajemen Waktu & Beban',
      psychologicalRoot: 'Bias Perencanaan (Planning Fallacy) & Mengandalkan Pacuan Adrenalin',
      strengthFact: 'Memiliki daya dobrak tinggi di saat genting untuk menyelamatkan tugas mendekati tenggat.',
      blindSpotFact: 'Menumpuk pengerjaan di seperempat waktu terakhir dan membiarkan beban tugas malam hari melampaui batas aman.',
      discussionPrompt:
        'Bagaimana cara mencegah penumpukan tugas di malam hari? Gunakan teknik pemecah tugas (Task Chunking) atau matriks prioritas lebih dini!',
    }
  }

  return {
    id: 'ARCH_SWAPPER',
    shortCode: 'SWAPPER',
    title: 'Task Swapper (Mudah Teralihkan / Ganti Fokus)',
    subtitle: 'Fokus Latihan: Ketahanan Fokus',
    psychologicalRoot: 'Residu Perhatian (Attention Residue) & Rentan Distraksi Lingkungan',
    strengthFact: 'Responsif terhadap dinamika semester dan cepat beradaptasi mencoba berbagai variasi kartu teknik.',
    blindSpotFact: 'Sering berpindah-pindah target tugas sebelum tuntas dan mudah tergoda memilih opsi jalan pintas yang merugikan.',
    discussionPrompt:
      'Apa yang paling sering memecah konsentrasimu di tengah jalan? Pasang kartu komitmen dan perisai fokus untuk menahan godaan distraksi kampus!',
  }
}

export const evaluateMaps15 = (run: ActiveRunState): Maps15Evaluation => {
  const eligibleTasks = (run.activeTasks ?? []).filter((t) => t.status !== 'QUEUED')
  const history = run.actionHistory ?? []
  const totalTasks = eligibleTasks.length

  // ============================================================================
  // DIMENSI 1: Core Procrastination (Inisiasi Tugas) — 3 Rasio Perilaku Murni
  // ============================================================================
  let sumStartPosition = 0
  let lateStartCount = 0
  let neverStartedCount = 0
  let totalDelayBabak = 0
  let dragTaskCount = 0

  for (const t of eligibleTasks) {
    const lifespan = Math.max(1, t.lifespanBabak || 16)
    const isNeverStarted = t.progress <= 0 && t.firstTouchedDelayBabak === undefined
    const rawDelay =
      t.firstTouchedDelayBabak !== undefined
        ? t.firstTouchedDelayBabak
        : isNeverStarted
        ? (t.unstartedBabakCount && t.unstartedBabakCount > 0 ? t.unstartedBabakCount : lifespan)
        : t.unstartedBabakCount ?? 0

    totalDelayBabak += rawDelay
    if ((t.unstartedBabakCount ?? (isNeverStarted ? lifespan : 0)) >= 4) {
      dragTaskCount += 1
    }

    const posRatio = isNeverStarted ? 1 : clampRatio(rawDelay / lifespan)
    sumStartPosition += posRatio

    if (isNeverStarted) {
      neverStartedCount += 1
      lateStartCount += 1
    } else if (posRatio >= 0.75 || rawDelay >= Math.max(4, Math.ceil(lifespan * 0.75))) {
      lateStartCount += 1
    }
  }

  const startPosition = totalTasks > 0 ? clampRatio(sumStartPosition / totalTasks) : 0
  const lateStartRate = totalTasks > 0 ? clampRatio(lateStartCount / totalTasks) : 0
  const neverStartedRate = totalTasks > 0 ? clampRatio(neverStartedCount / totalTasks) : 0
  const avgDelayBabak = totalTasks > 0 ? totalDelayBabak / totalTasks : 0

  const d1MeanRatio = (startPosition + lateStartRate + neverStartedRate) / 3
  const initiationScore = clampStat(Math.round(100 * (1 - d1MeanRatio)), 0, 100)

  const initiation: Maps15DimensionScore = {
    score: initiationScore,
    label: getDimensionLabel(initiationScore),
    primaryFact: `Rata-rata tugas baru mulai disentuh setelah didiamkan ${avgDelayBabak.toFixed(1)} babak (${Math.round(startPosition * 100)}% umur tenggat).`,
    secondaryFact:
      dragTaskCount > 0 || neverStartedCount > 0
        ? `Terdapat ${dragTaskCount} tugas yang mengendap di 0% lebih dari 1 hari penuh (${neverStartedCount} tugas tidak pernah disentuh).`
        : 'Seluruh tugas berhasil diinisiasi lebih awal tanpa mengendap lama di 0%.',
  }

  // ============================================================================
  // DIMENSI 2: Poor Time Management (Manajemen Waktu & Beban) — 3 Rasio Murni
  // ============================================================================
  const taskLifespanMap = new Map<string, number>()
  for (const t of eligibleTasks) {
    taskLifespanMap.set(t.name, Math.max(1, t.lifespanBabak || 16))
  }

  let totalProgressVolume = 0
  let criticalProgressVolume = 0
  let progressActionCount = 0
  let deadlinerActionCount = 0

  for (const e of history) {
    if (e.type === 'CARD' && e.deltaProgress && e.deltaProgress.length > 0) {
      progressActionCount += 1
      let actionIsCritical = e.techniqueId === 'TEK_24'

      for (const p of e.deltaProgress) {
        const gain = Math.max(0, p.delta)
        if (gain <= 0) continue
        totalProgressVolume += gain
        const taskLife = taskLifespanMap.get(p.taskName) ?? 16
        const critThreshold = Math.max(4, Math.ceil(taskLife * 0.25))
        const isCritWindow =
          (p.remainingBabak !== undefined && p.remainingBabak <= critThreshold) ||
          e.techniqueId === 'TEK_24'
        if (isCritWindow) {
          criticalProgressVolume += gain
          actionIsCritical = true
        }
      }

      if (actionIsCritical) {
        deadlinerActionCount += 1
      }
    }
  }

  const deadlineClustering =
    totalProgressVolume > 0
      ? clampRatio(criticalProgressVolume / totalProgressVolume)
      : progressActionCount > 0
      ? clampRatio(deadlinerActionCount / progressActionCount)
      : 0

  const missedCount = eligibleTasks.filter(
    (t) => t.status === 'EXPIRED' || t.status === 'DROPPED' || t.isSubmittedInvalid || t.status === 'ACTIVE'
  ).length
  const missedRate = totalTasks > 0 ? clampRatio(missedCount / totalTasks) : 0

  const nightEntries = history.filter((e) => e.type === 'NIGHT')
  const overloadNights = nightEntries.filter(
    (e) =>
      e.description.includes('Overload') ||
      e.description.includes('Beban Mental >= 8') ||
      e.specialEffects?.some((s) => s.includes('Overload') || s.includes('>= 8'))
  ).length
  const totalObservedNights = Math.max(nightEntries.length, Math.max(1, (run.cycle ?? 1) - 1), overloadNights > 0 ? 4 : 1)
  const overloadNightRate = clampRatio(overloadNights / totalObservedNights)

  const d2MeanRatio = (deadlineClustering + missedRate + overloadNightRate) / 3
  const timeScore = clampStat(Math.round(100 * (1 - d2MeanRatio)), 0, 100)

  const timeManagement: Maps15DimensionScore = {
    score: timeScore,
    label: getDimensionLabel(timeScore),
    primaryFact: `${Math.round(deadlineClustering * 100)}% porsi pengerjaan ditumpuk saat tenggat sudah kritis (≤ 25% sisa waktu), dengan ${missedCount} tugas gagal/terlambat kumpul.`,
    secondaryFact: `Mengalami ${overloadNights} malam dengan tumpukan Beban Mental berlebih (Overload ≥ 8).`,
  }

  // ============================================================================
  // DIMENSI 3: Work Disconnection (Ketahanan Fokus) — 3 Rasio Perilaku Murni
  // ============================================================================
  let taskSwitchCount = 0
  let progressTransitionOpportunities = 0
  let lastTargetTaskName: string | null = null
  let lastTargetCompleted = false

  const chronologicalHistory = [...history].reverse()

  for (const e of chronologicalHistory) {
    if (e.type === 'TURN_IN' && e.deltaProgress && e.deltaProgress.length > 0) {
      if (e.deltaProgress[0].taskName === lastTargetTaskName) {
        lastTargetCompleted = true
      }
      continue
    }
    if (e.type === 'CARD' && e.deltaProgress && e.deltaProgress.length > 0) {
      const primaryTarget = e.deltaProgress[0]
      const currentTargetName = primaryTarget.taskName
      const isInterleaving = e.specialEffects?.some((s) => s.includes('Interleaving'))

      if (lastTargetTaskName && !lastTargetCompleted && !isInterleaving) {
        progressTransitionOpportunities += 1
        if (lastTargetTaskName !== currentTargetName) {
          taskSwitchCount += 1
        }
      }

      lastTargetTaskName = currentTargetName
      lastTargetCompleted = primaryTarget.newProgress >= primaryTarget.targetProgress
    }
  }

  const switchDenom = Math.max(4, progressTransitionOpportunities)
  const switchRate = clampRatio(taskSwitchCount / switchDenom)

  const startedTasks = eligibleTasks.filter((t) => t.progress > 0 || t.firstTouchedDelayBabak !== undefined)
  const abandonedStartedCount = startedTasks.filter((t) => t.status !== 'COMPLETED').length
  const abandonRate = startedTasks.length > 0 ? clampRatio(abandonedStartedCount / startedTasks.length) : 0

  const eventEntries = history.filter((e) => e.type === 'EVENT')
  const distractionChosenCount = eventEntries.filter((e) => {
    const desc = `${e.title} ${e.description}`
    if (desc.includes('Bedrest Total') || desc.includes('Oprek Mandiri')) {
      return false
    }
    const progressPenalty = e.deltaProgress?.some((p) => p.delta < 0)
    const understandingPenalty = e.deltaUnderstanding?.some((u) => u.delta < 0)
    const isKnownTemptationChoice =
      desc.includes('Gas Prompt AI') ||
      desc.includes('Otw Kafe Bareng') ||
      desc.includes('Gas Nongkrong Dulu') ||
      desc.includes('Ambil Cuan Lembur') ||
      desc.includes('Bikin Giveaway E-Wallet') ||
      desc.includes('Sikat Magang Idaman')
    return Boolean(progressPenalty || understandingPenalty || isKnownTemptationChoice)
  }).length
  const eventDenom = Math.max(2, eventEntries.length)
  const distractionRate = clampRatio(distractionChosenCount / eventDenom)

  const d3MeanRatio = (switchRate + abandonRate + distractionRate) / 3
  const focusScore = clampStat(Math.round(100 * (1 - d3MeanRatio)), 0, 100)

  const focusPersistence: Maps15DimensionScore = {
    score: focusScore,
    label: getDimensionLabel(focusScore),
    primaryFact: `Berpindah-pindah fokus tugas yang belum rampung sebanyak ${taskSwitchCount} kali (${abandonedStartedCount} tugas dicicil lalu terbengkalai).`,
    secondaryFact: `Tergoda mengambil jalan pintas/distraksi pada ${distractionChosenCount} dilema kampus.`,
  }

  const overallSelfRegulation = Math.round((initiationScore + timeScore + focusScore) / 3)

  const indicators: Maps15IndicatorRatios = {
    startPosition: Number(startPosition.toFixed(2)),
    lateStartRate: Number(lateStartRate.toFixed(2)),
    neverStartedRate: Number(neverStartedRate.toFixed(2)),
    deadlineClustering: Number(deadlineClustering.toFixed(2)),
    missedRate: Number(missedRate.toFixed(2)),
    overloadNightRate: Number(overloadNightRate.toFixed(2)),
    switchRate: Number(switchRate.toFixed(2)),
    abandonRate: Number(abandonRate.toFixed(2)),
    distractionRate: Number(distractionRate.toFixed(2)),
  }

  // --- TELEMETRI TAMBAHAN: Latensi, Rasio Aksi, Top Kartu, & Arketipe ---
  const latency = calcLatencyMetrics(run)

  const actionCounts = {
    card: history.filter((e) => e.type === 'CARD').length,
    rest: history.filter((e) => e.type === 'REST').length,
    lecture: history.filter((e) => e.type === 'LECTURE').length,
  }

  const initCardCount = history.filter(
    (e) => e.type === 'CARD' && e.techniqueId && INITIATION_TECHNIQUES.has(e.techniqueId)
  ).length
  const planCardCount = history.filter(
    (e) => e.type === 'CARD' && e.techniqueId && PLANNING_TECHNIQUES.has(e.techniqueId)
  ).length
  const shieldedCount = history.filter(
    (e) => e.type === 'CARD' && e.techniqueId && SHIELD_TECHNIQUES.has(e.techniqueId)
  ).length

  const cardCountsMap: Record<string, number> = {}
  for (const e of history) {
    if (e.type === 'CARD' && e.techniqueId) {
      cardCountsMap[e.techniqueId] = (cardCountsMap[e.techniqueId] ?? 0) + 1
    }
  }
  const topCards = Object.entries(cardCountsMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, count]) => ({ id: id as TechniqueId, count }))

  const categoryCounts = {
    init: initCardCount,
    plan: planCardCount,
    shield: shieldedCount,
  }

  const archetype = resolveArchetype(initiationScore, timeScore, focusScore, overallSelfRegulation)

  return {
    initiation,
    timeManagement,
    focusPersistence,
    overallSelfRegulation,
    indicators,
    latency,
    actionCounts,
    topCards,
    categoryCounts,
    taskSwitchCount,
    archetype,
  }
}

export const generateTelemetryCode = (
  run: ActiveRunState,
  evalData: Maps15Evaluation,
  groupCode: string = '01',
  runNumber: number = 1,
  run1Baseline?: TrainingRunBackup
): string => {
  const effectiveGroup = run.trainingSession?.groupCode || groupCode
  const effectiveRunNum = run.trainingSession?.isAdmin ? runNumber : (run.trainingSession?.runNumber || runNumber)

  const cleanGroup =
    effectiveGroup
      .trim()
      .replace(/^KEL[-_:\s]*/i, '')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .toUpperCase() || '01'

  const gpaStr = (run.finalGpa ?? 0).toFixed(2)
  const scoreStr = Math.round(run.finalScore ?? 0)
  const mapsStr = `${evalData.initiation.score},${evalData.timeManagement.score},${evalData.focusPersistence.score},${evalData.overallSelfRegulation}`
  const latStr = `${evalData.latency.avgDecisionSeconds.toFixed(1)}s,I${evalData.latency.impulsiveRate}%,H${evalData.latency.hesitationRate}%`
  const chLatStr = evalData.latency.chapterAvgSeconds.map((v) => v.toFixed(1)).join(',')
  const ratioStr = `${evalData.actionCounts.card}C/${evalData.actionCounts.rest}R/${evalData.actionCounts.lecture}L`
  const topStr =
    evalData.topCards.length > 0
      ? evalData.topCards.map((c) => `${c.id}:${c.count}`).join(',')
      : 'NONE'
  const tagsStr = `INIT:${evalData.categoryCounts.init},PLAN:${evalData.categoryCounts.plan},SHLD:${evalData.categoryCounts.shield}`
  const endStr = run.finalEndingId ?? 'END_06'
  const strStr = clampStat(Math.round(run.stats?.stress ?? 0), 0, 10)
  const tskStr = (run.activeTasks ?? []).filter((t) => t.status === 'COMPLETED').length

  const parts = [
    'JADWALIN-V2',
    `KEL:${cleanGroup}`,
    `R:${effectiveRunNum}`,
    `CHR:${run.characterId}`,
    `GPA:${gpaStr}`,
    `SCR:${scoreStr}`,
    `MAPS:${mapsStr}`,
    `LAT:${latStr}`,
    `CH_LAT:${chLatStr}`,
    `RATIO:${ratioStr}`,
    `TOP:${topStr}`,
    `TAGS:${tagsStr}`,
    `SWTCH:${evalData.taskSwitchCount}`,
    `ARCH:${evalData.archetype.shortCode}`,
    `END:${endStr}`,
    `STR:${strStr}`,
    `TSK:${tskStr}`,
  ]

  if (effectiveRunNum === 2 && run1Baseline) {
    parts.push(
      `R1:${run1Baseline.finalGpa.toFixed(2)},${run1Baseline.archetypeShortCode},${run1Baseline.endingId},${run1Baseline.finalStress},${run1Baseline.overallScore}`
    )
  }

  return parts.join('|')
}

export const calcRunActionTiming = (
  actionHistory: ActionLogEntry[] = [],
  runStartedAt?: number,
  nowMs?: number,
  maps15?: Maps15Evaluation
): { avgCardDecisionMs: number; avgRestDecisionMs: number; runDurationMs: number } => {
  const cardEntries = actionHistory.filter(
    (e) => e.type === 'CARD' && typeof e.decisionTimeMs === 'number' && e.decisionTimeMs > 0
  )
  const restEntries = actionHistory.filter(
    (e) => e.type === 'REST' && typeof e.decisionTimeMs === 'number' && e.decisionTimeMs > 0
  )

  const avgCardDecisionMs =
    cardEntries.length > 0
      ? Math.round(cardEntries.reduce((sum, e) => sum + (e.decisionTimeMs ?? 0), 0) / cardEntries.length)
      : 0

  const avgRestDecisionMs =
    restEntries.length > 0
      ? Math.round(restEntries.reduce((sum, e) => sum + (e.decisionTimeMs ?? 0), 0) / restEntries.length)
      : 0

  const timedEntries = actionHistory.filter(
    (e) => e.type !== 'NIGHT' && typeof e.decisionTimeMs === 'number' && e.decisionTimeMs > 0
  )
  let sumDecisionMs = timedEntries.reduce(
    (sum, e) => sum + Math.min(300_000, e.decisionTimeMs ?? 0),
    0
  )

  if (sumDecisionMs === 0 && maps15) {
    const totalActions =
      (maps15.actionCounts?.card ?? 0) +
      (maps15.actionCounts?.rest ?? 0) +
      (maps15.actionCounts?.lecture ?? 0)
    sumDecisionMs = Math.round((maps15.latency?.avgDecisionSeconds ?? 0) * 1000 * totalActions)
  }

  let runDurationMs = sumDecisionMs
  if (typeof runStartedAt === 'number' && runStartedAt > 0 && typeof nowMs === 'number' && nowMs > runStartedAt) {
    const wallClockMs = nowMs - runStartedAt
    if (wallClockMs >= sumDecisionMs && wallClockMs <= sumDecisionMs + 15 * 60 * 1000) {
      runDurationMs = wallClockMs
    }
  }

  return { avgCardDecisionMs, avgRestDecisionMs, runDurationMs }
}

export const formatRunDuration = (durationMs?: number, locale: LocaleId = 'id'): string => {
  if (!durationMs || durationMs <= 0) return '-'
  const totalSec = Math.max(1, Math.round(durationMs / 1000))
  const secUnit = locale === 'id' ? 'dtk' : locale === 'zh' ? '秒' : locale === 'ja' ? '秒' : 's'
  const minUnit = locale === 'id' ? 'mnt' : locale === 'zh' ? '分' : locale === 'ja' ? '分' : 'm'
  const hrUnit = locale === 'id' ? 'jam' : locale === 'zh' ? '小时' : locale === 'ja' ? '時間' : 'h'
  const sep = locale === 'zh' || locale === 'ja' ? '' : ' '

  if (totalSec < 60) return `${totalSec}${sep}${secUnit}`
  if (totalSec < 3600) {
    const mins = Math.floor(totalSec / 60)
    const secs = totalSec % 60
    return secs > 0 ? `${mins}${sep}${minUnit} ${secs}${sep}${secUnit}` : `${mins}${sep}${minUnit}`
  }
  const hrs = Math.floor(totalSec / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  return mins > 0 ? `${hrs}${sep}${hrUnit} ${mins}${sep}${minUnit}` : `${hrs}${sep}${hrUnit}`
}

const isHigherScoredRun = (candidate: RunSummary, incumbent: RunSummary): boolean => {
  if (candidate.finalScore !== incumbent.finalScore) {
    return candidate.finalScore > incumbent.finalScore
  }
  return candidate.finalGpa > incumbent.finalGpa
}

export const pruneArchiveRuns = (runs: RunSummary[]): RunSummary[] => {
  if (!runs || runs.length === 0) return []

  let bestRun: RunSummary | null = null
  const personalBestByChar = new Map<string, RunSummary>()

  for (const r of runs) {
    if (!bestRun || isHigherScoredRun(r, bestRun)) {
      bestRun = r
    }
    const curCharBest = personalBestByChar.get(r.characterId)
    if (!curCharBest || isHigherScoredRun(r, curCharBest)) {
      personalBestByChar.set(r.characterId, r)
    }
  }
  const bestRunId = bestRun?.runId ?? null
  const personalBestIds = new Set<string>(
    Array.from(personalBestByChar.values()).map((r) => r.runId)
  )

  let pinnedCount = 0
  let recentCount = 0
  const result: RunSummary[] = []

  for (const r of runs) {
    const isBest = r.runId === bestRunId
    const isPersonalBest = personalBestIds.has(r.runId)
    let isPinned = Boolean(r.isPinned)
    if (isPinned) {
      if (pinnedCount < ARCHIVE_PINNED_LIMIT) {
        pinnedCount += 1
      } else {
        isPinned = false
      }
    }

    if (isBest || isPersonalBest || isPinned) {
      result.push({ ...r, isBestRun: isBest, isPersonalBest, isPinned })
    } else if (recentCount < ARCHIVE_RECENT_LIMIT) {
      recentCount += 1
      result.push({ ...r, isBestRun: false, isPersonalBest: false, isPinned: false })
    }
  }

  return result
}

export const toggleArchivePin = (
  runs: RunSummary[],
  runId: string
): { runs: RunSummary[]; status: 'PINNED' | 'UNPINNED' | 'LIMIT_REACHED' } => {
  const target = runs.find((r) => r.runId === runId)
  if (!target) return { runs, status: 'UNPINNED' }

  if (target.isPinned) {
    const next = runs.map((r) => (r.runId === runId ? { ...r, isPinned: false } : r))
    return { runs: pruneArchiveRuns(next), status: 'UNPINNED' }
  }

  const currentPinnedCount = runs.filter((r) => r.isPinned).length
  if (currentPinnedCount >= ARCHIVE_PINNED_LIMIT) {
    return { runs, status: 'LIMIT_REACHED' }
  }

  const next = runs.map((r) => (r.runId === runId ? { ...r, isPinned: true } : r))
  return { runs: pruneArchiveRuns(next), status: 'PINNED' }
}
