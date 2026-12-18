import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addFullscreenChangeListener,
  isFullscreenActive,
  isFullscreenSupported,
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

    expect(isFullscreenActive()).toBe(false);
    expect(isFullscreenSupported()).toBe(false);
    const unsub = addFullscreenChangeListener(() => {});
    expect(typeof unsub).toBe('function');
  });
});
