// src/components/StageContainer.tsx - Responsive 16:9 Stage with Desktop Guard
import React, { useEffect, useState } from 'react';
import { soundManager } from './AudioPlayer';
import { toggleFullscreen } from '../engine/fullscreen';
import { useSettingsStore } from '../store/useSettingsStore';
import { t } from '../engine/i18n';
import {
  evaluateViewport,
  type ViewportStatus,
} from '../engine/viewport';

// Guard against external libraries (such as driver.js) scrolling the letterboxed 16:9 canvas
if (typeof window !== 'undefined') {
  Element.prototype.scrollIntoView = function () {
    // No-op in 16:9 fixed-stage game environment to preserve letterbox centering
  };
  (HTMLElement.prototype as any).scrollIntoView = function () {
    // No-op for HTMLElement
  };
  if ('scrollIntoViewIfNeeded' in Element.prototype) {
    (Element.prototype as any).scrollIntoViewIfNeeded = function () {
      // No-op
    };
  }
  const originalFocus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (options?: FocusOptions) {
    originalFocus.call(this, { ...options, preventScroll: true });
  };
}

interface StageContainerProps {
  children: React.ReactNode;
}

export const StageContainer: React.FC<StageContainerProps> = ({ children }) => {
  const locale = useSettingsStore((s) => s.locale);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const wrapperRef = React.useRef<HTMLDivElement>(null);

  const isKeyboardInputFocused = () => {
    if (typeof document === 'undefined') return false;
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      (el as HTMLElement).isContentEditable === true
    );
  };

  const getVisibleDimensions = () => {
    if (typeof window === 'undefined') return { width: 1920, height: 1080 };
    const vvW = window.visualViewport?.width ? Math.round(window.visualViewport.width) : 0;
    const vvH = window.visualViewport?.height ? Math.round(window.visualViewport.height) : 0;
    const w = Math.max(window.innerWidth || 0, vvW);
    const h = Math.max(window.innerHeight || 0, vvH);
    return { width: Math.max(1, w), height: Math.max(1, h) };
  };

  const [viewport, setViewport] = useState<ViewportStatus>(() => {
    const { width, height } = getVisibleDimensions();
    return evaluateViewport(width, height);
  });

  const prevDimensionsRef = React.useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  useEffect(() => {
    const handleResize = () => {
      const { width, height } = getVisibleDimensions();
      const prev = prevDimensionsRef.current;

      // Mobile virtual keyboard guard: when the on-screen keyboard slides up in landscape,
      // visualViewport/innerHeight can drop below MIN_LANDSCAPE_HEIGHT (270px) while width stays
      // unchanged. Never unmount the game or trigger SCREEN_TOO_SMALL due to soft-keyboard resize.
      const isLikelySoftKeyboardShrink =
        isKeyboardInputFocused() ||
        (prev.width >= 480 &&
          prev.height >= 270 &&
          Math.abs(width - prev.width) <= 24 &&
          height < prev.height * 0.78);

      if (isLikelySoftKeyboardShrink && prev.width > 0 && prev.height > 0) {
        return;
      }

      if (
        Math.abs(width - prev.width) <= 1 &&
        Math.abs(height - prev.height) <= 1
      ) {
        return;
      }
      prevDimensionsRef.current = { width, height };
      setViewport(evaluateViewport(width, height));
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleResize);
    }
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleResize);
      }
    };
  }, []);

  // Captured scroll enforcement: reset any scrollLeft/scrollTop on any element instantly without flickering
  useEffect(() => {
    let ticking = false;
    const forceZeroScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
        if (document.documentElement.scrollLeft !== 0) document.documentElement.scrollLeft = 0;
        if (document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0;
        if (document.body.scrollLeft !== 0) document.body.scrollLeft = 0;
        if (document.body.scrollTop !== 0) document.body.scrollTop = 0;
        if (containerRef.current && (containerRef.current.scrollLeft !== 0 || containerRef.current.scrollTop !== 0)) {
          containerRef.current.scrollLeft = 0;
          containerRef.current.scrollTop = 0;
        }
        if (wrapperRef.current && (wrapperRef.current.scrollLeft !== 0 || wrapperRef.current.scrollTop !== 0)) {
          wrapperRef.current.scrollLeft = 0;
          wrapperRef.current.scrollTop = 0;
        }
        const stage = document.getElementById('game-stage');
        if (stage && (stage.scrollLeft !== 0 || stage.scrollTop !== 0)) {
          stage.scrollLeft = 0;
          stage.scrollTop = 0;
        }
      });
    };

    window.addEventListener('scroll', forceZeroScroll, { capture: true, passive: true });
    return () => window.removeEventListener('scroll', forceZeroScroll, { capture: true });
  }, []);

  // Web Audio unlock on the user's first touch/pointer gesture anywhere on the viewport
  useEffect(() => {
    const handleFirstInteraction = () => {
      soundManager.unlock();
      window.removeEventListener('pointerdown', handleFirstInteraction, true);
      window.removeEventListener('touchstart', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
    };

    window.addEventListener('pointerdown', handleFirstInteraction, true);
    window.addEventListener('touchstart', handleFirstInteraction, true);
    window.addEventListener('keydown', handleFirstInteraction, true);
    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction, true);
      window.removeEventListener('touchstart', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
    };
  }, []);

  if (viewport.mode === 'NEED_LANDSCAPE') {
    return (
      <div className="fixed inset-0 bg-[#1A0F0A] flex flex-col items-center justify-center p-6 text-center select-none text-[#3D2614] overflow-hidden">
        <div className="relative z-10 max-w-sm flex flex-col items-center bg-[#FAF6EE] border-2 border-[#D4C3A3] p-8 rounded-2xl shadow-xl">
          <div className="w-16 h-16 rounded-full bg-[#EADBCE] border border-[#CBB59D] flex items-center justify-center mb-5 text-[#B45309]">
            <svg
              className="w-8 h-8 animate-spin"
              style={{ animationDuration: '4s' }}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </div>

          <span className="text-xs font-black tracking-widest uppercase mb-3 text-[#B45309]">
            {t('stage.portraitBadge', undefined, locale)}
          </span>
          <h1 className="text-2xl font-black text-[#3D2614] mb-3">
            {t('stage.portraitTitle', undefined, locale)}
          </h1>
          <p className="text-xs text-[#5C3D24] leading-relaxed mb-5">
            {t('stage.portraitDesc', undefined, locale)}
          </p>

          <button
            type="button"
            onClick={async () => {
              soundManager.playSfx('click');
              await toggleFullscreen();
            }}
            className="w-full py-3.5 px-4 mb-4 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] font-black text-xs tracking-wider uppercase shadow-md flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 flat-sheen"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0 0l-5-5m-6 16H4m0 0v-4m0 0l5 5m11-5v4m0 0h-4m0 0l5-5" />
            </svg>
            <span>{t('stage.fullscreenRotateBtn', undefined, locale)}</span>
          </button>

          <div className="w-full bg-[#F4EBE1] border border-[#D4C3A3] rounded-lg p-2.5 text-xs text-[#5C3D24] flex justify-between">
            <span>{t('stage.screenResLabel', undefined, locale)}</span>
            <span className="text-[#3D2614] font-bold">
              {viewport.width} × {viewport.height} px
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (viewport.mode === 'SCREEN_TOO_SMALL') {
    return (
      <div className="fixed inset-0 bg-[#1A0F0A] flex flex-col items-center justify-center p-6 text-center select-none text-[#3D2614] overflow-hidden">
        <div className="relative z-10 max-w-sm flex flex-col items-center bg-[#FAF6EE] border-2 border-[#D4C3A3] p-8 rounded-2xl shadow-xl">
          <div className="w-16 h-16 rounded-full bg-[#EADBCE] border border-[#CBB59D] flex items-center justify-center mb-5 text-[#5C3D24]">
            <svg
              className="w-8 h-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>

          <span className="text-xs font-black tracking-widest uppercase mb-3 text-[#5C3D24]">
            {t('stage.smallBadge', undefined, locale)}
          </span>
          <h1 className="text-2xl font-black text-[#3D2614] mb-3">
            {t('stage.smallTitle', undefined, locale)}
          </h1>
          <p className="text-xs text-[#5C3D24] leading-relaxed mb-5">
            {t('stage.smallDesc', undefined, locale)}
          </p>
          <div className="w-full bg-[#F4EBE1] border border-[#D4C3A3] rounded-lg p-2.5 text-xs text-[#5C3D24] flex flex-col gap-1 text-left">
            <div className="flex justify-between">
              <span>{t('stage.curResLabel', undefined, locale)}</span>
              <span className="text-[#991B1B] font-bold">
                {viewport.width} × {viewport.height} px
              </span>
            </div>
            <div className="flex justify-between">
              <span>{t('stage.minResLabel', undefined, locale)}</span>
              <span className="text-[#3D2614] font-bold">480 × 270 px</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const scaledWidth = Math.round(viewport.stageWidth * viewport.scale);
  const scaledHeight = Math.round(viewport.stageHeight * viewport.scale);

  return (
    <div
      id="stage-viewport-container"
      ref={containerRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: `${viewport.width}px`,
        height: `${viewport.height}px`,
        overflow: 'hidden',
      }}
      className="bg-[#1A0F0A] flex items-center justify-center select-none"
    >
      <div
        id="stage-viewport-wrapper"
        ref={wrapperRef}
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
          position: 'relative',
          overflow: 'hidden',
          flexShrink: 0,
          contain: 'strict',
        }}
      >
        <div
          id="game-stage"
          style={{
            width: `${viewport.stageWidth}px`,
            height: `${viewport.stageHeight}px`,
            transform: `scale(${viewport.scale})`,
            transformOrigin: 'top left',
            position: 'absolute',
            top: 0,
            left: 0,
          }}
          className="overflow-hidden bg-[#140A06] shadow-2xl select-none"
        >
          {children}
        </div>
      </div>
    </div>
  );
};
