import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { getActiveLocale, t } from '../engine/i18n'

declare const __APP_VERSION__: string | undefined

interface InitialPreloaderProps {
  onComplete: () => void
  freeze?: boolean
}

const CRITICAL_ASSETS = [
  '/assets/bg/bg_main_menu.webp',
  '/assets/bg/tabletop_game.webp',
  '/assets/logo/logo_jadwalin.webp',
  '/assets/char/mascot_anna.webp',
]

export function InitialPreloader({ onComplete, freeze = false }: InitialPreloaderProps) {
  const locale = getActiveLocale()
  const appVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.6.0'

  const getStepKey = (step: number) =>
    step < 40 ? 'preloader.step1' : step < 80 ? 'preloader.step2' : 'preloader.step3'

  const [progress, setProgress] = useState(freeze ? 68 : 0)
  const [statusKey, setStatusKey] = useState(getStepKey(freeze ? 68 : 0))
  const lastPctRef = useRef(freeze ? 68 : 0)
  const lastStepKeyRef = useRef(getStepKey(freeze ? 68 : 0))

  useEffect(() => {
    // 1. Kick off parallel network asset pre-warming for primary menu essentials only
    for (const src of CRITICAL_ASSETS) {
      const img = new Image()
      img.src = src
    }

    if (freeze) return

    // 2. Snappy progress animation (~450ms for swift mobile launch)
    const startTime = performance.now()
    const duration = 450 // 0.45 seconds (snappy loading)

    let frameId: number

    const tick = (currentTime: number) => {
      const elapsed = currentTime - startTime
      const ratio = Math.min(1, elapsed / duration)
      // Ease-out cubic curve for natural snappy loading feel
      const eased = 1 - Math.pow(1 - ratio, 3)
      const currentPct = Math.floor(eased * 100)

      if (currentPct !== lastPctRef.current) {
        lastPctRef.current = currentPct
        setProgress(currentPct)
      }
      const nextStepKey = getStepKey(currentPct)
      if (nextStepKey !== lastStepKeyRef.current) {
        lastStepKeyRef.current = nextStepKey
        setStatusKey(nextStepKey)
      }

      if (ratio < 1) {
        frameId = requestAnimationFrame(tick)
      } else {
        // Complete loading: write session flag & fire callback after short breath
        try {
          sessionStorage.setItem('jadwalin_initial_loaded', '1')
        } catch {
          // ignore private browsing error
        }
        setTimeout(() => {
          onComplete()
        }, 120)
      }
    }

    frameId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frameId)
    }
  }, [freeze, onComplete])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#2A1810] overflow-hidden select-none"
    >
      {/* Main Center Card */}
      <div className="relative z-10 flex flex-col items-center max-w-xl w-full px-8">
        {/* Mascot & Logo */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="flex flex-col items-center mb-8"
        >
          <div className="relative mb-3">
            <img
              src="/assets/char/mascot_anna.webp"
              alt="Mascot Jadwal-In!"
              decoding="async"
              className="relative w-28 h-28 object-contain"
            />
          </div>

          <img
            src="/assets/logo/logo_jadwalin.webp"
            alt="Logo Jadwal-In!"
            decoding="async"
            className="w-56 h-auto object-contain"
          />
        </motion.div>

        {/* Flat Paper Progress Card */}
        <div className="w-full bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-6 flex flex-col gap-4 shadow-md">
          {/* Status Label & Percentage */}
          <div className="flex items-center justify-between text-xs font-bold tracking-wider">
            <span className="text-[#5C3D28] flex items-center gap-2 font-black">
              <span className="inline-block w-2 h-2 rounded-full bg-[#2D6A4F]" />
              {t(statusKey, undefined, locale)}
            </span>
            <span className="text-[#3D2614] font-black text-sm tracking-widest font-mono">
              {progress}%
            </span>
          </div>

          {/* Progress Bar Track */}
          <div className="relative w-full h-3 bg-[#EADBCE] rounded-full overflow-hidden border border-[#D4C3A3]">
            <motion.div
              className="h-full rounded-full bg-[#3D2614]"
              style={{ width: `${progress}%` }}
              transition={{ ease: 'linear', duration: 0.05 }}
            />
          </div>

          {/* Subtitle / Tip */}
          <div className="flex items-center justify-between text-xs text-[#8C6D53] pt-2 border-t-2 border-[#EADBCE] font-semibold">
            <span>{t('preloader.subtitle', undefined, locale)}</span>
            <span>{t('preloader.loadingAssets', { version: appVersion }, locale)}</span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
