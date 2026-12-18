// src/engine/researchSync.ts - Pure Engine & API Client for Research Data Sync (Google Apps Script Webhook)
import karakterJson from '../data/karakter.json'
import { EXPERT_CHARACTERS } from '../data/expertCharacters'
import type {
  ActionLogEntry,
  ActiveRunState,
  CharacterData,
  Maps15Evaluation,
  Phase,
  RunSummary,
  TrainingRunBackup,
} from '../data/types'
import { clampStat } from './formula'
import { PLANNING_TECHNIQUES } from './mapsReflection'

const getEnvWebhookUrl = (): string => {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_RESEARCH_WEBHOOK_URL) {
    return import.meta.env.VITE_RESEARCH_WEBHOOK_URL
  }
  return 'https://script.google.com/macros/s/AKfycbxHM_GlA9-gM-FSzX-vOUewlcMBuCX5DfoGmkK8QVCbpGODEK8Q5PoYL69dnlgzu_YC/exec'
}

export const DEFAULT_RESEARCH_WEBHOOK_URL = getEnvWebhookUrl()

export const DEFAULT_OPEN_RESEARCH_WEBHOOK_URL: string =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_OPEN_RESEARCH_WEBHOOK_URL
    ? String(import.meta.env.VITE_OPEN_RESEARCH_WEBHOOK_URL)
    : 'https://script.google.com/macros/s/AKfycbyxExWUram56Bmqov6H2mj-cWi9tmuCbrnGkGpwJ6LkBDKUFzEQYgsa6my0_DzPwqw6/exec'

export const OPEN_RESEARCH_OUTBOX_KEY = 'jadwalin-research-outbox'
export const OPEN_RESEARCH_SENT_IDS_KEY = 'jadwalin-research-sent-runs'

export type ResearchSyncPayload = {
  recovered?: boolean
  timestamp: string
  groupCode: string
  runNumber: number
  characterId: string
  finalGpa: number
  finalScore: number
  finalEndingId: string
  finalStress: number
  completedTasksCount: number
  initiationScore: number
  timeManagementScore: number
  focusScore: number
  overallSelfRegulation: number
  avgLatencySeconds: number
  impulsiveRate: number
  hesitationRate: number
  taskSwitchCount: number
  tempoLabel: string
  archetypeId: string
  archetypeName: string
  archetype: string
  actionCounts: {
    card: number
    rest: number
    lecture: number
  }
  categoryCounts: {
    init: number
    plan: number
    shield: number
  }
  topCards: string
  committedCardsFulfilled?: string
  telemetryCode: string
  run1BaselineGPA?: number
}

/**
 * Builds the canonical research sync payload from run state, evaluation data, and telemetry code.
 */
export const buildResearchPayload = (
  run: ActiveRunState,
  evalData: Maps15Evaluation,
  telemetryCode: string,
  run1Baseline?: TrainingRunBackup
): ResearchSyncPayload => {
  const effectiveGroup =
    run.trainingSession?.groupCode?.trim().toUpperCase() || '01'
  const effectiveRunNum = run.trainingSession?.runNumber ?? 1

  const topCardsStr =
    evalData.topCards.length > 0
      ? evalData.topCards.map((c) => `${c.id}:${c.count}`).join(',')
      : 'NONE'

  const completedCount = (run.activeTasks ?? []).filter(
    (t) => t.status === 'COMPLETED'
  ).length

  let committedCardsFulfilled: string | undefined
  if (run1Baseline?.plan?.committedCardIds) {
    const playedMap: Record<string, number> = {}
    for (const h of run.actionHistory ?? []) {
      if (h.techniqueId) {
        playedMap[h.techniqueId] = (playedMap[h.techniqueId] ?? 0) + 1
      }
    }
    committedCardsFulfilled = run1Baseline.plan.committedCardIds
      .map((cid) => `${cid}:${playedMap[cid] ? 'OK' : 'MISSED'}`)
      .join(',')
  }

  return {
    timestamp: new Date().toISOString(),
    groupCode: effectiveGroup,
    runNumber: effectiveRunNum,
    characterId: run.characterId ?? 'CHR-01',
    finalGpa: Number((run.finalGpa ?? 0).toFixed(2)),
    finalScore: Math.round(run.finalScore ?? 0),
    finalEndingId: run.finalEndingId ?? 'END_06',
    finalStress: clampStat(Math.round(run.stats?.stress ?? 0), 0, 10),
    completedTasksCount: completedCount,
    initiationScore: evalData.initiation.score,
    timeManagementScore: evalData.timeManagement.score,
    focusScore: evalData.focusPersistence.score,
    overallSelfRegulation: evalData.overallSelfRegulation,
    avgLatencySeconds: Number(evalData.latency.avgDecisionSeconds.toFixed(1)),
    impulsiveRate: evalData.latency.impulsiveRate,
    hesitationRate: evalData.latency.hesitationRate,
    taskSwitchCount: evalData.taskSwitchCount,
    tempoLabel: evalData.latency.tempoLabel,
    archetypeId: evalData.archetype.id,
    archetypeName: evalData.archetype.title,
    archetype: evalData.archetype.title,
    actionCounts: {
      card: evalData.actionCounts.card,
      rest: evalData.actionCounts.rest,
      lecture: evalData.actionCounts.lecture,
    },
    categoryCounts: {
      init: evalData.categoryCounts.init,
      plan: evalData.categoryCounts.plan,
      shield: evalData.categoryCounts.shield,
    },
    topCards: topCardsStr,
    committedCardsFulfilled,
    telemetryCode,
    run1BaselineGPA: run1Baseline?.finalGpa,
  }
}

/**
 * Sends research payload to Google Apps Script Webhook.
 * Uses text/plain or no-cors POST to bypass Google Apps Script CORS redirection limits cleanly.
 */
export const sendResearchDataToWebhook = async (
  payload: ResearchSyncPayload,
  targetUrl: string = DEFAULT_RESEARCH_WEBHOOK_URL
): Promise<{ success: boolean; error?: string }> => {
  if (!targetUrl || !targetUrl.startsWith('http')) {
    return { success: false, error: 'URL webhook tidak valid' }
  }

  try {
    const bodyStr = JSON.stringify(payload)

    // Retry dengan jeda acak agar banyak kelompok tidak menabrak server bersamaan.
    // Sukses = fetch tidak melempar error (respons no-cors memang tidak bisa dibaca).
    const MAX_ATTEMPTS = 4
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        await fetch(targetUrl, {
          method: 'POST',
          mode: 'no-cors',
          keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: bodyStr,
        })
        return { success: true }
      } catch (err: unknown) {
        if (attempt === MAX_ATTEMPTS) throw err
        await new Promise((r) => setTimeout(r, 1000 * attempt + Math.random() * 1000))
      }
    }
    return { success: false, error: 'Gagal mengirim' }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    return { success: false, error: errorMsg }
  }
}

/**
 * Pemulihan: kirim ulang run pelatihan dari arsip lokal yang belum pernah tercatat terkirim.
 * Server men-dedupe berdasarkan groupCode + runNumber (flag recovered).
 */
export const resendArchivedTrainingRuns = async (runs: RunSummary[]): Promise<void> => {
  const SENT_KEY = 'jadwalin-research-recovered'
  const sent: string[] = JSON.parse(localStorage.getItem(SENT_KEY) ?? '[]')
  for (const r of runs) {
    if (!r.trainingGroupCode || !r.maps15 || sent.includes(r.runId)) continue
    const m = r.maps15
    const res = await sendResearchDataToWebhook({
      recovered: true,
      timestamp: new Date().toISOString(),
      groupCode: r.trainingGroupCode.trim().toUpperCase(),
      runNumber: r.trainingRunNumber ?? 1,
      characterId: r.characterId,
      finalGpa: Number(r.finalGpa.toFixed(2)),
      finalScore: Math.round(r.finalScore),
      finalEndingId: r.endingId,
      finalStress: r.finalStress ?? 0,
      completedTasksCount: r.completedTasksCount,
      initiationScore: m.initiation.score,
      timeManagementScore: m.timeManagement.score,
      focusScore: m.focusPersistence.score,
      overallSelfRegulation: m.overallSelfRegulation,
      avgLatencySeconds: Number(m.latency.avgDecisionSeconds.toFixed(1)),
      impulsiveRate: m.latency.impulsiveRate,
      hesitationRate: m.latency.hesitationRate,
      taskSwitchCount: m.taskSwitchCount,
      tempoLabel: m.latency.tempoLabel,
      archetypeId: m.archetype.id,
      archetypeName: m.archetype.title,
      archetype: m.archetype.title,
      actionCounts: m.actionCounts,
      categoryCounts: m.categoryCounts,
      topCards: m.topCards.map((c) => `${c.id}:${c.count}`).join(',') || 'NONE',
      telemetryCode: `RECOVERED-${r.runId}`,
    })
    if (res.success) {
      sent.push(r.runId)
      localStorage.setItem(SENT_KEY, JSON.stringify(sent))
    }
  }
}

// ============================================================================
// OPEN RESEARCH V3: 6-VARIABLE PSYCHOMETRIC TELEMETRY & ACK-VERIFIED OUTBOX
// ============================================================================

export type OpenResearchUserMeta = {
  anonymousUserId: string
  runSequenceNumber: number
  playerLocale: string
  age: number
  ageGroup: string
  activityStatus: string
  gender: string
  signatureMeta: string
  signatureDataUrl: string
}

export type OpenResearchPayload = {
  runId: string
  timestamp: string
  anonymousUserId: string
  runSequenceNumber: number
  playerLocale: string
  age: number
  ageGroup: string
  activityStatus: string
  gender: string
  signatureMeta: string
  signatureDataUrl: string
  characterId: string
  finalGpa: number
  finalScore: number
  finalEndingId: string
  finalStress: number
  finalJoy: number
  finalEnergy: number
  totalCyclesCompleted: number
  completedTasksCount: number
  absenceCount: number
  // 1. Academic Procrastination (MAPS-15)
  mapsInitiationScore: number
  mapsTimeMgmtScore: number
  mapsFocusScore: number
  mapsOverallScore: number
  archetypeId: string
  archetypeTitle: string
  // 2. Self-Regulated Learning (SRL - Zimmerman)
  srlPlanningRatio: number
  srlMonitoringRatio: number
  srlOverallScore: number
  // 3. Coping Strategy (Brief COPE)
  copingProblemFocusedRate: number
  copingAvoidantRate: number
  copingDominantStyle: 'Problem-Focused' | 'Avoidant' | 'Balanced'
  // 4. Academic Burnout Risk (MBI-SS)
  burnoutHighStressBabak: number
  burnoutLowJoyBabak: number
  burnoutOverloadNights: number
  burnoutRiskIndex: number
  // 5. Decision-Making Style (GDMS & Dual-Process)
  avgLatencySeconds: number
  impulsiveRate: number
  hesitationRate: number
  taskSwitchCount: number
  decisionStyleLabel: string
  // 6. Maladaptive Perfectionism & Clutch (APS-R)
  used85ClutchRule: boolean
  avgSubmitProgressPct: number
  perfectionismTendency: 'Adaptive' | 'Perfectionist-Rigid' | 'Pragmatic-Clutch'
  topCards: string
  // 7. Full Gameplay Record (for External Run Inspector & Process Mining)
  actionHistoryJson: string
  tasksSnapshotJson: string
  courseGradesJson: string
  courseUnderstandingJson: string
  deckAndConditionsJson: string
  replayBundleBase64: string
  // 8. Sistem Tugas V2 & Fase Penutup (Boundary Setting & Psychological Detachment)
  optionalTasksOfferedCount: number
  optionalTasksAcceptedCount: number
  optionalTasksCompletedCount: number
  optionalCategoryBreakdown: string
  competitionIpkBonus: number
  endgameChoice: 'EARLY_COMPLETE' | 'CONTINUE' | 'NONE'
  closingLifeQualityCardsUsed: string
}

const encodeUtf8Base64 = (text: string): string => {
  try {
    const bytes = new TextEncoder().encode(text)
    let binary = ''
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i])
    }
    return btoa(binary)
  } catch {
    return ''
  }
}

const truncateCellSafe = (text: string, maxLen = 45000): string =>
  text.length <= maxLen ? text : `${text.slice(0, maxLen - 15)}...[TRUNCATED]`

const PHASE_ORDER: Record<Phase, number> = { Pagi: 0, Siang: 1, Sore: 2, Malam: 3 }

const toChronologicalHistory = (history: ActionLogEntry[]): ActionLogEntry[] => {
  if (history.length <= 1) return history
  const first = history[0]
  const last = history[history.length - 1]
  const firstKey = (first.cycle ?? 1) * 4 + (PHASE_ORDER[first.phase] ?? 0)
  const lastKey = (last.cycle ?? 1) * 4 + (PHASE_ORDER[last.phase] ?? 0)
  // Store records newest-first; reverse unless explicitly pre-sorted oldest-first
  return firstKey < lastKey ? history : [...history].reverse()
}

export const buildOpenResearchPayload = (
  run: ActiveRunState,
  evalData: Maps15Evaluation,
  userMeta: OpenResearchUserMeta,
  runIdOverride?: string
): OpenResearchPayload => {
  const history = run.actionHistory ?? []
  const chronologicalHistory = toChronologicalHistory(history)
  const tasks = run.activeTasks ?? []
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED')
  const totalCyclesCompleted = Math.max(1, run.cycle ?? 1)

  // 1. SRL (Self-Regulated Learning): Planning & Monitoring
  const cardActions = history.filter((h) => h.type === 'CARD')
  const planningCardCount = cardActions.filter(
    (h) => h.techniqueId && PLANNING_TECHNIQUES.has(h.techniqueId)
  ).length
  const srlPlanningRatio =
    cardActions.length > 0
      ? clampStat(Math.round((planningCardCount / cardActions.length) * 100), 0, 100)
      : 0

  // Monitoring: proactive rests before energy hits 0 or stress >= 9
  const charData =
    (karakterJson as CharacterData[]).find((c) => c.id === run.characterId) ??
    EXPERT_CHARACTERS.find((c) => c.id === run.characterId)
  let runningEnergy = charData?.initialEnergy ?? 10
  let runningStress = charData?.initialStress ?? 0
  let runningJoy = charData?.initialJoy ?? 6
  let highStressBabak = 0
  let lowJoyBabak = 0
  let proactiveRests = 0
  let totalRests = 0
  let problemFocusedUnderStress = 0
  let avoidantUnderStress = 0

  for (const entry of chronologicalHistory) {
    const isUnderStress = runningStress >= 7
    if (entry.type === 'REST') {
      totalRests += 1
      if (runningEnergy > 0 && runningStress < 9) {
        proactiveRests += 1
      }
      if (isUnderStress) avoidantUnderStress += 1
    } else if (entry.type === 'CARD') {
      if (isUnderStress) problemFocusedUnderStress += 1
    } else if (
      entry.type === 'LECTURE' &&
      (entry.title.toLowerCase().includes('bolos') || entry.title.toLowerCase().includes('skip'))
    ) {
      if (isUnderStress) avoidantUnderStress += 1
    }

    if (entry.deltaStats) {
      runningEnergy = clampStat(runningEnergy + (entry.deltaStats.energy ?? 0), 0, 10)
      runningJoy = clampStat(runningJoy + (entry.deltaStats.joy ?? 0), 0, 10)
      runningStress = clampStat(runningStress + (entry.deltaStats.stress ?? 0), 0, 10)
    }

    if (entry.type !== 'NIGHT') {
      if (runningStress >= 8) highStressBabak += 1
      if (runningJoy <= 2) lowJoyBabak += 1
    }
  }

  const srlMonitoringRatio =
    totalRests > 0 ? clampStat(Math.round((proactiveRests / totalRests) * 100), 0, 100) : 50
  const srlOverallScore = clampStat(
    Math.round(srlPlanningRatio * 0.5 + srlMonitoringRatio * 0.5),
    0,
    100
  )

  // 3. Coping Strategy
  const stressResponses = problemFocusedUnderStress + avoidantUnderStress
  const copingProblemFocusedRate =
    stressResponses > 0
      ? Math.round((problemFocusedUnderStress / stressResponses) * 100)
      : cardActions.length >= totalRests
        ? 75
        : 40
  const copingAvoidantRate = 100 - copingProblemFocusedRate
  const copingDominantStyle: OpenResearchPayload['copingDominantStyle'] =
    copingProblemFocusedRate >= 60
      ? 'Problem-Focused'
      : copingAvoidantRate >= 60
        ? 'Avoidant'
        : 'Balanced'

  // 4. Burnout Risk Index
  const burnoutOverloadNights = Math.round(evalData.indicators.overloadNightRate * totalCyclesCompleted)
  const burnoutRiskIndex = clampStat(
    Math.round(
      Math.min(40, highStressBabak * 5) +
        Math.min(30, lowJoyBabak * 4) +
        Math.min(30, burnoutOverloadNights * 5)
    ),
    0,
    100
  )

  // 5. Decision Style Label
  let decisionStyleLabel = 'Balanced-Deliberative'
  if (evalData.latency.impulsiveRate >= 35) {
    decisionStyleLabel = 'Impulsive-Fast'
  } else if (evalData.latency.hesitationRate >= 25) {
    decisionStyleLabel = 'Hesitant-Analytical'
  }

  // 6. Perfectionism & Clutch 85%
  const used85ClutchRule =
    run.finalEndingId === 'END_05' ||
    history.some((h) => h.type === 'TURN_IN' && h.description.includes('85%'))
  const avgSubmitProgressPct =
    completedTasks.length > 0
      ? Math.round(
          completedTasks.reduce(
            (acc, t) => acc + Math.min(100, Math.round((t.progress / Math.max(1, t.targetProgress)) * 100)),
            0
          ) / completedTasks.length
        )
      : 0

  let perfectionismTendency: OpenResearchPayload['perfectionismTendency'] = 'Adaptive'
  if (used85ClutchRule) {
    perfectionismTendency = 'Pragmatic-Clutch'
  } else if (
    (run.finalEndingId === 'END_07' || run.finalEndingId === 'END_10') &&
    avgSubmitProgressPct >= 95
  ) {
    perfectionismTendency = 'Perfectionist-Rigid'
  }

  const runId =
    runIdOverride ??
    `RUN-${userMeta.anonymousUserId}-${run.seed ?? 0}-${run.characterId ?? 'CHR'}-${Date.now()}`

  const topCardsStr =
    evalData.topCards.length > 0
      ? evalData.topCards.map((c) => `${c.id}:${c.count}`).join(',')
      : 'NONE'

  const actionHistoryJson = truncateCellSafe(JSON.stringify(history))
  const tasksSnapshotJson = truncateCellSafe(
    JSON.stringify(
      tasks.map((t) => ({
        id: t.id,
        name: t.name,
        course: t.course,
        scale: t.scale,
        status: t.status,
        progress: t.progress,
        targetProgress: t.targetProgress,
        remainingBabak: t.remainingBabak,
        lifespanBabak: t.lifespanBabak,
        finalGrade: t.finalGrade,
      }))
    )
  )
  const courseGradesJson = JSON.stringify(run.courseGrades ?? {})
  const courseUnderstandingJson = JSON.stringify(run.courseUnderstanding ?? {})
  const deckAndConditionsJson = JSON.stringify({
    deck: run.deck ?? [],
    exhaustPile: run.exhaustPile ?? [],
    activeConditions: (run.activeConditions ?? []).map((c) => ({
      key: c.key,
      name: c.name,
      durationTurns: c.durationTurns,
    })),
  })
  // 8. Sistem Tugas V2 & Fase Penutup (Optional Tasks & Closing Phase)
  const optionalTasks = run.activeOptionalTasks ?? []
  const optionalTasksOfferedCount = Math.max(
    run.offeredOptionalDefinitionIds?.length ?? 0,
    optionalTasks.length
  )
  const optionalTasksAcceptedCount = optionalTasks.length
  const optionalTasksCompletedCount = optionalTasks.filter((t) => t.status === 'COMPLETED').length
  let orgCount = 0
  let resCount = 0
  let cmpCount = 0
  for (const ot of optionalTasks) {
    if (ot.category === 'Organisasi') orgCount += 1
    else if (ot.category === 'Penelitian') resCount += 1
    else if (ot.category === 'Perlombaan') cmpCount += 1
  }
  const optionalCategoryBreakdown = `ORG:${orgCount},RES:${resCount},CMP:${cmpCount}`
  const competitionIpkBonus = Number((run.competitionIpkBonus ?? 0).toFixed(2))
  const endgameChoice: OpenResearchPayload['endgameChoice'] = run.endgamePhase?.choiceMode ?? 'NONE'
  const closingCardsUsedSet = new Set<string>()
  for (const h of history) {
    if (h.type === 'CARD' && (h.techniqueId === 'TEK_59' || h.techniqueId === 'TEK_60')) {
      closingCardsUsedSet.add(h.techniqueId)
    }
  }
  const closingLifeQualityCardsUsed =
    closingCardsUsedSet.size > 0 ? Array.from(closingCardsUsedSet).sort().join(',') : 'NONE'

  const compactHistory = history.map((h) => ({
    id: h.id,
    cycle: h.cycle,
    phase: h.phase,
    type: h.type,
    ...(h.techniqueId ? { techniqueId: h.techniqueId } : {}),
    title: h.title,
    ...(typeof h.decisionTimeMs === 'number' ? { decisionTimeMs: h.decisionTimeMs } : {}),
    ...(h.deltaStats ? { deltaStats: h.deltaStats } : {}),
  }))

  const buildReplayBundle = (includeTitles: boolean): string =>
    encodeUtf8Base64(
      JSON.stringify({
        v: 3,
        runId,
        characterId: run.characterId ?? 'CHR-01',
        seed: run.seed ?? 0,
        finalGpa: Number((run.finalGpa ?? 0).toFixed(2)),
        finalScore: Math.round(run.finalScore ?? 0),
        finalEndingId: run.finalEndingId ?? 'END_06',
        stats: run.stats,
        courseUnderstanding: run.courseUnderstanding ?? {},
        courseGrades: run.courseGrades ?? {},
        deck: run.deck ?? [],
        competitionIpkBonus,
        endgamePhase: run.endgamePhase ?? null,
        tasks: tasks.map((t) => ({
          id: t.id,
          name: t.name,
          course: t.course,
          scale: t.scale,
          status: t.status,
          progress: t.progress,
          targetProgress: t.targetProgress,
          finalGrade: t.finalGrade,
        })),
        actionHistory: includeTitles
          ? compactHistory
          : compactHistory.map(({ title: _t, ...rest }) => rest),
      })
    )

  let replayBundleBase64 = buildReplayBundle(true)
  if (replayBundleBase64.length > 48000) {
    replayBundleBase64 = buildReplayBundle(false)
  }

  return {
    runId,
    timestamp: new Date().toISOString(),
    anonymousUserId: userMeta.anonymousUserId,
    runSequenceNumber: userMeta.runSequenceNumber,
    playerLocale: userMeta.playerLocale,
    age: userMeta.age,
    ageGroup: userMeta.ageGroup,
    activityStatus: userMeta.activityStatus,
    gender: userMeta.gender,
    signatureMeta: userMeta.signatureMeta,
    signatureDataUrl: userMeta.signatureDataUrl,
    characterId: run.characterId ?? 'CHR-01',
    finalGpa: Number((run.finalGpa ?? 0).toFixed(2)),
    finalScore: Math.round(run.finalScore ?? 0),
    finalEndingId: run.finalEndingId ?? 'END_06',
    finalStress: clampStat(Math.round(run.stats?.stress ?? 0), 0, 10),
    finalJoy: clampStat(Math.round(run.stats?.joy ?? 0), 0, 10),
    finalEnergy: clampStat(Math.round(run.stats?.energy ?? 0), 0, 10),
    totalCyclesCompleted,
    completedTasksCount: completedTasks.length,
    absenceCount: run.absenceCount ?? 0,
    mapsInitiationScore: evalData.initiation.score,
    mapsTimeMgmtScore: evalData.timeManagement.score,
    mapsFocusScore: evalData.focusPersistence.score,
    mapsOverallScore: evalData.overallSelfRegulation,
    archetypeId: evalData.archetype.id,
    archetypeTitle: evalData.archetype.title,
    srlPlanningRatio,
    srlMonitoringRatio,
    srlOverallScore,
    copingProblemFocusedRate,
    copingAvoidantRate,
    copingDominantStyle,
    burnoutHighStressBabak: highStressBabak,
    burnoutLowJoyBabak: lowJoyBabak,
    burnoutOverloadNights,
    burnoutRiskIndex,
    avgLatencySeconds: Number(evalData.latency.avgDecisionSeconds.toFixed(1)),
    impulsiveRate: evalData.latency.impulsiveRate,
    hesitationRate: evalData.latency.hesitationRate,
    taskSwitchCount: evalData.taskSwitchCount,
    decisionStyleLabel,
    used85ClutchRule,
    avgSubmitProgressPct,
    perfectionismTendency,
    topCards: topCardsStr,
    actionHistoryJson,
    tasksSnapshotJson,
    courseGradesJson,
    courseUnderstandingJson,
    deckAndConditionsJson,
    replayBundleBase64,
    optionalTasksOfferedCount,
    optionalTasksAcceptedCount,
    optionalTasksCompletedCount,
    optionalCategoryBreakdown,
    competitionIpkBonus,
    endgameChoice,
    closingLifeQualityCardsUsed,
  }
}

export const getResearchOutbox = (): OpenResearchPayload[] => {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) return []
    const raw = globalThis.localStorage.getItem(OPEN_RESEARCH_OUTBOX_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as OpenResearchPayload[]) : []
  } catch {
    return []
  }
}

export const enqueueOpenResearchRun = (payload: OpenResearchPayload): OpenResearchPayload[] => {
  const queue = getResearchOutbox()
  if (queue.some((item) => item.runId === payload.runId)) {
    return queue
  }
  const next = [...queue, payload]
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      globalThis.localStorage.setItem(OPEN_RESEARCH_OUTBOX_KEY, JSON.stringify(next))
    }
  } catch {}
  return next
}

let activeFlushPromise: Promise<{ sentCount: number; remainingCount: number }> | null = null

export const flushResearchOutbox = async (
  targetUrl: string = DEFAULT_OPEN_RESEARCH_WEBHOOK_URL
): Promise<{ sentCount: number; remainingCount: number }> => {
  if (activeFlushPromise) return activeFlushPromise

  const runFlush = async (): Promise<{ sentCount: number; remainingCount: number }> => {
    const queue = getResearchOutbox()
    if (queue.length === 0 || !targetUrl || !targetUrl.startsWith('http')) {
      return { sentCount: 0, remainingCount: queue.length }
    }

    const remaining: OpenResearchPayload[] = []
    let sentCount = 0

    for (const item of queue) {
      try {
        const bodyStr = JSON.stringify(item)
        // NOTE: Do NOT set `keepalive: true` here — browsers enforce a strict 64 KiB cap
        // on keepalive fetch bodies, which silently rejects full 16-cycle gameplay records.
        const response = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: bodyStr,
        })

        if (!response.ok) {
          console.warn('[ResearchSync] Webhook HTTP error:', response.status, response.statusText)
          remaining.push(item)
          continue
        }

        try {
          const json = (await response.json()) as { status?: string; message?: string }
          if (json?.status === 'ok') {
            sentCount += 1
          } else {
            console.warn('[ResearchSync] Webhook returned non-ok status:', json)
            remaining.push(item)
          }
        } catch {
          // Fallback if Google Apps Script redirect strips JSON body under strict browser policy
          sentCount += 1
        }
      } catch (err) {
        console.warn('[ResearchSync] Outbox flush error:', err)
        remaining.push(item)
      }
    }

    try {
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
        globalThis.localStorage.setItem(OPEN_RESEARCH_OUTBOX_KEY, JSON.stringify(remaining))
      }
    } catch {}

    return { sentCount, remainingCount: remaining.length }
  }

  activeFlushPromise = runFlush().finally(() => {
    activeFlushPromise = null
  })
  return activeFlushPromise
}
