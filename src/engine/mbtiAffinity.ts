// src/engine/mbtiAffinity.ts - Pure MBTI 4-Letter Micro-Affinity Helpers
import type { CharacterData, CharacterId } from '../data/types';
import karakterJson from '../data/karakter.json';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';

const ALL_CHARACTERS: CharacterData[] = [
  ...(karakterJson as CharacterData[]),
  ...EXPERT_CHARACTERS,
];

const SOCIAL_REST_IDS = new Set(['IST_02', 'IST_04', 'IST_06', 'IST_11', 'IST_13', 'IST_18', 'IST_19']);
const SOLO_REST_IDS = new Set(['IST_01', 'IST_05', 'IST_07', 'IST_09', 'IST_14', 'IST_15', 'IST_16', 'IST_17', 'IST_20']);

export interface MbtiAffinityOutcome {
  deltaJoy: number;
  deltaStress: number;
  label: string | null;
}

export function getCharacterMbti(characterId: CharacterId): string {
  const found = ALL_CHARACTERS.find((c) => c.id === characterId);
  return (found?.mbti ?? '').toUpperCase();
}

/**
 * Afinitas E vs I saat aksi Istirahat:
 * - Karakter E (Ekstrovert): rehat sosial/luar kamar saat Stres >= 5 -> -1 Stres tambahan.
 * - Karakter I (Introvert): rehat tenang/mandiri saat Joy <= 5 -> +1 Joy tambahan.
 */
export function resolveRestMbtiAffinity(
  characterId: CharacterId,
  restId: string,
  currentJoy: number,
  currentStress: number
): MbtiAffinityOutcome {
  const mbti = getCharacterMbti(characterId);
  if (!mbti) return { deltaJoy: 0, deltaStress: 0, label: null };

  if (mbti.startsWith('E') && SOCIAL_REST_IDS.has(restId) && currentStress >= 5) {
    return {
      deltaJoy: 0,
      deltaStress: -1,
      label: 'Afinitas Ekstrovert: -1 Stres',
    };
  }

  if (mbti.startsWith('I') && SOLO_REST_IDS.has(restId) && currentJoy <= 5) {
    return {
      deltaJoy: 1,
      deltaStress: 0,
      label: 'Afinitas Introvert: +1 Joy',
    };
  }

  return { deltaJoy: 0, deltaStress: 0, label: null };
}

/**
 * Afinitas J vs P saat Mengumpulkan Tugas Wajib:
 * - Karakter J (Judging): kumpul 100% dengan sisa waktu >= 3 babak -> +1 Joy.
 * - Karakter P (Perceiving): kumpul di sisa <= 1 babak atau Kumpul Nekat 85% -> -1 Stres.
 */
export function resolveTurnInMbtiAffinity(
  characterId: CharacterId,
  remainingBabak: number,
  isClutch: boolean
): MbtiAffinityOutcome {
  const mbti = getCharacterMbti(characterId);
  if (!mbti) return { deltaJoy: 0, deltaStress: 0, label: null };

  if (mbti.endsWith('J') && !isClutch && remainingBabak >= 3) {
    return {
      deltaJoy: 1,
      deltaStress: 0,
      label: 'Kepuasan Terjadwal: +1 Joy',
    };
  }

  if (mbti.endsWith('P') && (isClutch || remainingBabak <= 1)) {
    return {
      deltaJoy: 0,
      deltaStress: -1,
      label: 'Lega Setelah Kepepet: -1 Stres',
    };
  }

  return { deltaJoy: 0, deltaStress: 0, label: null };
}
