// src/engine/fullscreen.ts - Cross-Browser Fullscreen & Screen Orientation Management
export type VideoFullscreenAction =
  | 'enter-overlay'
  | 'exit-overlay'
  | 'enter-native'
  | 'exit-native';

export function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  return (
    document.fullscreenElement ||
    (document as any).webkitFullscreenElement ||
    (document as any).mozFullScreenElement ||
    (document as any).msFullscreenElement ||
    null
  );
}

export function isFullscreenActive(): boolean {
  return Boolean(getFullscreenElement());
}

export function resolveVideoFullscreenAction(params: {
  isOverlayFullscreen: boolean;
  videoElement: Element | null;
  activeFullscreenElement: Element | null;
}): VideoFullscreenAction {
  if (params.isOverlayFullscreen) return 'exit-overlay';
  if (params.videoElement && params.activeFullscreenElement === params.videoElement) {
    return 'exit-native';
  }
  // When the game (or another element) is already fullscreen, expand the video via an
  // independent full-viewport overlay so toggling video fullscreen never exits the game.
  if (params.activeFullscreenElement) {
    return 'enter-overlay';
  }
  return 'enter-native';
}

async function exitCurrentFullscreen(): Promise<void> {
  if (document.exitFullscreen) {
    await document.exitFullscreen();
  } else if ((document as any).webkitExitFullscreen) {
    await (document as any).webkitExitFullscreen();
  } else if ((document as any).mozCancelFullScreen) {
    await (document as any).mozCancelFullScreen();
  } else if ((document as any).msExitFullscreen) {
    await (document as any).msExitFullscreen();
  }
}

export async function exitFullscreenIfTarget(target: Element | null): Promise<boolean> {
  if (typeof document === 'undefined' || !target) return false;
  if (getFullscreenElement() !== target) return false;
  try {
    await exitCurrentFullscreen();
    return true;
  } catch (err) {
    console.warn('JadwalIn Fullscreen exit error:', err);
    return false;
  }
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.fullscreenEnabled ||
      (document as any).webkitFullscreenEnabled ||
      (document as any).mozFullScreenEnabled ||
      (document as any).msFullscreenEnabled
  );
}

export async function toggleFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;

  try {
    if (isFullscreenActive()) {
      await exitCurrentFullscreen();
      return false;
    } else {
      const docEl = document.documentElement;
      if (docEl.requestFullscreen) {
        try {
          await docEl.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await docEl.requestFullscreen();
        }
      } else if ((docEl as any).webkitRequestFullscreen) {
        await (docEl as any).webkitRequestFullscreen();
      } else if ((docEl as any).mozRequestFullScreen) {
        await (docEl as any).mozRequestFullScreen();
      } else if ((docEl as any).msRequestFullscreen) {
        await (docEl as any).msRequestFullscreen();
      }

      // Lock landscape orientation on mobile browsers supporting Screen Orientation API (e.g. Android Chrome)
      if (typeof window !== 'undefined' && window.screen?.orientation && 'lock' in window.screen.orientation) {
        try {
          await (window.screen.orientation as any).lock('landscape');
        } catch {
          // Orientation lock might fail or be rejected without user permission; silently ignore
        }
      }
      return true;
    }
  } catch (err) {
    console.warn('JadwalIn Fullscreen toggle error:', err);
    return isFullscreenActive();
  }
}

export function addFullscreenChangeListener(callback: (active: boolean) => void): () => void {
  if (typeof document === 'undefined') return () => {};

  const handler = () => {
    callback(isFullscreenActive());
  };

  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
  document.addEventListener('mozfullscreenchange', handler);
  document.addEventListener('MSFullscreenChange', handler);

  return () => {
    document.removeEventListener('fullscreenchange', handler);
    document.removeEventListener('webkitfullscreenchange', handler);
    document.removeEventListener('mozfullscreenchange', handler);
    document.removeEventListener('MSFullscreenChange', handler);
  };
}
