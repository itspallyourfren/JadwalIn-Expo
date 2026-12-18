// src/data/closingPhaseCards.ts - 2 Kartu Khusus Life Quality Fase Penutup (TEK_59 & TEK_60)
import type { RealWorldTechnique, TechniqueData, TechniqueId } from './types'

export const CLOSING_PHASE_CARDS: readonly TechniqueData[] = [
  {
    id: 'TEK_59',
    name: 'Homecoming Break',
    timeRequirement: 'Bebas',
    rarity: 'Sangat Rendah',
    understanding: 0,
    progress: 0,
    energy: 8,
    joy: 5,
    stress: -6,
    category: 'Kesehatan & Pemulihan',
    riskProfile: 'Aman',
    exhaustMode: 'permanent',
    effects: [{ kind: 'exhaust', mode: 'permanent' }],
    description:
      'Mengemas tas ransel dan pulang ke kampung halaman untuk beristirahat tenang menikmati masakan rumah setelah seluruh tugas wajib tuntas.',
    specialEffect:
      'Lompatan Siklus Mudik (Pulang Kampung):\n• Hanya muncul saat kamu memilih Lanjutkan Bermain di Fase Penutup.\n• Memulihkan +8 Energi, +5 Joy, menurunkan -6 Stres, dan membersihkan kondisi Beban Pikiran sementara.\n• Langsung melompati (skip) 2 Siklus penuh (8 Babak) ke depan menuju hari santai berikutnya (atau berhenti di Siklus 16 Malam).\n• Bebas Penalti Absen: Kuliah yang terlewati selama mudik tidak menambah hitungan bolos.\n• Hanya dapat digunakan 1 kali (hangus permanen setelah dipakai).',
  },
  {
    id: 'TEK_60',
    name: 'Me Time',
    timeRequirement: 'Bebas',
    rarity: 'Sangat Rendah',
    understanding: 0,
    progress: 0,
    energy: 4,
    joy: 4,
    stress: -4,
    category: 'Regulasi Diri & Psikologi',
    riskProfile: 'Aman',
    exhaustMode: 'permanent',
    effects: [
      { kind: 'discardCondition', target: 'whitelistedDebuff' },
      { kind: 'exhaust', mode: 'permanent' },
    ],
    description:
      'Menghabiskan waktu luang pribadi seharian untuk bermain gim favorit, menonton film, dan memanjakan diri di kamar kos tanpa beban tenggat.',
    specialEffect:
      'Apresiasi Diri Tanpa Lompat Waktu:\n• Hanya muncul saat kamu memilih Lanjutkan Bermain di Fase Penutup.\n• Memulihkan +4 Energi, +4 Joy, meredakan -4 Stres, menghapus 1 kondisi Beban Pikiran aktif, dan memberi +1 kuota Cari Ide Lain [R].\n• Tetap berjalan dalam 1 babak normal tanpa melompati siklus — ideal sambil menyicil pemahaman matkul atau lomba opsional.\n• Hanya dapat digunakan 1 kali (hangus permanen setelah dipakai).',
  },
] as const

export const CLOSING_PHASE_CARD_IDS: readonly TechniqueId[] = ['TEK_59', 'TEK_60'] as const

export const isClosingPhaseCard = (cardId: TechniqueId | string | null | undefined): boolean => {
  if (!cardId) return false
  return cardId === 'TEK_59' || cardId === 'TEK_60'
}

export const getClosingPhaseCard = (cardId: TechniqueId | string | null | undefined): TechniqueData | undefined => {
  if (!cardId) return undefined
  return CLOSING_PHASE_CARDS.find((c) => c.id === cardId)
}

export const CLOSING_PHASE_REAL_WORLD_ENTRIES: readonly RealWorldTechnique[] = [
  {
    id: 'TEK_59',
    name: 'Homecoming Break',
    category: 'Kesehatan & Pemulihan',
    creator: 'Psikologi Pemulihan & Restorasi Sosial',
    originYear: '2011',
    sourceBookOrPaper: 'Sonnentag, S. — Psychological Detachment from Work During Leisure Time',
    realDefinition:
      'Pemutusan psikologis total (psychological detachment) melalui pulang kampung atau perubahan lingkungan keluarga membantu memulihkan cadangan energi emosional yang terkuras selama masa ujian atau pengerjaan tugas berat.',
    cognitiveMechanism:
      'Lingkungan rumah yang aman dan dukungan sosial keluarga menurunkan aktivitas kortisol kronis, memulihkan fungsi regulasi emosi, dan mencegah kelelahan berkepanjangan menjelang semester baru.',
    practicalApplication:
      'Saat seluruh kewajiban mendesak telah tuntas lebih awal, izinkan diri mengambil jeda nyata dari suasana kamar kos atau kampus sebelum kembali menjalani rutinitas.',
    gameplayContext:
      'Kartu khusus Fase Penutup (1x pakai / Exhaust). Langsung memulihkan +8 Energi, +5 Joy, -6 Stres, menghapus beban pikiran sementara, dan melompati 2 siklus penuh (8 babak) bebas penalti bolos kuliah.',
  },
  {
    id: 'TEK_60',
    name: 'Me Time',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Self-Determination & Leisure Recovery',
    originYear: '2000',
    sourceBookOrPaper: 'Ryan, R. M. & Deci, E. L. — Self-Determination Theory & Intrinsic Motivation',
    realDefinition:
      'Waktu luang otonom (me time) adalah aktivitas rekreatif yang dipilih sepenuhnya atas kemauan sendiri setelah tanggung jawab utama selesai, tanpa rasa bersalah produktivitas.',
    cognitiveMechanism:
      'Memberi sinyal penghargaan diri (self-reward) yang sehat kepada sistem dopamin, memperkuat asosiasi positif antara penyelesaian tugas tepat waktu dengan rasa tenang yang tulus.',
    practicalApplication:
      'Nikmati hobi, tontonan, atau gim kesukaanmu tanpa rasa bersalah setelah tugas selesai agar motivasi belajarmu tetap terjaga secara berkelanjutan.',
    gameplayContext:
      'Kartu khusus Fase Penutup (1x pakai / Exhaust). Memulihkan +4 Energi, +4 Joy, -4 Stres, menghapus 1 beban pikiran aktif, dan menambah +1 Cari Ide Lain [R] tanpa melompati siklus.',
  },
] as const
