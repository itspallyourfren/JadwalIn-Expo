// src/components/TutorialCompletionModal.tsx - Clean, Punchy Flat Paper Notebook Win Standards Modal with Large Readable Text
import React from 'react'
import { motion } from 'framer-motion'
import { Award, Calculator, Flame, GraduationCap, Play, RotateCcw, Trophy } from 'lucide-react'
import { soundManager } from './AudioPlayer'
import { ModalBackdrop } from './ModalBackdrop'
import { useSettingsStore } from '../store/useSettingsStore'
import { t } from '../engine/i18n'
import { CHARACTER_ASSETS } from '../data/assetMap'
import charactersData from '../data/karakter.json'
import { EXPERT_CHARACTERS } from '../data/expertCharacters'
import { WELCOME_ORIENTATION_COPY } from '../data/locales/welcomeOrientationLocales'
import type { CharacterId } from '../data/types'

interface TutorialCompletionModalProps {
  isOpen: boolean
  onStartNewRun: () => void
  onStartRecommendedChar?: (characterId: CharacterId) => void
  onReturnToMainMenu: () => void
}

export const TutorialCompletionModal: React.FC<TutorialCompletionModalProps> = ({
  isOpen,
  onStartNewRun,
  onStartRecommendedChar,
  onReturnToMainMenu,
}) => {
  const locale = useSettingsStore((s) => s.locale)
  const recommendedStarterCharId = useSettingsStore((s) => s.recommendedStarterCharId)
  const setRecommendedStarterCharId = useSettingsStore((s) => s.setRecommendedStarterCharId)
  if (!isOpen) return null

  const copy = WELCOME_ORIENTATION_COPY[locale] ?? WELCOME_ORIENTATION_COPY.id
  const recChar = recommendedStarterCharId
    ? (charactersData.find((c) => c.id === recommendedStarterCharId) ??
       EXPERT_CHARACTERS.find((c) => c.id === recommendedStarterCharId))
    : null
  const recAsset = recommendedStarterCharId ? CHARACTER_ASSETS[recommendedStarterCharId] : null

  return (
    <ModalBackdrop zIndex="z-[50000]" onClose={() => {}}>
      <div className="w-[1040px] max-w-[95%] bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-3xl shadow-2xl p-8 flex flex-col justify-between select-none">
        {/* Header Celebration */}
        <div className="flex items-center justify-between border-b border-[#D4C3A3] pb-4 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#EADBCE] border-2 border-[#CBB59D] flex items-center justify-center text-[#5C3D24] shrink-0">
              <GraduationCap size={38} />
            </div>
            <div>
              <span className="text-xs font-black tracking-widest text-[#2D5A27] uppercase px-3 py-1 rounded-lg bg-[#E8F5E9] border border-[#C8E6C9] inline-block mb-1.5">
                {t('tutorialComplete.badge', undefined, locale)}
              </span>
              <h2 className="text-3xl font-black text-[#3D2614] tracking-wide">
                {t('tutorialComplete.title', undefined, locale)}
              </h2>
            </div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-[#F4EBE1] border border-[#D4C3A3] text-right">
            <span className="block text-xs font-black uppercase tracking-wider text-[#8C6D52]">
              {t('tutorialComplete.forgetBtn', undefined, locale)}
            </span>
            <span className="text-sm font-black text-[#3D2614]">
              {t('tutorialComplete.forgetSub', undefined, locale)}
            </span>
          </div>
        </div>

        {/* 4 Clean Large-Text Summary Cards */}
        <div className="my-6 grid grid-cols-2 gap-5">
          {/* Box 1: Efektivitas Belajar */}
          <div className="p-5 rounded-2xl bg-[#F4EBE1] border-2 border-[#D4C3A3] flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-[#3D2614] mb-3">
                <Calculator size={22} className="text-[#B45309]" />
                <h3 className="text-lg font-black uppercase">{t('tutorialComplete.secretSpeedTitle', undefined, locale)}</h3>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] text-base font-black text-[#3D2614] text-center mb-3">
                {t('tutorialComplete.secretSpeedBanner', undefined, locale)}
              </div>
              <div className="space-y-1.5 text-sm font-bold text-[#5C3D24]">
                <p>• {t('tutorialComplete.secretSpeedP1', undefined, locale)}</p>
                <p>• {t('tutorialComplete.secretSpeedP2', undefined, locale)}</p>
                <p>• {t('tutorialComplete.secretSpeedP3', undefined, locale)}</p>
              </div>
            </div>
          </div>

          {/* Box 2: Standar Nilai & IPK */}
          <div className="p-5 rounded-2xl bg-[#F4EBE1] border-2 border-[#D4C3A3] flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-[#3D2614] mb-3">
                <Award size={22} className="text-[#15803d]" />
                <h3 className="text-lg font-black uppercase">{t('tutorialComplete.gradeTitle', undefined, locale)}</h3>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-sm font-black mb-3">
                <div className="py-2 px-1 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#2D5A27]">
                  <span className="block text-xs text-[#5C3D24] font-bold">90+ pt</span>
                  <span className="text-lg">{t('tutorialComplete.gradeA', undefined, locale)}</span>
                </div>
                <div className="py-2 px-1 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">
                  <span className="block text-xs text-[#5C3D24] font-bold">46–90 pt</span>
                  <span className="text-lg">{t('tutorialComplete.gradeB', undefined, locale)}</span>
                </div>
                <div className="py-2 px-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                  <span className="block text-xs text-[#5C3D24] font-bold">26–45 pt</span>
                  <span className="text-lg">{t('tutorialComplete.gradeC', undefined, locale)}</span>
                </div>
              </div>
              <p className="text-sm font-bold text-[#5C3D24] text-center bg-[#FAF6EE] p-2 rounded-xl border border-[#D4C3A3]">
                {t('tutorialComplete.minGpa', undefined, locale)}
              </p>
            </div>
          </div>

          {/* Box 3: Cara Menang */}
          <div className="p-5 rounded-2xl bg-[#F4EBE1] border-2 border-[#D4C3A3] flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-[#3D2614] mb-3">
                <Trophy size={22} className="text-[#B45309]" />
                <h3 className="text-lg font-black uppercase">{t('tutorialComplete.winTitle', undefined, locale)}</h3>
              </div>
              <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-sm font-black text-[#92400E] mb-3">
                {t('tutorialComplete.winBanner', undefined, locale)}
              </div>
              <div className="space-y-1.5 text-sm font-bold text-[#5C3D24]">
                <p>• {t('tutorialComplete.winP1', undefined, locale)}</p>
                <p>• {t('tutorialComplete.winP2', undefined, locale)}</p>
              </div>
            </div>
          </div>

          {/* Box 4: Pantangan Drop Out */}
          <div className="p-5 rounded-2xl bg-[#F4EBE1] border-2 border-[#D4C3A3] flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-[#991B1B] mb-3">
                <Flame size={22} className="text-[#991B1B]" />
                <h3 className="text-lg font-black uppercase">{t('tutorialComplete.defeatTitle', undefined, locale)}</h3>
              </div>
              <div className="space-y-2 text-sm font-bold text-[#991B1B]">
                <p className="p-2 rounded-xl bg-rose-50 border border-rose-200">
                  {t('tutorialComplete.defeatP1', undefined, locale)}
                </p>
                <p className="p-2 rounded-xl bg-rose-50 border border-rose-200">
                  {t('tutorialComplete.defeatP2', undefined, locale)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Recommended Character Banner from First-Time Orientation Quiz */}
        {recommendedStarterCharId && recChar && recAsset && onStartRecommendedChar && (
          <div className="mb-4 px-5 py-3.5 rounded-2xl bg-[#FFFBF5] border-2 border-[#B45309] flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-[#8C6D53] bg-[#F5EFE6] shrink-0">
                <img
                  src={recAsset.avatar}
                  alt={recChar.name}
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-black uppercase tracking-wider text-[#B45309]">
                  {copy.charRecLabel}
                </span>
                <div className="text-base font-black text-[#3D2614] truncate">
                  {recChar.name} · <span className="text-sm font-bold text-[#7A583A]">{recChar.major}</span>
                </div>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                soundManager.playCue('select')
                const charId = recommendedStarterCharId
                setRecommendedStarterCharId(null)
                onStartRecommendedChar(charId)
              }}
              className="px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-[#FAF6EE] font-black text-sm flex items-center gap-2 cursor-pointer transition-colors shrink-0 shadow-xs flat-sheen"
            >
              <Play size={16} fill="currentColor" />
              <span>{copy.startWithCharBtn.replace('{{name}}', recChar.name)}</span>
            </motion.button>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex gap-4 items-center justify-between pt-3 border-t border-[#D4C3A3] shrink-0">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              soundManager.playSfx('click')
              setRecommendedStarterCharId(null)
              onReturnToMainMenu()
            }}
            className="flex-1 h-14 rounded-2xl bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#5C3D24] hover:text-[#3D2614] font-black text-sm flex items-center justify-center gap-2 cursor-pointer transition-all relative overflow-hidden flat-sheen"
          >
            <RotateCcw size={18} />
            <span>{t('tutorialComplete.menuBtn', undefined, locale)}</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              soundManager.playSfx('click')
              setRecommendedStarterCharId(null)
              onStartNewRun()
            }}
            className="flex-1 h-14 rounded-2xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] font-black text-base flex items-center justify-center gap-2.5 cursor-pointer transition-all relative overflow-hidden flat-sheen shadow-sm"
          >
            <Play size={20} fill="currentColor" />
            <span>{t('tutorialComplete.startBtn', undefined, locale)}</span>
          </motion.button>
        </div>
      </div>
    </ModalBackdrop>
  )
}
