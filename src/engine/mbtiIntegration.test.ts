import { describe, expect, it } from 'vitest';
import karakterJson from '../data/karakter.json';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import { CHARACTER_BRIEFINGS } from '../data/characterBriefingData';
import { getMbtiCampusInsight } from '../data/mbtiProfileData';
import type { CharacterData, CharacterId, RunSummary } from '../data/types';
import type { LocaleId } from '../data/locales/types';
import { evaluateRunMbtiMirror } from './playStyle';
import { resolveRestMbtiAffinity, resolveTurnInMbtiAffinity } from './mbtiAffinity';
import { getDataOverlay, localizeFloatingBadgeText, formatActionLogEffect } from './i18n';

const ALL_LOCALES: LocaleId[] = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX'];
const NON_ID_LOCALES: LocaleId[] = ['en', 'en-slang', 'zh', 'ja', 'es-MX'];

const EXPECTED_V3_TRAITS: Record<string, string> = {
  'CHR-01': 'Social Butterfly',
  'CHR-02': 'Midnight Muse',
  'CHR-03': 'Tinker Touch',
  'CHR-04': 'Executive Excellent',
  'CHR-05': 'Marvelous Prodigy',
  'CHR-06': 'Peak Performance',
  'CHR-07': 'Adaptive Mind',
  'CHR-08': 'Critical Clinic',
  'CHR-09': 'Devil in Disguise',
  'CHR-10': 'AI Co-Pilot',
  'CHR-11': 'Prestressed Resilience',
  'CHR-12': 'Chemical Princess',
};

describe('Standardisasi Trait V3 & Integrasi MBTI 3-Tahap', () => {
  it('1. Nama trait 12 karakter utama konsisten standar Inggris V3 tanpa tanda kurung di data & 6 bahasa', () => {
    const allChars = [...(karakterJson as CharacterData[]), ...EXPERT_CHARACTERS];
    for (const [charId, expectedTrait] of Object.entries(EXPECTED_V3_TRAITS)) {
      const matches = allChars.filter((c) => c.id === charId);
      expect(matches.length).toBeGreaterThan(0);
      for (const ch of matches) {
        expect(ch.traitName).toBe(expectedTrait);
      }

      const briefing = CHARACTER_BRIEFINGS[charId as CharacterId];
      expect(briefing?.laymanSkill.skillName).toBe(expectedTrait);

      for (const loc of NON_ID_LOCALES) {
        const overlay = getDataOverlay(loc);
        expect(overlay?.characters?.[charId]?.traitName).toBe(expectedTrait);
      }
    }
  });

  it('2. Profil Psikologi & Jebakan Prokrastinasi MBTI tersedia lengkap di 6 bahasa untuk semua karakter', () => {
    const allChars = [...(karakterJson as CharacterData[]), ...EXPERT_CHARACTERS];
    for (const ch of allChars) {
      for (const loc of ALL_LOCALES) {
        const insight = getMbtiCampusInsight(ch.mbti, loc);
        expect(insight).toBeDefined();
        expect(insight?.mbti).toBe(ch.mbti.toUpperCase());
        expect((insight?.energyAndFocus.length ?? 0)).toBeGreaterThan(15);
        expect((insight?.procrastinationTrap.length ?? 0)).toBeGreaterThan(15);
      }
    }
  });

  it('3. evaluateRunMbtiMirror memetakan 4 huruf gaya main dan persentase sinkronisasi secara deterministik', () => {
    const baseSummary: RunSummary = {
      runId: 'run-test-mbti',
      date: '2026-11-16',
      characterId: 'CHR-01', // Raden: ENFJ
      endingId: 'END_01',
      finalGpa: 3.6,
      finalScore: 5000,
      completedTasksCount: 6,
      finalEnergy: 7,
      finalJoy: 8,
      finalStress: 2,
      actionHistory: [
        { id: '1', cycle: 1, phase: 'Pagi', type: 'CARD', title: 'Pomodoro', description: '', deltaProgress: [{ taskName: 'T1', delta: 5 }], deltaUnderstanding: [{ course: 'C1', delta: 20, prevUnderstanding: 0, newUnderstanding: 20 }] },
        { id: '2', cycle: 1, phase: 'Siang', type: 'REST', title: 'Istirahat: Nongkrong di Kantin', description: '' },
        { id: '3', cycle: 2, phase: 'Siang', type: 'CARD', title: 'Feynman', description: '', deltaProgress: [{ taskName: 'T1', delta: 5 }], deltaUnderstanding: [{ course: 'C1', delta: 25, prevUnderstanding: 20, newUnderstanding: 45 }] },
      ],
    };

    const mirrorEnfj = evaluateRunMbtiMirror(baseSummary, 'id');
    expect(mirrorEnfj.characterMbti).toBe('ENFJ');
    expect(mirrorEnfj.playerRunMbti).toBe('ENFJ');
    expect(mirrorEnfj.syncPercent).toBe(100);

    const oppositeSummary: RunSummary = {
      ...baseSummary,
      finalEnergy: 5,
      finalJoy: 3,
      finalStress: 6,
      actionHistory: [
        { id: '1', cycle: 1, phase: 'Malam', type: 'CARD', title: 'SKS', description: '', deltaProgress: [{ taskName: 'T1', delta: 40 }], deltaUnderstanding: [{ course: 'C1', delta: 5, prevUnderstanding: 0, newUnderstanding: 5 }] },
        { id: '2', cycle: 2, phase: 'Malam', type: 'CARD', title: 'Chunking', description: '', deltaProgress: [{ taskName: 'T1', delta: 30 }], deltaUnderstanding: [{ course: 'C1', delta: 5, prevUnderstanding: 5, newUnderstanding: 10 }] },
        { id: '3', cycle: 2, phase: 'Sore', type: 'CARD', title: 'Pomodoro', description: '', deltaProgress: [{ taskName: 'T1', delta: 20 }], deltaUnderstanding: [{ course: 'C1', delta: 5, prevUnderstanding: 10, newUnderstanding: 15 }] },
        { id: '4', cycle: 3, phase: 'Malam', type: 'CARD', title: 'Chunking', description: '', deltaProgress: [{ taskName: 'T1', delta: 15 }], deltaUnderstanding: [{ course: 'C1', delta: 5, prevUnderstanding: 15, newUnderstanding: 20 }] },
        { id: '5', cycle: 3, phase: 'Sore', type: 'REST', title: 'Istirahat: Tidur Siang', description: '' },
        { id: '6', cycle: 4, phase: 'Malam', type: 'TURN_IN', title: 'Kumpul Nekat TA (Aturan 85%)', description: '' },
      ],
    };

    const mirrorOpposite = evaluateRunMbtiMirror(oppositeSummary, 'id');
    expect(mirrorOpposite.characterMbti).toBe('ENFJ');
    expect(mirrorOpposite.playerRunMbti).toBe('ISTP');
    expect(mirrorOpposite.syncPercent).toBe(0);
  });

  it('4. resolveRestMbtiAffinity memicu bonus E/I sesuai kondisi tanpa melanggar aturan simbol kode', () => {
    // Raden (ENFJ): E + social rest IST_02 + stress >= 5 -> -1 stress
    const eHit = resolveRestMbtiAffinity('CHR-01', 'IST_02', 6, 5);
    expect(eHit).toEqual({ deltaJoy: 0, deltaStress: -1, label: 'Afinitas Ekstrovert: -1 Stres' });

    // Raden (ENFJ): solo rest IST_01 -> no bonus
    const eMiss = resolveRestMbtiAffinity('CHR-01', 'IST_01', 6, 6);
    expect(eMiss.label).toBeNull();

    // Nirmala (INFP): I + solo rest IST_01 + joy <= 5 -> +1 joy
    const iHit = resolveRestMbtiAffinity('CHR-02', 'IST_01', 4, 3);
    expect(iHit).toEqual({ deltaJoy: 1, deltaStress: 0, label: 'Afinitas Introvert: +1 Joy' });
  });

  it('5. resolveTurnInMbtiAffinity memicu bonus J/P pada kondisi jadwal tepat vs kepepet', () => {
    // Fabian (ENTJ): J + 100% + remainingBabak >= 3 -> +1 joy
    const jHit = resolveTurnInMbtiAffinity('CHR-04', 4, false);
    expect(jHit).toEqual({ deltaJoy: 1, deltaStress: 0, label: 'Kepuasan Terjadwal: +1 Joy' });

    // Nirmala (INFP): P + clutch 85% -> -1 stress
    const pClutch = resolveTurnInMbtiAffinity('CHR-02', 5, true);
    expect(pClutch).toEqual({ deltaJoy: 0, deltaStress: -1, label: 'Lega Setelah Kepepet: -1 Stres' });

    // Nirmala (INFP): P + remainingBabak <= 1 -> -1 stress
    const pLastSec = resolveTurnInMbtiAffinity('CHR-02', 1, false);
    expect(pLastSec).toEqual({ deltaJoy: 0, deltaStress: -1, label: 'Lega Setelah Kepepet: -1 Stres' });
  });

  it('6. Seluruh 4 label afinitas MBTI diterjemahkan penuh di 6 bahasa pada Float Badge & Action Log', () => {
    const labels = [
      'Afinitas Ekstrovert: -1 Stres',
      'Afinitas Introvert: +1 Joy',
      'Kepuasan Terjadwal: +1 Joy',
      'Lega Setelah Kepepet: -1 Stres',
    ];
    for (const label of labels) {
      for (const loc of NON_ID_LOCALES) {
        const badge = localizeFloatingBadgeText(label, loc);
        const eff = formatActionLogEffect(label, loc);
        expect(badge).not.toBe(label);
        expect(eff).not.toBe(label);
      }
    }
  });
});
