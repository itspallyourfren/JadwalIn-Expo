// src/components/ArchiveRunActionLog.tsx - Dedicated Action History Log Inspector Tab
import React, { useState, useMemo } from 'react';
import { Timer, Sparkles } from 'lucide-react';
import { useSettingsStore } from '../store/useSettingsStore';
import {
  tCourse,
  tPhase,
  tTaskName,
  formatActionLogTitle,
  formatActionLogDescription,
  formatActionLogEffect,
} from '../engine/i18n';
import type { ActionLogEntry, Phase, ProgressChange, UnderstandingChange } from '../data/types';

export type LogFilterType = 'ALL' | 'CARD' | 'REST' | 'LECTURE' | 'EVENT' | 'TASK' | 'TURN_IN' | 'NIGHT';

const LOG_TYPE_BADGE: Record<string, { label: string; bg: string; text: string; border: string }> = {
  CARD: { label: 'KARTU TEKNIK', bg: 'bg-[#F5EFE6]', text: 'text-[#3D2614]', border: 'border-[#CBB59D]' },
  REST: { label: 'ISTIRAHAT', bg: 'bg-[#FFF7ED]', text: 'text-[#C2410C]', border: 'border-[#FDBA74]' },
  LECTURE: { label: 'KULIAH', bg: 'bg-[#EFF6FF]', text: 'text-[#1D4ED8]', border: 'border-[#93C5FD]' },
  EVENT: { label: 'EVENT KAMPUS', bg: 'bg-[#FEF3C7]', text: 'text-[#92400E]', border: 'border-[#FDE68A]' },
  TASK: { label: 'TUGAS MASUK', bg: 'bg-[#F3E8FF]', text: 'text-[#6B21A8]', border: 'border-[#D8B4FE]' },
  TURN_IN: { label: 'KUMPUL TUGAS', bg: 'bg-[#E8F5E9]', text: 'text-[#2D6A4F]', border: 'border-[#81C784]' },
  NIGHT: { label: 'MALAM HARI', bg: 'bg-[#EADBCE]', text: 'text-[#5C3D24]', border: 'border-[#CBB59D]' },
};

interface ArchiveRunActionLogProps {
  history: ActionLogEntry[];
}

export const ArchiveRunActionLog: React.FC<ArchiveRunActionLogProps> = ({ history }) => {
  const [logFilter, setLogFilter] = useState<LogFilterType>('ALL');
  const [selectedCycle, setSelectedCycle] = useState<number | 'ALL'>('ALL');
  const locale = useSettingsStore((s) => s.locale);

  const availableCycles = useMemo(() => {
    const set = new Set<number>();
    history.forEach((h) => {
      if (typeof h.cycle === 'number') set.add(h.cycle);
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [history]);

  const filteredLogs = useMemo(() => {
    return history.filter((entry) => {
      if (selectedCycle !== 'ALL' && entry.cycle !== selectedCycle) return false;
      if (logFilter === 'ALL') return true;
      return entry.type === logFilter;
    });
  }, [history, selectedCycle, logFilter]);

  const getFilterLabel = (id: LogFilterType) => {
    switch (id) {
      case 'ALL': return locale === 'zh' ? '全部' : locale === 'ja' ? 'すべて' : locale === 'es-MX' ? 'Todo' : (locale === 'en' || locale === 'en-slang') ? 'All' : 'Semua';
      case 'CARD': return locale === 'zh' ? '技巧卡牌' : locale === 'ja' ? 'テクニック' : locale === 'es-MX' ? 'Cartas' : (locale === 'en' || locale === 'en-slang') ? 'Technique Cards' : 'Kartu Teknik';
      case 'REST': return locale === 'zh' ? '休息' : locale === 'ja' ? '休息' : locale === 'es-MX' ? 'Descanso' : (locale === 'en' || locale === 'en-slang') ? 'Rest' : 'Istirahat';
      case 'LECTURE': return locale === 'zh' ? '讲义' : locale === 'ja' ? '講義' : locale === 'es-MX' ? 'Clases' : (locale === 'en' || locale === 'en-slang') ? 'Lecture' : 'Kuliah';
      case 'EVENT': return locale === 'zh' ? '事件' : locale === 'ja' ? 'イベント' : locale === 'es-MX' ? 'Eventos' : (locale === 'en' || locale === 'en-slang') ? 'Events' : 'Event Kampus';
      case 'TASK': return locale === 'zh' ? '新任务' : locale === 'ja' ? '新課題' : locale === 'es-MX' ? 'Tareas' : (locale === 'en' || locale === 'en-slang') ? 'Task Arrival' : 'Tugas Masuk';
      case 'TURN_IN': return locale === 'zh' ? '交付' : locale === 'ja' ? '提出' : locale === 'es-MX' ? 'Entregas' : (locale === 'en' || locale === 'en-slang') ? 'Turn-In' : 'Kumpul Tugas';
      case 'NIGHT': return locale === 'zh' ? '夜间' : locale === 'ja' ? '夜間' : locale === 'es-MX' ? 'Noche' : (locale === 'en' || locale === 'en-slang') ? 'Night' : 'Malam Hari';
    }
  };

  const getBadgeLabel = (type: string) => {
    switch (type) {
      case 'CARD': return locale === 'zh' ? '技巧卡牌' : locale === 'ja' ? 'テクニックカード' : locale === 'es-MX' ? 'CARTA DE TÉCNICA' : (locale === 'en' || locale === 'en-slang') ? 'TECHNIQUE CARD' : 'KARTU TEKNIK';
      case 'REST': return locale === 'zh' ? '日常休息' : locale === 'ja' ? '休息アクション' : locale === 'es-MX' ? 'DESCANSO' : (locale === 'en' || locale === 'en-slang') ? 'REST' : 'ISTIRAHAT';
      case 'LECTURE': return locale === 'zh' ? '讲义出席' : locale === 'ja' ? '講義出席' : locale === 'es-MX' ? 'CLASE' : (locale === 'en' || locale === 'en-slang') ? 'LECTURE' : 'KULIAH';
      case 'EVENT': return locale === 'zh' ? '校园事件' : locale === 'ja' ? 'キャンパスイベント' : locale === 'es-MX' ? 'EVENTO DEL CAMPUS' : (locale === 'en' || locale === 'en-slang') ? 'CAMPUS EVENT' : 'EVENT KAMPUS';
      case 'TASK': return locale === 'zh' ? '新任务下达' : locale === 'ja' ? '新課題提示' : locale === 'es-MX' ? 'NUEVA TAREA' : (locale === 'en' || locale === 'en-slang') ? 'TASK ARRIVAL' : 'TUGAS MASUK';
      case 'TURN_IN': return locale === 'zh' ? '作业交付' : locale === 'ja' ? '課題提出' : locale === 'es-MX' ? 'ENTREGA DE TAREA' : (locale === 'en' || locale === 'en-slang') ? 'TURN-IN' : 'KUMPUL TUGAS';
      case 'NIGHT': return locale === 'zh' ? '夜间结算' : locale === 'ja' ? '夜間フェーズ' : locale === 'es-MX' ? 'TRANSICIÓN NOCTURNA' : (locale === 'en' || locale === 'en-slang') ? 'NIGHT' : 'MALAM HARI';
      default: return LOG_TYPE_BADGE[type]?.label ?? type;
    }
  };

  return (
    <div className="h-full bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 overflow-hidden">
      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b-2 border-[#D4C3A3] pb-3 shrink-0">
        {/* Action Type Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'ALL' },
              { id: 'CARD' },
              { id: 'REST' },
              { id: 'LECTURE' },
              { id: 'EVENT' },
              { id: 'TASK' },
              { id: 'TURN_IN' },
              { id: 'NIGHT' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setLogFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase cursor-pointer border transition-colors ${
                logFilter === f.id
                  ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                  : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
              }`}
            >
              {getFilterLabel(f.id)}
            </button>
          ))}
        </div>

        {/* Cycle (Day) Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setSelectedCycle('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer border ${
              selectedCycle === 'ALL'
                ? 'bg-[#5C3D24] text-[#FAF6EE] border-[#5C3D24]'
                : 'bg-[#FAF6EE] text-[#7A583A] border-[#D4C3A3]'
            }`}
          >
            {locale === 'zh' ? '全部日程' : locale === 'ja' ? '全日程' : locale === 'es-MX' ? 'Todos los Días' : (locale === 'en' || locale === 'en-slang') ? 'All Days' : 'Semua Hari'}
          </button>
          {availableCycles.map((cyc) => (
            <button
              key={cyc}
              type="button"
              onClick={() => setSelectedCycle(cyc)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-black cursor-pointer border shrink-0 ${
                selectedCycle === cyc
                  ? 'bg-[#5C3D24] text-[#FAF6EE] border-[#5C3D24]'
                  : 'bg-[#FAF6EE] text-[#7A583A] border-[#D4C3A3]'
              }`}
            >
              {locale === 'zh' ? `第${cyc}天` : locale === 'ja' ? `第${cyc}日` : locale === 'es-MX' ? `D-${cyc}` : (locale === 'en' || locale === 'en-slang') ? `D-${cyc}` : `H-${cyc}`}
            </button>
          ))}
        </div>
      </div>

      {/* Log List */}
      {filteredLogs.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-center p-8">
          <p className="text-base font-bold text-[#7A583A]">
            {history.length === 0
              ? (locale === 'zh' ? '此运行记录来自旧版存档，未完整记录所有阶段历史。' : locale === 'ja' ? 'この記録は旧アーカイブからのものであり、全フェーズのログは保存されていません。' : locale === 'es-MX' ? 'Esta partida proviene de un archivo anterior sin registro completo de fases.' : (locale === 'en' || locale === 'en-slang') ? 'This run is from an older archive before all phase logs were preserved.' : 'Run ini berasal dari arsip lama sebelum seluruh log babak disimpan penuh.')
              : (locale === 'zh' ? '所选筛选条件下无活动记录。' : locale === 'ja' ? '選択したフィルターに一致する記録はありません。' : locale === 'es-MX' ? 'No hay registros para el filtro seleccionado.' : (locale === 'en' || locale === 'en-slang') ? 'No log entries found for the selected filter.' : 'Tidak ada catatan log untuk filter yang dipilih.')}
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto pr-1.5 custom-scrollbar space-y-3">
          {filteredLogs.map((entry) => {
            const badge = LOG_TYPE_BADGE[entry.type] ?? LOG_TYPE_BADGE.CARD;
            return (
              <div
                key={entry.id}
                className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4 flex flex-col sm:flex-row items-start justify-between gap-4 shadow-xs"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="px-2.5 py-1 rounded-lg bg-[#3D2614] text-[#FAF6EE] text-xs font-black">
                      {locale === 'zh' ? `第 ${entry.cycle} 天 · ${tPhase(entry.phase as Phase, locale)}` : locale === 'ja' ? `第 ${entry.cycle} 日 · ${tPhase(entry.phase as Phase, locale)}` : locale === 'es-MX' ? `Día ${entry.cycle} · ${tPhase(entry.phase as Phase, locale)}` : (locale === 'en' || locale === 'en-slang') ? `Day ${entry.cycle} · ${tPhase(entry.phase as Phase, locale)}` : `Hari ${entry.cycle} · ${entry.phase}`}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-lg border text-xs font-black ${badge.bg} ${badge.text} ${badge.border}`}
                    >
                      {getBadgeLabel(entry.type)}
                    </span>
                    {typeof entry.decisionTimeMs === 'number' && entry.decisionTimeMs > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs font-black flex items-center gap-1">
                        <Timer size={14} />
                        <span>{locale === 'zh' ? `用时 ${(entry.decisionTimeMs / 1000).toFixed(1)} 秒` : locale === 'ja' ? `選択 ${(entry.decisionTimeMs / 1000).toFixed(1)}秒` : locale === 'es-MX' ? `Decisión ${(entry.decisionTimeMs / 1000).toFixed(1)}s` : (locale === 'en' || locale === 'en-slang') ? `Decided ${(entry.decisionTimeMs / 1000).toFixed(1)}s` : `Pilih ${(entry.decisionTimeMs / 1000).toFixed(1)} dtk`}</span>
                      </span>
                    )}
                    <strong className="text-base sm:text-lg font-black text-[#3D2614]">{formatActionLogTitle(entry, locale)}</strong>
                  </div>

                  <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
                    {formatActionLogDescription(entry, locale)}
                  </p>

                  {entry.specialEffects && entry.specialEffects.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      {entry.specialEffects.map((fx: string, i: number) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-lg bg-[#F5EFE6] border border-[#D4C3A3] text-sm font-bold text-[#7A583A]"
                        >
                          <Sparkles size={13} className="inline mr-1 text-[#F59E0B]" />
                          {formatActionLogEffect(fx, locale)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right Deltas */}
                <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0 sm:max-w-[44%] min-w-0">
                  {entry.deltaStats && (
                    <div className="flex items-center gap-2 text-sm font-black flex-wrap">
                      {Boolean(entry.deltaStats.energy) && (
                        <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] text-[#5170FF] border border-[#BFDBFE]">
                          {locale === 'zh' ? '能量' : locale === 'ja' ? 'エネルギー' : locale === 'es-MX' ? 'Energía' : (locale === 'en' || locale === 'en-slang') ? 'Energy' : 'Energi'} {entry.deltaStats.energy! > 0 ? `+${entry.deltaStats.energy}` : entry.deltaStats.energy}
                        </span>
                      )}
                      {Boolean(entry.deltaStats.joy) && (
                        <span className="px-2.5 py-1 rounded-lg bg-[#FEFCE8] text-[#B45309] border border-[#FEF08A]">
                          {locale === 'zh' ? '心情' : locale === 'ja' ? 'やる気' : locale === 'es-MX' ? 'Ánimo' : 'Joy'} {entry.deltaStats.joy! > 0 ? `+${entry.deltaStats.joy}` : entry.deltaStats.joy}
                        </span>
                      )}
                      {Boolean(entry.deltaStats.stress) && (
                        <span className="px-2.5 py-1 rounded-lg bg-[#FEF2F2] text-[#FF3600] border border-[#FECACA]">
                          {locale === 'zh' ? '压力' : locale === 'ja' ? 'ストレス' : locale === 'es-MX' ? 'Estrés' : (locale === 'en' || locale === 'en-slang') ? 'Stress' : 'Stres'} {entry.deltaStats.stress! > 0 ? `+${entry.deltaStats.stress}` : entry.deltaStats.stress}
                        </span>
                      )}
                    </div>
                  )}
                  {entry.deltaProgress && entry.deltaProgress.length > 0 && (
                    <div className="flex flex-wrap justify-start sm:justify-end gap-1.5 w-full">
                      {entry.deltaProgress.map((p: ProgressChange, i: number) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-[#FDF4FF] text-[#A21CAF] border border-[#F5D0FE] text-sm font-black text-left sm:text-right"
                        >
                          {tTaskName(p.taskName, locale)}: {p.delta > 0 ? `+${p.delta}` : p.delta} {locale === 'zh' ? '进度' : locale === 'ja' ? '進捗' : locale === 'es-MX' ? 'Progreso' : (locale === 'en' || locale === 'en-slang') ? 'Progress' : 'Progres'} ({p.newProgress}/{p.targetProgress})
                        </span>
                      ))}
                    </div>
                  )}
                  {entry.deltaUnderstanding && entry.deltaUnderstanding.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {entry.deltaUnderstanding.map((u: UnderstandingChange, i: number) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA] text-sm font-black"
                        >
                          {tCourse(u.course, locale)}: {u.delta > 0 ? `+${u.delta}` : u.delta} {locale === 'zh' ? '理解度' : locale === 'ja' ? '理解度' : locale === 'es-MX' ? 'Comprensión' : (locale === 'en' || locale === 'en-slang') ? 'Understanding' : 'Pemahaman'} ({u.newUnderstanding})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
