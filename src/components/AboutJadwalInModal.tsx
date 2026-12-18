// src/components/AboutJadwalInModal.tsx — Honest, booth-friendly "About Jadwal-In!" modal
import React from 'react'
import { motion } from 'framer-motion'
import { X, BookOpen, ShieldCheck, Sparkles, ExternalLink } from 'lucide-react'
import { ModalBackdrop } from './ModalBackdrop'
import { modalVariants } from './motion'
import { soundManager } from './AudioPlayer'
import { EXPO_MAIN_GAME_URL, EXPO_QR_ASSET_PATH } from '../data/expoConfig'
import { useSettingsStore } from '../store/useSettingsStore'
import { t } from '../engine/i18n'

export interface AboutJadwalInModalProps {
  isOpen: boolean
  onClose: () => void
}

export const AboutJadwalInModal: React.FC<AboutJadwalInModalProps> = ({ isOpen, onClose }) => {
  const locale = useSettingsStore((s) => s.locale)

  if (!isOpen) return null

  return (
    <ModalBackdrop onClose={onClose} zIndex="z-[110]">
      <motion.div
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={(e) => e.stopPropagation()}
        className="w-[1040px] max-w-[94%] bg-[#FAF6EE] border-2 border-[#3D2614] rounded-2xl shadow-xl overflow-hidden text-[#3D2614] select-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-jadwalin-title"
      >
        {/* Header */}
        <div className="bg-[#3D2614] text-[#FAF6EE] px-8 py-5 flex items-center justify-between border-b-2 border-[#241711]">
          <div className="flex items-center gap-4">
            <img
              src="/assets/logo/logo_1x1.webp"
              alt="Jadwal-In!"
              className="w-12 h-12 rounded-xl border-2 border-[#D4C3A3] object-cover bg-[#FAF6EE]"
            />
            <div>
              <h2 id="about-jadwalin-title" className="text-2xl font-black tracking-wide leading-tight">
                {t('expo.about.title', undefined, locale)}
              </h2>
              <p className="text-sm font-semibold text-[#EADBCE] mt-0.5">
                {t('expo.about.subtitle', undefined, locale)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playCue('close')
              onClose()
            }}
            aria-label={t('expo.about.close', undefined, locale)}
            className="w-11 h-11 rounded-xl bg-[#5C3D24] hover:bg-[#7A583A] border border-[#D4C3A3] flex items-center justify-center text-[#FAF6EE] cursor-pointer active:scale-95 transition-transform"
          >
            <X size={22} />
          </button>
        </div>

        {/* Body */}
        <div className="p-8 grid grid-cols-12 gap-6 items-start">
          <div className="col-span-8 space-y-5">
            <section className="bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-xl p-5">
              <div className="flex items-center gap-2.5 mb-2">
                <BookOpen size={20} className="text-[#5C3D24] shrink-0" />
                <h3 className="text-lg font-black text-[#3D2614]">
                  {t('expo.about.whatTitle', undefined, locale)}
                </h3>
              </div>
              <p className="text-base font-medium leading-relaxed text-[#4A321F]">
                {t('expo.about.whatBody', undefined, locale)}
              </p>
            </section>

            <section className="bg-[#FEF9EC] border-2 border-[#D97706] rounded-xl p-5">
              <div className="flex items-center gap-2.5 mb-2">
                <ShieldCheck size={20} className="text-[#B45309] shrink-0" />
                <h3 className="text-lg font-black text-[#78350F]">
                  {t('expo.about.honestTitle', undefined, locale)}
                </h3>
              </div>
              <p className="text-base font-semibold leading-relaxed text-[#78350F]">
                {t('expo.about.honestBody', undefined, locale)}
              </p>
            </section>

            <section className="bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-xl p-5">
              <div className="flex items-center gap-2.5 mb-2">
                <Sparkles size={20} className="text-[#2D6A4F] shrink-0" />
                <h3 className="text-lg font-black text-[#3D2614]">
                  {t('expo.about.expoTitle', undefined, locale)}
                </h3>
              </div>
              <p className="text-base font-medium leading-relaxed text-[#4A321F]">
                {t('expo.about.expoBody', undefined, locale)}
              </p>
            </section>
          </div>

          {/* Right QR Card */}
          <div className="col-span-4 bg-[#F5EFE6] border-2 border-[#CBB59D] rounded-xl p-6 flex flex-col items-center text-center gap-4">
            <span className="px-3 py-1 rounded-md bg-[#3D2614] text-[#FAF6EE] text-xs font-black uppercase tracking-wider">
              {t('expo.pill', undefined, locale)}
            </span>
            <div className="w-52 h-52 bg-[#FAF6EE] border-2 border-[#3D2614] rounded-xl p-3 flex items-center justify-center">
              <img
                src={EXPO_QR_ASSET_PATH}
                alt="QR jadwalin.xyz"
                className="w-full h-full object-contain"
              />
            </div>
            <p className="text-sm font-bold text-[#5C3D24] leading-snug">
              {t('expo.about.qrCaption', undefined, locale)}
            </p>
            <a
              href={EXPO_MAIN_GAME_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flat-sheen w-full py-3 px-4 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] font-black text-base flex items-center justify-center gap-2 transition-colors"
            >
              <span>jadwalin.xyz</span>
              <ExternalLink size={17} />
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-4 bg-[#F4EBE1] border-t-2 border-[#D4C3A3] flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click')
              onClose()
            }}
            className="flat-sheen px-7 py-3 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] font-black text-base cursor-pointer active:scale-95 transition-transform"
          >
            {t('expo.about.close', undefined, locale)}
          </button>
        </div>
      </motion.div>
    </ModalBackdrop>
  )
}
