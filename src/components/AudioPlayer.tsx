// src/components/AudioPlayer.tsx - UI SFX (Zen Pack) & Diegetic Ambience Player
import React, { useEffect, useRef } from 'react'
import { createUISFX, type CueName, type PackName, type UISFXPlayer, type PlayingSFX } from 'uisfx'
import type { SeruniNoteType } from '../data/types'
import { useSettingsStore } from '../store/useSettingsStore'

export type SoundEffectType =
  | 'click'
  | 'hover'
  | 'open'
  | 'close'
  | 'card'
  | 'success'
  | 'arrival'
  | 'penalty'
  | 'rest'
  | 'reroll'
  | 'levelup'
  | 'bell'
  | 'stamp_high'
  | 'stamp_low'
  | 'victory'
  | 'defeat'

class SoundManager {
  private uiPlayer: UISFXPlayer | null = null
  private ctx: AudioContext | null = null
  private isUnlocked = false
  private activeLoops = new Map<string, PlayingSFX | null>()
  private audioCache = new Map<string, HTMLAudioElement>()
  private bgmAudio: HTMLAudioElement | null = null
  private ambienceAudio: HTMLAudioElement | null = null
  private currentAmbiencePreset = ''
  private lastVolumeCueTime = 0

  constructor() {
    if (typeof window !== 'undefined' || (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test')) {
      const settings = useSettingsStore.getState()
      const netVol = Math.max(0, Math.min(1, settings.masterVolume * settings.sfxVolume))
      this.uiPlayer = createUISFX({
        pack: 'zen',
        volume: netVol,
        enabled: !settings.isMuted,
      })
    }
  }

  unlock(): boolean {
    if (this.isUnlocked) return true
    this.isUnlocked = true
    if (this.uiPlayer) {
      this.uiPlayer.unlock().catch(() => {})
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return true
  }

  setPack(pack: PackName) {
    this.uiPlayer?.setPack(pack)
  }

  getPack(): PackName {
    return this.uiPlayer?.getPack() ?? 'zen'
  }

  syncSettings(masterVolume: number, sfxVolume: number, isMuted: boolean) {
    const netVol = Math.max(0, Math.min(1, masterVolume * sfxVolume))
    if (!this.uiPlayer) return

    if (isMuted) {
      this.stopAllLoops()
      this.uiPlayer.stopAll()
      this.uiPlayer.setEnabled(false)
    } else {
      this.uiPlayer.setEnabled(true)
      this.uiPlayer.setVolume(netVol)
    }
  }

  playCue(cue: CueName, options?: Parameters<UISFXPlayer['play']>[1]): PlayingSFX | null {
    const settings = useSettingsStore.getState()
    if (settings.isMuted || !this.uiPlayer) return null
    return this.uiPlayer.play(cue, options)
  }

  playVolumeFeedback() {
    const now = Date.now()
    if (now - this.lastVolumeCueTime < 180) return
    this.lastVolumeCueTime = now
    this.playCue('volume-change')
  }

  startLoop(cue: 'loading' | 'processing' | 'recording' | 'connecting' | 'scanning' | 'streaming', key = 'default'): string {
    const settings = useSettingsStore.getState()
    if (settings.isMuted || !this.uiPlayer) return ''
    if (this.activeLoops.has(key)) return key

    const handle = this.uiPlayer.play(cue, { loop: true })
    this.activeLoops.set(key, handle)
    return key
  }

  stopLoop(key = 'default') {
    const handle = this.activeLoops.get(key)
    if (handle) {
      try {
        handle.stop()
      } catch {
        // Safe catch on cleanup
      }
    }
    this.activeLoops.delete(key)
  }

  stopAllLoops() {
    for (const [, handle] of this.activeLoops.entries()) {
      if (handle) {
        try {
          handle.stop()
        } catch {
          // Safe catch on cleanup
        }
      }
    }
    this.activeLoops.clear()
  }

  stopAll() {
    this.stopAllLoops()
    this.uiPlayer?.stopAll()
  }

  preloadSfx() {
    const commonDiegetic = [
      '/assets/sfx/campus_bell.mp3',
      '/assets/sfx/stamp_high.mp3',
      '/assets/sfx/stamp_low.mp3',
    ]
    for (const src of commonDiegetic) {
      if (!this.audioCache.has(src)) {
        const audio = new Audio(src)
        audio.preload = 'auto'
        this.audioCache.set(src, audio)
      }
    }
    this.uiPlayer?.preload([
      'select', 'open', 'close', 'snap', 'complete', 'notification',
      'warning', 'sleep', 'retry', 'level-up', 'achievement', 'disconnect',
      'toggle-on', 'toggle-off', 'delete', 'checkpoint'
    ]).catch(() => {})
  }

  playSfx(type: SoundEffectType) {
    const settings = useSettingsStore.getState()
    if (settings.isMuted) return

    // Diegetic Game Sound Effects (Campus, Stamps, Physical Objects)
    if (type === 'bell') {
      this.playDiegeticFile('/assets/sfx/campus_bell.mp3')
      return
    }
    if (type === 'stamp_high') {
      this.playDiegeticFile('/assets/sfx/stamp_high.mp3')
      return
    }
    if (type === 'stamp_low') {
      this.playDiegeticFile('/assets/sfx/stamp_low.mp3')
      return
    }

    // Hover is intentionally muted or fine-tuned to avoid auditory fatigue for non-gamers
    if (type === 'hover') {
      return
    }

    // Semantic Mapping to uisfx (zen pack)
    const semanticMap: Record<Exclude<SoundEffectType, 'bell' | 'stamp_high' | 'stamp_low' | 'hover'>, CueName> = {
      click: 'select',
      open: 'open',
      close: 'close',
      card: 'snap',
      success: 'complete',
      arrival: 'notification',
      penalty: 'warning',
      rest: 'sleep',
      reroll: 'retry',
      levelup: 'level-up',
      victory: 'achievement',
      defeat: 'disconnect',
    }

    const cue = semanticMap[type as keyof typeof semanticMap]
    if (cue) {
      this.playCue(cue)
    }
  }

  private playDiegeticFile(soundPath: string) {
    const settings = useSettingsStore.getState()
    const vol = Math.max(0, Math.min(1, settings.masterVolume * settings.sfxVolume))
    try {
      let audio = this.audioCache.get(soundPath)
      if (!audio) {
        audio = new Audio(soundPath)
        audio.preload = 'auto'
        this.audioCache.set(soundPath, audio)
      }
      audio.volume = vol
      audio.currentTime = 0
      audio.play().catch(() => {})
    } catch {
      // Audio autoplay policy fallback
    }
  }

  playHeartbeat(customVol?: number) {
    if (typeof window === 'undefined') return
    const settings = useSettingsStore.getState()
    if (settings.isMuted) return
    const vol = customVol ?? Math.max(0, Math.min(1, settings.masterVolume * settings.sfxVolume))
    if (vol <= 0) return

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    if (!this.ctx) {
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }

    const now = this.ctx.currentTime
    // Lub (first thump, deeper resonance)
    this.playHeartbeatThump(now, 58, 38, vol * 0.45, 0.09)
    // Dub (second thump, slightly lower)
    this.playHeartbeatThump(now + 0.13, 50, 32, vol * 0.35, 0.08)
  }

  private playHeartbeatThump(time: number, freqStart: number, freqEnd: number, volume: number, duration: number) {
    if (!this.ctx) return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freqStart, time)
    osc.frequency.exponentialRampToValueAtTime(freqEnd, time + duration)
    gain.gain.setValueAtTime(volume, time)
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration)
    osc.connect(gain)
    gain.connect(this.ctx.destination)
    osc.start(time)
    osc.stop(time + duration + 0.02)
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    const settings = useSettingsStore.getState()
    if (settings.isMuted) return null
    const netVol = Math.max(0, Math.min(1, settings.masterVolume * settings.sfxVolume))
    if (netVol <= 0) return null
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!this.ctx) {
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  private playHarpPluck(ctx: AudioContext, freq: number, startTime: number, volume: number, duration: number) {
    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const osc3 = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    const harmonicGain = ctx.createGain()
    const choirGain = ctx.createGain()

    // Graceful concert harp / warm grand piano blend: pure sine fundamental + soft octave shimmer + chorus warmth through low-pass felt-envelope filter
    osc1.type = 'sine'
    osc1.frequency.setValueAtTime(freq, startTime)
    osc2.type = 'triangle'
    osc2.frequency.setValueAtTime(freq * 2, startTime)
    osc3.type = 'sine'
    osc3.frequency.setValueAtTime(freq * 1.0025, startTime)

    filter.type = 'lowpass'
    filter.Q.setValueAtTime(0.7, startTime)
    filter.frequency.setValueAtTime(Math.min(4600, freq * 4.5), startTime)
    filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.65), startTime + Math.min(0.32, duration * 0.4))

    gain.gain.setValueAtTime(0.0001, startTime)
    gain.gain.linearRampToValueAtTime(Math.min(0.45, volume), startTime + 0.016)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.32), startTime + duration * 0.36)
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration)

    harmonicGain.gain.setValueAtTime(0.15, startTime)
    harmonicGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.45)

    choirGain.gain.setValueAtTime(0.22, startTime)
    choirGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.75)

    osc1.connect(filter)
    osc2.connect(harmonicGain)
    osc3.connect(choirGain)
    harmonicGain.connect(filter)
    choirGain.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)

    osc1.start(startTime)
    osc2.start(startTime)
    osc3.start(startTime)
    osc1.stop(startTime + duration + 0.05)
    osc2.stop(startTime + duration + 0.05)
    osc3.stop(startTime + duration + 0.05)
  }

  playSeruniNote(note: SeruniNoteType, isDiscordant = false) {
    const ctx = this.ensureAudioContext()
    if (!ctx) return
    const settings = useSettingsStore.getState()
    const netVol = Math.max(0, Math.min(1, settings.masterVolume * settings.sfxVolume))
    const freqMap: Record<SeruniNoteType, number> = {
      Do: 261.63,
      Re: 293.66,
      Mi: 329.63,
      Fa: 349.23,
      Sol: 392.0,
      La: 440.0,
      Si: 493.88,
    }
    const baseFreq = freqMap[note] ?? 329.63
    const now = ctx.currentTime
    if (isDiscordant) {
      this.playHarpPluck(ctx, baseFreq * 0.944, now, netVol * 0.20, 0.42)
      return
    }
    this.playHarpPluck(ctx, baseFreq, now, netVol * 0.28, 0.95)
  }

  playSeruniExplosion(isPerfectScale = false, triggeredNotes?: SeruniNoteType[]) {
    const ctx = this.ensureAudioContext()
    if (!ctx) return
    const settings = useSettingsStore.getState()
    const netVol = Math.max(0, Math.min(1, settings.masterVolume * settings.sfxVolume))
    const now = ctx.currentTime
    const freqMap: Record<SeruniNoteType, number> = {
      Do: 261.63,
      Re: 293.66,
      Mi: 329.63,
      Fa: 349.23,
      Sol: 392.0,
      La: 440.0,
      Si: 493.88,
    }
    // Cascade audio strictly 7th note down to 1st note in graceful sequence
    const freqs = triggeredNotes && triggeredNotes.length > 0
      ? [...triggeredNotes].reverse().map((n) => freqMap[n] ?? 329.63)
      : [493.88, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63]
    freqs.forEach((f, idx) => {
      this.playHarpPluck(ctx, f, now + idx * 0.13, netVol * 0.21, 1.15)
    })
    if (isPerfectScale) {
      const endOffset = freqs.length * 0.13 + 0.05
      this.playHarpPluck(ctx, 523.25, now + endOffset, netVol * 0.16, 1.35)
    }
  }

  playCameraShutter() {
    const ctx = this.ensureAudioContext()
    if (!ctx) return
    const settings = useSettingsStore.getState()
    const netVol = Math.max(0, Math.min(1, settings.masterVolume * settings.sfxVolume))
    const now = ctx.currentTime

    // Two-stage mechanical leaf shutter transient (white noise burst + crisp snap)
    const triggerClick = (offset: number, dur: number, cutoff: number, amp: number) => {
      const len = Math.max(64, Math.floor(ctx.sampleRate * dur))
      const buf = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 6)
      }
      const src = ctx.createBufferSource()
      src.buffer = buf
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(cutoff, now + offset)
      filter.Q.setValueAtTime(1.4, now + offset)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(Math.max(0.01, netVol * amp), now + offset)
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur)
      src.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      src.start(now + offset)
    }

    triggerClick(0, 0.032, 2400, 0.55)
    triggerClick(0.055, 0.045, 3200, 0.42)
  }

  playNostalgiaChime() {
    const ctx = this.ensureAudioContext()
    if (!ctx) return
    const settings = useSettingsStore.getState()
    const netVol = Math.max(0, Math.min(1, settings.masterVolume * settings.sfxVolume))
    const now = ctx.currentTime
    const freqs = [261.63, 329.63, 392.0, 493.88, 587.33]
    freqs.forEach((f, idx) => {
      this.playHarpPluck(ctx, f, now + idx * 0.09, netVol * 0.18, 1.45)
    })
  }

  playKarsaMaskSwitch() {
    const ctx = this.ensureAudioContext()
    if (!ctx) return
    const settings = useSettingsStore.getState()
    const netVol = Math.max(0, Math.min(1, settings.masterVolume * settings.sfxVolume))
    const now = ctx.currentTime
    // Dramatic wooden theatre mask clack + dark chord
    this.playHarpPluck(ctx, 196.0, now, netVol * 0.24, 0.55)
    this.playHarpPluck(ctx, 293.66, now + 0.04, netVol * 0.2, 0.65)
    this.playHarpPluck(ctx, 440.0, now + 0.09, netVol * 0.18, 0.8)
  }

  playKarsaFinaleBurst() {
    const ctx = this.ensureAudioContext()
    if (!ctx) return
    const settings = useSettingsStore.getState()
    const netVol = Math.max(0, Math.min(1, settings.masterVolume * settings.sfxVolume))
    const now = ctx.currentTime
    const fanfare = [261.63, 329.63, 392.0, 523.25, 659.25]
    fanfare.forEach((f, idx) => {
      this.playHarpPluck(ctx, f, now + idx * 0.08, netVol * 0.24, 1.35)
    })
  }

  updateMusic(screen: 'menu' | 'game' | 'ending', volume: number, isMuted: boolean, isFocusDucking: boolean) {
    const duckingMultiplier = (isFocusDucking && screen === 'game') ? 0.65 : 1.0
    const targetBgmVol = isMuted ? 0 : volume * duckingMultiplier

    const bgmTrack = screen === 'menu' || screen === 'ending' 
      ? '/assets/bgm/bgm_main_menu.mp3' 
      : null

    if (bgmTrack) {
      if (!this.bgmAudio || this.bgmAudio.src.indexOf(bgmTrack) === -1) {
        if (this.bgmAudio) {
          this.bgmAudio.pause()
        }
        this.bgmAudio = new Audio(bgmTrack)
        this.bgmAudio.loop = true
      }
      this.bgmAudio.volume = targetBgmVol
      if (this.bgmAudio.paused && targetBgmVol > 0) {
        this.bgmAudio.play().catch(() => {})
      }
    } else {
      if (this.bgmAudio) {
        this.bgmAudio.pause()
      }
    }
  }

  pauseBgm() {
    if (this.bgmAudio) {
      this.bgmAudio.pause()
    }
  }

  pauseAmbience() {
    if (this.ambienceAudio) {
      this.ambienceAudio.pause()
    }
  }

  suspendAudioContext() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {})
    }
  }

  resumeBgm() {
    if (this.bgmAudio && this.bgmAudio.volume > 0) {
      this.bgmAudio.play().catch(() => {})
    }
  }

  updateAmbience(screen: 'menu' | 'game' | 'ending', preset: string, volume: number, isMuted: boolean) {
    if (screen !== 'game') {
      if (this.ambienceAudio) {
        this.ambienceAudio.pause()
      }
      return
    }

    const presetFileMap: Record<string, string> = {
      'Lo-Fi Cozy Study': '/assets/bgm/ambience_lofi_study.mp3',
      'Kafe Kampus Ramai': '/assets/bgm/ambience_cafe_campus.mp3',
      'Hujan & Perpustakaan': '/assets/bgm/ambience_rain_library.mp3',
      'Hening Malam Kamar Kos': '/assets/bgm/ambience_night_room.mp3',
    }

    const targetAudioSrc = presetFileMap[preset] || '/assets/bgm/ambience_lofi_study.mp3'
    const targetVol = isMuted ? 0 : volume

    if (!this.ambienceAudio || this.currentAmbiencePreset !== preset) {
      if (this.ambienceAudio) {
        this.ambienceAudio.pause()
      }
      this.currentAmbiencePreset = preset
      this.ambienceAudio = new Audio(targetAudioSrc)
      this.ambienceAudio.loop = true
    }

    this.ambienceAudio.volume = targetVol
    if (this.ambienceAudio.paused && targetVol > 0) {
      this.ambienceAudio.play().catch(() => {})
    }
  }
}

export const soundManager = new SoundManager()

interface AudioPlayerProps {
  screen?: 'menu' | 'game' | 'ending'
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ screen = 'menu' }) => {
  const masterVolume = useSettingsStore((s) => s.masterVolume)
  const bgmVolume = useSettingsStore((s) => s.bgmVolume)
  const sfxVolume = useSettingsStore((s) => s.sfxVolume)
  const isMuted = useSettingsStore((s) => s.isMuted)
  const ambiencePreset = useSettingsStore((s) => s.ambiencePreset)
  const isFocusDucking = useSettingsStore((s) => s.isFocusDucking)
  const isStarted = useRef(false)

  const syncAudio = () => {
    const netBgmVol = masterVolume * bgmVolume
    soundManager.syncSettings(masterVolume, sfxVolume, isMuted)
    soundManager.updateMusic(screen, netBgmVol, isMuted, isFocusDucking)
    soundManager.updateAmbience(screen, ambiencePreset, netBgmVol, isMuted)
  }

  useEffect(() => {
    const handleFirstInteraction = () => {
      soundManager.unlock()
      if (!isStarted.current) {
        isStarted.current = true
        soundManager.preloadSfx()
        syncAudio()
      }
    }
    const events = ['click', 'keydown', 'touchstart', 'pointerdown']
    for (const evt of events) {
      window.addEventListener(evt, handleFirstInteraction, { passive: true })
    }
    return () => {
      for (const evt of events) {
        window.removeEventListener(evt, handleFirstInteraction)
      }
    }
  }, [screen, ambiencePreset, masterVolume, bgmVolume, sfxVolume, isMuted, isFocusDucking])

  useEffect(() => {
    syncAudio()
  }, [screen, masterVolume, bgmVolume, sfxVolume, isMuted, ambiencePreset, isFocusDucking])

  // Battery & Thermal Saver: Automatically pause audio processing when the phone is locked or tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        soundManager.pauseBgm()
        soundManager.pauseAmbience()
        soundManager.suspendAudioContext()
      } else {
        syncAudio()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [screen, masterVolume, bgmVolume, sfxVolume, isMuted, ambiencePreset, isFocusDucking])

  return null
}
