import { describe, expect, it } from 'vitest'
import {
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  evaluateViewport,
} from './viewport'

describe('evaluateViewport engine', () => {
  it('identifies mobile portrait as NEED_LANDSCAPE', () => {
    // Typical smartphone in portrait: 390x844
    const res = evaluateViewport(390, 844)
    expect(res.mode).toBe('NEED_LANDSCAPE')
    expect(res.isPortrait).toBe(true)
  })

  it('approves landscape mobile (844x390) as DESKTOP_READY', () => {
    // Smartphone in landscape: 844x390 (iPhone 14)
    const res = evaluateViewport(844, 390)
    expect(res.mode).toBe('DESKTOP_READY')
    expect(res.isPortrait).toBe(false)
    expect(res.isTooSmall).toBe(false)
    expect(res.scale).toBeCloseTo(390 / DESIGN_HEIGHT, 4)
  })

  it('identifies extreme micro landscape window as SCREEN_TOO_SMALL', () => {
    // Extreme tiny window: 300x150 (< 480x270)
    const res = evaluateViewport(300, 150)
    expect(res.mode).toBe('SCREEN_TOO_SMALL')
    expect(res.isPortrait).toBe(false)
    expect(res.isTooSmall).toBe(true)
  })

  it('approves standard 1080p desktop with scale 1.0', () => {
    const res = evaluateViewport(1920, 1080)
    expect(res.mode).toBe('DESKTOP_READY')
    expect(res.scale).toBe(1)
    expect(res.isPortrait).toBe(false)
    expect(res.isTooSmall).toBe(false)
  })

  it('approves 1366x768 laptop resolution with correct scale', () => {
    const res = evaluateViewport(1366, 768)
    expect(res.mode).toBe('DESKTOP_READY')
    const expectedScale = Math.min(1366 / DESIGN_WIDTH, 768 / DESIGN_HEIGHT)
    expect(res.scale).toBeCloseTo(expectedScale, 4)
  })

  it('approves 2560x1440 2K monitor resolution with correct scale', () => {
    const res = evaluateViewport(2560, 1440)
    expect(res.mode).toBe('DESKTOP_READY')
    const expectedScale = Math.min(2560 / DESIGN_WIDTH, 1440 / DESIGN_HEIGHT)
    expect(res.scale).toBeCloseTo(expectedScale, 4)
  })

  it('approves 1280x720 HD screen with correct scale', () => {
    const res = evaluateViewport(1280, 720)
    expect(res.mode).toBe('DESKTOP_READY')
    expect(res.scale).toBeCloseTo(1280 / DESIGN_WIDTH, 4)
  })

  it('adaptively fills 16:10 laptop (1920x1200) with zero black bars', () => {
    const res = evaluateViewport(1920, 1200)
    expect(res.mode).toBe('DESKTOP_READY')
    expect(res.stageWidth).toBe(1920)
    expect(res.stageHeight).toBe(1200)
    expect(res.scale).toBe(1)
    expect(res.stageWidth * res.scale).toBe(1920)
    expect(res.stageHeight * res.scale).toBe(1200)
  })

  it('adaptively fills 16:10 MacBook (1440x900) with zero black bars', () => {
    const res = evaluateViewport(1440, 900)
    expect(res.mode).toBe('DESKTOP_READY')
    expect(res.stageWidth).toBe(1920)
    expect(res.stageHeight).toBe(1200)
    expect(res.scale).toBe(0.75)
    expect(res.stageWidth * res.scale).toBe(1440)
    expect(res.stageHeight * res.scale).toBe(900)
  })

  it('adaptively fills 16:10 high-DPI laptop (2560x1600) with zero black bars', () => {
    const res = evaluateViewport(2560, 1600)
    expect(res.mode).toBe('DESKTOP_READY')
    expect(res.stageWidth).toBe(1920)
    expect(res.stageHeight).toBe(1200)
    expect(res.scale).toBeCloseTo(2560 / 1920, 4)
    expect(res.stageWidth * res.scale).toBeCloseTo(2560, 2)
    expect(res.stageHeight * res.scale).toBeCloseTo(1600, 2)
  })

  it('adaptively fills 21:9 ultra-wide (2560x1080) with zero black bars', () => {
    const res = evaluateViewport(2560, 1080)
    expect(res.mode).toBe('DESKTOP_READY')
    expect(res.stageHeight).toBe(1080)
    expect(res.stageWidth).toBe(2560)
    expect(res.scale).toBe(1)
    expect(res.stageWidth * res.scale).toBe(2560)
    expect(res.stageHeight * res.scale).toBe(1080)
  })

  it('adaptively fills iPad 4:3 (1024x768) with stageHeight 1440 and zero black bars', () => {
    const res = evaluateViewport(1024, 768)
    expect(res.mode).toBe('DESKTOP_READY')
    expect(res.stageWidth).toBe(1920)
    expect(res.stageHeight).toBe(1440)
    expect(res.scale).toBeCloseTo(1024 / 1920, 4)
    expect(res.stageWidth * res.scale).toBeCloseTo(1024, 1)
    expect(res.stageHeight * res.scale).toBeCloseTo(768, 1)
  })

  it('adaptively fills iPhone 19.5:9 (844x390) with expanded stageWidth and zero black bars', () => {
    const res = evaluateViewport(844, 390)
    expect(res.mode).toBe('DESKTOP_READY')
    expect(res.stageHeight).toBe(1080)
    expect(res.stageWidth).toBeGreaterThan(1920)
    expect(res.scale * res.stageHeight).toBeCloseTo(390, 1)
    expect(Math.abs(res.scale * res.stageWidth - 844)).toBeLessThan(1)
  })

  it('adaptively fills mobile landscape with visible address bar (1024x349, aspect ~2.93) with zero black bars', () => {
    const res = evaluateViewport(1024, 349)
    expect(res.mode).toBe('DESKTOP_READY')
    expect(res.stageHeight).toBe(1080)
    expect(res.stageWidth).toBeGreaterThan(2560)
    expect(Math.abs(res.scale * res.stageHeight - 349)).toBeLessThan(1)
    expect(Math.abs(res.scale * res.stageWidth - 1024)).toBeLessThan(1)
  })
})
