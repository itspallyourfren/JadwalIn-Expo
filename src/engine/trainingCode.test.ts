// src/engine/trainingCode.test.ts - Unit Tests for Training Activation Code & Run 1 Backup Codec
import { describe, expect, it } from 'vitest'
import type { TrainingRunBackup } from '../data/types'
import {
  decodeRun1BackupCode,
  encodeRun1BackupCode,
  getLockedCharacterForGroup,
  parseTrainingActivationCode,
  RECOMMENDED_GROUP_CHARACTERS,
  TRAINING_MAX_GROUPS,
  validateTrainingActivationCode,
} from './trainingCode'

describe('trainingCode engine', () => {
  it('parses valid JI-<KEL>-<RUN> codes in various case and delimiter formats', () => {
    expect(parseTrainingActivationCode('JI-03-1')).toEqual({
      code: 'JI-03-1',
      groupCode: '03',
      runNumber: 1,
    })
    expect(parseTrainingActivationCode('JI-03-01')).toEqual({
      code: 'JI-03-1',
      groupCode: '03',
      runNumber: 1,
    })
    expect(parseTrainingActivationCode('JI-03-02')).toEqual({
      code: 'JI-03-2',
      groupCode: '03',
      runNumber: 2,
    })
    expect(parseTrainingActivationCode('ji-03-r1')).toEqual({
      code: 'JI-03-1',
      groupCode: '03',
      runNumber: 1,
    })
    expect(parseTrainingActivationCode('JI_03_RUN2')).toEqual({
      code: 'JI-03-2',
      groupCode: '03',
      runNumber: 2,
    })
    expect(parseTrainingActivationCode('ji-3-2')).toEqual({
      code: 'JI-03-2',
      groupCode: '03',
      runNumber: 2,
    })
    expect(parseTrainingActivationCode('  JI_12_1  ')).toEqual({
      code: 'JI-12-1',
      groupCode: '12',
      runNumber: 1,
    })
    expect(parseTrainingActivationCode('JI 08 2')).toEqual({
      code: 'JI-08-2',
      groupCode: '08',
      runNumber: 2,
    })
  })

  it('parses special facilitator training admin code JI-ADMIN-01 without group lock', () => {
    expect(parseTrainingActivationCode('JI-ADMIN-01')).toEqual({
      code: 'JI-ADMIN-01',
      groupCode: 'ADMIN',
      runNumber: 1,
      isAdmin: true,
    })
    expect(parseTrainingActivationCode('ji-admin-01')).toEqual({
      code: 'JI-ADMIN-01',
      groupCode: 'ADMIN',
      runNumber: 1,
      isAdmin: true,
    })
    expect(parseTrainingActivationCode('JI_ADMIN_01')).toEqual({
      code: 'JI-ADMIN-01',
      groupCode: 'ADMIN',
      runNumber: 1,
      isAdmin: true,
    })
    expect(parseTrainingActivationCode('JI ADMIN 01')).toEqual({
      code: 'JI-ADMIN-01',
      groupCode: 'ADMIN',
      runNumber: 1,
      isAdmin: true,
    })
    expect(parseTrainingActivationCode('JI-ADMIN-1')).toEqual({
      code: 'JI-ADMIN-01',
      groupCode: 'ADMIN',
      runNumber: 1,
      isAdmin: true,
    })
    expect(parseTrainingActivationCode('JI-ADMIN-02')).toEqual({
      code: 'JI-ADMIN-02',
      groupCode: 'ADMIN',
      runNumber: 2,
      isAdmin: true,
    })
    expect(parseTrainingActivationCode('JI-ADMIN')).toEqual({
      code: 'JI-ADMIN-01',
      groupCode: 'ADMIN',
      runNumber: 1,
      isAdmin: true,
    })
    expect(validateTrainingActivationCode('JI-ADMIN-03')).toEqual({
      valid: false,
      reason: 'INVALID_RUN',
    })
    expect(getLockedCharacterForGroup('ADMIN', { ADMIN: 'CHR-01' }, null)).toBeNull()
  })

  it('strictly rejects groups outside 1..12 and malformed inputs', () => {
    expect(parseTrainingActivationCode('')).toBeNull()
    expect(parseTrainingActivationCode('   ')).toBeNull()
    expect(parseTrainingActivationCode('JI-00-1')).toBeNull()
    expect(parseTrainingActivationCode('JI-13-1')).toBeNull()
    expect(parseTrainingActivationCode('JI-99-1')).toBeNull()
    expect(parseTrainingActivationCode('JI-03-3')).toBeNull()
    expect(parseTrainingActivationCode('JI-03-0')).toBeNull()
    expect(parseTrainingActivationCode('KEL-03-1')).toBeNull()
    expect(parseTrainingActivationCode('JI-ABC-1')).toBeNull()

    expect(validateTrainingActivationCode('JI-13-1')).toEqual({ valid: false, reason: 'OUT_OF_RANGE' })
    expect(validateTrainingActivationCode('JI-99-2')).toEqual({ valid: false, reason: 'OUT_OF_RANGE' })
    expect(validateTrainingActivationCode('JI-00-1')).toEqual({ valid: false, reason: 'OUT_OF_RANGE' })
    expect(validateTrainingActivationCode('JI-12-1')).toEqual({
      valid: true,
      session: { code: 'JI-12-1', groupCode: '12', runNumber: 1 },
    })
  })

  it('maps recommended characters for all 12 groups across the 6 regular characters', () => {
    expect(TRAINING_MAX_GROUPS).toBe(12)
    expect(Object.keys(RECOMMENDED_GROUP_CHARACTERS)).toHaveLength(12)
    // Verify 2 groups per character
    const charCounts: Record<string, number> = {}
    for (const charId of Object.values(RECOMMENDED_GROUP_CHARACTERS)) {
      charCounts[charId] = (charCounts[charId] || 0) + 1
    }
    expect(charCounts['CHR-01']).toBe(2)
    expect(charCounts['CHR-02']).toBe(2)
    expect(charCounts['CHR-03']).toBe(2)
    expect(charCounts['CHR-04']).toBe(2)
    expect(charCounts['CHR-05']).toBe(2)
    expect(charCounts['CHR-06']).toBe(2)
  })

  it('correctly retrieves locked character from groupLocks or trainingArchive', () => {
    expect(getLockedCharacterForGroup('03', { '03': 'CHR-04' }, null)).toBe('CHR-04')
    expect(
      getLockedCharacterForGroup('05', {}, {
        '05': {
          groupCode: '05',
          characterId: 'CHR-02',
          endingId: 'END_01',
          finalGpa: 3.5,
          finalScore: 3000,
          finalStress: 4,
          completedTasksCount: 5,
          initiationScore: 60,
          timeScore: 70,
          focusScore: 80,
          overallScore: 70,
          archetypeShortCode: 'STRATEGIC',
          indicators: {
            startPosition: 0.5,
            lateStartRate: 0.2,
            neverStartedRate: 0,
            deadlineClustering: 0.2,
            missedRate: 0,
            overloadNightRate: 0,
            switchRate: 0.1,
            abandonRate: 0,
            distractionRate: 0.2,
          },
        },
      })
    ).toBe('CHR-02')
    expect(getLockedCharacterForGroup('08', {}, {})).toBeNull()
  })

  it('round-trips TrainingRunBackup with commitment plan and checksum verification', () => {
    const sampleBackup: TrainingRunBackup = {
      groupCode: '03',
      characterId: 'CHR-02',
      endingId: 'END_04',
      finalGpa: 2.88,
      finalScore: 2450,
      finalStress: 7,
      completedTasksCount: 4,
      initiationScore: 42,
      timeScore: 55,
      focusScore: 68,
      overallScore: 55,
      archetypeShortCode: 'HESITANT',
      indicators: {
        startPosition: 0.62,
        lateStartRate: 0.5,
        neverStartedRate: 0.25,
        deadlineClustering: 0.45,
        missedRate: 0.33,
        overloadNightRate: 0.25,
        switchRate: 0.2,
        abandonRate: 0.25,
        distractionRate: 0.5,
      },
      plan: {
        focusDimension: 'initiation',
        ifCondition: 'Tugas baru diterima dari dosen',
        thenAction: 'Langsung cicil minimal 1 babak di hari yang sama',
        committedCardIds: ['TEK_31', 'TEK_02', 'TEK_01'],
      },
    }

    const encoded = encodeRun1BackupCode(sampleBackup)
    expect(encoded.startsWith('JI-R1|K:03|C:CHR-02|')).toBe(true)
    expect(encoded).toContain('|CHK:')

    const decoded = decodeRun1BackupCode(encoded)
    expect(decoded).not.toBeNull()
    expect(decoded?.groupCode).toBe('03')
    expect(decoded?.characterId).toBe('CHR-02')
    expect(decoded?.endingId).toBe('END_04')
    expect(decoded?.finalGpa).toBeCloseTo(2.88, 2)
    expect(decoded?.finalScore).toBe(2450)
    expect(decoded?.finalStress).toBe(7)
    expect(decoded?.initiationScore).toBe(42)
    expect(decoded?.timeScore).toBe(55)
    expect(decoded?.focusScore).toBe(68)
    expect(decoded?.archetypeShortCode).toBe('HESITANT')
    expect(decoded?.indicators.startPosition).toBeCloseTo(0.62, 2)
    expect(decoded?.plan).toEqual({
      focusDimension: 'initiation',
      ifCondition: 'Tugas baru diterima dari dosen',
      thenAction: 'Langsung cicil minimal 1 babak di hari yang sama',
      committedCardIds: ['TEK_31', 'TEK_02', 'TEK_01'],
    })
  })

  it('rejects tampered JI-R1 backup strings with invalid checksum', () => {
    const sampleBackup: TrainingRunBackup = {
      groupCode: '01',
      characterId: 'CHR-01',
      endingId: 'END_01',
      finalGpa: 3.5,
      finalScore: 3000,
      finalStress: 3,
      completedTasksCount: 5,
      initiationScore: 80,
      timeScore: 80,
      focusScore: 80,
      overallScore: 80,
      archetypeShortCode: 'STRATEGIC',
      indicators: {
        startPosition: 0.1,
        lateStartRate: 0,
        neverStartedRate: 0,
        deadlineClustering: 0.1,
        missedRate: 0,
        overloadNightRate: 0,
        switchRate: 0,
        abandonRate: 0,
        distractionRate: 0,
      },
    }
    const encoded = encodeRun1BackupCode(sampleBackup)
    const tampered = encoded.replace('G:3.50', 'G:4.00')
    expect(decodeRun1BackupCode(tampered)).toBeNull()
  })

  it('accepts JADWALIN-V2 telemetry string (including END, STR, TSK and surrounding quotes) as a fallback when pasted into Run 1 restore', () => {
    const fallbackTelemetry =
      '  "JADWALIN-V2|KEL:05|R:1|CHR:CHR-04|GPA:3.12|SCR:2890|MAPS:48,60,72,60|LAT:4.5s,I10%,H5%|CH_LAT:4.0,5.0,4.5,4.5|RATIO:10C/4R/2L|TOP:TEK_01:4|TAGS:INIT:2,PLAN:3,SHLD:2|SWTCH:2|ARCH:HESITANT|END:END_03|STR:8|TSK:4"  '
    const decoded = decodeRun1BackupCode(fallbackTelemetry)
    expect(decoded).not.toBeNull()
    expect(decoded?.groupCode).toBe('05')
    expect(decoded?.characterId).toBe('CHR-04')
    expect(decoded?.endingId).toBe('END_03')
    expect(decoded?.finalGpa).toBeCloseTo(3.12, 2)
    expect(decoded?.finalStress).toBe(8)
    expect(decoded?.completedTasksCount).toBe(4)
    expect(decoded?.initiationScore).toBe(48)
    expect(decoded?.timeScore).toBe(60)
    expect(decoded?.focusScore).toBe(72)
    expect(decoded?.archetypeShortCode).toBe('HESITANT')
  })
})
