// src/data/optionalTasksData.ts - Pool Tugas Opsional Universal V2 (Organisasi, Penelitian, Perlombaan)
import { COMPETITION_TARGETS } from './constants'
import type { CompetitionTier, OptionalTaskDefinition } from './types'

export const OPTIONAL_TASK_POOL: readonly OptionalTaskDefinition[] = [
  // --- 1. Organisasi (Fokus Progres -> Reward Langsung Joy +2, Stres -2) ---
  {
    id: 'OPT_ORG_01',
    category: 'Organisasi',
    name: 'Buat Proposal Kegiatan Kampus',
    description: 'Menyusun proposal anggaran dan susunan acara untuk program kerja himpunan mahasiswa.',
    targetProgress: 30,
    minCycle: 2,
  },
  {
    id: 'OPT_ORG_02',
    category: 'Organisasi',
    name: 'Hadir Rapat Koordinasi BEM',
    description: 'Mengikuti rapat koordinasi lintas divisi dan merapikan notulensi pembagian peran panitia.',
    targetProgress: 25,
    minCycle: 3,
  },
  {
    id: 'OPT_ORG_03',
    category: 'Organisasi',
    name: 'Jadi Panitia Seminar Fakultas',
    description: 'Menyiapkan perlengkapan acara, daftar hadir peserta, dan alur teknis pembicara seminar.',
    targetProgress: 35,
    minCycle: 5,
  },
  {
    id: 'OPT_ORG_04',
    category: 'Organisasi',
    name: 'Susun LPJ Kepanitiaan',
    description: 'Merangkum laporan pertanggungjawaban kegiatan dan dokumentasi nota belanja divisi.',
    targetProgress: 30,
    minCycle: 8,
  },

  // --- 2. Penelitian (Fokus Progres -> Splash Pemahaman +20 & Progres +15 ke Tugas Wajib Aktif) ---
  {
    id: 'OPT_RES_01',
    category: 'Penelitian',
    name: 'Survei Lapangan Mahasiswa',
    description: 'Menyebarkan kuesioner singkat kepada responden kampus dan memvalidasi kelengkapan isian.',
    targetProgress: 35,
    minCycle: 2,
  },
  {
    id: 'OPT_RES_02',
    category: 'Penelitian',
    name: 'Tabulasi Data Observasi',
    description: 'Mengolah catatan observasi lapangan menjadi tabel data bersih yang siap dianalisis.',
    targetProgress: 40,
    minCycle: 4,
  },
  {
    id: 'OPT_RES_03',
    category: 'Penelitian',
    name: 'Asistensi Transkrip Wawancara',
    description: 'Menyalin rekaman wawancara riset dosen dan menandai tema jawaban yang paling menonjol.',
    targetProgress: 40,
    minCycle: 7,
  },

  // --- 3. Perlombaan (Pool Pemahaman Eksklusif + Progres -> Berjenjang, Boost IPK Akumulatif) ---
  {
    id: 'OPT_CMP_01',
    category: 'Perlombaan',
    name: 'Kompetisi Esai & Karya Ilmiah',
    description: 'Menyusun naskah kompetisi akademik berjenjang mulai dari tingkat kampus hingga internasional.',
    targetProgress: COMPETITION_TARGETS.Universitas.progress,
    targetUnderstanding: COMPETITION_TARGETS.Universitas.understanding,
    minCycle: 3,
  },
  {
    id: 'OPT_CMP_02',
    category: 'Perlombaan',
    name: 'Olimpiade Studi Kasus Mahasiswa',
    description: 'Menyiapkan solusi studi kasus lintas disiplin untuk kompetisi antar perguruan tinggi.',
    targetProgress: COMPETITION_TARGETS.Universitas.progress,
    targetUnderstanding: COMPETITION_TARGETS.Universitas.understanding,
    minCycle: 6,
  },
] as const

export const getCompetitionTierTarget = (tier: CompetitionTier): { understanding: number; progress: number } => {
  return COMPETITION_TARGETS[tier]
}
