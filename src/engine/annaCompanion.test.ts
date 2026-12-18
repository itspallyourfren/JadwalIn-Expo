// src/engine/annaCompanion.test.ts
import { describe, it, expect } from 'vitest';
import { evaluateAnnaCompanionSpeech, getBabakDifference } from './annaCompanion';
import { ANNA_CHARACTER_TIPS } from '../data/annaCompanionData';
import type { ActiveRunState } from '../data/types';

describe('Anna Companion Speech Evaluator', () => {
  const createMockRun = (overrides: Partial<ActiveRunState> = {}): ActiveRunState => {
    return {
      characterId: 'CHR-01',
      cycle: 2,
      phase: 'Siang',
      stats: { energy: 7, joy: 7, stress: 3 },
      absenceCount: 0,
      activeTasks: [],
      ...overrides,
    } as unknown as ActiveRunState;
  };

  it('calculates babak difference correctly', () => {
    // Cycle 1 Pagi (0) to Cycle 1 Malam (3) = 3
    expect(getBabakDifference(1, 'Pagi', 1, 'Malam')).toBe(3);
    // Cycle 1 Pagi (0) to Cycle 2 Pagi (4) = 4
    expect(getBabakDifference(1, 'Pagi', 2, 'Pagi')).toBe(4);
  });

  it('enforces 3-babak cooldown during regular conditions', () => {
    const run = createMockRun({ cycle: 2, phase: 'Siang', stats: { energy: 1, joy: 7, stress: 3 } });
    // Baru saja bicara di Cycle 2 Pagi (jarak 1 babak) -> harus return null (cooldown)
    const result = evaluateAnnaCompanionSpeech(run, { cycle: 2, phase: 'Pagi' });
    expect(result).toBeNull();

    // Jika jaraknya 3 babak (mis. Cycle 1 Siang) -> boleh bicara
    const resultReady = evaluateAnnaCompanionSpeech(run, { cycle: 1, phase: 'Siang' });
    expect(resultReady).not.toBeNull();
    expect(resultReady?.category).toBe('exhausted');
  });

  it('triggers critical burnout speech if stress >= 9', () => {
    const run = createMockRun({ stats: { energy: 8, joy: 8, stress: 9 } });
    const result = evaluateAnnaCompanionSpeech(run, null);
    expect(result?.category).toBe('burnout');
    expect(result?.pose).toBe('hmm');
  });

  it('triggers chapter eve reminder at Cycle 4, 8, 12 Malam', () => {
    const run = createMockRun({ cycle: 4, phase: 'Malam' });
    const result = evaluateAnnaCompanionSpeech(run, null);
    expect(result?.category).toBe('chapter_eve');
    expect(result?.title).toContain('Chapter');
  });

  it('provides character tips on Cycle 1 without repeating', () => {
    const run = createMockRun({ cycle: 1, phase: 'Pagi', characterId: 'CHR-01' });
    const result = evaluateAnnaCompanionSpeech(run, null);
    expect(result?.category).toBe('character_tip');
    expect(result?.title).toContain('Raden');

    // Jika sudah pernah tertrigger, tidak mengulang lagi
    const alreadyTriggered = new Set([result!.id]);
    const secondCall = evaluateAnnaCompanionSpeech(run, null, alreadyTriggered);
    expect(secondCall).toBeNull();
  });

  it('strictly adheres to Rule 13: NO code symbols (CHR-nn, END_nn, TEK_nn) or word Ending in speech messages', () => {
    const codeIdRegex = /\b(TEK_\d+|FAL_\d+|CHR-\d+|END_\d+|TSK-\d+|ACH_\d+|IST_\d+|ACT_\d+|EVT_\d+)\b/i;
    const endingWordRegex = /\bending\b/i;

    for (const [, tip] of Object.entries(ANNA_CHARACTER_TIPS)) {
      expect(tip.title).not.toMatch(codeIdRegex);
      expect(tip.message).not.toMatch(codeIdRegex);
      expect(tip.title).not.toMatch(endingWordRegex);
      expect(tip.message).not.toMatch(endingWordRegex);
    }
  });

  it('evaluates localized speech correctly across all 6 locales without code symbols', () => {
    const locales = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX'];
    const codeIdRegex = /\b(TEK_\d+|FAL_\d+|CHR-\d+|END_\d+|TSK-\d+|ACH_\d+|IST_\d+|ACT_\d+|EVT_\d+)\b/i;

    for (const loc of locales) {
      // 1. Extreme stress
      const runStress = createMockRun({ stats: { energy: 8, joy: 8, stress: 9 } });
      const resStress = evaluateAnnaCompanionSpeech(runStress, null, new Set(), loc);
      expect(resStress).not.toBeNull();
      expect(resStress?.title).not.toMatch(codeIdRegex);
      expect(resStress?.message).not.toMatch(codeIdRegex);

      // 2. Attendance warning
      const runAbsence = createMockRun({ stats: { energy: 8, joy: 8, stress: 2 }, absenceCount: 1 });
      const resAbsence = evaluateAnnaCompanionSpeech(runAbsence, null, new Set(), loc);
      expect(resAbsence).not.toBeNull();
      expect(resAbsence?.category).toBe('attendance');

      // 3. Character tips for Raden & Bhumi
      for (const charId of ['CHR-01', 'CHR-07']) {
        const runChar = createMockRun({ cycle: 1, phase: 'Pagi', characterId: charId });
        const resChar = evaluateAnnaCompanionSpeech(runChar, null, new Set(), loc);
        expect(resChar).not.toBeNull();
        expect(resChar?.category).toBe('character_tip');
        expect(resChar?.title).not.toMatch(codeIdRegex);
        expect(resChar?.message).not.toMatch(codeIdRegex);
      }

      // 4. Senja [POTRET] suggestion when Energi & Joy are high outside Rumination
      const senjaGoodRun = createMockRun({
        characterId: 'CHR-14',
        cycle: 2,
        phase: 'Pagi',
        stats: { energy: 8, joy: 8, stress: 2 },
        senjaFilmRollsLeft: 5,
        senjaAlbum: [],
        senjaRuminationTurnsLeft: 0,
      });
      const resPotret = evaluateAnnaCompanionSpeech(senjaGoodRun, null, new Set(), loc);
      expect(resPotret).not.toBeNull();
      expect(resPotret?.category).toBe('potret_tip');
      expect(resPotret?.title).not.toMatch(codeIdRegex);
      expect(resPotret?.message).not.toMatch(codeIdRegex);
    }

    // Should NOT trigger Potret tip during Rumination, with 0 film, full 3/3 Album, or low Energy/Joy
    expect(
      evaluateAnnaCompanionSpeech(
        createMockRun({
          characterId: 'CHR-14',
          stats: { energy: 8, joy: 8, stress: 2 },
          senjaFilmRollsLeft: 5,
          senjaAlbum: [],
          senjaRuminationTurnsLeft: 3,
        }),
        null
      )
    ).toBeNull();
    expect(
      evaluateAnnaCompanionSpeech(
        createMockRun({
          characterId: 'CHR-14',
          stats: { energy: 8, joy: 8, stress: 2 },
          senjaFilmRollsLeft: 0,
          senjaAlbum: [],
          senjaRuminationTurnsLeft: 0,
        }),
        null
      )
    ).toBeNull();
    expect(
      evaluateAnnaCompanionSpeech(
        createMockRun({
          characterId: 'CHR-14',
          stats: { energy: 5, joy: 8, stress: 2 },
          senjaFilmRollsLeft: 4,
          senjaAlbum: [],
          senjaRuminationTurnsLeft: 0,
        }),
        null
      )
    ).toBeNull();
  });

  it('triggers lecture_reminder across all 6 locales when energy <= 4 right before a scheduled lecture phase', () => {
    const locales = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX'];
    // CHR-01 has a scheduled playable lecture at Cycle 2 Siang -> so at Cycle 2 Pagi with energy = 4, Anna reminds about the upcoming lecture
    for (const loc of locales) {
      const runBeforeLecture = createMockRun({
        characterId: 'CHR-01',
        cycle: 2,
        phase: 'Pagi',
        stats: { energy: 4, joy: 7, stress: 2 },
      });
      const res = evaluateAnnaCompanionSpeech(
        runBeforeLecture,
        null,
        new Set(['char-tip-CHR-01']),
        loc
      );
      expect(res).not.toBeNull();
      expect(res?.category).toBe('lecture_reminder');
      expect(res?.message).toContain('3');
    }
  });
});
