// src/store/settingsStore.test.ts - Unit tests for Settings Store & Visual Novel Story preferences
import { describe, expect, it, beforeEach } from 'vitest'
import { useSettingsStore } from './useSettingsStore'

describe('useSettingsStore story toggle tests', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetToDefaults()
  })

  it('initializes with story enabled by default', () => {
    expect(useSettingsStore.getState().isStoryEnabled).toBe(true)
  })

  it('toggles story enabled on and off', () => {
    expect(useSettingsStore.getState().isStoryEnabled).toBe(true)
    useSettingsStore.getState().toggleStoryEnabled()
    expect(useSettingsStore.getState().isStoryEnabled).toBe(false)
    useSettingsStore.getState().toggleStoryEnabled()
    expect(useSettingsStore.getState().isStoryEnabled).toBe(true)
  })

  it('explicitly sets story enabled', () => {
    useSettingsStore.getState().setStoryEnabled(false)
    expect(useSettingsStore.getState().isStoryEnabled).toBe(false)
    useSettingsStore.getState().setStoryEnabled(true)
    expect(useSettingsStore.getState().isStoryEnabled).toBe(true)
  })

  it('resets to defaults with story enabled', () => {
    useSettingsStore.getState().setStoryEnabled(false)
    expect(useSettingsStore.getState().isStoryEnabled).toBe(false)
    useSettingsStore.getState().resetToDefaults()
    expect(useSettingsStore.getState().isStoryEnabled).toBe(true)
  })
})
