// src/data/annaSprites.ts - Canonical Anna Mascots & Sprites definition

export type AnnaPose =
  | 'default'
  | 'menyapa'
  | 'semangat'
  | 'kaget'
  | 'kaget_lucu'
  | 'menjelaskan'
  | 'berpikir'
  | 'marah'
  | 'marah_serius'
  | 'malu'
  | 'ketawa'
  | 'percaya_diri'
  | 'ngantuk';

export const ANNA_SPRITES: Record<AnnaPose, string> = {
  default: '/assets/char/mascot_anna.webp',
  menyapa: '/assets/char/mascot_anna_menyapa.webp',
  semangat: '/assets/char/mascot_anna_semangat.webp',
  kaget: '/assets/char/mascot_anna_kaget.webp',
  kaget_lucu: '/assets/char/mascot_anna_kaget_lucu.webp',
  menjelaskan: '/assets/char/mascot_anna_menjelaskan.webp',
  berpikir: '/assets/char/mascot_anna_berpikir.webp',
  marah: '/assets/char/mascot_anna_marah.webp',
  marah_serius: '/assets/char/mascot_anna_marah_serius.webp',
  malu: '/assets/char/mascot_anna_malu.webp',
  ketawa: '/assets/char/mascot_anna_ketawa.webp',
  percaya_diri: '/assets/char/mascot_anna_percaya_diri.webp',
  ngantuk: '/assets/char/mascot_anna_ngantuk.webp',
};
