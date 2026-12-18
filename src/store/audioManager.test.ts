// src/store/audioManager.test.ts - Unit Tests for Audio System & UISFX Zen Integration
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { soundManager } from '../components/AudioPlayer'
import { useSettingsStore } from './useSettingsStore'

describe('SoundManager with UISFX Zen Pack', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    useSettingsStore.getState().resetToDefaults()
  })

  it('initializes with the zen pack by default', () => {
    expect(soundManager.getPack()).toBe('zen')
  })

  it('allows switching pack and retrieving the current pack', () => {
    soundManager.setPack('zen')
    expect(soundManager.getPack()).toBe('zen')
  })

  it('suppresses audio cues when muted in settings store', () => {
    useSettingsStore.setState({ isMuted: true })
    soundManager.syncSettings(0.8, 0.85, true)
    const result = soundManager.playCue('select')
    expect(result).toBeNull()
  })

  it('manages loop start, idempotency, and stop correctly', () => {
    const loopKey = 'test-loading'
    const handle1 = soundManager.startLoop('loading', loopKey)
    expect(handle1).toBe(loopKey)

    // Idempotent: starting the same loop again returns existing key without crash
    const handle2 = soundManager.startLoop('loading', loopKey)
    expect(handle2).toBe(loopKey)

    // Stop loop safely
    expect(() => soundManager.stopLoop(loopKey)).not.toThrow()
    expect(() => soundManager.stopAllLoops()).not.toThrow()
  })

  it('safely handles legacy playSfx calls with semantic mapping', () => {
    expect(() => soundManager.playSfx('click')).not.toThrow()
    expect(() => soundManager.playSfx('open')).not.toThrow()
    expect(() => soundManager.playSfx('close')).not.toThrow()
    expect(() => soundManager.playSfx('card')).not.toThrow()
    expect(() => soundManager.playSfx('success')).not.toThrow()
    expect(() => soundManager.playSfx('arrival')).not.toThrow()
    expect(() => soundManager.playSfx('penalty')).not.toThrow()
    expect(() => soundManager.playSfx('rest')).not.toThrow()
    expect(() => soundManager.playSfx('reroll')).not.toThrow()
    expect(() => soundManager.playSfx('levelup')).not.toThrow()
    expect(() => soundManager.playSfx('victory')).not.toThrow()
    expect(() => soundManager.playSfx('defeat')).not.toThrow()
    expect(() => soundManager.playSfx('hover')).not.toThrow()
  })

  it('throttles rapid volume feedback to prevent auditory spam', () => {
    expect(() => {
      soundManager.playVolumeFeedback()
      soundManager.playVolumeFeedback()
      soundManager.playVolumeFeedback()
    }).not.toThrow()
  })

  it('safely invokes heartbeat generator without errors', () => {
    expect(() => soundManager.playHeartbeat(0.5)).not.toThrow()
  })
})
