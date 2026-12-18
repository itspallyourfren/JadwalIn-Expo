// src/screens/GameplayScreen.tsx - PG-03 Core Gameplay Focused Study Desk HUD with Crystal Glass UI
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GraduationCap } from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { CardFan } from '../components/CardFan';
import { CardInspectorPanel } from '../components/CardInspectorPanel';
import { CrystalBackdrop } from '../components/CrystalBackdrop';
import { CrystalEdgeDock } from '../components/CrystalEdgeDock';
import { AboutJadwalInModal } from '../components/AboutJadwalInModal';
import { ExpoSpotlightTour } from '../components/ExpoSpotlightTour';
import { ExpoHelpAdvisor } from '../components/ExpoHelpAdvisor';
import { DrawerSplashPopup, type DrawerSplashItem } from '../components/DrawerSplashPopup';
import { FloatingNumbersFx, type FloatingItem } from '../components/FloatingNumbersFx';
import { startGameplayHelpTour } from '../components/GameplayHelpTour';
import { GameplayBottomControls } from '../components/GameplayBottomControls';
import { GameplayModals } from '../components/GameplayModals';
import { GameplayTopBar } from '../components/GameplayTopBar';
import { AnnaFloatingCompanion } from '../components/AnnaFloatingCompanion';
import { PinnedTasksDocket } from '../components/PinnedTasksDocket';
import { LectureSlot } from '../components/LectureSlot';
import { SeruniScoreTray } from '../components/SeruniScoreTray';
import { SenjaCameraTray } from '../components/SenjaCameraTray';
import { SenjaAlbumModal } from '../components/SenjaAlbumModal';
import type { GuidebookChapterId } from '../data/locales/guidebookTypes';
import { TutorialGuide } from '../components/TutorialGuide';
import { TutorialModal } from '../components/TutorialModal';
import type { TabType } from '../components/DeckViewerModal';
import { getClosingPhaseCard } from '../data/closingPhaseCards';
import { getFallacyCard, isFallacyCard } from '../data/fallacyCards';
import { getSenjaNegativeThoughtCard, isSenjaNegativeThoughtCard } from '../data/senjaCards';
import { resolveSenjaMemoryTagStatus } from '../engine/senjaMechanics';
import { KARSA_MASK_ICONS } from '../data/assetMap';
import {
  KARSA_FINALE_ACADEMIC_VISUAL_CAP,
  KARSA_FINALE_TURNS,
  KARSA_FINALE_VITALITY_VISUAL_CAP,
} from '../data/constants';
import { KARSA_SINS_META } from '../data/karsaCards';
import { canKarsaRest, canKarsaReroll } from '../engine/karsaMechanics';
import teknikJson from '../data/teknik.json';
import type { ActiveRunState, CharacterId, KarsaSinId, Phase, TaskId, TaskRunState, TechniqueData, TechniqueId } from '../data/types';
import { calcMentalBurden, calcTensionMetrics, getChapter, getSkippedPhasesBetween, getTaskEffectiveRemainingBabak } from '../engine/formula';
import { isTechniquePlayable, sanitizeDeckPiles } from '../engine/deck';
import { calcEffectiveCardEnergy, calcEffectiveCardStats, checkIsPreviousActionStudy } from '../engine/technique';
import { t, tPhase, tCourse } from '../engine/i18n';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';

export const GameplayScreen: React.FC<{
  onQuit: () => void;
  onStartNewRun?: () => void;
  onStartRecommendedChar?: (characterId: CharacterId) => void;
  run?: ActiveRunState;
}> = ({
  onQuit,
  onStartNewRun,
  onStartRecommendedChar,
  run: propRun,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const storeRun = useGameStore((s) => s.currentRun);
  const lastRunRef = useRef(storeRun);
  if (storeRun) lastRunRef.current = storeRun;
  const run = propRun ?? storeRun ?? lastRunRef.current;
  const isTutorialMode = useGameStore((s) => s.isTutorialMode);
  const executePlayCard = useGameStore((s) => s.executePlayCard);
  const executeQuickRest = useGameStore((s) => s.executeQuickRest);
  const rerollHand = useGameStore((s) => s.rerollHandAction);
  const handleLecture = useGameStore((s) => s.handleLectureAction);
  const advancePhase = useGameStore((s) => s.advancePhase);
  const acceptArrivalTask = useGameStore((s) => s.acceptArrivalTask);
  const pinTask = useGameStore((s) => s.pinTask);
  const setSelectedTaskIdStore = useGameStore((s) => s.setSelectedTaskId);
  const turnInTask = useGameStore((s) => s.turnInTask);
  const submitClutchFinalProject = useGameStore((s) => s.submitClutchFinalProject);
  const captureSenjaPhoto = useGameStore((s) => s.captureSenjaPhoto);
  const triggerSenjaNostalgia = useGameStore((s) => s.triggerSenjaNostalgia);

  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isPauseOpen, setPauseOpen] = useState(false);
  const [isDraftOpen, setDraftOpen] = useState(false);
  const [isAboutOpen, setAboutOpen] = useState(false);
  const [hasSeenExpoTour, setHasSeenExpoTour] = useState(false);
  const [isThinningOpen, setThinningOpen] = useState(false);
  const [isDeckOpen, setDeckOpen] = useState(false);
  const [deckInitialTab, setDeckInitialTab] = useState<TabType>('ALL');
  const [isLogOpen, setLogOpen] = useState(false);
  const [isTargetModalOpen, setTargetModalOpen] = useState(false);
  const [isHelpGuideOpen, setHelpGuideOpen] = useState(false);
  const [helpInitialChapter, setHelpInitialChapter] = useState<GuidebookChapterId>('basics');
  const [selectedCardId, setSelectedCardId] = useState<TechniqueId | null>(null);
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null);
  const [pendingCardIdToPlay, setPendingCardIdToPlay] = useState<TechniqueId | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<TechniqueId | null>(null);
  const [hoveredCardIndex, setHoveredCardIndex] = useState<number | null>(null);
  const [isRestSelected, setIsRestSelected] = useState(false);
  const [isRestHovered, setIsRestHovered] = useState(false);
  const [drawerSplashItems, setDrawerSplashItems] = useState<DrawerSplashItem[]>([]);
  const prevDrawerTasksRef = useRef<{ seed: number; progressById: Map<TaskId, number> } | null>(null);
  const [turnInTaskTarget, setTurnInTaskTarget] = useState<TaskRunState | null>(null);
  const [floatingItems, setFloatingItems] = useState<FloatingItem[]>([]);
  const [isLectureTransitioning, setIsLectureTransitioning] = useState(false);
  const [interludeMessage, setInterludeMessage] = useState<string | null>(null);
  const [senjaAlbumModalMode, setSenjaAlbumModalMode] = useState<'view' | 'nostalgia' | null>(null);
  const [showSenjaFlash, setShowSenjaFlash] = useState(false);
  const [showSenjaRewindCutscene, setShowSenjaRewindCutscene] = useState(false);

  const prevSenjaRunSeedRef = useRef<number | null>(null);
  const prevSenjaFlashSeqRef = useRef<number>(run?.senjaLastCaptureFlashSeq ?? 0);
  const prevSenjaCutsceneSeqRef = useRef<number>(run?.senjaNostalgiaCutsceneSeq ?? 0);
  const prevKarsaIdRef = useRef<number>(run?.karsaIdStacks ?? 0);
  const prevKarsaFinaleRef = useRef<boolean>(Boolean(run?.karsaIsInFinale));

  useEffect(() => {
    if (!run || run.characterId !== 'CHR-15') return;
    if ((run.karsaIdStacks ?? 0) > prevKarsaIdRef.current) {
      soundManager.playKarsaMaskSwitch();
    }
    prevKarsaIdRef.current = run.karsaIdStacks ?? 0;
  }, [run?.characterId, run?.karsaIdStacks]);

  const [showKarsaCurtainReset, setShowKarsaCurtainReset] = useState(false);

  useEffect(() => {
    if (!run || run.characterId !== 'CHR-15') return;
    const isFin = Boolean(run.karsaIsInFinale);
    if (isFin !== prevKarsaFinaleRef.current) {
      soundManager.playKarsaFinaleBurst();
      if (prevKarsaFinaleRef.current && !isFin) {
        setShowKarsaCurtainReset(true);
        const timer = window.setTimeout(() => setShowKarsaCurtainReset(false), 920);
        prevKarsaFinaleRef.current = isFin;
        return () => window.clearTimeout(timer);
      }
    }
    prevKarsaFinaleRef.current = isFin;
  }, [run?.characterId, run?.karsaIsInFinale]);

  const [karsaMaskTriggerFx, setKarsaMaskTriggerFx] = useState<{ sin: KarsaSinId; key: number } | null>(null);

  useEffect(() => {
    if (!karsaMaskTriggerFx) return;
    const timer = window.setTimeout(() => setKarsaMaskTriggerFx(null), 950);
    return () => window.clearTimeout(timer);
  }, [karsaMaskTriggerFx]);

  useEffect(() => {
    if (!run) return;
    if (prevSenjaRunSeedRef.current !== run.seed) {
      prevSenjaRunSeedRef.current = run.seed;
      prevSenjaFlashSeqRef.current = run.senjaLastCaptureFlashSeq ?? 0;
      prevSenjaCutsceneSeqRef.current = run.senjaNostalgiaCutsceneSeq ?? 0;
      return;
    }
    const flashSeq = run.senjaLastCaptureFlashSeq ?? 0;
    if (flashSeq > prevSenjaFlashSeqRef.current) {
      prevSenjaFlashSeqRef.current = flashSeq;
      setShowSenjaFlash(true);
      const timer = window.setTimeout(() => setShowSenjaFlash(false), 360);
      return () => window.clearTimeout(timer);
    }
  }, [run?.seed, run?.senjaLastCaptureFlashSeq]);

  useEffect(() => {
    if (!run) return;
    const cutSeq = run.senjaNostalgiaCutsceneSeq ?? 0;
    if (cutSeq > prevSenjaCutsceneSeqRef.current) {
      prevSenjaCutsceneSeqRef.current = cutSeq;
      setSelectedCardId(null);
      setSelectedCardIndex(null);
      setHoveredCardId(null);
      setHoveredCardIndex(null);
      setIsRestSelected(false);
      setShowSenjaRewindCutscene(true);
      const timer = window.setTimeout(() => setShowSenjaRewindCutscene(false), 2600);
      return () => window.clearTimeout(timer);
    }
  }, [run?.senjaNostalgiaCutsceneSeq]);

  // Auto-dismiss interlude toast banner after 3.5 seconds
  useEffect(() => {
    if (!interludeMessage) return;
    const timer = setTimeout(() => {
      setInterludeMessage(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, [interludeMessage]);

  const stateRef = useRef({ run, selectedCardId, selectedCardIndex, isRestSelected, isSidebarOpen, isDeckOpen, isLogOpen, isTargetModalOpen, turnInTaskTarget });
  useEffect(() => {
    stateRef.current = { run, selectedCardId, selectedCardIndex, isRestSelected, isSidebarOpen, isDeckOpen, isLogOpen, isTargetModalOpen, turnInTaskTarget };
  });

  const selectedTaskId = run?.selectedTaskId ?? null;
  const rasheedExtraBurden = Boolean(run && run.characterId === 'CHR-10' && !run.isAiCatastrophicCrash)
    ? Math.floor((run?.aiDriftRisk ?? 0) / 25)
    : 0;
  const mentalBurden = run ? calcMentalBurden(run.activeTasks, run.activeConditions, run.pinnedTaskIds, run.characterId === 'CHR-10' ? run.aiSlotTaskId : null, rasheedExtraBurden) : 0;
  const minActiveTaskRemaining = run
    ? run.activeTasks.filter((t) => t.status === 'ACTIVE').reduce((min, t) => Math.min(min, getTaskEffectiveRemainingBabak(t, run.cycle, run.phase)), Infinity)
    : Infinity;
  const tension = run
    ? calcTensionMetrics(run.stats.stress, mentalBurden, minActiveTaskRemaining)
    : { tensionIndex: 0, dimOpacity: 0, vignetteSpread: 60, vignetteOpacity: 0, heartbeatIntervalMs: 1150 };

  const isApathyCritical = Boolean(run && run.stats.joy === 0 && run.apathyStreak >= 3);
  const isBurnoutCritical = Boolean(run && run.stats.stress >= 10 && run.burnoutStreak >= 2);
  const isCriticalDanger = isApathyCritical || isBurnoutCritical;

  const hasTa = Boolean(run?.activeTasks?.some((t) => t.scale === 'Tugas Akhir'));
  const isStudyPrevAction = Boolean(run && checkIsPreviousActionStudy(run));
  const activeDeskTasks = useMemo(() => {
    if (!run) return [];
    return (run.pinnedTaskIds ?? [])
      .map((pid) => run.activeTasks.find((t) => t.id === pid && t.status === 'ACTIVE'))
      .filter((t): t is TaskRunState => Boolean(t));
  }, [run?.pinnedTaskIds, run?.activeTasks]);
  const hasAnyLowProgressTask = Boolean(
    activeDeskTasks.some((t) => t.targetProgress > 0 && t.progress / t.targetProgress < 0.25)
  );
  const hasPlayableCard = useMemo(() => {
    if (!run?.hand) return false;
    const allTek = teknikJson as TechniqueData[];
    const allowed = isTutorialMode ? 'TEK_01' : null;
    const isCourtOrFinale =
      Boolean(run.karsaIsInFinale) ||
      Boolean(run.isTheCourt || (run.courtCards && run.courtCards.length > 0));
    const selectedTask =
      (run.selectedTaskId && (run.pinnedTaskIds ?? []).includes(run.selectedTaskId)
        ? run.activeTasks.find((t) => t.id === run.selectedTaskId && t.status === 'ACTIVE')
        : undefined) ?? activeDeskTasks[0];
    return run.hand.some((id, idx) => {
      const c = allTek.find((t) => t.id === id) ?? getFallacyCard(id) ?? getClosingPhaseCard(id);
      const isFree =
        (id === 'TEK_32' && isStudyPrevAction) ||
        (id === 'TEK_31' && hasAnyLowProgressTask) ||
        (run.characterId === 'CHR-09' && id === 'TEK_38') ||
        id === 'TEK_36';
      const targetCourseUnderstanding = selectedTask ? (run.courseUnderstanding[selectedTask.course] ?? 0) : undefined;
      const cardContext = {
        targetTaskScale: selectedTask?.scale,
        targetCourseUnderstanding,
        targetCourseName: selectedTask?.course,
        hasNoDeskTask: !isCourtOrFinale && activeDeskTasks.length === 0 && id !== 'TEK_38',
      };
      const karsaMaskOverride =
        run.characterId === 'CHR-15' && !run.karsaIsInFinale
          ? (run.karsaHandMasks?.[idx] ?? null)
          : null;
      const effE = c ? calcEffectiveCardEnergy(c, run, selectedTask?.id ?? null, isFree, karsaMaskOverride) : undefined;
      return c ? isTechniquePlayable(c, run.stats.energy, run.phase, hasTa, allowed, run.characterId, isFree, effE, cardContext) : false;
    });
  }, [run, hasTa, isTutorialMode, isStudyPrevAction, hasAnyLowProgressTask, activeDeskTasks]);

  useEffect(() => {
    setSelectedCardId(null);
    setSelectedCardIndex(null);
    setHoveredCardId(null);
    setHoveredCardIndex(null);
    setIsRestSelected(false);
    setIsRestHovered(false);
  }, [run?.phase, run?.cycle]);

  // Detect splash progress gains on tasks sitting inside the Task Drawer (not on the desk)
  useEffect(() => {
    if (!run) return;
    const curMap = new Map<TaskId, number>();
    for (const t of run.activeTasks) {
      curMap.set(t.id, t.progress);
    }
    const prev = prevDrawerTasksRef.current;
    if (!prev || prev.seed !== run.seed) {
      prevDrawerTasksRef.current = { seed: run.seed, progressById: curMap };
      setDrawerSplashItems([]);
      return;
    }
    const deskSet = new Set<TaskId>([
      ...(run.pinnedTaskIds ?? []),
      ...(run.aiSlotTaskId ? [run.aiSlotTaskId] : []),
    ]);
    const splashedDrawer: DrawerSplashItem[] = [];
    for (const t of run.activeTasks) {
      if (t.status !== 'ACTIVE' || t.isCourseStudyTask || deskSet.has(t.id)) continue;
      const prevProg = prev.progressById.get(t.id);
      if (prevProg !== undefined && t.progress > prevProg) {
        splashedDrawer.push({
          taskId: t.id,
          name: t.name,
          course: t.course,
          scale: t.scale,
          prevProgress: prevProg,
          newProgress: t.progress,
          targetProgress: t.targetProgress,
        });
      }
    }
    prevDrawerTasksRef.current = { seed: run.seed, progressById: curMap };
    if (splashedDrawer.length > 0) {
      setDrawerSplashItems(splashedDrawer);
    }
  }, [run?.seed, run?.activeTasks, run?.pinnedTaskIds, run?.aiSlotTaskId]);

  const draftTriggeredCycleRef = useRef<number | null>(null);
  useEffect(() => {
    if (!run || run.endgamePhase?.isActive) return;
    if (run.isExpoMode) {
      if (run.expoPendingDraftOptions && run.expoPendingDraftOptions.length > 0 && !isDraftOpen) {
        setDraftOpen(true);
      }
      return;
    }
    if (run.cycle % 2 === 0 && run.lastDraftCycle !== run.cycle && draftTriggeredCycleRef.current !== run.cycle && !isDraftOpen) {
      draftTriggeredCycleRef.current = run.cycle;
      setDraftOpen(true);
    }
  }, [run?.cycle, run?.lastDraftCycle, run?.endgamePhase?.isActive, run?.isExpoMode, run?.expoPendingDraftOptions, isDraftOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'i' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        setAboutOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Audio Tension: Dynamic Heartbeat driven by cumulative tension
  useEffect(() => {
    if (!run || tension.tensionIndex < 0.25 || isPauseOpen) return;
    soundManager.playHeartbeat();
    const interval = setInterval(() => {
      soundManager.playHeartbeat();
    }, tension.heartbeatIntervalMs);
    return () => clearInterval(interval);
  }, [tension.tensionIndex, tension.heartbeatIntervalMs, isPauseOpen, run]);

  // Auto-heal duplicate cards in hand or deck desync (instant fix for active runs)
  useEffect(() => {
    if (!run || run.characterId === 'CHR-09') return;
    const isHandDuplicated = new Set(run.hand).size < run.hand.length;
    const isDeckDuplicated = new Set(run.deck).size < run.deck.length;
    if (isHandDuplicated || isDeckDuplicated) {
      const sanitized = sanitizeDeckPiles(
        run.deck,
        run.hand,
        run.drawPile,
        run.discardPile,
        run.exhaustPile,
        run.characterId,
        false
      );
      useGameStore.setState((s) => {
        if (!s.currentRun) return s;
        return {
          currentRun: {
            ...s.currentRun,
            deck: sanitized.deck,
            hand: sanitized.hand,
            drawPile: sanitized.drawPile,
            discardPile: sanitized.discardPile,
          },
        };
      });
    }
  }, [run?.hand, run?.deck, run?.characterId]);

  useEffect(() => {
    const handleBlur = () => setHoveredCardId(null);
    const handleDocMouseLeave = (e: MouseEvent) => {
      if (!e.relatedTarget && !(e as { toElement?: Element }).toElement) setHoveredCardId(null);
    };
    window.addEventListener('blur', handleBlur);
    document.addEventListener('mouseleave', handleDocMouseLeave);
    return () => {
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('mouseleave', handleDocMouseLeave);
    };
  }, []);

  const targetTask = (selectedTaskId && run && (run.pinnedTaskIds ?? []).includes(selectedTaskId))
    ? run.activeTasks.find((t) => t.id === selectedTaskId && t.status === 'ACTIVE')
    : activeDeskTasks[0];
  const isTargetTaskLowProgress = Boolean(targetTask && targetTask.targetProgress > 0 && targetTask.progress / targetTask.targetProgress < 0.25);
  const isTek31Free = targetTask ? isTargetTaskLowProgress : hasAnyLowProgressTask;
  const chapter = run ? getChapter(run.cycle) : 1;
  const selectedCard = (teknikJson as TechniqueData[]).find((t) => t.id === selectedCardId) ?? getFallacyCard(selectedCardId) ?? getClosingPhaseCard(selectedCardId) ?? getSenjaNegativeThoughtCard(selectedCardId) ?? null;
  const isOverlayOpen = Boolean(
    isSidebarOpen || isPauseOpen || isDraftOpen || isThinningOpen ||
    isDeckOpen || isLogOpen || isTargetModalOpen || turnInTaskTarget ||
    senjaAlbumModalMode !== null || showSenjaRewindCutscene ||
    run?.lectureActive || run?.pendingEventId || run?.pendingPinSwapTaskId ||
    run?.pendingTaskArrival || run?.pendingOptionalTaskOffer || run?.pendingCompetitionContinue ||
    run?.pendingEndgameChoice || run?.modalQueue?.includes('KARSA_FINALE')
  );
  useEffect(() => { if (isOverlayOpen) setHoveredCardId(null); }, [isOverlayOpen]);
  const validHoveredCardId = !isOverlayOpen && hoveredCardId && run?.hand.includes(hoveredCardId) ? hoveredCardId : null;
  const validSelectedCardId = !isOverlayOpen && selectedCardId && run?.hand.includes(selectedCardId) ? selectedCardId : null;
  const inspectedCardId = validHoveredCardId ?? validSelectedCardId ?? (isTutorialMode && !isOverlayOpen ? 'TEK_01' : null);
  const inspectedCard = (teknikJson as TechniqueData[]).find((t) => t.id === inspectedCardId) ?? getFallacyCard(inspectedCardId) ?? getClosingPhaseCard(inspectedCardId) ?? getSenjaNegativeThoughtCard(inspectedCardId) ?? null;

  const handleSelectTask = useCallback((id: TaskId) => {
    soundManager.playSfx('click');
    setSelectedTaskIdStore(id);
    setTargetModalOpen(false);
    if (pendingCardIdToPlay) {
      setSelectedCardId(pendingCardIdToPlay);
      setPendingCardIdToPlay(null);
    }
  }, [setSelectedTaskIdStore, pendingCardIdToPlay]);

  const handleOpenSidebar = useCallback(() => { setHoveredCardId(null); setSidebarOpen(true); }, []);
  const handleOpenPause = useCallback(() => { setHoveredCardId(null); setPauseOpen(true); }, []);
  const handleTurnInClick = useCallback((task: TaskRunState) => { setHoveredCardId(null); setTurnInTaskTarget(task); }, []);
  const handleOpenDeck = useCallback(() => { setHoveredCardId(null); setDeckInitialTab('ALL'); setDeckOpen(true); }, []);
  const handleOpenLog = useCallback(() => { setHoveredCardId(null); setLogOpen(true); }, []);
  const handleOpenHelp = useCallback(() => { setHoveredCardId(null); soundManager.playCue('open'); setHelpInitialChapter('basics'); setHelpGuideOpen(true); }, []);

  const handleCloseDraft = useCallback(() => {
    setDraftOpen(false);
    const cur = useGameStore.getState().currentRun;
    if (cur && !cur.endgamePhase?.isActive && [4, 8, 12].includes(cur.cycle) && !cur.thinningUsed) {
      setTimeout(() => setThinningOpen(true), 200);
    }
  }, []);

  const handleCardPlayInitiate = useCallback((id: TechniqueId, handIndex?: number) => {
    if (!run) return;
    const rawCard =
      (teknikJson as TechniqueData[]).find((t) => t.id === id) ??
      getFallacyCard(id) ??
      getClosingPhaseCard(id) ??
      getSenjaNegativeThoughtCard(id);
    if (!rawCard || isFallacyCard(id) || isSenjaNegativeThoughtCard(id) || rawCard.isPlayable === false) {
      soundManager.playCue('close');
      return;
    }
    const isTargetless =
      id === 'TEK_36' ||
      id === 'TEK_37' ||
      id === 'TEK_38' ||
      id === 'TEK_59' ||
      id === 'TEK_60' ||
      (run.characterId === 'CHR-15' && Boolean(run.karsaIsInFinale)) ||
      Boolean(run.isTheCourt || (run.courtCards && run.courtCards.length > 0));

    let sTaskId = useGameStore.getState().currentRun?.selectedTaskId ?? null;
    const isTaskOnDesk = Boolean(
      sTaskId &&
      (run.pinnedTaskIds ?? []).includes(sTaskId) &&
      run.activeTasks.some((t) => t.id === sTaskId && t.status === 'ACTIVE')
    );
    if (!isTaskOnDesk) {
      const activePinned = (run.pinnedTaskIds ?? [])
        .map((pId) => run.activeTasks.find((t) => t.id === pId && t.status === 'ACTIVE'))
        .filter((t): t is TaskRunState => Boolean(t))
        .sort((a, b) => getTaskEffectiveRemainingBabak(a, run.cycle, run.phase) - getTaskEffectiveRemainingBabak(b, run.cycle, run.phase));
      sTaskId = activePinned[0]?.id ?? null;
      if (sTaskId) setSelectedTaskIdStore(sTaskId);
    }

    if (!isTargetless && !sTaskId) {
      soundManager.playCue('warning');
      setInterludeMessage(t('docket.emptyDeskPlayWarn', undefined, locale));
      return;
    }

    const deskTarget = sTaskId ? run.activeTasks.find((t) => t.id === sTaskId && t.status === 'ACTIVE') : undefined;
    const isSenjaTitled =
      run.characterId === 'CHR-14' &&
      (run.senjaRuminationTurnsLeft ?? 0) === 0 &&
      (run.senjaTitledFlatOnlyTurns ?? 0) > 0;
    const isFree =
      (!isSenjaTitled && id === 'TEK_32' && isStudyPrevAction) ||
      (!isSenjaTitled && id === 'TEK_31' && isTek31Free) ||
      (run.characterId === 'CHR-09' && id === 'TEK_38') ||
      id === 'TEK_36';
    const karsaMask =
      run.characterId === 'CHR-15' && !run.karsaIsInFinale && handIndex !== undefined
        ? (run.karsaHandMasks?.[handIndex] ?? null)
        : null;
    const effE = calcEffectiveCardEnergy(rawCard, run, deskTarget?.id ?? null, isFree, karsaMask);
    const playable = isTechniquePlayable(
      rawCard,
      run.stats.energy,
      run.phase,
      hasTa,
      isTutorialMode ? (selectedCardId === 'TEK_01' ? null : 'TEK_01') : undefined,
      run.characterId,
      isFree,
      effE,
      {
        targetTaskScale: deskTarget?.scale,
        targetCourseUnderstanding: deskTarget ? (run.courseUnderstanding[deskTarget.course] ?? 0) : undefined,
        targetCourseName: deskTarget?.course,
        hasNoDeskTask: !isTargetless && !deskTarget,
      }
    );
    if (!playable) {
      soundManager.playCue('close');
      return;
    }

    soundManager.playSfx('card');
    setSelectedCardId(id);
    setSelectedCardIndex(handIndex ?? null);
    setHoveredCardId(null);
    setHoveredCardIndex(null);
    setIsRestSelected(false);
  }, [run, locale, setSelectedTaskIdStore, isStudyPrevAction, isTek31Free, hasTa, isTutorialMode, selectedCardId]);

  const handleCancelCard = useCallback(() => {
    if (isTutorialMode) return;
    soundManager.playCue('cancel');
    setSelectedCardId(null);
    setSelectedCardIndex(null);
    setHoveredCardId(null);
    setHoveredCardIndex(null);
  }, [isTutorialMode]);

  const handleReroll = useCallback(() => {
    if ((stateRef.current.run?.rerollsLeft ?? 0) > 0) {
      soundManager.playCue('retry');
      setSelectedCardId(null);
      setSelectedCardIndex(null);
      setHoveredCardId(null);
      setHoveredCardIndex(null);
      rerollHand();
    }
  }, [rerollHand]);

  const handleCancelSelection = useCallback(() => {
    soundManager.playCue('cancel');
    setSelectedCardId(null);
    setSelectedCardIndex(null);
    setHoveredCardId(null);
    setHoveredCardIndex(null);
    setIsRestSelected(false);
  }, []);

  const handleToggleRest = useCallback(() => {
    soundManager.playCue('select');
    setIsRestSelected((prev) => !prev);
    setSelectedCardId(null);
    setSelectedCardIndex(null);
    setHoveredCardId(null);
    setHoveredCardIndex(null);
  }, []);

  const isSenjaTitledActive =
    run?.characterId === 'CHR-14' &&
    (run?.senjaRuminationTurnsLeft ?? 0) === 0 &&
    (run?.senjaTitledFlatOnlyTurns ?? 0) > 0;

  // Live Consequence Preview (responds to both Selected Card on table AND Hovered Card in hand)
  const activePreviewCard = useMemo(() => {
    if (selectedCard) return selectedCard;
    if (validHoveredCardId && inspectedCard && !isFallacyCard(inspectedCard.id) && !isSenjaNegativeThoughtCard(inspectedCard.id) && inspectedCard.isPlayable !== false) {
      return inspectedCard;
    }
    return null;
  }, [selectedCard, validHoveredCardId, inspectedCard]);

  const activePreviewIndex = selectedCard ? selectedCardIndex : hoveredCardIndex;

  const previewKarsaMaskOverride =
    run?.characterId === 'CHR-15' && !run?.karsaIsInFinale && activePreviewIndex !== null && activePreviewIndex !== undefined
      ? (run.karsaHandMasks?.[activePreviewIndex] ?? null)
      : null;

  const previewTaskDeltas = useMemo(() => {
    if (!activePreviewCard || !run || (run.characterId === 'CHR-15' && run.karsaIsInFinale) || !targetTask) {
      return { understanding: undefined, progress: undefined };
    }
    const isFree = (!isSenjaTitledActive && activePreviewCard.id === 'TEK_32' && isStudyPrevAction) ||
      (!isSenjaTitledActive && activePreviewCard.id === 'TEK_31' && isTek31Free) ||
      (run.characterId === 'CHR-09' && activePreviewCard.id === 'TEK_38') ||
      activePreviewCard.id === 'TEK_36';
    const effective = calcEffectiveCardStats(activePreviewCard, run, targetTask.id, isFree, previewKarsaMaskOverride, activePreviewIndex ?? undefined);
    return {
      understanding: effective.understanding > 0 ? effective.understanding : undefined,
      progress: effective.progress > 0 ? effective.progress : undefined,
    };
  }, [activePreviewCard, run, targetTask, isStudyPrevAction, isTek31Free, isSenjaTitledActive, previewKarsaMaskOverride, activePreviewIndex]);

  const previewDeltas = useMemo(() => {
    if (activePreviewCard) {
      if (activePreviewCard.id === 'TEK_38') return undefined;
      if (run) {
        const isFreeCard =
          (!isSenjaTitledActive && activePreviewCard.id === 'TEK_32' && isStudyPrevAction) ||
          (!isSenjaTitledActive && activePreviewCard.id === 'TEK_31' && isTek31Free) ||
          (run.characterId === 'CHR-09' && activePreviewCard.id === 'TEK_38') ||
          activePreviewCard.id === 'TEK_36';
        const effective = calcEffectiveCardStats(activePreviewCard, run, targetTask?.id ?? null, isFreeCard, previewKarsaMaskOverride, activePreviewIndex ?? undefined);
        return {
          energy: effective.energy !== 0 ? effective.energy : undefined,
          joy: effective.joy !== 0 ? effective.joy : undefined,
          stress: effective.stress !== 0 ? effective.stress : undefined,
        };
      }
      return {
        energy: activePreviewCard.energy !== 0 ? activePreviewCard.energy : undefined,
        joy: activePreviewCard.joy !== 0 ? activePreviewCard.joy : undefined,
        stress: activePreviewCard.stress !== 0 ? activePreviewCard.stress : undefined,
      };
    }
    if ((isRestSelected || isRestHovered) && run) {
      let restEng = 3;
      if (run.activeConditions?.some((c) => c.key === 'buff_135_rule')) restEng = 6;
      else if (run.activeConditions?.some((c) => c.key === 'buff_time_blocking')) restEng = 2;
      return { energy: Math.min(restEng, 10 - run.stats.energy), stress: -2 };
    }
    return undefined;
  }, [activePreviewCard, isRestSelected, isRestHovered, run, targetTask, isStudyPrevAction, isTek31Free, isSenjaTitledActive, previewKarsaMaskOverride, activePreviewIndex]);

  const floatBatchSeqRef = useRef(0);
  const floatTimeoutsRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      floatTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
      floatTimeoutsRef.current = [];
    };
  }, []);

  const triggerFloatingNotification = useCallback((newItems: Omit<FloatingItem, 'id' | 'batchId'>[]) => {
    const immediate: Omit<FloatingItem, 'id' | 'batchId'>[] = [];
    const staggered: Omit<FloatingItem, 'id' | 'batchId'>[] = [];
    for (const item of newItems) {
      if (typeof item.staggerMs === 'number' && item.staggerMs > 0) staggered.push(item);
      else immediate.push(item);
    }

    if (immediate.length > 0) {
      floatBatchSeqRef.current += 1;
      const batchId = `b-${Date.now()}-${floatBatchSeqRef.current}`;
      const itemsWithId: FloatingItem[] = immediate.map((item, idx) => ({ ...item, id: `${batchId}-${idx}`, batchId }));
      setFloatingItems((prev) => [...prev, ...itemsWithId]);
    }

    for (const item of staggered) {
      const timerId = window.setTimeout(() => {
        floatBatchSeqRef.current += 1;
        const batchId = `b-${Date.now()}-${floatBatchSeqRef.current}`;
        setFloatingItems((prev) => [...prev, { ...item, id: `${batchId}-0`, batchId }]);
      }, item.staggerMs);
      floatTimeoutsRef.current.push(timerId);
    }
  }, []);

  // Track phase advancement and notify when phases are skipped (e.g. sleep, cards, or Sudoku repair)
  const prevRunSeedRef = useRef<number | null>(null);
  const prevPhaseTrackRef = useRef<{ cycle: number; phase: Phase } | null>(null);

  useEffect(() => {
    if (!run) return;
    const current = { cycle: run.cycle, phase: run.phase };

    // Reset reference if switching runs
    if (prevRunSeedRef.current !== run.seed) {
      prevRunSeedRef.current = run.seed;
      prevPhaseTrackRef.current = current;
      return;
    }

    if (prevPhaseTrackRef.current) {
      const skipped = getSkippedPhasesBetween(prevPhaseTrackRef.current, current);
      if (skipped.length > 0) {
        soundManager.playCue('warning');
        const notifItems: Omit<FloatingItem, 'id' | 'batchId'>[] = skipped.map((s) => ({
          text: `⏳ ${t('common.phase', undefined, locale)} ${tPhase(s.phase, locale)} (${t('common.cycle', { cycle: s.cycle }, locale)}) ${locale === 'id' ? 'Terlewati!' : 'Skipped!'}`,
          type: 'info',
        }));
        triggerFloatingNotification(notifItems);
      }
    }
    prevPhaseTrackRef.current = current;
  }, [run?.cycle, run?.phase, run?.seed, locale, triggerFloatingNotification]);

  // Consume pending floating alerts (Logical Fallacy deck inflow, pop-up choices, delayed phase payouts)
  useEffect(() => {
    const alerts = run?.pendingFloatingAlerts;
    if (alerts && alerts.length > 0) {
      triggerFloatingNotification(alerts);
      useGameStore.getState().clearPendingFloatingAlerts();
    }
  }, [run?.pendingFloatingAlerts, triggerFloatingNotification]);

  const triggerAiFloatingFeedback = useCallback(() => {
    const nextRun = useGameStore.getState().currentRun;
    if (nextRun?.characterId !== 'CHR-10') return;
    const aiLog = nextRun.actionHistory?.[0];
    if (!aiLog || !aiLog.title.includes('AI Co-Pilot')) return;
    const aiItems: Omit<FloatingItem, 'id'>[] = [];
    aiLog.deltaUnderstanding?.forEach((u) => {
      aiItems.push({ text: `🤖 ${locale === 'id' ? 'Riset AI' : 'AI Research'}: +${u.delta} ${t('common.understanding', undefined, locale)} (${tCourse(u.course, locale)})`, type: 'gain' });
    });
    aiLog.deltaProgress?.forEach((p) => {
      aiItems.push({ text: `🤖 AI Slot 2: +${p.delta} ${t('common.progress', undefined, locale)}`, type: 'progress' });
    });
    if (aiItems.length > 0) setTimeout(() => triggerFloatingNotification(aiItems), 350);
  }, [locale, triggerFloatingNotification]);

  // Lecture sequential transition handler (450ms interlude gap)
  const handleLectureWithInterlude = useCallback((attended: boolean) => {
    if (!run) return;
    const currentCourse = run.scheduledLectureCourse || 'Kuliah';
    const currentPhase = run.phase;

    // 1. Trigger exit animation on modal immediately
    setIsLectureTransitioning(true);

    // 2. Trigger floating notification if attended
    if (attended) {
      const bonusPemahaman = run.characterId === 'CHR-03' ? 25 : 20;
      triggerFloatingNotification([
        { text: `+${bonusPemahaman} ${t('common.understanding', undefined, locale)}`, type: 'gain' },
        { text: `-3 ${t('common.energy', undefined, locale)}`, type: 'loss' },
        { text: `+1 ${t('common.stress', undefined, locale)}`, type: 'stress' }
      ]);
      setInterludeMessage(locale === 'id'
        ? `✓ Sesi Kuliah ${currentCourse} (${currentPhase}) selesai dihadiri!`
        : `✓ Attended ${tCourse(currentCourse, locale)} (${tPhase(currentPhase, locale)})!`);
    } else {
      triggerFloatingNotification([{ text: `+1 ${locale === 'id' ? 'Bolos Kuliah' : 'Class Absence'}`, type: 'loss' }]);
      setInterludeMessage(locale === 'id'
        ? `Membolos sesi ${currentCourse} (${currentPhase}). Waktu babak ini bebas kamu pakai untuk beraktivitas di meja!`
        : `Skipped ${tCourse(currentCourse, locale)} (${tPhase(currentPhase, locale)}). You can now study freely at your desk!`);
    }

    // 3. Dispatch store action to record attendance & advance phase (only if attended)
    handleLecture(attended);

    // 4. Interlude desk pause (450ms) before allowing next sequential modal to mount
    setTimeout(() => {
      setIsLectureTransitioning(false);
      setTimeout(() => setInterludeMessage(null), 3000);
    }, 450);
  }, [run, locale, handleLecture, triggerFloatingNotification]);

  // Task arrival destination & feedback handler
  const handleAcceptArrivalTask = useCallback((pinToDesk = false) => {
    if (!run?.pendingTaskArrival) return;
    const taskName = run.pendingTaskArrival.name;
    const taskId = run.pendingTaskArrival.id;

    // 1. Terima tugas ke list aktif
    acceptArrivalTask();

    // 2. Jika pilih pasang di meja & slot meja tersedia
    if (pinToDesk) {
      const pinned = pinTask(taskId);
      if (pinned) {
        soundManager.playCue('snap');
        setSelectedTaskIdStore(taskId);
        setInterludeMessage(locale === 'id'
          ? `📌 Tugas '${taskName}' langsung dipasang di Meja Belajar!`
          : `📌 Task '${taskName}' pinned to your Study Desk!`);
      } else {
        soundManager.playCue('select');
        setInterludeMessage(locale === 'id'
          ? `📁 Meja penuh! Tugas '${taskName}' tersimpan di Laci Tugas.`
          : `📁 Desk full! Task '${taskName}' saved to Task Drawer.`);
      }
    } else {
      soundManager.playCue('select');
      setInterludeMessage(locale === 'id'
        ? `📁 Tugas '${taskName}' berhasil disimpan di Laci Tugas [TAB]!`
        : `📁 Task '${taskName}' safely stored in Task Drawer [TAB]!`);
    }

    setTimeout(() => {
      setInterludeMessage(null);
    }, 3000);
  }, [run, acceptArrivalTask, pinTask, setSelectedTaskIdStore]);

  const handleExecute = useCallback(() => {
    const s = stateRef.current;
    if (s.selectedCardId) {
      const card =
        (teknikJson as TechniqueData[]).find((t) => t.id === s.selectedCardId) ??
        getFallacyCard(s.selectedCardId) ??
        getClosingPhaseCard(s.selectedCardId);
      if (!card) return;
      soundManager.playCue('snap');

      if (s.selectedCardId === 'TEK_36') {
        executePlayCard(s.selectedCardId, s.run?.selectedTaskId ?? undefined, s.selectedCardIndex ?? undefined);
        const updatedRun = useGameStore.getState().currentRun;
        const outcome = updatedRun?.adaptOutcome;
        if (outcome) {
          const stressDiff = outcome.finalStress - outcome.initialStress;
          const items: Omit<FloatingItem, 'id'>[] = [
            stressDiff !== 0 ? { text: `${stressDiff > 0 ? '+' : ''}${stressDiff} Stres`, type: stressDiff < 0 ? 'gain' as const : 'stress' as const } : { text: '0 Stres (Tertahan)', type: 'gain' as const },
            outcome.energyGained > 0 && { text: `+${outcome.energyGained} Energi`, type: 'gain' as const },
            outcome.reserveGained > 0 && { text: `+${outcome.reserveGained} Cadangan`, type: 'gain' as const },
            outcome.joyGained > 0 && { text: `+${outcome.joyGained} Joy`, type: 'gain' as const },
            outcome.burdenAdded > 0 && { text: `+${outcome.burdenAdded} Beban`, type: 'loss' as const },
            outcome.subconsciousBuff && { text: '✨ Subconscious (+20%)', type: 'gain' as const },
            outcome.consciousBuff && { text: '💡 Conscious (+15%)', type: 'gain' as const },
          ].filter(Boolean) as Omit<FloatingItem, 'id'>[];

          if (items.length > 0) triggerFloatingNotification(items);
        }
        setSelectedCardId(null); setSelectedCardIndex(null); setHoveredCardId(null); setHoveredCardIndex(null);
        return;
      }

      if (s.selectedCardId === 'TEK_38') {
        executePlayCard(s.selectedCardId, s.run?.selectedTaskId ?? undefined, s.selectedCardIndex ?? undefined);
        const updatedRun = useGameStore.getState().currentRun;
        const outcome = updatedRun?.lastDevilOutcome;
        if (outcome) {
          if (outcome.isTheCourt) {
            const isCd = outcome.courtOutcome === 'CARPE_DIEM';
            const isJm = outcome.courtOutcome === 'JUDGEMENT';
            setInterludeMessage(
              isCd
                ? `⚖️ Putusan Sidang: CARPE DIEM (${outcome.multiplier ?? 2}×)! Berkah Akademik Bebas Beban Mental!`
                : isJm
                ? `⚖️ Putusan Sidang: JUDGEMENT (${outcome.multiplier ?? 2}×)! ${outcome.devilDesc ?? 'Hukuman Mahkamah Malam Ditetapkan!'}`
                : `⚖️ Putusan Sidang: ${outcome.devilDesc ?? 'Efek Netral'} (${outcome.multiplier ?? 1}×)`
            );
            const statItems: Omit<FloatingItem, 'id'>[] = [
              outcome.deltaStats.energy !== 0 && { text: `${outcome.deltaStats.energy > 0 ? '+' : ''}${outcome.deltaStats.energy} Energi`, type: outcome.deltaStats.energy > 0 ? 'gain' as const : 'loss' as const },
              outcome.deltaStats.joy !== 0 && { text: `${outcome.deltaStats.joy > 0 ? '+' : ''}${outcome.deltaStats.joy} Joy`, type: outcome.deltaStats.joy > 0 ? 'gain' as const : 'loss' as const },
              outcome.deltaStats.stress !== 0 && { text: `${outcome.deltaStats.stress > 0 ? '+' : ''}${outcome.deltaStats.stress} Stres`, type: 'stress' as const },
              (outcome.deltaUnderstanding ?? 0) !== 0 && { text: `${outcome.deltaUnderstanding! > 0 ? '+' : ''}${outcome.deltaUnderstanding} Pemahaman`, type: 'gain' as const },
              isCd && { text: '✨ Carpe Diem (Bebas Beban Mental)', type: 'gain' as const },
              isJm && { text: '⚠️ Judgement (Penalti Belajar)', type: 'loss' as const },
            ].filter(Boolean) as Omit<FloatingItem, 'id'>[];
            if (statItems.length > 0) triggerFloatingNotification(statItems);
          } else if (outcome.isDisguised) {
            setInterludeMessage(`🎭 Penyamaran Terbongkar: The Devil ternyata kartu '${outcome.originalTechniqueName}'! (Bebas Biaya Energi)`);
            const statItems: Omit<FloatingItem, 'id'>[] = [
              (outcome.deltaProgress ?? 0) > 0 && { text: `+${outcome.deltaProgress} Progres`, type: 'progress' as const },
              (outcome.deltaUnderstanding ?? 0) > 0 && { text: `+${outcome.deltaUnderstanding} Pemahaman`, type: 'gain' as const },
              outcome.deltaStats.energy !== 0 && { text: `${outcome.deltaStats.energy > 0 ? '+' : ''}${outcome.deltaStats.energy} Energi`, type: outcome.deltaStats.energy > 0 ? 'gain' as const : 'loss' as const },
              outcome.deltaStats.joy !== 0 && { text: `${outcome.deltaStats.joy > 0 ? '+' : ''}${outcome.deltaStats.joy} Joy`, type: outcome.deltaStats.joy > 0 ? 'gain' as const : 'loss' as const },
              outcome.deltaStats.stress !== 0 && { text: `${outcome.deltaStats.stress > 0 ? '+' : ''}${outcome.deltaStats.stress} Stres`, type: 'stress' as const },
            ].filter(Boolean) as Omit<FloatingItem, 'id'>[];
            if (statItems.length > 0) triggerFloatingNotification(statItems);
          } else {
            setInterludeMessage(`😈 The Devil Terbuka: ${outcome.devilDesc ?? 'Takdir Terbuka'}`);
            const statItems: Omit<FloatingItem, 'id'>[] = [
              outcome.deltaStats.energy !== 0 && { text: `${outcome.deltaStats.energy > 0 ? '+' : ''}${outcome.deltaStats.energy} Energi`, type: outcome.deltaStats.energy > 0 ? 'gain' as const : 'loss' as const },
              outcome.deltaStats.joy !== 0 && { text: `${outcome.deltaStats.joy > 0 ? '+' : ''}${outcome.deltaStats.joy} Joy`, type: outcome.deltaStats.joy > 0 ? 'gain' as const : 'loss' as const },
              outcome.deltaStats.stress !== 0 && { text: `${outcome.deltaStats.stress > 0 ? '+' : ''}${outcome.deltaStats.stress} Stres`, type: 'stress' as const },
              (outcome.deltaUnderstanding ?? 0) !== 0 && { text: `${outcome.deltaUnderstanding! > 0 ? '+' : ''}${outcome.deltaUnderstanding} Pemahaman`, type: 'gain' as const },
            ].filter(Boolean) as Omit<FloatingItem, 'id'>[];
            if (statItems.length > 0) triggerFloatingNotification(statItems);
          }

          setTimeout(() => {
            setInterludeMessage(null);
          }, 3500);
        }
        setSelectedCardId(null); setSelectedCardIndex(null); setHoveredCardId(null); setHoveredCardIndex(null);
        return;
      }

      const playedMask =
        s.run?.characterId === 'CHR-15' && !s.run.karsaIsInFinale && s.selectedCardIndex !== null
          ? (s.run.karsaHandMasks?.[s.selectedCardIndex] ?? null)
          : null;
      executePlayCard(s.selectedCardId, s.run?.selectedTaskId ?? undefined, s.selectedCardIndex ?? undefined);
      if (playedMask) {
        soundManager.playSfx('levelup');
        setKarsaMaskTriggerFx({ sin: playedMask, key: Date.now() });
      }
      const updatedRun = useGameStore.getState().currentRun;
      const cardLog = updatedRun?.actionHistory?.find((l) => l.type === 'CARD' && l.techniqueId === s.selectedCardId);
      if (cardLog) {
        const items: Omit<FloatingItem, 'id'>[] = [];
        cardLog.deltaProgress?.forEach((p) => {
          const suffix = (cardLog.deltaProgress?.length ?? 0) > 1 ? ` (${p.taskName.slice(0, 10)})` : '';
          items.push({ text: `+${p.delta} Progres${suffix}`, type: 'progress' as const });
        });
        cardLog.deltaUnderstanding?.forEach((u) => {
          items.push({ text: `${u.delta > 0 ? '+' : ''}${u.delta} Pemahaman`, type: 'gain' as const });
        });
        const ds = cardLog.deltaStats;
        if (ds?.energy && ds.energy !== 0) {
          items.push({
            text: `${ds.energy > 0 ? '+' : ''}${ds.energy} Energi`,
            type: ds.energy > 0 ? 'gain' as const : 'loss' as const,
          });
        }
        if (ds?.joy && ds.joy !== 0) {
          items.push({
            text: `${ds.joy > 0 ? '+' : ''}${ds.joy} Joy`,
            type: ds.joy > 0 ? 'gain' as const : 'loss' as const,
          });
        }
        if (ds?.stress && ds.stress !== 0) {
          items.push({
            text: `${ds.stress > 0 ? '+' : ''}${ds.stress} Stres`,
            type: 'stress' as const,
          });
        }
        if (items.length > 0) triggerFloatingNotification(items);
      }
      triggerAiFloatingFeedback();
      setSelectedCardId(null); setSelectedCardIndex(null); setHoveredCardId(null); setHoveredCardIndex(null);
    } else if (s.isRestSelected) {
      soundManager.playCue('sleep');
      executeQuickRest();
      const updatedRun = useGameStore.getState().currentRun;
      const restLog = updatedRun?.actionHistory?.find((l) => l.type === 'REST');
      if (restLog) {
        const items: Omit<FloatingItem, 'id'>[] = [];
        const ds = restLog.deltaStats;
        if (ds?.energy && ds.energy !== 0) {
          items.push({ text: `${ds.energy > 0 ? '+' : ''}${ds.energy} Energi`, type: 'gain' });
        }
        if (ds?.stress && ds.stress !== 0) {
          items.push({ text: `${ds.stress > 0 ? '+' : ''}${ds.stress} Stres`, type: ds.stress < 0 ? 'gain' : 'stress' });
        }
        if (ds?.joy && ds.joy !== 0) {
          items.push({ text: `${ds.joy > 0 ? '+' : ''}${ds.joy} Joy`, type: ds.joy > 0 ? 'gain' : 'loss' });
        }
        if (items.length > 0) triggerFloatingNotification(items);
      }
      triggerAiFloatingFeedback();
      setIsRestSelected(false); setSelectedCardIndex(null); setHoveredCardId(null); setHoveredCardIndex(null);
    } else {
      if (hasPlayableCard || !isTutorialMode) return;
      soundManager.playCue('select');
      advancePhase();
      triggerAiFloatingFeedback();
      setSelectedCardId(null); setSelectedCardIndex(null); setHoveredCardId(null); setHoveredCardIndex(null);
    }
  }, [advancePhase, executePlayCard, executeQuickRest, hasPlayableCard, isTutorialMode, triggerAiFloatingFeedback]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture keys if user is typing in an input/textarea
      const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (targetTag === 'input' || targetTag === 'textarea') return;

      if (isTutorialMode) return;

      const keys = useSettingsStore.getState().keyBindings;
      const lowerKey = e.key.toLowerCase();

      // Helper matcher
      const matchKey = (bound: string) => {
        if (!bound) return false;
        if (bound.toLowerCase() === lowerKey) return true;
        if (bound.toLowerCase() === e.code.toLowerCase()) return true;
        return false;
      };

      if (matchKey(keys.openDossier) || e.key === 'Tab' || e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setSidebarOpen((v) => !v);
        return;
      }

      if (matchKey(keys.cancelOrPause) || e.key === 'Escape') {
        e.preventDefault();
        if (drawerSplashItems.length > 0) {
          setDrawerSplashItems([]);
          return;
        }
        const s = stateRef.current;
        if (s.run?.lastRestResult) { useGameStore.getState().clearLastRestResult(); return; }
        if (s.selectedCardId !== null || s.isRestSelected) {
          soundManager.playSfx('click');
          setSelectedCardId(null); setSelectedCardIndex(null); setHoveredCardId(null); setHoveredCardIndex(null); setIsRestSelected(false);
          return;
        }
        if (hoveredCardId !== null) { setHoveredCardId(null); setHoveredCardIndex(null); return; }
        if (s.isSidebarOpen) return setSidebarOpen(false);
        if (s.isDeckOpen) return setDeckOpen(false);
        if (s.isLogOpen) return setLogOpen(false);
        if (s.isTargetModalOpen) { setTargetModalOpen(false); setPendingCardIdToPlay(null); return; }
        if (s.turnInTaskTarget !== null) return setTurnInTaskTarget(null);
        setPauseOpen((v) => !v);
        return;
      }

      // Shortcut: Pilih Kartu Tangan (1..5)
      if (matchKey(keys.selectCard1) || e.key === '1') {
        e.preventDefault();
        const currentHand = stateRef.current.run?.hand ?? [];
        if (currentHand[0]) handleCardPlayInitiate(currentHand[0], 0);
        return;
      }
      if (matchKey(keys.selectCard2) || e.key === '2') {
        e.preventDefault();
        const currentHand = stateRef.current.run?.hand ?? [];
        if (currentHand[1]) handleCardPlayInitiate(currentHand[1], 1);
        return;
      }
      if (matchKey(keys.selectCard3) || e.key === '3') {
        e.preventDefault();
        const currentHand = stateRef.current.run?.hand ?? [];
        if (currentHand[2]) handleCardPlayInitiate(currentHand[2], 2);
        return;
      }
      if (e.key === '4') {
        e.preventDefault();
        const currentHand = stateRef.current.run?.hand ?? [];
        if (currentHand[3]) handleCardPlayInitiate(currentHand[3], 3);
        return;
      }
      if (e.key === '5') {
        e.preventDefault();
        const currentHand = stateRef.current.run?.hand ?? [];
        if (currentHand[4]) handleCardPlayInitiate(currentHand[4], 4);
        return;
      }

      // Shortcut: Putar Fokus Tugas di Meja Belajar (Q)
      if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        const curRun = stateRef.current.run;
        if (!curRun || curRun.characterId === 'CHR-10' || (curRun.characterId === 'CHR-15' && curRun.karsaIsInFinale)) return;
        const pins = (curRun.pinnedTaskIds ?? []).filter((pid) =>
          curRun.activeTasks.some((t) => t.id === pid && t.status === 'ACTIVE')
        );
        if (pins.length > 1) {
          const curIdx = curRun.selectedTaskId ? pins.indexOf(curRun.selectedTaskId) : -1;
          const nextId = pins[(curIdx + 1) % pins.length];
          soundManager.playCue('select');
          setSelectedTaskIdStore(nextId);
        }
        return;
      }

      // Shortcut: Eksekusi Aksi (Enter / Spasi jika aksi terpilih)
      if (matchKey(keys.executeAction) || e.key === 'Enter') {
        e.preventDefault();
        handleExecute();
        return;
      }

      // Shortcut: Cari Ide Lain / Reroll (R)
      if (matchKey(keys.rerollHand) || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReroll();
        return;
      }

      // Shortcut: Rehat Sejenak (E)
      if (matchKey(keys.toggleRest) || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        handleToggleRest();
        return;
      }

      if (matchKey(keys.openDeck) || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setDeckInitialTab('ALL');
        setDeckOpen((v) => !v);
        return;
      }

      if (!stateRef.current.run?.isExpoMode && (matchKey(keys.openLog) || e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        setLogOpen((v) => !v);
        return;
      }

      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setHelpGuideOpen((v) => !v);
        return;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTutorialMode, handleCardPlayInitiate, handleExecute, handleReroll, handleToggleRest, hoveredCardId]);

  const isCourtActive = Boolean(
    run?.characterId === 'CHR-09' && (run.isTheCourt || (run.courtCards && run.courtCards.length > 0) || run.activeConditions?.some((c) => c.key === 'the_court'))
  );
  const isPiaLabActive = Boolean(run?.characterId === 'CHR-12' && run?.modalQueue?.includes('PIA_REAGENT'));

  const tabletopSrc = useMemo(() => {
    if (isPiaLabActive) return '/assets/bg/tabletop_pia_lab.webp';
    if (run?.characterId === 'CHR-15' && run.karsaIsInFinale) return '/assets/bg/tabletop_karsa_finale.webp';
    if (run?.characterId === 'CHR-09' && (run.isTheCourt || (run.courtCards && run.courtCards.length > 0))) return '/assets/bg/tabletop_rendra_the_court.webp';
    if (run?.characterId === 'CHR-08' && run.isCodeBlue) return '/assets/bg/tabletop_mahika_code_blue.webp';
    if (run?.characterId === 'CHR-11' && run.isStudioCharrette) return '/assets/bg/tabletop_nindya_studio.webp';
    return '/assets/bg/tabletop_game.webp';
  }, [isPiaLabActive, run?.characterId, run?.karsaIsInFinale, run?.isTheCourt, run?.courtCards, run?.isCodeBlue, run?.isStudioCharrette]);

  const phaseWatermarkText = useMemo(() => {
    if (!run) return '';
    if (isPiaLabActive) return locale === 'zh' ? '实验室' : locale === 'ja' ? '研究室' : locale === 'es-MX' ? 'LABORATORIO' : locale === 'id' ? 'LABORATORIUM' : 'LABORATORY';
    if (run.characterId === 'CHR-15' && run.karsaIsInFinale) return 'FINALE PERFORMANCE';
    if (isCourtActive) return run.courtVariant ? run.courtVariant.replace(/_/g, ' ').toUpperCase() : 'THE COURT';
    if (run.characterId === 'CHR-08' && (run.isCodeBlue || run.activeConditions?.some((c) => c.key === 'code_blue'))) return 'CODE BLUE';
    if (run.characterId === 'CHR-11' && (run.isStudioCharrette || run.activeConditions?.some((c) => c.key === 'studio_charrette'))) return 'STUDIO CHARRETTE';
    return tPhase(run.phase, locale).toUpperCase();
  }, [run, isCourtActive, isPiaLabActive, locale]);

  if (!run) return null;

  return (
    <div className="relative w-full h-full flex flex-col justify-between p-6 bg-[var(--color-blue-abyss)] overflow-hidden select-none">
      {/* 0. Layer Latar: CrystalBackdrop dengan tabletop dinamis sesuai kondisi darurat karakter */}
      <CrystalBackdrop src={tabletopSrc} />

      {/* 0.1 Dynamic Background Dimming (Latar meja belajar menggelap proporsional terhadap tensi) */}
      {tension.dimOpacity > 0 && (
        <div
          className="absolute inset-0 pointer-events-none z-[1] bg-[#1A0F0A] transition-opacity duration-700 ease-out"
          style={{ opacity: tension.dimOpacity }}
        />
      )}

      {/* 0.2 Cumulative Flat Caution Tension Border (Notebook Warning Frame) */}
      {tension.vignetteOpacity > 0 && !isCriticalDanger && (
        <div
          className="absolute inset-0 pointer-events-none z-10 border-[5px] border-[#D97706] transition-opacity duration-500 ease-out"
          style={{ opacity: Math.min(0.85, tension.vignetteOpacity) }}
        >
          <span className="absolute top-0 left-0 w-7 h-7 border-t-[6px] border-l-[6px] border-[#991B1B]" />
          <span className="absolute top-0 right-0 w-7 h-7 border-t-[6px] border-r-[6px] border-[#991B1B]" />
          <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[6px] border-l-[6px] border-[#991B1B]" />
          <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[6px] border-r-[6px] border-[#991B1B]" />
        </div>
      )}

      {/* 0.3 Tier 3 Imminent Game Over Police-Line Hazard Frame (0% blur/glow, flat stripes) */}
      {isCriticalDanger && (
        <div className="absolute inset-0 pointer-events-none z-10 animate-pulse" style={{ animationDuration: '1.1s' }}>
          <div className="absolute top-0 left-0 right-0 h-2.5 hazard-police-stripe border-b-2 border-[#7F1D1D]" />
          <div className="absolute bottom-0 left-0 right-0 h-2.5 hazard-police-stripe border-t-2 border-[#7F1D1D]" />
          <div className="absolute top-2.5 bottom-2.5 left-0 w-2.5 hazard-police-stripe border-r-2 border-[#7F1D1D]" />
          <div className="absolute top-2.5 bottom-2.5 right-0 w-2.5 hazard-police-stripe border-l-2 border-[#7F1D1D]" />
        </div>
      )}

      {/* 1. Watermark di Tengah Layar (Vertikal 3 Baris di Belakang Meja Belajar) */}
      <div id="tutorial-cycle-phase" className="absolute top-[30%] left-0 right-0 flex flex-col items-center justify-center pointer-events-none select-none z-0 leading-tight">
        <span className="text-4xl font-black text-white/30 tracking-[0.28em]">
          {isPiaLabActive ? (locale === 'zh' ? '实验阶段' : locale === 'ja' ? '実験フェーズ' : locale === 'es-MX' ? 'FASE EXPERIMENTAL' : locale === 'id' ? 'FASE EKSPERIMEN' : 'LAB EXPERIMENT') : `${t('common.cycle', { cycle: run.cycle }, locale).toUpperCase()}/${run.isExpoMode ? 2 : 16}`}
        </span>
        <span
          className={`${
            phaseWatermarkText.length > 10
              ? 'text-5xl sm:text-6xl md:text-7xl tracking-[0.16em]'
              : 'text-8xl tracking-[0.25em]'
          } font-black text-white/40 my-0.5 text-center px-4`}
        >
          {phaseWatermarkText}
        </span>
        <span className="text-3xl font-black text-white/30 tracking-[0.35em]">
          {run.endgamePhase?.isActive && run.endgamePhase.choiceMode === 'CONTINUE'
            ? t('endgameChoice.closingBanner', undefined, locale).toUpperCase()
            : t('common.chapter', { chapter }, locale).toUpperCase()}
        </span>
      </div>

      {/* 2. TopBar & Left Academic Docket (Fade to opacity-0 during Karsa Final Performance for clean stage) */}
      {(() => {
        const isKarsaFinaleStage = Boolean(run.characterId === 'CHR-15' && run.karsaIsInFinale);
        const academicTotal = (run.karsaFinalePoolProgress ?? 0) + (run.karsaFinalePoolUnderstanding ?? 0);
        const vitalityTotal = run.karsaFinalePoolVitality ?? 0;
        const academicPct = Math.min(100, Math.round((academicTotal / KARSA_FINALE_ACADEMIC_VISUAL_CAP) * 100));
        const vitalityPct = Math.min(100, Math.round((vitalityTotal / KARSA_FINALE_VITALITY_VISUAL_CAP) * 100));
        const activeSin = run.karsaActiveMask ?? null;
        const activeSinMeta = activeSin ? KARSA_SINS_META[activeSin] : null;
        const dominance = run.karsaFinaleDominance ?? 'id';
        const finaleActionNum = KARSA_FINALE_TURNS + 1 - Math.max(1, run.karsaFinaleTurnsLeft ?? 1);

        return (
          <>
            <GameplayTopBar
              run={run} targetTask={targetTask} chapter={chapter} mentalBurden={mentalBurden}
              isTutorialMode={isTutorialMode} isKarsaFinale={isKarsaFinaleStage} previewDeltas={previewDeltas} onSelectTaskId={handleSelectTask}
              onOpenSidebar={handleOpenSidebar} onOpenPause={handleOpenPause} onTurnInClick={handleTurnInClick}
            />

            <div className={`transition-opacity duration-300 ${isKarsaFinaleStage ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
              <PinnedTasksDocket
                run={run} isTutorialMode={isTutorialMode}
                previewUnderstandingDelta={previewTaskDeltas.understanding}
                previewProgressDelta={previewTaskDeltas.progress}
                previewCourseName={targetTask?.course}
                onSelectTaskId={handleSelectTask}
                onOpenSidebar={handleOpenSidebar} onTurnInClick={handleTurnInClick}
              />
            </div>

            {isKarsaFinaleStage && (
              <div className="absolute top-[11%] left-1/2 -translate-x-1/2 z-30 w-[92vw] max-w-[820px] pointer-events-none select-none">
                <div className="relative bg-[#190C08]/95 border-2 border-[#D97706] shadow-[0_8px_0_#0D0503] px-5 sm:px-7 py-4 sm:py-5 space-y-4">
                  {/* Sharp Theatrical Corner Brackets */}
                  <span className="absolute -top-1 -left-1 w-3.5 h-3.5 border-t-4 border-l-4 border-[#FDE68A]" />
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 border-t-4 border-r-4 border-[#FDE68A]" />
                  <span className="absolute -bottom-1 -left-1 w-3.5 h-3.5 border-b-4 border-l-4 border-[#FDE68A]" />
                  <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b-4 border-r-4 border-[#FDE68A]" />

                  <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#D97706]/40 pb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {activeSin && activeSinMeta && (
                        <div
                          className="w-12 h-12 sm:w-14 sm:h-14 border-2 flex items-center justify-center p-1 bg-[#29140E] shrink-0"
                          style={{ borderColor: activeSinMeta.borderHex }}
                        >
                          <img
                            src={KARSA_MASK_ICONS[activeSin]}
                            alt={activeSinMeta.label}
                            className="w-9 h-9 sm:w-11 sm:h-11 object-contain"
                            draggable={false}
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-base sm:text-xl font-black text-[#FAF6EE] tracking-wide uppercase truncate">
                          {t('karsa.finaleBanner', { turns: finaleActionNum }, locale)}
                          {activeSinMeta ? ` · ${activeSinMeta.label}` : ''}
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-[#FDE68A] tracking-wide">
                          {t(`karsa.sin_${activeSin ?? 'wrath'}_pos`, undefined, locale)}
                        </div>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-[#2C160E] border border-[#D97706] text-xs sm:text-sm font-black uppercase tracking-wider text-[#FDE68A] shrink-0">
                      {t(`karsa.dominance_${dominance}`, undefined, locale)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-black text-[#FAF6EE] tracking-wide">
                        <span>{t('karsa.finaleAcademicBarLabel', undefined, locale)}</span>
                        <span className={academicTotal > KARSA_FINALE_ACADEMIC_VISUAL_CAP ? 'text-[#FDE68A]' : 'text-[#6EE7B7]'}>
                          {academicTotal} / {KARSA_FINALE_ACADEMIC_VISUAL_CAP}
                          {academicTotal > KARSA_FINALE_ACADEMIC_VISUAL_CAP ? ' · OVERDRIVE!' : ''}
                        </span>
                      </div>
                      <div className="w-full h-4 sm:h-5 bg-[#2B1710] border-2 border-[#8C6D53] overflow-hidden">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${academicPct}%`,
                            backgroundColor: academicTotal > KARSA_FINALE_ACADEMIC_VISUAL_CAP ? '#D97706' : '#10B981',
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-black text-[#FAF6EE] tracking-wide">
                        <span>{t('karsa.finaleVitalityBarLabel', undefined, locale)}</span>
                        <span className={vitalityTotal > KARSA_FINALE_VITALITY_VISUAL_CAP ? 'text-[#FDE68A]' : 'text-[#7DD3FC]'}>
                          {vitalityTotal} / {KARSA_FINALE_VITALITY_VISUAL_CAP}
                          {vitalityTotal > KARSA_FINALE_VITALITY_VISUAL_CAP ? ' · OVERCHARGE!' : ''}
                        </span>
                      </div>
                      <div className="w-full h-4 sm:h-5 bg-[#2B1710] border-2 border-[#8C6D53] overflow-hidden">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${vitalityPct}%`,
                            backgroundColor: vitalityTotal > KARSA_FINALE_VITALITY_VISUAL_CAP ? '#D97706' : '#0EA5E9',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        );
      })()}

      {/* 3. Anna Reactive Companion Bubble & Seruni Right-Side Musical Staff / Senja Camera Tray */}
      {run.characterId === 'CHR-13' && !isPiaLabActive && (
        <div id="tutorial-seruni-tray" className="absolute right-6 top-[128px] z-40 pointer-events-none">
          <SeruniScoreTray run={run} />
        </div>
      )}
      {run.characterId === 'CHR-14' && !isPiaLabActive && (
        <div id="tutorial-senja-tray" className="absolute right-6 top-[128px] z-30">
          <SenjaCameraTray
            run={run}
            disabled={isOverlayOpen}
            onCapturePhoto={captureSenjaPhoto}
            onOpenAlbum={() => setSenjaAlbumModalMode('view')}
            onOpenNostalgia={() => setSenjaAlbumModalMode('nostalgia')}
          />
        </div>
      )}
      {!isTutorialMode && !(run.characterId === 'CHR-15' && run.karsaIsInFinale) && (
        <AnnaFloatingCompanion
          onOpenGuidebook={(chapter) => {
            soundManager.playCue('open');
            setHelpInitialChapter(chapter ?? 'basics');
            setHelpGuideOpen(true);
          }}
        />
      )}

      {/* 4. Center Desk: Tabletop Study Space & Card Fan */}
      {!isPiaLabActive && (
        <div
          className="flex-1 flex flex-col items-center justify-end relative z-10 pb-1"
          onClick={() => { if (hoveredCardId) setHoveredCardId(null); }}
        >
          <div className="text-center flex flex-col items-center pb-2 min-h-[32px]" />

          {/* 3 Playing Cards Fan */}
          <div id="tutorial-hand-cards" className="w-full flex justify-center items-end relative">
            <CardFan
              hand={run.hand} selectedCardId={selectedCardId} hoveredCardId={hoveredCardId}
              selectedCardIndex={selectedCardIndex} hoveredCardIndex={hoveredCardIndex}
              currentEnergy={run.stats.energy} currentStress={run.stats.stress} currentPhase={run.phase} characterId={run.characterId} isCodeBlue={run.isCodeBlue}
              seruniHandNotes={run.seruniHandNotes} seruniIsScoreReady={run.seruniIsScoreReady}
              isStudyPrevAction={isStudyPrevAction}
              isTargetTaskLowProgress={isTek31Free}
              allowedCardId={isTutorialMode ? (selectedCardId === 'TEK_01' ? null : 'TEK_01') : undefined}
              hasActiveFinalProject={run.activeTasks.some((t) => t.scale === 'Tugas Akhir' && t.status === 'ACTIVE')}
              onPlayCard={handleCardPlayInitiate} onCancelCard={handleCancelCard}
              onHoverCard={(id, index) => { setHoveredCardId(id); setHoveredCardIndex(index ?? null); }}
            />
          </div>

          {/* Action Controls: Tactile Anime Game Controls (Circle Reroll, Hero Execute, Circle Rest) */}
          <div id="tutorial-quick-actions" className="z-20 w-full flex items-center justify-center">
            {(() => {
              const karsaRestGuard = canKarsaRest(run, hasPlayableCard);
              const karsaRerollGuard = canKarsaReroll(run, hasPlayableCard);
              const rerollHint =
                !karsaRerollGuard.allowed
                  ? (karsaRerollGuard.reason === 'pride'
                      ? t('karsa.rerollBlockedPride', undefined, locale)
                      : t('karsa.rerollBlockedGreed', undefined, locale))
                  : undefined;
              const restHint =
                !karsaRestGuard.allowed ? t('karsa.restBlockedGreed', undefined, locale) : undefined;
              return (
                <GameplayBottomControls
                  rerollsLeft={isCourtActive ? 0 : run.rerollsLeft} isTutorialMode={isTutorialMode}
                  selectedCard={selectedCard} selectedCardId={selectedCardId} isRestSelected={isRestSelected}
                  isTimeBlocking={Boolean(run.activeConditions?.some((c) => c.key === 'buff_time_blocking'))}
                  hasPlayableCard={hasPlayableCard}
                  isRestDisabled={isCourtActive || !karsaRestGuard.allowed}
                  isRerollDisabled={isCourtActive || !karsaRerollGuard.allowed}
                  rerollDisabledHint={rerollHint}
                  restDisabledHint={restHint}
                  onReroll={handleReroll} onExecute={handleExecute} onCancelSelection={handleCancelSelection} onToggleRest={handleToggleRest}
                  onHoverRestChange={setIsRestHovered}
                />
              );
            })()}
          </div>
        </div>
      )}

      {/* 5. Companion Index Note: Floating beside hand cards in tabletop study area */}
      <div id="tutorial-card-inspector" className="absolute right-24 bottom-72 z-30 pointer-events-none">
        <AnimatePresence>
          {inspectedCard && (() => {
            const isFree = (!isSenjaTitledActive && inspectedCard.id === 'TEK_32' && isStudyPrevAction) ||
              (!isSenjaTitledActive && inspectedCard.id === 'TEK_31' && isTek31Free) ||
              (run.characterId === 'CHR-09' && inspectedCard.id === 'TEK_38') ||
              inspectedCard.id === 'TEK_36';
            const activeIdx =
              hoveredCardIndex !== null && hoveredCardIndex !== undefined
                ? hoveredCardIndex
                : selectedCardIndex;
            const karsaInspectedMask =
              run.characterId === 'CHR-15' && !run.karsaIsInFinale && activeIdx !== null && activeIdx !== undefined
                ? (run.karsaHandMasks?.[activeIdx] ?? null)
                : run.characterId === 'CHR-15' && run.karsaIsInFinale
                ? (run.karsaActiveMask ?? null)
                : null;
            const effectiveStats = calcEffectiveCardStats(inspectedCard, run, run.selectedTaskId, isFree, karsaInspectedMask, activeIdx ?? undefined);
            const seruniNote =
              run.characterId === 'CHR-13' && activeIdx !== null && activeIdx !== undefined
                ? (run.seruniHandNotes?.[activeIdx] ?? null)
                : null;
            const isRum = run.characterId === 'CHR-14' && (run.senjaRuminationTurnsLeft ?? 0) > 0;
            const isTechInspected = !isFallacyCard(inspectedCard.id) && !isSenjaNegativeThoughtCard(inspectedCard.id);
            const senjaMemoryStatus =
              isRum && run.senjaMemoryTaggedActive && isTechInspected
                ? resolveSenjaMemoryTagStatus(run.stats.stress, effectiveStats.energy)
                : null;
            const isSenjaForcedCard =
              isRum &&
              isTechInspected &&
              activeIdx !== null &&
              activeIdx !== undefined &&
              run.senjaHelplessnessForcedCardIdx === activeIdx;
            const isSenjaClaustrum =
              isRum && Boolean(run.senjaClaustrumActiveThisTurn) && !isSenjaNegativeThoughtCard(inspectedCard.id);
            return (
              <CardInspectorPanel
                key="active-inspected-card"
                card={inspectedCard}
                isLocked={selectedCardId === inspectedCard.id}
                isFree={isFree}
                effectiveEnergy={effectiveStats.energy}
                effectiveStats={effectiveStats}
                seruniNote={seruniNote}
                seruniIsScoreReady={run.characterId === 'CHR-13' && Boolean(run.seruniIsScoreReady)}
                isSenjaRumination={run.characterId === 'CHR-14' ? isRum : undefined}
                isSenjaTitledActive={isSenjaTitledActive}
                senjaMemoryStatus={senjaMemoryStatus}
                isSenjaForcedCard={isSenjaForcedCard}
                isSenjaClaustrum={isSenjaClaustrum}
                karsaMask={karsaInspectedMask}
                isKarsaFinale={Boolean(run.characterId === 'CHR-15' && run.karsaIsInFinale)}
              />
            );
          })()}
        </AnimatePresence>
      </div>

      {/* 6. Right Side Vertical Utility Toolbar (CrystalEdgeDock) */}
      <div className={isTutorialMode ? 'pointer-events-none' : ''}>
        <CrystalEdgeDock id="tutorial-edge-dock" onOpenDossier={handleOpenSidebar} onOpenDeck={handleOpenDeck} onOpenLog={handleOpenLog} onOpenHelp={handleOpenHelp} onOpenAbout={() => setAboutOpen(true)} onOpenPause={handleOpenPause} />
      </div>

      {/* 6. Lecture Pop-up if Active (Wrapped with AnimatePresence & Unique Session Key) */}
      <AnimatePresence>
        {run.lectureActive && !(run.characterId === 'CHR-15' && run.karsaIsInFinale) && !isLectureTransitioning && !isPiaLabActive && !(run.activeStoryId && run.gameState === 'STATE_CHAPTER_TRANSITION') && (
          <div
            id="tutorial-lecture"
            key={`lecture-slot-${run.cycle}-${run.phase}-${run.scheduledLectureCourse}`}
          >
            <LectureSlot
              onAttend={() => handleLectureWithInterlude(true)}
              onSkip={() => handleLectureWithInterlude(false)}
              absenceCount={run.absenceCount}
              courseName={run.scheduledLectureCourse}
              phase={run.phase}
              isCelyn={run.characterId === 'CHR-03'}
            />
          </div>
        )}
      </AnimatePresence>

      {/* Interlude Toast Banner across sequential lectures / phase advances / campus events */}
      <AnimatePresence>
        {interludeMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            onClick={() => setInterludeMessage(null)}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-[115] px-6 py-2.5 bg-[var(--color-paper-cream)] border-2 border-[var(--color-coffee-roast)] rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-black text-[var(--color-coffee-roast)] tracking-wide cursor-pointer pointer-events-auto select-none hover:brightness-95 active:scale-95 transition-all"
            role="status"
            aria-live="polite"
            title="Klik untuk menutup"
          >
            <GraduationCap size={18} className="text-[var(--color-coffee-umber)] shrink-0" />
            <span>{interludeMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CHR-15 Karsa Finale Exit Curtain Close-then-Open Transition */}
      <AnimatePresence>
        {showKarsaCurtainReset && (
          <div className="fixed inset-0 z-[126] pointer-events-none overflow-hidden">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: ['-100%', '0%', '0%', '-100%'] }}
              transition={{ duration: 0.9, times: [0, 0.36, 0.52, 1], ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 w-1/2 bg-[#3F0B13] border-r-4 border-[#D97706]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: ['100%', '0%', '0%', '100%'] }}
              transition={{ duration: 0.9, times: [0, 0.36, 0.52, 1], ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 right-0 w-1/2 bg-[#3F0B13] border-l-4 border-[#D97706]"
            />
          </div>
        )}
      </AnimatePresence>

      {/* CHR-15 Karsa Masked Card Trigger FX: Flat Color Screen Flash + Low-Opacity Floating Mask PNG */}
      <AnimatePresence>
        {karsaMaskTriggerFx && (
          <React.Fragment key={karsaMaskTriggerFx.key}>
            <motion.div
              initial={{ opacity: 0.28 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="absolute inset-0 z-[114] pointer-events-none"
              style={{ backgroundColor: KARSA_SINS_META[karsaMaskTriggerFx.sin].accentHex }}
            />
            <motion.div
              initial={{ opacity: 0.42, scale: 0.72, y: 24 }}
              animate={{ opacity: [0.42, 0.34, 0], scale: [0.72, 1.08, 1.24], y: [24, -18, -54] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.92, ease: 'easeOut' }}
              className="absolute inset-0 z-[115] flex items-center justify-center pointer-events-none select-none"
            >
              <img
                src={KARSA_MASK_ICONS[karsaMaskTriggerFx.sin]}
                alt={KARSA_SINS_META[karsaMaskTriggerFx.sin].label}
                className="w-[480px] h-[480px] object-contain"
                draggable={false}
              />
            </motion.div>
          </React.Fragment>
        )}
      </AnimatePresence>

      {/* Floating Action Numbers & Status FX */}
      <FloatingNumbersFx
        items={floatingItems}
        onCompleteBatch={(batchId) => setFloatingItems((prev) => prev.filter((it) => it.batchId !== batchId))}
        onCompleteItem={(id) => setFloatingItems((prev) => prev.filter((it) => it.id !== id))}
      />

      {/* 7. Modals & Overlays Container */}
      <GameplayModals
        run={run}
        isSidebarOpen={isSidebarOpen}
        onCloseSidebar={() => setSidebarOpen(false)}
        onSelectTask={handleSelectTask}
        isPauseOpen={isPauseOpen}
        onResumePause={() => setPauseOpen(false)}
        onQuit={onQuit}
        isDraftOpen={isDraftOpen}
        onCloseDraft={handleCloseDraft}
        isThinningOpen={isThinningOpen}
        onCloseThinning={() => setThinningOpen(false)}
        isDeckOpen={isDeckOpen}
        deckInitialTab={deckInitialTab}
        onCloseDeck={() => setDeckOpen(false)}
        isLogOpen={isLogOpen}
        onCloseLog={() => setLogOpen(false)}
        isTargetModalOpen={isTargetModalOpen}
        onCloseTargetModal={() => { setTargetModalOpen(false); setPendingCardIdToPlay(null); }}
        onAcceptArrivalTask={handleAcceptArrivalTask}
        canPinToDesk={Boolean(run && (run.pinnedTaskIds ?? []).filter((id) => run.activeTasks.some((t) => t.id === id && t.status === 'ACTIVE')).length < 3)}
        onTurnInTask={(task) => setTurnInTaskTarget(task)}
        isTutorialMode={isTutorialMode}
        turnInTaskTarget={turnInTaskTarget}
        onCloseTurnIn={() => { if (!isTutorialMode) setTurnInTaskTarget(null); }}
        onConfirmTurnIn={(id) => { turnInTask(id); setTurnInTaskTarget(null); }}
        onConfirmClutchTurnIn={() => { submitClutchFinalProject(); setTurnInTaskTarget(null); }}
        onSetInterludeMessage={setInterludeMessage}
      />

      {run.characterId === 'CHR-14' && (
        <SenjaAlbumModal
          isOpen={senjaAlbumModalMode !== null}
          mode={senjaAlbumModalMode ?? 'view'}
          album={run.senjaAlbum ?? []}
          filmRollsLeft={run.senjaFilmRollsLeft ?? 0}
          onClose={() => setSenjaAlbumModalMode(null)}
          onSelectNostalgiaPhoto={(photoId) => {
            setSenjaAlbumModalMode(null);
            triggerSenjaNostalgia(photoId);
          }}
        />
      )}

      {/* White Camera Shutter Flash Overlay for Senja [POTRET] */}
      <AnimatePresence>
        {showSenjaFlash && (
          <motion.div
            initial={{ opacity: 0.96 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.34, ease: 'easeOut' }}
            className="fixed inset-0 z-[140] bg-white pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* 35mm Film Rewind Cutscene for Senja [NOSTALGIA] */}
      <AnimatePresence>
        {showSenjaRewindCutscene && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            onClick={() => setShowSenjaRewindCutscene(false)}
            className="fixed inset-0 z-[145] bg-white flex flex-col items-center justify-between p-8 text-center cursor-pointer select-none touch-manipulation"
          >
            {/* Top 35mm Film Perforation Strip */}
            <div aria-hidden="true" className="w-full max-w-4xl h-4 bg-[#120A07] border border-[#5C3D24] rounded-md px-4 flex items-center justify-between">
              {Array.from({ length: 16 }).map((_, i) => (
                <span key={`cut-top-${i}`} className="w-4 h-2 rounded-xs bg-[#FAF6EE]/30" />
              ))}
            </div>

            {/* Darkroom Film Bezel + Vintage Parchment Memory Gate */}
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="max-w-2xl w-full bg-[#241711] border-2 border-[#B45309] rounded-2xl p-2.5 shadow-2xl"
            >
              <div className="relative bg-[#FAF6EE] border-2 border-[#D97706] rounded-xl px-10 py-8 space-y-4 text-[#2C1810]">
                {/* Viewfinder L-Brackets */}
                <span aria-hidden="true" className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-[#B45309]" />
                <span aria-hidden="true" className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-[#B45309]" />
                <span aria-hidden="true" className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-[#B45309]" />
                <span aria-hidden="true" className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-[#B45309]" />

                <div className="flex items-center justify-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#241711] border-2 border-[#D97706] text-[#FDE68A] flex items-center justify-center senja-reel-spin">
                    <span className="text-base font-black">✦</span>
                  </div>
                  <div className="px-4 py-1 rounded-lg bg-[#241711] border border-[#B45309] text-xs font-black uppercase tracking-[0.2em] text-[#FDE68A]">
                    {t('senja.cutsceneTag', undefined, locale)}
                  </div>
                </div>

                <h2 className="text-4xl font-black text-[#2C1810] tracking-tight leading-tight">
                  {t('senja.cutsceneTitle', { cycle: run.cycle, phase: tPhase(run.phase, locale) }, locale)}
                </h2>
                <p className="text-base font-semibold text-[#5C3A21] leading-relaxed">
                  {t('senja.cutsceneDesc', undefined, locale)}
                </p>

                <div className="pt-2 flex justify-center">
                  <span className="px-5 py-2.5 rounded-xl bg-[#FEF3C7] border-2 border-[#B45309] text-sm font-black uppercase tracking-wider text-[#78350F] flat-sheen">
                    {t('senja.cutsceneTapSkip', undefined, locale)}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Bottom 35mm Film Perforation Strip */}
            <div aria-hidden="true" className="w-full max-w-4xl h-4 bg-[#120A07] border border-[#5C3D24] rounded-md px-4 flex items-center justify-between">
              {Array.from({ length: 16 }).map((_, i) => (
                <span key={`cut-bot-${i}`} className="w-4 h-2 rounded-xs bg-[#FAF6EE]/30" />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 7.4 Pop-up Efek Splash Progres pada Tugas di Laci (Klik di mana saja untuk tutup) */}
      <DrawerSplashPopup
        items={drawerSplashItems}
        onDismiss={() => setDrawerSplashItems([])}
      />

      {/* 7.5 In-Game Emergency Help & Guidebook Modal */}
      <TutorialModal
        isOpen={isHelpGuideOpen}
        onClose={() => setHelpGuideOpen(false)}
        isInGame
        currentRun={run}
        initialChapter={helpInitialChapter}
        onStartSpotlightTour={() => {
          setHelpGuideOpen(false);
          setTimeout(() => startGameplayHelpTour(undefined, locale, run.characterId), 120);
        }}
      />

      {/* 8. Interactive Tutorial Guide & 1-Cycle Sandbox Controller */}
      {isTutorialMode && (
        <TutorialGuide
          phase={run.phase}
          cycle={run.cycle}
          activeTasks={run.activeTasks}
          selectedCardId={selectedCardId}
          isRestSelected={isRestSelected}
          isSidebarOpen={isSidebarOpen}
          isTurnInModalOpen={!!turnInTaskTarget}
          onSetSidebarOpen={setSidebarOpen}
          onStartNewRun={() => (onStartNewRun ? onStartNewRun() : onQuit())}
          onStartRecommendedChar={onStartRecommendedChar}
          onQuit={onQuit}
        />
      )}
      <AboutJadwalInModal isOpen={isAboutOpen} onClose={() => setAboutOpen(false)} />
      {run.isExpoMode && !hasSeenExpoTour && !isPauseOpen && !isAboutOpen && (
        <ExpoSpotlightTour
          isActive={true}
          run={run}
          selectedCardId={selectedCardId}
          isTurnInModalOpen={Boolean(turnInTaskTarget)}
          isDraftOpen={isDraftOpen}
          onFinish={() => setHasSeenExpoTour(true)}
        />
      )}
      {run.isExpoMode && <ExpoHelpAdvisor run={run} />}
    </div>
  );
};
