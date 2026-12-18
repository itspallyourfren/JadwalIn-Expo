import React from 'react';
import type { LocaleId } from '../data/locales/types';
import type { SeruniNoteType } from '../data/types';

export const SERUNI_NOTE_COLORS: Record<
  SeruniNoteType,
  { fill: string; ink: string; border: string; bg: string }
> = {
  Do: { fill: '#E11D48', ink: '#9F1239', border: '#FDA4AF', bg: '#FFF1F2' },
  Re: { fill: '#D97706', ink: '#92400E', border: '#FCD34D', bg: '#FFFBEB' },
  Mi: { fill: '#059669', ink: '#065F46', border: '#6EE7B7', bg: '#ECFDF5' },
  Fa: { fill: '#0284C7', ink: '#075985', border: '#7DD3FC', bg: '#F0F9FF' },
  Sol: { fill: '#7C3AED', ink: '#5B21B6', border: '#C4B5FD', bg: '#F5F3FF' },
  La: { fill: '#DB2777', ink: '#9D174D', border: '#F9A8D4', bg: '#FDF2F8' },
  Si: { fill: '#CA8A04', ink: '#854D0E', border: '#FDE047', bg: '#FEFCE8' },
};

export const TrebleClefSvg: React.FC<{ size?: number; color?: string; className?: string }> = ({
  size = 28,
  color = '#FAF6EE',
  className = '',
}) => (
  <svg
    width={size}
    height={size * 1.45}
    viewBox="0 0 36 52"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M21 44C21 47.5 18 49.5 15 48.5C12.5 47.5 11.5 44.5 13 42.5C14.5 40.5 17.5 41.5 17.5 44"
      stroke={color}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M20.5 43.5L17.5 9.5C17.2 5.8 19.6 3 22.3 3.3C24.8 3.6 26.2 7 24.4 10.5C22.2 14.8 11.5 21 10.5 28.5C9.7 34.4 14.5 38.5 20.5 38C25.8 37.5 28.5 33 27.2 28.5C26 24.2 21.5 22.2 17.6 24.2C14.8 25.6 14 29 15.5 31.8"
      stroke={color}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SeruniNoteGlyphSvg: React.FC<{
  note: SeruniNoteType;
  isDiscordant?: boolean;
  size?: number;
  lightStroke?: boolean;
}> = ({ note, isDiscordant = false, size = 26, lightStroke = false }) => {
  const palette = SERUNI_NOTE_COLORS[note];
  const color = isDiscordant ? '#9F1239' : lightStroke ? '#FAF6EE' : palette.fill;
  const accent = isDiscordant ? '#FB7185' : lightStroke ? '#FDE68A' : palette.fill;

  if (isDiscordant) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <ellipse cx="10.5" cy="20" rx="5.2" ry="3.8" transform="rotate(-18 10.5 20)" fill={color} />
        <path d="M15 20V5" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
        <path d="M7 7L21 21M21 7L7 21" stroke="#FFF1F2" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M7 7L21 21M21 7L7 21" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  switch (note) {
    case 'Do':
      // Eighth note (quaver) with soft flag
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <line x1="4" y1="20" x2="18" y2="20" stroke={accent} strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <ellipse cx="10.5" cy="20" rx="5" ry="3.7" transform="rotate(-20 10.5 20)" fill={color} />
          <path d="M14.8 19V5.5C14.8 5.5 20.5 7.5 20.8 12.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'Re':
      // Quarter note (solid head + vertical stem)
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <ellipse cx="11.5" cy="20" rx="5.2" ry="3.8" transform="rotate(-20 11.5 20)" fill={color} />
          <path d="M16 19V5.5" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'Mi':
      // Half note (open hollow oval head + stem)
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <ellipse
            cx="11.5"
            cy="20"
            rx="4.8"
            ry="3.4"
            transform="rotate(-20 11.5 20)"
            fill="#FAF6EE"
            stroke={color}
            strokeWidth="2.4"
          />
          <path d="M15.8 19V5.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'Fa':
      // Beamed pair of eighth notes
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <ellipse cx="7.5" cy="21" rx="3.9" ry="2.9" transform="rotate(-18 7.5 21)" fill={color} />
          <ellipse cx="18.5" cy="19.5" rx="3.9" ry="2.9" transform="rotate(-18 18.5 19.5)" fill={color} />
          <path d="M10.8 20V8L21.8 6.5V18.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10.8 11.5L21.8 10" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'Sol':
      // Double sixteenth beamed note motif
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <ellipse cx="6.5" cy="21" rx="3.5" ry="2.6" transform="rotate(-18 6.5 21)" fill={color} />
          <ellipse cx="14" cy="20" rx="3.5" ry="2.6" transform="rotate(-18 14 20)" fill={color} />
          <ellipse cx="21.5" cy="19" rx="3.5" ry="2.6" transform="rotate(-18 21.5 19)" fill={color} />
          <path d="M9.5 20.5V7.5L24.5 5.5V18.5" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M17 20V6.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'La':
      // Whole diamond luminous note
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <ellipse cx="14" cy="16" rx="7" ry="4.8" transform="rotate(-14 14 16)" stroke={color} strokeWidth="2.8" fill="#FAF6EE" />
          <ellipse cx="14" cy="16" rx="3" ry="1.8" transform="rotate(-14 14 16)" fill={color} />
        </svg>
      );
    case 'Si':
      // Crowned Wildcard note with 4-point star
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <ellipse cx="10.5" cy="20.5" rx="4.9" ry="3.6" transform="rotate(-20 10.5 20.5)" fill={color} />
          <path d="M14.8 19.5V6.5C14.8 6.5 20.5 8 21 12" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M21 2.5L22 5.3L24.8 6.3L22 7.3L21 10.1L20 7.3L17.2 6.3L20 5.3L21 2.5Z"
            fill={accent}
            stroke="#92400E"
            strokeWidth="0.9"
          />
        </svg>
      );
  }
};

export const SeruniCardNoteBadge: React.FC<{
  note?: SeruniNoteType | null;
  isScoreReady?: boolean;
  isGugup?: boolean;
  locale?: LocaleId;
}> = ({ note, isScoreReady = false, isGugup = false, locale = 'id' }) => {
  if (isScoreReady) {
    const label =
      locale === 'zh' ? '指挥!' : locale === 'ja' ? '指揮!' : locale === 'es-MX' ? '¡DIRECTORA!' : locale === 'id' ? 'KONDUKTOR!' : 'CONDUCT!';
    return (
      <div
        className="pointer-events-none absolute top-2 right-3 z-30 rotate-2 select-none"
        title={label}
      >
        <div className="mx-auto -mb-1 h-2 w-7 -rotate-3 border-x border-[#BFA378]/80 bg-[#E6D3B1]/95" />
        <div
          className="flex items-center gap-1.5 rounded-[3px] border-[1.5px] border-[#92400E] border-l-4 border-l-[#B45309] bg-[#F9EAC3] px-2.5 py-1 text-[#5C2D0C] shadow-[2px_3px_0_rgba(61,38,20,0.24)]"
          style={{ fontFamily: "'Comfortaa', cursive, sans-serif" }}
        >
          <TrebleClefSvg size={13} color="#92400E" />
          <span className="text-xs font-extrabold tracking-wide leading-none">{label}</span>
        </div>
      </div>
    );
  }

  if (isGugup) {
    const mutedLabel =
      locale === 'zh' ? '怯场' : locale === 'ja' ? 'あがり' : locale === 'es-MX' ? 'Muda' : locale === 'id' ? 'Gugup' : 'Muted';
    return (
      <div className="pointer-events-none absolute top-2 right-3 z-30 rotate-2 select-none">
        <div className="mx-auto -mb-1 h-2 w-6 -rotate-2 border-x border-[#BFA378]/80 bg-[#E6D3B1]/95" />
        <div
          className="flex items-center gap-1 rounded-[3px] border-[1.5px] border-[#991B1B] border-l-4 border-l-[#DC2626] bg-[#FDF2F2] px-2 py-0.5 text-[#7F1D1D] shadow-[2px_2px_0_rgba(61,38,20,0.2)]"
          style={{ fontFamily: "'Comfortaa', cursive, sans-serif" }}
        >
          <span className="text-xs font-extrabold leading-none">♪✕ {mutedLabel}</span>
        </div>
      </div>
    );
  }

  if (!note) return null;
  const palette = SERUNI_NOTE_COLORS[note];
  return (
    <div className="pointer-events-none absolute top-2 right-3 z-30 rotate-2 select-none">
      <div className="mx-auto -mb-1 h-2 w-6 -rotate-2 border-x border-[#BFA378]/80 bg-[#E6D3B1]/95" />
      <div
        className="flex items-center gap-1 rounded-[3px] border-[1.5px] border-[#5C3D28] border-l-4 bg-[#FAF6EE] px-2 py-0.5 text-[#3D2614] shadow-[2px_3px_0_rgba(61,38,20,0.22)]"
        style={{
          borderLeftColor: palette.fill,
          fontFamily: "'Comfortaa', cursive, sans-serif",
        }}
      >
        <SeruniNoteGlyphSvg note={note} size={17} />
        <span className="text-xs font-extrabold tracking-wide leading-none" style={{ color: palette.ink }}>
          {note}
        </span>
      </div>
    </div>
  );
};
