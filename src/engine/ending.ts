// src/engine/ending.ts - Top-Down Sequential Ending Resolver
import {
  ABSENCE_TOLERANCE,
  APATHY_STREAK,
  BURNOUT_STREAK,
} from '../data/constants'
import type { ActiveRunState, EndingId, RawTaskData } from '../data/types'
import tugasJson from '../data/tugas_karakter.json'

export const resolveEnding = (
  state: ActiveRunState,
  gpa: number
): EndingId => {
  // 1. DEFEAT MUTLAK (Prioritas 1)
  // Presensi: bolos >= 2x (toleransi 1x)
  if (state.absenceCount > ABSENCE_TOLERANCE) {
    return 'END_09'
  }

  // Total Burnout: stres >= 10 selama 3 babak berturut-turut
  if (state.burnoutStreak >= BURNOUT_STREAK) {
    return 'END_07'
  }

  // Apathy Drop-Out: joy == 0 selama 4 babak berturut-turut
  if (state.apathyStreak >= APATHY_STREAK) {
    return 'END_08'
  }

  // Cari status Tugas Akhir (mendukung 2 TA berurutan seperti Seruni CHR-13)
  const finalProjects = state.activeTasks.filter((t) => t.scale === 'Tugas Akhir')
  const isFinalProjectDone =
    finalProjects.length > 0 && finalProjects.every((t) => t.status === 'COMPLETED')
  const isCelyn = state.characterId === 'CHR-03'

  // TA tidak tuntas & tidak memenuhi syarat clutch submit (atau Celyn yang dilarang clutch submit)
  // Mekanik 85% HANYA aktif jika dieksekusi via kartu SKS/Exhaust (isClutchSubmitted)
  const canClutch = !isCelyn && !!state.isClutchSubmitted
  if (!isFinalProjectDone && !canClutch) {
    return 'END_10'
  }

  // Syarat minimal kelulusan IPK >= 2.00 (Mekanik_Game: IPK < 2.00 dinyatakan gagal/Game Over)
  // Grace rounding: Toleransi IPK >= 1.95 jika TA tuntas/clutch agar tidak Game Over akibat pembulatan desimal
  if (gpa < 1.95) {
    return 'END_10'
  }

  // 2. KELULUSAN CLUTCH (Prioritas 2 - Hanya via kartu SKS/Exhaust)
  if (canClutch) {
    return 'END_05'
  }

  // 3. KELULUSAN STANDAR (Prioritas 3 - TA 100% Selesai & IPK >= 2.00)
  const { joy, stress } = state.stats

  // Verifikasi Integritas Kurikulum Wajib untuk Capaian Ending 1 (Perfect Run)
  // Syarat Mutlak S-Rank (Mahakarya Paripurna):
  // 1. IPK >= 3.51
  // 2. Joy >= 7
  // 3. Stres <= 4
  // 4. Seluruh tugas wajib (Pasti) karakter tuntas 100% tanpa ada yang Expired, Dropped, atau terlewat
  const characterPastiTasks = (tugasJson as RawTaskData[]).filter(
    (t) => t.characterId === state.characterId && t.probability.includes('Pasti')
  )
  const completedTaskIds = new Set(
    state.activeTasks.filter((t) => t.status === 'COMPLETED').map((t) => t.id)
  )
  const hasDroppedOrExpired = state.activeTasks.some(
    (t) => t.status === 'DROPPED' || t.status === 'EXPIRED'
  )
  const allPastiCompleted =
    !hasDroppedOrExpired &&
    (characterPastiTasks.length === 0 || characterPastiTasks.every((pt) => completedTaskIds.has(pt.id)))

  // S: Mahakarya Paripurna (Hanya jika seluruh tugas wajib kurikulum tuntas 100%)
  if (gpa >= 3.51 && joy >= 7 && stress <= 4 && allPastiCompleted) {
    return 'END_01'
  }

  // A: Kemenangan yang Hampa
  if (gpa >= 3.51 && (joy <= 3 || stress >= 8)) {
    return 'END_02'
  }

  // A: Harmoni Kehidupan (Termasuk jika IPK tinggi tapi ada tugas wajib yang terlewat)
  if (gpa >= 3.0 && joy >= 6 && stress <= 7) {
    return 'END_03'
  }

  // B: Pragmatis Bertahan
  if (gpa >= 2.76 && joy >= 4 && joy <= 6 && stress <= 7) {
    return 'END_04'
  }

  // C: Lulus Tertatih (Fallback Kelulusan Standar)
  return 'END_06'
}
