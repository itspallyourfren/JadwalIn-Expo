// src/components/ExpoHelpAdvisor.tsx — Always-on-top (?) bottom-left contextual advisor ala Anna Bubble
import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { HelpCircle, Sparkles, X } from 'lucide-react'
import { ANNA_SQUARE_SPRITES } from '../data/annaCompanionData'
import type { ActiveRunState } from '../data/types'
import { evaluateExpoAdvice } from '../engine/expoAdvisor'
import { useSettingsStore } from '../store/useSettingsStore'
import { t } from '../engine/i18n'
import { soundManager } from './AudioPlayer'

export interface ExpoHelpAdvisorProps {
  run: ActiveRunState
}

const renderHighlightedAdvice = (text: string) => {
  const regex =
    /(Energi|Energy|Joy|Stres|Stress|Pemahaman|Understanding|Progres|Progress|Tugas|Tasks?|Istirahat Sejenak|Take a Rest|Istirahat|Kumpulkan Sekarang|Submit Now|Taruh di Meja Belajar|Put on Desk|Buka Laci Tugas|Open Task Drawer|Cari Ide Lain|Reroll|Jebakan Pikiran|Logical Fallacy|Kerjakan Tugas|Execute)/gi

  return text.split(regex).map((part, idx) => {
    const low = part.toLowerCase()
    if (low === 'energi' || low === 'energy') {
      return (
        <span key={idx} className="text-[#2563EB] font-black underline decoration-[#2563EB]/40">
          {part}
        </span>
      )
    }
    if (low === 'joy') {
      return (
        <span key={idx} className="text-[#B45309] font-black underline decoration-[#B45309]/40">
          {part}
        </span>
      )
    }
    if (low === 'stres' || low === 'stress' || low === 'jebakan pikiran' || low === 'logical fallacy') {
      return (
        <span key={idx} className="text-[#FF3600] font-black underline decoration-[#FF3600]/40">
          {part}
        </span>
      )
    }
    if (low === 'pemahaman' || low === 'understanding') {
      return (
        <span key={idx} className="text-[#EA580C] font-black">
          {part}
        </span>
      )
    }
    if (low === 'progres' || low === 'progress' || low.startsWith('tugas') || low.startsWith('task')) {
      return (
        <span key={idx} className="text-[#DB2777] font-black">
          {part}
        </span>
      )
    }
    if (
      low.includes('istirahat') ||
      low.includes('rest') ||
      low.includes('kumpulkan') ||
      low.includes('submit') ||
      low.includes('taruh') ||
      low.includes('put on desk')
    ) {
      return (
        <span key={idx} className="text-[#15803D] font-black">
          {part}
        </span>
      )
    }
    if (
      low.includes('cari ide') ||
      low.includes('reroll') ||
      low.includes('kerjakan') ||
      low.includes('execute') ||
      low.includes('laci') ||
      low.includes('drawer')
    ) {
      return (
        <span key={idx} className="text-[#6B21A8] font-black">
          {part}
        </span>
      )
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>
  })
}

export const ExpoHelpAdvisor: React.FC<ExpoHelpAdvisorProps> = ({ run }) => {
  const [isOpen, setIsOpen] = useState(false)
  const locale = useSettingsStore((s) => s.locale)

  const advice = useMemo(() => evaluateExpoAdvice(run, locale), [run, locale])
  const isUrgent = advice.urgency === 'ready' || advice.urgency === 'warning'

  const toneStyle =
    advice.urgency === 'ready'
      ? { border: 'border-[#16A34A]', badge: 'bg-[#16A34A] text-white' }
      : advice.urgency === 'warning'
      ? { border: 'border-[#DC2626]', badge: 'bg-[#DC2626] text-white' }
      : advice.urgency === 'action'
      ? { border: 'border-[#D97706]', badge: 'bg-[#D97706] text-white' }
      : { border: 'border-[#3D2614]', badge: 'bg-[#3D2614] text-[#FAF6EE]' }

  return (
    <div className="fixed bottom-6 left-6 z-[100020] pointer-events-auto select-none flex flex-col items-start gap-3">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className={`w-[540px] max-w-[90vw] bg-[#FAF6EE] border-2 ${toneStyle.border} rounded-2xl p-5 shadow-2xl`}
            role="dialog"
            aria-label={advice.title}
          >
            <div className="flex items-start gap-4">
              <img
                src={ANNA_SQUARE_SPRITES[advice.pose] ?? ANNA_SQUARE_SPRITES.ngomong}
                alt="Anna"
                className="w-20 h-20 rounded-xl border-2 border-[#D4C3A3] object-cover shrink-0 bg-[#F5EFE6]"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className={`px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wider ${toneStyle.badge}`}>
                    {advice.badge}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playCue('close')
                      setIsOpen(false)
                    }}
                    aria-label={t('expo.advisor.close', undefined, locale)}
                    className="w-8 h-8 rounded-lg bg-[#F5EFE6] hover:bg-[#EADBCE] border border-[#CBB59D] flex items-center justify-center text-[#3D2614] cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                <h4 className="text-lg font-black text-[#3D2614] leading-snug mb-1.5">
                  {advice.title}
                </h4>

                <p className="text-base font-semibold text-[#4A321F] leading-relaxed">
                  {renderHighlightedAdvice(advice.message)}
                </p>

                {advice.recommendedCards.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-[#D4C3A3] flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-[#7A583A] flex items-center gap-1">
                      <Sparkles size={13} />
                      <span>{t('expo.advisor.suggestedLabel', undefined, locale)}</span>
                    </span>
                    {advice.recommendedCards.map((c) => (
                      <span
                        key={c.id}
                        className="px-2.5 py-1 rounded-lg bg-[#F5EFE6] border border-[#3D2614] text-xs font-black text-[#3D2614]"
                      >
                        {c.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Always-clickable ? button at bottom-left on topmost layer */}
      <motion.button
        id="expo-advisor-help-btn"
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => {
          soundManager.playSfx('click')
          setIsOpen((prev) => !prev)
        }}
        title={t('expo.advisor.btnTooltip', undefined, locale)}
        aria-label={t('expo.advisor.btnTooltip', undefined, locale)}
        className={`relative h-16 px-4 rounded-2xl border-2 shadow-xl flex items-center gap-2.5 cursor-pointer transition-colors ${
          isOpen
            ? 'bg-[#3D2614] border-[#241711] text-[#FAF6EE]'
            : 'bg-[#FAF6EE] hover:bg-[#EADBCE] border-[#3D2614] text-[#3D2614]'
        }`}
      >
        <HelpCircle size={28} strokeWidth={2.5} className={isOpen ? 'text-[#F0E714]' : 'text-[#1D4ED8]'} />
        <span className="text-sm font-black uppercase tracking-wider">
          {t('expo.advisor.btnLabel', undefined, locale)}
        </span>
        {isUrgent && !isOpen && (
          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#FF3600] border-2 border-[#FAF6EE] animate-pulse" />
        )}
      </motion.button>
    </div>
  )
}
