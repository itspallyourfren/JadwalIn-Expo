// src/components/AchievementToast.tsx - Bottom-Right Achievement Unlock Notification Toast
import React, { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Award, X, Sparkles } from 'lucide-react'
import { useGameStore } from '../store/useGameStore'
import { useSettingsStore } from '../store/useSettingsStore'
import { localizeAchievement } from '../engine/i18n'
import { soundManager } from './AudioPlayer'
import type { AchievementTier } from '../data/types'

const getTierColor = (tier: AchievementTier) => {
  switch (tier) {
    case 'Perunggu':
      return {
        badgeBg: 'bg-[#FEF3C7]',
        badgeText: 'text-[#92400E]',
        badgeBorder: 'border-[#F59E0B]',
        iconColor: 'text-[#B45309]',
      }
    case 'Perak':
      return {
        badgeBg: 'bg-[#F1F5F9]',
        badgeText: 'text-[#334155]',
        badgeBorder: 'border-[#94A3B8]',
        iconColor: 'text-[#64748B]',
      }
    case 'Emas':
      return {
        badgeBg: 'bg-[#FEF9C3]',
        badgeText: 'text-[#854D0E]',
        badgeBorder: 'border-[#EAB308]',
        iconColor: 'text-[#CA8A04]',
      }
    case 'Paripurna':
      return {
        badgeBg: 'bg-[#F3E8FF]',
        badgeText: 'text-[#6B21A8]',
        badgeBorder: 'border-[#A855F7]',
        iconColor: 'text-[#7C3AED]',
      }
    default:
      return {
        badgeBg: 'bg-[#F5EFE6]',
        badgeText: 'text-[#7A583A]',
        badgeBorder: 'border-[#D4C3A3]',
        iconColor: 'text-[#3D2614]',
      }
  }
}

export const AchievementToast: React.FC = () => {
  const activeToast = useGameStore((s) => s.activeAchievementToast)
  const dismissToast = useGameStore((s) => s.dismissAchievementToast)
  const locale = useSettingsStore((s) => s.locale)

  useEffect(() => {
    if (activeToast) {
      soundManager.playSfx('levelup')
      const timer = setTimeout(() => {
        dismissToast?.()
      }, 4000)
      return () => clearTimeout(timer)
    }
  }, [activeToast, dismissToast])

  if (!activeToast) return null

  const locToast = localizeAchievement(activeToast, locale)
  const tierStyles = getTierColor(activeToast.tier)

  const getHeaderTag = () => {
    switch (locale) {
      case 'zh': return '成就已解锁！'
      case 'ja': return '実績解除！'
      case 'es-MX': return '¡Logro Desbloqueado!'
      case 'en':
      case 'en-slang': return 'Achievement Unlocked!'
      default: return 'Capaian Terbuka!'
    }
  }

  const getLocalizedTier = (tier: AchievementTier) => {
    switch (tier) {
      case 'Perunggu':
        return locale === 'zh' ? '铜牌' : locale === 'ja' ? 'ブロンズ' : locale === 'es-MX' ? 'Bronce' : (locale === 'en' || locale === 'en-slang') ? 'Bronze' : 'Perunggu'
      case 'Perak':
        return locale === 'zh' ? '银牌' : locale === 'ja' ? 'シルバー' : locale === 'es-MX' ? 'Plata' : (locale === 'en' || locale === 'en-slang') ? 'Silver' : 'Perak'
      case 'Emas':
        return locale === 'zh' ? '金牌' : locale === 'ja' ? 'ゴールド' : locale === 'es-MX' ? 'Oro' : (locale === 'en' || locale === 'en-slang') ? 'Gold' : 'Emas'
      case 'Paripurna':
        return locale === 'zh' ? '殿堂' : locale === 'ja' ? 'マスター' : locale === 'es-MX' ? 'Maestro' : (locale === 'en' || locale === 'en-slang') ? 'Master' : 'Paripurna'
      default:
        return tier
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        key={activeToast.id}
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.92 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="fixed bottom-8 right-8 z-[120] w-[380px] pointer-events-auto"
      >
        <div className="relative bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 shadow-[0_12px_32px_rgba(36,23,17,0.22)] overflow-hidden">
          {/* Header Pita / Memo Accent */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-black tracking-wider uppercase bg-[#3D2614] text-[#FAF6EE]">
                <Sparkles size={11} className="text-[#F0E714]" />
                {getHeaderTag()}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-xs font-bold border ${tierStyles.badgeBg} ${tierStyles.badgeText} ${tierStyles.badgeBorder}`}
              >
                {getLocalizedTier(activeToast.tier)}
              </span>
            </div>

            <button
              onClick={() => dismissToast?.()}
              aria-label={locale === 'id' ? 'Tutup Notifikasi' : 'Close notification'}
              className="p-1 rounded-full text-[#7A583A] hover:text-[#3D2614] hover:bg-[#F0E6D8] transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {/* Konten Utama: Ikon & Teks */}
          <div className="flex items-start gap-3 mt-1">
            <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] flex items-center justify-center shadow-sm">
              <Award size={24} className={tierStyles.iconColor} />
            </div>

            <div className="flex-1 min-w-0 pr-1">
              <h4 className="text-base font-black text-[#3D2614] leading-snug line-clamp-1">
                {locToast.name}
              </h4>
              <p className="text-xs font-medium text-[#7A583A] leading-relaxed line-clamp-2 mt-1">
                {locToast.desc}
              </p>
            </div>
          </div>

          {/* Kategori Indikator Tipis di Bawah */}
          <div className="mt-2.5 pt-2 border-t border-[#EADBCE] flex items-center justify-between text-xs text-[#A38262]">
            <span className="truncate">{activeToast.category}</span>
            <span className="font-bold shrink-0">{activeToast.rarity}</span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
