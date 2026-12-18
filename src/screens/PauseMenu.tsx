// src/screens/PauseMenu.tsx — Clean, booth-friendly Pause Menu for Jadwal-In! Expo Version
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  BookOpen,
  RotateCcw,
  User,
  X,
  Settings,
  Info,
  Maximize,
  Minimize,
} from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { GlassPanel } from '../components/GlassPanel';
import { ModalBackdrop } from '../components/ModalBackdrop';
import { modalVariants } from '../components/motion';
import { TutorialModal } from '../components/TutorialModal';
import { AboutJadwalInModal } from '../components/AboutJadwalInModal';
import charactersData from '../data/karakter.json';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import { EXPO_MAX_CYCLES } from '../data/expoConfig';
import { toggleFullscreen, isFullscreenActive, addFullscreenChangeListener } from '../engine/fullscreen';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tPhase } from '../engine/i18n';
import { AudioSettingsModal } from './AudioSettingsModal';

interface PauseMenuProps {
  isOpen: boolean;
  onResume: () => void;
  onQuit: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({ isOpen, onResume, onQuit }) => {
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => isFullscreenActive());
  const locale = useSettingsStore((s) => s.locale);

  useEffect(() => {
    return addFullscreenChangeListener((active) => setIsFullscreen(active));
  }, []);

  const abandonCurrentRun = useGameStore((s) => s.abandonCurrentRun);
  const currentRun = useGameStore((s) => s.currentRun);

  if (!isOpen) return null;

  const characterId = currentRun?.characterId;
  const cycle = currentRun?.cycle ?? 1;
  const phase = currentRun?.phase ?? 'Pagi';
  const character =
    charactersData.find((c) => c.id === characterId) ??
    EXPERT_CHARACTERS.find((c) => c.id === characterId);
  const characterName = character ? character.name : 'Mahasiswa';

  const handleResetPlayer = () => {
    soundManager.playCue('delete');
    abandonCurrentRun();
    onQuit();
  };

  return (
    <ModalBackdrop zIndex="z-[120]" onClose={onResume}>
      <motion.div
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="w-[620px] max-w-[95%]"
      >
        <GlassPanel
          shape="cutBoth"
          tone="glass-strong"
          className="w-full relative"
          innerClassName="p-8 flex flex-col items-center gap-5 relative"
        >
          <button
            type="button"
            onClick={() => {
              soundManager.playCue('close');
              onResume();
            }}
            aria-label={t('pauseMenu.resume', undefined, locale)}
            className="absolute top-5 right-5 w-10 h-10 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#D4C3A3] flex items-center justify-center text-[#3D2614] cursor-pointer"
          >
            <X size={20} />
          </button>

          <div className="text-center space-y-1.5">
            <span className="inline-block px-3 py-1 rounded-md bg-[#3D2614] text-[#FAF6EE] text-xs font-black uppercase tracking-wider">
              {t('expo.badge', undefined, locale)}
            </span>
            <h2 className="text-3xl font-black text-[#3D2614] tracking-wide">
              {t('pauseMenu.title', undefined, locale)}
            </h2>
            <p className="text-base font-bold text-[#7A583A] flex items-center justify-center gap-2">
              <User size={16} />
              <span>{characterName}</span>
              <span>·</span>
              <span>{t('expo.dayCounter', { cycle, max: EXPO_MAX_CYCLES }, locale)}</span>
              <span>·</span>
              <span>{tPhase(phase, locale)}</span>
            </p>
          </div>

          <div className="w-full space-y-3 pt-1">
            <button
              type="button"
              onClick={() => {
                soundManager.playCue('select');
                onResume();
              }}
              className="flat-sheen w-full h-14 rounded-2xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] font-black text-lg flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Play size={22} fill="currentColor" />
              <span>{t('pauseMenu.resume', undefined, locale)}</span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setShowAbout(true);
                }}
                className="flat-sheen h-13 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#3D2614] text-[#3D2614] font-black text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <Info size={19} className="text-[#6B21A8]" />
                <span>{t('expo.home.aboutBtn', undefined, locale)}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setShowSettings(true);
                }}
                className="flat-sheen h-13 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#D4C3A3] text-[#3D2614] font-black text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <Settings size={19} />
                <span>{t('pauseMenu.settings', undefined, locale)}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setShowTutorial(true);
                }}
                className="flat-sheen h-13 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#D4C3A3] text-[#3D2614] font-black text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookOpen size={19} />
                <span>{t('pauseMenu.guide', undefined, locale)}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  void toggleFullscreen();
                }}
                className="flat-sheen h-13 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#D4C3A3] text-[#3D2614] font-black text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                {isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
                <span>{t(isFullscreen ? 'pauseMenu.exitFullscreen' : 'pauseMenu.fullscreen', undefined, locale)}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetPlayer}
              className="flat-sheen w-full h-14 mt-2 rounded-2xl bg-[#FEF2F2] hover:bg-[#FEE2E2] border-2 border-[#EF4444] text-[#991B1B] font-black text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw size={20} />
              <span>{t('expo.resetPlayer', undefined, locale)}</span>
            </button>
          </div>
        </GlassPanel>
      </motion.div>

      {showSettings && <AudioSettingsModal onClose={() => setShowSettings(false)} />}
      <TutorialModal isOpen={showTutorial} onClose={() => setShowTutorial(false)} />
      <AboutJadwalInModal isOpen={showAbout} onClose={() => setShowAbout(false)} />
    </ModalBackdrop>
  );
};
