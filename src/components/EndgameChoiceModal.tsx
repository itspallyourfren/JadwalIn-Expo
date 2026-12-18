// src/components/EndgameChoiceModal.tsx - Modal Keputusan Pasca-Tugas Wajib Tuntas (850 Bonus vs Lanjut Main)
import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { GraduationCap, Sparkles, Coffee, Compass, ArrowRight } from 'lucide-react'
import {
  EARLY_COMPLETION_PHASE_BONUS,
  EARLY_COMPLETION_UNDERSTANDING_PER_PHASE,
} from '../data/constants'
import type { Phase } from '../data/types'
import { calcRemainingPhasesUntilEnd } from '../engine/tasks'
import { t } from '../engine/i18n'
import { useSettingsStore } from '../store/useSettingsStore'
import { soundManager } from './AudioPlayer'
import { ModalBackdrop } from './ModalBackdrop'

interface EndgameChoiceModalProps {
  isOpen: boolean
  cycle: number
  phase: Phase
  onFinishEarly: () => void
  onContinueClosing: () => void
}

export const EndgameChoiceModal: React.FC<EndgameChoiceModalProps> = ({
  isOpen,
  cycle,
  phase,
  onFinishEarly,
  onContinueClosing,
}) => {
  const locale = useSettingsStore((s) => s.locale)
  const [hoveredPath, setHoveredPath] = useState<'early' | 'continue' | null>(null)
  if (!isOpen) return null

  const remainingPhases = calcRemainingPhasesUntilEnd(cycle, phase)
  const bonusPoints = remainingPhases * EARLY_COMPLETION_PHASE_BONUS
  const bonusUnd = remainingPhases * EARLY_COMPLETION_UNDERSTANDING_PER_PHASE

  return (
    <AnimatePresence>
      <ModalBackdrop zIndex="z-[115]" className="p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          className="w-full max-w-4xl rounded-2xl bg-[#FAF6EE] border-2 border-[#3D2614] shadow-xl p-8 text-[#3D2614] select-none"
        >
          {/* Clean Centered Header (Zero Pills) */}
          <div className="text-center max-w-xl mx-auto mb-7">
            <h2 className="text-3xl font-black text-[#3D2614] tracking-tight leading-tight mb-2">
              {t('endgameChoice.title', undefined, locale)}
            </h2>
            <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
              {t('endgameChoice.subtitle', { phases: remainingPhases }, locale)}
            </p>
          </div>

          {/* 2 Full-Card Interactive Paths + Center Compass Divider */}
          <div className="relative grid grid-cols-[1fr_auto_1fr] items-stretch gap-5">
            {/* Jalur Kiri: Selesaikan Sekarang */}
            <button
              type="button"
              onMouseEnter={() => setHoveredPath('early')}
              onMouseLeave={() => setHoveredPath(null)}
              onFocus={() => setHoveredPath('early')}
              onBlur={() => setHoveredPath(null)}
              onClick={() => {
                soundManager.playCue('success')
                onFinishEarly()
              }}
              aria-label={t('endgameChoice.earlyTitle', undefined, locale)}
              className={`group text-left rounded-2xl p-6 flex flex-col justify-between gap-6 border-2 cursor-pointer transition-all duration-200 flat-sheen focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] ${
                hoveredPath === 'continue'
                  ? 'opacity-75 bg-[#F5EFE6] border-[#D4C3A3]'
                  : 'bg-[#F5EFE6] hover:bg-[#FDF8EE] border-[#B45309]/55 hover:border-[#B45309] hover:-translate-y-1.5 shadow-sm hover:shadow-lg'
              }`}
            >
              <div>
                <div className="flex flex-col items-center text-center mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#FEF3C7] border-2 border-[#D97706]/50 flex items-center justify-center text-[#B45309] mb-3 group-hover:scale-105 transition-transform">
                    <GraduationCap size={28} />
                  </div>
                  <h3 className="text-xl font-black text-[#3D2614] tracking-wide uppercase">
                    {t('endgameChoice.earlyTitle', undefined, locale)}
                  </h3>
                  <p className="text-sm font-medium text-[#5C3D24] mt-1 leading-snug">
                    {t('endgameChoice.earlyDesc', undefined, locale)}
                  </p>
                </div>

                {/* Stempel Angka Besar (Tanpa Pill) */}
                <div className="border-t-2 border-dashed border-[#D4C3A3] pt-4 space-y-4 text-center">
                  <div>
                    <div className="text-4xl font-black text-[#B45309] tabular-nums tracking-tight leading-none">
                      +{bonusPoints}
                    </div>
                    <div className="text-sm font-bold text-[#5C3D24] mt-1">
                      {t(
                        'endgameChoice.earlyBonusPoints',
                        { points: bonusPoints, phases: remainingPhases },
                        locale
                      )}
                    </div>
                  </div>

                  <div className="border-t border-dashed border-[#D4C3A3] pt-3">
                    <div className="text-2xl font-black text-[#92400E] tabular-nums leading-none">
                      +{bonusUnd}
                    </div>
                    <div className="text-sm font-bold text-[#5C3D24] mt-1">
                      {t('endgameChoice.earlyBonusUnd', { und: bonusUnd }, locale)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="w-full px-4 py-3 rounded-xl bg-[#B45309] group-hover:bg-[#92400E] border-2 border-[#78350F] text-[#FAF6EE] font-black text-base transition-colors flex items-center justify-center gap-2">
                <span>{t('endgameChoice.earlyBtn', undefined, locale)}</span>
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* Garis Pemisah Persimpangan Tengah */}
            <div className="flex flex-col items-center justify-center py-4">
              <div className="flex-1 w-0.5 border-l-2 border-dashed border-[#D4C3A3]" />
              <div className="my-3 w-11 h-11 rounded-full bg-[#FAF6EE] border-2 border-[#3D2614]/35 flex items-center justify-center text-[#5C3D24] shadow-xs">
                <Compass size={20} />
              </div>
              <div className="flex-1 w-0.5 border-l-2 border-dashed border-[#D4C3A3]" />
            </div>

            {/* Jalur Kanan: Lanjutkan Bermain */}
            <button
              type="button"
              onMouseEnter={() => setHoveredPath('continue')}
              onMouseLeave={() => setHoveredPath(null)}
              onFocus={() => setHoveredPath('continue')}
              onBlur={() => setHoveredPath(null)}
              onClick={() => {
                soundManager.playCue('success')
                onContinueClosing()
              }}
              aria-label={t('endgameChoice.continueTitle', undefined, locale)}
              className={`group text-left rounded-2xl p-6 flex flex-col justify-between gap-6 border-2 cursor-pointer transition-all duration-200 flat-sheen focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] ${
                hoveredPath === 'early'
                  ? 'opacity-75 bg-[#F3FAF5] border-[#86EFAC]'
                  : 'bg-[#F3FAF5] hover:bg-[#EAF7EE] border-[#16A34A]/65 hover:border-[#15803D] hover:-translate-y-1.5 shadow-sm hover:shadow-lg'
              }`}
            >
              <div>
                <div className="flex flex-col items-center text-center mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#DCFCE7] border-2 border-[#16A34A]/50 flex items-center justify-center text-[#15803D] mb-3 group-hover:scale-105 transition-transform">
                    <Coffee size={28} />
                  </div>
                  <h3 className="text-xl font-black text-[#14532D] tracking-wide uppercase">
                    {t('endgameChoice.continueTitle', undefined, locale)}
                  </h3>
                  <p className="text-sm font-medium text-[#166534] mt-1 leading-snug">
                    {t('endgameChoice.continueDesc', undefined, locale)}
                  </p>
                </div>

                {/* 3 Baris Aturan Baru Bergaya Garis Catatan (Tanpa Pill) */}
                <ul className="border-t-2 border-dashed border-[#86EFAC] divide-y divide-dashed divide-[#BBF7D0] text-sm font-bold text-[#14532D]">
                  <li className="py-2.5 flex items-start gap-2">
                    <Sparkles size={16} className="shrink-0 mt-0.5 text-[#16A34A]" />
                    <span>{t('endgameChoice.continueFeature1', undefined, locale)}</span>
                  </li>
                  <li className="py-2.5 flex items-start gap-2">
                    <Sparkles size={16} className="shrink-0 mt-0.5 text-[#16A34A]" />
                    <span>{t('endgameChoice.continueFeature2', undefined, locale)}</span>
                  </li>
                  <li className="py-2.5 flex items-start gap-2">
                    <Sparkles size={16} className="shrink-0 mt-0.5 text-[#16A34A]" />
                    <span>{t('endgameChoice.continueFeature3', undefined, locale)}</span>
                  </li>
                </ul>
              </div>

              <div className="w-full px-4 py-3 rounded-xl bg-[#16A34A] group-hover:bg-[#15803D] border-2 border-[#14532D] text-[#FAF6EE] font-black text-base transition-colors flex items-center justify-center gap-2">
                <span>{t('endgameChoice.continueBtn', undefined, locale)}</span>
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          </div>
        </motion.div>
      </ModalBackdrop>
    </AnimatePresence>
  )
}
