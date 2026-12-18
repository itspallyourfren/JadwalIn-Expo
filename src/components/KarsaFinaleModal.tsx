// src/components/KarsaFinaleModal.tsx - Theatrical Stage Curtains, Large Free-Floating 7 Masks, & Symmetrical Animal-Themed CTA
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Eye,
  Feather,
  Flame,
  Gem,
  Heart,
  Sparkles,
  Zap,
} from 'lucide-react';
import { KARSA_MASK_ICONS } from '../data/assetMap';
import { KARSA_SINS_ORDER } from '../data/constants';
import { KARSA_SINS_META } from '../data/karsaCards';
import type { KarsaSinId } from '../data/types';
import { t } from '../engine/i18n';
import { useSettingsStore } from '../store/useSettingsStore';
import { soundManager } from './AudioPlayer';

interface KarsaFinaleModalProps {
  isOpen: boolean;
  onSelectMask: (sin: KarsaSinId) => void;
}

const ANIMAL_BUTTON_STYLES: Record<
  KarsaSinId,
  {
    icon: React.FC<{ size?: number; className?: string }>;
    roundedClass: string;
    innerBorderClass: string;
    ornament: 'claws' | 'crown' | 'ears' | 'antlers' | 'fangs' | 'tails' | 'wings';
  }
> = {
  wrath: {
    icon: Flame,
    roundedClass: 'rounded-xl',
    innerBorderClass: 'border-dashed border-[#FCA5A5]/70',
    ornament: 'claws',
  },
  pride: {
    icon: Crown,
    roundedClass: 'rounded-2xl',
    innerBorderClass: 'border-double border-[#FDE68A]',
    ornament: 'crown',
  },
  greed: {
    icon: Gem,
    roundedClass: 'rounded-2xl',
    innerBorderClass: 'border-solid border-[#6EE7B7]/80',
    ornament: 'ears',
  },
  sloth: {
    icon: Feather,
    roundedClass: 'rounded-full',
    innerBorderClass: 'border-solid border-[#BAE6FD]/75',
    ornament: 'antlers',
  },
  gluttony: {
    icon: Zap,
    roundedClass: 'rounded-xl',
    innerBorderClass: 'border-dashed border-[#C7D2FE]/75',
    ornament: 'fangs',
  },
  envy: {
    icon: Eye,
    roundedClass: 'rounded-2xl',
    innerBorderClass: 'border-solid border-[#FDBA74]/80',
    ornament: 'tails',
  },
  lust: {
    icon: Heart,
    roundedClass: 'rounded-full',
    innerBorderClass: 'border-solid border-[#FBCFE8]/85',
    ornament: 'wings',
  },
};

function AnimalButtonOrnament({ ornament, colorHex }: { ornament: string; colorHex: string }) {
  if (ornament === 'claws') {
    return (
      <>
        <span className="w-2.5 h-5 border-l-2 border-r-2 border-[#FCA5A5] -skew-x-12 opacity-80" />
        <span className="sr-only" />
      </>
    );
  }
  if (ornament === 'crown') {
    return (
      <span
        className="w-3 h-3 rotate-45 border-2 border-[#FDE68A]"
        style={{ backgroundColor: colorHex }}
      />
    );
  }
  if (ornament === 'ears') {
    return <span className="w-0 h-0 border-l-[6px] border-r-[6px] border-b-[10px] border-l-transparent border-r-transparent border-b-[#6EE7B7]" />;
  }
  if (ornament === 'antlers') {
    return <span className="w-3 h-3 rounded-full border-2 border-[#BAE6FD]" />;
  }
  if (ornament === 'fangs') {
    return <span className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[10px] border-l-transparent border-r-transparent border-t-[#C7D2FE]" />;
  }
  if (ornament === 'tails') {
    return <span className="w-4 h-2 rounded-full bg-[#FDBA74]" />;
  }
  return <span className="w-3.5 h-3.5 rounded-tl-full rounded-br-full bg-[#FBCFE8]" />;
}

export const KarsaFinaleModal: React.FC<KarsaFinaleModalProps> = ({ isOpen, onSelectMask }) => {
  const locale = useSettingsStore((s) => s.locale);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [isOpeningCurtain, setIsOpeningCurtain] = useState(false);

  if (!isOpen) return null;

  const focusedSin = KARSA_SINS_ORDER[focusedIndex] ?? 'wrath';
  const meta = KARSA_SINS_META[focusedSin];
  const sinName = t(`karsa.sin_${focusedSin}_name`, undefined, locale);
  const sinPos = t(`karsa.sin_${focusedSin}_pos`, undefined, locale);
  const btnStyle = ANIMAL_BUTTON_STYLES[focusedSin];
  const BtnIcon = btnStyle.icon;

  const stepMask = (delta: number) => {
    if (isOpeningCurtain) return;
    soundManager.playCue('select');
    setFocusedIndex((prev) => (prev + delta + KARSA_SINS_ORDER.length) % KARSA_SINS_ORDER.length);
  };

  const handleConfirmMask = () => {
    if (isOpeningCurtain) return;
    soundManager.playKarsaMaskSwitch();
    setIsOpeningCurtain(true);
    window.setTimeout(() => {
      setIsOpeningCurtain(false);
      onSelectMask(focusedSin);
    }, 460);
  };

  return (
    <div className="fixed inset-0 z-[125] flex flex-col items-center justify-center overflow-hidden select-none">
      {/* 1. Stage Darkening Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isOpeningCurtain ? 0 : 1 }}
        transition={{ duration: 0.35 }}
        className="absolute inset-0 bg-[#120806]/90 pointer-events-none"
      />

      {/* 2. Theatrical Left & Right Velvet Stage Curtains (Close on open, Sweep Open on confirm) */}
      <motion.div
        initial={{ x: '-100%' }}
        animate={{ x: isOpeningCurtain ? '-100%' : 0 }}
        transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-y-0 left-0 w-1/2 bg-[#3F0B13] border-r-4 border-[#D97706] pointer-events-none"
      >
        <div className="absolute inset-y-0 right-4 w-2 bg-[#5C121D]/70" />
        <div className="absolute inset-y-0 right-10 w-1 bg-[#29060B]/60" />
      </motion.div>
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: isOpeningCurtain ? '100%' : 0 }}
        transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-y-0 right-0 w-1/2 bg-[#3F0B13] border-l-4 border-[#D97706] pointer-events-none"
      >
        <div className="absolute inset-y-0 left-4 w-2 bg-[#5C121D]/70" />
        <div className="absolute inset-y-0 left-10 w-1 bg-[#29060B]/60" />
      </motion.div>

      {/* 3. Open Symmetrical Floating Stage Content (Seamless, Mobile Friendly, Unclipped Glow) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: isOpeningCurtain ? 0 : 1, y: isOpeningCurtain ? -10 : 0 }}
        transition={{ delay: isOpeningCurtain ? 0 : 0.25, duration: 0.28 }}
        className="relative z-10 w-full max-w-[1480px] max-h-[88vh] overflow-y-auto overflow-x-visible custom-scrollbar px-3 sm:px-8 py-4 flex flex-col items-center justify-center gap-3 sm:gap-4"
      >
        {/* Symmetrical Header */}
        <div className="text-center space-y-1.5 max-w-3xl">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-[#FAF6EE] drop-shadow-[0_3px_0_#1A0805]">
            {t('karsa.finalePickModalTitle', undefined, locale)}
          </h2>
          <p className="text-base sm:text-lg font-bold text-[#F5EFE6] leading-snug drop-shadow-[0_2px_0_#1A0805]">
            {t('karsa.finalePickModalSub', undefined, locale)}
          </p>
        </div>

        {/* 4. Seamless 7-Mask Arc Row (Zero Horizontal Scrollbar, Unclipped Glow) */}
        <div className="w-full flex items-center justify-center gap-2 sm:gap-4 overflow-visible">
          <button
            type="button"
            aria-label="Previous mask"
            onClick={() => stepMask(-1)}
            className="w-12 h-12 rounded-full bg-[#1C0C09]/90 hover:bg-[#3D2614] border-2 border-[#D97706] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 z-30"
          >
            <ChevronLeft size={26} />
          </button>

          <div className="flex-1 overflow-visible py-10 px-4">
            <div className="grid grid-cols-7 items-center justify-items-center gap-2 sm:gap-4 overflow-visible">
              {KARSA_SINS_ORDER.map((sin, idx) => {
                const m = KARSA_SINS_META[sin];
                const label = t(`karsa.sin_${sin}_name`, undefined, locale);
                const isFocused = idx === focusedIndex;
                const arcOffset = Math.abs(idx - 3) * 8;
                return (
                  <motion.button
                    key={sin}
                    type="button"
                    onClick={() => {
                      soundManager.playCue('select');
                      setFocusedIndex(idx);
                    }}
                    animate={{
                      y: isFocused
                        ? [arcOffset - 16, arcOffset - 24, arcOffset - 16]
                        : [arcOffset, arcOffset - 6, arcOffset],
                      scale: isFocused ? 1.24 : 0.92,
                    }}
                    transition={{
                      y: { duration: 2.6 + (idx % 3) * 0.4, repeat: Infinity, ease: 'easeInOut' },
                      scale: { duration: 0.22 },
                    }}
                    whileHover={{ scale: isFocused ? 1.28 : 1.04 }}
                    className={`flex flex-col items-center gap-2.5 cursor-pointer focus:outline-none ${
                      isFocused ? 'opacity-100 z-20' : 'opacity-70 hover:opacity-95 z-10'
                    }`}
                  >
                    <div
                      className="relative flex items-center justify-center p-2"
                      style={{
                        filter: isFocused
                          ? `drop-shadow(0 0 22px ${m.borderHex})`
                          : 'drop-shadow(0 8px 10px rgba(0,0,0,0.7))',
                      }}
                    >
                      <img
                        src={KARSA_MASK_ICONS[sin]}
                        alt={label}
                        className="w-12 h-12 sm:w-24 sm:h-24 lg:w-32 lg:h-32 object-contain pointer-events-none"
                        draggable={false}
                      />
                    </div>
                    <span
                      className="px-2 sm:px-3.5 py-0.5 sm:py-1 rounded-full text-xs sm:text-sm lg:text-base font-black uppercase tracking-wider border-2 transition-colors whitespace-nowrap"
                      style={{
                        backgroundColor: isFocused ? m.accentHex : 'rgba(20, 10, 8, 0.88)',
                        borderColor: isFocused ? '#FDE68A' : 'rgba(217, 119, 6, 0.5)',
                        color: '#FAF6EE',
                      }}
                    >
                      {label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            aria-label="Next mask"
            onClick={() => stepMask(1)}
            className="w-12 h-12 rounded-full bg-[#1C0C09]/90 hover:bg-[#3D2614] border-2 border-[#D97706] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 z-30"
          >
            <ChevronRight size={26} />
          </button>
        </div>

        {/* 5. Symmetrical Centered Explanation & Animal-Styled Confirmation Button */}
        <AnimatePresence mode="wait">
          <motion.div
            key={focusedSin}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-[760px] flex flex-col items-center gap-4 text-center"
          >
            {/* Readable Symmetrical Explanation Card */}
            <div
              className="w-full rounded-2xl border-2 px-6 py-4 bg-[#1A0B08]/90 space-y-2"
              style={{ borderColor: meta.borderHex }}
            >
              <div className="flex items-center justify-center gap-2">
                <Sparkles size={20} className="shrink-0 text-[#34D399]" />
                <p className="text-lg sm:text-xl font-black text-[#FAF6EE] leading-snug">
                  {sinPos}
                </p>
              </div>
              <p className="text-sm sm:text-base font-semibold text-[#F5EFE6]/85 leading-snug">
                {t('karsa.finaleMaskHint', undefined, locale)}
              </p>
            </div>

            {/* Symmetrical Ornate Animal-Themed Confirmation CTA */}
            <button
              type="button"
              onClick={handleConfirmMask}
              disabled={isOpeningCurtain}
              className={`group relative min-h-[60px] px-9 py-3 border-2 border-[#FDE68A] shadow-[0_6px_0_#120806] hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer transition-transform ${btnStyle.roundedClass}`}
              style={{ backgroundColor: meta.accentHex }}
            >
              <span
                className={`flex items-center justify-center gap-3 px-4 py-1 border ${btnStyle.roundedClass} ${btnStyle.innerBorderClass}`}
              >
                <AnimalButtonOrnament ornament={btnStyle.ornament} colorHex={meta.borderHex} />
                <BtnIcon size={20} className="text-[#FDE68A] shrink-0" />
                <span className="text-base sm:text-lg font-black uppercase tracking-wider text-[#FAF6EE]">
                  {t('karsa.finalePickModalBtn', { sin: sinName }, locale)}
                </span>
                <BtnIcon size={20} className="text-[#FDE68A] shrink-0" />
                <AnimalButtonOrnament ornament={btnStyle.ornament} colorHex={meta.borderHex} />
              </span>
            </button>
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
