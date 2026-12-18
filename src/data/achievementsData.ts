// src/data/achievementsData.ts - Master Katalog 158 Capaian Mahasiswa Jadwal-In!
import achievementsJson from './achievements.json'
import type { AchievementData, AchievementId } from './types'

export const ACHIEVEMENTS_DATA: readonly AchievementData[] = achievementsJson as unknown as AchievementData[]

export const ACHIEVEMENTS_MAP: Record<AchievementId, AchievementData> = Object.fromEntries(
  ACHIEVEMENTS_DATA.map((a) => [a.id, a])
) as Record<AchievementId, AchievementData>

export const getAchievementById = (id: AchievementId): AchievementData | undefined => ACHIEVEMENTS_MAP[id]
