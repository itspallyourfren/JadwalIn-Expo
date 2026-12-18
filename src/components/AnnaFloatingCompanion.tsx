// src/components/AnnaFloatingCompanion.tsx - Reactive Auto-Popup Companion Bubble
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { evaluateAnnaCompanionSpeech } from '../engine/annaCompanion';
import {
  ANNA_SQUARE_SPRITES,
  type AnnaBubbleTone,
  type AnnaSpeechEntry,
} from '../data/annaCompanionData';
import type { GuidebookChapterId } from '../data/locales/guidebookTypes';
import { soundManager } from './AudioPlayer';

/**
 * Format teks dialog Anna dengan highlight warna kanonik game untuk istilah stat/mekanik:
 * - Stres: #FF3600 (Merah)
 * - Joy: #EAB308 / #CA8A04 (Kuning Emas pekat agar kontras di latar kertas)
 * - Energi: #3B82F6 (Biru)
 * - Pemahaman: #EA580C (Oranye)
 * - Progres / Tugas: #DB2777 (Pink Magenta)
 * - Beban Mental: #7C3AED (Ungu)
 */
const renderHighlightedMessage = (text: string) => {
  // Regex mencari kata kunci stat & mekanik (multi-bahasa: id, en, en-slang, zh, ja, es-MX)
  const regex =
    /(stres(?:mu)?|stress|estrés|压力|ストレス|joy(?:mu)?|ánimo|alegría|心情|喜悦|やる気|モチベ|energi(?:mu)?|energy|energia|energía|pila|batería|stamina|精力|体力|スタミナ|pemahaman(?:nya)?|understanding|comprensión|理解度|progres(?:nya)?|progress|tugas(?:mu)?|tasks?|tareas?|任务|进度|課題|進捗|beban mental(?:mu)?|mental burden|carga mental|心理负担|精神的負担|メンタル|aturan 85%|85% (?:clutch )?rule|regla del 85%|85%冲刺法则|85%交差大招|85%ルール|85%提出ルール|chapter|presensi|attendance|bolos|absence|faltas?|ausencia|旷课|欠席|サボっ?|rehat|istirahat|rest|descans[oar]?|pestañita|休息|摸鱼|息抜き|ひと休み|チル|pomodoro|potret|snap|fotografiar|拍照|撮影|album|アルバム|相册)/gi;

  const parts = text.split(regex);

  return parts.map((part, i) => {
    const lower = part.toLowerCase();
    if (
      lower.startsWith('stres') ||
      lower === 'stress' ||
      lower === 'estrés' ||
      lower === '压力' ||
      lower === 'ストレス'
    ) {
      return (
        <span key={i} className="text-[#FF3600] font-black underline decoration-[#FF3600]/40">
          {part}
        </span>
      );
    }
    if (
      lower.startsWith('joy') ||
      lower === 'ánimo' ||
      lower === 'alegría' ||
      lower === '心情' ||
      lower === '喜悦' ||
      lower === 'やる気' ||
      lower === 'モチベ'
    ) {
      return (
        <span key={i} className="text-[#B45309] font-black underline decoration-[#B45309]/40">
          {part}
        </span>
      );
    }
    if (
      lower.startsWith('energi') ||
      lower === 'energy' ||
      lower === 'pila' ||
      lower === 'batería' ||
      lower === 'stamina' ||
      lower === '精力' ||
      lower === '体力' ||
      lower === 'スタミナ'
    ) {
      return (
        <span key={i} className="text-[#2563EB] font-black underline decoration-[#2563EB]/40">
          {part}
        </span>
      );
    }
    if (
      lower.startsWith('pemahaman') ||
      lower === 'understanding' ||
      lower === 'comprensión' ||
      lower === '理解度'
    ) {
      return (
        <span key={i} className="text-[#EA580C] font-black">
          {part}
        </span>
      );
    }
    if (
      lower.startsWith('progres') ||
      lower === 'progress' ||
      lower.startsWith('tugas') ||
      lower.startsWith('task') ||
      lower.startsWith('tarea') ||
      lower === '任务' ||
      lower === '进度' ||
      lower === '課題' ||
      lower === '進捗'
    ) {
      return (
        <span key={i} className="text-[#DB2777] font-black">
          {part}
        </span>
      );
    }
    if (
      lower.includes('beban') ||
      lower.includes('burden') ||
      lower.includes('carga') ||
      lower.includes('负担') ||
      lower.includes('負担') ||
      lower.includes('メンタル')
    ) {
      return (
        <span key={i} className="text-[#7C3AED] font-black">
          {part}
        </span>
      );
    }
    if (
      lower.includes('85%') ||
      lower.includes('chapter')
    ) {
      return (
        <span key={i} className="text-[#B45309] font-black">
          {part}
        </span>
      );
    }
    if (
      lower.includes('presensi') ||
      lower.includes('attendance') ||
      lower.includes('bolos') ||
      lower.includes('absence') ||
      lower.includes('falta') ||
      lower.includes('ausencia') ||
      lower.includes('旷课') ||
      lower.includes('欠席') ||
      lower.includes('サボ')
    ) {
      return (
        <span key={i} className="text-[#DC2626] font-black">
          {part}
        </span>
      );
    }
    if (
      lower.includes('rehat') ||
      lower.includes('istirahat') ||
      lower.includes('rest') ||
      lower.includes('descans') ||
      lower.includes('pestañita') ||
      lower.includes('休息') ||
      lower.includes('摸鱼') ||
      lower.includes('息抜き') ||
      lower.includes('ひと休み') ||
      lower.includes('チル')
    ) {
      return (
        <span key={i} className="text-[#059669] font-black">
          {part}
        </span>
      );
    }
    if (lower.includes('pomodoro')) {
      return (
        <span key={i} className="text-[#4338CA] font-black">
          {part}
        </span>
      );
    }
    if (
      lower === 'potret' ||
      lower === 'snap' ||
      lower === 'fotografiar' ||
      lower === '拍照' ||
      lower === '撮影' ||
      lower === 'album' ||
      lower === 'アルバム' ||
      lower === '相册'
    ) {
      return (
        <span key={i} className="text-[#C2410C] font-black underline decoration-[#C2410C]/40">
          {part}
        </span>
      );
    }
    return part;
  });
};

const BUBBLE_TONE_STYLES: Record<
  AnnaBubbleTone,
  {
    container: string;
    headerBar: string;
    badge: string;
    speakerText: string;
    closeText: string;
    bodyText: string;
    tailOuter: string;
    tailInner: string;
    avatarRing: string;
    actionBtn: string;
  }
> = {
  normal: {
    container: 'bg-[#FFFDF9] border-2 border-[#8C6D53] shadow-[0_4px_12px_rgba(36,23,17,0.18)]',
    headerBar: 'pb-1 mb-1.5 border-b border-[#D4C3A3]/50',
    badge: 'bg-[#EADBCE] text-[#5C3D24] border border-[#CBB59D]',
    speakerText: 'text-[#8C6D53]',
    closeText: 'text-[#A38262]',
    bodyText: 'text-[#3D2614]',
    tailOuter: 'border-l-[#8C6D53]',
    tailInner: 'border-l-[#FFFDF9]',
    avatarRing: 'border-2 border-[#8C6D53] bg-[#FAF6EE] ring-2 ring-[#EADBCE]/80',
    actionBtn: 'bg-[#F5EFE6] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]',
  },
  tip: {
    container: 'bg-[#EFF6FF] border-[2.5px] border-[#2563EB] shadow-[0_4px_12px_rgba(29,78,216,0.20)]',
    headerBar: 'bg-[#1D4ED8] -mx-3.5 -mt-3.5 px-3.5 py-1.5 rounded-t-[13px] mb-2',
    badge: 'bg-[#DBEAFE] text-[#1E3A8A] border border-[#93C5FD]',
    speakerText: 'text-[#FAF6EE]',
    closeText: 'text-[#BFDBFE]',
    bodyText: 'text-[#1E293B]',
    tailOuter: 'border-l-[#2563EB]',
    tailInner: 'border-l-[#EFF6FF]',
    avatarRing: 'border-[3px] border-[#2563EB] bg-[#EFF6FF]',
    actionBtn: 'bg-[#DBEAFE] text-[#1E40AF] border-[#93C5FD] hover:bg-[#BFDBFE]',
  },
  warning: {
    container: 'bg-[#FFFBEB] border-[3px] border-[#D97706] shadow-[0_4px_12px_rgba(180,83,9,0.22)]',
    headerBar: 'bg-[#D97706] -mx-3.5 -mt-3.5 px-3.5 py-1.5 rounded-t-[13px] mb-2',
    badge: 'bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D]',
    speakerText: 'text-[#FFFBEB]',
    closeText: 'text-[#FDE68A]',
    bodyText: 'text-[#451A03]',
    tailOuter: 'border-l-[#D97706]',
    tailInner: 'border-l-[#FFFBEB]',
    avatarRing: 'border-[3px] border-[#D97706] bg-[#FFFBEB]',
    actionBtn: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B] hover:bg-[#FDE68A]',
  },
  danger: {
    container: 'bg-[#FEF2F2] border-[3px] border-[#DC2626] shadow-[0_6px_16px_rgba(185,28,28,0.28)]',
    headerBar: 'bg-[#DC2626] -mx-3.5 -mt-3.5 px-3.5 py-1.5 rounded-t-[13px] mb-2',
    badge: 'bg-[#FEF08A] text-[#991B1B] border border-[#FACC15]',
    speakerText: 'text-[#FEF08A]',
    closeText: 'text-[#FECACA]',
    bodyText: 'text-[#450A0A]',
    tailOuter: 'border-l-[#DC2626]',
    tailInner: 'border-l-[#FEF2F2]',
    avatarRing: 'border-[3px] border-[#DC2626] bg-[#FEF2F2]',
    actionBtn: 'bg-[#FEE2E2] text-[#991B1B] border-[#F87171] hover:bg-[#FECACA]',
  },
};

export interface AnnaFloatingCompanionProps {
  onOpenGuidebook?: (chapter?: GuidebookChapterId) => void;
}

export const AnnaFloatingCompanion: React.FC<AnnaFloatingCompanionProps> = ({ onOpenGuidebook }) => {
  const currentRun = useGameStore((s) => s.currentRun);
  const locale = useSettingsStore((s) => s.locale);
  const [currentSpeech, setCurrentSpeech] = useState<AnnaSpeechEntry | null>(null);
  const lastSpeechBabakRef = useRef<{ cycle: number; phase: any } | null>(null);
  const triggeredIdsRef = useRef<Set<string>>(new Set());
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasReadyTask = Boolean(
    currentRun?.activeTasks?.some((t) => t.status === 'ACTIVE' && t.progress >= t.targetProgress)
  );

  useEffect(() => {
    if (!currentRun) {
      setCurrentSpeech(null);
      return;
    }

    const speech = evaluateAnnaCompanionSpeech(
      currentRun,
      lastSpeechBabakRef.current,
      triggeredIdsRef.current,
      locale
    );

    if (speech) {
      triggeredIdsRef.current.add(speech.id);
      lastSpeechBabakRef.current = { cycle: currentRun.cycle, phase: currentRun.phase };
      setCurrentSpeech(speech);
      soundManager.playCue(speech.tone === 'danger' ? 'warning' : 'info');

      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);

      const durationMs = speech.tone === 'danger' ? 12000 : 9000;
      dismissTimerRef.current = setTimeout(() => {
        setCurrentSpeech(null);
      }, durationMs);
    }
  }, [
    currentRun?.cycle,
    currentRun?.phase,
    currentRun?.stats.stress,
    currentRun?.stats.energy,
    currentRun?.stats.joy,
    currentRun?.burnoutStreak,
    currentRun?.apathyStreak,
    currentRun?.absenceCount,
    currentRun?.senjaRuminationTurnsLeft,
    currentRun?.senjaFilmRollsLeft,
    hasReadyTask,
    locale,
  ]);

  const handleDismiss = () => {
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
    soundManager.playSfx('click');
    setCurrentSpeech(null);
  };

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, []);

  const topOffsetClass =
    currentRun?.characterId === 'CHR-13' || currentRun?.characterId === 'CHR-14'
      ? 'top-[306px]'
      : 'top-[140px]';

  return (
    <div className={`absolute right-8 ${topOffsetClass} z-35 pointer-events-none select-none flex items-start gap-3.5 transition-all duration-200`}>
      <AnimatePresence mode="wait">
        {currentSpeech && (() => {
          const tone: AnnaBubbleTone = currentSpeech.tone ?? 'normal';
          const toneStyle = BUBBLE_TONE_STYLES[tone];
          const isDanger = tone === 'danger';
          return (
            <motion.div
              key={currentSpeech.id}
              initial={isDanger ? { opacity: 0, x: 16, scale: 0.94 } : { opacity: 0, y: -8, scale: 0.95 }}
              animate={isDanger ? { opacity: 1, x: [0, -6, 6, -4, 4, 0], scale: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={isDanger ? { duration: 0.35 } : { type: 'spring', stiffness: 350, damping: 26 }}
              onClick={handleDismiss}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-start gap-3.5 pointer-events-auto cursor-pointer group"
              title={locale === 'id' ? 'Klik untuk menutup pesan Anna' : 'Click to dismiss'}
            >
              {/* Visual Manga/Anime Speech Bubble (Multi-Variant Urgency Themes) */}
              <div className={`relative w-84 rounded-2xl p-3.5 transition-colors ${toneStyle.container}`}>
                <div className={`flex items-center justify-between ${toneStyle.headerBar}`}>
                  <span className={`text-sm font-black tracking-wide ${toneStyle.speakerText}`}>
                    {currentSpeech.title || 'Anna'}
                  </span>
                  <span className={`text-xs font-bold opacity-85 group-hover:opacity-100 transition-opacity ${toneStyle.closeText}`}>
                    {locale === 'zh' ? '点击关闭 ✕' : locale === 'ja' ? 'クリックで閉じる ✕' : locale === 'es-MX' ? 'Click para cerrar ✕' : (locale === 'en' || locale === 'en-slang') ? 'Click to close ✕' : 'Klik untuk tutup ✕'}
                  </span>
                </div>

                {currentSpeech.badgeText && (
                  <div className="mb-1.5">
                    <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-black uppercase tracking-wider ${toneStyle.badge}`}>
                      {currentSpeech.badgeText}
                    </span>
                  </div>
                )}

                <p className={`text-sm font-bold leading-relaxed ${toneStyle.bodyText}`}>
                  {renderHighlightedMessage(currentSpeech.message)}
                </p>

                {currentSpeech.actionLabel && onOpenGuidebook && (
                  <div className="mt-2.5 pt-2 border-t border-black/10 flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDismiss();
                        onOpenGuidebook(currentSpeech.targetChapter);
                      }}
                      className={`px-3 py-1 rounded-lg border text-xs font-black flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95 ${toneStyle.actionBtn}`}
                    >
                      <BookOpen size={13} />
                      <span>{currentSpeech.actionLabel}</span>
                    </button>
                  </div>
                )}

                {/* Speech Bubble Tail pointing right to Anna's circle */}
                <div className={`absolute top-5 -right-2 w-0 h-0 border-solid border-l-8 border-y-6 border-y-transparent ${toneStyle.tailOuter}`} />
                <div className={`absolute top-5 -right-[6px] w-0 h-0 border-solid border-l-7 border-y-5 border-y-transparent ${toneStyle.tailInner}`} />
              </div>

              {/* 1:1 Circle Mascot Avatar */}
              <motion.div
                initial={{ scale: 0.85 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.85 }}
                transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                className={`relative w-20 h-20 rounded-full overflow-hidden shadow-[0_4px_12px_rgba(36,23,17,0.18)] shrink-0 transition-all ${toneStyle.avatarRing}`}
              >
                <img
                  src={ANNA_SQUARE_SPRITES[currentSpeech.pose] || ANNA_SQUARE_SPRITES.biasa}
                  alt="Anna"
                  className="w-full h-full object-cover object-center"
                />
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
};
