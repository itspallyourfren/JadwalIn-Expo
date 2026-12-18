import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Info, Sparkles, X } from 'lucide-react';
import { SERUNI_NOTES, SERUNI_SCORE_MAX_SLOTS, getSeruniResonanceMultiplier } from '../data/constants';
import type { ActiveRunState, SeruniNoteType } from '../data/types';
import { t } from '../engine/i18n';
import { isSeruniGugupPanggung } from '../engine/seruniMechanics';
import { useSettingsStore } from '../store/useSettingsStore';
import { soundManager } from './AudioPlayer';
import { SERUNI_NOTE_COLORS, SeruniNoteGlyphSvg, TrebleClefSvg } from './SeruniMusicNotesSvg';

// Authentic Treble Clef C-Major vertical position (% from top inside 76px staff frame)
const NOTE_STAFF_Y_PCT: Record<SeruniNoteType, number> = {
  Si: 44, // Line 3 (middle line)
  La: 52, // Space 2
  Sol: 60, // Line 2
  Fa: 68, // Space 1
  Mi: 76, // Line 1
  Re: 84, // Space below Line 1
  Do: 92, // Ledger line below Line 1
};

const STAFF_LINE_TOPS = [14, 29, 44, 60, 76]; // 5 lines bottom-up aligns with Si(44), Sol(60), Mi(76)

type SparkParticle = {
  id: number;
  dx: number;
  dy: number;
  size: number;
  delay: number;
  originLeftPct?: number;
};

interface SeruniScoreTrayProps {
  run: ActiveRunState;
}

export const SeruniScoreTray: React.FC<SeruniScoreTrayProps> = ({ run }) => {
  const locale = useSettingsStore((s) => s.locale);
  const prefersReducedMotion = useReducedMotion();
  const [showRef, setShowRef] = useState(false);
  const [sparks, setSparks] = useState<SparkParticle[]>([]);
  const [burstToast, setBurstToast] = useState<string | null>(null);
  const [isRecoilActive, setIsRecoilActive] = useState(false);

  const slots = run.seruniScoreSlots ?? [];
  const isReady = Boolean(run.seruniIsScoreReady);
  const isGugup = isSeruniGugupPanggung(run.stats.stress);
  const noteAddedSeq = run.seruniNoteAddedSeq ?? 0;
  const explosionSeq = run.seruniExplosionSeq ?? 0;

  const prevNoteSeqRef = useRef(noteAddedSeq);
  const prevExpSeqRef = useRef(explosionSeq);

  // Play Harp audio & spawn subtle white star sparks when a new note lands
  useEffect(() => {
    if (noteAddedSeq > prevNoteSeqRef.current) {
      const latestSlot = slots[slots.length - 1];
      if (latestSlot) {
        soundManager.playSeruniNote(latestSlot.note, latestSlot.isDiscordant);
      }
      if (!prefersReducedMotion) {
        const slotIndex = Math.max(0, slots.length - 1);
        const originLeftPct = 14 + slotIndex * 11.8;
        const nextSparks: SparkParticle[] = Array.from({ length: 8 }, (_, idx) => {
          const angle = (Math.PI * 2 * idx) / 8 + (idx % 2) * 0.25;
          const dist = 18 + (idx % 3) * 12;
          return {
            id: Date.now() + idx,
            dx: Math.cos(angle) * dist,
            dy: Math.sin(angle) * dist - 6,
            size: idx % 2 === 0 ? 11 : 7,
            delay: (idx % 3) * 0.03,
            originLeftPct,
          };
        });
        setSparks(nextSparks);
        const timer = window.setTimeout(() => setSparks([]), 650);
        prevNoteSeqRef.current = noteAddedSeq;
        return () => window.clearTimeout(timer);
      }
    }
    prevNoteSeqRef.current = noteAddedSeq;
  }, [noteAddedSeq, slots, prefersReducedMotion]);

  // Play Arpeggio audio & celebratory white star burst + recoil shake on Ledakan Partitur
  useEffect(() => {
    if (explosionSeq > prevExpSeqRef.current) {
      const lastExp = run.seruniLastExplosion;
      soundManager.playSeruniExplosion(Boolean(lastExp?.isPerfectScale), lastExp?.triggeredNotes);
      const msg = lastExp?.isPerfectScale
        ? t('seruni.toastPerfectScale', undefined, locale)
        : t('seruni.toastExplosion', { joy: lastExp?.deltaJoy ?? 10 }, locale);
      setBurstToast(msg);

      if (!prefersReducedMotion) {
        setIsRecoilActive(true);
        const burstSparks: SparkParticle[] = Array.from({ length: 24 }, (_, idx) => {
          const angle = (Math.PI * 2 * idx) / 24;
          const dist = 42 + (idx % 4) * 24;
          return {
            id: Date.now() + 100 + idx,
            dx: Math.cos(angle) * dist,
            dy: Math.sin(angle) * dist - 14,
            size: idx % 3 === 0 ? 14 : idx % 2 === 0 ? 10 : 7,
            delay: (idx % 5) * 0.025,
            originLeftPct: 16 + (idx % 7) * 11,
          };
        });
        setSparks(burstSparks);
        const tRecoil = window.setTimeout(() => setIsRecoilActive(false), 450);
        const tSparks = window.setTimeout(() => setSparks([]), 850);
        const tToast = window.setTimeout(() => setBurstToast(null), 2600);
        prevExpSeqRef.current = explosionSeq;
        return () => {
          window.clearTimeout(tRecoil);
          window.clearTimeout(tSparks);
          window.clearTimeout(tToast);
        };
      }
      const tToast = window.setTimeout(() => setBurstToast(null), 2400);
      prevExpSeqRef.current = explosionSeq;
      return () => window.clearTimeout(tToast);
    }
    prevExpSeqRef.current = explosionSeq;
  }, [explosionSeq, run.seruniLastExplosion, locale, prefersReducedMotion]);

  // Count duplicate valid notes for live resonance hint & combo shadow boxes
  const validCounts = slots.reduce<Record<string, number>>((acc, s) => {
    if (!s.isDiscordant) acc[s.note] = (acc[s.note] ?? 0) + 1;
    return acc;
  }, {});
  const maxDupCount = Object.values(validCounts).reduce((m, c) => Math.max(m, c), 0);
  const duoNotesCount = Object.values(validCounts).filter((c) => c === 2).length;
  const hasDuo = maxDupCount >= 2;
  const hasTrioPlus = maxDupCount >= 3;
  const trioMultLabel = maxDupCount >= 5 ? '7x' : maxDupCount === 4 ? '5x' : '3.5x';
  const uniqueNotesCount = SERUNI_NOTES.filter((n) => (validCounts[n] ?? 0) >= 1).length;
  const isPerfectScale = uniqueNotesCount === SERUNI_NOTES.length;
  const siCount = validCounts['Si'] ?? 0;
  const hasSi = siCount > 0;

  const statusText = isReady
    ? t('seruni.scoreReadyStatus', undefined, locale)
    : isGugup
    ? t('seruni.stageFrightStatus', undefined, locale)
    : slots.length === 6
    ? t('seruni.scoreSixStatus', undefined, locale)
    : t('seruni.scoreFillStatus', { count: slots.length }, locale);

  return (
    <div className="relative z-20 w-[540px] max-w-[92vw] flex flex-col items-end pointer-events-auto select-none">
      {/* Explosion Toast Banner */}
      <AnimatePresence>
        {burstToast && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.92 }}
            animate={{ opacity: 1, y: -4, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            className="mb-1 px-4 py-1 rounded-full bg-[#FEFCE8] border-2 border-[#B45309] text-[#78350F] text-xs font-black tracking-wide flex items-center gap-1.5 shadow-sm"
          >
            <Sparkles size={14} className="text-[#B45309]" />
            <span>{burstToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Transparent Tabletop 5-Line Treble Clef Staff */}
      <motion.div
        animate={
          isRecoilActive && !prefersReducedMotion
            ? { x: [0, -5, 5, -3, 3, 0], y: [0, -3, 2, -2, 0], scale: [1, 1.03, 0.99, 1] }
            : { x: 0, y: 0, scale: 1 }
        }
        transition={{ duration: 0.42 }}
        className="relative w-full bg-transparent px-3 pt-1 pb-1.5"
      >
        {/* Top Classical Sheet-Music Editorial Header (Sharp Parchment Nameplate + Plus Jakarta Sans) */}
        <div className="flex items-center justify-between gap-2 mb-1 pl-10 pr-2 border-b border-[#FAF6EE]/35 pb-1">
          <span
            className={`px-2.5 py-0.5 rounded-[2px] text-xs font-extrabold tracking-wide border border-l-[3px] ${
              isReady || slots.length === 6
                ? 'bg-[#FEF3C7]/95 border-[#D97706] border-l-[#92400E] text-[#78350F]'
                : isGugup
                ? 'bg-rose-100/95 border-rose-500 border-l-rose-700 text-rose-900'
                : 'bg-[#FAF6EE]/95 border-[#3D2614]/40 border-l-[#3D2614] text-[#241711]'
            }`}
          >
            {statusText}
          </span>
          <button
            type="button"
            onClick={() => setShowRef((v) => !v)}
            className="shrink-0 px-2.5 py-0.5 rounded-[2px] bg-[#FAF6EE]/95 hover:bg-[#FEF3C7] border border-[#3D2614]/40 text-[#241711] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
            title={t('seruni.guideTitle', undefined, locale)}
          >
            <Info size={13} className="text-[#6B4423]" />
            <span>{t('seruni.notesInfoBtn', undefined, locale)}</span>
          </button>
        </div>

        {/* 5 Horizontal Treble Staff Lines + Clef + 7 Pitch Slots */}
        <div className="relative h-[74px] w-full flex items-stretch">
          {/* Authentic 5 Horizontal Lines (subtle crisp ivory ink on dark wood tabletop) */}
          {STAFF_LINE_TOPS.map((topPct, lineIdx) => (
            <div
              key={lineIdx}
              className={`absolute left-2 right-2 h-[1.5px] pointer-events-none ${
                isReady ? 'bg-[#FDE68A]/90' : 'bg-[#FAF6EE]/65'
              }`}
              style={{ top: `${topPct}%` }}
            />
          ))}

          {/* Left Treble Clef Anchor */}
          <div className="relative z-10 w-10 shrink-0 flex items-center justify-center">
            <TrebleClefSvg size={28} color={isReady ? '#FDE68A' : '#FAF6EE'} />
          </div>

          {/* 7 Musical Note Slots at Accurate C-Major Vertical Positions */}
          <div className="relative z-10 flex-1 grid grid-cols-7 gap-1">
            {Array.from({ length: SERUNI_SCORE_MAX_SLOTS }, (_, slotIdx) => {
              const slot = slots[slotIdx];
              const yPct = slot ? NOTE_STAFF_Y_PCT[slot.note] : 52;
              const palette = slot ? SERUNI_NOTE_COLORS[slot.note] : null;
              return (
                <div key={slotIdx} className="relative h-full flex flex-col items-center">
                  {slot ? (
                    <motion.div
                      initial={{ scale: 0.4, opacity: 0, y: -12 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                      style={{ top: `${yPct}%` }}
                      title={`${slot.note}${slot.isDiscordant ? ' (Nada Sumbang · 0 Efek)' : ''}`}
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center border-2 shadow-xs"
                        style={{
                          backgroundColor: slot.isDiscordant ? '#FFF1F2' : palette?.bg,
                          borderColor: slot.isDiscordant ? '#9F1239' : palette?.fill,
                        }}
                      >
                        <SeruniNoteGlyphSvg note={slot.note} isDiscordant={slot.isDiscordant} size={22} />
                      </div>
                    </motion.div>
                  ) : (
                    <div
                      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border border-dashed border-[#FAF6EE]/55 bg-[#1E140B]/30"
                      style={{ top: '52%' }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Crisp White 4-Point Star Spark VFX Layer */}
          <AnimatePresence>
            {sparks.map((sp) => (
              <motion.svg
                key={sp.id}
                initial={{ opacity: 1, scale: 0.4, x: 0, y: 0, rotate: 0 }}
                animate={{ opacity: 0, scale: 1.25, x: sp.dx, y: sp.dy, rotate: 45 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.65, delay: sp.delay, ease: 'easeOut' }}
                width={sp.size}
                height={sp.size}
                viewBox="0 0 16 16"
                className="pointer-events-none absolute top-1/2 z-30"
                style={{ left: `${sp.originLeftPct ?? 50}%` }}
              >
                <path
                  d="M8 0L9.8 6.2L16 8L9.8 9.8L8 16L6.2 9.8L0 8L6.2 6.2L8 0Z"
                  fill="#FFFFFF"
                  stroke="#FDE68A"
                  strokeWidth="0.8"
                />
              </motion.svg>
            ))}
          </AnimatePresence>
        </div>

        {/* Bottom Slot Labels Aligned Cleanly Below the Staff Lines */}
        <div className="mt-1 pl-10 grid grid-cols-7 gap-1">
          {Array.from({ length: SERUNI_SCORE_MAX_SLOTS }, (_, slotIdx) => {
            const slot = slots[slotIdx];
            const palette = slot ? SERUNI_NOTE_COLORS[slot.note] : null;
            const dupCount = slot && !slot.isDiscordant ? validCounts[slot.note] ?? 1 : 0;
            return (
              <div key={slotIdx} className="flex justify-center">
                {slot ? (
                  <span
                    className="px-2 py-0.5 rounded-[2px] text-xs font-black leading-none border"
                    style={{
                      backgroundColor: slot.isDiscordant ? '#FFF1F2' : palette?.bg,
                      borderColor: slot.isDiscordant ? '#9F1239' : palette?.border,
                      color: slot.isDiscordant ? '#9F1239' : palette?.ink,
                    }}
                  >
                    {slot.isDiscordant ? '♭✕' : `${slot.note}${dupCount > 1 ? ` ×${dupCount}` : ''}`}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-[2px] text-xs font-bold text-[#FAF6EE]/85 bg-[#1E140B]/45 leading-none">
                    {slotIdx + 1}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Live Combo Shadow Boxes (Inactive = Sunken Dim Dark | Active = Lit Warm Contrast) */}
        <div className="mt-1.5 pl-10 grid grid-cols-4 gap-1.5">
          {[
            {
              key: 'duo',
              label: t('seruni.comboDuoLabel', undefined, locale),
              meta: duoNotesCount > 0 ? `×${duoNotesCount}` : '2x',
              active: hasDuo,
              activeCls: 'bg-[#FEF3C7] border-[#F59E0B] text-[#78350F] shadow-sm font-black',
            },
            {
              key: 'trio',
              label: t('seruni.comboTrioLabel', undefined, locale),
              meta: hasTrioPlus ? trioMultLabel : '3.5–7x',
              active: hasTrioPlus,
              activeCls: 'bg-[#FCE7F3] border-[#DB2777] text-[#831843] shadow-sm font-black',
            },
            {
              key: 'scale',
              label: t('seruni.comboScaleLabel', undefined, locale),
              meta: `${uniqueNotesCount}/7`,
              active: isPerfectScale,
              activeCls: 'bg-[#D1FAE5] border-[#059669] text-[#065F46] shadow-sm font-black',
            },
            {
              key: 'si',
              label: t('seruni.comboSiLabel', undefined, locale),
              meta: hasSi ? `×${siCount}` : '🎲',
              active: hasSi,
              activeCls: 'bg-[#FEF9C3] border-[#CA8A04] text-[#713F12] shadow-sm font-black',
            },
          ].map((box) => (
            <div
              key={box.key}
              className={`px-2 py-1 rounded-[3px] border text-xs leading-tight flex items-center justify-between gap-1 transition-colors ${
                box.active
                  ? box.activeCls
                  : 'bg-[#1A0F0A]/55 border-[#FAF6EE]/15 text-[#FAF6EE]/45 shadow-[inset_0_1px_3px_rgba(0,0,0,0.55)] font-semibold'
              }`}
              title={`${box.label} (${box.active ? t('seruni.comboActiveTag', undefined, locale) : t('seruni.comboLockedTag', undefined, locale)})`}
            >
              <span className="truncate">{box.label}</span>
              <span className="shrink-0 font-black">{box.meta}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Compact Notebook Popover for Live Resonance & Solfege Effects */}
      <AnimatePresence>
        {showRef && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute top-full right-0 mt-2 w-[500px] max-w-full rounded-xl bg-[#FAF6EE] border-2 border-[#3D2614] p-3.5 text-left text-xs text-[#3D2614] shadow-lg z-40"
          >
            <div className="flex items-center justify-between border-b border-[#D4C3A3] pb-1.5 mb-2">
              <span className="font-black text-sm text-[#3D2614]">
                {t('seruni.guideTitle', undefined, locale)}
              </span>
              <button
                type="button"
                onClick={() => setShowRef(false)}
                className="p-1 rounded hover:bg-[#F5EFE6] text-[#3D2614] cursor-pointer"
                aria-label={t('seruni.guideClose', undefined, locale)}
              >
                <X size={15} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-bold text-xs">
              <div className="text-[#9F1239]">{t('seruni.guideDo', undefined, locale)}</div>
              <div className="text-[#92400E]">{t('seruni.guideRe', undefined, locale)}</div>
              <div className="text-[#065F46]">{t('seruni.guideMi', undefined, locale)}</div>
              <div className="text-[#075985]">{t('seruni.guideFa', undefined, locale)}</div>
              <div className="text-[#5B21B6]">{t('seruni.guideSol', undefined, locale)}</div>
              <div className="text-[#9D174D]">{t('seruni.guideLa', undefined, locale)}</div>
              <div className="col-span-2 text-[#854D0E]">
                {t('seruni.guideSi', undefined, locale)}
              </div>
            </div>
            <div className="mt-2 pt-1.5 border-t border-[#D4C3A3] flex flex-wrap gap-2 text-xs font-black">
              {Object.entries(validCounts).map(([note, count]) => (
                <span key={note} className="px-2 py-0.5 rounded bg-[#F5EFE6] border border-[#D4C3A3]">
                  {note}: {count}x → {getSeruniResonanceMultiplier(count)}x
                </span>
              ))}
              {Object.keys(validCounts).length === 0 && (
                <span className="text-[#6B4E37] font-semibold">
                  {t('seruni.guideResonance', undefined, locale)}
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
