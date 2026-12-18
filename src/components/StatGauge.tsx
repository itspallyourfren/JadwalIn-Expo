// src/components/StatGauge.tsx - Segmented Game HUD Gauge without dark enclosing box
import React from 'react';
import { motion } from 'framer-motion';
import { Zap, Sun, AlertTriangle, Brain } from 'lucide-react';

export type StatType = 'energy' | 'joy' | 'stress' | 'burden';

interface StatGaugeProps {
  label: string;
  value: number;
  max?: number;
  reserve?: number;
  type: StatType;
  delta?: number;
  dangerBadge?: string;
}

const STAT_CONFIG = {
  energy: {
    color: 'bg-[var(--color-energy)]',
    textColor: 'text-[var(--color-energy)]',
    ghostGain: 'bg-[var(--color-energy)]/40 border border-[var(--color-energy)]',
    ghostLoss: 'bg-rose-600/50 border border-rose-500',
    icon: Zap,
  },
  joy: {
    color: 'bg-[var(--color-joy)] border border-[#CBB59D]/50',
    textColor: 'text-[#854D0E]',
    ghostGain: 'bg-[var(--color-joy)]/50 border border-[var(--color-joy)]',
    ghostLoss: 'bg-rose-600/50 border border-rose-500',
    icon: Sun,
  },
  stress: {
    color: 'bg-[var(--color-stress)]',
    textColor: 'text-[var(--color-stress)]',
    ghostGain: 'bg-rose-600/60 border border-rose-500',
    ghostLoss: 'bg-emerald-600/40 border border-emerald-500',
    icon: AlertTriangle,
  },
  burden: {
    color: 'bg-[var(--color-burden)]',
    textColor: 'text-[var(--color-burden)]',
    ghostGain: 'bg-rose-600/60 border border-rose-500',
    ghostLoss: 'bg-blue-600/40 border border-blue-500',
    icon: Brain,
  },
};

export const StatGauge: React.FC<StatGaugeProps> = ({
  label,
  value,
  max = 10,
  reserve = 0,
  type,
  delta,
  dangerBadge,
}) => {
  const cfg = STAT_CONFIG[type];
  const safeReserve = Math.max(0, reserve);
  const displayValue = value + safeReserve;
  const clamped = Math.max(0, Math.min(max, displayValue));
  const isDangerOverloaded = type === 'burden' && value > max;
  const isPositiveOvercharged = type !== 'burden' && (safeReserve > 0 || value > max);
  const Icon = cfg.icon;

  // Projected value with delta
  const projectedVal = delta !== undefined ? Math.max(0, Math.min(max, displayValue + delta)) : null;

  return (
    <div className="flex flex-col gap-1.5 px-2 select-none">
      {/* Label, Icon, and Numbers */}
      <div className="flex items-center justify-between gap-3 text-base">
        <span className="flex items-center gap-1.5 font-black tracking-wider uppercase text-[var(--color-ink)]">
          <Icon
            size={19}
            className={
              isDangerOverloaded
                ? 'text-rose-600'
                : isPositiveOvercharged
                ? 'text-[#6D28D9]'
                : cfg.textColor
            }
          />
          <span>{label}</span>
        </span>
        <div className="flex items-baseline gap-1">
          <span
            className={`text-xl font-black leading-none ${
              isDangerOverloaded
                ? 'text-rose-600'
                : isPositiveOvercharged
                ? 'text-[#6D28D9]'
                : cfg.textColor
            }`}
          >
            {displayValue}
          </span>
          <span className="text-base text-[var(--color-ink-muted)] font-extrabold">
            {`/${max}`}
          </span>
          {isDangerOverloaded && (
            <span className="text-xs font-black text-rose-700 bg-rose-100 border border-rose-400 px-1.5 py-0.5 rounded leading-none">
              OVER
            </span>
          )}
          {!isDangerOverloaded && safeReserve > 0 && (
            <span className="text-xs font-black text-[#5B21B6] bg-[#F5F3FF] border border-[#8B5CF6] px-1.5 py-0.5 rounded leading-none">
              {`+${safeReserve}`}
            </span>
          )}
          {delta !== undefined && delta !== 0 && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8, x: -2 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              className={`text-xs font-black px-2 py-0.5 rounded border ${
                delta > 0
                  ? type === 'stress'
                    ? 'bg-rose-100 text-rose-700 border-rose-300'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : type === 'stress'
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-rose-100 text-rose-700 border-rose-300'
              }`}
            >
              {delta > 0 ? `+${delta}` : delta}
            </motion.span>
          )}
        </div>
      </div>

      {/* 10 Segmented Linear Game Gauge with Ghost Preview */}
      <div className="flex gap-1.5 items-center">
        {Array.from({ length: max }).map((_, i) => {
          const isCurrentlyFilled = i < clamped;
          const isProjectedLoss =
            delta !== undefined && delta < 0 && projectedVal !== null && i >= projectedVal && i < clamped;
          const isProjectedGain =
            delta !== undefined && delta > 0 && projectedVal !== null && i >= clamped && i < projectedVal;

          return (
            <div
              key={i}
              style={isPositiveOvercharged && isCurrentlyFilled ? ({ '--seg-idx': i } as React.CSSProperties) : undefined}
              className={`h-3.5 flex-1 rounded-[3px] transition-all duration-150 ${
                isDangerOverloaded
                  ? 'bg-rose-600'
                  : isProjectedLoss
                  ? cfg.ghostLoss
                  : isProjectedGain
                  ? cfg.ghostGain
                  : isPositiveOvercharged && isCurrentlyFilled
                  ? 'stat-chromatic-segment'
                  : isCurrentlyFilled
                  ? cfg.color
                  : 'bg-[var(--color-paper-card)] border border-[var(--color-coffee-roast)]/20'
              }`}
            />
          );
        })}
      </div>

      {/* Critical Danger Countdown Badge (Apathy or Burnout streak indicator) */}
      {dangerBadge && (
        <motion.div
          animate={{ scale: [1, 1.02, 1], opacity: [0.85, 1, 0.85] }}
          transition={{ repeat: Infinity, duration: 1.2 }}
          className="text-xs font-black leading-tight px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-300 text-center tracking-tight truncate shadow-xs mt-0.5"
        >
          {dangerBadge}
        </motion.div>
      )}
    </div>
  );
};
