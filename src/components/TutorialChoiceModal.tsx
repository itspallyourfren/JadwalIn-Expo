// src/components/TutorialChoiceModal.tsx - Differentiated Guide Format Selector (Text Manual vs In-Game Tabletop)
import React from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Sparkles, X, FileText, Gamepad2, MousePointerClick, ArrowRight, Clock } from 'lucide-react'
import { soundManager } from './AudioPlayer'
import { ModalBackdrop } from './ModalBackdrop'
import { useSettingsStore } from '../store/useSettingsStore'
import { t } from '../engine/i18n'
import { ANNA_SQUARE_SPRITES } from '../data/annaCompanionData'

interface TutorialChoiceModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectQuickGuide: () => void
  onSelectInteractive: () => void
  isFirstTimePrompt?: boolean
}

export const TutorialChoiceModal: React.FC<TutorialChoiceModalProps> = ({
  isOpen,
  onClose,
  onSelectQuickGuide,
  onSelectInteractive,
  isFirstTimePrompt = false,
}) => {
  const locale = useSettingsStore((s) => s.locale)
  if (!isOpen) return null

  return (
    <ModalBackdrop zIndex="z-50" onClose={onClose}>
      <div className="w-[1080px] max-w-[95%] bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-3xl shadow-2xl p-7 flex flex-col justify-between select-none">
        {/* Header Bar */}
        <div className="flex justify-between items-center border-b-2 border-[#EADBCE] pb-4 gap-4">
          {isFirstTimePrompt ? (
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#8C6D53] bg-[#F5EFE6] shrink-0 shadow-xs">
                <img
                  src={ANNA_SQUARE_SPRITES.celebrate}
                  alt="Anna"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-black tracking-widest text-[#92400E] uppercase px-3 py-1 rounded-lg bg-[#FEF3C7] border border-[#FCD34D] inline-block">
                  {t('tutorialV2.welcomeTag', undefined, locale)}
                </span>
                <h3 className="font-black text-3xl text-[#3D2614] mt-1 tracking-wide">
                  {t('tutorialV2.welcomeTitle', undefined, locale)}
                </h3>
                <p className="text-sm text-[#5C3D24] mt-1 font-semibold leading-snug">
                  {t('tutorialV2.welcomeGreeting', undefined, locale)}
                </p>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-black tracking-widest text-[#5C3D24] uppercase px-3 py-1 rounded-lg bg-[#EADBCE] border border-[#CBB59D]">
                  {t('tutorialChoice.tag', undefined, locale)}
                </span>
                <span className="text-sm font-bold text-[#8C6D53]">{t('tutorialChoice.subtitle', undefined, locale)}</span>
              </div>
              <h3 className="font-black text-3xl text-[#3D2614] mt-1.5 tracking-wide">
                {t('tutorialChoice.title', undefined, locale)}
              </h3>
              <p className="text-sm text-[#5C3D24] mt-1 font-semibold">
                {t('tutorialChoice.desc', undefined, locale)}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click')
              onClose()
            }}
            className="p-2 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] text-[#5C3D24] hover:text-[#3D2614] transition-colors cursor-pointer border border-[#CBB59D] shrink-0"
            title={t('tutorialChoice.closeTooltip', undefined, locale)}
          >
            <X size={24} />
          </button>
        </div>

        {/* 2 Differentiated Choice Cards: Left (Text Document) vs Right (Live Gameplay Simulation) */}
        <div className="grid grid-cols-2 gap-6 my-6 items-stretch">
          {/* Card 1: Quick Guide (Buku Panduan Tekstual) */}
          <motion.div
            whileHover={{ scale: 1.015, y: -3 }}
            whileTap={{ scale: 0.985 }}
            onClick={() => {
              soundManager.playSfx('click')
              onSelectQuickGuide()
            }}
            className="relative rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] hover:border-[#8C6D53] shadow-xs hover:shadow-md p-6 flex flex-col justify-between cursor-pointer group transition-all"
          >
            <div className="space-y-3.5">
              {/* Card Meta Header */}
              <div className="flex justify-between items-center">
                <span className="text-xs font-black tracking-wider px-3 py-1 rounded-lg bg-[#EADBCE] text-[#5C3D24] border border-[#CBB59D] uppercase">
                  {t('tutorialChoice.textOption', undefined, locale)}
                </span>
                <span className="text-xs font-bold text-[#8C6D53] flex items-center gap-1 bg-[#FAF6EE] px-2.5 py-1 rounded-md border border-[#D4C3A3]">
                  <Clock size={13} />
                  <span>{t('tutorialChoice.textDuration', undefined, locale)}</span>
                </span>
              </div>

              {/* Title & Description */}
              <div>
                <h4 className="text-2xl font-black text-[#3D2614] group-hover:text-[#5C3D24] transition-colors flex items-center gap-2">
                  <BookOpen size={22} className="text-[#8C6D53] shrink-0" />
                  <span>{t('tutorialChoice.textTitle', undefined, locale)}</span>
                </h4>
                <p className="text-xs font-bold text-[#8C6D53] mt-0.5">
                  {t('tutorialChoice.textSubtitle', undefined, locale)}
                </p>
                <p className="text-sm text-[#5C3D24] font-medium leading-relaxed mt-2">
                  {t('tutorialChoice.textDesc', undefined, locale)}
                </p>
              </div>

              {/* Visual Preview 1: Ruled Notebook Paper Snippet */}
              <div className="rounded-xl bg-[#FAF6EE] border-2 border-[#D4C3A3] p-3.5 flex flex-col justify-between gap-2 shadow-2xs">
                <div className="flex items-center justify-between border-b border-[#D4C3A3]/70 pb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D4C3A3] border border-[#8C6D53]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D4C3A3] border border-[#8C6D53]" />
                    <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider pl-1">
                      {locale === 'id' ? 'Lembar Panduan Mahasiswa' : locale === 'en-slang' ? 'Homie Guidebook' : 'Student Study Notes'}
                    </span>
                  </div>
                  <span className="text-xs font-black px-2 py-0.5 rounded bg-[#EADBCE] text-[#5C3D24]">
                    {locale === 'id' ? 'FORMAT TEKS' : 'TEXT MANUAL'}
                  </span>
                </div>
                {/* Visual Ruled Document Lines */}
                <div className="space-y-1.5 py-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-[#8C6D53]">#1</span>
                    <div className="h-2 w-3/5 bg-[#D4C3A3]/80 rounded" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-[#8C6D53]">#2</span>
                    <div className="h-2 w-4/5 bg-[#EADBCE] rounded" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-[#8C6D53]">#3</span>
                    <div className="h-2 w-1/2 bg-[#EADBCE] rounded" />
                  </div>
                </div>
                <div className="text-xs text-[#6F5643] font-semibold flex items-center gap-1.5 pt-1.5 border-t border-[#D4C3A3]/50">
                  <FileText size={13} className="text-[#8C6D53] shrink-0" />
                  <span>{locale === 'id' ? 'Baca dengan tenang tanpa gameplay interaktif' : 'Read at your own pace without pressure'}</span>
                </div>
              </div>
            </div>

            {/* Bottom Button */}
            <div className="mt-5 pt-3.5 border-t-2 border-[#EADBCE] flex items-center justify-between">
              <span className="text-sm font-black text-[#3D2614] group-hover:text-[#5C3D24] transition-colors">
                {t('tutorialChoice.textBtn', undefined, locale)}
              </span>
              <div className="p-2 rounded-xl bg-[#EADBCE] group-hover:bg-[#D4C3A3] text-[#3D2614] transition-all group-hover:translate-x-1">
                <ArrowRight size={16} />
              </div>
            </div>
          </motion.div>

          {/* Card 2: Interactive Tutorial (Simulasi Meja Belajar In-Game) */}
          <motion.div
            whileHover={{ scale: 1.015, y: -3 }}
            whileTap={{ scale: 0.985 }}
            onClick={() => {
              soundManager.playSfx('click')
              onSelectInteractive()
            }}
            className="relative rounded-2xl bg-[#FFFBF5] border-2 border-[#B45309] hover:border-[#92400E] shadow-sm hover:shadow-lg p-6 flex flex-col justify-between cursor-pointer group transition-all ring-1 ring-[#B45309]/30"
          >
            <div className="space-y-3.5">
              {/* Card Meta Header */}
              <div className="flex justify-between items-center">
                <span className="text-xs font-black tracking-wider px-3 py-1 rounded-lg bg-[#B45309] text-[#FAF6EE] uppercase shadow-xs">
                  {t('tutorialChoice.interactiveOption', undefined, locale)}
                </span>
                <span className="text-xs font-black tracking-wider uppercase px-2.5 py-1 rounded-full bg-[#B45309]/15 text-[#B45309] border border-[#B45309]/30">
                  ⭐ {locale === 'id' ? 'DIREKOMENDASIKAN' : 'RECOMMENDED'}
                </span>
              </div>

              {/* Title & Description */}
              <div>
                <h4 className="text-2xl font-black text-[#3D2614] group-hover:text-[#B45309] transition-colors flex items-center gap-2">
                  <Sparkles size={22} className="text-[#B45309] shrink-0" />
                  <span>{t('tutorialChoice.interactiveTitle', undefined, locale)}</span>
                </h4>
                <p className="text-xs font-bold text-[#8C6D53] mt-0.5">
                  {t('tutorialChoice.interactiveSubtitle', undefined, locale)}
                </p>
                <p className="text-sm text-[#5C3D24] font-medium leading-relaxed mt-2">
                  {t('tutorialChoice.interactiveDesc', undefined, locale)}
                </p>
              </div>

              {/* Visual Preview 2: Live In-Game Tabletop Vignette */}
              <div className="rounded-xl border-2 border-[#8C6D53] relative overflow-hidden shadow-xs h-[106px] bg-[#241711] flex items-center">
                <img
                  src="/assets/bg/tabletop_game.webp"
                  alt="Tabletop Desk"
                  className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/35" />

                <div className="absolute inset-x-3 inset-y-2 flex items-center justify-between z-10 pointer-events-none">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-black text-white bg-black/70 px-2 py-0.5 rounded border border-white/20 flex items-center gap-1.5">
                      <Gamepad2 size={13} className="text-[#F59E0B]" />
                      <span>{locale === 'id' ? 'Layar Meja 16:9' : '16:9 Tabletop'}</span>
                    </span>
                    <span className="text-xs font-bold text-[#FDE68A] drop-shadow-sm">
                      {locale === 'id' ? 'Bimbingan Panah Interaktif' : 'Step-by-Step Spotlight'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <img
                      src="/assets/cards/tek_01_pomodoro.webp"
                      alt="Pomodoro Technique"
                      className="w-12 h-16 object-contain rounded-md shadow-md border border-[#D4C3A3] -rotate-6 group-hover:rotate-0 transition-transform"
                    />
                    <div className="bg-[#FAF6EE] text-[#3D2614] text-xs font-black px-2 py-1 rounded-md shadow border border-[#8C6D53] flex items-center gap-1 animate-pulse">
                      <MousePointerClick size={13} className="text-[#B45309]" />
                      <span>{locale === 'id' ? 'Coba Main!' : 'Try it!'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Button */}
            <div className="mt-5 pt-3.5 border-t-2 border-[#EADBCE] flex items-center justify-between">
              <span className="text-sm font-black text-[#B45309] group-hover:text-[#78350F] transition-colors">
                {t('tutorialChoice.interactiveBtn', undefined, locale)}
              </span>
              <div className="p-2 rounded-xl bg-[#B45309] group-hover:bg-[#92400E] text-[#FAF6EE] transition-all group-hover:translate-x-1 shadow-sm">
                <ArrowRight size={16} />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Footer Tip */}
        <div className="flex items-center justify-between pt-3.5 border-t-2 border-[#EADBCE] text-sm text-[#8C6D53]">
          <span className="font-semibold">
            {locale === 'id'
              ? '💡 Kamu dapat melewati tutorial sewaktu-waktu di dalam game melalui tombol pojok kanan atas.'
              : '💡 You can skip the tutorial at any time using the button in the top-right corner.'}
          </span>
          {isFirstTimePrompt ? (
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click')
                onClose()
              }}
              className="font-black text-[#5C3D24] bg-[#EADBCE] hover:bg-[#D4C3A3] px-4 py-2 rounded-xl border border-[#CBB59D] cursor-pointer transition-colors"
            >
              {t('tutorialV2.firstTimeSkipBtn', undefined, locale)}
            </button>
          ) : (
            <span className="font-black text-[#5C3D24] bg-[#EADBCE] px-3 py-1 rounded-lg border border-[#CBB59D]">
              {locale === 'id' ? 'Tekan [ESC] untuk batal' : 'Press [ESC] to cancel'}
            </span>
          )}
        </div>
      </div>
    </ModalBackdrop>
  )
}
