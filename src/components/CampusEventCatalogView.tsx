// src/components/CampusEventCatalogView.tsx - Master-Detail Browser for 20 Campus Events & Dual Choices
import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Paperclip,
  Pin,
  Clock,
  Zap,
  Smile,
  Flame,
  BookOpen,
  TrendingUp,
  Target,
  Search,
  Filter,
} from 'lucide-react';
import eventJson from '../data/event_kampus.json';
import type { CampusEventData, EventId, CampusEventChoice } from '../data/types';
import { getEventConditionDisplay, parseSpecialStatus } from '../engine/campusEvent';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tPhase, localizeEvent } from '../engine/i18n';

const formatTargetScope = (scope: string, loc: string) => {
  if (loc === 'id') return scope;
  if (scope.includes('Acak') || scope.includes('Semua Tugas Aktif')) {
    if (loc === 'zh') return '随机 (所有进行中任务)';
    if (loc === 'ja') return 'ランダム (机の全課題)';
    if (loc === 'es-MX') return 'Aleatorio (Todas las Tareas)';
    if (loc === 'en-slang') return 'Random (All Desk Tasks)';
    return 'Random (All Active Tasks)';
  }
  if (scope.includes('Tugas Aktif')) {
    if (loc === 'zh') return '选定任务';
    if (loc === 'ja') return '選択中の課題';
    if (loc === 'es-MX') return 'Tarea Activa Seleccionada';
    if (loc === 'en-slang') return 'Selected Desk Task';
    return 'Targeted Active Task';
  }
  return scope;
};

export const CampusEventCatalogView: React.FC = () => {
  const locale = useSettingsStore((s) => s.locale);
  const rawEvents = eventJson as unknown as CampusEventData[];
  const allEvents = useMemo(() => {
    return rawEvents.map((e) => localizeEvent(e, locale));
  }, [rawEvents, locale]);

  const [selectedEventId, setSelectedEventId] = useState<EventId>(allEvents[0]?.id ?? 'EVT_01');
  const [waktuFilter, setWaktuFilter] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredEvents = allEvents.filter((e) => {
    const rawMatches =
      waktuFilter === 'Semua' ||
      e.waktuPemicu === waktuFilter ||
      e.waktuPemicu.split(/\s*[,/]\s*/).includes(waktuFilter);
    const matchesSearch =
      searchQuery.trim() === '' ||
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.narrative ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.choiceA.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.choiceB.label.toLowerCase().includes(searchQuery.toLowerCase());
    return rawMatches && matchesSearch;
  });

  const activeEvent =
    allEvents.find((e) => e.id === selectedEventId) ?? filteredEvents[0] ?? allEvents[0];

  const renderChoiceCard = (
    choice: CampusEventChoice,
    optionLetter: 'A' | 'B',
    tapeColor: string,
    tapeBorder: string,
    tapeRotate: string,
    isAmberTone: boolean
  ) => {
    return (
      <div
        className={`h-full p-4 pt-5 rounded-2xl border-2 flex flex-col justify-between gap-3 relative overflow-hidden shadow-xs ${
          isAmberTone
            ? 'border-[#E4C59E] bg-[#FFFBF5]'
            : 'border-[#D9C7B5] bg-[#F9F5EF]'
        }`}
      >
        {/* Visual Washi Tape Top */}
        <div
          className={`absolute top-0 left-5 w-20 h-2.5 ${tapeColor} border-b ${tapeBorder} ${tapeRotate} rounded-b pointer-events-none`}
        />

        {/* Visual Clip / Pin Top Right */}
        <div className="absolute top-1 right-4 z-10 pointer-events-none">
          {optionLetter === 'A' ? (
            <Paperclip size={20} className="text-[#CFA877] rotate-[12deg]" />
          ) : (
            <Pin size={18} className="text-[#8C6D53] fill-[#8C6D53] rotate-[-15deg]" />
          )}
        </div>

        {/* Watermark Letter */}
        <span
          className={`absolute -bottom-5 -right-1 text-[90px] font-black pointer-events-none select-none leading-none z-0 ${
            isAmberTone ? 'text-[#CFA877]/12' : 'text-[#8C6D53]/10'
          }`}
        >
          {optionLetter}
        </span>

        {/* Content Body */}
        <div className="relative z-10 space-y-2.5">
          {/* Option Title */}
          <div className="border-b border-[#D4C3A3]/40 pb-2">
            <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider block">
              {locale === 'id' ? `PILIHAN ${optionLetter}` : locale === 'zh' ? `选项 ${optionLetter}` : locale === 'ja' ? `選択肢 ${optionLetter}` : locale === 'es-MX' ? `OPCIÓN ${optionLetter}` : `OPTION ${optionLetter}`}
            </span>
            <h4 className="font-black text-sm text-[#3D2614] leading-snug mt-0.5">
              {choice.label || choice.text}
            </h4>
          </div>

          {/* Thought Box */}
          {choice.thought && (
            <div
              className={`p-2.5 rounded-xl border text-xs italic font-semibold leading-relaxed text-[#5C3D28] ${
                isAmberTone
                  ? 'bg-[#FBEEDC]/80 border-[#E4C59E]/50'
                  : 'bg-[#F1E6D8]/80 border-[#D9C7B5]/60'
              }`}
            >
              "{choice.thought}"
            </div>
          )}

          {/* Stat Matrix Grid */}
          <div>
            <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider block mb-1">
              {t('eventCatalog.impactTitle', undefined, locale)}:
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-xs font-black">
              <span
                className={`flex items-center gap-1 p-1.5 rounded-lg bg-[#FAF6EE] border border-[#D4C3A3] ${
                  choice.energy >= 0 ? 'text-[#1D4ED8]' : 'text-[#B91C1C]'
                }`}
              >
                <Zap size={11} /> {t('common.energy', undefined, locale)}: {choice.energy > 0 ? `+${choice.energy}` : choice.energy}
              </span>

              <span
                className={`flex items-center gap-1 p-1.5 rounded-lg bg-[#FAF6EE] border border-[#D4C3A3] ${
                  choice.joy >= 0 ? 'text-[#B45309]' : 'text-[#6F5643]'
                }`}
              >
                <Smile size={11} /> {t('common.joy', undefined, locale)}: {choice.joy > 0 ? `+${choice.joy}` : choice.joy}
              </span>

              <span
                className={`flex items-center gap-1 p-1.5 rounded-lg bg-[#FAF6EE] border border-[#D4C3A3] ${
                  choice.stress <= 0 ? 'text-[#2D6A4F]' : 'text-[#B91C1C]'
                }`}
              >
                <Flame size={11} /> {t('common.stress', undefined, locale)}: {choice.stress > 0 ? `+${choice.stress}` : choice.stress}
              </span>

              <span
                className={`flex items-center gap-1 p-1.5 rounded-lg bg-[#FAF6EE] border border-[#D4C3A3] ${
                  choice.understanding >= 0 ? 'text-[#2D6A4F]' : 'text-[#B91C1C]'
                }`}
              >
                <BookOpen size={11} /> {t('common.understanding', undefined, locale)}: {choice.understanding > 0 ? `+${choice.understanding}` : choice.understanding}
              </span>
            </div>

            {/* Progres Tugas */}
            <div className="mt-1.5 flex items-center justify-between text-xs font-black p-1.5 rounded-lg bg-[#FAF6EE] border border-[#D4C3A3]">
              <span className="text-[#6F5643] flex items-center gap-1">
                <TrendingUp size={11} className="text-[#A21CAF]" /> {t('common.progress', undefined, locale)}
              </span>
              <span className={choice.progress >= 0 ? 'text-[#A21CAF]' : 'text-[#B91C1C]'}>
                {choice.progress > 0 ? `+${choice.progress} pt` : `${choice.progress} pt`}
              </span>
            </div>

            {/* Target Scope */}
            {choice.targetScope && choice.targetScope !== 'Tidak Ada' && (
              <div className="mt-1.5 flex items-center gap-1 text-xs text-[#5C3D28] font-bold p-1 rounded-md bg-[#EADBCE]/50 border border-[#D4C3A3]">
                <Target size={11} className="text-[#8C6D53] shrink-0" />
                <span className="truncate">{locale === 'id' ? 'Sasaran' : 'Target'}: {formatTargetScope(choice.targetScope, locale)}</span>
              </div>
            )}
          </div>

          {/* Buff / Debuff Status Box */}
          {choice.specialStatus && choice.specialStatus !== 'Tidak Ada' && (() => {
            const cond = parseSpecialStatus(choice.specialStatus, 1);
            const condDisplay = cond ? getEventConditionDisplay(cond.key, locale) : undefined;
            return (
              <div className="p-2.5 bg-[#EFE6D8] border border-[#C5B294] rounded-xl text-xs leading-relaxed">
                <div className="flex items-center justify-between gap-1 text-[#5C3D28] font-black uppercase text-xs mb-1">
                  <span className="flex items-center gap-1">
                    <Sparkles size={12} className="text-[#B45309]" />
                    <span>{locale === 'id' ? 'Efek Kondisi & Status' : 'Condition & Status'}: {condDisplay?.title ?? cond?.name ?? ''}</span>
                  </span>
                  {cond && (
                    <span className="px-1.5 py-0.5 rounded bg-[#3D2614] text-[#FAF6EE]">
                      {cond.durationTurns} {locale === 'id' ? 'Babak' : (locale === 'zh' ? '回合' : locale === 'ja' ? 'ターン' : 'Phases')}
                    </span>
                  )}
                </div>
                <p className="text-[#3D2614] font-semibold">
                  {condDisplay?.desc ?? choice.specialStatus}
                </p>
              </div>
            );
          })()}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-hidden flex gap-5">
      {/* Kolom Kiri: Master List 20 Event Kampus */}
      <div className="w-80 flex flex-col gap-3 overflow-hidden shrink-0">
        {/* Search & Waktu Filter */}
        <div className="space-y-2 shrink-0">
          <div className="relative">
            <Search size={14} className="text-[#8C6D53] absolute left-2.5 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={locale === 'id' ? 'Cari judul event kampus...' : locale === 'zh' ? '搜索校园事件标题...' : locale === 'ja' ? 'イベントを検索...' : locale === 'es-MX' ? 'Buscar dilema del campus...' : 'Search campus dilemmas...'}
              className="w-full bg-[#FAF6EE] border border-[#D4C3A3] focus:border-[#8C6D53] rounded-xl py-1.5 pl-8 pr-3 text-xs text-[#3D2614] placeholder-[#8C6D53]/60 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <Filter size={12} className="text-[#8C6D53] shrink-0" />
            {['Semua', 'Bebas', 'Pagi', 'Siang', 'Sore', 'Malam'].map((waktu) => {
              const label =
                waktu === 'Semua'
                  ? t('common.all', undefined, locale)
                  : waktu === 'Bebas'
                  ? (locale === 'id' ? 'Bebas' : locale === 'zh' ? '任意' : locale === 'ja' ? '自由' : locale === 'es-MX' ? 'Libre' : 'Anytime')
                  : tPhase(waktu as any, locale);
              return (
                <button
                  key={waktu}
                  type="button"
                  onClick={() => setWaktuFilter(waktu)}
                  className={`flat-sheen px-2.5 py-0.5 rounded-lg text-xs font-black tracking-wide transition-colors cursor-pointer whitespace-nowrap border ${
                    waktuFilter === waktu
                      ? 'bg-[#3D2614] text-[#FAF6EE] border-[#8C6D53]'
                      : 'bg-[#FAF6EE] text-[#6F5643] border-[#D4C3A3] hover:border-[#8C6D53]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* List of 20 Events */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2 h-full max-h-[640px]">
          {filteredEvents.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#8C6D53] bg-[#FAF6EE] rounded-xl border border-[#D4C3A3]">
              {locale === 'id' ? 'Tidak ada event yang cocok dengan pencarian.' : locale === 'zh' ? '未找到符合条件的事件。' : locale === 'ja' ? '該当するイベントが見つかりません。' : locale === 'es-MX' ? 'No se encontraron eventos coincidentes.' : 'No events match your search.'}
            </div>
          ) : (
            filteredEvents.map((item) => {
              const isSelected = activeEvent.id === item.id;
              const eventIndex = allEvents.findIndex((e) => e.id === item.id) + 1;
              const timingLabel = item.waktuPemicu === 'Bebas'
                ? (locale === 'id' ? 'Bebas' : locale === 'zh' ? '任意' : locale === 'ja' ? '自由' : locale === 'es-MX' ? 'Libre' : 'Anytime')
                : tPhase(item.waktuPemicu as any, locale);

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedEventId(item.id)}
                  className={`border-2 rounded-xl p-3 transition-all cursor-pointer shadow-xs ${
                    isSelected
                      ? 'border-[#8C6D53] bg-[#EADBCE] ring-1 ring-[#8C6D53]'
                      : 'border-[#D4C3A3] bg-[#FAF6EE] hover:bg-[#F5EFE6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                    <span className="text-xs font-black px-2 py-0.5 rounded bg-[#3D2614] text-[#FAF6EE] shrink-0">
                      {locale === 'id' ? `Dilema #${eventIndex}` : `Dilemma #${eventIndex}`}
                    </span>
                    <span className="text-xs font-bold text-[#8C6D53] flex items-center gap-1 min-w-0">
                      <Clock size={12} className="shrink-0" />
                      <span className="truncate">{timingLabel}</span>
                    </span>
                  </div>

                  <h4 className="font-black text-[#3D2614] text-xs leading-snug line-clamp-2">
                    {item.title}
                  </h4>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Kolom Kanan: Dossier & Dual Comparator (Side-by-Side Pilihan A vs B) */}
      <div className="flex-1 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col justify-between overflow-y-auto h-full max-h-[640px] shadow-sm">
        <div className="space-y-4">
          {/* Header Dossier */}
          <div className="border-b-2 border-[#EADBCE] pb-3 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-black px-2 py-0.5 rounded bg-[#8C6D53]/20 text-[#5C3D28] uppercase tracking-wider">
                  {t('eventCatalog.title', undefined, locale)}
                </span>
                <span className="text-xs text-[#8C6D53]">·</span>
                <span className="text-xs text-[#6F5643] font-bold">
                  {locale === 'id' ? `Ketersediaan: ${activeEvent.chapter}` : `Availability: ${activeEvent.chapter}`}
                </span>
              </div>
              <h3 className="font-black text-xl text-[#3D2614] leading-snug">
                {activeEvent.title}
              </h3>
            </div>

            <div className="text-right shrink-0">
              <span className="px-3 py-1 rounded-lg bg-[#FAF6EE] border border-[#D4C3A3] text-xs font-black text-[#5C3D28] uppercase tracking-wider block">
                {locale === 'id' ? 'Waktu' : 'Timing'}: {activeEvent.waktuPemicu === 'Bebas' ? (locale === 'id' ? 'Bebas' : 'Anytime') : tPhase(activeEvent.waktuPemicu as any, locale)}
              </span>
            </div>
          </div>

          {/* Narasi Cerita Situasi Kampus */}
          <div className="p-3.5 bg-[#FAF6EE] rounded-xl border border-[#D4C3A3]">
            <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider block mb-1">
              {locale === 'id' ? 'Catatan Situasi Lapangan:' : locale === 'zh' ? '实地现场记录：' : locale === 'ja' ? '現場の状況ノート：' : locale === 'es-MX' ? 'Notas de la situación:' : 'Campus Situation Notes:'}
            </span>
            <p className="text-xs text-[#3D2614] font-medium italic leading-relaxed">
              "{activeEvent.narrative}"
            </p>
          </div>

          {/* Dual Notebook Comparator: Side-by-Side Pilihan A & Pilihan B */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider">
                {locale === 'id' ? 'Perbandingan Konsekuensi Pilihan Keputusan' : locale === 'zh' ? '决策后果对比' : locale === 'ja' ? '選択結果の比較' : locale === 'es-MX' ? 'Comparación de Consecuencias' : 'Decision Consequences Comparison'}
              </span>
              <span className="text-xs text-[#6F5643] font-semibold italic">
                {locale === 'id' ? 'Pilih dengan bijak sesuai kondisi vitalitasmu' : locale === 'zh' ? '根据精力状态谨慎选择' : locale === 'ja' ? '体力や気力に合わせて賢明に選択' : locale === 'es-MX' ? 'Elige con sabiduría según tu energía' : 'Choose wisely based on your vitality'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {renderChoiceCard(
                activeEvent.choiceA,
                'A',
                'bg-[#E4C59E]/75',
                'border-[#CFA877]/60',
                'rotate-[-1deg]',
                true
              )}
              {renderChoiceCard(
                activeEvent.choiceB,
                'B',
                'bg-[#D9C7B5]/85',
                'border-[#B8A28E]/60',
                'rotate-[1deg]',
                false
              )}
            </div>
          </div>
        </div>

        <div className="pt-3 text-center text-xs text-[#8C6D53] border-t-2 border-[#EADBCE] mt-4 font-semibold">
          {locale === 'id' ? 'Dilema kampus muncul secara situasional saat pergantian babak aktif dalam perkuliahan.' : locale === 'zh' ? '校园事件会在学期不同阶段情境式出现。' : locale === 'ja' ? 'キャンパスの選択肢は学期の進行に合わせて状況に応じて発生します。' : locale === 'es-MX' ? 'Los dilemas del campus aparecen de forma situacional durante el semestre.' : 'Campus dilemmas trigger situationally during phase transitions throughout the semester.'}
        </div>
      </div>
    </div>
  );
};
