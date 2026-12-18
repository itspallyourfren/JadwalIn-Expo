// src/components/EndingDecisionTimingPanel.tsx - Decision Latency & Favorite Cards Analysis for Ending Screen
import React, { useMemo } from 'react';
import {
  Timer,
  Trophy,
  Zap,
  HelpCircle,
  Clock,
  Sparkles,
  Archive,
} from 'lucide-react';
import type {
  ActiveRunState,
  RunSummary,
  TechniqueId,
} from '../data/types';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import { getCardAsset } from '../data/assetMap';
import { getTechniqueData } from '../engine/technique';
import { isFallacyCard } from '../data/fallacyCards';
import { calcRunActionTiming } from '../engine/mapsReflection';
import { evaluatePlayStyle } from '../engine/playStyle';
import { PlayStyleCard } from './PlayStyleCard';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeTechnique, tTempoLabel } from '../engine/i18n';

interface EndingDecisionTimingPanelProps {
  currentRun: ActiveRunState;
  summary: RunSummary;
}

export const EndingDecisionTimingPanel: React.FC<EndingDecisionTimingPanelProps> = ({
  currentRun,
  summary,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const history = useMemo(() => {
    return summary.actionHistory ?? currentRun.actionHistory ?? [];
  }, [summary.actionHistory, currentRun.actionHistory]);

  const timingStats = useMemo(() => {
    const computed = calcRunActionTiming(history, undefined, undefined, summary.maps15);
    const avgCardMs = summary.avgCardDecisionMs || computed.avgCardDecisionMs;
    const avgRestMs = summary.avgRestDecisionMs || computed.avgRestDecisionMs;
    const runDurationMs = summary.runDurationMs || computed.runDurationMs;
    const avgCardSec = avgCardMs ? (avgCardMs / 1000).toFixed(1) : '-';
    const avgRestSec = avgRestMs ? (avgRestMs / 1000).toFixed(1) : '-';
    const durationText = runDurationMs
      ? `${Math.floor(runDurationMs / 60000)}m ${Math.floor((runDurationMs % 60000) / 1000)}s`
      : '-';
    return { avgCardSec, avgRestSec, durationText };
  }, [summary.avgCardDecisionMs, summary.avgRestDecisionMs, summary.runDurationMs, summary.maps15, history]);

  // Top 3 Favorite Cards
  const top3Cards = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of history) {
      if (a.type === 'CARD' && a.techniqueId) {
        counts[a.techniqueId] = (counts[a.techniqueId] ?? 0) + 1;
      }
    }
    return Object.entries(counts)
      .map(([id, count]) => {
        const rawCard = getTechniqueData(id as TechniqueId);
        const card = rawCard ? localizeTechnique(rawCard, locale) : undefined;
        const isFallacy = isFallacyCard(id);
        const name = card?.name ?? t(isFallacy ? 'finalDeckPanel.fallacyBtn' : 'finalDeckPanel.studyCardDefault', undefined, locale);
        const desc = card?.specialEffect || card?.description || '-';
        return {
          id,
          count,
          card,
          name,
          desc,
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [history, locale]);

  const tempoLabel = tTempoLabel(summary.maps15?.latency?.tempoLabel ?? 'Deliberatif-Seimbang', locale);
  const playStyleProfile = useMemo(() => evaluatePlayStyle(summary, locale), [summary, locale]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 my-2 select-none text-[#3D2614] shadow-sm">
      {/* Sub-Header & Controls */}
      <div className="flex items-center justify-between pb-3.5 border-b-2 border-[#D4C3A3] shrink-0 gap-4">
        <div className="flex items-center gap-2">
          <Timer size={20} className="text-[#5C3D28]" />
          <h4 className="text-lg font-black text-[#3D2614] uppercase tracking-wide">
            {t('timingPanel.title', undefined, locale)}
          </h4>
        </div>

        {/* Notice Info: Tersimpan di Arsip */}
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] text-xs font-bold shadow-2xs">
          <Archive size={15} className="text-[#B45309] shrink-0" />
          <span>
            {t('timingPanel.noticeArchive', undefined, locale)}
          </span>
        </div>
      </div>

      {/* Main Grid: 2 Columns */}
      <div className="flex-1 grid grid-cols-12 gap-5 overflow-hidden pt-4">
        {/* Kolom Kiri (Cols 6): Top 3 Kartu Terfavorit */}
        <div className="col-span-6 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col overflow-hidden">
          <div className="border-b-2 border-[#D4C3A3] pb-2.5 mb-4 shrink-0">
            <h5 className="text-base font-black text-[#3D2614] uppercase tracking-wide flex items-center gap-2">
              <Trophy size={18} className="text-[#B45309]" />
              <span>{t('timingPanel.top3Title', undefined, locale)}</span>
            </h5>
            <p className="text-xs font-semibold text-[#7A583A] mt-0.5">
              {t('timingPanel.top3Sub', undefined, locale)}
            </p>
          </div>

          <div className="flex-1 grid grid-cols-3 gap-3.5 overflow-y-auto custom-scrollbar content-start">
            {top3Cards.length === 0 ? (
              <div className="col-span-3 h-64 flex items-center justify-center text-center text-sm font-bold text-[#8C6D53]">
                {t('timingPanel.top3Empty', undefined, locale)}
              </div>
            ) : (
              top3Cards.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-3.5 flex flex-col items-center text-center gap-2.5 shadow-2xs hover:border-[#8C6D53] transition-colors"
                >
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider border ${
                      idx === 0
                        ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]'
                        : 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                    }`}
                  >
                    #{idx + 1} · {item.count}{t('timingPanel.timesUsedSuffix', undefined, locale)}
                  </span>

                  <div className="w-28 aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#D4C3A3] bg-[#F5EFE6] flex items-center justify-center shadow-xs">
                    {item.card ? (
                      <div className="pointer-events-none scale-100 origin-center">
                        <FigmaCardView card={item.card} width={112} />
                      </div>
                    ) : (
                      <img
                        src={getCardAsset(item.id as TechniqueId)}
                        alt={item.name}
                        className="w-full h-full object-contain"
                      />
                    )}
                  </div>

                  <h6 className="text-sm font-black text-[#3D2614] leading-snug line-clamp-1 w-full">
                    {item.name}
                  </h6>

                  <p className="text-xs font-semibold text-[#7A583A] line-clamp-3 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Kolom Kanan (Cols 6): Analisis Tempo Keputusan */}
        <div className="col-span-6 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
          <div className="border-b-2 border-[#D4C3A3] pb-2.5 shrink-0 flex items-center justify-between">
            <div>
              <h5 className="text-base font-black text-[#3D2614] uppercase tracking-wide flex items-center gap-2">
                <Clock size={18} className="text-[#2D6A4F]" />
                <span>{t('timingPanel.decisionTempoTitle', undefined, locale)}</span>
              </h5>
              <p className="text-xs font-semibold text-[#7A583A] mt-0.5">
                {t('timingPanel.decisionTempoSub', undefined, locale)}
              </p>
            </div>
            <span className="px-3.5 py-1.5 rounded-xl bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs font-black">
              {tempoLabel}
            </span>
          </div>

          {/* 3 Kotak Stat Utama (Besar & Tegas) */}
          <div className="grid grid-cols-3 gap-3.5">
            <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 text-center shadow-2xs">
              <span className="block text-xs font-black uppercase text-[#7A583A] mb-1">
                {t('timingPanel.totalRunTime', undefined, locale)}
              </span>
              <strong className="text-2xl sm:text-3xl font-black text-[#075985]">
                {timingStats.durationText}
              </strong>
            </div>

            <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 text-center shadow-2xs">
              <span className="block text-xs font-black uppercase text-[#7A583A] mb-1">
                {t('timingPanel.cardPick', undefined, locale)}
              </span>
              <strong className="text-2xl sm:text-3xl font-black text-[#3D2614]">
                {timingStats.avgCardSec}s
              </strong>
            </div>

            <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 text-center shadow-2xs">
              <span className="block text-xs font-black uppercase text-[#7A583A] mb-1">
                {t('timingPanel.restPick', undefined, locale)}
              </span>
              <strong className="text-2xl sm:text-3xl font-black text-[#B45309]">
                {timingStats.avgRestSec}s
              </strong>
            </div>
          </div>

          {/* Spontan vs Pikir Panjang */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 flex items-center gap-3.5 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-[#E8F5E9] text-[#2D6A4F] border border-[#81C784] flex items-center justify-center shrink-0">
                <Zap size={24} />
              </div>
              <div>
                <span className="block text-xs font-black uppercase text-[#7A583A]">
                  {t('timingPanel.spontaneousLabel', undefined, locale)}
                </span>
                <strong className="text-xl font-black text-[#2D6A4F]">
                  {summary.maps15?.latency?.impulsiveCount ?? 0} {t('timingPanel.timesUnit', undefined, locale)}
                </strong>
              </div>
            </div>

            <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 flex items-center gap-3.5 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-[#FEE2E2] text-[#B91C1C] border border-[#F87171] flex items-center justify-center shrink-0">
                <HelpCircle size={24} />
              </div>
              <div>
                <span className="block text-xs font-black uppercase text-[#7A583A]">
                  {t('timingPanel.hesitationLabel', undefined, locale)}
                </span>
                <strong className="text-xl font-black text-[#B91C1C]">
                  {summary.maps15?.latency?.hesitationCount ?? 0} {t('timingPanel.timesUnit', undefined, locale)}
                </strong>
              </div>
            </div>
          </div>

          {/* Rapor Gaya Main (PlayStyleCard) */}
          <PlayStyleCard profile={playStyleProfile} />

          {/* Evaluasi Singkat */}
          <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4.5 flex flex-col gap-2 shadow-2xs">
            <div className="flex items-center gap-2 text-sm font-black text-[#3D2614] uppercase">
              <Sparkles size={16} className="text-[#B45309]" />
              <span>{t('timingPanel.notesTitle', undefined, locale)}</span>
            </div>
            <p className="text-sm font-medium text-[#5C3D24] leading-relaxed">
              {timingStats.avgCardSec !== '-' && Number(timingStats.avgCardSec) < 3.5
                ? t('timingPanel.fastDecisionNote', undefined, locale)
                : t('timingPanel.deliberateDecisionNote', undefined, locale)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
