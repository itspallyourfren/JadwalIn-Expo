// src/components/OfflineDownloadButton.tsx — 1-click Full Offline Cache & PWA Install button
import React, { useEffect, useState } from 'react'
import { Download, CheckCircle2, Loader2, Smartphone } from 'lucide-react'
import { soundManager } from './AudioPlayer'
import { useSettingsStore } from '../store/useSettingsStore'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const OFFLINE_READY_KEY = 'jadwalin-expo-offline-ready-v1'

export const OfflineDownloadButton: React.FC = () => {
  const locale = useSettingsStore((s) => s.locale)
  const isEn = locale === 'en'

  const [status, setStatus] = useState<'idle' | 'downloading' | 'ready' | 'error'>(() => {
    try {
      return localStorage.getItem(OFFLINE_READY_KEY) === 'true' ? 'ready' : 'idle'
    } catch {
      return 'idle'
    }
  })
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)

    if ('serviceWorker' in navigator) {
      const onSwMessage = (event: MessageEvent) => {
        const msg = event.data
        if (!msg || typeof msg !== 'object') return
        if (msg.type === 'CACHE_PROGRESS') {
          setStatus('downloading')
          setProgress({ done: msg.done ?? 0, total: msg.total ?? 0 })
        } else if (msg.type === 'CACHE_COMPLETE') {
          setStatus('ready')
          setProgress({ done: msg.total ?? 0, total: msg.total ?? 0 })
          setErrorMsg(null)
          try {
            localStorage.setItem(OFFLINE_READY_KEY, 'true')
          } catch {
            // ignore storage errors
          }
        } else if (msg.type === 'CACHE_ERROR') {
          setStatus('error')
          setErrorMsg(msg.error || 'Gagal mengunduh aset')
        }
      }
      navigator.serviceWorker.addEventListener('message', onSwMessage)
      return () => {
        window.removeEventListener('beforeinstallprompt', onBeforeInstall)
        navigator.serviceWorker.removeEventListener('message', onSwMessage)
      }
    }

    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  }, [])

  const handleDownloadOffline = async () => {
    soundManager.playSfx('click')
    setErrorMsg(null)

    if (!('serviceWorker' in navigator)) {
      setStatus('error')
      setErrorMsg(isEn ? 'Browser does not support offline mode' : 'Browser tidak mendukung mode offline')
      return
    }

    setStatus('downloading')
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
      await navigator.serviceWorker.ready
      const worker = reg.active || reg.waiting || reg.installing || navigator.serviceWorker.controller
      if (!worker) {
        throw new Error(isEn ? 'Service worker not ready yet, try again' : 'Service worker belum siap, klik lagi')
      }
      worker.postMessage({ type: 'CACHE_ALL' })
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memulai unduhan')
    }
  }

  const handleInstallPwa = async () => {
    if (!installPrompt) return
    soundManager.playSfx('click')
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => void handleDownloadOffline()}
        disabled={status === 'downloading'}
        title={
          errorMsg ||
          (status === 'ready'
            ? isEn
              ? 'All assets & teaser cached for offline play! Click to refresh.'
              : 'Semua aset & video teaser tersimpan offline! Klik untuk perbarui.'
            : isEn
            ? 'Download all game assets & teaser video for full offline play'
            : 'Unduh semua aset game & video teaser agar bisa dimainkan 100% offline')
        }
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border-2 text-xs font-black uppercase tracking-wider shadow-sm transition-colors cursor-pointer disabled:cursor-wait ${
          status === 'ready'
            ? 'bg-[#DCFCE7] border-[#15803D] text-[#166534] hover:bg-[#BBF7D0]'
            : status === 'error'
            ? 'bg-[#FEE2E2] border-[#991B1B] text-[#991B1B]'
            : 'bg-[#FAF6EE] border-[#3D2614] text-[#3D2614] hover:bg-[#EADBCE]'
        }`}
      >
        {status === 'downloading' ? (
          <>
            <Loader2 size={14} className="animate-spin text-[#B45309]" />
            <span>{pct > 0 ? `${pct}%` : isEn ? 'SAVING...' : 'UNDUH...'}</span>
          </>
        ) : status === 'ready' ? (
          <>
            <CheckCircle2 size={14} className="text-[#15803D]" />
            <span>{isEn ? 'OFFLINE READY' : 'SIAP OFFLINE'}</span>
          </>
        ) : (
          <>
            <Download size={14} className="text-[#B45309]" />
            <span>{isEn ? 'SAVE OFFLINE' : 'UNDUH OFFLINE'}</span>
          </>
        )}
      </button>

      {installPrompt && (
        <button
          type="button"
          onClick={() => void handleInstallPwa()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] border-2 border-[#D4AF37] text-[#F0E714] text-xs font-black uppercase tracking-wider shadow-sm cursor-pointer transition-colors"
        >
          <Smartphone size={14} />
          <span>{isEn ? 'INSTALL' : 'INSTALL APP'}</span>
        </button>
      )}
    </div>
  )
}
