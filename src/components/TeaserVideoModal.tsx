// src/components/TeaserVideoModal.tsx — Non-autoplay, loopable, independent fullscreen teaser player
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Repeat, Maximize2, Minimize2, Film } from 'lucide-react'
import { soundManager } from './AudioPlayer'
import { useSettingsStore } from '../store/useSettingsStore'
import {
  addFullscreenChangeListener,
  exitFullscreenIfTarget,
  getFullscreenElement,
  resolveVideoFullscreenAction,
} from '../engine/fullscreen'

export interface TeaserVideoModalProps {
  isOpen: boolean
  onClose: () => void
}

const TEASER_VIDEO_SRC = '/assets/video/teaser-16x9.mp4'

type WebkitVideoElement = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void
  webkitRequestFullscreen?: () => Promise<void> | void
}

export const TeaserVideoModal: React.FC<TeaserVideoModalProps> = ({ isOpen, onClose }) => {
  const locale = useSettingsStore((s) => s.locale)
  const isMutedGlobal = useSettingsStore((s) => s.isMuted)
  const toggleMuteGlobal = useSettingsStore((s) => s.toggleMute)
  const isEn = locale === 'en'

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const wasMutedRef = useRef<boolean | null>(null)
  const [isLoop, setIsLoop] = useState(true)
  const [isOverlayFullscreen, setIsOverlayFullscreen] = useState(false)
  const [isNativeVideoFullscreen, setIsNativeVideoFullscreen] = useState(false)

  const isVideoFullscreen = isOverlayFullscreen || isNativeVideoFullscreen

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

  // Sync native video fullscreen state & clean up only if the video itself is fullscreen on close
  useEffect(() => {
    if (!isOpen) {
      setIsOverlayFullscreen(false)
      setIsNativeVideoFullscreen(false)
      return
    }
    const videoEl = videoRef.current
    const syncNative = () => {
      setIsNativeVideoFullscreen(Boolean(videoEl && getFullscreenElement() === videoEl))
    }
    syncNative()
    const unsubscribe = addFullscreenChangeListener(syncNative)
    return () => {
      unsubscribe()
      void exitFullscreenIfTarget(videoEl)
    }
  }, [isOpen])

  const handleClose = useCallback(() => {
    setIsOverlayFullscreen(false)
    void exitFullscreenIfTarget(videoRef.current)
    onClose()
  }, [onClose])

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (isOverlayFullscreen) {
        e.preventDefault()
        e.stopPropagation()
        setIsOverlayFullscreen(false)
        return
      }
      handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, isOverlayFullscreen, handleClose])

  if (!isOpen || typeof document === 'undefined') return null

  const handleFullscreen = () => {
    const el = videoRef.current as WebkitVideoElement | null
    if (!el) return

    const action = resolveVideoFullscreenAction({
      isOverlayFullscreen,
      videoElement: el,
      activeFullscreenElement: getFullscreenElement(),
    })

    if (action === 'exit-overlay') {
      setIsOverlayFullscreen(false)
      return
    }
    if (action === 'enter-overlay') {
      setIsOverlayFullscreen(true)
      return
    }
    if (action === 'exit-native') {
      void exitFullscreenIfTarget(el)
      return
    }

    // Game is not fullscreen: enter native fullscreen on the <video> element only.
    // Fallback to the independent viewport overlay if the browser rejects/lacks support.
    if (el.requestFullscreen) {
      void el.requestFullscreen().catch(() => setIsOverlayFullscreen(true))
    } else if (el.webkitRequestFullscreen) {
      void Promise.resolve(el.webkitRequestFullscreen()).catch(() => setIsOverlayFullscreen(true))
    } else if (typeof el.webkitEnterFullscreen === 'function') {
      el.webkitEnterFullscreen()
    } else {
      setIsOverlayFullscreen(true)
    }
  }

  const fullscreenLabel = isVideoFullscreen
    ? (isEn ? 'Exit Fullscreen' : 'Keluar Layar Penuh')
    : (isEn ? 'Fullscreen' : 'Layar Penuh')

  // Rendered via portal to document.body without any parent transform so toggling
  // overlay fullscreen fills the entire monitor edge-to-edge without remounting <video>.
  return createPortal(
    <div
      className={
        isOverlayFullscreen
          ? 'fixed inset-0 z-[10000] bg-black flex flex-col select-none pointer-events-auto'
          : 'fixed inset-0 z-[1000] flex items-center justify-center p-6 select-none pointer-events-auto'
      }
      style={isOverlayFullscreen ? undefined : { background: 'rgba(36, 23, 17, 0.78)' }}
      onClick={(e) => {
        if (!isOverlayFullscreen && e.target === e.currentTarget) handleClose()
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isEn ? 'Teaser Video' : 'Video Teaser'}
        className={
          isOverlayFullscreen
            ? 'w-full h-full relative bg-black flex items-center justify-center overflow-hidden'
            : 'w-[clamp(560px,64vw,1160px)] max-w-[94vw] bg-[#FAF6EE] border-2 border-[#3D2614] rounded-2xl shadow-2xl overflow-hidden text-[#3D2614] select-none'
        }
      >
        {/* Header (Modal) or Compact Floating Top-Right Bar (Independent Overlay Fullscreen) */}
        {isOverlayFullscreen ? (
          <div className="fixed top-4 right-4 z-[10001] flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click')
                setIsLoop((prev) => !prev)
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-black uppercase tracking-wider cursor-pointer transition-colors shadow-lg ${
                isLoop
                  ? 'bg-[#16A34A] border-[#15803D] text-white'
                  : 'bg-[#3D2614] border-[#D4C3A3] text-[#FAF6EE] hover:bg-[#5C3D24]'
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B45309] hover:bg-[#92400E] border border-[#D4AF37] text-[#FAF6EE] text-xs font-black uppercase tracking-wider cursor-pointer transition-colors shadow-lg"
            >
              <Minimize2 size={14} />
              <span>{fullscreenLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playCue('close')
                handleClose()
              }}
              aria-label={isEn ? 'Close video' : 'Tutup video'}
              className="w-9 h-9 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] border border-[#D4C3A3] flex items-center justify-center text-[#FAF6EE] cursor-pointer shadow-lg"
            >
              <X size={18} />
            </button>
          </div>
        ) : (
          <div className="bg-[#3D2614] text-[#FAF6EE] px-6 py-4 flex items-center justify-between border-b-2 border-[#241711]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#B45309] border border-[#D4AF37] flex items-center justify-center shrink-0">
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
                {isVideoFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                <span>{fullscreenLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundManager.playCue('close')
                  handleClose()
                }}
                aria-label={isEn ? 'Close video' : 'Tutup video'}
                className="w-10 h-10 rounded-xl bg-[#5C3D24] hover:bg-[#7A583A] border border-[#D4C3A3] flex items-center justify-center text-[#FAF6EE] cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
          </div>
        )}

        {/* Video Container (single stable node: never remounts when toggling fullscreen) */}
        <div
          className={
            isOverlayFullscreen
              ? 'w-full h-full bg-black flex items-center justify-center'
              : 'bg-[#1A0F0A] p-4 flex items-center justify-center'
          }
        >
          <video
            ref={videoRef}
            src={TEASER_VIDEO_SRC}
            poster="/assets/og-image.jpg"
            controls
            controlsList="nofullscreen"
            playsInline
            loop={isLoop}
            preload="metadata"
            onDoubleClick={(e) => {
              e.preventDefault()
              handleFullscreen()
            }}
            className={
              isOverlayFullscreen
                ? 'w-full h-full object-contain bg-black'
                : 'w-full max-h-[68vh] rounded-xl bg-black border border-[#5C3D24]'
            }
          />
        </div>
      </div>
    </div>,
    document.body
  )
}
