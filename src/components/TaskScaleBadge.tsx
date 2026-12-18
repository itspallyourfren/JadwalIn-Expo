// src/components/TaskScaleBadge.tsx - Reusable Task Scale Badge & Styling Helper
import React from 'react';
import type { TaskScale } from '../data/types';
import type { LocaleId } from '../data/locales/types';
import { tScale } from '../engine/i18n';
import { useSettingsStore } from '../store/useSettingsStore';

export interface TaskScaleBadgeConfig {
  label: string;
  symbol: string;
  badgeClass: string;
  textClass: string;
  burden: number;
}

export function getTaskScaleBadge(scale: TaskScale, locale?: LocaleId): TaskScaleBadgeConfig {
  const label = locale ? tScale(scale, locale) : scale;
  switch (scale) {
    case 'Kecil':
      return {
        label,
        symbol: '●',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
        textClass: 'text-emerald-800',
        burden: 1,
      };
    case 'Sedang':
      return {
        label,
        symbol: '●●',
        badgeClass: 'bg-blue-50 text-blue-800 border-blue-300',
        textClass: 'text-blue-800',
        burden: 2,
      };
    case 'Besar':
      return {
        label,
        symbol: '▲',
        badgeClass: 'bg-orange-50 text-orange-900 border-orange-300',
        textClass: 'text-orange-900',
        burden: 3,
      };
    case 'Tugas Akhir':
      return {
        label,
        symbol: '★',
        badgeClass: 'bg-[#FEF3C7] text-[#78350F] border-[#F59E0B] shadow-xs',
        textClass: 'text-[#92400E]',
        burden: 4,
      };
  }
}

export const TaskScaleBadge: React.FC<{
  scale: TaskScale;
  locale?: LocaleId;
  className?: string;
  showBurden?: boolean;
}> = ({ scale, locale: explicitLocale, className = '', showBurden = false }) => {
  const storeLocale = useSettingsStore((s) => s.locale);
  const activeLocale = explicitLocale || storeLocale;
  const conf = getTaskScaleBadge(scale, activeLocale);

  const displayLabel = scale === 'Tugas Akhir' && activeLocale === 'id'
    ? 'SKRIPSI'
    : conf.label.toUpperCase();

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-black tracking-wider uppercase border ${conf.badgeClass} ${className}`}
    >
      <span>{conf.symbol}</span>
      <span>{displayLabel}</span>
      {showBurden && <span className="opacity-80 font-bold">(+{conf.burden})</span>}
    </span>
  );
};
