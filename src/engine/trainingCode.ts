// src/engine/trainingCode.ts - Pure Training Session Code Validator & Run 1 Backup Codec
import type {
  CharacterId,
  EndingId,
  Maps15DimensionKey,
  Maps15IndicatorRatios,
  RunCommitmentPlan,
  TechniqueId,
  TrainingRunBackup,
  TrainingSessionState,
} from '../data/types'
import { clampStat } from './formula'

export const TRAINING_MIN_GROUPS = 1
export const TRAINING_MAX_GROUPS = 12

/**
 * Pemetaan rekomendasi fasilitator untuk 12 kelompok pelatihan:
 * 6 Karakter Reguler didistribusikan merata ke 12 kelompok (2 kelompok per karakter)
 * untuk memfasilitasi perbandingan sejawat (peer comparison) saat debriefing MAPS-15.
 */
export const RECOMMENDED_GROUP_CHARACTERS: Record<string, CharacterId> = {
  '01': 'CHR-01', // Raden (Perfectionist Overthinker)
  '02': 'CHR-02', // Nirmala (Overcommitted Organization)
  '03': 'CHR-03', // Celyn (Hesitant Anxious)
  '04': 'CHR-04', // Fabian (Impulsive Deadliner)
  '05': 'CHR-05', // Divan (Strategic Minimalist)
  '06': 'CHR-06', // Sheva (Deep Architect)
  '07': 'CHR-01', // Raden
  '08': 'CHR-02', // Nirmala
  '09': 'CHR-03', // Celyn
  '10': 'CHR-04', // Fabian
  '11': 'CHR-05', // Divan
  '12': 'CHR-06', // Sheva
}

export type TrainingCodeValidation =
  | { valid: true; session: TrainingSessionState }
  | { valid: false; reason: 'EMPTY' | 'MALFORMED' | 'OUT_OF_RANGE' | 'INVALID_RUN' }

/**
 * Validasi mendalam kode sesi pelatihan dengan feedback terstruktur.
 * Membatasi nomor kelompok pelatihan tepat 1 s.d. 12 (format 01 s.d. 12).
 */
export const validateTrainingActivationCode = (rawInput: string): TrainingCodeValidation => {
  const cleaned = rawInput.trim().toUpperCase()
  if (!cleaned) return { valid: false, reason: 'EMPTY' }

  // Admin Pelatihan: JI-ADMIN-01 / JI-ADMIN-02 / JI-ADMIN-1 dsb.
  const adminPrefix = cleaned.match(/^JI[\s\-_:]*ADMIN/i)
  if (adminPrefix) {
    const adminMatch = cleaned.match(/^JI[\s\-_:]*ADMIN(?:[\s\-_:]*(?:R|RUN)?0*([12]))?$/)
    if (!adminMatch) {
      return { valid: false, reason: 'INVALID_RUN' }
    }
    const runNum = adminMatch[1] === '2' ? 2 : 1
    return {
      valid: true,
      session: {
        code: `JI-ADMIN-0${runNum}`,
        groupCode: 'ADMIN',
        runNumber: runNum as 1 | 2,
        isAdmin: true,
      },
    }
  }

  // Cek apakah format diawali JI dengan angka kelompok
  const prefixMatch = cleaned.match(/^JI[\s\-_:]*(\d{1,3})/i)
  if (prefixMatch) {
    const rawNum = parseInt(prefixMatch[1], 10)
    if (rawNum < TRAINING_MIN_GROUPS || rawNum > TRAINING_MAX_GROUPS) {
      return { valid: false, reason: 'OUT_OF_RANGE' }
    }
  }

  const match = cleaned.match(/^JI[\s\-_:]*(\d{1,2})[\s\-_:]*(?:R|RUN)?0*([12])$/)
  if (!match) {
    return { valid: false, reason: 'MALFORMED' }
  }

  const groupNum = parseInt(match[1], 10)
  if (isNaN(groupNum) || groupNum < TRAINING_MIN_GROUPS || groupNum > TRAINING_MAX_GROUPS) {
    return { valid: false, reason: 'OUT_OF_RANGE' }
  }

  const groupCode = groupNum < 10 ? `0${groupNum}` : `${groupNum}`
  const runNumber = (match[2] === '2' ? 2 : 1) as 1 | 2

  return {
    valid: true,
    session: {
      code: `JI-${groupCode}-${runNumber}`,
      groupCode,
      runNumber,
    },
  }
}

/**
 * Helper murni untuk mendapatkan ID karakter yang terkunci untuk kelompok tertentu.
 * Mengutamakan groupLocks aktif, lalu fallback ke riwayat trainingArchive.
 */
export const getLockedCharacterForGroup = (
  groupCode: string,
  groupLocks?: Record<string, CharacterId> | null,
  archive?: Record<string, TrainingRunBackup> | null
): CharacterId | null => {
  if (groupCode.trim().toUpperCase() === 'ADMIN') return null
  const cleanCode = groupCode.trim().padStart(2, '0')
  const rawCode = groupCode.trim()

  if (groupLocks) {
    if (groupLocks[cleanCode]) return groupLocks[cleanCode]
    if (groupLocks[rawCode]) return groupLocks[rawCode]
  }

  // Only check archive if groupLocks is null or completely empty
  if (!groupLocks || Object.keys(groupLocks).length === 0) {
    if (archive) {
      if (archive[cleanCode]?.characterId) return archive[cleanCode].characterId
      if (archive[rawCode]?.characterId) return archive[rawCode].characterId
    }
  }
  return null
}

/**
 * Parses and validates facilitator session code `JI-<KEL>-<RUN>`.
 * Strictly accepts group numbers 1..12 (normalized to 2-digit '01'..'12') and run 1 or 2 (including 01, 02, R1, R2).
 * Examples: "JI-03-1", "JI-03-01", "ji-3-2", "JI_12_R1", "JI 08 02".
 */
export const parseTrainingActivationCode = (rawInput: string): TrainingSessionState | null => {
  const res = validateTrainingActivationCode(rawInput)
  return res.valid ? res.session : null
}

const computeChecksum = (payload: string): string => {
  let hash = 5381
  for (let i = 0; i < payload.length; i++) {
    hash = ((hash << 5) + hash + payload.charCodeAt(i)) & 0xffff
  }
  return hash.toString(36).toUpperCase().padStart(3, '0').slice(-3)
}

const sanitizePipe = (text: string): string => text.replace(/[|;]/g, ' ').trim()

/**
 * Encodes Run 1 baseline data and LK-01 commitment plan into a compact, checksummed string
 * so groups can restore Run 1 baseline even if switching laptops or clearing browser history.
 */
export const encodeRun1BackupCode = (backup: TrainingRunBackup): string => {
  const ind = backup.indicators
  const indArr = [
    Math.round(ind.startPosition * 100),
    Math.round(ind.lateStartRate * 100),
    Math.round(ind.neverStartedRate * 100),
    Math.round(ind.deadlineClustering * 100),
    Math.round(ind.missedRate * 100),
    Math.round(ind.overloadNightRate * 100),
    Math.round(ind.switchRate * 100),
    Math.round(ind.abandonRate * 100),
    Math.round(ind.distractionRate * 100),
  ].join(',')

  const scoresStr = [
    clampStat(Math.round(backup.initiationScore), 0, 100),
    clampStat(Math.round(backup.timeScore), 0, 100),
    clampStat(Math.round(backup.focusScore), 0, 100),
    clampStat(Math.round(backup.overallScore), 0, 100),
  ].join(',')

  const plan = backup.plan
  const planFocus = plan?.focusDimension ?? 'initiation'
  const planCards = plan?.committedCardIds?.length ? plan.committedCardIds.join(',') : 'NONE'
  const planIf = plan?.ifCondition ? encodeURIComponent(sanitizePipe(plan.ifCondition)) : ''
  const planThen = plan?.thenAction ? encodeURIComponent(sanitizePipe(plan.thenAction)) : ''

  const body = [
    'JI-R1',
    `K:${backup.groupCode}`,
    `C:${backup.characterId}`,
    `E:${backup.endingId}`,
    `G:${backup.finalGpa.toFixed(2)}`,
    `S:${Math.round(backup.finalScore)}`,
    `ST:${clampStat(Math.round(backup.finalStress), 0, 10)}`,
    `T:${Math.max(0, Math.round(backup.completedTasksCount))}`,
    `M:${scoresStr}`,
    `A:${backup.archetypeShortCode}`,
    `I:${indArr}`,
    `PF:${planFocus}`,
    `PC:${planCards}`,
    `PI:${planIf}`,
    `PT:${planThen}`,
  ].join('|')

  const chk = computeChecksum(body)
  return `${body}|CHK:${chk}`
}

/**
 * Decodes and verifies a Run 1 backup string (`JI-R1|...`).
 * Also tolerates full telemetry strings (`JADWALIN-V2|...`) if a participant pastes the telemetry code instead.
 */
export const decodeRun1BackupCode = (rawCode: string): TrainingRunBackup | null => {
  const trimmed = rawCode.trim().replace(/^["'`\s]+|["'`\s]+$/g, '')
  if (!trimmed) return null

  if (trimmed.startsWith('JI-R1|')) {
    const chkIndex = trimmed.lastIndexOf('|CHK:')
    if (chkIndex === -1) return null
    const body = trimmed.slice(0, chkIndex)
    const providedChk = trimmed.slice(chkIndex + 5).trim().toUpperCase()
    if (computeChecksum(body) !== providedChk) return null

    const kv: Record<string, string> = {}
    for (const part of body.split('|').slice(1)) {
      const colonIdx = part.indexOf(':')
      if (colonIdx > 0) {
        kv[part.slice(0, colonIdx)] = part.slice(colonIdx + 1)
      }
    }

    const groupCode = kv.K || '01'
    const characterId = (kv.C || 'CHR-01') as CharacterId
    const endingId = (kv.E || 'END_06') as EndingId
    const finalGpa = Number.isFinite( parseFloat(kv.G) ) ? parseFloat(kv.G) : 0
    const finalScore = Number.isFinite( parseInt(kv.S, 10) ) ? parseInt(kv.S, 10) : 0
    const finalStress = Number.isFinite( parseInt(kv.ST, 10) ) ? parseInt(kv.ST, 10) : 5
    const completedTasksCount = Number.isFinite( parseInt(kv.T, 10) ) ? parseInt(kv.T, 10) : 0

    const mParts = (kv.M || '50,50,50,50').split(',').map((n) => parseInt(n, 10))
    const initiationScore = clampStat(Number.isFinite(mParts[0]) ? mParts[0] : 50, 0, 100)
    const timeScore = clampStat(Number.isFinite(mParts[1]) ? mParts[1] : 50, 0, 100)
    const focusScore = clampStat(Number.isFinite(mParts[2]) ? mParts[2] : 50, 0, 100)
    const overallScore = clampStat(Number.isFinite(mParts[3]) ? mParts[3] : 50, 0, 100)

    const validArchs = ['STRATEGIC', 'HESITANT', 'DEADLINER', 'SWAPPER'] as const
    const archetypeShortCode = validArchs.includes(kv.A as typeof validArchs[number])
      ? (kv.A as typeof validArchs[number])
      : 'HESITANT'

    const iParts = (kv.I || '0,0,0,0,0,0,0,0,0').split(',').map((n) => parseInt(n, 10))
    const toRatio = (val: number) => Math.max(0, Math.min(1, (Number.isFinite(val) ? val : 0) / 100))
    const indicators: Maps15IndicatorRatios = {
      startPosition: toRatio(iParts[0]),
      lateStartRate: toRatio(iParts[1]),
      neverStartedRate: toRatio(iParts[2]),
      deadlineClustering: toRatio(iParts[3]),
      missedRate: toRatio(iParts[4]),
      overloadNightRate: toRatio(iParts[5]),
      switchRate: toRatio(iParts[6]),
      abandonRate: toRatio(iParts[7]),
      distractionRate: toRatio(iParts[8]),
    }

    const validFocus: Maps15DimensionKey[] = ['initiation', 'timeManagement', 'focusPersistence']
    const focusDimension: Maps15DimensionKey = validFocus.includes(kv.PF as Maps15DimensionKey)
      ? (kv.PF as Maps15DimensionKey)
      : 'initiation'

    const committedCardIds: TechniqueId[] =
      kv.PC && kv.PC !== 'NONE'
        ? (kv.PC.split(',').filter((id) => id.startsWith('TEK_')) as TechniqueId[])
        : []

    let ifCondition = ''
    let thenAction = ''
    try {
      ifCondition = kv.PI ? decodeURIComponent(kv.PI) : ''
      thenAction = kv.PT ? decodeURIComponent(kv.PT) : ''
    } catch {
      ifCondition = kv.PI || ''
      thenAction = kv.PT || ''
    }

    const plan: RunCommitmentPlan | undefined =
      committedCardIds.length > 0 || ifCondition || thenAction
        ? {
            focusDimension,
            ifCondition,
            thenAction,
            committedCardIds,
          }
        : undefined

    return {
      groupCode,
      characterId,
      endingId,
      finalGpa,
      finalScore,
      finalStress,
      completedTasksCount,
      initiationScore,
      timeScore,
      focusScore,
      overallScore,
      archetypeShortCode,
      indicators,
      plan,
    }
  }

  // Fallback compatibility: if user pastes JADWALIN-V2 telemetry string from Run 1
  if (trimmed.startsWith('JADWALIN-V2|')) {
    const kv: Record<string, string> = {}
    for (const part of trimmed.split('|').slice(1)) {
      const colonIdx = part.indexOf(':')
      if (colonIdx > 0) {
        kv[part.slice(0, colonIdx)] = part.slice(colonIdx + 1)
      }
    }
    const mParts = (kv.MAPS || '50,50,50,50').split(',').map((n) => parseInt(n, 10))
    const initiationScore = clampStat(Number.isFinite(mParts[0]) ? mParts[0] : 50, 0, 100)
    const timeScore = clampStat(Number.isFinite(mParts[1]) ? mParts[1] : 50, 0, 100)
    const focusScore = clampStat(Number.isFinite(mParts[2]) ? mParts[2] : 50, 0, 100)
    const overallScore = clampStat(Number.isFinite(mParts[3]) ? mParts[3] : 50, 0, 100)
    const validArchs = ['STRATEGIC', 'HESITANT', 'DEADLINER', 'SWAPPER'] as const
    const archetypeShortCode = validArchs.includes(kv.ARCH as typeof validArchs[number])
      ? (kv.ARCH as typeof validArchs[number])
      : 'HESITANT'

    return {
      groupCode: kv.KEL || '01',
      characterId: (kv.CHR || 'CHR-01') as CharacterId,
      endingId: (kv.END || 'END_06') as EndingId,
      finalGpa: Number.isFinite(parseFloat(kv.GPA)) ? parseFloat(kv.GPA) : 0,
      finalScore: Number.isFinite(parseInt(kv.SCR, 10)) ? parseInt(kv.SCR, 10) : 0,
      finalStress: Number.isFinite(parseInt(kv.STR, 10)) ? parseInt(kv.STR, 10) : 5,
      completedTasksCount: Number.isFinite(parseInt(kv.TSK, 10)) ? parseInt(kv.TSK, 10) : 0,
      initiationScore,
      timeScore,
      focusScore,
      overallScore,
      archetypeShortCode,
      indicators: {
        startPosition: 0,
        lateStartRate: 0,
        neverStartedRate: 0,
        deadlineClustering: 0,
        missedRate: 0,
        overloadNightRate: 0,
        switchRate: 0,
        abandonRate: 0,
        distractionRate: 0,
      },
    }
  }

  return null
}
