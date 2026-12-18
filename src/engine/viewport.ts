// src/engine/viewport.ts - Pure Viewport Evaluation & Adaptive Landscape Stage Scaling
export const DESIGN_WIDTH = 1920
export const DESIGN_HEIGHT = 1080
export const MIN_LANDSCAPE_WIDTH = 480
export const MIN_LANDSCAPE_HEIGHT = 270

export const BASE_ASPECT = DESIGN_WIDTH / DESIGN_HEIGHT // 16 / 9 ≈ 1.7777777778
export const MIN_ASPECT = 4 / 3 // 1.3333333333 (supports 4:3, 3:2, 16:10 without black bars)
export const MAX_ASPECT = 3.2 // supports up to ultra-wide phone landscape with browser navigation chrome without black bars

export type ViewportMode = 'DESKTOP_READY' | 'NEED_LANDSCAPE' | 'SCREEN_TOO_SMALL'

export type ViewportStatus = {
  mode: ViewportMode
  scale: number
  isPortrait: boolean
  isTooSmall: boolean
  width: number
  height: number
  stageWidth: number
  stageHeight: number
}

export const evaluateViewport = (width: number, height: number): ViewportStatus => {
  const isPortrait = height > width
  const isTooSmall = width < MIN_LANDSCAPE_WIDTH || height < MIN_LANDSCAPE_HEIGHT

  let mode: ViewportMode = 'DESKTOP_READY'
  if (isPortrait) {
    mode = 'NEED_LANDSCAPE'
  } else if (isTooSmall) {
    mode = 'SCREEN_TOO_SMALL'
  }

  const safeHeight = Math.max(1, height)
  const safeWidth = Math.max(1, width)
  const aspect = safeWidth / safeHeight

  let stageWidth = DESIGN_WIDTH
  let stageHeight = DESIGN_HEIGHT
  let scale = 1

  if (aspect < BASE_ASPECT) {
    // Taller landscape (e.g. 16:10, 3:2, 4:3)
    // Expand stageHeight to seamlessly fill the vertical screen space (zero black letterbox bars)
    const clampedAspect = Math.max(MIN_ASPECT, aspect)
    stageWidth = DESIGN_WIDTH
    stageHeight = Math.round(DESIGN_WIDTH / clampedAspect)
    scale = safeWidth / stageWidth
    if (scale * stageHeight > safeHeight) {
      scale = safeHeight / stageHeight
    }
  } else {
    // Wider landscape (e.g. 16:9, 18:9, 21:9)
    // Expand stageWidth to seamlessly fill the horizontal screen space (zero black pillarbox bars)
    const clampedAspect = Math.min(MAX_ASPECT, aspect)
    stageHeight = DESIGN_HEIGHT
    stageWidth = Math.round(DESIGN_HEIGHT * clampedAspect)
    scale = safeHeight / stageHeight
    if (scale * stageWidth > safeWidth) {
      scale = safeWidth / stageWidth
    }
  }

  return {
    mode,
    scale,
    isPortrait,
    isTooSmall,
    width,
    height,
    stageWidth,
    stageHeight,
  }
}
