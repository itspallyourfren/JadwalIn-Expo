// src/screens/MainMenuScreen.tsx - PG-01 Main Menu Screen with School Utility & Student Notebook UI
import React, { Suspense, lazy, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence, useAnimationControls } from 'framer-motion';
import { Play, BookMarked, Layers, HelpCircle, Settings, Trophy, Newspaper } from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { CrystalBackdrop } from '../components/CrystalBackdrop';
import { TutorialModal } from '../components/TutorialModal';
import { TutorialChoiceModal } from '../components/TutorialChoiceModal';
import { ArchiveGalleryModal } from '../components/ArchiveGalleryModal';
import { DeckViewerModal, type TabType } from '../components/DeckViewerModal';
import { ModalBackdrop } from '../components/ModalBackdrop';
import { useGameStore } from '../store/useGameStore';
import { AudioSettingsModal } from './AudioSettingsModal';
const CampusBulletinModal = lazy(() =>
  import('../components/CampusBulletinModal').then((m) => ({ default: m.CampusBulletinModal }))
);
import { type AnnaPose, ANNA_SPRITES } from '../data/annaSprites';
import {
  getAnnaDialogues,
  getAnnaAnnoyedLines,
  getAnnaInitialGreeting,
} from '../data/annaMainMenuDialogues';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tPhase } from '../engine/i18n';
import { ResearchConsentModal } from '../components/ResearchConsentModal';
import { WelcomeOrientationModal } from '../components/WelcomeOrientationModal';
import { flushResearchOutbox } from '../engine/researchSync';
import type { CharacterId } from '../data/types';

declare const __APP_VERSION__: string | undefined;
declare const __GIT_BRANCH__: string | undefined;

interface MainMenuScreenProps {
  onStartNewRun: () => void;
  onResumeRun: () => void;
  onStartInteractiveTutorial?: () => void;
  onSelectRecommendedChar?: (charId: CharacterId) => void;
  onOpenPrototype?: () => void;
  onOpenStoryPrototype?: () => void;
}

// Flat Stationery Accessories (School Utility & Student Notebook)
const Paperclip: React.FC<{ className?: string; color?: string }> = ({ className = '', color = '#8C6D53' }) => (
  <svg viewBox="0 0 20 42" fill="none" className={`w-3.5 h-8 select-none pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)] ${className}`}>
    <path d="M10 3 C5 3 3 6 3 12 L3 32 C3 37 6 40 10.5 40 C15 40 17.5 37 17.5 32 L17.5 10 C17.5 7 15.5 5 12 5 C8.5 5 7 7 7 10 L7 28 C7 30 8 31 10 31 C12 31 13 30 13 28 L13 11" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const BookmarkRibbon: React.FC<{ color?: string; className?: string }> = ({ color = '#B45309', className = '' }) => (
  <div className={`w-4 h-6 select-none pointer-events-none shadow-xs ${className}`} style={{ backgroundColor: color, clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 50% 75%, 0% 100%)' }} />
);

const BinderPunchHoles: React.FC<{ count?: number; className?: string }> = ({ count = 3, className = '' }) => (
  <div className={`flex flex-col justify-around py-1.5 pr-2.5 pl-1.5 border-r border-dashed border-[#D4C3A3] shrink-0 select-none pointer-events-none ${className}`}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="w-2 h-2 rounded-full bg-[#1A0F0A] border border-[#CBB59D]/75 shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]" />
    ))}
  </div>
);

const CornerBrass: React.FC<{ position: 'tl' | 'tr' | 'bl' | 'br' }> = ({ position }) => {
  const posClasses = { tl: 'top-1.5 left-1.5 border-t-2 border-l-2', tr: 'top-1.5 right-1.5 border-t-2 border-r-2', bl: 'bottom-1.5 left-1.5 border-b-2 border-l-2', br: 'bottom-1.5 right-1.5 border-b-2 border-r-2' }[position];
  return (
    <div className={`absolute w-3.5 h-3.5 border-[#D4AF37] pointer-events-none z-10 ${posClasses}`}>
      <div className="w-1 h-1 bg-[#D4AF37] rounded-full m-0.5" />
    </div>
  );
};

interface MenuActionButtonProps {
  tabLabel: string;
  tabColor: string;
  tabTextColor?: string;
  badgeCount?: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  iconContainerStyle?: string;
  cardBg?: string;
  hoverBorder?: string;
  accessory?: 'paperclip' | 'ribbon';
  baseRotation?: number;
  onClick: () => void;
}

const MenuActionButton: React.FC<MenuActionButtonProps> = ({
  tabLabel,
  tabColor,
  tabTextColor = '#FAF6EE',
  badgeCount,
  title,
  subtitle,
  icon,
  iconContainerStyle = 'bg-[#EADBCE]/70 border-[#CBB59D]',
  cardBg = 'bg-[#FAF6EE]',
  hoverBorder = 'hover:border-[#8C6D53]',
  accessory,
  baseRotation = 0,
  onClick,
}) => (
  <motion.div
    initial={{ rotate: baseRotation }}
    whileHover={{ y: -6, rotate: 0, scale: 1.015, zIndex: 30 }}
    whileTap={{ scale: 0.97, y: 0, rotate: 0 }}
    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
    className="relative group w-full pt-3"
  >
    {/* Physical Paper Shadow Backing underneath */}
    <div className="absolute inset-0 top-3 translate-x-1.5 translate-y-1.5 bg-[#D4C3A3]/90 rounded-2xl -z-10 group-hover:translate-x-2 group-hover:translate-y-2.5 transition-transform duration-150" />

    {/* Protruding Colored Index Tab (Tab Indeks Binder) */}
    <div
      className="absolute top-0 left-6 px-3.5 py-1 rounded-t-xl text-xs font-black uppercase tracking-wider shadow-2xs z-20 border-t-2 border-x-2 border-[#D4C3A3] select-none pointer-events-none flex items-center gap-1.5"
      style={{ backgroundColor: tabColor, color: tabTextColor }}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
      <span>{tabLabel}</span>
      {badgeCount && (
        <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs bg-black/25 text-white font-black">
          {badgeCount}
        </span>
      )}
    </div>

    {/* Stationery Accessories: Paperclip or Hanging Ribbon */}
    {accessory === 'paperclip' && (
      <Paperclip className="absolute -top-1.5 right-10 z-30" color="#5C3D28" />
    )}
    {accessory === 'ribbon' && (
      <BookmarkRibbon className="absolute top-0 right-8 z-30" color="#B45309" />
    )}

    {/* Interactive Card Button */}
    <button
      type="button"
      onClick={() => {
        soundManager.playSfx('click');
        onClick();
      }}
      className={`relative text-left select-none cursor-pointer focus:outline-none block overflow-hidden rounded-2xl ${cardBg} border-2 border-[#D4C3A3] ${hoverBorder} p-4 px-5 transition-colors duration-150 shadow-xs hover:shadow-md flat-sheen w-full min-h-[114px] flex items-center gap-3.5`}
    >
      <BinderPunchHoles count={3} />
      <div className="flex-1 flex items-center justify-between min-w-0 pr-1">
        <div className="min-w-0 pr-2">
          <h4 className="font-black text-xl text-[#3D2614] group-hover:text-[#5C3D28] transition-colors leading-snug">
            {title}
          </h4>
          <p className="text-sm font-bold text-[#6F5643] mt-1.5 truncate">
            {subtitle}
          </p>
        </div>
        <div
          className={`shrink-0 w-12 h-12 rounded-xl border flex items-center justify-center transition-transform group-hover:scale-110 duration-150 shadow-2xs ${iconContainerStyle}`}
        >
          {icon}
        </div>
      </div>
    </button>
  </motion.div>
);

// CodePen / Aaron Griffin (@uurrnn) Falling Leaves Effect (Organic Skewed Leaves & Multi-Path Drift)
interface LeafConfig {
  id: number;
  left: string;
  width: number;
  height: number;
  bg: string;
  animation: string;
  duration: string;
  delay: string;
}

const LEAF_CONFIGS: LeafConfig[] = [
  { id: 1, left: '6%', width: 26, height: 18, bg: '#22c55e', animation: 'leafFalling1', duration: '9s', delay: '0s' },
  { id: 2, left: '18%', width: 32, height: 22, bg: '#eab308', animation: 'leafFalling2', duration: '11.5s', delay: '2.5s' },
  { id: 3, left: '30%', width: 24, height: 16, bg: '#10b981', animation: 'leafFalling3', duration: '10s', delay: '1s' },
  { id: 4, left: '42%', width: 30, height: 20, bg: '#ea580c', animation: 'leafFalling1', duration: '12s', delay: '4.5s' },
  { id: 5, left: '55%', width: 28, height: 19, bg: '#65a30d', animation: 'leafFalling2', duration: '8.5s', delay: '1.8s' },
  { id: 6, left: '67%', width: 34, height: 24, bg: '#f59e0b', animation: 'leafFalling3', duration: '13s', delay: '5.5s' },
  { id: 7, left: '79%', width: 25, height: 17, bg: '#4ade80', animation: 'leafFalling1', duration: '9.8s', delay: '3.2s' },
  { id: 8, left: '12%', width: 28, height: 20, bg: '#fb923c', animation: 'leafFalling2', duration: '10.5s', delay: '6.8s' },
  { id: 9, left: '36%', width: 24, height: 16, bg: '#facc15', animation: 'leafFalling3', duration: '11s', delay: '7.5s' },
  { id: 10, left: '60%', width: 30, height: 22, bg: '#16a34a', animation: 'leafFalling1', duration: '12.5s', delay: '8.2s' },
  { id: 11, left: '85%', width: 26, height: 18, bg: '#d97706', animation: 'leafFalling2', duration: '9.2s', delay: '3.8s' },
  { id: 12, left: '94%', width: 32, height: 22, bg: '#059669', animation: 'leafFalling3', duration: '14s', delay: '9s' },
];

const CampusFallingLeaves: React.FC = () => (
  <div id="leaves" aria-hidden="true">
    {LEAF_CONFIGS.map((leaf) => (
      <i
        key={leaf.id}
        style={{
          left: leaf.left,
          width: `${leaf.width}px`,
          height: `${leaf.height}px`,
          background: leaf.bg,
          animationName: leaf.animation,
          animationDuration: leaf.duration,
          animationDelay: leaf.delay,
          animationTimingFunction: 'linear',
          animationIterationCount: 'infinite',
        }}
      />
    ))}
  </div>
);



export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  onStartNewRun,
  onResumeRun,
  onStartInteractiveTutorial,
  onSelectRecommendedChar,
}) => {
  const currentRun = useGameStore((s) => s.currentRun);
  const archive = useGameStore((s) => s.archive);
  const locale = useSettingsStore((s) => s.locale);
  const researchConsent = useSettingsStore((s) => s.researchConsent);
  const hasSeenFirstTimeTutorialPrompt = useSettingsStore((s) => s.hasSeenFirstTimeTutorialPrompt);
  const markFirstTimeTutorialPromptSeen = useSettingsStore((s) => s.markFirstTimeTutorialPromptSeen);

  useEffect(() => {
    if (researchConsent === 'GRANTED') {
      void flushResearchOutbox();
    }
  }, [researchConsent]);

  const [showSettings, setShowSettings] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showGuideChoice, setShowGuideChoice] = useState(false);
  const [showFirstTimeOrientation, setShowFirstTimeOrientation] = useState(false);
  const [showSkipTutorialNotice, setShowSkipTutorialNotice] = useState(false);

  useEffect(() => {
    const isPreviewFirstTutorial =
      typeof window !== 'undefined' && window.location.search.includes('preview=first-tutorial');
    if (isPreviewFirstTutorial) {
      setShowFirstTimeOrientation(true);
      return;
    }
    if (
      researchConsent !== 'UNSET' &&
      !hasSeenFirstTimeTutorialPrompt &&
      archive.completedRuns.length === 0
    ) {
      setShowFirstTimeOrientation(true);
    }
  }, [researchConsent, hasSeenFirstTimeTutorialPrompt, archive.completedRuns.length]);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [catalogInitialTab, setCatalogInitialTab] = useState<TabType>('CATALOG');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showBulletinModal, setShowBulletinModal] = useState(false);

  const [buildMeta, setBuildMeta] = useState<{ version: string; branch: string }>(() => {
    const isLocalHost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const ver = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.3.0';
    const br = isLocalHost && typeof __GIT_BRANCH__ !== 'undefined' ? __GIT_BRANCH__ : 'main';
    return { version: ver, branch: br };
  });

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const syncGitMeta = () => {
      fetch('/__git_meta')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { version?: string; branch?: string } | null) => {
          if (data?.version && data?.branch) {
            setBuildMeta({ version: data.version, branch: data.branch });
          }
        })
        .catch(() => {
          // ignore offline/static
        });
    };
    syncGitMeta();
    window.addEventListener('focus', syncGitMeta);
    return () => window.removeEventListener('focus', syncGitMeta);
  }, []);

  // State Interaktivitas Maskot Anna
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [isDialogueVisible, setIsDialogueVisible] = useState(false);
  const [customDialogue, setCustomDialogue] = useState<{ text: string; translation?: string; pose: AnnaPose } | null>(null);
  const [prevMascotSrc, setPrevMascotSrc] = useState<string>(ANNA_SPRITES.default);
  const mascotControls = useAnimationControls();

  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const clickCountRef = useRef(0);
  const lastClickTimeRef = useRef(0);
  const isAnnoyedRef = useRef(false);

  const annaDialogues = useMemo(() => getAnnaDialogues(locale), [locale]);
  const annaAnnoyedLines = useMemo(() => getAnnaAnnoyedLines(locale), [locale]);

  const hasActiveRun =
    currentRun &&
    currentRun.gameState !== 'STATE_RUN_COMPLETE' &&
    currentRun.gameState !== 'STATE_GAME_OVER';

  const scheduleNextIdleDialogue = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    // Dialog mandiri hanya muncul setelah jeda hening 24 detik saat pemain tidak berinteraksi
    idleTimerRef.current = setTimeout(() => {
      setCustomDialogue(null);
      setDialogueIndex((prev) => (prev + 1) % annaDialogues.length);
      setIsDialogueVisible(true);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => {
        setIsDialogueVisible(false);
        scheduleNextIdleDialogue();
      }, 5500);
    }, 24000);
  }, [annaDialogues.length]);

  // Sapaan Cerdas Berbasis Waktu Nyata Laptop, Bahasa Terpilih & Status Save Pemain
  useEffect(() => {
    const hour = new Date().getHours();
    const initialGreeting = getAnnaInitialGreeting(
      locale,
      Boolean(hasActiveRun),
      currentRun?.cycle ?? 1,
      hour
    );

    // Preload seluruh sprite Anna secara instan agar tidak terjadi blink/lag saat pose berganti
    Object.values(ANNA_SPRITES).forEach((src) => {
      if (src) {
        const img = new Image();
        img.src = src;
      }
    });

    if (initialGreeting) {
      setCustomDialogue({
        text: initialGreeting.text,
        translation: initialGreeting.translation,
        pose: initialGreeting.pose,
      });
    }

    const welcomeTimer = setTimeout(() => {
      setIsDialogueVisible(true);
      hideTimerRef.current = setTimeout(() => {
        setIsDialogueVisible(false);
        scheduleNextIdleDialogue();
      }, 5500);
    }, 1200);

    return () => {
      clearTimeout(welcomeTimer);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [hasActiveRun, currentRun?.cycle, locale, scheduleNextIdleDialogue]);

  // Click Handler dengan Reaksi Berjenjang / Spam Click Easter Egg & Annoyed Loop
  const handleMascotClick = () => {
    // 1. Kunci posisi: batalkan auto-idle agar Anna tidak bicara mandiri saat pemain berinteraksi
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);

    // 2. Play tactile elastic reaction audio
    soundManager.playCue('reaction');

    const now = Date.now();
    const isRapid = now - lastClickTimeRef.current < 900;
    lastClickTimeRef.current = now;

    if (isRapid || isAnnoyedRef.current) {
      clickCountRef.current += 1;
    } else {
      clickCountRef.current = 1;
    }

    // Spam click >= 3x: Anna salah tingkah / kesal / suruh berhenti
    if (clickCountRef.current >= 3) {
      isAnnoyedRef.current = true;

      // Cek apakah sudah mencapai tahap puncak marah (klik ke-9 atau lebih)
      const maxAnnoyedIdx = annaAnnoyedLines.length - 1;
      const currentAnnoyedIdx = clickCountRef.current - 3;
      const isLockedPeak = currentAnnoyedIdx >= maxAnnoyedIdx;

      if (isLockedPeak) {
        // Puncak Mogok Bicara: Pose & Teks terkunci di marah_serius, TIDAK BUMP lagi (tahan kaku)
        const lockedLine = annaAnnoyedLines[maxAnnoyedIdx];
        setCustomDialogue({
          text: lockedLine.text,
          translation: lockedLine.translation,
          pose: lockedLine.pose,
        });
      } else {
        // Tahap eskalasi (klik 3 s.d. 8): Getar badan kesal & dialog bertahap
        mascotControls.stop();
        mascotControls.start({
          x: [-6, 6, -4, 4, -2, 2, 0],
          scale: [1, 0.97, 1.02, 0.99, 1],
          y: [0, 4, -6, 2, 0],
          transition: { duration: 0.32, ease: 'easeOut' },
        });

        const picked = annaAnnoyedLines[currentAnnoyedIdx];
        setCustomDialogue({
          text: picked.text,
          translation: picked.translation,
          pose: picked.pose,
        });
      }

      setIsDialogueVisible(true);
      hideTimerRef.current = setTimeout(() => {
        setIsDialogueVisible(false);
        isAnnoyedRef.current = false;
        clickCountRef.current = 0;
        scheduleNextIdleDialogue();
      }, 5500);
      return;
    }

    // Tactile surprise hop / hiccup bounce on regular click (uniform scale, zero distortion)
    mascotControls.stop();
    mascotControls.start({
      scale: [1, 0.968, 1.018, 0.995, 1],
      y: [0, 4, -9, 2, 0],
      transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
    });

    // Klik normal: maju ke dialog berikutnya
    setCustomDialogue(null);
    const nextIdx = (dialogueIndex + 1) % annaDialogues.length;
    setDialogueIndex(nextIdx);

    setIsDialogueVisible(true);
    hideTimerRef.current = setTimeout(() => {
      setIsDialogueVisible(false);
      scheduleNextIdleDialogue();
    }, 6000);
  };

  const currentDialogue = customDialogue
    ? {
        id: 'custom',
        text: customDialogue.text,
        translation: customDialogue.translation,
        pose: customDialogue.pose,
      }
    : (annaDialogues[dialogueIndex % annaDialogues.length] || annaDialogues[0]);

  // Saat ada dialog, tampilkan pose ekspresi sesuai dialog. Saat idle/dialog hilang, kembali ke pose normal.
  const activePose: AnnaPose = isDialogueVisible
    ? (currentDialogue?.pose || 'default')
    : 'default';

  const mascotImageSrc = ANNA_SPRITES[activePose] || ANNA_SPRITES.default;

  useEffect(() => {
    if (!mascotImageSrc) return;
    const img = new Image();
    img.src = mascotImageSrc;
    img.onload = () => {
      setPrevMascotSrc(mascotImageSrc);
    };
  }, [mascotImageSrc]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#1A0F0A]">
      {/* LAYER 0: Backdrop */}
      <CrystalBackdrop src="/assets/bg/bg_main_menu.webp" />

      {/* LAYER 1: Ambient Daun Gugur Kampus */}
      <CampusFallingLeaves />

      {/* LAYER 2: Foreground Mascot Anna dengan Variasi Pose & Tactile Mini Bump */}
      <div className="absolute bottom-[-120%] left-[-310px] md:left-[-310px] h-[220%] z-20 pointer-events-none flex items-end select-none">
        <div className="relative h-full flex items-end mascot-floating">
          <motion.div
            animate={mascotControls}
            style={{ transformOrigin: 'bottom center' }}
            className="relative h-full flex items-end"
          >
            {/* Double-buffered zero-blink mascot rendering: old pose stays underneath while new pose decodes */}
            {prevMascotSrc && prevMascotSrc !== mascotImageSrc && (
              <img
                src={prevMascotSrc}
                alt=""
                className="h-full object-contain pointer-events-none select-none absolute inset-0 z-0"
              />
            )}
            <img
              src={mascotImageSrc}
              alt="Duta Kampus Anna"
              className="h-full object-contain pointer-events-none select-none relative z-10"
              onLoad={() => setPrevMascotSrc(mascotImageSrc)}
            />
          </motion.div>
        </div>
      </div>

      {/* Area Klik Karakter Anna (Menjangkau seluruh tubuh Anna di sisi kiri) */}
      <div
        onClick={handleMascotClick}
        className="absolute left-0 top-[70px] w-[530px] bottom-[85px] z-25 cursor-pointer pointer-events-auto select-none"
        title="Klik Anna untuk berinteraksi"
      />

      {/* ========================================================================= */}
      {/* KOORDINAT KOTAK DIALOG ANNA:                                              */}
      {/* Digeser ke kanan `left-[690px]` agar luas & lega di samping kanan Anna    */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {isDialogueVisible && (
          <motion.div
            key={currentDialogue.id}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="absolute left-[690px] top-[180px] z-30 pointer-events-none w-[420px] select-none"
          >
            <div className="relative">
              {/* Stacked Paper Shadow Layer */}
              <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#D4C3A3] rounded-2xl -z-10" />

              {/* Ekor Balon Komik Menunjuk ke Arah Anna di Kiri */}
              <div className="absolute top-7 -left-2 w-4 h-4 bg-[#FAF6EE] border-l-2 border-b-2 border-[#8C6D53] rotate-45 z-10" />

              {/* Isi Kotak Dialog Kertas Memo (Visual Murni Teks Anna Saja Tanpa Kutip) */}
              <div className="relative rounded-2xl bg-[#FAF6EE] border-2 border-[#8C6D53] p-4.5 px-5 shadow-md">
                <p className="font-black text-base text-[#3D2614] leading-snug">
                  {currentDialogue.text}
                </p>
                {currentDialogue.translation && (
                  <p className="text-sm font-semibold text-[#7A583A] mt-2 italic leading-relaxed pt-2 border-t border-dashed border-[#D4C3A3]">
                    {currentDialogue.translation}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 1.5: Papan Mading Kampus (Kiri Atas) */}
      <div className="absolute left-8 top-7 z-30 pointer-events-auto flex items-center gap-3">
        <motion.div
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          className="relative group select-none pointer-events-auto"
        >
          <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#3D2614] rounded-2xl -z-10" />
          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click');
              setShowBulletinModal(true);
            }}
            className="flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-[#FAF6EE] hover:bg-[#FFFDF9] border-2 border-[#3D2614] text-[#3D2614] shadow-md cursor-pointer transition-colors flat-sheen"
          >
            <div className="w-11 h-11 rounded-xl bg-[#3D2614] flex items-center justify-center text-[#FAF6EE] shrink-0">
              <Newspaper size={22} />
            </div>
            <div className="flex flex-col text-left pr-1">
              <div className="flex items-center gap-2">
                <span className="text-base font-black tracking-wide uppercase text-[#3D2614]">
                  {t('mainMenu.bulletinTitle', undefined, locale)}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#B45309] text-[#FAF6EE] text-xs font-black uppercase">
                  {t('mainMenu.bulletinEdition', undefined, locale)}
                </span>
              </div>
              <span className="text-sm font-bold text-[#7A583A] mt-0.5">
                {t('mainMenu.bulletinSub', undefined, locale)} →
              </span>
            </div>
          </button>
        </motion.div>
      </div>

      {/* LAYER 3: Clean Notebook Action Buttons & Logo Cluster (Right Side) */}
      <div className="absolute right-6 md:right-12 top-0 bottom-0 z-30 flex flex-col justify-center items-end pointer-events-auto">
        <div className="relative z-20 flex flex-col gap-3.5 sm:gap-4 w-[740px] max-w-[95%] select-none">
          {/* Game Logo with Gentle Float */}
          <div className="flex justify-center items-center pb-2 select-none pointer-events-none logo-floating">
            <img
              src="/assets/logo/logo_jadwalin.webp"
              alt="Jadwal-In! Logo"
              decoding="async"
              className="w-[740px] max-w-full drop-shadow-[0_12px_28px_rgba(26,15,10,0.7)] object-contain"
            />
          </div>

          {/* BARIS 1: Tombol Utama (Buku Agenda Kulit Tebal / Master Academic Planner) */}
          <motion.div
            whileHover={{ y: -3, scale: 1.01 }}
            whileTap={{ scale: 0.98, y: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            className="relative group w-full select-none"
          >
            {/* Stacked Leather Planner Backing underneath */}
            <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#26150B] rounded-2xl -z-10 group-hover:translate-x-2 group-hover:translate-y-2 transition-transform duration-150" />

            {/* Hanging Bookmark Ribbon */}
            <BookmarkRibbon className="absolute -top-2 right-44 z-20" color="#D4AF37" />

            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click');
                if (hasActiveRun) {
                  onResumeRun();
                } else {
                  onStartNewRun();
                }
              }}
              className="relative text-left select-none cursor-pointer focus:outline-none block overflow-hidden rounded-2xl bg-[#3D2614] hover:bg-[#4F321B] border-2 border-[#8C6D53] hover:border-[#D4AF37] p-4.5 px-5 transition-all duration-150 shadow-md hover:shadow-lg flat-sheen w-full h-[120px]"
            >
              {/* 4 Corner Brass Protectors */}
              <CornerBrass position="tl" />
              <CornerBrass position="tr" />
              <CornerBrass position="bl" />
              <CornerBrass position="br" />

              {/* Stitched Seam Inner Line */}
              <div className="absolute inset-1.5 border border-dashed border-[#8C6D53]/60 rounded-xl pointer-events-none" />

              <div className="flex items-center justify-between h-full pl-2 pr-1 relative z-10">
                <div className="flex items-center gap-3.5">
                  {/* Binder Punch Holes */}
                  <BinderPunchHoles count={3} className="border-r border-dashed border-[#8C6D53]/60" />

                  <div className="flex flex-col justify-center">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="px-2 py-0.5 rounded text-xs font-black uppercase tracking-wider bg-[#B45309] text-[#FAF6EE] border border-[#D4AF37]/50">
                        {hasActiveRun ? t('mainMenu.activeBadge', undefined, locale) : t('mainMenu.regBadge', undefined, locale)}
                      </span>
                    </div>
                    <h3 className="font-black text-2xl lg:text-3xl text-[#FAF6EE] tracking-wide leading-tight group-hover:text-white transition-colors">
                      {hasActiveRun ? t('mainMenu.resumeRun', undefined, locale).toUpperCase() : t('mainMenu.newRun', undefined, locale).toUpperCase()}
                    </h3>
                    <p className="text-sm text-[#D4C3A3] font-bold mt-1">
                      {hasActiveRun
                        ? t(
                            'mainMenu.descActive',
                            {
                              cycle: currentRun.cycle,
                              phase:
                                currentRun.characterId === 'CHR-09' && (currentRun.isTheCourt || currentRun.courtCards)
                                  ? (currentRun.courtVariant?.replace(/_/g, ' ').toUpperCase() ?? 'THE COURT')
                                  : currentRun.characterId === 'CHR-08' && currentRun.isCodeBlue
                                  ? 'CODE BLUE'
                                  : currentRun.characterId === 'CHR-11' && currentRun.isStudioCharrette
                                  ? 'STUDIO CHARRETTE'
                                  : tPhase(currentRun.phase, locale).toUpperCase(),
                            },
                            locale
                          )
                        : t('mainMenu.descNew', undefined, locale)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-[#FAF6EE] font-black text-base uppercase tracking-wider shadow-sm transition-transform group-hover:scale-105 shrink-0 border border-[#D4AF37]/40">
                  <Play size={18} fill="currentColor" />
                  <span>{hasActiveRun ? t('mainMenu.continueBtn', undefined, locale) : t('mainMenu.startNow', undefined, locale)}</span>
                </div>
              </div>
            </button>
          </motion.div>

          {hasActiveRun && (
            <div className="flex justify-end -mt-1.5 pr-2">
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setShowResetConfirm(true);
                }}
                className="text-xs font-bold text-[#D4C3A3] hover:text-rose-400 transition-colors underline cursor-pointer select-none py-0.5"
              >
                {t('mainMenu.resetRun', undefined, locale)}
              </button>
            </div>
          )}

          {/* BARIS 2: Histori Permainan & Galeri Permainan (Tab Indeks Binder Bertumpuk) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <MenuActionButton
              tabLabel={t('mainMenu.historyTab', undefined, locale)}
              tabColor="#2563EB"
              baseRotation={-0.8}
              title={t('mainMenu.historyTitle', undefined, locale)}
              subtitle={t('mainMenu.historySub', undefined, locale)}
              icon={<BookMarked size={24} className="text-[#1D4ED8]" />}
              iconContainerStyle="bg-[#DBEAFE] border-[#BFDBFE]"
              cardBg="bg-[#FAF6EE]"
              hoverBorder="hover:border-[#1D4ED8]"
              accessory="paperclip"
              onClick={() => setShowGallery(true)}
            />

            <MenuActionButton
              tabLabel={t('mainMenu.galleryTab', undefined, locale)}
              tabColor="#B45309"
              baseRotation={0.6}
              title={t('mainMenu.galleryTitle', undefined, locale)}
              subtitle={t('mainMenu.gallerySub', undefined, locale)}
              icon={<Layers size={24} className="text-[#8B5235]" />}
              iconContainerStyle="bg-[#FEF3C7] border-[#FDE68A]"
              cardBg="bg-[#F5EFE6]"
              hoverBorder="hover:border-[#8B5235]"
              accessory="ribbon"
              onClick={() => {
                setCatalogInitialTab('CATALOG');
                setShowCatalogModal(true);
              }}
            />
          </div>

          {/* BARIS 3: Tutorial & Pengaturan (Tab Indeks Binder Bertumpuk) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <MenuActionButton
              tabLabel={t('mainMenu.tutorialTab', undefined, locale)}
              tabColor="#2D6A4F"
              baseRotation={-0.5}
              title={t('mainMenu.tutorialTitle', undefined, locale)}
              subtitle={t('mainMenu.tutorialSub', undefined, locale)}
              icon={<HelpCircle size={24} className="text-[#2D6A4F]" />}
              iconContainerStyle="bg-[#E8F5E9] border-[#C8E6C9]"
              cardBg="bg-[#FAF6EE]"
              hoverBorder="hover:border-[#2D6A4F]"
              onClick={() => setShowGuideChoice(true)}
            />

            <MenuActionButton
              tabLabel={t('mainMenu.settingsTab', undefined, locale)}
              tabColor="#7C3AED"
              baseRotation={0.7}
              title={t('mainMenu.settingsTitle', undefined, locale)}
              subtitle={t('mainMenu.settingsSub', undefined, locale)}
              icon={<Settings size={24} className="text-[#6B21A8]" />}
              iconContainerStyle="bg-[#F3E8FF] border-[#E9D5FF]"
              cardBg="bg-[#FAF6EE]"
              hoverBorder="hover:border-[#6B21A8]"
              onClick={() => setShowSettings(true)}
            />
          </div>

          {/* CTA Banner: 64 Babak, 16 Hari, 1 Semester! */}
          <div className="flex justify-center items-center pt-2.5">
            <div className="relative group">
              <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 bg-[#D4C3A3] rounded-xl -z-10" />
              <div className="relative flex items-center gap-3.5 px-8 py-2.5 rounded-xl bg-[#FAF6EE] border-2 border-[#D4C3A3] shadow-xs select-none">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]" />
                <span className="text-sm font-black tracking-widest text-[#3D2614] uppercase">
                  {t('mainMenu.ctaBadge', undefined, locale)}
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pojok Bawah Kiri: Teks Info Branch & Versi */}
      <div className="absolute left-8 bottom-6 z-30 pointer-events-none select-none">
        <span className="text-sm font-black tracking-wide text-[#FAF6EE]/90 drop-shadow-[0_2px_4px_rgba(26,15,10,0.95)]">
          {buildMeta.branch}: v{buildMeta.version}
        </span>
      </div>

      {/* Pojok Bawah Kanan: Info Ending Terbuka */}
      <div className="absolute right-12 bottom-6 z-30 pointer-events-auto group">
        <div className="absolute inset-0 translate-x-1 translate-y-1 bg-[#D4C3A3] rounded-xl -z-10 group-hover:translate-x-1.5 group-hover:translate-y-1.5 transition-transform" />
        <button
          type="button"
          onClick={() => {
            soundManager.playSfx('click');
            setCatalogInitialTab('ENDING_CATALOG');
            setShowCatalogModal(true);
          }}
          className="relative flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#FAF6EE] hover:bg-[#F5EFE6] border-2 border-[#D4C3A3] hover:border-[#8C6D53] text-xs text-[#5C3D28] font-bold cursor-pointer transition-all shadow-xs flat-sheen"
          title="Buka Ensiklopedia 10 Ending Mahasiswa"
        >
          <Trophy size={16} className="text-[#B45309]" />
          <span>{t('mainMenu.galleryUnlocked', undefined, locale)}</span>
          <span className="text-xs font-black text-[#3D2614] bg-[#EADBCE] px-2 py-0.5 rounded border border-[#CBB59D]">
            {archive?.unlockedEndings?.length ?? 0} / 10
          </span>
        </button>
      </div>

      {/* Modals Galeri, Arsip, & Panduan */}
      <ArchiveGalleryModal isOpen={showGallery} onClose={() => setShowGallery(false)} />
      <DeckViewerModal
        isOpen={showCatalogModal}
        onClose={() => setShowCatalogModal(false)}
        deck={[]} drawPile={[]} hand={[]} discardPile={[]} exhaustPile={[]}
        initialTab={catalogInitialTab}
        allowRealWorldCatalog={true}
      />
      {showSettings && <AudioSettingsModal onClose={() => setShowSettings(false)} />}
      <TutorialChoiceModal
        isOpen={showGuideChoice}
        onClose={() => setShowGuideChoice(false)}
        onSelectQuickGuide={() => {
          setShowGuideChoice(false);
          setShowTutorial(true);
        }}
        onSelectInteractive={() => {
          setShowGuideChoice(false);
          useGameStore.getState().startTutorialRun();
          onStartInteractiveTutorial?.();
        }}
      />
      <WelcomeOrientationModal
        isOpen={showFirstTimeOrientation}
        onSkip={() => {
          markFirstTimeTutorialPromptSeen();
          setShowFirstTimeOrientation(false);
          setShowSkipTutorialNotice(true);
        }}
        onStartInteractiveTutorial={() => {
          markFirstTimeTutorialPromptSeen();
          setShowFirstTimeOrientation(false);
          useGameStore.getState().startTutorialRun();
          onStartInteractiveTutorial?.();
        }}
        onOpenGuidebook={() => {
          markFirstTimeTutorialPromptSeen();
          setShowFirstTimeOrientation(false);
          setShowTutorial(true);
        }}
        onStartWithCharacter={(charId) => {
          markFirstTimeTutorialPromptSeen();
          setShowFirstTimeOrientation(false);
          if (onSelectRecommendedChar) {
            onSelectRecommendedChar(charId);
          } else {
            onStartNewRun();
          }
        }}
      />
      <TutorialModal isOpen={showTutorial} onClose={() => setShowTutorial(false)} />
      {showBulletinModal && (
        <Suspense fallback={null}>
          <CampusBulletinModal
            isOpen={showBulletinModal}
            onClose={() => setShowBulletinModal(false)}
          />
        </Suspense>
      )}
      {researchConsent === 'UNSET' && (
        <ResearchConsentModal
          onComplete={() => {
            if (!hasSeenFirstTimeTutorialPrompt && archive.completedRuns.length === 0) {
              setShowFirstTimeOrientation(true);
            }
          }}
        />
      )}

      {/* Pemberitahuan saat pemain baru memilih melewati tutorial pertama kali */}
      {showSkipTutorialNotice && (
        <ModalBackdrop zIndex="z-[120]" onClose={() => setShowSkipTutorialNotice(false)}>
          <div className="w-[520px] max-w-[95%] bg-[#FAF6EE] border-2 border-[#8C6D53] rounded-2xl p-6 text-center select-none shadow-xl">
            <h4 className="text-xl font-black text-[#3D2614] mb-2">
              {t('tutorialV2.skipNoticeTitle', undefined, locale)}
            </h4>
            <p className="text-sm font-medium text-[#5C3D24] leading-relaxed mb-6">
              {t('tutorialV2.skipNoticeDesc', undefined, locale)}
            </p>
            <button
              type="button"
              onClick={() => {
                soundManager.playCue('select');
                setShowSkipTutorialNotice(false);
              }}
              className="px-6 py-2.5 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] text-sm font-black tracking-wide cursor-pointer transition-colors flat-sheen"
            >
              {t('tutorialV2.skipNoticeOk', undefined, locale)}
            </button>
          </div>
        </ModalBackdrop>
      )}

      {/* Modal Konfirmasi Reset Semester */}
      {showResetConfirm && (
        <ModalBackdrop zIndex="z-[120]" onClose={() => setShowResetConfirm(false)}>
          <div className="w-[480px] max-w-[95%] bg-[#FAF6EE] border-2 border-[#8C6D53] rounded-2xl p-6 text-center select-none shadow-xl">
            <h4 className="text-xl font-black text-[#3D2614] mb-2">{t('mainMenu.resetConfirmTitle', undefined, locale)}</h4>
            <p className="text-xs text-[#5C3D24] mb-6">
              {t('mainMenu.resetConfirmDesc', undefined, locale)}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundManager.playCue('cancel');
                  setShowResetConfirm(false);
                }}
                className="px-5 py-2.5 rounded-xl border border-[#D4C3A3] bg-[#EADBCE] text-[#5C3D28] text-xs font-bold hover:bg-[#D4C3A3] cursor-pointer"
              >
                {t('mainMenu.resetConfirmCancel', undefined, locale)}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playCue('delete');
                  setShowResetConfirm(false);
                  useGameStore.getState().abandonCurrentRun();
                  onStartNewRun();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#991B1B] text-white text-xs font-black hover:bg-rose-800 cursor-pointer flat-sheen"
              >{t('mainMenu.resetConfirmOk', undefined, locale)}</button>
            </div>
          </div>
        </ModalBackdrop>
      )}

    </div>
  );
};
