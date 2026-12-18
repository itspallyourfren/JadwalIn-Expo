// src/components/LectureSlot.tsx - Mandatory Lecture Modal with GlassPanel
import React from 'react';
import { motion } from 'framer-motion';
import { GraduationCap, AlertCircle, Check, X, Sparkles } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import { ModalBackdrop } from './ModalBackdrop';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tCourse, tPhase } from '../engine/i18n';

interface LectureSlotProps {
  onAttend: () => void;
  onSkip: () => void;
  absenceCount: number;
  courseName?: string | null;
  phase?: string;
  isCelyn?: boolean;
}

export const LectureSlot: React.FC<LectureSlotProps> = ({
  onAttend,
  onSkip,
  absenceCount,
  courseName,
  phase,
  isCelyn: propIsCelyn,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const storeIsCelyn = useGameStore((s) => s.currentRun?.characterId === 'CHR-03');
  const isSeruniFreeLecture = useGameStore(
    (s) => s.currentRun?.characterId === 'CHR-13' && Boolean(s.currentRun?.seruniIsScoreReady)
  );
  const isCelyn = propIsCelyn ?? storeIsCelyn;
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleAttendClick = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    soundManager.playSfx('success');
    onAttend();
  };

  const handleSkipClick = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    soundManager.playSfx('rest');
    onSkip();
  };

  const localizedCourse = courseName ? tCourse(courseName, locale) : null;
  const localizedPhase = phase ? tPhase(phase as any, locale) : null;

  return (
    <ModalBackdrop zIndex="z-[110]">
      <motion.div
        id="tutorial-lecture-card"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="w-[820px] max-w-[95%] rounded-2xl bg-[var(--color-paper-cream)] border-2 border-[var(--color-coffee-roast)] p-7 flex flex-col gap-5 select-none"
      >
        {/* Header Foto Kelas Sinematik Rounded */}
        <div className="relative h-56 w-full rounded-xl overflow-hidden border border-[var(--color-coffee-roast)]/30">
          <img
            src="/assets/bg/bg_college_time.webp"
            alt="College Lecture Classroom"
            className="w-full h-full object-cover filter brightness-95"
          />
          <div className="absolute inset-0 bg-[var(--color-coffee-dark)]/50" />

          {/* Top Badges */}
          <div className="absolute top-4 left-5 right-5 flex items-center justify-between">
            <span className="px-3.5 py-1.5 rounded-lg bg-[var(--color-paper-cream)] border border-[var(--color-coffee-roast)] text-[var(--color-ink)] font-black text-xs flex items-center gap-2">
              <GraduationCap size={16} className="text-[var(--color-coffee-roast)]" />
              {localizedCourse
                ? t('lectureSlot.badgeCourse', {
                    course: localizedCourse.toUpperCase(),
                    phase: localizedPhase ? ` ${localizedPhase.toUpperCase()}` : '',
                  }, locale)
                : t('lectureSlot.badgeDefault', undefined, locale)}
            </span>
            <span
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black border ${
                absenceCount >= 1
                  ? 'bg-rose-100 border-rose-400 text-rose-800'
                  : 'bg-[var(--color-paper-cream)] border-[var(--color-coffee-roast)] text-[var(--color-ink)]'
              }`}
            >
              {t('lectureSlot.absenceCount', { count: absenceCount }, locale)}
            </span>
          </div>

          {/* Classroom Title Info */}
          <div className="absolute bottom-4 left-5 right-5">
            <h3 className="text-2xl font-black text-white tracking-tight">
              {localizedCourse
                ? t('lectureSlot.classroomTitle', {
                    course: localizedCourse,
                    phase: localizedPhase ? ` (${localizedPhase})` : '',
                  }, locale)
                : t('lectureSlot.classroomTitleDefault', undefined, locale)}
            </h3>
            <p className="text-sm text-[var(--color-peanut-light)] mt-1 font-medium">
              {t('lectureSlot.classroomDesc', undefined, locale)}
            </p>
          </div>
        </div>

        {/* Banner Dispensasi Gratis Seruni (Saat Partitur 7/7 Aktif) */}
        {isSeruniFreeLecture && (
          <div className="px-4 py-2.5 rounded-xl bg-[#FEF3C7] border-2 border-[#D97706] text-[#78350F] flex items-center gap-2.5 text-sm font-black shadow-xs">
            <Sparkles size={18} className="text-[#D97706] shrink-0" />
            <span>{t('seruni.freeLectureBanner', undefined, locale)}</span>
          </div>
        )}

        {/* 2 Kolom Pilihan Aksi Bersih */}
        <div className="grid grid-cols-2 gap-4">
          {/* Kartu Kiri: MASUK KELAS */}
          <div id="tutorial-lecture-attend" className={`rounded-xl p-5 border-1.5 flex flex-col justify-between gap-4 ${isSeruniFreeLecture ? 'border-amber-400 bg-amber-50/80' : 'border-blue-300 bg-blue-50/70'}`}>
            <div className="space-y-1.5">
              <span className={`font-black text-xs flex items-center gap-1.5 uppercase tracking-wide ${isSeruniFreeLecture ? 'text-amber-900' : 'text-blue-900'}`}>
                <Check size={16} /> {t('lectureSlot.attendTitle', undefined, locale)}
              </span>
              <p className={`text-base font-bold leading-snug ${isSeruniFreeLecture ? 'text-amber-950' : 'text-blue-950'}`}>
                {t('lectureSlot.attendBenefit', { points: isCelyn ? 25 : 20 }, locale)}
              </p>
              <p className={`text-sm font-semibold ${isSeruniFreeLecture ? 'text-emerald-800 font-black' : 'text-blue-800/80'}`}>
                {isSeruniFreeLecture ? t('seruni.freeLectureCost', undefined, locale) : t('lectureSlot.attendCost', undefined, locale)}
              </p>
            </div>

            <motion.button
              whileHover={isSubmitting ? {} : { scale: 1.02 }}
              whileTap={isSubmitting ? {} : { scale: 0.98 }}
              disabled={isSubmitting}
              onClick={handleAttendClick}
              className={`w-full h-13 rounded-xl bg-[var(--color-coffee-roast)] hover:bg-[var(--color-coffee-umber)] font-black text-sm text-[var(--color-paper-cream)] tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors flat-sheen shadow-2xs ${
                isSubmitting ? 'opacity-70 cursor-wait' : ''
              }`}
            >
              <span>{isSubmitting ? t('lectureSlot.attendSubmitting', undefined, locale) : t('lectureSlot.attendBtn', undefined, locale)}</span>
              <Check size={18} className="stroke-[3]" />
            </motion.button>
          </div>

          {/* Kartu Kanan: BOLOS KULIAH */}
          <div id="tutorial-lecture-skip" className="rounded-xl p-5 border-1.5 border-rose-300 bg-rose-50/70 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <span className="font-black text-xs text-rose-900 flex items-center gap-1.5 uppercase tracking-wide">
                <AlertCircle size={16} /> {t('lectureSlot.skipTitle', undefined, locale)}
              </span>
              <p className="text-base font-bold text-rose-950 leading-snug">
                {absenceCount >= 1
                  ? t('lectureSlot.skipWarning', undefined, locale)
                  : t('lectureSlot.skipTolerance', undefined, locale)}
              </p>
              <p className="text-sm font-semibold text-rose-800/80">
                {t('lectureSlot.skipDesc', undefined, locale)}
              </p>
            </div>

            <motion.button
              whileHover={isSubmitting ? {} : { scale: 1.02 }}
              whileTap={isSubmitting ? {} : { scale: 0.98 }}
              disabled={isSubmitting}
              onClick={handleSkipClick}
              className={`w-full h-13 rounded-xl bg-rose-100 hover:bg-rose-200 border border-rose-300 font-black text-sm text-rose-800 tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors flat-sheen shadow-2xs ${
                isSubmitting ? 'opacity-70 cursor-wait' : ''
              }`}
            >
              <span>{isSubmitting ? t('lectureSlot.skipSubmitting', undefined, locale) : t('lectureSlot.skipBtn', undefined, locale)}</span>
              <X size={18} />
            </motion.button>
          </div>
        </div>
      </motion.div>
    </ModalBackdrop>
  );
};
