// src/components/AchievementGalleryView.tsx - Piagam Prestasi Mahasiswa (158 Achievements Explorer)
import React, { useMemo, useState } from 'react'
import { Award, Lock, CheckCircle2, Filter, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { ACHIEVEMENTS_DATA } from '../data/achievementsData'
import type { AchievementCategory, AchievementTier } from '../data/types'
import { useGameStore } from '../store/useGameStore'
import { useSettingsStore } from '../store/useSettingsStore'
import { soundManager } from './AudioPlayer'
import { localizeAchievement, t, tTier, tAchievementTrigger } from '../engine/i18n'
import type { LocaleId } from '../data/locales/types'

const getCategoryTabs = (locale: LocaleId): Array<{ label: string; value: 'ALL' | AchievementCategory }> => [
  { label: t('achievementGallery.tabAll', undefined, locale), value: 'ALL' },
  { label: t('achievementGallery.tabSelfRegulation', undefined, locale), value: 'Regulasi Diri & Strategi Belajar' },
  { label: t('achievementGallery.tabMentalHealth', undefined, locale), value: 'Kesehatan Mental & Dinamika Kampus' },
  { label: t('achievementGallery.tabAcademic', undefined, locale), value: 'Prestasi Akademik & Transkrip Nilai' },
  { label: t('achievementGallery.tabCharacters', undefined, locale), value: 'Eksplorasi 12 Karakter & Mekanik Unik' },
  { label: t('achievementGallery.tabCollection', undefined, locale), value: 'Koleksi, Arsip & Momen Unik Kampus' },
  { label: t('achievementGallery.tabTiered', undefined, locale), value: 'Prestasi Bertingkat & Ketahanan Berkelanjutan' },
]

const getTierColor = (tier: AchievementTier) => {
  switch (tier) {
    case 'Perunggu':
      return {
        badgeBg: 'bg-[#FEF3C7]',
        badgeText: 'text-[#92400E]',
        badgeBorder: 'border-[#F59E0B]',
        iconColor: 'text-[#B45309]',
        bannerBg: 'bg-[#FEF3C7]/40',
      }
    case 'Perak':
      return {
        badgeBg: 'bg-[#F1F5F9]',
        badgeText: 'text-[#334155]',
        badgeBorder: 'border-[#94A3B8]',
        iconColor: 'text-[#64748B]',
        bannerBg: 'bg-[#F1F5F9]/40',
      }
    case 'Emas':
      return {
        badgeBg: 'bg-[#FEF9C3]',
        badgeText: 'text-[#854D0E]',
        badgeBorder: 'border-[#EAB308]',
        iconColor: 'text-[#CA8A04]',
        bannerBg: 'bg-[#FEF9C3]/40',
      }
    case 'Paripurna':
      return {
        badgeBg: 'bg-[#F3E8FF]',
        badgeText: 'text-[#6B21A8]',
        badgeBorder: 'border-[#A855F7]',
        iconColor: 'text-[#7C3AED]',
        bannerBg: 'bg-[#F3E8FF]/40',
      }
    default:
      return {
        badgeBg: 'bg-[#F5EFE6]',
        badgeText: 'text-[#7A583A]',
        badgeBorder: 'border-[#D4C3A3]',
        iconColor: 'text-[#3D2614]',
        bannerBg: 'bg-[#F5EFE6]',
      }
  }
}

export const AchievementGalleryView: React.FC = () => {
  const locale = useSettingsStore((s) => s.locale)
  const archive = useGameStore((s) => s.archive)
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | AchievementCategory>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL')
  const [tierFilter, setTierFilter] = useState<'ALL' | AchievementTier>('ALL')
  const [selectedAchievementId, setSelectedAchievementId] = useState<string | null>(null)

  const categoryTabs = useMemo(() => getCategoryTabs(locale), [locale])

  const localizedAchievements = useMemo(() => {
    return ACHIEVEMENTS_DATA.map((a) => localizeAchievement(a, locale))
  }, [locale])

  const unlockedSet = useMemo(() => {
    return new Set<string>(archive?.unlockedAchievements ?? [])
  }, [archive?.unlockedAchievements])

  const unlockDates = archive?.achievementUnlockDates ?? {}

  // Total Unlocked Metric
  const totalUnlocked = unlockedSet.size
  const totalAll = ACHIEVEMENTS_DATA.length
  const percentUnlocked = Math.round((totalUnlocked / totalAll) * 100)

  // Tier unlock statistics for RPG medal showcase
  const tierStats = useMemo(() => {
    const stats: Record<AchievementTier, { total: number; unlocked: number }> = {
      Perunggu: { total: 0, unlocked: 0 },
      Perak: { total: 0, unlocked: 0 },
      Emas: { total: 0, unlocked: 0 },
      Paripurna: { total: 0, unlocked: 0 },
    }
    for (const a of ACHIEVEMENTS_DATA) {
      stats[a.tier].total++
      if (unlockedSet.has(a.id)) {
        stats[a.tier].unlocked++
      }
    }
    return stats
  }, [unlockedSet])

  // Filtered List
  const filteredAchievements = useMemo(() => {
    return localizedAchievements.filter((a) => {
      // Category filter (match on original untranslated category)
      const rawOriginal = ACHIEVEMENTS_DATA.find((raw) => raw.id === a.id)
      if (selectedCategory !== 'ALL' && rawOriginal?.category !== selectedCategory) return false

      // Status filter
      const isUnlocked = unlockedSet.has(a.id)
      if (statusFilter === 'UNLOCKED' && !isUnlocked) return false
      if (statusFilter === 'LOCKED' && isUnlocked) return false

      // Tier / Rarity filter
      if (tierFilter !== 'ALL' && a.tier !== tierFilter) return false

      return true
    })
  }, [selectedCategory, statusFilter, tierFilter, unlockedSet, localizedAchievements])

  const selectedAchievement = useMemo(() => {
    if (!selectedAchievementId) return null
    return (
      filteredAchievements.find((a) => a.id === selectedAchievementId) ??
      localizedAchievements.find((a) => a.id === selectedAchievementId) ??
      null
    )
  }, [selectedAchievementId, filteredAchievements, localizedAchievements])

  const isSelectedUnlocked = selectedAchievement ? unlockedSet.has(selectedAchievement.id) : false
  const selectedTierStyle = selectedAchievement ? getTierColor(selectedAchievement.tier) : null

  const getLocalizedTier = (tier: AchievementTier): string => {
    switch (tier) {
      case 'Perunggu': return t('achievementGallery.tierBronze', undefined, locale);
      case 'Perak': return t('achievementGallery.tierSilver', undefined, locale);
      case 'Emas': return t('achievementGallery.tierGold', undefined, locale);
      case 'Paripurna': return t('achievementGallery.tierMastery', undefined, locale);
      default: return tier;
    }
  }

  return (
    <div className="flex flex-col h-full gap-3 select-none text-[#3D2614] overflow-hidden">
      {/* Top Bar: Progress & Interactive RPG Medal Rack Showcase */}
      <div className="flex items-center justify-between bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl px-3.5 py-2 shrink-0 gap-3 min-w-0">
        {/* Left: Overall Collection Progress & Status Segment */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex flex-col shrink-0">
            <span className="text-xs font-black text-[#7A583A] uppercase tracking-wider">
              {t('achievementGallery.totalCollection', undefined, locale)}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xl font-black text-[#3D2614] tabular-nums whitespace-nowrap">
                {totalUnlocked} <span className="text-xs font-bold text-[#7A583A]">/ {totalAll}</span>
              </span>
              <span className="text-xs font-black text-[#15803D] px-2 py-0.5 rounded-full bg-[#DCFCE7] border border-[#86EFAC] shrink-0">
                {t('achievementGallery.completePct', { percent: percentUnlocked }, locale)}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-20 h-2 bg-[#EADBCE] rounded-full overflow-hidden border border-[#D4C3A3] shrink-0">
            <div
              className="h-full bg-[#3D2614] rounded-full transition-all duration-500 ease-out"
              style={{ width: `${percentUnlocked}%` }}
            />
          </div>

          {/* Status Filter Segment: Ringkas & Bersih */}
          <div className="flex items-center bg-[#EADBCE] p-1 rounded-xl border border-[#D4C3A3] text-xs font-bold shrink-0">
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click')
                setStatusFilter('ALL')
              }}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                statusFilter === 'ALL'
                  ? 'bg-[#3D2614] text-[#FAF6EE] shadow-xs'
                  : 'text-[#7A583A] hover:text-[#3D2614]'
              }`}
            >
              {t('achievementGallery.filterAll', undefined, locale)}
            </button>
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click')
                setStatusFilter('UNLOCKED')
              }}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                statusFilter === 'UNLOCKED'
                  ? 'bg-[#15803D] text-[#FAF6EE] shadow-xs'
                  : 'text-[#7A583A] hover:text-[#3D2614]'
              }`}
            >
              {t('achievementGallery.filterUnlocked', { count: totalUnlocked }, locale)}
            </button>
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click')
                setStatusFilter('LOCKED')
              }}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                statusFilter === 'LOCKED'
                  ? 'bg-[#3D2614] text-[#FAF6EE] shadow-xs'
                  : 'text-[#7A583A] hover:text-[#3D2614]'
              }`}
            >
              {t('achievementGallery.filterLocked', { count: totalAll - totalUnlocked }, locale)}
            </button>
          </div>
        </div>

        {/* Right: Rak 4 Medali Showcase Interaktif (Kompak & Anti-Overflow) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {(
            [
              {
                tier: 'Perunggu' as AchievementTier,
                label: t('achievementGallery.tierBronze', undefined, locale),
                badge: '🥉',
                unlocked: tierStats.Perunggu.unlocked,
                total: tierStats.Perunggu.total,
                baseBg: 'bg-[#FEF3C7]/60 hover:bg-[#FEF3C7]',
                baseBorder: 'border-[#F59E0B]/50 hover:border-[#B45309]',
                activeBg: 'bg-[#FEF3C7] border-[#B45309] ring-2 ring-[#B45309]/30 shadow-xs',
                textTitle: 'text-[#92400E]',
                textCount: 'text-[#78350F]',
              },
              {
                tier: 'Perak' as AchievementTier,
                label: t('achievementGallery.tierSilver', undefined, locale),
                badge: '🥈',
                unlocked: tierStats.Perak.unlocked,
                total: tierStats.Perak.total,
                baseBg: 'bg-[#F1F5F9]/70 hover:bg-[#F1F5F9]',
                baseBorder: 'border-[#94A3B8]/60 hover:border-[#475569]',
                activeBg: 'bg-[#F1F5F9] border-[#475569] ring-2 ring-[#64748B]/30 shadow-xs',
                textTitle: 'text-[#334155]',
                textCount: 'text-[#1E293B]',
              },
              {
                tier: 'Emas' as AchievementTier,
                label: t('achievementGallery.tierGold', undefined, locale),
                badge: '🥇',
                unlocked: tierStats.Emas.unlocked,
                total: tierStats.Emas.total,
                baseBg: 'bg-[#FEF9C3]/70 hover:bg-[#FEF9C3]',
                baseBorder: 'border-[#EAB308]/60 hover:border-[#A16207]',
                activeBg: 'bg-[#FEF9C3] border-[#A16207] ring-2 ring-[#EAB308]/30 shadow-xs',
                textTitle: 'text-[#854D0E]',
                textCount: 'text-[#713F12]',
              },
              {
                tier: 'Paripurna' as AchievementTier,
                label: t('achievementGallery.tierMastery', undefined, locale),
                badge: '👑',
                unlocked: tierStats.Paripurna.unlocked,
                total: tierStats.Paripurna.total,
                baseBg: 'bg-[#F3E8FF]/70 hover:bg-[#F3E8FF]',
                baseBorder: 'border-[#C084FC]/60 hover:border-[#7E22CE]',
                activeBg: 'bg-[#F3E8FF] border-[#7E22CE] ring-2 ring-[#A855F7]/30 shadow-xs',
                textTitle: 'text-[#6B21A8]',
                textCount: 'text-[#581C87]',
              },
            ] as const
          ).map((m) => {
            const isSelected = tierFilter === m.tier
            const isDimmed = tierFilter !== 'ALL' && !isSelected
            const percent = Math.round((m.unlocked / m.total) * 100)

            return (
              <button
                key={m.tier}
                type="button"
                onClick={() => {
                  soundManager.playSfx('click')
                  setTierFilter(isSelected ? 'ALL' : m.tier)
                }}
                className={`group px-2.5 py-1 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-2 text-left select-none ${
                  isSelected
                    ? `${m.activeBg} -translate-y-0.5`
                    : isDimmed
                    ? `${m.baseBg} ${m.baseBorder} opacity-40 hover:opacity-80`
                    : `${m.baseBg} ${m.baseBorder} hover:-translate-y-0.5`
                }`}
              >
                <span className="text-lg select-none shrink-0">{m.badge}</span>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5 leading-none">
                    <span className={`text-xs font-black tracking-wide ${m.textTitle}`}>
                      {m.label}
                    </span>
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse" />
                    )}
                  </div>
                  <div className={`text-xs font-black tabular-nums mt-0.5 ${m.textCount}`}>
                    {m.unlocked}
                    <span className="text-xs font-medium opacity-75">/{m.total}</span>
                    <span className="text-xs font-extrabold ml-1 opacity-80">
                      ({percent}%)
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Category Pills Scroller */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {categoryTabs.map((tab) => {
          const isActive = selectedCategory === tab.value
          return (
            <button
              key={tab.value}
              onClick={() => {
                soundManager.playSfx('click')
                setSelectedCategory(tab.value)
              }}
              className={`px-3.5 py-1.5 rounded-xl text-sm font-bold shrink-0 transition-all cursor-pointer border ${
                isActive
                  ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614] shadow-sm'
                  : 'bg-[#FAF6EE] text-[#7A583A] border-[#D4C3A3] hover:bg-[#F5EFE6] hover:text-[#3D2614]'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Main Container: Flexbox (Left Cards Grid + Right Inspector Panel) */}
      <div className="flex flex-1 min-h-0 gap-5 overflow-hidden relative">
        {/* Left Column: Achievement Cards Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-2">
          <div
            className={`grid gap-3.5 h-full auto-rows-max ${
              selectedAchievement ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            {filteredAchievements.length === 0 ? (
              <div
                className={`${
                  selectedAchievement ? 'col-span-2' : 'col-span-3'
                } flex flex-col items-center justify-center p-12 text-center text-[#7A583A] bg-[#F5EFE6] rounded-2xl border border-dashed border-[#D4C3A3]`}
              >
                <Filter size={32} className="text-[#A38262] mb-2" />
                <p className="font-bold text-sm">{t('achievementGallery.emptyFilterTitle', undefined, locale)}</p>
                <p className="text-xs text-[#A38262] mt-0.5">{t('achievementGallery.emptyFilterSub', undefined, locale)}</p>
              </div>
            ) : (
              filteredAchievements.map((item) => {
                const isUnlocked = unlockedSet.has(item.id)
                const isSelected = selectedAchievement?.id === item.id
                const tierColor = getTierColor(item.tier)
                const localizedTierName = getLocalizedTier(item.tier)

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      soundManager.playSfx('click')
                      setSelectedAchievementId((prev) => (prev === item.id ? null : item.id))
                    }}
                    className={`relative text-left p-4 rounded-2xl transition-all cursor-pointer flex flex-col justify-between gap-2.5 overflow-hidden border-2 ${
                      isSelected
                        ? 'border-[#3D2614] bg-[#FAF6EE] shadow-md ring-2 ring-[#3D2614]/20'
                        : isUnlocked
                        ? 'border-[#D4C3A3] bg-[#FAF6EE] hover:border-[#8C6D52] hover:bg-[#FDFBF7] shadow-2xs hover:shadow-xs'
                        : 'border-[#D4C3A3]/60 bg-[#EADBCE]/45 opacity-60 hover:opacity-85 hover:border-[#8C6D52]'
                    }`}
                  >
                    {/* Top Row: Tier Badge + Status Indicator */}
                    <div className="flex items-center justify-between w-full gap-2">
                      {isUnlocked ? (
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider border shadow-2xs ${tierColor.badgeBg} ${tierColor.badgeText} ${tierColor.badgeBorder}`}
                        >
                          {localizedTierName}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-[#DDD1C1]/60 text-[#7A583A] border border-[#CBB59D]">
                          {localizedTierName}
                        </span>
                      )}

                      {isUnlocked ? (
                        <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-black bg-[#E8F5E9] text-[#2E7D32] border border-[#A5D6A7]">
                          <CheckCircle2 size={13} className="text-[#2E7D32] shrink-0" />
                          {t('achievementGallery.unlockedBadge', undefined, locale)}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-[#8C6D52]">
                          <Lock size={13} className="text-[#8C6D52] shrink-0" />
                          {t('achievementGallery.lockedBadge', undefined, locale)}
                        </span>
                      )}
                    </div>

                    {/* Title & Description */}
                    <div className="mt-0.5">
                      <h4
                        className={`text-base font-black line-clamp-1 leading-snug ${
                          isUnlocked ? 'text-[#3D2614]' : 'text-[#7A583A]'
                        }`}
                      >
                        {item.name}
                      </h4>
                      <p
                        className={`text-sm leading-snug line-clamp-2 mt-1.5 ${
                          isUnlocked
                            ? 'text-[#5C3D24] font-medium'
                            : 'text-[#8C6D52] italic font-medium'
                        }`}
                      >
                        {isUnlocked ? (
                          item.desc
                        ) : (
                          <>
                            <span className="font-bold not-italic text-[#7A583A]">
                              {t('achievementGallery.hintPrefix', undefined, locale)}
                            </span>
                            {item.hint}
                          </>
                        )}
                      </p>
                    </div>

                    {/* Bottom Sub-Category tag */}
                    <div
                      className={`pt-2.5 border-t flex items-center justify-between text-xs ${
                        isUnlocked
                          ? 'border-[#EADBCE] text-[#7A583A] font-bold'
                          : 'border-[#D9CBB9] text-[#9E8267] font-medium'
                      }`}
                    >
                      <span className="truncate">{item.sub_category}</span>
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold ${
                          isUnlocked
                            ? 'bg-[#F5EFE6] text-[#5C3D24] border border-[#D4C3A3]'
                            : 'bg-[#E4DACD]/70 text-[#7A583A] border border-[#D9CBB9]'
                        }`}
                      >
                        {tTier(item.rarity as any, locale)}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Right Column: Inspector Detail Panel (Collapsible with smooth slide) */}
        <AnimatePresence>
          {selectedAchievement && selectedTierStyle && (
            <motion.div
              key="achievement-inspector-drawer"
              initial={{ opacity: 0, x: 24, width: 0 }}
              animate={{ opacity: 1, x: 0, width: 430 }}
              exit={{ opacity: 0, x: 24, width: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="shrink-0 h-full overflow-hidden"
            >
              <div className="w-[430px] h-full bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-3xl p-5 flex flex-col justify-between shadow-sm overflow-y-auto relative">
                <div>
                  {/* Close Button Top Right */}
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('close')
                      setSelectedAchievementId(null)
                    }}
                    className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] text-[#5C3D24] hover:text-[#3D2614] cursor-pointer transition-colors z-10"
                    title={t('achievementGallery.closeInspectorTooltip', undefined, locale)}
                  >
                    <X size={18} />
                  </button>

                  {/* Inspector Header: Big Icon + Tier Ribbon */}
                  <div className="flex items-center gap-3.5 pb-4 border-b border-[#D4C3A3] pr-10">
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 ${
                        isSelectedUnlocked
                          ? `${selectedTierStyle.badgeBg} ${selectedTierStyle.badgeBorder} shadow-sm`
                          : 'bg-[#EADBCE] border-[#CBB59D]'
                      }`}
                    >
                      {isSelectedUnlocked ? (
                        <Award size={32} className={selectedTierStyle.iconColor} />
                      ) : (
                        <Lock size={28} className="text-[#7A583A]" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider border ${
                            isSelectedUnlocked
                              ? `${selectedTierStyle.badgeBg} ${selectedTierStyle.badgeText} ${selectedTierStyle.badgeBorder}`
                              : 'bg-[#DDD1C1]/70 text-[#7A583A] border-[#CBB59D]'
                          }`}
                        >
                          {getLocalizedTier(selectedAchievement.tier)}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#EADBCE] text-[#5C3D24] border border-[#D4C3A3]">
                          {tTier(selectedAchievement.rarity as any, locale)}
                        </span>
                        {isSelectedUnlocked && (
                          <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC]">
                            <CheckCircle2 size={13} className="text-[#16A34A]" />
                            {t('achievementGallery.unlockedBadge', undefined, locale)}
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-black text-[#241711] leading-snug mt-1.5 line-clamp-1">
                        {selectedAchievement.name}
                      </h3>
                    </div>
                  </div>

                  {/* Pillar & Type Tags */}
                  <div className="mt-4 space-y-1">
                    <span className="text-xs font-black uppercase tracking-wider text-[#7A583A] block">
                      {t('achievementGallery.pillarTitle', undefined, locale)}
                    </span>
                    <p className="text-sm font-bold text-[#3D2614]">{selectedAchievement.category}</p>
                    <p className="text-xs font-medium text-[#7A583A]">
                      {t('achievementGallery.subCategoryLabel', undefined, locale)}{' '}
                      <span className="font-bold text-[#5C3D24]">{selectedAchievement.sub_category}</span>
                    </p>
                  </div>

                  {/* Deskripsi & Narasi */}
                  <div className="mt-4 p-4 rounded-2xl bg-[#F5EFE6] border border-[#D4C3A3]">
                    <span className="text-xs font-black uppercase tracking-wider text-[#7A583A] block mb-1.5">
                      {t('achievementGallery.storyTitle', undefined, locale)}
                    </span>
                    <p className="text-sm font-medium text-[#241711] leading-relaxed">
                      {selectedAchievement.desc}
                    </p>
                  </div>

                  {/* Syarat & Petunjuk */}
                  <div className="mt-3.5 p-4 rounded-2xl bg-[#F5EFE6] border border-[#D4C3A3]">
                    <span className="text-xs font-black uppercase tracking-wider text-[#7A583A] block mb-1.5">
                      {t('achievementGallery.guideTitle', undefined, locale)}
                    </span>
                    <p className="text-sm font-medium text-[#5C3D24] leading-relaxed italic">
                      {selectedAchievement.hint}
                    </p>
                  </div>

                  {/* Mekanik / Momen Pemicu */}
                  <div className="mt-3.5 p-3.5 rounded-xl bg-[#FAF6EE] border border-[#EADBCE] text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[#7A583A] font-medium">{t('achievementGallery.triggerTime', undefined, locale)}</span>
                      <span className="font-bold text-[#241711]">{tAchievementTrigger(selectedAchievement.trigger, locale)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#7A583A] font-medium">{t('achievementGallery.accountStatus', undefined, locale)}</span>
                      <span
                        className={`font-black ${
                          isSelectedUnlocked ? 'text-[#15803D]' : 'text-[#7A583A]'
                        }`}
                      >
                        {isSelectedUnlocked
                          ? t('achievementGallery.alreadyUnlocked', undefined, locale)
                          : t('achievementGallery.notUnlocked', undefined, locale)}
                      </span>
                    </div>
                    {isSelectedUnlocked && unlockDates[selectedAchievement.id] && (
                      <div className="flex items-center justify-between pt-1.5 border-t border-[#EADBCE]">
                        <span className="text-[#7A583A] font-medium">{t('achievementGallery.earnedDate', undefined, locale)}</span>
                        <span className="font-bold text-[#5C3D24]">
                          {new Date(unlockDates[selectedAchievement.id]).toLocaleDateString(
                            locale === 'id' ? 'id-ID' : locale === 'zh' ? 'zh-CN' : locale === 'ja' ? 'ja-JP' : locale === 'es-MX' ? 'es-MX' : 'en-US',
                            {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            }
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Card Ribbon */}
                <div className="mt-4 pt-3.5 border-t border-[#D4C3A3] flex items-center justify-between text-xs text-[#7A583A]">
                  <span className="font-bold text-[#5C3D24]">
                    {t('achievementGallery.certificateNumber', { no: selectedAchievement.no }, locale)}
                  </span>
                  <span className="font-semibold text-[#8C6D52]">
                    {t('achievementGallery.collectionFooter', undefined, locale)}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
