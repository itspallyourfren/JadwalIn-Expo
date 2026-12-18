// src/components/ArchiveRunDetailModal.tsx - Full Run Archive Inspector (KHS, Final Deck, Top 3 Cards, Decision Timing & Full Action Log)
import React, { useMemo, useState } from 'react';
import {
  X,
  Trophy,
  Pin,
  FileText,
  Layers,
  Compass,
  ScrollText,
  Zap,
  Heart,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Timer,
  Star,
  Activity,
  Filter,
} from 'lucide-react';
import { ModalBackdrop } from './ModalBackdrop';
import { soundManager } from './AudioPlayer';
import { ArchiveRunActionLog } from './ArchiveRunActionLog';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import { getCardAsset, getCharacterAsset } from '../data/assetMap';
import { getCardTier, getCardTierBadgeStyle } from '../engine/deck';
import { calcPartialGrade, calcPassiveCourseGrade, getProjectedGrade } from '../engine/grade';
import { calcRunActionTiming, formatRunDuration } from '../engine/mapsReflection';
import { evaluatePlayStyle } from '../engine/playStyle';
import { useSettingsStore } from '../store/useSettingsStore';
import {
  t,
  tCourse,
  tPhase,
  tTier,
  tScale,
  localizeCharacter,
  localizeEnding,
  localizeTechnique,
  localizeTask,
} from '../engine/i18n';
import { PlayStyleCard } from './PlayStyleCard';
import charactersData from '../data/karakter.json';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import endingsData from '../data/ending.json';
import jadwalKuliahJson from '../data/jadwal_kuliah.json';
import teknikJson from '../data/teknik.json';
import { CLOSING_PHASE_CARDS } from '../data/closingPhaseCards';
import { SENJA_NEGATIVE_THOUGHT_CARDS } from '../data/senjaCards';
import { KARSA_SEVEN_SINS_CARDS } from '../data/karsaCards';
import type {
  CardTier,
  Grade,
  RunSummary,
  TechniqueData,
  TechniqueId,
} from '../data/types';

interface ArchiveRunDetailModalProps {
  run: RunSummary | null;
  onClose: () => void;
  onTogglePin: (runId: string) => void;
  pinNotice?: string | null;
}

type DetailTab = 'DECK' | 'TRANSCRIPT' | 'PLAY_STYLE' | 'ACTION_LOG';
type DeckSubView = 'DECK_CATALOG' | 'TIMING_AND_TOP3';
type TaskFilterType = 'ALL' | 'COMPLETED' | 'PENDING';

const GRADE_STYLE_MAP: Record<string, string> = {
  A: 'bg-[#E8F5E9] text-[#2D6A4F] border-[#81C784]',
  'A-': 'bg-[#E8F5E9] text-[#2D6A4F] border-[#81C784]',
  'B+': 'bg-[#EBF5FB] text-[#1D4ED8] border-[#93C5FD]',
  B: 'bg-[#EBF5FB] text-[#1D4ED8] border-[#93C5FD]',
  'B-': 'bg-[#EBF5FB] text-[#1D4ED8] border-[#93C5FD]',
  'C+': 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
  C: 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
  'C-': 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
  D: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]',
  E: 'bg-[#FEE2E2] text-[#991B1B] border-[#EF4444]',
};

const allTeknik = [...(teknikJson as TechniqueData[]), ...CLOSING_PHASE_CARDS, ...SENJA_NEGATIVE_THOUGHT_CARDS, ...KARSA_SEVEN_SINS_CARDS];
const teknikMap: Record<string, TechniqueData> = Object.fromEntries(allTeknik.map((t) => [t.id, t]));
const charMap: Record<string, { id: string; name: string; major: string }> = Object.fromEntries(
  [...(charactersData as Array<{ id: string; name: string; major: string }>), ...EXPERT_CHARACTERS].map((c) => [c.id, c])
);
const endingMap: Record<string, { id: string; title: string; tierRank: string; category: string }> = Object.fromEntries(
  (endingsData as Array<{ id: string; title: string; tierRank: string; category: string }>).map((e) => [e.id, e])
);

export const ArchiveRunDetailModal: React.FC<ArchiveRunDetailModalProps> = ({
  run,
  onClose,
  onTogglePin,
  pinNotice,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const [activeTab, setActiveTab] = useState<DetailTab>('DECK');
  const [deckSubView, setDeckSubView] = useState<DeckSubView>('DECK_CATALOG');
  const [tierFilter, setTierFilter] = useState<CardTier | 'ALL'>('ALL');
  const [taskFilter, setTaskFilter] = useState<TaskFilterType>('ALL');

  const history = useMemo(() => run?.actionHistory ?? [], [run]);

  const timingStats = useMemo(() => {
    if (!run) {
      return { avgCardSec: '0.0', avgRestSec: '0.0', overallSec: '0.0', fastestSec: '0.0', slowestSec: '0.0', durationText: '-' };
    }
    const computed = calcRunActionTiming(history, undefined, undefined, run.maps15);
    const cardMs = run.avgCardDecisionMs ?? computed.avgCardDecisionMs;
    const restMs = run.avgRestDecisionMs ?? computed.avgRestDecisionMs;
    const durationMs = run.runDurationMs ?? computed.runDurationMs;
    const overallSec = run.maps15?.latency?.avgDecisionSeconds ?? (cardMs > 0 ? cardMs / 1000 : 0);

    const timed = history
      .filter((e) => e.type !== 'NIGHT' && typeof e.decisionTimeMs === 'number' && e.decisionTimeMs > 0)
      .map((e) => e.decisionTimeMs as number);
    const fastestMs = timed.length > 0 ? Math.min(...timed) : 0;
    const slowestMs = timed.length > 0 ? Math.max(...timed) : 0;

    return {
      avgCardSec: (cardMs / 1000).toFixed(1),
      avgRestSec: (restMs / 1000).toFixed(1),
      overallSec: overallSec.toFixed(1),
      fastestSec: (fastestMs / 1000).toFixed(1),
      slowestSec: (slowestMs / 1000).toFixed(1),
      durationText: formatRunDuration(durationMs, locale),
    };
  }, [run, history, locale]);

  const top3Cards = useMemo(() => {
    if (!run) return [];
    if (run.maps15?.topCards && run.maps15.topCards.length > 0) {
      return run.maps15.topCards.slice(0, 3).map((item) => ({
        id: item.id,
        count: item.count,
        data: teknikMap[item.id],
      }));
    }
    const counts: Record<string, number> = {};
    for (const e of history) {
      if (e.type === 'CARD' && e.techniqueId) {
        counts[e.techniqueId] = (counts[e.techniqueId] ?? 0) + 1;
      }
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, count]) => ({
        id: id as TechniqueId,
        count,
        data: teknikMap[id] ? localizeTechnique(teknikMap[id], locale) : undefined,
      }));
  }, [run, history, locale]);

  const top3Map = useMemo(() => {
    const map = new Map<string, { rank: number; count: number }>();
    top3Cards.forEach((c, idx) => {
      map.set(c.id, { rank: idx + 1, count: c.count });
    });
    return map;
  }, [top3Cards]);

  const characterCourses = useMemo(() => {
    if (!run) return [];
    const matched = (
      jadwalKuliahJson as Array<{
        characterId: string;
        course: string;
        sks: number;
        sessionType?: string;
        totalActiveSessions?: number;
      }>
    ).filter((j) => j.characterId === run.characterId && j.course);
    const uniqueNames = Array.from(new Set(matched.map((j) => j.course)));
    const tasks = run.activeTasks ?? [];

    const entries = uniqueNames.map((courseName) => {
      const info = matched.find((j) => j.course === courseName);
      const sks = info?.sks ?? 3;
      const isPassive =
        info?.totalActiveSessions === 0 ||
        Boolean(info?.sessionType && info.sessionType.includes('Story-Through'));
      const understanding = run.courseUnderstanding?.[courseName] ?? 0;
      const courseTasks = tasks.filter(
        (t) => t.course === courseName && t.status !== 'QUEUED' && !t.isOptionalTask && !t.isCourseStudyTask
      );
      let grade: Grade | null = run.courseGrades?.[courseName] ?? null;
      if (!grade && !(isPassive && courseTasks.length === 0)) {
        if (courseTasks.length > 0) {
          const t0 = courseTasks[0];
          grade =
            t0.finalGrade ??
            calcPartialGrade(t0.progress, t0.targetProgress, understanding, t0.targetUnderstanding);
        } else {
          grade = getProjectedGrade(understanding, isPassive, courseTasks.length, undefined);
        }
      }
      return {
        name: courseName,
        sks,
        understanding,
        isPassiveEmpty: isPassive && courseTasks.length === 0,
        grade,
      };
    });

    const activeGradeMap: Record<string, Grade> = {};
    for (const e of entries) {
      if (!e.isPassiveEmpty && e.grade) activeGradeMap[e.name] = e.grade;
    }

    return entries.map((e) => ({
      name: e.name,
      sks: e.sks,
      understanding: e.understanding,
      grade:
        e.grade ??
        (Object.keys(activeGradeMap).length > 0 ? calcPassiveCourseGrade(activeGradeMap) : 'E'),
    }));
  }, [run]);

  if (!run) return null;

  const charInfo = charMap[run.characterId];
  const endingInfo = endingMap[run.endingId];
  const charAsset = getCharacterAsset(run.characterId);
  const endingNumber = parseInt(run.endingId.replace('END_', ''), 10) || 1;
  const finalDeck = run.finalDeck ?? [];
  const rawTasks = (run.activeTasks ?? []).filter((t) => t.status !== 'QUEUED');

  const filteredTasks = rawTasks.filter((t) => {
    if (taskFilter === 'COMPLETED') return t.status === 'COMPLETED';
    if (taskFilter === 'PENDING') return t.status !== 'COMPLETED';
    return true;
  });

  const filteredFinalDeck = finalDeck.filter((cardId) => {
    if (tierFilter === 'ALL') return true;
    const card = teknikMap[cardId];
    const tier = card ? getCardTier(card.rarity) : 'Biasa';
    return tier === tierFilter;
  });

  return (
    <ModalBackdrop zIndex="z-[110]" onClose={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[1440px] max-w-[96%] h-[920px] max-h-[920px] bg-[#FAF6EE] border-4 border-[#3D2614] rounded-3xl p-5 sm:p-6 lg:p-7 flex flex-col justify-between shadow-2xl overflow-hidden text-[#3D2614]"
      >
        {/* ===================================================================== */}
        {/* TOP HEADER: Identity, Status, Vitalities, GPA, Score, Actions        */}
        {/* ===================================================================== */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b-2 border-[#D4C3A3] pb-4 shrink-0">
          {/* Left: Avatar & Identity */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl border-2 border-[#3D2614] bg-[#EADBCE] overflow-hidden shrink-0 shadow-sm">
              <img
                src={charAsset.avatar}
                alt={charInfo?.name ?? 'Mahasiswa'}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {run.isBestRun && (
                  <span className="px-3 py-1 rounded-lg bg-[#FEF3C7] text-[#92400E] border-2 border-[#F59E0B] text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                    <Trophy size={14} />
                    <span>{locale === 'zh' ? '最佳记录' : locale === 'ja' ? 'ベストラン' : locale === 'es-MX' ? 'MEJOR PARTIDA' : locale === 'id' ? 'REKOR TERBAIK' : 'BEST RUN'}</span>
                  </span>
                )}
                {run.isPersonalBest && (
                  <span className="px-3 py-1 rounded-lg bg-[#D1FAE5] text-[#065F46] border-2 border-[#10B981] text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                    <Trophy size={14} />
                    <span>{t('archiveDetail.personalBestBadge', undefined, locale)}</span>
                  </span>
                )}
                {run.isPinned && (
                  <span className="px-3 py-1 rounded-lg bg-[#E0F2FE] text-[#075985] border-2 border-[#38BDF8] text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                    <Pin size={14} />
                    <span>{locale === 'zh' ? '已置顶' : locale === 'ja' ? 'ピン留め済み' : locale === 'es-MX' ? 'FIJADO' : locale === 'id' ? 'DISEMATKAN' : 'PINNED'}</span>
                  </span>
                )}
                <span className="px-3 py-1 rounded-lg bg-[#EADBCE] text-[#3D2614] border border-[#CBB59D] text-xs font-black uppercase tracking-wider">
                  {charInfo ? `${localizeCharacter(charInfo as any, locale).name} · ${localizeCharacter(charInfo as any, locale).major}` : 'Mahasiswa'}
                </span>
                {run.endgameChoiceMode && (
                  <span
                    className={`px-3 py-1 rounded-lg border text-xs font-black uppercase tracking-wider ${
                      run.endgameChoiceMode === 'EARLY_COMPLETE'
                        ? 'bg-[#FFF7ED] text-[#9A3412] border-[#FDBA74]'
                        : 'bg-[#ECFDF5] text-[#065F46] border-[#6EE7B7]'
                    }`}
                  >
                    {run.endgameChoiceMode === 'EARLY_COMPLETE'
                      ? (locale === 'zh' ? '路线：提前结课' : locale === 'ja' ? '選択：早期完了' : locale === 'es-MX' ? 'Ruta: Cierre Anticipado' : (locale === 'en' || locale === 'en-slang') ? 'Path: Early Finish' : 'Jalur: Selesai Lebih Awal')
                      : (locale === 'zh' ? '路线：结课轻松期' : locale === 'ja' ? '選択：リラックス期間' : locale === 'es-MX' ? 'Ruta: Cierre Relajado' : (locale === 'en' || locale === 'en-slang') ? 'Path: Closing Phase' : 'Jalur: Fase Penutup Santai')}
                  </span>
                )}
                <span className="text-sm font-bold text-[#7A583A]">
                  {run.date} {run.finalCycle ? `· ${t('common.cycle', { cycle: run.finalCycle }, locale)} (${tPhase((run.finalPhase ?? 'Malam') as any, locale)})` : ''}
                  {timingStats.durationText !== '-' ? ` · ${locale === 'zh' ? '通关用时' : locale === 'ja' ? 'プレイ時間' : locale === 'es-MX' ? 'Duración' : locale === 'id' ? 'Durasi Run' : 'Duration'}: ${timingStats.durationText}` : ''}
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-black text-[#3D2614] tracking-tight mt-1 truncate">
                {endingInfo ? `Ending ${endingNumber}: ${localizeEnding({ id: run.endingId, title: endingInfo.title } as any, locale).title}` : (locale === 'zh' ? '完整学期记录' : locale === 'ja' ? '完全学期記録' : locale === 'es-MX' ? 'Expediente Completo del Semestre' : locale === 'id' ? 'Berkas Lengkap Semester' : 'Full Semester Record')}
              </h3>
            </div>
          </div>

          {/* Right: Vitality Metrics + Academic Summary + Actions */}
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap lg:flex-nowrap shrink-0">
            {/* Vitality Summary Bar (Prominent & Clear) */}
            <div className="flex items-center gap-2 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl px-3.5 py-2 text-sm font-black">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#EFF6FF] text-[#5170FF] border border-[#BFDBFE]">
                <Zap size={16} />
                <span>{run.finalEnergy ?? '-'}/10</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FEFCE8] text-[#B45309] border border-[#FEF08A]">
                <Heart size={16} />
                <span>{run.finalJoy ?? '-'}/10</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FEF2F2] text-[#FF3600] border border-[#FECACA]">
                <AlertTriangle size={16} />
                <span>{run.finalStress ?? '-'}/10</span>
              </div>
              {typeof run.absenceCount === 'number' && (
                <div className="px-2 py-1 rounded-xl bg-[#FAF6EE] text-[#5C3D24] border border-[#D4C3A3] text-xs font-black">
                  {locale === 'zh' ? '缺勤' : locale === 'ja' ? '欠席' : locale === 'es-MX' ? 'Faltas' : locale === 'id' ? 'Bolos' : 'Absence'}: {run.absenceCount}x
                </div>
              )}
            </div>

            {/* GPA & Final Score */}
            <div className="flex items-center gap-4 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl px-4 py-2">
              <div className="text-right">
                <span className="block text-xs font-black uppercase text-[#7A583A]">{locale === 'zh' ? '最终绩点' : locale === 'ja' ? '最終GPA' : locale === 'es-MX' ? 'GPA Final' : locale === 'id' ? 'IPK Akhir' : 'Final GPA'}</span>
                <strong className="text-2xl font-black text-[#2D6A4F]">{run.finalGpa.toFixed(2)}</strong>
              </div>
              <div className="w-px h-8 bg-[#D4C3A3]" />
              <div className="text-right">
                <span className="block text-xs font-black uppercase text-[#7A583A]">{locale === 'zh' ? '总评分' : locale === 'ja' ? '最終スコア' : locale === 'es-MX' ? 'Puntaje Final' : locale === 'id' ? 'Skor Akhir' : 'Final Score'}</span>
                <strong className="text-2xl font-black text-[#B45309]">{run.finalScore}</strong>
              </div>
            </div>

            {/* Sematkan Run Button */}
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click');
                onTogglePin(run.runId);
              }}
              className={`flat-sheen px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center gap-2 border-2 transition-colors cursor-pointer ${
                run.isPinned
                  ? 'bg-[#075985] text-[#FAF6EE] border-[#075985] hover:bg-[#0369A1]'
                  : 'bg-[#F5EFE6] text-[#3D2614] border-[#D4C3A3] hover:bg-[#EADBCE]'
              }`}
            >
              <Pin size={16} />
              <span className="hidden sm:inline">
                {run.isPinned
                  ? (locale === 'zh' ? '取消置顶' : locale === 'ja' ? 'ピン留め解除' : locale === 'es-MX' ? 'Desfijar' : locale === 'id' ? 'Lepas Sematan' : 'Unpin')
                  : (locale === 'zh' ? '置顶记录' : locale === 'ja' ? 'ピン留めする' : locale === 'es-MX' ? 'Fijar Partida' : locale === 'id' ? 'Sematkan Run' : 'Pin Run')}
              </span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              title={t('common.close', undefined, locale)}
              className="p-2.5 sm:p-3 rounded-2xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#D4C3A3] text-[#3D2614] transition-colors cursor-pointer"
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {/* Pin Notice Alert (if any) */}
        {pinNotice && (
          <div className="my-2 px-4 py-2 rounded-xl bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] text-sm font-black flex items-center justify-between">
            <span>{pinNotice}</span>
          </div>
        )}

        {/* ===================================================================== */}
        {/* MAIN NAVIGATION TABS: Clean, Punchy, Single-Row Binder Tabs           */}
        {/* ===================================================================== */}
        <div className="flex items-center gap-2.5 my-3.5 overflow-x-auto no-scrollbar shrink-0">
          {[
            { id: 'DECK' as const, label: `🎴 ${t('endingScreen.tabFinalDeck', undefined, locale)}`, count: finalDeck.length, icon: <Layers size={18} /> },
            { id: 'TRANSCRIPT' as const, label: `📄 ${t('endingScreen.tabTranscript', undefined, locale)}`, count: characterCourses.length, icon: <FileText size={18} /> },
            { id: 'PLAY_STYLE' as const, label: `🧭 ${t('endingScreen.tabTempo', undefined, locale)}`, count: null, icon: <Compass size={18} /> },
            { id: 'ACTION_LOG' as const, label: `📜 ${t('endingScreen.tabLog', undefined, locale)}`, count: history.length, icon: <ScrollText size={18} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundManager.playSfx('click');
                setActiveTab(tab.id);
              }}
              className={`px-5 py-2.5 rounded-2xl text-sm font-black tracking-wider uppercase flex items-center gap-2.5 transition-all cursor-pointer border-2 shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614] shadow-md'
                  : 'bg-[#F5EFE6] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span
                  className={`px-2 py-0.5 rounded-lg text-xs font-black ${
                    activeTab === tab.id ? 'bg-[#FAF6EE] text-[#3D2614]' : 'bg-[#EADBCE] text-[#5C3D24]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ===================================================================== */}
        {/* TAB CONTENT BODY                                                      */}
        {/* ===================================================================== */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {/* ===================================================================== */}
          {/* TAB 1: KOLEKSI DECK (SUB-VIEW: DECK LENGKAP ATAU TOP 3 & TEMPO PIKIR)  */}
          {/* ===================================================================== */}
          {activeTab === 'DECK' && (
            <div className="h-full flex flex-col gap-3.5 overflow-hidden">
              {/* Sub-View Switcher Bar + Filter Pills */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-2.5 shrink-0">
                {/* Mode Switcher */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      setDeckSubView('DECK_CATALOG');
                    }}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer border ${
                      deckSubView === 'DECK_CATALOG'
                        ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                        : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
                    }`}
                  >
                    <Layers size={16} />
                    <span>{t('archiveDetail.deckCatalogBtn', { count: finalDeck.length }, locale)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      setDeckSubView('TIMING_AND_TOP3');
                    }}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer border ${
                      deckSubView === 'TIMING_AND_TOP3'
                        ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                        : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
                    }`}
                  >
                    <Timer size={16} />
                    <span>{t('archiveDetail.tempoBtn', undefined, locale)}</span>
                  </button>
                </div>

                {/* Secondary Filter: Tier Filter when in Deck Catalog */}
                {deckSubView === 'DECK_CATALOG' && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-black text-[#7A583A] uppercase tracking-wider flex items-center gap-1 mr-1">
                      <Filter size={13} /> {t('archiveDetail.tierFilter', undefined, locale)}
                    </span>
                    {(['ALL', 'Biasa', 'Langka', 'Epik', 'Paripurna'] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setTierFilter(tier)}
                        className={`px-3 py-1 rounded-lg text-xs font-black uppercase transition-colors cursor-pointer border ${
                          tierFilter === tier
                            ? 'bg-[#5C3D24] text-[#FAF6EE] border-[#5C3D24]'
                            : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
                        }`}
                      >
                        {tier === 'ALL' ? t('archiveDetail.filterAll', undefined, locale) : tTier(tier, locale)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* VIEW A: DECK CATALOG (Spacious, Legible, Large Cards) */}
              {deckSubView === 'DECK_CATALOG' && (
                <div className="flex-1 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-4 flex flex-col overflow-hidden">
                  {filteredFinalDeck.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-center p-8">
                      <p className="text-base font-bold text-[#7A583A]">
                        {finalDeck.length === 0
                          ? t('archiveDetail.emptyDeckOld', undefined, locale)
                          : t('archiveDetail.emptyDeckFilter', undefined, locale)}
                      </p>
                    </div>
                  ) : (
                    <div className="flex-1 overflow-y-auto pr-1.5 custom-scrollbar grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3.5 content-start">
                      {filteredFinalDeck.map((cardId, index) => {
                        const rawCard = teknikMap[cardId];
                        const card = rawCard ? localizeTechnique(rawCard, locale) : undefined;
                        const tier = rawCard ? getCardTier(rawCard.rarity) : 'Biasa';
                        const tierStyle = getCardTierBadgeStyle(tier);
                        const topInfo = top3Map.get(cardId);

                        return (
                          <div
                            key={`${cardId}-${index}`}
                            className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 flex items-center gap-4 hover:border-[#8C6D53] transition-all shadow-xs"
                          >
                            {/* Card Illustration Thumbnail */}
                            <div className="w-24 sm:w-26 aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#D4C3A3] bg-[#F5EFE6] shrink-0 shadow-inner flex items-center justify-center">
                              {card ? (
                                <div className="pointer-events-none flex items-center justify-center">
                                  <FigmaCardView
                                    card={card}
                                    width={104}
                                  />
                                </div>
                              ) : (
                                <img
                                  src={getCardAsset(cardId)}
                                  alt={cardId}
                                  className="w-full h-full object-contain"
                                />
                              )}
                            </div>

                            {/* Card Content & Stats */}
                            <div className="flex-1 min-w-0 space-y-2">
                              {/* Tier Badge & Time Requirement */}
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-2">
                                  <span className={`px-2.5 py-0.5 rounded-md text-xs uppercase border ${tierStyle}`}>
                                    {tTier(tier, locale)}
                                  </span>
                                  <span className="text-xs font-bold text-[#7A583A] bg-[#EADBCE] px-2 py-0.5 rounded-md border border-[#CBB59D]">
                                    {locale === 'zh' ? '时段' : locale === 'ja' ? '時間帯' : locale === 'es-MX' ? 'Tiempo' : locale === 'id' ? 'Waktu' : 'Time'}: {card?.timeRequirement === 'Bebas' ? (locale === 'zh' ? '任意' : locale === 'ja' ? '自由' : locale === 'es-MX' ? 'Libre' : locale === 'id' ? 'Bebas' : 'Anytime') : tPhase((card?.timeRequirement ?? 'Bebas') as any, locale)}
                                  </span>
                                </div>
                                {topInfo && (
                                  <span className="px-2.5 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B] text-xs font-black flex items-center gap-1">
                                    <Star size={12} className="fill-[#F59E0B]" />
                                    <span>TOP #{topInfo.rank} ({topInfo.count}x)</span>
                                  </span>
                                )}
                              </div>

                              {/* Card Title */}
                              <h5 className="text-lg font-black text-[#3D2614] truncate">
                                {card?.name ?? (locale === 'zh' ? '学习卡牌' : locale === 'ja' ? '学習カード' : locale === 'es-MX' ? 'Carta de Estudio' : locale === 'id' ? 'Kartu Catatan Belajar' : 'Study Card')}
                              </h5>

                              {/* Card Effect Description (Full & Readable, Rule 14 compliant) */}
                              <p className="text-sm font-bold text-[#5C3D24] leading-relaxed line-clamp-3">
                                {card?.specialEffect || card?.description || '-'}
                              </p>

                              {/* Stat Deltas (Prominent Pills) */}
                              {card && (
                                <div className="flex items-center gap-2 flex-wrap pt-1 text-sm font-black">
                                  <span className="px-2.5 py-0.5 rounded-md bg-[#EFF6FF] text-[#5170FF] border border-[#BFDBFE]">
                                    {t('common.energy', undefined, locale)} {card.energy}
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-md bg-[#FEF2F2] text-[#FF3600] border border-[#FECACA]">
                                    {t('common.stress', undefined, locale)} {card.stress > 0 ? `+${card.stress}` : card.stress}
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-md bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]">
                                    {t('common.understanding', undefined, locale)} +{card.understanding}
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-md bg-[#FDF4FF] text-[#A21CAF] border border-[#F5D0FE]">
                                    {t('common.progress', undefined, locale)} +{card.progress}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* VIEW B: TOP 3 CARDS & DECISION TIMING ANALYSIS */}
              {deckSubView === 'TIMING_AND_TOP3' && (
                <div className="flex-1 grid grid-cols-12 gap-4 overflow-hidden">
                  {/* Left 6 Cols: Podium 3 Kartu Terfavorit */}
                  <div className="col-span-12 lg:col-span-6 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between border-b-2 border-[#D4C3A3] pb-3 mb-4 shrink-0">
                      <div>
                        <h4 className="text-lg font-black text-[#3D2614] uppercase tracking-wide flex items-center gap-2">
                          <Trophy size={20} className="text-[#B45309]" />
                          <span>{t('archiveDetail.top3Title', undefined, locale)}</span>
                        </h4>
                        <p className="text-sm font-semibold text-[#7A583A]">
                          {t('archiveDetail.top3Sub', undefined, locale)}
                        </p>
                      </div>
                    </div>

                    {top3Cards.length === 0 ? (
                      <div className="flex-1 flex items-center justify-center text-center p-8">
                        <p className="text-base font-bold text-[#7A583A]">
                          {t('archiveDetail.top3Empty', undefined, locale)}
                        </p>
                      </div>
                    ) : (
                      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar grid grid-cols-3 gap-3.5 content-start">
                        {top3Cards.map((item, idx) => (
                          <div
                            key={item.id}
                            className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-3.5 flex flex-col items-center text-center gap-2 shadow-xs hover:border-[#8C6D53] transition-all"
                          >
                            <span
                              className={`px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider ${
                                idx === 0
                                  ? 'bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]'
                                  : 'bg-[#3D2614] text-[#FAF6EE]'
                              }`}
                            >
                              #{idx + 1} · {item.count}{t('archiveDetail.top3Used', undefined, locale)}
                            </span>
                            <div className="w-28 sm:w-32 aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#D4C3A3] bg-[#F5EFE6] shadow-sm flex items-center justify-center">
                              {item.data ? (
                                <div className="pointer-events-none flex items-center justify-center">
                                  <FigmaCardView
                                    card={item.data}
                                    width={128}
                                  />
                                </div>
                              ) : (
                                <img
                                  src={getCardAsset(item.id)}
                                  alt={item.id}
                                  className="w-full h-full object-contain"
                                />
                              )}
                            </div>
                            <h5 className="text-base font-black text-[#3D2614] leading-snug line-clamp-2">
                              {item.data?.name ?? (locale === 'id' ? 'Kartu Teknik' : 'Technique Card')}
                            </h5>
                            {item.data && (
                              <div className="flex items-center justify-center gap-1.5 flex-wrap text-xs font-black text-[#5C3D24]">
                                <span>{t('common.understanding', undefined, locale)} +{item.data.understanding}</span>
                                <span>·</span>
                                <span>{t('common.progress', undefined, locale)} +{item.data.progress}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right 6 Cols: Decision Latency & Tempo Analysis */}
                  <div className="col-span-12 lg:col-span-6 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
                    <div className="flex items-center justify-between border-b-2 border-[#D4C3A3] pb-3 shrink-0">
                      <div>
                        <h4 className="text-lg font-black text-[#3D2614] uppercase tracking-wide flex items-center gap-2">
                          <Timer size={20} className="text-[#2D6A4F]" />
                          <span>{t('archiveDetail.timingTitle', undefined, locale)}</span>
                        </h4>
                        <p className="text-sm font-semibold text-[#7A583A]">
                          {t('archiveDetail.timingSub', undefined, locale)}
                        </p>
                      </div>
                      <span className="px-3 py-1.5 rounded-xl bg-[#FEF3C7] text-[#92400E] border-2 border-[#FDE68A] text-xs font-black uppercase tracking-wider">
                        {run.maps15?.latency?.tempoLabel ?? (locale === 'id' ? 'Deliberatif-Seimbang' : 'Deliberate-Balanced')}
                      </span>
                    </div>

                    {/* 4 Metric Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-3.5 text-center shadow-xs">
                        <span className="block text-xs font-black uppercase text-[#7A583A] mb-1">
                          {t('archiveDetail.durationLabel', undefined, locale)}
                        </span>
                        <strong className="text-xl sm:text-2xl font-black text-[#075985]">
                          {timingStats.durationText}
                        </strong>
                      </div>

                      <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-3.5 text-center shadow-xs">
                        <span className="block text-xs font-black uppercase text-[#7A583A] mb-1">
                          {t('archiveDetail.avgCardLabel', undefined, locale)}
                        </span>
                        <strong className="text-xl sm:text-2xl font-black text-[#3D2614]">
                          {timingStats.avgCardSec} <span className="text-sm font-bold">{t('archiveDetail.secUnit', undefined, locale)}</span>
                        </strong>
                      </div>

                      <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-3.5 text-center shadow-xs">
                        <span className="block text-xs font-black uppercase text-[#7A583A] mb-1">
                          {t('archiveDetail.avgRestLabel', undefined, locale)}
                        </span>
                        <strong className="text-xl sm:text-2xl font-black text-[#B45309]">
                          {timingStats.avgRestSec} <span className="text-sm font-bold">{t('archiveDetail.secUnit', undefined, locale)}</span>
                        </strong>
                      </div>

                      <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-3.5 text-center shadow-xs">
                        <span className="block text-xs font-black uppercase text-[#7A583A] mb-1">
                          {t('archiveDetail.avgAllLabel', undefined, locale)}
                        </span>
                        <strong className="text-xl sm:text-2xl font-black text-[#2D6A4F]">
                          {timingStats.overallSec} <span className="text-sm font-bold">{t('archiveDetail.secUnit', undefined, locale)}</span>
                        </strong>
                      </div>
                    </div>

                    {/* Durasi Mikir per Chapter */}
                    {run.maps15?.latency && (
                      <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black uppercase tracking-wider text-[#7A583A]">
                            {t('archiveDetail.chapterDurationTitle', undefined, locale)}
                          </span>
                          <span className="text-xs font-bold text-[#5C3D24]">
                            {t('archiveDetail.fastestLabel', undefined, locale)} <strong>{timingStats.fastestSec}s</strong> · {t('archiveDetail.slowestLabel', undefined, locale)} <strong>{timingStats.slowestSec}s</strong>
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-2.5 text-center">
                          {run.maps15.latency.chapterAvgSeconds.map((sec, i) => (
                            <div key={i} className="bg-[#F5EFE6] border border-[#D4C3A3] rounded-xl py-2 px-2.5">
                              <span className="block text-xs font-black text-[#7A583A]">{t('common.chapter', { chapter: i + 1 }, locale)}</span>
                              <strong className="text-base font-black text-[#3D2614]">{sec.toFixed(1)} {t('archiveDetail.secUnit', undefined, locale)}</strong>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Psychological Hesitation vs Impulsive Ratio */}
                    {run.maps15?.latency && (
                      <div className="grid grid-cols-2 gap-3 text-sm font-bold">
                        <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-3.5 flex items-center justify-between">
                          <span className="text-[#7A583A]">{t('archiveDetail.spontaneousLabel', undefined, locale)}</span>
                          <strong className="text-base font-black text-[#2D6A4F]">
                            {run.maps15.latency.impulsiveCount}x
                          </strong>
                        </div>
                        <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-3.5 flex items-center justify-between">
                          <span className="text-[#7A583A]">{t('archiveDetail.hesitantLabel', undefined, locale)}</span>
                          <strong className="text-base font-black text-[#B91C1C]">
                            {run.maps15.latency.hesitationCount}x
                          </strong>
                        </div>
                      </div>
                    )}

                    {/* Activity Proportions */}
                    {run.maps15?.actionCounts && (
                      <div className="bg-[#EADBCE] border-2 border-[#CBB59D] rounded-2xl p-3.5 flex items-center justify-between text-sm font-black text-[#3D2614]">
                        <span className="flex items-center gap-1.5">
                          <Activity size={16} /> {t('archiveDetail.actionProportion', undefined, locale)}
                        </span>
                        <span>
                          {t('archiveDetail.cardsCount', { count: run.maps15.actionCounts.card }, locale)} · {t('archiveDetail.restsCount', { count: run.maps15.actionCounts.rest }, locale)} · {t('archiveDetail.lecturesCount', { count: run.maps15.actionCounts.lecture }, locale)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 2: TRANSKRIP KHS & RINCIAN TUGAS                                  */}
          {/* ===================================================================== */}
          {activeTab === 'TRANSCRIPT' && (
            <div className="h-full grid grid-cols-12 gap-4 lg:gap-5 overflow-hidden">
              {/* Left 6 Cols: KHS Mata Kuliah */}
              <div className="col-span-12 lg:col-span-6 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-4 sm:p-5 flex flex-col overflow-hidden">
                <div className="border-b-2 border-[#D4C3A3] pb-3 mb-3.5 shrink-0">
                  <h4 className="text-lg font-black text-[#3D2614] uppercase tracking-wide flex items-center gap-2">
                    <FileText size={20} className="text-[#5C3D28]" />
                    <span>{t('archiveDetail.khsTitle', undefined, locale)}</span>
                  </h4>
                  <p className="text-sm font-semibold text-[#7A583A]">
                    {t('archiveDetail.khsSub', undefined, locale)}
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto pr-1.5 custom-scrollbar space-y-3">
                  {characterCourses.map((c) => (
                    <div
                      key={c.name}
                      className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 flex items-center justify-between gap-4 shadow-xs"
                    >
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-lg font-black text-[#3D2614] truncate">{tCourse(c.name, locale)}</span>
                          <span className="text-xs font-black text-[#7A583A] bg-[#EADBCE] px-3 py-1 rounded-lg border border-[#CBB59D]">
                            {c.sks} SKS · {t('common.understanding', undefined, locale)} {c.understanding} pt
                          </span>
                        </div>
                        <div className="w-full h-3 bg-[#EADBCE] rounded-full overflow-hidden border border-[#CBB59D]">
                          <div
                            className="h-full bg-[#FF976A]"
                            style={{ width: `${Math.min(100, Math.round((c.understanding / 100) * 100))}%` }}
                          />
                        </div>
                      </div>
                      <div
                        className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center text-xl font-black shrink-0 shadow-xs ${
                          GRADE_STYLE_MAP[c.grade] ?? 'bg-[#EADBCE] text-[#3D2614] border-[#CBB59D]'
                        }`}
                      >
                        {c.grade}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right 6 Cols: Rincian Penyelesaian Tugas */}
              <div className="col-span-12 lg:col-span-6 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-4 sm:p-5 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b-2 border-[#D4C3A3] pb-3 mb-3.5 shrink-0 flex-wrap gap-2">
                  <div>
                    <h4 className="text-lg font-black text-[#3D2614] uppercase tracking-wide flex items-center gap-2">
                      <CheckCircle2 size={20} className="text-[#2D6A4F]" />
                      <span>{t('archiveDetail.tasksTitle', undefined, locale)}</span>
                    </h4>
                    <p className="text-sm font-semibold text-[#7A583A]">
                      {t('archiveDetail.tasksTotalDone', { completed: run.completedTasksCount, total: rawTasks.length }, locale)}
                    </p>
                  </div>

                  {/* Filter Status Tugas */}
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'ALL', label: t('archiveDetail.filterAll', undefined, locale) },
                        { id: 'COMPLETED', label: t('archiveDetail.filterDone', undefined, locale) },
                        { id: 'PENDING', label: t('archiveDetail.filterPending', undefined, locale) },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTaskFilter(f.id as any)}
                        className={`px-3 py-1 rounded-lg text-xs font-black uppercase transition-colors cursor-pointer border ${
                          taskFilter === f.id
                            ? 'bg-[#5C3D24] text-[#FAF6EE] border-[#5C3D24]'
                            : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredTasks.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-center p-8">
                    <p className="text-base font-bold text-[#7A583A]">
                      {t('archiveDetail.tasksEmpty', undefined, locale)}
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto pr-1.5 custom-scrollbar space-y-3">
                    {filteredTasks.map((rawT) => {
                      const tLoc = localizeTask(rawT, locale);
                      const isDone = rawT.status === 'COMPLETED';
                      const pct =
                        rawT.targetProgress > 0
                          ? Math.min(100, Math.round((rawT.progress / rawT.targetProgress) * 100))
                          : 0;
                      return (
                        <div
                          key={rawT.id}
                          className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 flex items-center justify-between gap-4 shadow-xs"
                        >
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              {isDone ? (
                                <CheckCircle2 size={18} className="text-[#16A34A] shrink-0" />
                              ) : (
                                <XCircle size={18} className="text-[#B91C1C] shrink-0" />
                              )}
                              <span className="text-lg font-black text-[#3D2614] truncate">{tLoc.name}</span>
                              <span className="px-2.5 py-0.5 rounded-lg bg-[#EADBCE] text-[#5C3D24] text-xs font-black uppercase">
                                {tScale(rawT.scale, locale)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm font-bold text-[#5C3D24]">
                              <span>{tCourse(rawT.course, locale)}</span>
                              <span>
                                {t('common.progress', undefined, locale)}: <strong>{rawT.progress}/{rawT.targetProgress}</strong> ({pct}%) ·{' '}
                                <span className={isDone ? 'text-[#16A34A]' : 'text-[#B91C1C]'}>
                                  {isDone
                                    ? t('archiveDetail.taskSubmitted', undefined, locale)
                                    : rawT.status === 'DROPPED'
                                    ? t('archiveDetail.taskDropped', undefined, locale)
                                    : t('archiveDetail.taskUnfinished', undefined, locale)}
                                </span>
                              </span>
                            </div>
                          </div>

                          {rawT.finalGrade && (
                            <div
                              className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center text-lg font-black shrink-0 ${
                                GRADE_STYLE_MAP[rawT.finalGrade] ?? 'bg-[#EADBCE] text-[#3D2614] border-[#CBB59D]'
                              }`}
                            >
                              {rawT.finalGrade}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 3: RAPOR GAYA MAIN                                                */}
          {/* ===================================================================== */}
          {activeTab === 'PLAY_STYLE' && (
            <div className="h-full overflow-y-auto custom-scrollbar pr-1">
              <PlayStyleCard profile={evaluatePlayStyle(run)} />
            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 4: CATATAN BABAK (FULL ACTION LOG)                                */}
          {/* ===================================================================== */}
          {activeTab === 'ACTION_LOG' && (
            <ArchiveRunActionLog history={history} />
          )}
        </div>
      </div>
    </ModalBackdrop>
  );
};
