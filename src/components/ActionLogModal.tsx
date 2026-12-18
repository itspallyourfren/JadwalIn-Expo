// src/components/ActionLogModal.tsx - Chronological Action History & Fluctuation Log Modal
import React, { useState } from 'react';
import {
  ScrollText,
  X,
  BookOpen,
  Target,
  Sparkles,
  Zap,
  Heart,
  AlertTriangle,
  Layers,
  Coffee,
  GraduationCap,
  FileText,
  CheckCircle2,
  Moon,
  CalendarDays,
  Bot,
} from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { ModalBackdrop } from './ModalBackdrop';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { getCourseUnderstandingCap } from '../engine/formula';
import {
  t,
  tTaskName,
  tCourse,
  tPhase,
  formatActionLogTitle,
  formatActionLogDescription,
  formatActionLogEffect,
} from '../engine/i18n';
import type { ActionLogEntry } from '../data/types';

type ActionLogModalProps = {
  isOpen: boolean;
  onClose: () => void;
  actionHistory: ActionLogEntry[];
};

type FilterCategory = 'ALL' | 'CARD' | 'REST' | 'LECTURE' | 'EVENT' | 'TASK' | 'NIGHT';

const TYPE_CONFIG: Record<
  string,
  { label: string; text: string; bg: string; border: string; icon: React.FC<{ size?: number; className?: string }> }
> = {
  CARD: {
    label: 'KARTU TEKNIK',
    text: 'text-[var(--color-coffee-roast)]',
    bg: 'bg-[var(--color-peanut-tan)]/30',
    border: 'border-[var(--color-coffee-umber)]/30',
    icon: Layers,
  },
  REST: {
    label: 'ISTIRAHAT',
    text: 'text-[var(--color-understanding)]',
    bg: 'bg-[var(--color-understanding)]/15',
    border: 'border-[var(--color-understanding)]/30',
    icon: Coffee,
  },
  LECTURE: {
    label: 'KULIAH',
    text: 'text-[var(--color-energy)]',
    bg: 'bg-[var(--color-energy)]/15',
    border: 'border-[var(--color-energy)]/30',
    icon: GraduationCap,
  },
  TASK: {
    label: 'TUGAS MASUK',
    text: 'text-[var(--color-burden)]',
    bg: 'bg-[var(--color-burden)]/15',
    border: 'border-[var(--color-burden)]/30',
    icon: FileText,
  },
  TURN_IN: {
    label: 'KUMPUL TUGAS',
    text: 'text-[var(--color-coffee-roast)]',
    bg: 'bg-[var(--color-accent-amber)]/20',
    border: 'border-[var(--color-accent-amber)]/40',
    icon: CheckCircle2,
  },
  EVENT: {
    label: 'EVENT KAMPUS',
    text: 'text-[var(--color-coffee-umber)]',
    bg: 'bg-[var(--color-coffee-umber)]/15',
    border: 'border-[var(--color-coffee-umber)]/30',
    icon: Sparkles,
  },
  NIGHT: {
    label: 'TRANSISI MALAM',
    text: 'text-[var(--color-leather-cedar)]',
    bg: 'bg-[var(--color-leather-cedar)]/15',
    border: 'border-[var(--color-leather-cedar)]/30',
    icon: Moon,
  },
};

const getUnderstandingTier = (val: number, loc: string = 'id'): { label: string; color: string } => {
  if (val >= 80) return {
    label: loc === 'id' ? 'Grade A (Unggul)' : loc === 'zh' ? 'A等 (优秀)' : loc === 'ja' ? 'A評価 (優)' : loc === 'es-MX' ? 'Grado A (Sobresaliente)' : (loc === 'en-slang' ? 'Grade A (Cracked)' : 'Grade A (Mastery)'),
    color: 'text-[var(--color-coffee-roast)]'
  };
  if (val >= 60) return {
    label: loc === 'id' ? 'Grade B (Kompeten)' : loc === 'zh' ? 'B等 (良好)' : loc === 'ja' ? 'B評価 (良)' : loc === 'es-MX' ? 'Grado B (Competente)' : (loc === 'en-slang' ? 'Grade B (Solid)' : 'Grade B (Proficient)'),
    color: 'text-[var(--color-coffee-umber)]'
  };
  return {
    label: loc === 'id' ? 'Grade C (Dasar)' : loc === 'zh' ? 'C等 (基础)' : loc === 'ja' ? 'C評価 (可)' : loc === 'es-MX' ? 'Grado C (Básico)' : (loc === 'en-slang' ? 'Grade C (Base)' : 'Grade C (Foundation)'),
    color: 'text-[var(--color-coffee-umber)]/70'
  };
};

export const ActionLogModal: React.FC<ActionLogModalProps> = ({
  isOpen,
  onClose,
  actionHistory,
}) => {
  const [filter, setFilter] = useState<FilterCategory>('ALL');
  const [selectedCycle, setSelectedCycle] = useState<number | 'ALL'>('ALL');
  const locale = useSettingsStore((s) => s.locale);

  if (!isOpen) return null;

  const availableCycles = Array.from(new Set(actionHistory.map((item) => item.cycle))).sort((a, b) => a - b);

  const cycleHistory = selectedCycle === 'ALL'
    ? actionHistory
    : actionHistory.filter((i) => i.cycle === selectedCycle);

  const filteredHistory = cycleHistory.filter((item) => {
    if (filter === 'ALL') return true;
    if (filter === 'TASK') return item.type === 'TASK' || item.type === 'TURN_IN';
    return item.type === filter;
  });

  const getHeaderTag = () => {
    switch (locale) {
      case 'zh': return '学生学期日志';
      case 'ja': return '学生学術ジャーナル';
      case 'es-MX': return 'DIARIO ACADÉMICO ESTUDIANTIL';
      case 'en':
      case 'en-slang': return 'STUDENT ACADEMIC JOURNAL';
      default: return 'JURNAL AKADEMIK MAHASISWA';
    }
  };

  const getHeaderTitle = () => {
    switch (locale) {
      case 'zh': return `学期历史记录 (${actionHistory.length} 条记录)`;
      case 'ja': return `学期履歴 (${actionHistory.length} 件の記録)`;
      case 'es-MX': return `Historial del Semestre (${actionHistory.length} Registros)`;
      case 'en':
      case 'en-slang': return `Semester History (${actionHistory.length} Entries)`;
      default: return `Riwayat Semester (${actionHistory.length} Catatan)`;
    }
  };

  const getTabName = (id: FilterCategory) => {
    switch (id) {
      case 'ALL': return locale === 'zh' ? '全部' : locale === 'ja' ? 'すべて' : locale === 'es-MX' ? 'Todo' : (locale === 'en' || locale === 'en-slang') ? 'All' : 'Semua';
      case 'CARD': return locale === 'zh' ? '卡牌' : locale === 'ja' ? 'カード' : locale === 'es-MX' ? 'Cartas' : (locale === 'en' || locale === 'en-slang') ? 'Cards' : 'Kartu';
      case 'REST': return locale === 'zh' ? '休息' : locale === 'ja' ? '休息' : locale === 'es-MX' ? 'Descanso' : (locale === 'en' || locale === 'en-slang') ? 'Rest' : 'Istirahat';
      case 'LECTURE': return locale === 'zh' ? '课程' : locale === 'ja' ? '講義' : locale === 'es-MX' ? 'Clases' : (locale === 'en' || locale === 'en-slang') ? 'Lecture' : 'Kuliah';
      case 'TASK': return locale === 'zh' ? '作业' : locale === 'ja' ? '課題' : locale === 'es-MX' ? 'Tareas' : (locale === 'en' || locale === 'en-slang') ? 'Tasks' : 'Tugas';
      case 'EVENT': return locale === 'zh' ? '事件' : locale === 'ja' ? 'イベント' : locale === 'es-MX' ? 'Eventos' : (locale === 'en' || locale === 'en-slang') ? 'Events' : 'Event';
      case 'NIGHT': return locale === 'zh' ? '夜晚' : locale === 'ja' ? '夜' : locale === 'es-MX' ? 'Noche' : (locale === 'en' || locale === 'en-slang') ? 'Night' : 'Malam';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'CARD': return locale === 'zh' ? '技巧卡牌' : locale === 'ja' ? 'テクニックカード' : locale === 'es-MX' ? 'CARTA DE TÉCNICA' : (locale === 'en' || locale === 'en-slang') ? 'TECHNIQUE CARD' : 'KARTU TEKNIK';
      case 'REST': return locale === 'zh' ? '日常休息' : locale === 'ja' ? '休息アクション' : locale === 'es-MX' ? 'DESCANSO' : (locale === 'en' || locale === 'en-slang') ? 'REST ACTION' : 'ISTIRAHAT';
      case 'LECTURE': return locale === 'zh' ? '讲义出席' : locale === 'ja' ? '講義出席' : locale === 'es-MX' ? 'CLASE' : (locale === 'en' || locale === 'en-slang') ? 'LECTURE' : 'KULIAH';
      case 'TASK': return locale === 'zh' ? '新任务下达' : locale === 'ja' ? '新課題提示' : locale === 'es-MX' ? 'NUEVA TAREA' : (locale === 'en' || locale === 'en-slang') ? 'TASK ARRIVAL' : 'TUGAS MASUK';
      case 'TURN_IN': return locale === 'zh' ? '作业交付' : locale === 'ja' ? '課題提出' : locale === 'es-MX' ? 'ENTREGA DE TAREA' : (locale === 'en' || locale === 'en-slang') ? 'TASK TURN-IN' : 'KUMPUL TUGAS';
      case 'EVENT': return locale === 'zh' ? '校园事件' : locale === 'ja' ? 'キャンパスイベント' : locale === 'es-MX' ? 'EVENTO DEL CAMPUS' : (locale === 'en' || locale === 'en-slang') ? 'CAMPUS EVENT' : 'EVENT KAMPUS';
      case 'NIGHT': return locale === 'zh' ? '夜间结算' : locale === 'ja' ? '夜間フェーズ' : locale === 'es-MX' ? 'TRANSICIÓN NOCTURNA' : (locale === 'en' || locale === 'en-slang') ? 'NIGHT TRANSITION' : 'TRANSISI MALAM';
      default: return TYPE_CONFIG[type]?.label ?? type;
    }
  };

  return (
    <ModalBackdrop zIndex="z-[120]" onClose={onClose}>
      <div className="relative w-[1240px] max-w-[95%] h-[860px] max-h-[880px] select-none">
        <GlassPanel
          shape="cutBoth"
          tone="glass-strong"
          className="w-full h-full"
          innerClassName="p-7 flex flex-col gap-4 h-full"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-[var(--color-coffee-umber)]/20 pb-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[var(--color-accent-amber)]/20 border border-[var(--color-accent-amber)]/40 flex items-center justify-center text-[var(--color-coffee-roast)] shrink-0">
                <ScrollText size={24} />
              </div>
              <div>
                <span className="text-xs font-black text-[var(--color-burden)] tracking-widest uppercase">
                  {getHeaderTag()}
                </span>
                <h2 className="text-3xl font-black text-[var(--color-coffee-roast)] mt-0.5">
                  {getHeaderTitle()}
                </h2>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-10 h-10 rounded-xl bg-[var(--color-paper-card)] hover:bg-[var(--color-peanut-tan)]/30 border border-[var(--color-coffee-umber)]/20 text-[var(--color-coffee-umber)] flex items-center justify-center cursor-pointer transition-colors"
              title={locale === 'id' ? 'Tutup (Esc)' : 'Close (Esc)'}
            >
              <X size={20} />
            </button>
          </div>

          {/* Cycle Selector & Filter Tabs */}
          <div className="flex gap-3 justify-between items-center">
            {/* Filter Tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  { id: 'ALL' as const, count: cycleHistory.length },
                  { id: 'CARD' as const, count: cycleHistory.filter((i) => i.type === 'CARD').length },
                  { id: 'REST' as const, count: cycleHistory.filter((i) => i.type === 'REST').length },
                  { id: 'LECTURE' as const, count: cycleHistory.filter((i) => i.type === 'LECTURE').length },
                  { id: 'TASK' as const, count: cycleHistory.filter((i) => i.type === 'TASK' || i.type === 'TURN_IN').length },
                  { id: 'EVENT' as const, count: cycleHistory.filter((i) => i.type === 'EVENT').length },
                  { id: 'NIGHT' as const, count: cycleHistory.filter((i) => i.type === 'NIGHT').length },
                ]
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-xl font-black text-sm whitespace-nowrap transition-colors cursor-pointer relative overflow-hidden flat-sheen ${
                    filter === tab.id
                      ? 'bg-[var(--color-coffee-roast)] text-white'
                      : 'bg-[var(--color-paper-card)] border border-[var(--color-coffee-umber)]/20 text-[var(--color-coffee-umber)] hover:border-[var(--color-coffee-roast)]'
                  }`}
                >
                  {getTabName(tab.id)} ({tab.count})
                </button>
              ))}
            </div>

            {/* Cycle / Hari Filter Selector */}
            <div className="flex items-center gap-1.5 shrink-0 bg-[var(--color-paper-card)] border border-[var(--color-coffee-umber)]/25 rounded-xl p-1.5">
              <button
                type="button"
                disabled={selectedCycle === 'ALL' || (availableCycles.length > 0 && selectedCycle <= availableCycles[0])}
                onClick={() => {
                  if (selectedCycle === 'ALL') return;
                  const idx = availableCycles.indexOf(selectedCycle);
                  if (idx > 0) setSelectedCycle(availableCycles[idx - 1]);
                }}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--color-coffee-roast)] disabled:opacity-25 disabled:cursor-not-allowed hover:bg-[var(--color-peanut-tan)]/30 text-base font-black transition-colors cursor-pointer"
                title={locale === 'id' ? 'Hari Sebelumnya' : 'Previous Day'}
              >
                ‹
              </button>
              <div className="flex items-center gap-2 px-2">
                <CalendarDays size={16} className="text-[var(--color-coffee-roast)] shrink-0" />
                <select
                  value={selectedCycle}
                  onChange={(e) => setSelectedCycle(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
                  className="bg-transparent text-[var(--color-coffee-roast)] font-black text-sm outline-none cursor-pointer"
                >
                  <option value="ALL" className="bg-[var(--color-paper-cream)] text-[var(--color-coffee-roast)]">
                    {locale === 'zh' ? '全部日程' : locale === 'ja' ? '全日程' : locale === 'es-MX' ? 'Todos los Días' : (locale === 'en' || locale === 'en-slang') ? 'All Days' : 'Semua Hari'}
                  </option>
                  {availableCycles.map((c) => (
                    <option key={c} value={c} className="bg-[var(--color-paper-cream)] text-[var(--color-coffee-roast)]">
                      {locale === 'zh' ? `第 ${c} 天` : locale === 'ja' ? `第 ${c} 日` : locale === 'es-MX' ? `Día ${c}` : (locale === 'en' || locale === 'en-slang') ? `Day ${c}` : `Hari ${c}`} ({actionHistory.filter((i) => i.cycle === c).length})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={selectedCycle === 'ALL' || (availableCycles.length > 0 && selectedCycle >= availableCycles[availableCycles.length - 1])}
                onClick={() => {
                  if (selectedCycle === 'ALL') {
                    if (availableCycles.length > 0) setSelectedCycle(availableCycles[0]);
                    return;
                  }
                  const idx = availableCycles.indexOf(selectedCycle);
                  if (idx < availableCycles.length - 1) setSelectedCycle(availableCycles[idx + 1]);
                }}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--color-coffee-roast)] disabled:opacity-25 disabled:cursor-not-allowed hover:bg-[var(--color-peanut-tan)]/30 text-base font-black transition-colors cursor-pointer"
                title={locale === 'id' ? 'Hari Berikutnya' : 'Next Day'}
              >
                ›
              </button>
            </div>
          </div>

          {/* History Entries List */}
          <div className="flex-1 overflow-y-auto pr-2 pb-4 flex flex-col gap-4">
            {filteredHistory.length === 0 ? (
              <div className="p-12 text-center text-base font-semibold text-[var(--color-coffee-umber)] bg-[var(--color-paper-card)] rounded-2xl border border-[var(--color-coffee-umber)]/20 flex flex-col items-center gap-2.5">
                <ScrollText size={32} className="opacity-40 text-[var(--color-coffee-umber)]" />
                <span>
                  {selectedCycle !== 'ALL'
                    ? (locale === 'zh' ? `第 ${selectedCycle} 天暂无此类活动记录。` : locale === 'ja' ? `第 ${selectedCycle} 日の記録はありません。` : locale === 'es-MX' ? `Sin acciones registradas para el Día ${selectedCycle} en esta categoría.` : (locale === 'en' || locale === 'en-slang') ? `No actions recorded on Day ${selectedCycle} for this category.` : `Belum ada tindakan pada Hari ${selectedCycle} untuk kategori ini.`)
                    : (locale === 'zh' ? '当前学期暂无此类活动记录。' : locale === 'ja' ? '今学期の活動記録はありません。' : locale === 'es-MX' ? 'Sin acciones en esta categoría para el semestre actual.' : (locale === 'en' || locale === 'en-slang') ? 'No actions in this category for the active semester.' : 'Belum ada tindakan dalam kategori ini pada semester aktif.')}
                </span>
              </div>
            ) : (
              filteredHistory.map((item) => {
                const isAiEntry = item.title.includes('AI Co-Pilot');
                const baseConfig = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.CARD;
                const config = isAiEntry
                  ? { label: 'AI CO-PILOT', text: 'text-[#0369A1]', bg: 'bg-[#E0F2FE]', border: 'border-[#0284C7]', icon: Bot }
                  : { ...baseConfig, label: getTypeLabel(item.type) };
                const IconComponent = config.icon;

                return (
                  <div
                    key={item.id}
                    className={`bg-[var(--color-paper-card)] border ${
                      isAiEntry
                        ? 'border-[#0284C7]/50 border-l-4 border-l-[#0284C7] bg-[#F0F9FF]/80'
                        : 'border-[var(--color-coffee-umber)]/20'
                    } hover:border-[var(--color-coffee-roast)] rounded-2xl p-5 flex flex-col gap-3 transition-colors text-sm relative overflow-hidden shrink-0`}
                  >
                    {/* Entry Top Header */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex items-center gap-1.5 text-xs font-black uppercase px-3 py-1 rounded-md border ${config.bg} ${config.text} ${config.border}`}
                        >
                          <IconComponent size={15} />
                          <span>{config.label}</span>
                        </span>
                        <h4 className="font-black text-[var(--color-coffee-roast)] text-lg tracking-wide leading-snug">
                          {formatActionLogTitle(item, locale)}
                        </h4>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.decisionTimeMs !== undefined && item.decisionTimeMs > 0 && (
                          <span className="text-xs font-bold text-[var(--color-coffee-umber)] bg-[var(--color-paper-light)] px-2.5 py-1 rounded-md border border-[var(--color-coffee-umber)]/20 whitespace-nowrap">
                            ⏱ {(item.decisionTimeMs / 1000).toFixed(1)} {locale === 'id' ? 'dtk' : 's'}
                          </span>
                        )}
                        <span className="text-xs font-black text-[var(--color-coffee-roast)] bg-[var(--color-peanut-tan)]/35 px-3 py-1 rounded-md border border-[var(--color-coffee-umber)]/20 whitespace-nowrap">
                          {locale === 'id' ? `HARI ${item.cycle}` : (locale === 'zh' ? `第 ${item.cycle} 天` : locale === 'ja' ? `第 ${item.cycle} 日` : locale === 'es-MX' ? `DÍA ${item.cycle}` : `DAY ${item.cycle}`)} · {tPhase(item.phase, locale as any).toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {/* Narrative Description */}
                    <p className="text-base text-[var(--color-coffee-umber)] leading-relaxed font-medium whitespace-pre-line">
                      {formatActionLogDescription(item, locale)}
                    </p>

                    {/* Section 1: Base Stat Deltas */}
                    {item.deltaStats && (
                      <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                        {item.deltaStats.energy !== undefined && item.deltaStats.energy !== 0 && (
                          <span
                            className="flex items-center gap-1.5 px-3 py-1 rounded-lg border font-black text-sm bg-[var(--color-energy)]/15 text-[var(--color-energy)] border-[var(--color-energy)]/30"
                          >
                            <Zap size={15} fill="currentColor" />
                            <span>
                              {item.deltaStats.energy > 0 ? `+${item.deltaStats.energy}` : item.deltaStats.energy} {t('common.energy', undefined, locale)}
                            </span>
                          </span>
                        )}

                        {item.deltaStats.joy !== undefined && item.deltaStats.joy !== 0 && (
                          <span
                            className="flex items-center gap-1.5 px-3 py-1 rounded-lg border font-black text-sm bg-[var(--color-joy)]/15 text-[var(--color-coffee-roast)] border-[var(--color-joy)]/40"
                          >
                            <Heart size={15} fill="currentColor" />
                            <span>
                              {item.deltaStats.joy > 0 ? `+${item.deltaStats.joy}` : item.deltaStats.joy} {t('common.joy', undefined, locale)}
                            </span>
                          </span>
                        )}

                        {item.deltaStats.stress !== undefined && item.deltaStats.stress !== 0 && (
                          <span
                            className="flex items-center gap-1.5 px-3 py-1 rounded-lg border font-black text-sm bg-[var(--color-stress)]/15 text-[var(--color-stress)] border-[var(--color-stress)]/30"
                          >
                            <AlertTriangle size={15} />
                            <span>
                              {item.deltaStats.stress > 0 ? `+${item.deltaStats.stress}` : item.deltaStats.stress} {t('common.stress', undefined, locale)}
                            </span>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Section 2: Progress Fluctuations */}
                    {item.deltaProgress && item.deltaProgress.length > 0 && (
                      <div className="flex flex-col gap-2 pt-2 border-t border-[var(--color-coffee-umber)]/15">
                        <span className="text-xs font-black uppercase tracking-wider text-[var(--color-coffee-roast)]">
                          {locale === 'zh' ? '任务进度变动:' : locale === 'ja' ? '課題進捗の変動:' : locale === 'es-MX' ? 'Fluctuación de Progreso de Tarea:' : (locale === 'en' || locale === 'en-slang') ? 'Assignment Progress Fluctuations:' : 'Fluktuasi Progres Pengerjaan Tugas:'}
                        </span>
                        {item.deltaProgress.map((p, idx) => {
                          const newPct = Math.min(100, (p.newProgress / p.targetProgress) * 100);
                          const isComplete = p.newProgress >= p.targetProgress;

                          return (
                            <div
                              key={idx}
                              className="flex flex-col gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-paper-light)] border border-[var(--color-coffee-umber)]/20 text-sm"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-[var(--color-coffee-roast)] font-bold truncate">
                                  <Target size={15} className={isComplete ? "text-emerald-600 shrink-0" : "text-[#FF73FE] shrink-0"} />
                                  <span className="truncate">{tTaskName(p.taskName, locale)}</span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className={`font-black ${isComplete ? 'text-emerald-700' : 'text-[#FF73FE]'}`}>
                                    {p.delta > 0 ? `▲ +${p.delta}%` : p.delta < 0 ? `▼ ${p.delta}%` : '0%'}
                                  </span>
                                  <span className="text-xs font-bold text-[var(--color-coffee-umber)]">
                                    ({p.prevProgress}% → {p.newProgress}% / {p.targetProgress}%)
                                  </span>
                                </div>
                              </div>

                              {/* Flat Progress Bar */}
                              <div className="w-full h-2 rounded-full bg-[var(--color-peanut-tan)]/40 overflow-hidden relative">
                                <div
                                  className={`h-full transition-all duration-300 ${isComplete ? 'bg-emerald-600' : 'bg-[#FF73FE]'}`}
                                  style={{ width: `${newPct}%` }}
                                />
                              </div>

                              {isComplete && (
                                <div className="flex items-center gap-1.5 text-xs font-black text-emerald-700">
                                  <CheckCircle2 size={14} />
                                  <span>{locale === 'zh' ? '目标达成 (100%) · 可随时提交!' : locale === 'ja' ? '目標達成 (100%) · 提出準備完了!' : locale === 'es-MX' ? '¡Meta Alcanzada (100%) · Lista para Entregar!' : (locale === 'en-slang' ? 'Maxed Out (100%) · Ready to Turn In!' : (locale === 'en' ? 'Target Met (100%) · Ready to Submit!' : 'Target Tercapai (100%) · Siap Dikumpulkan!'))}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Section 3: Understanding Fluctuations */}
                    {item.deltaUnderstanding && item.deltaUnderstanding.length > 0 && (
                      <div className="flex flex-col gap-2 pt-2 border-t border-[var(--color-coffee-umber)]/15">
                        <span className="text-xs font-black uppercase tracking-wider text-[var(--color-coffee-roast)]">
                          {locale === 'zh' ? '课程理解度变动:' : locale === 'ja' ? '科目理解度の変動:' : locale === 'es-MX' ? 'Fluctuación de Puntos de Comprensión:' : (locale === 'en-slang' ? 'Brain Juice Fluctuations:' : (locale === 'en' ? 'Course Comprehension Fluctuations:' : 'Fluktuasi Poin Pemahaman Mata Kuliah:'))}
                        </span>
                        {item.deltaUnderstanding.map((u, idx) => {
                          const undCap = getCourseUnderstandingCap(useGameStore.getState().currentRun?.characterId, u.course);
                          const pct = Math.min(100, (u.newUnderstanding / undCap) * 100);
                          const isComplete = u.newUnderstanding >= undCap;
                          const tier = getUnderstandingTier(u.newUnderstanding, locale);

                          return (
                            <div
                              key={idx}
                              className="flex flex-col gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-paper-light)] border border-[var(--color-coffee-umber)]/20 text-sm"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-[var(--color-coffee-roast)] font-bold truncate">
                                  <BookOpen size={15} className={isComplete ? "text-emerald-600 shrink-0" : "text-[#FF976A] shrink-0"} />
                                  <span className="truncate">{tCourse(u.course, locale as any)}</span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className={`font-black ${isComplete ? 'text-emerald-700' : 'text-[#FF976A]'}`}>
                                    {u.delta > 0 ? `▲ +${u.delta}` : u.delta < 0 ? `▼ ${u.delta}` : '0'} {locale === 'id' ? 'Paham' : (locale === 'zh' ? '理解度' : locale === 'ja' ? '理解度' : locale === 'es-MX' ? 'Comp' : (locale === 'en-slang' ? 'pts' : 'pts'))}
                                  </span>
                                  <span className="text-xs font-bold text-[var(--color-coffee-umber)]">
                                    ({u.prevUnderstanding} → {u.newUnderstanding}/{undCap})
                                  </span>
                                  <span className={`text-xs font-black ${tier.color}`}>
                                    [{tier.label}]
                                  </span>
                                </div>
                              </div>

                              {/* Flat Mastery Bar */}
                              <div className="w-full h-2 rounded-full bg-[var(--color-peanut-tan)]/40 overflow-hidden relative">
                                <div
                                  className={`h-full transition-all duration-300 ${isComplete ? 'bg-emerald-600' : 'bg-[#FF976A]'}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Section 4: Special Effects & Buff/Debuff Explanations */}
                    {item.specialEffects && item.specialEffects.length > 0 && (
                      <div className="flex flex-col gap-1.5 pt-2 border-t border-[var(--color-coffee-umber)]/15">
                        <span className="text-xs font-black uppercase tracking-wider text-[var(--color-coffee-roast)]">
                          {locale === 'zh' ? '特殊效果与触发状态:' : locale === 'ja' ? '特殊効果＆発動状態:' : locale === 'es-MX' ? 'Efectos Especiales y Condiciones Activadas:' : (locale === 'en' || locale === 'en-slang') ? 'Special Effects & Conditions Triggered:' : 'Efek Khusus & Kondisi Terpicu:'}
                        </span>
                        <div className="flex flex-col gap-1.5">
                          {item.specialEffects.map((eff, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--color-paper-light)] border border-[var(--color-coffee-umber)]/20 text-sm text-[var(--color-coffee-roast)] font-semibold"
                            >
                              <Sparkles size={14} className="text-[var(--color-accent-amber)] shrink-0" />
                              <span className="leading-snug">{formatActionLogEffect(eff, locale)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </GlassPanel>
      </div>
    </ModalBackdrop>
  );
};
