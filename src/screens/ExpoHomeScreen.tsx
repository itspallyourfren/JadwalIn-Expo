// src/screens/ExpoHomeScreen.tsx — Main-game-styled Home Screen for Jadwal-In! Expo Version
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { motion, AnimatePresence, useAnimationControls } from 'framer-motion'
import { Play, Layers, Settings, Trophy, Info, ExternalLink, Sparkles, Film } from 'lucide-react'
import { soundManager } from '../components/AudioPlayer'
import { CrystalBackdrop } from '../components/CrystalBackdrop'
import { DeckViewerModal, type TabType } from '../components/DeckViewerModal'
import { AboutJadwalInModal } from '../components/AboutJadwalInModal'
import { TeaserVideoModal } from '../components/TeaserVideoModal'
import { OfflineDownloadButton } from '../components/OfflineDownloadButton'
import { AudioSettingsModal } from './AudioSettingsModal'
import { type AnnaPose, ANNA_SPRITES } from '../data/annaSprites'
import {
  getAnnaDialogues,
  getAnnaAnnoyedLines,
  getAnnaInitialGreeting,
} from '../data/annaMainMenuDialogues'
import { EXPO_MAIN_GAME_URL } from '../data/expoConfig'
import { useSettingsStore } from '../store/useSettingsStore'
import { t, preloadLocaleBundle, setActiveLocale } from '../engine/i18n'
import { preloadStoryLocale } from '../engine/storyTranslationHelper'

export interface ExpoHomeScreenProps {
  onStartDemo: () => void
}

const Paperclip: React.FC<{ className?: string; color?: string }> = ({ className = '', color = '#8C6D53' }) => (
  <svg viewBox="0 0 20 42" fill="none" className={`w-3.5 h-8 select-none pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)] ${className}`}>
    <path d="M10 3 C5 3 3 6 3 12 L3 32 C3 37 6 40 10.5 40 C15 40 17.5 37 17.5 32 L17.5 10 C17.5 7 15.5 5 12 5 C8.5 5 7 7 7 10 L7 28 C7 30 8 31 10 31 C12 31 13 30 13 28 L13 11" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const BookmarkRibbon: React.FC<{ color?: string; className?: string }> = ({ color = '#B45309', className = '' }) => (
  <div className={`w-4 h-6 select-none pointer-events-none shadow-xs ${className}`} style={{ backgroundColor: color, clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 50% 75%, 0% 100%)' }} />
)

const BinderPunchHoles: React.FC<{ count?: number; className?: string }> = ({ count = 3, className = '' }) => (
  <div className={`flex flex-col justify-around py-1.5 pr-2.5 pl-1.5 border-r border-dashed border-[#D4C3A3] shrink-0 select-none pointer-events-none ${className}`}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="w-2 h-2 rounded-full bg-[#1A0F0A] border border-[#CBB59D]/75 shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]" />
    ))}
  </div>
)

const CornerBrass: React.FC<{ position: 'tl' | 'tr' | 'bl' | 'br' }> = ({ position }) => {
  const posClasses = {
    tl: 'top-1.5 left-1.5 border-t-2 border-l-2',
    tr: 'top-1.5 right-1.5 border-t-2 border-r-2',
    bl: 'bottom-1.5 left-1.5 border-b-2 border-l-2',
    br: 'bottom-1.5 right-1.5 border-b-2 border-r-2',
  }[position]
  return (
    <div className={`absolute w-3.5 h-3.5 border-[#D4AF37] pointer-events-none z-10 ${posClasses}`}>
      <div className="w-1 h-1 bg-[#D4AF37] rounded-full m-0.5" />
    </div>
  )
}

interface MenuActionButtonProps {
  tabLabel: string
  tabColor: string
  tabTextColor?: string
  title: string
  subtitle: string
  icon: React.ReactNode
  iconContainerStyle?: string
  cardBg?: string
  hoverBorder?: string
  accessory?: 'paperclip' | 'ribbon'
  baseRotation?: number
  onClick: () => void
}

const MenuActionButton: React.FC<MenuActionButtonProps> = ({
  tabLabel,
  tabColor,
  tabTextColor = '#FAF6EE',
  title,
  subtitle,
  icon,
  iconContainerStyle = 'bg-[#EADBCE]/70 border-[#CBB59D]',
  cardBg = 'bg-[#FAF6EE]',
  hoverBorder = 'hover:border-[#8C6D53]',
  accessory,
  baseRotation = 0,
  onClick,
}) => (
  <motion.div
    initial={{ rotate: baseRotation }}
    whileHover={{ y: -6, rotate: 0, scale: 1.015, zIndex: 30 }}
    whileTap={{ scale: 0.97, y: 0, rotate: 0 }}
    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
    className="relative group w-full pt-3"
  >
    <div className="absolute inset-0 top-3 translate-x-1.5 translate-y-1.5 bg-[#D4C3A3]/90 rounded-2xl -z-10 group-hover:translate-x-2 group-hover:translate-y-2.5 transition-transform duration-150" />
    <div
      className="absolute top-0 left-6 px-3.5 py-1 rounded-t-xl text-xs font-black uppercase tracking-wider shadow-2xs z-20 border-t-2 border-x-2 border-[#D4C3A3] select-none pointer-events-none flex items-center gap-1.5"
      style={{ backgroundColor: tabColor, color: tabTextColor }}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
      <span>{tabLabel}</span>
    </div>
    {accessory === 'paperclip' && (
      <Paperclip className="absolute -top-1.5 right-10 z-30" color="#5C3D28" />
    )}
    {accessory === 'ribbon' && (
      <BookmarkRibbon className="absolute top-0 right-8 z-30" color="#B45309" />
    )}
    <button
      type="button"
      onClick={() => {
        soundManager.playSfx('click')
        onClick()
      }}
      className={`relative text-left select-none cursor-pointer focus:outline-none block overflow-hidden rounded-2xl ${cardBg} border-2 border-[#D4C3A3] ${hoverBorder} p-4 px-5 transition-colors duration-150 shadow-xs hover:shadow-md flat-sheen w-full min-h-[112px] flex items-center gap-3.5`}
    >
      <BinderPunchHoles count={3} />
      <div className="flex-1 flex items-center justify-between min-w-0 pr-1">
        <div className="min-w-0 pr-2">
          <h4 className="font-black text-xl text-[#3D2614] group-hover:text-[#5C3D28] transition-colors leading-snug">
            {title}
          </h4>
          <p className="text-sm font-bold text-[#6F5643] mt-1.5 truncate">
            {subtitle}
          </p>
        </div>
        <div
          className={`shrink-0 w-12 h-12 rounded-xl border flex items-center justify-center transition-transform group-hover:scale-110 duration-150 shadow-2xs ${iconContainerStyle}`}
        >
          {icon}
        </div>
      </div>
    </button>
  </motion.div>
)

const LEAF_CONFIGS = [
  { id: 1, left: '6%', width: 26, height: 18, bg: '#22c55e', animation: 'leafFalling1', duration: '9s', delay: '0s' },
  { id: 2, left: '18%', width: 32, height: 22, bg: '#eab308', animation: 'leafFalling2', duration: '11.5s', delay: '2.5s' },
  { id: 3, left: '30%', width: 24, height: 16, bg: '#10b981', animation: 'leafFalling3', duration: '10s', delay: '1s' },
  { id: 4, left: '42%', width: 30, height: 20, bg: '#ea580c', animation: 'leafFalling1', duration: '12s', delay: '4.5s' },
  { id: 5, left: '55%', width: 28, height: 19, bg: '#65a30d', animation: 'leafFalling2', duration: '8.5s', delay: '1.8s' },
  { id: 6, left: '67%', width: 34, height: 24, bg: '#f59e0b', animation: 'leafFalling3', duration: '13s', delay: '5.5s' },
  { id: 7, left: '79%', width: 25, height: 17, bg: '#4ade80', animation: 'leafFalling1', duration: '9.8s', delay: '3.2s' },
  { id: 8, left: '12%', width: 28, height: 20, bg: '#fb923c', animation: 'leafFalling2', duration: '10.5s', delay: '6.8s' },
  { id: 9, left: '36%', width: 24, height: 16, bg: '#facc15', animation: 'leafFalling3', duration: '11s', delay: '7.5s' },
  { id: 10, left: '60%', width: 30, height: 22, bg: '#16a34a', animation: 'leafFalling1', duration: '12.5s', delay: '8.2s' },
  { id: 11, left: '85%', width: 26, height: 18, bg: '#d97706', animation: 'leafFalling2', duration: '9.2s', delay: '3.8s' },
  { id: 12, left: '94%', width: 32, height: 22, bg: '#059669', animation: 'leafFalling3', duration: '14s', delay: '9s' },
]

const CampusFallingLeaves: React.FC = () => (
  <div id="leaves" aria-hidden="true">
    {LEAF_CONFIGS.map((leaf) => (
      <i
        key={leaf.id}
        style={{
          left: leaf.left,
          width: `${leaf.width}px`,
          height: `${leaf.height}px`,
          background: leaf.bg,
          animationName: leaf.animation,
          animationDuration: leaf.duration,
          animationDelay: leaf.delay,
          animationTimingFunction: 'linear',
          animationIterationCount: 'infinite',
        }}
      />
    ))}
  </div>
)

export const ExpoHomeScreen: React.FC<ExpoHomeScreenProps> = ({ onStartDemo }) => {
  const locale = useSettingsStore((s) => s.locale)
  const setLocale = useSettingsStore((s) => s.setLocale)

  const [showAbout, setShowAbout] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showTeaser, setShowTeaser] = useState(false)
  const [showCatalogModal, setShowCatalogModal] = useState(false)
  const [catalogInitialTab, setCatalogInitialTab] = useState<TabType>('CATALOG')

  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [isDialogueVisible, setIsDialogueVisible] = useState(false)
  const [customDialogue, setCustomDialogue] = useState<{ text: string; translation?: string; pose: AnnaPose } | null>(null)
  const [prevMascotSrc, setPrevMascotSrc] = useState<string>(ANNA_SPRITES.default)
  const mascotControls = useAnimationControls()

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clickCountRef = useRef(0)
  const lastClickTimeRef = useRef(0)
  const isAnnoyedRef = useRef(false)

  const annaDialogues = useMemo(() => getAnnaDialogues(locale), [locale])
  const annaAnnoyedLines = useMemo(() => getAnnaAnnoyedLines(locale), [locale])

  const handleToggleLocale = async (next: 'id' | 'en') => {
    if (locale === next) return
    soundManager.playSfx('click')
    if (next === 'en') {
      await Promise.all([preloadLocaleBundle('en'), preloadStoryLocale('en')])
    }
    setActiveLocale(next)
    setLocale(next)
  }

  const scheduleNextIdleDialogue = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    idleTimerRef.current = setTimeout(() => {
      setCustomDialogue(null)
      setDialogueIndex((prev) => (prev + 1) % annaDialogues.length)
      setIsDialogueVisible(true)
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
      hideTimerRef.current = setTimeout(() => {
        setIsDialogueVisible(false)
        scheduleNextIdleDialogue()
      }, 5500)
    }, 24000)
  }, [annaDialogues.length])

  useEffect(() => {
    const hour = new Date().getHours()
    const initialGreeting = getAnnaInitialGreeting(locale, false, 1, hour)
    Object.values(ANNA_SPRITES).forEach((src) => {
      if (src) {
        const img = new Image()
        img.src = src
      }
    })
    if (initialGreeting) {
      setCustomDialogue({
        text: initialGreeting.text,
        translation: initialGreeting.translation,
        pose: initialGreeting.pose,
      })
    }
    const welcomeTimer = setTimeout(() => {
      setIsDialogueVisible(true)
      hideTimerRef.current = setTimeout(() => {
        setIsDialogueVisible(false)
        scheduleNextIdleDialogue()
      }, 5500)
    }, 1200)
    return () => {
      clearTimeout(welcomeTimer)
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    }
  }, [locale, scheduleNextIdleDialogue])

  const handleMascotClick = () => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    soundManager.playCue('reaction')

    const now = Date.now()
    const isRapid = now - lastClickTimeRef.current < 900
    lastClickTimeRef.current = now
    clickCountRef.current = isRapid || isAnnoyedRef.current ? clickCountRef.current + 1 : 1

    if (clickCountRef.current >= 3) {
      isAnnoyedRef.current = true
      const maxIdx = annaAnnoyedLines.length - 1
      const idx = clickCountRef.current - 3
      const picked = annaAnnoyedLines[Math.min(idx, maxIdx)]
      if (idx < maxIdx) {
        mascotControls.stop()
        mascotControls.start({
          x: [-6, 6, -4, 4, -2, 2, 0],
          scale: [1, 0.97, 1.02, 0.99, 1],
          y: [0, 4, -6, 2, 0],
          transition: { duration: 0.32, ease: 'easeOut' },
        })
      }
      setCustomDialogue({ text: picked.text, translation: picked.translation, pose: picked.pose })
      setIsDialogueVisible(true)
      hideTimerRef.current = setTimeout(() => {
        setIsDialogueVisible(false)
        isAnnoyedRef.current = false
        clickCountRef.current = 0
        scheduleNextIdleDialogue()
      }, 5500)
      return
    }

    mascotControls.stop()
    mascotControls.start({
      scale: [1, 0.968, 1.018, 0.995, 1],
      y: [0, 4, -9, 2, 0],
      transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
    })
    setCustomDialogue(null)
    setDialogueIndex((prev) => (prev + 1) % annaDialogues.length)
    setIsDialogueVisible(true)
    hideTimerRef.current = setTimeout(() => {
      setIsDialogueVisible(false)
      scheduleNextIdleDialogue()
    }, 6000)
  }

  const currentDialogue = customDialogue
    ? { id: 'custom', ...customDialogue }
    : annaDialogues[dialogueIndex % annaDialogues.length] || annaDialogues[0]
  const activePose: AnnaPose = isDialogueVisible ? currentDialogue?.pose || 'default' : 'default'
  const mascotImageSrc = ANNA_SPRITES[activePose] || ANNA_SPRITES.default

  useEffect(() => {
    if (!mascotImageSrc) return
    const img = new Image()
    img.src = mascotImageSrc
    img.onload = () => setPrevMascotSrc(mascotImageSrc)
  }, [mascotImageSrc])

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#1A0F0A]">
      <CrystalBackdrop src="/assets/bg/bg_main_menu.webp" />
      <CampusFallingLeaves />

      {/* Mascot Anna (sama persis dengan MainMenuScreen game utama) */}
      <div className="absolute bottom-[-120%] left-[-310px] h-[220%] z-20 pointer-events-none flex items-end select-none">
        <div className="relative h-full flex items-end mascot-floating">
          <motion.div
            animate={mascotControls}
            style={{ transformOrigin: 'bottom center' }}
            className="relative h-full flex items-end"
          >
            {prevMascotSrc && prevMascotSrc !== mascotImageSrc && (
              <img
                src={prevMascotSrc}
                alt=""
                className="h-full object-contain pointer-events-none select-none absolute inset-0 z-0"
              />
            )}
            <img
              src={mascotImageSrc}
              alt="Duta Kampus Anna"
              className="h-full object-contain pointer-events-none select-none relative z-10"
              onLoad={() => setPrevMascotSrc(mascotImageSrc)}
            />
          </motion.div>
        </div>
      </div>

      {/* Area Klik Anna */}
      <div
        onClick={handleMascotClick}
        className="absolute left-0 top-[70px] w-[530px] bottom-[85px] z-25 cursor-pointer pointer-events-auto select-none"
        title="Klik Anna untuk berinteraksi"
      />

      {/* Bubble Dialog Anna */}
      <AnimatePresence>
        {isDialogueVisible && currentDialogue && (
          <motion.div
            key={currentDialogue.id}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="absolute left-[690px] top-[180px] z-30 pointer-events-none w-[420px] select-none"
          >
            <div className="relative">
              <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#D4C3A3] rounded-2xl -z-10" />
              <div className="absolute top-7 -left-2 w-4 h-4 bg-[#FAF6EE] border-l-2 border-b-2 border-[#8C6D53] rotate-45 z-10" />
              <div className="relative rounded-2xl bg-[#FAF6EE] border-2 border-[#8C6D53] p-4.5 px-5 shadow-md">
                <p className="font-black text-base text-[#3D2614] leading-snug">
                  {currentDialogue.text}
                </p>
                {currentDialogue.translation && (
                  <p className="text-sm font-semibold text-[#7A583A] mt-2 italic leading-relaxed pt-2 border-t border-dashed border-[#D4C3A3]">
                    {currentDialogue.translation}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pojok Kiri Atas: Badge Expo + Toggle Bahasa (Tanpa Warta) */}
      <div className="absolute left-8 top-7 z-30 pointer-events-auto flex items-center gap-3">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3D2614] text-[#FAF6EE] border-2 border-[#241711] shadow-sm">
          <Sparkles size={15} className="text-[#F0E714]" />
          <span className="text-xs font-black uppercase tracking-wider">
            {t('expo.badge', undefined, locale)}
          </span>
        </div>

        <div className="inline-flex rounded-xl border-2 border-[#3D2614] bg-[#FAF6EE] overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => void handleToggleLocale('id')}
            className={`px-3.5 py-2 text-xs font-black cursor-pointer transition-colors ${
              locale === 'id' ? 'bg-[#3D2614] text-[#FAF6EE]' : 'text-[#3D2614] hover:bg-[#EADBCE]'
            }`}
          >
            ID
          </button>
          <button
            type="button"
            onClick={() => void handleToggleLocale('en')}
            className={`px-3.5 py-2 text-xs font-black cursor-pointer transition-colors ${
              locale === 'en' ? 'bg-[#3D2614] text-[#FAF6EE]' : 'text-[#3D2614] hover:bg-[#EADBCE]'
            }`}
          >
            EN
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            soundManager.playSfx('click')
            setShowTeaser(true)
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-[#FAF6EE] border-2 border-[#3D2614] text-xs font-black uppercase tracking-wider shadow-sm cursor-pointer transition-colors"
        >
          <Film size={15} />
          <span>{locale === 'en' ? 'TEASER' : 'TEASER VIDEO'}</span>
        </button>

        <OfflineDownloadButton />
      </div>

      {/* Kolom Kanan: Logo + CTA Demo + Galeri (View Only) + Pengaturan + Tentang */}
      <div className="absolute right-12 top-0 bottom-0 z-30 flex flex-col justify-center items-end pointer-events-auto">
        <div className="relative z-20 flex flex-col gap-4 w-[740px] max-w-[95%] select-none">
          {/* Game Logo */}
          <div className="flex justify-center items-center pb-2 select-none pointer-events-none logo-floating">
            <img
              src="/assets/logo/logo_jadwalin.webp"
              alt="Jadwal-In! Logo"
              decoding="async"
              className="w-[720px] max-w-full drop-shadow-[0_12px_28px_rgba(26,15,10,0.7)] object-contain"
            />
          </div>

          {/* CTA Utama: Mainkan Demo Sekarang! */}
          <motion.div
            whileHover={{ y: -3, scale: 1.01 }}
            whileTap={{ scale: 0.98, y: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            className="relative group w-full select-none"
          >
            <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#26150B] rounded-2xl -z-10 group-hover:translate-x-2 group-hover:translate-y-2 transition-transform duration-150" />
            <BookmarkRibbon className="absolute -top-2 right-44 z-20" color="#D4AF37" />
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click')
                onStartDemo()
              }}
              className="relative text-left select-none cursor-pointer focus:outline-none block overflow-hidden rounded-2xl bg-[#3D2614] hover:bg-[#4F321B] border-2 border-[#8C6D53] hover:border-[#D4AF37] p-4.5 px-5 transition-all duration-150 shadow-md hover:shadow-lg flat-sheen w-full h-[120px]"
            >
              <CornerBrass position="tl" />
              <CornerBrass position="tr" />
              <CornerBrass position="bl" />
              <CornerBrass position="br" />
              <div className="absolute inset-1.5 border border-dashed border-[#8C6D53]/60 rounded-xl pointer-events-none" />
              <div className="flex items-center justify-between h-full pl-2 pr-1 relative z-10 gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <BinderPunchHoles count={3} className="border-r border-dashed border-[#8C6D53]/60" />
                  <div className="flex flex-col justify-center min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="px-2 py-0.5 rounded text-xs font-black uppercase tracking-wider bg-[#B45309] text-[#FAF6EE] border border-[#D4AF37]/50">
                        {locale === 'en' ? 'BOOTH DEMO · 2 DAYS' : 'DEMO BOOTH · 2 HARI'}
                      </span>
                    </div>
                    <h3 className="font-black text-2xl text-[#FAF6EE] tracking-wide leading-tight group-hover:text-white transition-colors truncate">
                      {locale === 'en' ? 'PLAY DEMO NOW!' : 'MAINKAN DEMO SEKARANG!'}
                    </h3>
                    <p className="text-sm text-[#D4C3A3] font-bold mt-1 truncate">
                      {locale === 'en'
                        ? 'Pick a student & complete 3 short tasks'
                        : 'Pilih Mahasiswa & Coba 3 Tugas di Meja Belajar'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-[#FAF6EE] font-black text-base uppercase tracking-wider shadow-sm transition-transform group-hover:scale-105 shrink-0 border border-[#D4AF37]/40">
                  <Play size={18} fill="currentColor" />
                  <span>{locale === 'en' ? 'START' : 'MULAI'}</span>
                </div>
              </div>
            </button>
          </motion.div>

          {/* Baris 2: Galeri Permainan (View-Only, Ending 10/10) & Pengaturan */}
          <div className="grid grid-cols-2 gap-4">
            <MenuActionButton
              tabLabel={t('mainMenu.galleryTab', undefined, locale)}
              tabColor="#B45309"
              baseRotation={-0.6}
              title={t('mainMenu.galleryTitle', undefined, locale)}
              subtitle={locale === 'en' ? 'View-Only · All 10 Endings Open' : 'Teknik, Istirahat & 10 Ending'}
              icon={<Layers size={24} className="text-[#8B5235]" />}
              iconContainerStyle="bg-[#FEF3C7] border-[#FDE68A]"
              cardBg="bg-[#F5EFE6]"
              hoverBorder="hover:border-[#8B5235]"
              accessory="ribbon"
              onClick={() => {
                setCatalogInitialTab('CATALOG')
                setShowCatalogModal(true)
              }}
            />

            <MenuActionButton
              tabLabel={t('mainMenu.settingsTab', undefined, locale)}
              tabColor="#7C3AED"
              baseRotation={0.6}
              title={t('mainMenu.settingsTitle', undefined, locale)}
              subtitle={t('mainMenu.settingsSub', undefined, locale)}
              icon={<Settings size={24} className="text-[#6B21A8]" />}
              iconContainerStyle="bg-[#F3E8FF] border-[#E9D5FF]"
              cardBg="bg-[#FAF6EE]"
              hoverBorder="hover:border-[#6B21A8]"
              onClick={() => setShowSettings(true)}
            />
          </div>

          {/* Baris 3: Tentang Jadwal-In! & Link Versi Penuh */}
          <div className="grid grid-cols-2 gap-4">
            <MenuActionButton
              tabLabel={locale === 'en' ? 'EXPO INFO' : 'INFO EXPO'}
              tabColor="#2563EB"
              baseRotation={-0.4}
              title={t('expo.about.title', undefined, locale)}
              subtitle={locale === 'en' ? 'Educational purpose & QR code' : 'Tujuan edukasi, tim & QR'}
              icon={<Info size={24} className="text-[#1D4ED8]" />}
              iconContainerStyle="bg-[#DBEAFE] border-[#BFDBFE]"
              cardBg="bg-[#FAF6EE]"
              hoverBorder="hover:border-[#1D4ED8]"
              accessory="paperclip"
              onClick={() => setShowAbout(true)}
            />

            <MenuActionButton
              tabLabel={locale === 'en' ? 'FULL GAME' : 'VERSI PENUH'}
              tabColor="#2D6A4F"
              baseRotation={0.4}
              title="jadwalin.xyz"
              subtitle={locale === 'en' ? '18 characters · 16 cycles · 10 endings' : '18 karakter · 16 siklus · 10 ending'}
              icon={<ExternalLink size={22} className="text-[#2D6A4F]" />}
              iconContainerStyle="bg-[#E8F5E9] border-[#C8E6C9]"
              cardBg="bg-[#FAF6EE]"
              hoverBorder="hover:border-[#2D6A4F]"
              onClick={() => window.open(EXPO_MAIN_GAME_URL, '_blank', 'noopener,noreferrer')}
            />
          </div>

          {/* Banner Bawah */}
          <div className="flex justify-center items-center pt-2">
            <div className="relative">
              <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#D4C3A3] rounded-xl -z-10" />
              <div className="relative flex items-center gap-3.5 px-8 py-2.5 rounded-xl bg-[#FAF6EE] border-2 border-[#D4C3A3] shadow-xs select-none">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]" />
                <span className="text-sm font-black tracking-widest text-[#3D2614] uppercase">
                  {locale === 'en' ? '2 DAYS · 3 TASKS · 3–5 MINUTES!' : '2 HARI · 3 TUGAS · 3–5 MENIT!'}
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pojok Bawah Kiri: Versi Expo */}
      <div className="absolute left-8 bottom-6 z-30 pointer-events-none select-none">
        <span className="text-sm font-black tracking-wide text-[#FAF6EE]/90 drop-shadow-[0_2px_4px_rgba(26,15,10,0.95)]">
          expo: v1.0.0-expo
        </span>
      </div>

      {/* Pojok Bawah Kanan: Ending Terbuka 10 / 10 (View-Only) */}
      <div className="absolute right-12 bottom-6 z-30 pointer-events-auto group">
        <div className="absolute inset-0 translate-x-1 translate-y-1 bg-[#D4C3A3] rounded-xl -z-10 group-hover:translate-x-1.5 group-hover:translate-y-1.5 transition-transform" />
        <button
          type="button"
          onClick={() => {
            soundManager.playSfx('click')
            setCatalogInitialTab('ENDING_CATALOG')
            setShowCatalogModal(true)
          }}
          className="relative flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#FAF6EE] hover:bg-[#F5EFE6] border-2 border-[#D4C3A3] hover:border-[#8C6D53] text-xs text-[#5C3D28] font-bold cursor-pointer transition-all shadow-xs flat-sheen"
          title={locale === 'en' ? 'Open all 10 Endings Encyclopedia' : 'Buka Ensiklopedia 10 Ending Mahasiswa'}
        >
          <Trophy size={16} className="text-[#B45309]" />
          <span>{t('mainMenu.galleryUnlocked', undefined, locale)}</span>
          <span className="text-xs font-black text-[#3D2614] bg-[#EADBCE] px-2 py-0.5 rounded border border-[#CBB59D]">
            10 / 10
          </span>
        </button>
      </div>

      {/* Modals */}
      <DeckViewerModal
        isOpen={showCatalogModal}
        onClose={() => setShowCatalogModal(false)}
        deck={[]}
        drawPile={[]}
        hand={[]}
        discardPile={[]}
        exhaustPile={[]}
        initialTab={catalogInitialTab}
        allowRealWorldCatalog={true}
        unlockAllEndings={true}
        locale={locale}
      />
      <AboutJadwalInModal isOpen={showAbout} onClose={() => setShowAbout(false)} />
      <TeaserVideoModal isOpen={showTeaser} onClose={() => setShowTeaser(false)} />
      {showSettings && <AudioSettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  )
}
