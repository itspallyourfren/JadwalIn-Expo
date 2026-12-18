// src/components/SenjaCameraTray.tsx - Standalone Translucent Circular Analog Camera & Nostalgia Loop Controls for Senja
import React from 'react';
import { motion } from 'framer-motion';
import { Lock, Sparkles } from 'lucide-react';
import { SENJA_ALBUM_MAX_SLOTS, SENJA_FILM_ROLLS_INIT } from '../data/constants';
import type { ActiveRunState } from '../data/types';
import { t, type LocaleId } from '../engine/i18n';
import {
  calcSenjaIcebergFlatBonus,
  getSenjaNostalgiaStatus,
  type SenjaNostalgiaStatus,
} from '../engine/senjaMechanics';
import { useSettingsStore } from '../store/useSettingsStore';
import { soundManager } from './AudioPlayer';

interface SenjaCameraTrayProps {
  run: ActiveRunState;
  onCapturePhoto: () => void;
  onOpenAlbum: () => void;
  onOpenNostalgia: () => void;
  disabled?: boolean;
}

const AnalogCameraSvg: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path
      d="M11 8.5L13.4 5.5H22.6L25 8.5H29.5C31.16 8.5 32.5 9.84 32.5 11.5V26.5C32.5 28.16 31.16 29.5 29.5 29.5H6.5C4.84 29.5 3.5 28.16 3.5 26.5V11.5C3.5 9.84 4.84 8.5 6.5 8.5H11Z"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <circle cx="18" cy="19" r="6.4" stroke="currentColor" strokeWidth="2.2" />
    <circle cx="18" cy="19" r="2.7" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="27.2" cy="12.6" r="1.4" fill="currentColor" />
    <path d="M7.5 8.5V6.5H10.5V8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const FilmAlbumSvg: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <rect
      x="8.5"
      y="5.5"
      width="21"
      height="22"
      rx="2.5"
      transform="rotate(5 8.5 5.5)"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeOpacity="0.65"
    />
    <rect x="5" y="7.5" width="21" height="23" rx="2.5" stroke="currentColor" strokeWidth="2.2" />
    <rect x="8.2" y="10.8" width="14.6" height="11.5" rx="1.2" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M9.5 20.5L13.3 16.5L16.4 19.4L18.8 17.2L21.8 20.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12.5" cy="14" r="1.3" fill="currentColor" />
  </svg>
);

const NostalgiaLoopSvg: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    {/* Counter-clockwise time rewind loop arcs */}
    <path
      d="M9.2 13.5C11.1 9.5 14.9 7 19.3 7C25.3 7 30 11.9 30 18C30 20.4 29.2 22.6 27.9 24.4"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
    <path
      d="M26.8 22.5C24.9 26.5 21.1 29 16.7 29C10.7 29 6 24.1 6 18C6 15.6 6.8 13.4 8.1 11.6"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
    {/* Rewind arrowheads */}
    <path
      d="M7.5 9.2L8.3 14.2L13.2 13.3"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M28.5 26.8L27.7 21.8L22.8 22.7"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Center 4-point memory gleam star */}
    <path
      d="M18 12.2L19.4 16.6L23.8 18L19.4 19.4L18 23.8L16.6 19.4L12.2 18L16.6 16.6L18 12.2Z"
      fill="currentColor"
    />
  </svg>
);

const resolveNostalgiaIndicatorView = (
  status: SenjaNostalgiaStatus,
  locale: LocaleId
): { label: string; className: string } => {
  switch (status.state) {
    case 'READY_CRITICAL':
      return {
        label:
          status.stressFull && status.stressStep >= 3
            ? t('senja.nostalgiaIndReadyCriticalStress', { step: status.stressStep }, locale)
            : t('senja.nostalgiaIndReadyCriticalJoy', { step: status.joyStep }, locale),
        className: 'bg-[#7F1D1D]/95 border-[#FCA5A5] text-[#FEF2F2] animate-pulse',
      };
    case 'READY_DUAL':
      return {
        label: t(
          'senja.nostalgiaIndReadyDual',
          { stressStep: status.stressStep, joyStep: status.joyStep },
          locale
        ),
        className: 'bg-[#78350F]/95 border-[#FCD34D] text-[#FEF3C7]',
      };
    case 'READY_STREAK':
      return {
        label: status.isStressReady
          ? t('senja.nostalgiaIndReadyStress', { step: status.stressStep }, locale)
          : t('senja.nostalgiaIndReadyJoy', { step: status.joyStep }, locale),
        className: 'bg-[#78350F]/95 border-[#FCD34D] text-[#FEF3C7]',
      };
    case 'NEED_PHOTO': {
      if (status.isImminentFail) {
        return {
          label:
            status.stressFull && status.stressStep >= 3
              ? t('senja.nostalgiaIndNeedPhotoCriticalStress', { step: status.stressStep }, locale)
              : t('senja.nostalgiaIndNeedPhotoCriticalJoy', { step: status.joyStep }, locale),
          className: 'bg-[#7F1D1D]/95 border-[#FCA5A5] text-[#FEF2F2] animate-pulse',
        };
      }
      if (status.isDualCrash) {
        return {
          label: t('senja.nostalgiaIndNeedPhotoDual', { stressStep: status.stressStep }, locale),
          className: 'bg-[#7C2D12]/90 border-[#FDBA74] text-[#FFEDD5]',
        };
      }
      return {
        label: status.isStressReady
          ? t('senja.nostalgiaIndNeedPhotoStress', { step: status.stressStep }, locale)
          : t('senja.nostalgiaIndNeedPhotoJoy', { step: status.joyStep }, locale),
        className: 'bg-[#7C2D12]/90 border-[#FDBA74] text-[#FFEDD5]',
      };
    }
    case 'CHARGING_STRESS':
      return {
        label: status.hasPhoto
          ? t('senja.nostalgiaIndChargingStressWithPhoto', { step: status.stressStep }, locale)
          : t('senja.nostalgiaIndChargingStressNoPhoto', { step: status.stressStep }, locale),
        className: 'bg-[#7C2D12]/80 border-[#FDBA74]/80 text-[#FFEDD5]',
      };
    case 'CHARGING_JOY':
      return {
        label: status.hasPhoto
          ? t('senja.nostalgiaIndChargingJoyWithPhoto', { step: status.joyStep }, locale)
          : t('senja.nostalgiaIndChargingJoyNoPhoto', { step: status.joyStep }, locale),
        className: 'bg-[#422006]/85 border-[#FACC15]/75 text-[#FEF08A]',
      };
    case 'IDLE_NO_PHOTO':
      return {
        label: t('senja.nostalgiaIndIdleNoPhoto', undefined, locale),
        className: 'bg-[#241711]/70 border-[#F59E0B]/60 text-[#FDE68A]',
      };
    case 'IDLE_HAS_PHOTO':
      return {
        label: t('senja.nostalgiaIndIdleHasPhoto', undefined, locale),
        className: 'bg-[#241711]/65 border-[#E2E8F0]/45 text-[#F1F5F9]',
      };
  }
};

export const SenjaCameraTray: React.FC<SenjaCameraTrayProps> = ({
  run,
  onCapturePhoto,
  onOpenAlbum,
  onOpenNostalgia,
  disabled = false,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const filmRollsLeft = run.senjaFilmRollsLeft ?? 0;
  const albumCount = run.senjaAlbum?.length ?? 0;
  const resiliencePct = run.senjaResilienceBonusPct ?? 0;
  const icebergFlat = calcSenjaIcebergFlatBonus(run.exhaustPile);
  const ruminationLeft = run.senjaRuminationTurnsLeft ?? 0;
  const nostalgiaStatus = getSenjaNostalgiaStatus(run);
  const nostalgiaReady = nostalgiaStatus.ready;
  const nostalgiaIndicator = resolveNostalgiaIndicatorView(nostalgiaStatus, locale);

  const canCapture = !disabled && filmRollsLeft > 0;
  const canNostalgia = !disabled && nostalgiaReady;

  return (
    <div
      id="senja-camera-tray"
      className="flex flex-col items-end gap-2.5 select-none pointer-events-auto"
    >
      {/* 3 Standalone Translucent Circular Controls (zero shared container box) */}
      <div className="flex items-start gap-5">
        {/* 1. POTRET (Camera Shutter Circle) */}
        <div className="flex flex-col items-center">
          <div className="relative">
            <motion.button
              id="senja-potret-btn"
              type="button"
              whileHover={canCapture ? { scale: 1.08 } : {}}
              whileTap={canCapture ? { scale: 0.94 } : {}}
              disabled={!canCapture}
              aria-label={`${t('senja.potretBtn', undefined, locale)} (${filmRollsLeft}/${SENJA_FILM_ROLLS_INIT})`}
              title={
                albumCount >= SENJA_ALBUM_MAX_SLOTS
                  ? t('senja.potretBurnWarning', undefined, locale)
                  : t('senja.potretHint', undefined, locale)
              }
              onClick={() => {
                if (!canCapture) return;
                soundManager.playCameraShutter();
                onCapturePhoto();
              }}
              className={`w-20 h-20 rounded-full border-2 flex items-center justify-center transition-colors flat-sheen touch-manipulation ${
                canCapture
                  ? 'bg-[#241711]/55 hover:bg-[#241711]/75 border-[#FAF6EE]/85 text-[#FAF6EE] cursor-pointer shadow-md'
                  : 'bg-[#241711]/25 border-[#FAF6EE]/35 text-[#FAF6EE]/45 cursor-not-allowed'
              }`}
            >
              <AnalogCameraSvg size={36} />
            </motion.button>
            <span
              className={`absolute -top-1.5 -right-1.5 px-2 py-0.5 rounded-full border-2 text-xs font-black leading-none shadow-sm pointer-events-none ${
                filmRollsLeft > 0
                  ? 'bg-[#FAF6EE] border-[#3D2614] text-[#3D2614]'
                  : 'bg-rose-100 border-rose-700 text-rose-900'
              }`}
            >
              {filmRollsLeft}/{SENJA_FILM_ROLLS_INIT}
            </span>
          </div>
          <span className="mt-1.5 text-sm font-black uppercase tracking-wider text-[#FAF6EE] drop-shadow-sm leading-none">
            {t('senja.potretBtn', undefined, locale)}
          </span>
        </div>

        {/* 2. ALBUM (Photo Stack Circle) */}
        <div className="flex flex-col items-center">
          <div className="relative">
            <motion.button
              id="senja-album-btn"
              type="button"
              whileHover={!disabled ? { scale: 1.08 } : {}}
              whileTap={!disabled ? { scale: 0.94 } : {}}
              disabled={disabled}
              aria-label={`${t('senja.albumBtn', undefined, locale)} (${albumCount}/${SENJA_ALBUM_MAX_SLOTS})`}
              onClick={() => {
                if (disabled) return;
                soundManager.playCue('open');
                onOpenAlbum();
              }}
              className={`w-20 h-20 rounded-full border-2 flex items-center justify-center transition-colors flat-sheen touch-manipulation ${
                disabled
                  ? 'bg-[#241711]/25 border-[#FAF6EE]/35 text-[#FAF6EE]/45 cursor-not-allowed'
                  : 'bg-[#241711]/55 hover:bg-[#241711]/75 border-[#FAF6EE]/85 text-[#FAF6EE] cursor-pointer shadow-md'
              }`}
            >
              <FilmAlbumSvg size={35} />
            </motion.button>
            <span
              className={`absolute -top-1.5 -right-1.5 px-2 py-0.5 rounded-full border-2 text-xs font-black leading-none shadow-sm pointer-events-none ${
                albumCount >= SENJA_ALBUM_MAX_SLOTS
                  ? 'bg-[#FEF3C7] border-[#B45309] text-[#78350F]'
                  : 'bg-[#FAF6EE] border-[#3D2614] text-[#3D2614]'
              }`}
            >
              {albumCount}/{SENJA_ALBUM_MAX_SLOTS}
            </span>
          </div>
          <span className="mt-1.5 text-sm font-black uppercase tracking-wider text-[#FAF6EE] drop-shadow-sm leading-none">
            {t('senja.albumBtn', undefined, locale)}
          </span>
        </div>

        {/* 3. NOSTALGIA (Glowing Time-Loop Circle) */}
        <div className="flex flex-col items-center">
          <div className="relative">
            <motion.button
              id="senja-nostalgia-btn"
              type="button"
              whileHover={canNostalgia ? { scale: 1.08 } : {}}
              whileTap={canNostalgia ? { scale: 0.94 } : {}}
              disabled={!canNostalgia}
              aria-label={t('senja.nostalgiaBtn', undefined, locale)}
              title={
                nostalgiaReady
                  ? t('senja.nostalgiaReadyHint', undefined, locale)
                  : t('senja.nostalgiaLockedHint', undefined, locale)
              }
              onClick={() => {
                if (!canNostalgia) return;
                soundManager.playCue('open');
                onOpenNostalgia();
              }}
              className={`w-20 h-20 rounded-full border-2 flex items-center justify-center transition-colors flat-sheen touch-manipulation ${
                canNostalgia
                  ? 'senja-nostalgia-glow bg-[#FEF3C7] border-[#F59E0B] text-[#78350F] hover:bg-[#FDE68A] cursor-pointer'
                  : 'bg-[#241711]/35 border-dashed border-[#FAF6EE]/55 text-[#FAF6EE]/70 cursor-not-allowed'
              }`}
            >
              <NostalgiaLoopSvg size={38} />
            </motion.button>
            {canNostalgia ? (
              <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full border-2 border-[#B45309] bg-[#FDE68A] text-[#78350F] flex items-center justify-center shadow-sm pointer-events-none">
                <Sparkles size={13} />
              </span>
            ) : (
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full border border-[#FAF6EE]/70 bg-[#241711]/85 text-[#FAF6EE] flex items-center justify-center shadow-sm pointer-events-none">
                <Lock size={12} />
              </span>
            )}
          </div>
          <span
            className={`mt-1.5 text-sm font-black uppercase tracking-wider drop-shadow-sm leading-none ${
              canNostalgia ? 'text-[#FDE68A]' : 'text-[#FAF6EE]/80'
            }`}
          >
            {t('senja.nostalgiaBtn', undefined, locale)}
          </span>
        </div>
      </div>

      {/* Standalone Floating Status Chips (Resiliensi, Iceberg, & active Ruminasi) */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="px-2.5 py-0.5 rounded-full bg-[#241711]/60 border border-[#FCD34D]/70 text-[#FEF3C7] text-xs font-black">
          {t('senja.resilienceBadge', { pct: resiliencePct }, locale)}
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-[#241711]/60 border border-[#7DD3FC]/70 text-[#E0F2FE] text-xs font-black">
          {t('senja.icebergBadge', { flat: icebergFlat }, locale)}
        </span>
        {ruminationLeft > 0 && (
          <span className="px-2.5 py-0.5 rounded-full bg-[#312E81]/85 border border-[#A5B4FC] text-[#E0E7FF] text-xs font-black">
            {t('senja.ruminationBadge', { turns: ruminationLeft }, locale)}
          </span>
        )}
      </div>
      {/* Dedicated Nostalgia Readiness & Stress/Joy Streak Indicator */}
      <div className="flex justify-end">
        <span
          data-testid="senja-nostalgia-indicator"
          data-nostalgia-state={nostalgiaStatus.state}
          className={`px-3 py-1 rounded-full border text-xs font-black leading-snug text-right shadow-sm ${nostalgiaIndicator.className}`}
        >
          {nostalgiaIndicator.label}
        </span>
      </div>
    </div>
  );
};
