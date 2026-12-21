import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addFullscreenChangeListener,
  exitFullscreenIfTarget,
  getFullscreenElement,
  isFullscreenActive,
  isFullscreenSupported,
  resolveVideoFullscreenAction,
  toggleFullscreen,
} from './fullscreen';

describe('fullscreen engine', () => {
  let mockDoc: any;
  let mockWin: any;

  beforeEach(() => {
    mockDoc = {
      fullscreenEnabled: true,
      fullscreenElement: null,
      documentElement: {
        requestFullscreen: vi.fn().mockResolvedValue(undefined),
      },
      exitFullscreen: vi.fn().mockResolvedValue(undefined),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    mockWin = {
      screen: {
        orientation: {
          lock: vi.fn().mockResolvedValue(undefined),
        },
      },
    };

    vi.stubGlobal('document', mockDoc);
    vi.stubGlobal('window', mockWin);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('detects fullscreen capability properly', () => {
    mockDoc.fullscreenEnabled = true;
    expect(isFullscreenSupported()).toBe(true);

    mockDoc.fullscreenEnabled = false;
    expect(isFullscreenSupported()).toBe(false);
  });

  it('detects active fullscreen element', () => {
    mockDoc.fullscreenElement = null;
    expect(isFullscreenActive()).toBe(false);

    mockDoc.fullscreenElement = {};
    expect(isFullscreenActive()).toBe(true);
  });

  it('enters fullscreen when not active and triggers orientation lock if available', async () => {
    mockDoc.fullscreenElement = null;

    const result = await toggleFullscreen();
    expect(mockDoc.documentElement.requestFullscreen).toHaveBeenCalledWith({ navigationUI: 'hide' });
    expect(mockWin.screen.orientation.lock).toHaveBeenCalledWith('landscape');
    expect(result).toBe(true);
  });

  it('exits fullscreen when currently active', async () => {
    mockDoc.fullscreenElement = {};

    const result = await toggleFullscreen();
    expect(mockDoc.exitFullscreen).toHaveBeenCalled();
    expect(result).toBe(false);
  });

  it('handles fullscreen change events via listener', () => {
    const listener = vi.fn();
    const unsubscribe = addFullscreenChangeListener(listener);

    expect(mockDoc.addEventListener).toHaveBeenCalledWith('fullscreenchange', expect.any(Function));

    unsubscribe();
    expect(mockDoc.removeEventListener).toHaveBeenCalledWith('fullscreenchange', expect.any(Function));
  });

  it('returns safe fallback values when document is undefined', () => {
    vi.unstubAllGlobals();
    // @ts-expect-error test in pure node environment without document
    delete globalThis.document;

    expect(getFullscreenElement()).toBeNull();
    expect(isFullscreenActive()).toBe(false);
    expect(isFullscreenSupported()).toBe(false);
    const unsub = addFullscreenChangeListener(() => {});
    expect(typeof unsub).toBe('function');
  });

  it('exposes the exact active fullscreen element including prefixed fallbacks', () => {
    const el = { tagName: 'VIDEO' } as unknown as Element;
    mockDoc.fullscreenElement = el;
    expect(getFullscreenElement()).toBe(el);

    mockDoc.fullscreenElement = null;
    mockDoc.webkitFullscreenElement = el;
    expect(getFullscreenElement()).toBe(el);

    mockDoc.webkitFullscreenElement = null;
    expect(getFullscreenElement()).toBeNull();
  });

  it('chooses independent overlay fullscreen when the game is already fullscreen', () => {
    const docEl = { tagName: 'HTML' } as unknown as Element;
    const videoEl = { tagName: 'VIDEO' } as unknown as Element;

    expect(
      resolveVideoFullscreenAction({
        isOverlayFullscreen: false,
        videoElement: videoEl,
        activeFullscreenElement: docEl,
      })
    ).toBe('enter-overlay');

    expect(
      resolveVideoFullscreenAction({
        isOverlayFullscreen: true,
        videoElement: videoEl,
        activeFullscreenElement: docEl,
      })
    ).toBe('exit-overlay');
  });

  it('uses native video fullscreen when the game is not fullscreen', () => {
    const videoEl = { tagName: 'VIDEO' } as unknown as Element;

    expect(
      resolveVideoFullscreenAction({
        isOverlayFullscreen: false,
        videoElement: videoEl,
        activeFullscreenElement: null,
      })
    ).toBe('enter-native');

    expect(
      resolveVideoFullscreenAction({
        isOverlayFullscreen: false,
        videoElement: videoEl,
        activeFullscreenElement: videoEl,
      })
    ).toBe('exit-native');
  });

  it('only exits native fullscreen when the target element itself is fullscreen', async () => {
    const docEl = { tagName: 'HTML' } as unknown as Element;
    const videoEl = { tagName: 'VIDEO' } as unknown as Element;

    // Game is fullscreen, NOT video -> must NOT exit game fullscreen!
    mockDoc.fullscreenElement = docEl;
    const exitedGame = await exitFullscreenIfTarget(videoEl);
    expect(exitedGame).toBe(false);
    expect(mockDoc.exitFullscreen).not.toHaveBeenCalled();

    // Video itself IS fullscreen -> exits cleanly
    mockDoc.fullscreenElement = videoEl;
    const exitedVideo = await exitFullscreenIfTarget(videoEl);
    expect(exitedVideo).toBe(true);
    expect(mockDoc.exitFullscreen).toHaveBeenCalledTimes(1);
  });
});
