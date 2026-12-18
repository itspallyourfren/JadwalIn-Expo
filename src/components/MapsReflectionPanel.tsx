// src/components/MapsReflectionPanel.tsx - 3-Page Student Notebook MAPS-15 Reflection, LK-01 & LK-02 Panel
import React, { useMemo, useState } from 'react';
import {
  Compass,
  Clock,
  ShieldCheck,
  Flame,
  Lightbulb,
  TrendingUp,
  TrendingDown,
  Minus,
  ScrollText,
  Timer,
  FileText,
  Eye,
  Target,
} from 'lucide-react';
import { ActionLogModal } from './ActionLogModal';
import { soundManager } from './AudioPlayer';
import { MapsCommitmentPage3 } from './MapsCommitmentPage3';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import { getCardAsset } from '../data/assetMap';
import teknikJson from '../data/teknik.json';
import type {
  ActiveRunState,
  Maps15Evaluation,
  RunSummary,
  TechniqueData,
  TechniqueId,
  TrainingRunBackup,
} from '../data/types';
import { evaluateMaps15, generateTelemetryCode } from '../engine/mapsReflection';
import { useGameStore } from '../store/useGameStore';

type MapsReflectionPanelProps = {
  currentRun: ActiveRunState;
  completedRuns: RunSummary[];
};

const ARCHETYPE_NAMES: Record<string, string> = {
  STRATEGIC: 'Strategic Student',
  HESITANT: 'Hesitant Procrastinator',
  DEADLINER: 'Deadliner',
  SWAPPER: 'Task Swapper',
};

export const MapsReflectionPanel: React.FC<MapsReflectionPanelProps> = ({ currentRun, completedRuns }) => {
  const allTeknik = teknikJson as TechniqueData[];
  const trainingArchive = useGameStore((s) => s.trainingArchive);

  const session = currentRun.trainingSession?.isAdmin ? null : currentRun.trainingSession;
  const [groupCode, setGroupCode] = useState<string>(session?.groupCode ?? '01');
  const [manualRunNumber, setManualRunNumber] = useState<1 | 2>(() => session?.runNumber ?? 1);
  const [activePage, setActivePage] = useState<1 | 2 | 3>(1);
  const [hoveredFavCardId, setHoveredFavCardId] = useState<TechniqueId | null>(null);
  const [showFacilitatorBox, setShowFacilitatorBox] = useState(false);
  const [isLogOpen, setIsLogOpen] = useState(false);

  const evaluation: Maps15Evaluation = useMemo(() => evaluateMaps15(currentRun), [currentRun]);

  const effectiveGroupCode = session?.groupCode ?? groupCode;
  const runNumber: 1 | 2 = session?.runNumber ?? manualRunNumber;

  const run1Baseline: TrainingRunBackup | undefined = useMemo(() => {
    if (trainingArchive?.[effectiveGroupCode]) {
      return trainingArchive[effectiveGroupCode];
    }
    if (runNumber === 2) {
      const prevRun1 = completedRuns.find(
        (r) => r.trainingGroupCode === effectiveGroupCode && r.trainingRunNumber === 1 && r.maps15
      );
      if (prevRun1?.maps15) {
        return {
          groupCode: effectiveGroupCode,
          characterId: prevRun1.characterId,
          endingId: prevRun1.endingId,
          finalGpa: prevRun1.finalGpa,
          finalScore: prevRun1.finalScore,
          finalStress: prevRun1.finalStress ?? 5,
          completedTasksCount: prevRun1.completedTasksCount,
          initiationScore: prevRun1.maps15.initiation.score,
          timeScore: prevRun1.maps15.timeManagement.score,
          focusScore: prevRun1.maps15.focusPersistence.score,
          overallScore: prevRun1.maps15.overallSelfRegulation,
          archetypeShortCode: prevRun1.maps15.archetype.shortCode,
          indicators: prevRun1.maps15.indicators ?? evaluation.indicators,
          plan: prevRun1.commitmentPlan,
        };
      }
    }
    return undefined;
  }, [trainingArchive, effectiveGroupCode, runNumber, completedRuns, evaluation.indicators]);

  const existingPlan = run1Baseline?.plan ?? completedRuns[0]?.commitmentPlan;

  const topPlayedCards = useMemo(() => {
    return evaluation.topCards.map(({ id, count }) => {
      const card = allTeknik.find((t) => t.id === id);
      return {
        id: id as TechniqueId,
        name: card?.name ?? id,
        count,
        img: getCardAsset(id as TechniqueId),
      };
    });
  }, [evaluation.topCards, allTeknik]);

  const activeFavCard = useMemo(() => {
    const targetId = hoveredFavCardId ?? topPlayedCards[0]?.id;
    return allTeknik.find((t) => t.id === targetId);
  }, [hoveredFavCardId, topPlayedCards, allTeknik]);

  const telemetryCode = useMemo(
    () => generateTelemetryCode(currentRun, evaluation, effectiveGroupCode, runNumber, run1Baseline),
    [currentRun, evaluation, effectiveGroupCode, runNumber, run1Baseline]
  );

  const renderDeltaBadge = (currentScore: number, prevScore?: number) => {
    if (runNumber === 1 || prevScore === undefined) {
      return (
        <span className="px-2 py-0.5 rounded text-xs font-black tracking-wider uppercase bg-[#FEF3C7] text-[#B45309] border border-[#FCD34D]">
          BASELINE RUN #1
        </span>
      );
    }
    const diff = currentScore - prevScore;
    if (diff > 0) {
      return (
        <span className="px-2 py-0.5 rounded text-xs font-black tracking-wider flex items-center gap-1 bg-[#E8F5E9] text-[#2D6A4F] border border-[#81C784]">
          <TrendingUp size={13} />
          <span>+{diff} pt vs Run 1</span>
        </span>
      );
    }
    if (diff < 0) {
      return (
        <span className="px-2 py-0.5 rounded text-xs font-black tracking-wider flex items-center gap-1 bg-[#FEE2E2] text-[#B91C1C] border border-[#FCA5A5]">
          <TrendingDown size={13} />
          <span>{diff} pt vs Run 1</span>
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded text-xs font-black tracking-wider flex items-center gap-1 bg-[#EADBCE] text-[#6F5643] border border-[#D4C3A3]">
        <Minus size={13} />
        <span>Tetap vs Run 1</span>
      </span>
    );
  };

  const getStatusColor = (label: string) => {
    if (label === 'Kuat') return 'text-[#2D6A4F] border-[#81C784] bg-[#E8F5E9]';
    if (label === 'Berkembang') return 'text-[#B45309] border-[#FCD34D] bg-[#FEF3C7]';
    return 'text-[#B91C1C] border-[#FCA5A5] bg-[#FEE2E2]';
  };

  const dimensions = [
    {
      key: 'initiation' as const,
      title: '1. Inisiasi Tugas (Mulai Tepat Waktu)',
      icon: <Compass size={18} className="text-[#5C3D28] shrink-0" />,
      sub: 'Kecepatan menyentuh tugas baru & bebas tugas mengendap 0%',
      data: evaluation.initiation,
      prevScore: runNumber === 2 ? run1Baseline?.initiationScore : undefined,
    },
    {
      key: 'timeManagement' as const,
      title: '2. Manajemen Waktu & Beban Pikiran',
      icon: <Clock size={18} className="text-[#B45309] shrink-0" />,
      sub: 'Distribusi cicilan tugas & bebas tumpukan beban malam hari',
      data: evaluation.timeManagement,
      prevScore: runNumber === 2 ? run1Baseline?.timeScore : undefined,
    },
    {
      key: 'focusPersistence' as const,
      title: '3. Ketahanan Fokus & Tuntas Kerja',
      icon: <ShieldCheck size={18} className="text-[#2D6A4F] shrink-0" />,
      sub: 'Ketekunan menyelesaikan satu tugas & tahan distraksi kampus',
      data: evaluation.focusPersistence,
      prevScore: runNumber === 2 ? run1Baseline?.focusScore : undefined,
    },
  ];

  const { latency, actionCounts, archetype, taskSwitchCount, indicators } = evaluation;

  return (
    <>
      <div className="relative z-10 flex flex-col gap-3 my-2 flex-1 min-h-0">
        {/* Top Notebook Page Tabs (Halaman 1 / 2 / 3) */}
        <div className="flex items-center justify-between bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl px-4 py-2.5 shrink-0 shadow-xs">
          <div className="flex items-center gap-2">
            {[
              { page: 1 as const, label: 'HALAMAN 1: RAPOR REGULASI & ARKETIPE', icon: <FileText size={16} /> },
              { page: 2 as const, label: 'HALAMAN 2: CERMIN KEBIASAAN & STRATEGI', icon: <Eye size={16} /> },
              {
                page: 3 as const,
                label:
                  runNumber === 2
                    ? 'HALAMAN 3: EVALUASI KOMITMEN SEMESTER'
                    : 'HALAMAN 3: RENCANA SEMESTER BERIKUTNYA',
                icon: <Target size={16} />,
              },
            ].map((t) => (
              <button
                key={t.page}
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setActivePage(t.page);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs md:text-sm font-black tracking-wider flex items-center gap-2 transition-colors cursor-pointer border ${
                  activePage === t.page
                    ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                    : 'bg-[#F5EFE6] text-[#6F5643] border-[#D4C3A3] hover:text-[#3D2614] hover:bg-[#EADBCE]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {session ? (
              <span className="px-3 py-1.5 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-black tracking-wider uppercase">
                SESI {session.code} (KEL. {session.groupCode} &middot; RUN #{session.runNumber})
              </span>
            ) : (
              <div className="flex items-center gap-1 bg-[#F5EFE6] p-1 rounded-xl border border-[#D4C3A3]">
                {([1, 2] as const).map((rNum) => (
                  <button
                    key={rNum}
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      setManualRunNumber(rNum);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black tracking-wider uppercase cursor-pointer transition-colors ${
                      runNumber === rNum
                        ? 'bg-[#3D2614] text-[#FAF6EE]'
                        : 'text-[#6F5643] hover:text-[#3D2614]'
                    }`}
                  >
                    MODE RUN #{rNum}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click');
                setIsLogOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border border-[#D4C3A3] text-[#3D2614] font-black text-xs tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <ScrollText size={15} />
              <span>REKAMAN 64 BABAK</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* HALAMAN 1: RAPOR REGULASI 3 DIMENSI + ARKETIPE GAYA BELAJAR               */}
        {/* ========================================================================= */}
        {activePage === 1 && (
          <div className="grid grid-cols-12 gap-6 flex-1 min-h-0 items-stretch">
            <div className="col-span-7 bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col justify-between shadow-md overflow-y-auto custom-scrollbar">
              <div className="space-y-3.5">
                <div className="border-b-2 border-[#EADBCE] pb-3 flex items-center justify-between">
                  <div>
                    <h4 className="font-black text-base tracking-wide text-[#3D2614] uppercase">
                      3 METER REGULASI DIRI AKADEMIK (BASIS MAPS-15)
                    </h4>
                    <p className="text-xs md:text-sm text-[#5C3D28] font-bold mt-0.5">
                      Kategori: Kuat (&ge;67) &middot; Berkembang (34–66) &middot; Perlu Dilatih (&lt;34)
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {renderDeltaBadge(evaluation.overallSelfRegulation, runNumber === 2 ? run1Baseline?.overallScore : undefined)}
                    <div className="bg-[#EADBCE] border border-[#D4C3A3] rounded-xl px-3 py-1.5 text-right">
                      <span className="text-xs text-[#8C6D53] block font-black uppercase tracking-wider">
                        SKOR REGULASI
                      </span>
                      <span className="text-2xl font-black text-[#2D6A4F] leading-none">
                        {evaluation.overallSelfRegulation}{' '}
                        <span className="text-xs text-[#8C6D53] font-bold">/ 100</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {dimensions.map((dim) => (
                    <div
                      key={dim.key}
                      className="p-4 bg-[#F5EFE6] border border-[#D4C3A3] rounded-xl space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {React.cloneElement(dim.icon, { size: 22 })}
                          <div>
                            <h5 className="font-black text-base text-[#3D2614] leading-none">
                              {dim.title}
                            </h5>
                            <span className="text-xs md:text-sm text-[#5C3D28] font-bold mt-1 block">
                              {dim.sub}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`px-3 py-1 rounded-lg text-xs font-black border ${getStatusColor(
                              dim.data.label
                            )}`}
                          >
                            {dim.data.label}
                          </span>
                          {renderDeltaBadge(dim.data.score, dim.prevScore)}
                          <span className="text-2xl font-black text-[#3D2614] min-w-[36px] text-right">
                            {dim.data.score}
                          </span>
                        </div>
                      </div>

                      <div className="w-full h-3.5 rounded-full bg-[#EADBCE] overflow-hidden border border-[#D4C3A3]">
                        <div
                          className="h-full rounded-full transition-all duration-500 bg-[#3D2614]"
                          style={{ width: `${Math.min(100, Math.max(0, dim.data.score))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#EADBCE] flex items-center justify-between text-sm text-[#5C3D28] font-bold">
                <span>Lihat rincian fakta perilaku di Halaman 2 dan susun rencana di Halaman 3.</span>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    setActivePage(2);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#3D2614] text-[#FAF6EE] font-black text-xs md:text-sm cursor-pointer hover:bg-[#5C3D28] transition-colors"
                >
                  Buka Halaman 2 &rarr;
                </button>
              </div>
            </div>

            <div className="col-span-5 bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col justify-between shadow-md overflow-y-auto custom-scrollbar">
              <div className="space-y-3.5">
                <div className="p-4 bg-[#F5EFE6] border-2 border-[#8C6D53] rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#5C3D28]">
                      <Flame size={19} />
                      <span className="text-xs font-black tracking-widest uppercase">
                        ARKETIPE GAYA BELAJAR
                      </span>
                    </div>
                    <span className="text-xs font-black text-[#3D2614] bg-[#EADBCE] px-3 py-1 rounded-lg border border-[#D4C3A3]">
                      {ARCHETYPE_NAMES[archetype.shortCode] ?? archetype.shortCode}
                    </span>
                  </div>

                  <h5 className="text-xl font-black text-[#3D2614] leading-tight">
                    {archetype.title}
                  </h5>
                  <p className="text-sm text-[#5C3D28] font-bold">
                    Akar Psikologis: {archetype.psychologicalRoot}
                  </p>

                  {runNumber === 2 && run1Baseline && (
                    <div className="p-3 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] flex items-center justify-between text-xs md:text-sm font-black">
                      <span className="text-[#6F5643]">Perubahan Arketipe:</span>
                      <span className="text-[#3D2614]">
                        Run 1: {ARCHETYPE_NAMES[run1Baseline.archetypeShortCode] ?? run1Baseline.archetypeShortCode} &rarr; Run 2: {ARCHETYPE_NAMES[archetype.shortCode] ?? archetype.shortCode}
                      </span>
                    </div>
                  )}

                  <div className="space-y-2.5 pt-1 text-sm font-medium">
                    <div className="p-3.5 rounded-xl bg-[#E8F5E9] border border-[#81C784] text-[#2D6A4F]">
                      <strong className="block text-[#1B4332] text-xs uppercase font-black tracking-wider mb-1">
                        Kekuatan Utama Kelompok:
                      </strong>
                      <p className="leading-relaxed font-bold">{archetype.strengthFact}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[#B91C1C]">
                      <strong className="block text-[#7F1D1D] text-xs uppercase font-black tracking-wider mb-1">
                        Titik Buta yang Perlu Diwaspadai:
                      </strong>
                      <p className="leading-relaxed font-bold">{archetype.blindSpotFact}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-[#EFE6D8] border border-[#C5B294] rounded-xl space-y-1.5">
                  <div className="flex items-center gap-2 text-[#5C3D28]">
                    <Lightbulb size={17} />
                    <h5 className="font-black text-xs uppercase tracking-wider">
                      PERTANYAAN DISKUSI KELOMPOK
                    </h5>
                  </div>
                  <p className="text-sm text-[#2B180D] leading-relaxed italic font-bold">
                    "{archetype.discussionPrompt}"
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* HALAMAN 2: CERMIN KEBIASAAN (FAKTA PERILAKU + STRATEGI TERPAKAI)          */}
        {/* ========================================================================= */}
        {activePage === 2 && (
          <div className="grid grid-cols-12 gap-6 flex-1 min-h-0 items-stretch">
            <div className="col-span-7 bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col justify-between shadow-md overflow-y-auto custom-scrollbar">
              <div className="space-y-3.5">
                <div className="border-b-2 border-[#EADBCE] pb-2.5">
                  <h4 className="font-black text-base tracking-wide text-[#3D2614] uppercase">
                    FAKTA PERILAKU SEMESTER &amp; TITIK BUTA
                  </h4>
                  <p className="text-sm text-[#5C3D28] font-bold mt-0.5">
                    Catatan objektif dari cara kelompokmu mengelola tugas dan waktu selama 16 hari kuliah
                  </p>
                </div>

                <div className="space-y-3">
                  {dimensions.map((dim) => (
                    <div
                      key={dim.key}
                      className="p-3.5 bg-[#F5EFE6] border border-[#D4C3A3] rounded-xl space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-sm md:text-base text-[#3D2614] flex items-center gap-2">
                          {React.cloneElement(dim.icon, { size: 18 })}
                          <span>{dim.title}</span>
                        </span>
                        <span className="text-xs md:text-sm font-black text-[#5C3D28]">
                          Skor {dim.data.score}/100 ({dim.data.label})
                        </span>
                      </div>
                      <div className="text-sm text-[#2B180D] bg-[#FAF6EE] p-3 rounded-xl border border-[#D4C3A3] space-y-1.5 font-bold leading-relaxed">
                        <p className="flex items-start gap-2">
                          <span className="text-[#8C6D53] shrink-0 font-black">&bull;</span>
                          <span>{dim.data.primaryFact}</span>
                        </p>
                        <p className="flex items-start gap-2">
                          <span className="text-[#8C6D53] shrink-0 font-black">&bull;</span>
                          <span>{dim.data.secondaryFact}</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#EADBCE] flex items-center justify-between text-sm text-[#5C3D28] font-bold">
                <span>Gunakan temuan ini untuk mengisi lembar komitmen di Halaman 3.</span>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    setActivePage(3);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#3D2614] text-[#FAF6EE] font-black text-xs md:text-sm cursor-pointer hover:bg-[#5C3D28] transition-colors"
                >
                  Buka Halaman 3 &rarr;
                </button>
              </div>
            </div>

            <div className="col-span-5 bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col justify-between shadow-md overflow-y-auto custom-scrollbar">
              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-black text-[#3D2614] uppercase tracking-wider">
                      INVENTARIS STRATEGI BELAJAR TERFAVORIT:
                    </span>
                    <span className="text-xs font-bold text-[#6F5643] bg-[#EADBCE] px-2.5 py-0.5 rounded border border-[#D4C3A3]">
                      Inisiasi {evaluation.categoryCounts.init}x &middot; Rencana {evaluation.categoryCounts.plan}x &middot; Perisai {evaluation.categoryCounts.shield}x
                    </span>
                  </div>
                  {topPlayedCards.length === 0 ? (
                    <p className="text-sm text-[#8C6D53] italic p-3.5 bg-[#F5EFE6] rounded-xl border border-[#D4C3A3]">
                      Belum ada kartu teknik yang dimainkan pada semester ini.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-3">
                      {topPlayedCards.map((c) => {
                        const isHovered = (hoveredFavCardId ?? topPlayedCards[0]?.id) === c.id;
                        return (
                          <div
                            key={c.id}
                            onMouseEnter={() => setHoveredFavCardId(c.id)}
                            className={`p-2.5 bg-[#F5EFE6] border-2 rounded-xl flex flex-col items-center text-center gap-2 cursor-pointer transition-all ${
                              isHovered
                                ? 'border-[#3D2614] bg-[#FAF6EE] scale-[1.02] shadow-sm'
                                : 'border-[#D4C3A3] hover:border-[#8C6D53]'
                            }`}
                          >
                            <div className="w-20 aspect-[3/4] rounded-lg overflow-hidden border border-[#D4C3A3] bg-[#FAF6EE] shadow-2xs">
                              <img src={c.img} alt={c.name} className="w-full h-full object-contain" />
                            </div>
                            <span className="text-xs font-black text-[#3D2614] line-clamp-1">
                              {c.name}
                            </span>
                            <span className="text-xs font-black text-[#B45309] bg-[#FEF3C7] px-2.5 py-0.5 rounded border border-[#FDE68A]">
                              Dipakai {c.count}x
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Detail Kartu Terpilih/Hover */}
                {activeFavCard && (
                  <div className="p-3.5 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-xl flex items-center gap-3.5">
                    <div className="w-16 aspect-[3/4] rounded-lg overflow-hidden border border-[#D4C3A3] bg-[#FAF6EE] shrink-0 shadow-2xs flex items-center justify-center pointer-events-none">
                      <FigmaCardView
                        card={activeFavCard}
                        width={64}
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between">
                        <h5 className="font-black text-sm text-[#3D2614] truncate">
                          {activeFavCard.name}
                        </h5>
                        <span className="text-[10px] font-black text-[#5C3D28] bg-[#EADBCE] px-2 py-0.5 rounded border border-[#D4C3A3]">
                          Detail Kartu
                        </span>
                      </div>
                      <p className="text-xs text-[#2B180D] font-bold line-clamp-2 leading-snug">
                        {activeFavCard.specialEffect || activeFavCard.description}
                      </p>
                      <div className="flex items-center gap-2.5 text-[10px] font-black text-[#6F5643]">
                        <span>⚡ Energi: {activeFavCard.energy}</span>
                        <span>💥 Stres: {activeFavCard.stress > 0 ? `+${activeFavCard.stress}` : activeFavCard.stress}</span>
                        <span>📈 Progres: +{activeFavCard.progress}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-3.5 bg-[#F5EFE6] border border-[#D4C3A3] rounded-xl flex items-center justify-between text-xs md:text-sm">
                  <span className="font-black text-[#5C3D28] uppercase">Proporsi Aktivitas Semester:</span>
                  <span className="font-black text-[#3D2614]">
                    {actionCounts.card} Kartu Belajar &middot; {actionCounts.rest} Istirahat &middot; {actionCounts.lecture} Kuliah
                  </span>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      setShowFacilitatorBox((v) => !v);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#5C3D28] text-xs font-black uppercase tracking-wider flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Timer size={13} />
                      <span>Data Teknis Untuk Fasilitator (Latensi &amp; Indikator)</span>
                    </span>
                    <span>{showFacilitatorBox ? 'Sembunyikan ▲' : 'Tampilkan ▼'}</span>
                  </button>

                  {showFacilitatorBox && (
                    <div className="mt-2 p-3 bg-[#F5EFE6] border border-[#D4C3A3] rounded-xl space-y-2 text-[11px] text-[#3D2614]">
                      <div className="flex items-center justify-between font-bold">
                        <span>Tempo Keputusan: {latency.tempoLabel}</span>
                        <span>Rata-rata: {latency.avgDecisionSeconds.toFixed(1)}s</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-center font-bold">
                        <div className="bg-[#FAF6EE] p-1.5 rounded border border-[#D4C3A3]">
                          Impulsif: {latency.impulsiveRate}% ({latency.impulsiveCount}x)
                        </div>
                        <div className="bg-[#FAF6EE] p-1.5 rounded border border-[#D4C3A3]">
                          Ragu: {latency.hesitationRate}% ({latency.hesitationCount}x)
                        </div>
                        <div className="bg-[#FAF6EE] p-1.5 rounded border border-[#D4C3A3]">
                          Pindah Fokus: {taskSwitchCount}x
                        </div>
                      </div>
                      <div className="text-[10px] text-[#6F5643] font-bold">
                        9 Rasio MAPS: D1({Math.round(indicators.startPosition * 100)}%, {Math.round(indicators.lateStartRate * 100)}%, {Math.round(indicators.neverStartedRate * 100)}%) &middot; D2({Math.round(indicators.deadlineClustering * 100)}%, {Math.round(indicators.missedRate * 100)}%, {Math.round(indicators.overloadNightRate * 100)}%) &middot; D3({Math.round(indicators.switchRate * 100)}%, {Math.round(indicators.abandonRate * 100)}%, {Math.round(indicators.distractionRate * 100)}%)
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* HALAMAN 3: LK-01 DIGITAL (RUN 1) ATAU EVALUASI KOMPARASI LK-02 (RUN 2)    */}
        {/* ========================================================================= */}
        {activePage === 3 && (
          <MapsCommitmentPage3
            currentRun={currentRun}
            evaluation={evaluation}
            runNumber={runNumber}
            effectiveGroupCode={effectiveGroupCode}
            groupCode={groupCode}
            onChangeGroupCode={setGroupCode}
            run1Baseline={run1Baseline}
            existingPlan={existingPlan}
            telemetryCode={telemetryCode}
          />
        )}
      </div>

      <ActionLogModal
        isOpen={isLogOpen}
        onClose={() => setIsLogOpen(false)}
        actionHistory={currentRun.actionHistory ?? []}
      />
    </>
  );
};
