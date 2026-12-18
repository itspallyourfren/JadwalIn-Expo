// src/screens/EndingScreen.tsx - PG-11 Two-Stage Reveal: Cinematic Ending & Official Academic Transcript
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  ArrowRight,
  ArrowLeft,
  Award,
  Layers,
  Timer,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import { AcademicTranscriptPanel } from '../components/AcademicTranscriptPanel';
import { EndingFinalDeckPanel } from '../components/EndingFinalDeckPanel';
import { EndingDecisionTimingPanel } from '../components/EndingDecisionTimingPanel';
import { ArchiveRunActionLog } from '../components/ArchiveRunActionLog';
import { soundManager } from '../components/AudioPlayer';
import { CrystalBackdrop } from '../components/CrystalBackdrop';
import { StoryDialoguePlayer } from '../components/StoryDialoguePlayer';
import { getCharacterAsset } from '../data/assetMap';
import { createRng } from '../engine/rng';
import { resolveEndingEpilogueStoryId, resolveEndingUniversalStoryId } from '../engine/story';
import endingJson from '../data/ending.json';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import karakterJson from '../data/karakter.json';
import type { ActiveRunState, CharacterData, EndingData } from '../data/types';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeEnding, localizeCharacter } from '../engine/i18n';
import { calcRunActionTiming, evaluateMaps15 } from '../engine/mapsReflection';
import {
  buildOpenResearchPayload,
  enqueueOpenResearchRun,
  flushResearchOutbox,
} from '../engine/researchSync';

type EndingScreenProps = {
  onReturnToMainMenu: () => void;
};

const MOCK_PREVIEW_RUN: ActiveRunState = {
  seed: 9999, rngState: 9999, gameState: 'STATE_RUN_COMPLETE', characterId: 'CHR-01', cycle: 16, phase: 'Malam',
  stats: { energy: 8, joy: 7, stress: 2 },
  activeTasks: [
    { id: 'TSK-0101', characterId: 'CHR-01', name: 'Press Release Krisis Brand', course: 'Manajemen PR & Krisis', scale: 'Besar', targetProgress: 60, progress: 60, targetUnderstanding: 60, lifespanBabak: 8, remainingBabak: 0, status: 'COMPLETED', spawnRange: { minCycle: 2, maxCycle: 6 }, probability: 'Pasti', finalGrade: 'A' },
    { id: 'TSK-0102', characterId: 'CHR-01', name: 'Makalah Komunikasi Massa', course: 'Komunikasi Massa', scale: 'Sedang', targetProgress: 40, progress: 40, targetUnderstanding: 40, lifespanBabak: 6, remainingBabak: 0, status: 'COMPLETED', spawnRange: { minCycle: 1, maxCycle: 5 }, probability: 'Pasti', finalGrade: 'A-' },
    { id: 'TSK-0103', characterId: 'CHR-01', name: 'Riset Audiens Digital', course: 'Riset Komunikasi', scale: 'Sedang', targetProgress: 45, progress: 45, targetUnderstanding: 45, lifespanBabak: 6, remainingBabak: 0, status: 'COMPLETED', spawnRange: { minCycle: 3, maxCycle: 7 }, probability: 'Sedang', finalGrade: 'B+' },
    { id: 'TSK-0112', characterId: 'CHR-01', name: 'Studi Kasus Sengketa ITE', course: 'Etika & Hukum Pers', scale: 'Kecil', targetProgress: 30, progress: 24, targetUnderstanding: 25, lifespanBabak: 6, remainingBabak: 0, status: 'EXPIRED', spawnRange: { minCycle: 7, maxCycle: 12 }, probability: 'Kecil', finalGrade: 'C' },
    { id: 'TSK-0110', characterId: 'CHR-01', name: 'Roleplay Negosiasi B2B Sponsorship', course: 'Teknik Presentasi & Negosiasi', scale: 'Kecil', targetProgress: 35, progress: 5, targetUnderstanding: 25, lifespanBabak: 6, remainingBabak: 0, status: 'DROPPED', spawnRange: { minCycle: 3, maxCycle: 6 }, probability: 'Pasti', finalGrade: 'E' },
    { id: 'TSK-0199', characterId: 'CHR-01', name: 'Skripsi: Strategi Komunikasi Krisis Publik', course: 'Tugas Akhir', scale: 'Tugas Akhir', targetProgress: 100, progress: 100, targetUnderstanding: 90, lifespanBabak: 24, remainingBabak: 0, status: 'COMPLETED', spawnRange: { minCycle: 8, maxCycle: 9 }, probability: 'Pool TA (Pasti)', finalGrade: 'A' },
  ],
  courseUnderstanding: {
    'Komunikasi Massa': 92, 'Manajemen PR & Krisis': 88, 'Riset Komunikasi': 82, 'Etika & Hukum Pers': 60, 'Komunikasi Antarbudaya': 85, 'Teknik Presentasi & Negosiasi': 10,
  },
  deck: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_04', 'TEK_05', 'TEK_06', 'TEK_07'],
  drawPile: [], hand: [], discardPile: [], exhaustPile: [],
  rerollsLeft: 2, thinningUsed: false, absenceCount: 0, burnoutStreak: 0, apathyStreak: 0,
  activeConditions: [], selectedTaskId: null, lectureActive: false, pendingEventId: null,
  actionHistory: [
    { id: 'act-1', title: 'Aksi Pomodoro', cycle: 1, phase: 'Pagi', type: 'CARD', techniqueId: 'TEK_01', description: 'Pomodoro Focus', decisionTimeMs: 4800 },
    { id: 'act-2', title: 'Aksi Pomodoro', cycle: 5, phase: 'Siang', type: 'CARD', techniqueId: 'TEK_01', description: 'Pomodoro Focus', decisionTimeMs: 5600 },
    { id: 'act-3', title: 'Aksi Chunking', cycle: 9, phase: 'Pagi', type: 'CARD', techniqueId: 'TEK_02', description: 'Task Chunking', decisionTimeMs: 6400 },
    { id: 'act-4', title: 'Aksi Pomodoro', cycle: 12, phase: 'Pagi', type: 'CARD', techniqueId: 'TEK_01', description: 'Pomodoro Focus', decisionTimeMs: 7100 },
    { id: 'act-5', title: 'Aksi 85% Rule', cycle: 15, phase: 'Siang', type: 'CARD', techniqueId: 'TEK_06', description: '85% Rule', decisionTimeMs: 8200 },
  ],
  finalEndingId: 'END_01', finalGpa: 3.13, finalScore: 3130,
};



export const EndingScreen: React.FC<EndingScreenProps> = ({ onReturnToMainMenu }) => {
  const currentRun = useGameStore((s) => s.currentRun);
  const archive = useGameStore((s) => s.archive);
  const locale = useSettingsStore((s) => s.locale);

  const lastRunRef = React.useRef(currentRun);
  if (currentRun) {
    lastRunRef.current = currentRun;
  }
  const isPreview = typeof window !== 'undefined' && window.location.search.includes('preview=ending');
  const displayRun = currentRun ?? (isPreview ? MOCK_PREVIEW_RUN : lastRunRef.current ?? MOCK_PREVIEW_RUN);

  const hasSyncedResearchRef = React.useRef(false);
  React.useEffect(() => {
    if (hasSyncedResearchRef.current || isPreview || !currentRun) return;
    const settings = useSettingsStore.getState();
    if (settings.researchConsent !== 'GRANTED' || !settings.researchDemographics) return;

    hasSyncedResearchRef.current = true;
    const nextRunSeq = (settings.completedResearchRuns ?? 0) + 1;
    settings.incrementCompletedResearchRuns();

    const evalData = evaluateMaps15(currentRun);
    const payload = buildOpenResearchPayload(currentRun, evalData, {
      anonymousUserId: settings.anonymousUserId,
      runSequenceNumber: nextRunSeq,
      playerLocale: settings.locale,
      age: settings.researchDemographics.age,
      ageGroup: settings.researchDemographics.ageGroup,
      activityStatus: settings.researchDemographics.activityStatus,
      gender: settings.researchDemographics.gender,
      signatureMeta: settings.researchDemographics.signatureMeta,
      signatureDataUrl: settings.researchDemographics.signatureDataUrl,
    });

    enqueueOpenResearchRun(payload);
    void flushResearchOutbox();
  }, [currentRun, isPreview]);

  const endingId = displayRun.finalEndingId ?? 'END_01';
  const charId = displayRun.characterId ?? 'CHR-01';
  const univStoryId = resolveEndingUniversalStoryId(endingId);
  const epiStoryId = React.useMemo(
    () => resolveEndingEpilogueStoryId(charId, endingId, createRng((displayRun.seed ?? 9999) + 777)),
    [charId, endingId, displayRun.seed]
  );

  // Four-Stage Reveal State: STORY_UNIV -> STORY_EPI -> CLIMAX -> REPORT
  const [stage, setStage] = useState<'STORY_UNIV' | 'STORY_EPI' | 'CLIMAX' | 'REPORT'>(() => {
    try {
      if (
        useSettingsStore.getState().isStoryEnabled === false ||
        (typeof window !== 'undefined' &&
          (window.location.search.includes('preview=ending') ||
            localStorage.getItem('jadwalin-skip-story-pref') === 'true'))
      ) {
        return 'CLIMAX';
      }
    } catch {
      // ignore
    }
    return 'STORY_UNIV';
  });

  const rawEnding =
    (endingJson as EndingData[]).find((e) => e.id === endingId) ?? endingJson[0];
  const ending = localizeEnding(rawEnding, locale);
  const charAsset = getCharacterAsset(displayRun.characterId);
  const charData =
    (karakterJson as CharacterData[]).find((c) => c.id === displayRun.characterId) ??
    EXPERT_CHARACTERS.find((c) => c.id === displayRun.characterId);
  const localizedChar = charData ? localizeCharacter(charData as any, locale) : undefined;

  // Navigasi Multi-Halaman Hasil Akhir:
  // TRANSCRIPT (Hal 1) -> FINAL_DECK (Hal 2) -> DECISION_TIMING (Hal 3) -> ACTION_LOG (Hal 4)
  type ReportTab = 'TRANSCRIPT' | 'FINAL_DECK' | 'DECISION_TIMING' | 'ACTION_LOG';

  const reportPages: ReportTab[] = ['TRANSCRIPT', 'FINAL_DECK', 'DECISION_TIMING', 'ACTION_LOG'];

  const [activeTab, setActiveTab] = useState<ReportTab>('TRANSCRIPT');
  const currentPageIndex = reportPages.indexOf(activeTab);
  const isFinalPage = currentPageIndex === reportPages.length - 1;

  const getTabTitle = (tab: ReportTab) => {
    switch (tab) {
      case 'TRANSCRIPT':
        return t('endingScreen.tabTranscript', undefined, locale);
      case 'FINAL_DECK':
        return t('endingScreen.tabFinalDeck', undefined, locale);
      case 'DECISION_TIMING':
        return t('endingScreen.tabTempo', undefined, locale);
      case 'ACTION_LOG':
        return t('endingScreen.tabLog', undefined, locale);
    }
  };

  const currentSummary = React.useMemo(() => {
    // 1. Cocokkan by runId jika berasal dari modal Arsip
    const explicitRunId = (displayRun as { runId?: string }).runId;
    if (explicitRunId) {
      const matched = archive.completedRuns.find((r) => r.runId === explicitRunId);
      if (matched) return matched;
    }
    // 2. Untuk run aktif yang baru selesai (!isPreview), cocokkan entri arsip terbaru
    if (!isPreview && currentRun) {
      const latest = archive.completedRuns[0];
      if (
        latest &&
        latest.characterId === displayRun.characterId &&
        latest.endingId === endingId &&
        Math.abs((latest.finalScore ?? 0) - (displayRun.finalScore ?? 0)) < 1
      ) {
        return latest;
      }
    }
    // 3. Fallback sintetis lengkap (tetap menghitung maps15 & decision timing agar tidak 0/-)
    const fallbackMaps15 = (displayRun as { maps15?: ReturnType<typeof evaluateMaps15> }).maps15 ?? evaluateMaps15(displayRun);
    const fallbackTiming = calcRunActionTiming(
      displayRun.actionHistory ?? [],
      displayRun.runStartedAt,
      Date.now(),
      fallbackMaps15
    );
    return {
      runId: 'active-run',
      characterId: displayRun.characterId,
      endingId,
      finalGpa: displayRun.finalGpa ?? 3.5,
      finalScore: displayRun.finalScore ?? 1000,
      completedTasksCount: displayRun.activeTasks.filter((t) => t.status === 'COMPLETED').length,
      date: new Date().toLocaleDateString('id-ID'),
      finalDeck: displayRun.deck,
      actionHistory: displayRun.actionHistory,
      courseGrades: displayRun.courseGrades,
      courseUnderstanding: displayRun.courseUnderstanding,
      activeTasks: displayRun.activeTasks,
      maps15: fallbackMaps15,
      avgCardDecisionMs: fallbackTiming.avgCardDecisionMs,
      avgRestDecisionMs: fallbackTiming.avgRestDecisionMs,
      runDurationMs: fallbackTiming.runDurationMs,
      commitmentPlan: (displayRun as { commitmentPlan?: import('../data/types').RunCommitmentPlan }).commitmentPlan,
    };
  }, [archive.completedRuns, currentRun, displayRun, endingId, isPreview]);

  const isVictory = displayRun.gameState === 'STATE_RUN_COMPLETE';

  React.useEffect(() => {
    if (isVictory) {
      soundManager.playCue('achievement');
    } else {
      soundManager.playCue('disconnect');
    }
  }, [isVictory]);

  return (
    <div className="relative w-full h-full flex flex-col justify-between p-8 bg-[#2A1810] overflow-hidden select-none">
      {/* Layer Latar: Notebook Backdrop dengan background karakter terpilih */}
      <CrystalBackdrop src={charAsset.bg} />

      <AnimatePresence mode="wait">
        {/* ========================================================================= */}
        {/* TAHAP 0a: NARASI VISUAL NOVEL ENDING UNIVERSAL                             */}
        {/* ========================================================================= */}
        {stage === 'STORY_UNIV' && (
          <motion.div
            key="stage_story_univ"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full h-full absolute inset-0 z-30"
          >
            <StoryDialoguePlayer
              key={univStoryId}
              storyId={univStoryId}
              characterId={charId}
              onComplete={() => setStage('STORY_EPI')}
              onSkipScene={() => setStage('CLIMAX')}
            />
          </motion.div>
        )}

        {/* ========================================================================= */}
        {/* TAHAP 0b: NARASI VISUAL NOVEL EPILOG PERSONAL KARAKTER                    */}
        {/* ========================================================================= */}
        {stage === 'STORY_EPI' && (
          <motion.div
            key="stage_story_epi"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full h-full absolute inset-0 z-30"
          >
            <StoryDialoguePlayer
              key={epiStoryId}
              storyId={epiStoryId}
              characterId={charId}
              onComplete={() => setStage('CLIMAX')}
              onSkipScene={() => setStage('CLIMAX')}
            />
          </motion.div>
        )}

        {/* ========================================================================= */}
        {/* TAHAP 1: SINEMATIK ENDING & EPILOG CERITA (STAGE_CLIMAX)                  */}
        {/* ========================================================================= */}
        {stage === 'CLIMAX' && (
          <motion.div
            key="stage_climax"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative z-10 w-full h-full flex flex-col justify-between"
          >
            {/* Header Stage 1: Judul Outcome & Tier Rank */}
            <div className="flex items-center justify-between pb-3.5 border-b-2 border-[#D4C3A3] bg-[#FAF6EE] px-5 py-2.5 rounded-xl border border-[#D4C3A3]">
              <div className="flex items-center gap-3.5">
                <span
                  className={`px-3.5 py-1 rounded-md text-xs font-black tracking-widest uppercase border ${
                    isVictory
                      ? 'bg-[#E8F5E9] text-[#2D6A4F] border-[#81C784]'
                      : 'bg-[#FEE2E2] text-[#B91C1C] border-[#F87171]'
                  }`}
                >
                  {isVictory
                    ? t('endingScreen.climaxPassBadge', undefined, locale)
                    : t('endingScreen.climaxFailBadge', undefined, locale)}
                </span>
                <span className="text-base font-bold text-[#8C6D53]">|</span>
                <span className="text-xs font-black text-[#5C3D28] tracking-wider uppercase">
                  {t('endingScreen.climaxSubtitle', undefined, locale)}
                </span>
              </div>

              <div className="flex items-center gap-2.5 text-xs font-bold text-[#6F5643]">
                <span>{t('endingScreen.evalResultLabel', undefined, locale)}</span>
                <span className="text-[#3D2614] font-black">
                  {isVictory
                    ? t('endingScreen.evalPass', undefined, locale)
                    : t('endingScreen.evalFail', undefined, locale)}
                </span>
              </div>
            </div>

            {/* Content Stage 1: Heroic Centerpiece (Splash Besar di Belakang + Narasi di Atas + Podium di Tengah Bawah) */}
            <div className="relative flex-1 flex flex-col justify-between my-2 overflow-hidden select-none">
              {/* LAYER 0: HERO SPLASH MASIF DI BELAKANG KOMPONEN */}
              <div className="absolute inset-0 flex flex-col items-center justify-end pb-8 pointer-events-none z-0">
                {/* Oval Floor Stage Disc */}
                <div className="w-[580px] h-[52px] rounded-[100%] bg-[#3D2614]/30 border-t-2 border-[#8C6D53]/50 mb-[-26px] z-0" />
                {/* Splash Art Character Masif (Tinggi 800px) */}
                <motion.img
                  src={charAsset.splash}
                  alt={charData?.name ?? 'Mahasiswa'}
                  initial={{ opacity: 0, y: 35, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="h-[780px] sm:h-[820px] max-h-none w-auto aspect-square object-contain z-0 drop-shadow-xl"
                />
              </div>

              {/* LAYER 20: BARIS ATAS (Kiri Atas: Kilas Balik Cerita | Kanan Atas: Refleksi Mahasiswa) */}
              <div className="relative z-20 flex items-start justify-between gap-6 px-1">
                {/* Kiri Atas: Kilas Balik Cerita */}
                <motion.div
                  initial={{ opacity: 0, x: -25 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35 }}
                  className="w-[460px] bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4.5 shadow-md space-y-2"
                >
                  <div className="flex items-center gap-2 text-[#5C3D28] border-b-2 border-[#EADBCE] pb-2">
                    <BookOpen size={18} />
                    <span className="text-sm font-black tracking-wider uppercase">
                      {t('endingScreen.flashbackHeader', undefined, locale)}
                    </span>
                  </div>
                  <p className="text-base font-semibold text-[#3D2614] leading-relaxed italic max-h-48 overflow-y-auto custom-scrollbar pr-1">
                    "{ending.epilogue}"
                  </p>
                </motion.div>

                {/* Kanan Atas: Refleksi Mahasiswa */}
                <motion.div
                  initial={{ opacity: 0, x: 25 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35 }}
                  className="w-[440px] bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4.5 shadow-md space-y-2.5"
                >
                  <div className="flex items-center gap-2 text-[#5C3D28] border-b-2 border-[#EADBCE] pb-2">
                    <Sparkles size={18} className="text-[#B45309]" />
                    <span className="text-sm font-black tracking-wider uppercase">
                      {t('endingScreen.reflectionHeader', undefined, locale)}
                    </span>
                  </div>
                  <div className="p-3.5 bg-[#F5EFE6] border border-[#D4C3A3] rounded-xl max-h-48 overflow-y-auto custom-scrollbar">
                    <p className="text-base font-semibold text-[#4A321F] leading-relaxed">
                      {ending.reflection}
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* LAYER 20: BARIS BAWAH (Podium Tengah Bawah + Tombol Aksi) */}
              <div className="relative z-20 w-full flex flex-col gap-3 mt-auto">
                {/* PODIUM TENGAH BAWAH: Identitas Karakter, Capaian Ending & Predikat */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="w-[840px] max-w-full mx-auto bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4.5 shadow-xl flex items-center justify-between gap-6"
                >
                  {/* Sisi Kiri: Profil Mahasiswa & Capaian Akhir Semester */}
                  <div className="flex-1 min-w-0 space-y-2 border-r-2 border-[#D4C3A3] pr-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider block">
                          {t('endingScreen.studentProfileLabel', undefined, locale)}
                        </span>
                        <h3 className="text-2xl font-black text-[#3D2614] leading-tight">
                          {localizedChar?.name ?? charData?.name}
                        </h3>
                        <p className="text-xs text-[#6F5643] font-bold">
                          {localizedChar?.faculty ?? charData?.faculty} — {localizedChar?.major ?? charData?.major} · {charData?.totalSks ?? 20} SKS
                        </p>
                      </div>
                    </div>

                    <div className="pt-1 border-t border-[#EADBCE]">
                      <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider block">
                        {t('endingScreen.finalOutcomeLabel', undefined, locale)}
                      </span>
                      <h2 className="text-lg sm:text-xl font-black text-[#5C3D24] tracking-tight leading-snug truncate">
                        {ending.title}
                      </h2>
                    </div>
                  </div>

                  {/* Sisi Kanan: Stempel Segel Predikat & Nilai IPK / Skor */}
                  <div className="flex items-center gap-4 shrink-0">
                    {/* Stempel Segel Predikat Raksasa */}
                    <div
                      className={`w-24 h-24 rounded-2xl border-4 flex flex-col items-center justify-center shrink-0 shadow-sm ${
                        ending.tierRank === 'S' || ending.tierRank === 'A'
                          ? 'bg-[#2D6A4F] border-[#81C784] text-[#FAF6EE]'
                          : ending.tierRank === 'B'
                          ? 'bg-[#1D4ED8] border-[#93C5FD] text-[#FAF6EE]'
                          : ending.tierRank === 'C'
                          ? 'bg-[#B45309] border-[#FCD34D] text-[#FAF6EE]'
                          : 'bg-[#991B1B] border-[#FCA5A5] text-[#FAF6EE]'
                      }`}
                    >
                      <span className="text-5xl font-black leading-none tracking-tight">
                        {ending.tierRank}
                      </span>
                      <span className="text-xs font-black tracking-widest uppercase mt-1 opacity-90">
                        {t('endingScreen.tierRankLabel', undefined, locale)}
                      </span>
                    </div>

                    {/* Nilai IPK & Skor */}
                    <div className="space-y-2 min-w-[170px]">
                      <div className="p-2 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] flex items-center justify-between">
                        <span className="text-xs font-black text-[#6F5643] uppercase tracking-wider">
                          {t('endingScreen.finalGpaLabel', undefined, locale)}
                        </span>
                        <span className="text-xl font-black text-[#2D6A4F]">
                          {displayRun.finalGpa.toFixed(2)}{' '}
                          <span className="text-xs text-[#8C6D53] font-bold">/ 4.00</span>
                        </span>
                      </div>

                      <div className="p-2 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] flex items-center justify-between">
                        <span className="text-xs font-black text-[#6F5643] uppercase tracking-wider">
                          {t('endingScreen.scoreLabel', undefined, locale)}
                        </span>
                        <span className="text-xl font-black text-[#B45309]">
                          {displayRun.finalScore}{' '}
                          <span className="text-xs text-[#8C6D53] font-bold">pts</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Bottom Action Bar */}
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      setStage('STORY_UNIV');
                    }}
                    className="px-5 py-3 rounded-xl bg-[#FAF6EE] hover:bg-[#F5EFE6] text-[#5C3D28] border-2 border-[#D4C3A3] text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                  >
                    {t('endingScreen.rewatchStory', undefined, locale)}
                  </button>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      soundManager.playSfx('click');
                      setActiveTab('TRANSCRIPT');
                      setStage('REPORT');
                    }}
                    className="flat-sheen px-10 py-3.5 bg-[#3D2614] hover:bg-[#5C3D28] text-[#FAF6EE] border-2 border-[#8C6D53] rounded-xl flex items-center gap-3 text-sm font-black tracking-wider transition-colors cursor-pointer shadow-md"
                  >
                    <span>{t('endingScreen.openKhs', undefined, locale)}</span>
                    <ArrowRight size={18} />
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Footer Stage 1 */}
            <div className="flex justify-between items-center text-xs text-[#D4C3A3] pt-2.5 border-t border-[#8C6D53]/40">
              <span className="flex items-center gap-2 font-bold text-[#EADBCE]">
                <Sparkles size={14} className="text-[#E6C687]" />
                {t('endingScreen.evaluationTitle', undefined, locale)}
              </span>
              <span className="italic text-[#C5B294]">
                {t('endingScreen.evaluationDesc', undefined, locale)}
              </span>
            </div>
          </motion.div>
        )}

        {/* ========================================================================= */}
        {/* TAHAP 2: RAPOR AKADEMIK & CATATAN SEMESTER (STAGE_REPORT)                 */}
        {/* ========================================================================= */}
        {stage === 'REPORT' && (
          <motion.div
            key="stage_report"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative z-10 w-full h-full flex flex-col justify-between"
          >
            {/* Header Stage 2: Streamlined Academic Header + Tabs */}
            <div className="relative z-20 flex items-center justify-between pb-3.5 border-b-2 border-[#D4C3A3] bg-[#FAF6EE] px-5 py-3 rounded-xl border border-[#D4C3A3] shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg border-2 border-[#8C6D53] overflow-hidden shrink-0 bg-[#EADBCE]">
                  <img
                    src={charAsset.avatar}
                    alt={charAsset.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider">
                      {t('endingScreen.reportHeader', undefined, locale)}
                    </span>
                    <span className="text-[#C5B294]">|</span>
                    <span className="text-xs font-black text-[#5C3D28]">
                      {ending.title}
                    </span>
                  </div>
                  <h3 className="text-base font-black text-[#3D2614] mt-0.5 leading-snug">
                    {charData ? `${localizeCharacter(charData as any, locale).name} · ${localizeCharacter(charData as any, locale).major}` : ''}
                  </h3>
                </div>
              </div>

              {/* Tab Switcher (Navigasi Page: KHS, Dek Akhir, Tempo, Catatan Babak) */}
              <div className="flex items-center gap-1.5 bg-[#EADBCE] p-1.5 rounded-xl border border-[#D4C3A3]">
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    setActiveTab('TRANSCRIPT');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-black tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'TRANSCRIPT'
                      ? 'bg-[#3D2614] text-[#FAF6EE]'
                      : 'text-[#6F5643] hover:text-[#3D2614] hover:bg-[#FAF6EE]/50'
                  }`}
                >
                  <Award size={14} />
                  <span>{t('endingScreen.tabTranscript', undefined, locale)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    setActiveTab('FINAL_DECK');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-black tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'FINAL_DECK'
                      ? 'bg-[#3D2614] text-[#FAF6EE]'
                      : 'text-[#6F5643] hover:text-[#3D2614] hover:bg-[#FAF6EE]/50'
                  }`}
                >
                  <Layers size={14} />
                  <span>{t('endingScreen.tabFinalDeck', undefined, locale)} ({displayRun.deck?.length ?? 0})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    setActiveTab('DECISION_TIMING');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-black tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'DECISION_TIMING'
                      ? 'bg-[#3D2614] text-[#FAF6EE]'
                      : 'text-[#6F5643] hover:text-[#3D2614] hover:bg-[#FAF6EE]/50'
                  }`}
                >
                  <Timer size={14} />
                  <span>{t('endingScreen.tabTempo', undefined, locale)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    setActiveTab('ACTION_LOG');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-black tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'ACTION_LOG'
                      ? 'bg-[#3D2614] text-[#FAF6EE]'
                      : 'text-[#6F5643] hover:text-[#3D2614] hover:bg-[#FAF6EE]/50'
                  }`}
                >
                  <ScrollText size={14} />
                  <span>{t('endingScreen.tabLog', undefined, locale)} ({displayRun.actionHistory?.length ?? 0})</span>
                </button>
              </div>

              {/* Quick Summary Chips: High-Contrast IPK & Rank */}
              <div className="flex items-center gap-3 bg-[#F5EFE6] px-3.5 py-1.5 rounded-xl border border-[#D4C3A3]">
                <div className="text-right">
                  <span className="text-[#6F5643] text-xs font-black tracking-wider block uppercase">
                    {t('endingScreen.finalGpaLabel', undefined, locale)}
                  </span>
                  <span className="text-2xl font-black text-[#2D6A4F] leading-none">
                    {displayRun.finalGpa.toFixed(2)}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#3D2614] text-[#FAF6EE] font-black text-xl flex items-center justify-center border border-[#8C6D53]">
                  {ending.tierRank}
                </div>
              </div>
            </div>

            {/* Main Content Area based on Tab */}
            {activeTab === 'TRANSCRIPT' && (
              <AcademicTranscriptPanel currentRun={displayRun} />
            )}
            {activeTab === 'FINAL_DECK' && (
              <EndingFinalDeckPanel currentRun={displayRun} summary={currentSummary} />
            )}
            {activeTab === 'DECISION_TIMING' && (
              <EndingDecisionTimingPanel currentRun={displayRun} summary={currentSummary} />
            )}
            {activeTab === 'ACTION_LOG' && (
              <div className="flex-1 flex flex-col overflow-hidden my-2 select-none">
                <ArchiveRunActionLog history={currentSummary.actionHistory ?? displayRun.actionHistory ?? []} />
              </div>
            )}

            {/* Footer Navigation Bar: Strictly Stepped Paging (Anti-Asal-Klik) */}
            <div className="relative z-20 flex items-center justify-between pt-2.5 shrink-0">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  soundManager.playSfx('click');
                  if (currentPageIndex > 0) {
                    setActiveTab(reportPages[currentPageIndex - 1]);
                  } else {
                    setStage('CLIMAX');
                  }
                }}
                className="px-6 py-2.5 rounded-xl border-2 border-[#D4C3A3] bg-[#FAF6EE] hover:bg-[#F5EFE6] text-[#3D2614] font-black text-xs tracking-wider flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <ArrowLeft size={16} />
                <span>
                  {currentPageIndex > 0
                    ? `${t('common.back', undefined, locale).toUpperCase()} ${getTabTitle(reportPages[currentPageIndex - 1])}`
                    : t('endingScreen.viewFlashback', undefined, locale)}
                </span>
              </motion.button>

              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-[#8C6D53]">
                  {t('endingScreen.pageOf', { current: currentPageIndex + 1, total: reportPages.length }, locale)}
                </span>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    soundManager.playSfx('click');
                    if (!isFinalPage) {
                      setActiveTab(reportPages[currentPageIndex + 1]);
                    } else {
                      onReturnToMainMenu();
                    }
                  }}
                  className={`flat-sheen px-8 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-black tracking-wider transition-colors cursor-pointer shadow-sm border-2 ${
                    isFinalPage
                      ? 'bg-[#3D2614] hover:bg-[#5C3D28] text-[#FAF6EE] border-[#8C6D53]'
                      : 'bg-[#FAF6EE] hover:bg-[#F5EFE6] text-[#3D2614] border-[#8C6D53]'
                  }`}
                >
                  <span>
                    {!isFinalPage
                      ? `${t('endingScreen.btnNextPrefix', undefined, locale)} ${getTabTitle(reportPages[currentPageIndex + 1])}`
                      : t('endingScreen.btnMainMenu', undefined, locale)}
                  </span>
                  <ArrowRight size={16} />
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
