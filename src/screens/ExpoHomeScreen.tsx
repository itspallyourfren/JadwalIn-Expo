// src/screens/ExpoHomeScreen.tsx — Booth-friendly cover landing screen for Jadwal-In! Expo Version
import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Play, Info, Settings, ExternalLink, Sparkles } from 'lucide-react'
import { CrystalBackdrop } from '../components/CrystalBackdrop'
import { AboutJadwalInModal } from '../components/AboutJadwalInModal'
import { AudioSettingsModal } from './AudioSettingsModal'
import { soundManager } from '../components/AudioPlayer'
import { EXPO_MAIN_GAME_URL } from '../data/expoConfig'
import { getCharacterAsset } from '../data/assetMap'
import { useSettingsStore } from '../store/useSettingsStore'
import { t, preloadLocaleBundle, setActiveLocale } from '../engine/i18n'
import { preloadStoryLocale } from '../engine/storyTranslationHelper'

export interface ExpoHomeScreenProps {
  onStartDemo: () => void
}

export const ExpoHomeScreen: React.FC<ExpoHomeScreenProps> = ({ onStartDemo }) => {
  const locale = useSettingsStore((s) => s.locale)
  const setLocale = useSettingsStore((s) => s.setLocale)
  const [showAbout, setShowAbout] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  const handleToggleLocale = async (next: 'id' | 'en') => {
    if (locale === next) return
    soundManager.playSfx('click')
    if (next === 'en') {
      await Promise.all([preloadLocaleBundle('en'), preloadStoryLocale('en')])
    }
    setActiveLocale(next)
    setLocale(next)
  }

  const raden = getCharacterAsset('CHR-01')
  const nirmala = getCharacterAsset('CHR-02')
  const bhumi = getCharacterAsset('CHR-07')

  const regularLabel = t('expo.charSelect.regularTag', undefined, locale)
  const expertLabel = t('expo.charSelect.expertTag', undefined, locale).split('·')[0].trim()

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#F5EFE6] text-[#3D2614] select-none flex flex-col justify-between">
      <CrystalBackdrop src="/assets/bg/bg_main_menu.webp" />

      {/* Layer Belakang Menu (z-10): 3 Splash Art Bebas Tanpa Kotak */}
      <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
        {/* Nirmala — tengah-atas di celah langit terbuka agar wajah & bulannya bebas halangan */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="absolute top-[28px] right-[290px] w-[660px] h-[660px] z-[11]"
        >
          <img
            src={nirmala.splash}
            alt={nirmala.name}
            className="w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(36,23,17,0.28)]"
          />
        </motion.div>

        {/* Raden — kiri-tengah, sisi kirinya leluasa masuk di belakang kartu menu */}
        <motion.div
          initial={{ opacity: 0, x: -16, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.02 }}
          className="absolute top-[210px] right-[615px] w-[690px] h-[690px] z-[12]"
        >
          <img
            src={raden.splash}
            alt={raden.name}
            className="w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(36,23,17,0.3)]"
          />
        </motion.div>

        {/* Bhumi — kanan depan */}
        <motion.div
          initial={{ opacity: 0, x: 20, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.14 }}
          className="absolute top-[190px] -right-[25px] w-[680px] h-[680px] z-[13]"
        >
          <img
            src={bhumi.splash}
            alt={bhumi.name}
            className="w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(36,23,17,0.3)]"
          />
        </motion.div>

        {/* Nameplate notebook ringkas sejajar di bawah masing-masing karakter */}
        <div className="absolute bottom-[92px] left-[885px] z-[14] flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#FAF6EE] border-2 border-[#3D2614] shadow-md">
          <span className="text-base font-black text-[#3D2614]">{raden.name}</span>
          <span className="px-2 py-0.5 rounded-md text-xs font-black uppercase tracking-wider bg-[#EADBCE] text-[#3D2614] border border-[#CBB59D]">
            {regularLabel}
          </span>
        </div>

        <div className="absolute bottom-[92px] left-[1210px] z-[14] flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#FAF6EE] border-2 border-[#3D2614] shadow-md">
          <span className="text-base font-black text-[#3D2614]">{nirmala.name}</span>
          <span className="px-2 py-0.5 rounded-md text-xs font-black uppercase tracking-wider bg-[#EADBCE] text-[#3D2614] border border-[#CBB59D]">
            {regularLabel}
          </span>
        </div>

        <div className="absolute bottom-[92px] left-[1555px] z-[14] flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#FAF6EE] border-2 border-[#3D2614] shadow-md">
          <span className="text-base font-black text-[#3D2614]">{bhumi.name}</span>
          <span className="px-2 py-0.5 rounded-md text-xs font-black uppercase tracking-wider bg-[#6B21A8] text-[#FAF6EE]">
            {expertLabel}
          </span>
        </div>
      </div>

      {/* Top Bar (z-30): Badge + Language Switcher + Quick Settings */}
      <header className="relative z-30 px-12 pt-9 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#3D2614] text-[#FAF6EE] border-2 border-[#241711] shadow-sm">
          <Sparkles size={16} className="text-[#F0E714]" />
          <span className="text-xs font-black uppercase tracking-wider">
            {t('expo.badge', undefined, locale)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* ID / EN Toggle */}
          <div className="flex items-center bg-[#FAF6EE] border-2 border-[#3D2614] rounded-xl p-1 shadow-sm">
            {(['id', 'en'] as const).map((code) => {
              const active = locale === code
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => void handleToggleLocale(code)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-black uppercase tracking-wider cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#3D2614] text-[#FAF6EE]'
                      : 'text-[#5C3D24] hover:bg-[#EADBCE]'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click')
              setShowAbout(true)
            }}
            className="flat-sheen px-5 py-2.5 rounded-xl bg-[#FAF6EE] hover:bg-[#EADBCE] border-2 border-[#3D2614] text-[#3D2614] font-black text-sm flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <Info size={18} />
            <span>{t('expo.home.aboutBtn', undefined, locale)}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click')
              setShowSettings(true)
            }}
            aria-label={t('expo.home.settingsBtn', undefined, locale)}
            className="flat-sheen w-12 h-11 rounded-xl bg-[#FAF6EE] hover:bg-[#EADBCE] border-2 border-[#3D2614] text-[#3D2614] flex items-center justify-center cursor-pointer shadow-sm"
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Main Left Menu Card (z-20): Berada di depan layer splash art */}
      <main className="relative z-20 flex-1 flex items-center px-14 pointer-events-none">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
          className="pointer-events-auto w-[680px] bg-[#FAF6EE] border-2 border-[#3D2614] rounded-3xl p-10 shadow-2xl space-y-6"
        >
          <p className="text-xs font-black uppercase tracking-wider text-[#7A583A]">
            {t('expo.home.eyebrow', undefined, locale)}
          </p>

          <img
            src="/assets/logo/logo_jadwalin.webp"
            alt="Jadwal-In!"
            className="h-32 w-auto object-contain"
          />

          <p className="text-xl font-bold text-[#3D2614] leading-relaxed">
            {t('expo.home.tagline', undefined, locale)}
          </p>

          <div className="inline-block px-4 py-2 rounded-xl bg-[#F4EBE1] border-2 border-[#D4C3A3] text-sm font-black text-[#5C3D24]">
            {t('expo.home.meta', undefined, locale)}
          </div>

          <div className="pt-2 flex items-center gap-4">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                soundManager.playCue('select')
                onStartDemo()
              }}
              className="flat-sheen flex-1 h-20 rounded-2xl bg-[#3D2614] hover:bg-[#5C3D24] border-2 border-[#241711] text-[#FAF6EE] font-black text-2xl uppercase tracking-wider flex items-center justify-center gap-3 shadow-md cursor-pointer"
            >
              <Play size={28} fill="currentColor" />
              <span>{t('expo.home.startCta', undefined, locale)}</span>
            </motion.button>
          </div>

          <p className="text-sm font-medium text-[#7A583A] leading-snug pt-1">
            {t('expo.home.notice', undefined, locale)}
          </p>
        </motion.div>
      </main>

      {/* Footer (z-30): Full Game Link */}
      <footer className="relative z-30 px-12 pb-7 flex items-center justify-center">
        <div className="px-6 py-3 rounded-xl bg-[#FAF6EE] border-2 border-[#D4C3A3] flex items-center gap-3 text-base font-bold text-[#5C3D24] shadow-sm">
          <span>{t('expo.home.fullGameHint', undefined, locale)}</span>
          <a
            href={EXPO_MAIN_GAME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#3D2614] font-black underline decoration-2 underline-offset-4 hover:text-[#B45309] inline-flex items-center gap-1.5"
          >
            <span>{t('expo.home.fullGameLink', undefined, locale)}</span>
            <ExternalLink size={16} />
          </a>
        </div>
      </footer>

      <AboutJadwalInModal isOpen={showAbout} onClose={() => setShowAbout(false)} />
      {showSettings && <AudioSettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  )
}
