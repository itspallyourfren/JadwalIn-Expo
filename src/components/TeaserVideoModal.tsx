// src/components/TeaserVideoModal.tsx — Non-autoplay, loopable, fullscreen-capable teaser player
import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { X, Repeat, Maximize2, Film } from 'lucide-react'
import { ModalBackdrop } from './ModalBackdrop'
import { modalVariants } from './motion'
import { soundManager } from './AudioPlayer'
import { useSettingsStore } from '../store/useSettingsStore'

export interface TeaserVideoModalProps {
  isOpen: boolean
  onClose: () => void
}

const TEASER_VIDEO_SRC = '/assets/video/teaser-16x9.mp4'

export const TeaserVideoModal: React.FC<TeaserVideoModalProps> = ({ isOpen, onClose }) => {
  const locale = useSettingsStore((s) => s.locale)
  const isMutedGlobal = useSettingsStore((s) => s.isMuted)
  const toggleMuteGlobal = useSettingsStore((s) => s.toggleMute)
  const isEn = locale === 'en'

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const wasMutedRef = useRef<boolean | null>(null)
  const [isLoop, setIsLoop] = useState(true)

  // Temporarily mute game BGM while teaser modal is open so audio never clashes
  useEffect(() => {
    if (!isOpen) return
    if (wasMutedRef.current === null) {
      wasMutedRef.current = isMutedGlobal
      if (!isMutedGlobal) toggleMuteGlobal()
    }
    return () => {
      if (wasMutedRef.current !== null) {
        const wasMuted = wasMutedRef.current
        wasMutedRef.current = null
        if (!wasMuted && useSettingsStore.getState().isMuted) toggleMuteGlobal()
      }
    }
    // Intentionally react only to open/close transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleFullscreen = () => {
    const el = videoRef.current
    if (!el) return
    if (document.fullscreenElement) {
      void document.exitFullscreen?.()
    } else if (el.requestFullscreen) {
      void el.requestFullscreen()
    } else if ('webkitEnterFullscreen' in el && typeof (el as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen === 'function') {
      ;(el as HTMLVideoElement & { webkitEnterFullscreen: () => void }).webkitEnterFullscreen()
    }
  }

  return (
    <ModalBackdrop onClose={onClose} zIndex="z-[120]">
      <motion.div
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isEn ? 'Teaser Video' : 'Video Teaser'}
        className="w-[1160px] max-w-[94%] bg-[#FAF6EE] border-2 border-[#3D2614] rounded-2xl shadow-2xl overflow-hidden text-[#3D2614] select-none"
      >
        {/* Header */}
        <div className="bg-[#3D2614] text-[#FAF6EE] px-6 py-4 flex items-center justify-between border-b-2 border-[#241711]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#B45309] border border-[#D4AF37] flex items-center justify-center">
              <Film size={20} />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-wide leading-tight">
                {isEn ? 'Jadwal-In! Teaser Video' : 'Video Teaser Jadwal-In!'}
              </h2>
              <p className="text-xs font-semibold text-[#EADBCE]">
                {isEn
                  ? '45s · Offline-ready · Audio on by default'
                  : '45 detik · Bisa diputar offline · Audio default aktif'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click')
                setIsLoop((prev) => !prev)
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-black uppercase tracking-wider cursor-pointer transition-colors ${
                isLoop
                  ? 'bg-[#16A34A] border-[#15803D] text-white'
                  : 'bg-[#5C3D24] border-[#D4C3A3] text-[#EADBCE] hover:bg-[#7A583A]'
              }`}
            >
              <Repeat size={14} />
              <span>{isLoop ? (isEn ? 'Loop: ON' : 'Loop: AKTIF') : (isEn ? 'Loop: OFF' : 'Loop: MATI')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click')
                handleFullscreen()
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B45309] hover:bg-[#92400E] border border-[#D4AF37] text-[#FAF6EE] text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
            >
              <Maximize2 size={14} />
              <span>{isEn ? 'Fullscreen' : 'Layar Penuh'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playCue('close')
                onClose()
              }}
              aria-label={isEn ? 'Close video' : 'Tutup video'}
              className="w-10 h-10 rounded-xl bg-[#5C3D24] hover:bg-[#7A583A] border border-[#D4C3A3] flex items-center justify-center text-[#FAF6EE] cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Video Container (NO autoplay, default audio unmuted, native controls + loop) */}
        <div className="bg-[#1A0F0A] p-4 flex items-center justify-center">
          <video
            ref={videoRef}
            src={TEASER_VIDEO_SRC}
            poster="/assets/og-image.jpg"
            controls
            playsInline
            loop={isLoop}
            preload="metadata"
            className="w-full max-h-[68vh] rounded-xl bg-black border border-[#5C3D24]"
          />
        </div>
      </motion.div>
    </ModalBackdrop>
  )
}
