// src/screens/AudioSettingsModal.tsx - PG-09 Game, Audio & Preferences Modal (Student Notebook Aesthetic)
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X, RotateCcw, Settings, Maximize, Minimize, Volume2, VolumeX,
  Music, Sparkles,
  BookOpen, Keyboard, Sliders, Radio, ShieldCheck,
} from 'lucide-react';
import { ResearchConsentModal } from '../components/ResearchConsentModal';
import { CreditsTabContent } from '../components/CreditsTabContent';
import { PrivacyLegalTabContent } from '../components/PrivacyLegalTabContent';
import { soundManager } from '../components/AudioPlayer';
import { ModalBackdrop } from '../components/ModalBackdrop';
import { modalVariants } from '../components/motion';
import { toggleFullscreen, isFullscreenActive, addFullscreenChangeListener, isFullscreenSupported } from '../engine/fullscreen';
import { useSettingsStore, type TextSpeed, type AutoPlaySpeed } from '../store/useSettingsStore';
import { LOCALE_OPTIONS, type LocaleId } from '../data/locales/types';
import { LanguageConfirmModal } from '../components/LanguageConfirmModal';
import { AMBIENCE_LIST, AMBIENCE_SUBTITLES, KEYBIND_LABELS } from '../data/settingsConstants';
import { t, tSpeedOption, tAutoPlayDelayOption, tTextScaleOption } from '../engine/i18n';

interface AudioSettingsModalProps {
  onClose: () => void;
}

type SettingsTab = 'DISPLAY' | 'AUDIO' | 'PRIVACY' | 'CREDITS';

const VolumeFader: React.FC<{
  label: string;
  icon: React.ReactNode;
  value: number;
  color: string;
  isMuted?: boolean;
  disabled?: boolean;
  onChange: (val: number) => void;
  extra?: React.ReactNode;
}> = ({ label, icon, value, color, isMuted, disabled, onChange, extra }) => (
  <div>
    <div className="flex justify-between items-center mb-1.5">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-sm font-black text-[#3D2614] uppercase tracking-wide">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-base font-black tabular-nums" style={{ color }}>
          {isMuted ? 'Muted' : `${Math.round(value * 100)}%`}
        </span>
        {extra}
      </div>
    </div>
    <div className="flex items-center gap-3">
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={isMuted ? 0 : value}
        disabled={disabled || isMuted}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="flex-1 cursor-pointer h-3 bg-[#EADBCE] rounded-full disabled:opacity-50"
        style={{ accentColor: color }}
      />
      <div className="flex gap-1">
        {[0, 0.5, 1].map((pct) => (
          <button
            key={pct}
            type="button"
            onClick={() => onChange(pct)}
            className="px-2 py-0.5 rounded text-xs font-black bg-[#FAF6EE] hover:bg-[#EADBCE] text-[#3D2614] border border-[#D4C3A3] cursor-pointer"
          >
            {pct === 0 ? '0%' : `${pct * 100}%`}
          </button>
        ))}
      </div>
    </div>
  </div>
);

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({ onClose }) => {
  const {
    masterVolume,
    bgmVolume,
    sfxVolume,
    isMuted,
    ambiencePreset,
    isFocusDucking,
    isStoryEnabled,
    textSpeed,
    autoPlaySpeed,
    reducedMotion,
    highContrast,
    textScale,
    locale,
    keyBindings,
    researchConsent,
    anonymousUserId,
    declineResearchConsent,
    resetAnonymousUserId,
    setMasterVolume,
    setBgmVolume,
    setSfxVolume,
    toggleMute,
    setAmbiencePreset,
    toggleFocusDucking,
    toggleStoryEnabled,
    setTextSpeed,
    setAutoPlaySpeed,
    toggleReducedMotion,
    toggleHighContrast,
    setTextScale,
    setKeyBinding,
    resetKeyBindings,
    resetToDefaults,
  } = useSettingsStore();

  const [activeTab, setActiveTab] = useState<SettingsTab>('DISPLAY');
  const [isFullscreen, setIsFullscreen] = useState(() => isFullscreenActive());
  const [typingPreviewKey, setTypingPreviewKey] = useState(0);
  const [listeningAction, setListeningAction] = useState<string | null>(null);
  const [pendingLocale, setPendingLocale] = useState<LocaleId | null>(null);
  const [showResearchConsentEditor, setShowResearchConsentEditor] = useState(false);

  useEffect(() => {
    if (!listeningAction) return;
    const handleCaptureKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      let key = e.key;
      if (key === ' ') key = 'Space';
      soundManager.playCue('select');
      setKeyBinding(listeningAction as any, key);
      setListeningAction(null);
    };
    window.addEventListener('keydown', handleCaptureKey, true);
    return () => window.removeEventListener('keydown', handleCaptureKey, true);
  }, [listeningAction, setKeyBinding]);

  const currentStation = AMBIENCE_LIST.find((item) => item.id === ambiencePreset) ?? AMBIENCE_LIST[0];
  const StationIcon = currentStation.icon;

  useEffect(() => {
    return addFullscreenChangeListener((active) => setIsFullscreen(active));
  }, []);

  const handleSliderChange = (setter: (v: number) => void, val: number) => {
    setter(val);
    soundManager.playVolumeFeedback();
  };

  const handleTestSfx = () => {
    soundManager.playSfx('card');
  };

  const handleTriggerTypingPreview = (speed: TextSpeed) => {
    soundManager.playCue('select');
    setTextSpeed(speed);
    setTypingPreviewKey((k) => k + 1);
  };

  return (
    <ModalBackdrop zIndex="z-[120]" onClose={onClose}>
      <motion.div
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="w-[880px] max-w-[95%] select-none"
      >
        <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-3xl p-7 flex flex-col gap-5 shadow-2xl relative overflow-hidden">
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b-2 border-[#EADBCE] pb-4 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#EADBCE] text-[#3D2614] border border-[#CBB59D]">
                <Settings size={22} />
              </div>
              <div>
                <span className="text-xs font-black text-[#8C6D53] tracking-wider uppercase block">
                  {t('settingsModal.subtitle', undefined, locale)}
                </span>
                <h3 className="font-black text-2xl text-[#3D2614] tracking-wide mt-0.5">
                  {t('settingsModal.title', undefined, locale)}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundManager.playCue('close');
                onClose();
              }}
              className="p-2 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] text-[#3D2614] cursor-pointer transition-colors border border-[#D4C3A3] flat-sheen"
              title={t('settingsModal.closeTooltip', undefined, locale)}
            >
              <X size={20} />
            </button>
          </div>

          {/* Binder Tabs Navigation */}
          <div className="flex items-center gap-2 border-b-2 border-[#EADBCE] pb-3 shrink-0">
            {[
              { id: 'DISPLAY' as SettingsTab, label: t('settingsModal.tabDisplay', undefined, locale), icon: Keyboard },
              { id: 'AUDIO' as SettingsTab, label: t('settingsModal.tabAudio', undefined, locale), icon: Sliders },
              { id: 'PRIVACY' as SettingsTab, label: t('settingsModal.tabPrivacy', undefined, locale), icon: ShieldCheck },
              { id: 'CREDITS' as SettingsTab, label: t('settingsModal.tabCredits', undefined, locale), icon: BookOpen },
            ].map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundManager.playCue('select');
                    setActiveTab(tab.id);
                  }}
                  className={`flat-sheen px-4 py-2 rounded-xl text-sm font-black flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer border ${
                    isActive
                      ? 'bg-[#3D2614] text-[#FAF6EE] border-[#8C6D53] shadow-xs'
                      : 'bg-[#F5EFE6] text-[#6F5643] hover:text-[#3D2614] border-[#D4C3A3]'
                  }`}
                >
                  <TabIcon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Body Content */}
          <div className="min-h-[420px] max-h-[500px] overflow-y-auto pr-1 space-y-5">
            {/* TAB 1: AUDIO & SUASANA */}
            {activeTab === 'AUDIO' && (
              <div className="space-y-5">
                {/* 3 Game-Grade Volume Faders */}
                <div className="space-y-4 bg-[#F5EFE6] p-4.5 rounded-2xl border-2 border-[#D4C3A3]">
                  <VolumeFader
                    label={t('settingsModal.masterVol', undefined, locale)}
                    icon={isMuted || masterVolume === 0 ? <VolumeX size={17} className="text-[#B91C1C]" /> : <Volume2 size={17} className="text-[#1D4ED8]" />}
                    value={masterVolume}
                    color="#1D4ED8"
                    isMuted={isMuted}
                    onChange={(val) => handleSliderChange(setMasterVolume, val)}
                  />
                  <div className="pt-2 border-t border-[#D4C3A3]/60">
                    <VolumeFader
                      label={t('settingsModal.bgmVol', undefined, locale)}
                      icon={<Music size={17} className="text-[#B45309]" />}
                      value={bgmVolume}
                      color="#B45309"
                      onChange={(val) => handleSliderChange(setBgmVolume, val)}
                    />
                  </div>
                  <div className="pt-2 border-t border-[#D4C3A3]/60">
                    <VolumeFader
                      label={t('settingsModal.sfxVol', undefined, locale)}
                      icon={<Sparkles size={17} className="text-[#2D6A4F]" />}
                      value={sfxVolume}
                      color="#2D6A4F"
                      onChange={(val) => handleSliderChange(setSfxVolume, val)}
                      extra={
                        <button
                          type="button"
                          onClick={handleTestSfx}
                          className="px-2.5 py-0.5 rounded-lg text-xs font-black bg-[#FAF6EE] hover:bg-[#EADBCE] text-[#2D6A4F] border border-[#2D6A4F]/40 cursor-pointer flex items-center gap-1"
                          title={t('settingsModal.sfxVol', undefined, locale)}
                        >
                          <Volume2 size={13} />
                          <span>SFX</span>
                        </button>
                      }
                    />
                  </div>
                </div>

                {/* Audio Toggles: Mute & Focus Ducking (Positioned directly under Volume Faders) */}
                <div className="grid grid-cols-2 gap-3.5">
                  <div
                    onClick={() => {
                      if (isMuted) soundManager.playCue('toggle-on');
                      else soundManager.playCue('toggle-off');
                      toggleMute();
                    }}
                    className="p-3.5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] hover:border-[#8C6D53] flex items-center justify-between cursor-pointer transition-colors flat-sheen"
                  >
                    <div>
                      <span className="text-xs font-black text-[#3D2614] uppercase tracking-wide block">
                        {t('settingsModal.muteToggle', undefined, locale)}
                      </span>
                      <span className="text-xs font-semibold text-[#6F5643] block mt-0.5">
                        {t('settingsModal.muteDesc', undefined, locale)}
                      </span>
                    </div>
                    <div
                      className={`w-12 h-6.5 rounded-full p-0.5 transition-colors flex items-center ${
                        isMuted ? 'bg-[#B91C1C]' : 'bg-[#D4C3A3]'
                      }`}
                    >
                      <motion.div
                        layout
                        className="w-5 h-5 rounded-full bg-white shadow-xs"
                        style={{ marginLeft: isMuted ? 'auto' : '0' }}
                      />
                    </div>
                  </div>

                  <div
                    onClick={() => {
                      soundManager.playCue(!isFocusDucking ? 'toggle-on' : 'toggle-off');
                      toggleFocusDucking();
                    }}
                    className="p-3.5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] hover:border-[#8C6D53] flex items-center justify-between cursor-pointer transition-colors flat-sheen"
                  >
                    <div>
                      <span className="text-xs font-black text-[#3D2614] uppercase tracking-wide block">
                        {t('settingsModal.duckingToggle', undefined, locale)}
                      </span>
                      <span className="text-xs font-semibold text-[#6F5643] block mt-0.5">
                        {t('settingsModal.duckingDesc', undefined, locale)}
                      </span>
                    </div>
                    <div
                      className={`w-12 h-6.5 rounded-full p-0.5 transition-colors flex items-center ${
                        isFocusDucking ? 'bg-[#2D6A4F]' : 'bg-[#D4C3A3]'
                      }`}
                    >
                      <motion.div
                        layout
                        className="w-5 h-5 rounded-full bg-white shadow-xs"
                        style={{ marginLeft: isFocusDucking ? 'auto' : '0' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Radio Meja Belajar FM Tuner (Vintage Campus Radio) */}
                <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-4.5 text-[#3D2614] shadow-xs relative overflow-hidden">
                  {/* Radio Top Header & Status */}
                  <div className="flex items-center justify-between border-b border-[#EADBCE] pb-3 mb-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-[#EADBCE] border border-[#CBB59D] text-[#3D2614]">
                        <Radio size={18} />
                      </div>
                      <div>
                        <span className="text-xs font-black tracking-wider text-[#8C6D53] uppercase block">
                          {t('settingsModal.radioHeader', undefined, locale)}
                        </span>
                        <h4 className="text-base font-black text-[#3D2614] tracking-wide mt-0.5">
                          {t('settingsModal.radioTitle', undefined, locale)}
                        </h4>
                      </div>
                    </div>

                    {/* Radio Status Display (Tuned + Frequency Display) */}
                    <div className="flex items-center gap-2.5 bg-[#F5EFE6] px-3.5 py-1.5 rounded-xl border border-[#D4C3A3]">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] animate-pulse" />
                        <span className="text-xs font-black text-[#15803D] tracking-wider uppercase">
                          {t('settingsModal.radioTuned', undefined, locale)}
                        </span>
                      </div>
                      <div className="h-4 w-px bg-[#D4C3A3]" />
                      <span className="text-sm font-black text-[#B45309] tracking-wider tabular-nums">
                        {currentStation.frequency}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-black bg-[#EADBCE] text-[#3D2614] uppercase tracking-wider">
                        {t('settingsModal.radioStereo', undefined, locale)}
                      </span>
                    </div>
                  </div>

                  {/* Analog Frequency Scale Bar with Moving Needle */}
                  <div className="mb-4">
                    <div
                      className="relative h-14 bg-[#241711] rounded-xl border-2 border-[#3D2614] px-4 flex items-center justify-between select-none overflow-hidden"
                    >
                      {/* Background Frequency Graduations & Numbers */}
                      <div className="absolute inset-0 flex items-center justify-between px-6 pointer-events-none text-xs font-black text-[#CBB59D] tracking-wider">
                        <span>88</span>
                        <span>92</span>
                        <span>96</span>
                        <span>100</span>
                        <span>104</span>
                        <span>108</span>
                      </div>

                      {/* Graduation Tick Marks Top */}
                      <div className="absolute inset-x-0 top-0 h-2 flex justify-between px-4 pointer-events-none opacity-40">
                        {Array.from({ length: 33 }).map((_, i) => (
                          <div key={i} className={`w-0.5 bg-[#FAF6EE] ${i % 4 === 0 ? 'h-2' : 'h-1'}`} />
                        ))}
                      </div>
                      {/* Graduation Tick Marks Bottom */}
                      <div className="absolute inset-x-0 bottom-0 h-2 flex justify-between px-4 pointer-events-none opacity-40">
                        {Array.from({ length: 33 }).map((_, i) => (
                          <div key={i} className={`w-0.5 bg-[#FAF6EE] ${i % 4 === 0 ? 'h-2' : 'h-1'}`} />
                        ))}
                      </div>

                      {/* Station Frequency Pins on Dial */}
                      {AMBIENCE_LIST.map((station) => (
                        <button
                          key={station.id}
                          type="button"
                          onClick={() => {
                            soundManager.playCue('select');
                            setAmbiencePreset(station.id);
                          }}
                          style={{ left: `${station.needlePercent}%` }}
                          className="absolute -translate-x-1/2 top-1.5 bottom-1.5 px-2 flex flex-col items-center justify-center z-10 group cursor-pointer"
                          title={`Saluran ${station.channel}: ${station.title} (${station.frequency})`}
                        >
                          <div
                            className={`w-2.5 h-2.5 rounded-full transition-transform ${
                              ambiencePreset === station.id
                                ? 'bg-[#FDE68A] ring-2 ring-[#B45309] scale-125'
                                : 'bg-[#5C3D24] group-hover:bg-[#FAF6EE]'
                            }`}
                          />
                        </button>
                      ))}

                      {/* Red Tuning Needle with Spring Motion */}
                      <motion.div
                        animate={{ left: `${currentStation.needlePercent}%` }}
                        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                        className="absolute top-0 bottom-0 w-1 bg-[#EF4444] z-20 pointer-events-none shadow-sm"
                      >
                        <div className="w-3 h-1.5 bg-[#EF4444] rounded-b -translate-x-1" />
                        <div className="w-3 h-1.5 bg-[#EF4444] rounded-t -translate-x-1 absolute bottom-0" />
                      </motion.div>
                    </div>
                  </div>

                  {/* Active Station Display Card & 4 Chunky Push-Buttons */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center">
                    {/* Active Station Display Card (7 cols) */}
                    <div className="md:col-span-7 bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-xl p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-[#FAF6EE] border border-[#CBB59D] flex items-center justify-center text-[#5C3D24] shrink-0">
                          <StationIcon size={22} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#3D2614] text-[#FAF6EE]">
                              {t('settingsModal.channelLabel', { channel: currentStation.channel }, locale)}
                            </span>
                            <span className="text-xs font-black text-[#8C6D53] tabular-nums">
                              {currentStation.frequency}
                            </span>
                          </div>
                          <h5 className="text-base font-black text-[#3D2614] truncate mt-0.5">
                            {currentStation.title}
                          </h5>
                          <p className="text-sm font-medium text-[#6F5643] truncate">
                            {AMBIENCE_SUBTITLES[currentStation.id]?.[locale] ?? currentStation.subtitle}
                          </p>
                        </div>
                      </div>

                      {/* Animated Equalizer Wave */}
                      <div className="flex items-end gap-1 h-5 shrink-0 px-1.5">
                        <span className="w-1 bg-[#B45309] h-5 rounded-full animate-pulse" />
                        <span className="w-1 bg-[#B45309] h-3 rounded-full animate-bounce" />
                        <span className="w-1 bg-[#B45309] h-4 rounded-full animate-pulse" />
                      </div>
                    </div>

                    {/* 4 Chunky Radio Push Buttons: 1, 2, 3, 4 (5 cols) */}
                    <div className="md:col-span-5 grid grid-cols-4 gap-2">
                      {AMBIENCE_LIST.map((item) => {
                        const isSelected = ambiencePreset === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              soundManager.playCue('select');
                              setAmbiencePreset(item.id);
                            }}
                            className={`flat-sheen h-15 rounded-xl font-black flex flex-col items-center justify-center transition-all cursor-pointer border-2 ${
                              isSelected
                                ? 'bg-[#3D2614] text-[#FAF6EE] border-[#8C6D53] shadow-inner translate-y-0.5'
                                : 'bg-[#F5EFE6] hover:bg-[#EADBCE] text-[#3D2614] border-[#D4C3A3] hover:border-[#8C6D53] shadow-xs'
                            }`}
                            title={`Saluran ${item.channel}: ${item.title} (${item.frequency})`}
                          >
                            <span className="text-xl font-black leading-none">{item.channel}</span>
                            <span
                              className={`text-xs font-black mt-1 leading-none ${
                                isSelected ? 'text-[#FDE68A]' : 'text-[#8C6D53]'
                              }`}
                            >
                              {item.frequency.split(' ')[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 1: PERMAINAN & TAMPILAN */}
            {activeTab === 'DISPLAY' && (
              <div className="space-y-5">
                {/* Bahasa Game (Multi-Language Selector) */}
                <div className="p-4.5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-black text-[#3D2614] uppercase tracking-wide block">
                        {t('settingsModal.languageLabel', undefined, locale)} (Language)
                      </span>
                      <span className="text-xs font-semibold text-[#6F5643]">
                        {t('settingsModal.languageDesc', undefined, locale)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {LOCALE_OPTIONS.map((opt) => {
                      const isSelected = locale === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (opt.id === locale) return;
                            soundManager.playCue('select');
                            setPendingLocale(opt.id);
                          }}
                          className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? 'bg-[#3D2614] text-[#FAF6EE] border-[#8C6D53] shadow-md scale-[1.02]'
                              : 'bg-[#FAF6EE] text-[#3D2614] border-[#D4C3A3] hover:border-[#8C6D53]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-base">{opt.flag}</span>
                            <span className={`text-xs font-black uppercase ${isSelected ? 'text-[#FDE68A]' : 'text-[#8C6D53]'}`}>
                              {opt.id}
                            </span>
                          </div>
                          <div className="mt-1">
                            <h6 className="text-sm font-black leading-tight">{opt.nativeLabel}</h6>
                            <p className={`text-xs font-medium mt-0.5 line-clamp-1 ${isSelected ? 'text-[#EADBCE]' : 'text-[#6F5643]'}`}>
                              {opt.tagline}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Fullscreen Mode Card */}
                <div className="p-4.5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-[#3D2614] uppercase tracking-wide">
                        {t('settingsModal.fullscreenTitle', undefined, locale)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-black uppercase tracking-wider border ${
                          isFullscreen
                            ? 'bg-[#2D6A4F]/15 text-[#2D6A4F] border-[#2D6A4F]/30'
                            : 'bg-[#EADBCE] text-[#3D2614] border-[#CBB59D]'
                        }`}
                      >
                        {isFullscreen ? t('common.yes', undefined, locale) : t('common.no', undefined, locale)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#6F5643] mt-1 leading-relaxed max-w-[500px]">
                      {isFullscreen
                        ? t('settingsModal.fullscreenActiveDesc', undefined, locale)
                        : t('settingsModal.fullscreenInactiveDesc', undefined, locale)}
                    </p>
                    {!isFullscreenSupported() && (
                      <span className="text-xs font-bold text-amber-800 block mt-1 italic">
                        * Catatan iOS Safari: Tambahkan web ke Home Screen ('Add to Home Screen') untuk mode layar penuh.
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      soundManager.playCue(isFullscreen ? 'toggle-off' : 'toggle-on');
                      await toggleFullscreen();
                    }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all cursor-pointer shadow-xs active:scale-95 flex items-center gap-2 shrink-0 ${
                      isFullscreen
                        ? 'bg-[#2D6A4F] text-[#FAF6EE] border-[#81C784]'
                        : 'bg-[#3D2614] text-[#FAF6EE] border-[#8C6D53]'
                    }`}
                  >
                    {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                    <span>{isFullscreen ? t('settingsModal.fullscreenExitBtn', undefined, locale) : t('settingsModal.fullscreenEnterBtn', undefined, locale)}</span>
                  </button>
                </div>

                {/* Accessibility Options: Motion, Contrast & Text Scale */}
                <div className="p-4.5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#D4C3A3]/60 pb-2">
                    <Sliders size={18} className="text-[#8C6D53]" />
                    <span className="text-sm font-black text-[#3D2614] uppercase tracking-wide">
                      {t('settingsModal.accessibilityTitle', undefined, locale)}
                    </span>
                  </div>

                  {/* 1. Kurangi Gerakan (Reduced Motion) */}
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="text-sm font-black text-[#3D2614] block">
                        {t('settingsModal.reducedMotionTitle', undefined, locale)}
                      </span>
                      <span className="text-xs font-semibold text-[#6F5643] leading-relaxed block">
                        {t('settingsModal.reducedMotionDesc', undefined, locale)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playCue(reducedMotion ? 'toggle-off' : 'toggle-on');
                        toggleReducedMotion();
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all cursor-pointer shrink-0 ${
                        reducedMotion
                          ? 'bg-[#2D6A4F] text-[#FAF6EE] border-[#81C784]'
                          : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:border-[#8C6D53]'
                      }`}
                    >
                      {reducedMotion ? t('common.yes', undefined, locale) : t('common.no', undefined, locale)}
                    </button>
                  </div>

                  {/* 2. Kontras Tinggi (High Contrast) */}
                  <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#D4C3A3]/50">
                    <div>
                      <span className="text-sm font-black text-[#3D2614] block">
                        {t('settingsModal.highContrastTitle', undefined, locale)}
                      </span>
                      <span className="text-xs font-semibold text-[#6F5643] leading-relaxed block">
                        {t('settingsModal.highContrastDesc', undefined, locale)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playCue(highContrast ? 'toggle-off' : 'toggle-on');
                        toggleHighContrast();
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all cursor-pointer shrink-0 ${
                        highContrast
                          ? 'bg-[#2D6A4F] text-[#FAF6EE] border-[#81C784]'
                          : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:border-[#8C6D53]'
                      }`}
                    >
                      {highContrast ? t('common.yes', undefined, locale) : t('common.no', undefined, locale)}
                    </button>
                  </div>

                  {/* 3. Skala Ukuran Teks (Text Scale Segmented Bar) */}
                  <div className="pt-3 border-t border-[#D4C3A3]/50 space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <span className="text-sm font-black text-[#3D2614] block">
                          {t('settingsModal.textScaleTitle', undefined, locale)}
                        </span>
                        <span className="text-xs font-semibold text-[#6F5643] leading-relaxed block">
                          {t('settingsModal.textScaleDesc', undefined, locale)}
                        </span>
                      </div>
                      <span className="text-xs font-black px-2.5 py-1 rounded-md bg-[#EADBCE] text-[#3D2614] border border-[#CBB59D] uppercase tracking-wider shrink-0">
                        {tTextScaleOption(textScale, locale)}
                      </span>
                    </div>

                    {/* Styled Student Notebook Segmented Slider */}
                    <div className="p-1 rounded-2xl bg-[#EADBCE] border border-[#CBB59D] grid grid-cols-4 gap-1.5 select-none">
                      {(
                        [
                          { id: 'Kecil' as const, pct: '92%' },
                          { id: 'Normal' as const, pct: '100%' },
                          { id: 'Besar' as const, pct: '108%' },
                          { id: 'Ekstra' as const, pct: '116%' },
                        ]
                      ).map((item) => {
                        const isSelected = textScale === item.id;
                        const label = tTextScaleOption(item.id, locale).split(' (')[0];
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              soundManager.playCue('select');
                              setTextScale(item.id);
                            }}
                            className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer border ${
                              isSelected
                                ? 'bg-[#3D2614] text-[#FAF6EE] border-[#8C6D53] shadow-inner font-black'
                                : 'bg-[#FAF6EE] hover:bg-[#F5EFE6] text-[#5C3D24] border-[#D4C3A3] hover:border-[#8C6D53] font-bold shadow-2xs'
                            }`}
                          >
                            <span className="text-xs font-black uppercase tracking-wider leading-tight">
                              {label}
                            </span>
                            <span
                              className={`text-xs font-bold leading-tight mt-0.5 ${
                                isSelected ? 'text-[#FDE68A]' : 'text-[#8C6D53]'
                              }`}
                            >
                              {item.pct}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Mode Adegan Cerita Mahasiswa */}
                <div className="p-4 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <BookOpen size={18} className="text-[#8C6D53]" />
                      <span className="text-sm font-black text-[#3D2614] uppercase tracking-wide">
                        {t('settingsModal.vnStoryTitle', undefined, locale)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#6F5643] mt-1 leading-relaxed max-w-[520px]">
                      {isStoryEnabled
                        ? t('settingsModal.vnStoryActiveDesc', undefined, locale)
                        : t('settingsModal.vnStorySkippedDesc', undefined, locale)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playCue(isStoryEnabled ? 'toggle-off' : 'toggle-on');
                      toggleStoryEnabled();
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0 ${
                      isStoryEnabled
                        ? 'bg-[#2D6A4F] text-[#FAF6EE] border-[#81C784]'
                        : 'bg-[#991B1B] text-[#FAF6EE] border-[#F87171]'
                    }`}
                  >
                    {isStoryEnabled ? t('settingsModal.vnStoryActiveBtn', undefined, locale) : t('settingsModal.vnStorySkippedBtn', undefined, locale)}
                  </button>
                </div>

                {/* Kecepatan Ketik Dialog (Text Speed) */}
                <div className="p-4 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-black text-[#3D2614] uppercase tracking-wide block">
                        {t('settingsModal.textSpeedTitle', undefined, locale)}
                      </span>
                      <span className="text-xs font-semibold text-[#6F5643]">
                        {t('settingsModal.textSpeedDesc', undefined, locale)}
                      </span>
                    </div>
                    <span className="text-xs font-black px-2.5 py-1 rounded-md bg-[#EADBCE] text-[#3D2614] border border-[#CBB59D]">
                      {tSpeedOption(textSpeed, locale)}
                    </span>
                  </div>

                  {/* 3 Speed Options */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['Normal', 'Cepat', 'Instan'] as TextSpeed[]).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => handleTriggerTypingPreview(spd)}
                        className={`flat-sheen py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wide border-2 transition-all cursor-pointer ${
                          textSpeed === spd
                            ? 'bg-[#3D2614] text-[#FAF6EE] border-[#8C6D53]'
                            : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:border-[#8C6D53]'
                        }`}
                      >
                        {tSpeedOption(spd, locale)}
                      </button>
                    ))}
                  </div>

                  {/* Interactive Animated Preview Box */}
                  <div className="bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D4C3A3] mt-2">
                    <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider block mb-1">
                      {t('settingsModal.textSpeedPreviewLabel', undefined, locale)}
                    </span>
                    <p
                      key={typingPreviewKey}
                      className="text-xs font-bold text-[#3D2614] italic leading-relaxed"
                    >
                      {t('settingsModal.textSpeedPreviewSample', undefined, locale)}
                    </p>
                  </div>
                </div>

                {/* Kecepatan Auto-Play Dialog */}
                <div className="p-4 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-black text-[#3D2614] uppercase tracking-wide block">
                        {t('settingsModal.autoPlayTitle', undefined, locale)}
                      </span>
                      <span className="text-xs font-semibold text-[#6F5643]">
                        {t('settingsModal.autoPlayDesc', undefined, locale)}
                      </span>
                    </div>
                    <span className="text-xs font-black px-2.5 py-1 rounded-md bg-[#EADBCE] text-[#3D2614] border border-[#CBB59D]">
                      {tAutoPlayDelayOption(autoPlaySpeed, locale)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {(['Santai', 'Normal', 'Cepat'] as AutoPlaySpeed[]).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => {
                          soundManager.playCue('select');
                          setAutoPlaySpeed(spd);
                        }}
                        className={`flat-sheen py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wide border-2 transition-all cursor-pointer ${
                          autoPlaySpeed === spd
                            ? 'bg-[#3D2614] text-[#FAF6EE] border-[#8C6D53]'
                            : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:border-[#8C6D53]'
                        }`}
                      >
                        {tAutoPlayDelayOption(spd, locale)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive Key Bindings & Shortcuts Editor */}
                <div className="p-4.5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] space-y-3">
                  <div className="flex items-center justify-between border-b border-[#D4C3A3]/60 pb-2">
                    <div className="flex items-center gap-2">
                      <Keyboard size={18} className="text-[#8C6D53]" />
                      <span className="text-sm font-black text-[#3D2614] uppercase tracking-wide">
                        {t('settingsModal.keybindsTitle', undefined, locale)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playCue('undo');
                        resetKeyBindings();
                      }}
                      className="text-xs font-black text-[#8C6D53] hover:text-[#3D2614] underline cursor-pointer"
                    >
                      {t('settingsModal.resetKeybindsBtn', undefined, locale)}
                    </button>
                  </div>

                  <p className="text-xs font-semibold text-[#6F5643] leading-relaxed">
                    {t('settingsModal.keybindsDesc', undefined, locale)}
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {[
                      { action: 'selectCard1' as const, label: 'Pilih Kartu 1' },
                      { action: 'selectCard2' as const, label: 'Pilih Kartu 2' },
                      { action: 'selectCard3' as const, label: 'Pilih Kartu 3' },
                      { action: 'executeAction' as const, label: 'Eksekusi Aksi Terpilih' },
                      { action: 'rerollHand' as const, label: 'Cari Ide Lain (Reroll)' },
                      { action: 'toggleRest' as const, label: 'Istirahat Sejenak' },
                      { action: 'openDossier' as const, label: 'Buka/Tutup Laci Tugas' },
                      { action: 'openDeck' as const, label: 'Buka Ensiklopedia Deck' },
                      { action: 'openLog' as const, label: 'Buka Log Riwayat Aksi' },
                      { action: 'cancelOrPause' as const, label: 'Batal Pilih / Menu Jeda' },
                    ].map(({ action, label }) => {
                      const isListening = listeningAction === action;
                      const boundKey = keyBindings[action] || '';
                      return (
                        <div
                          key={action}
                          className="p-2.5 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] flex items-center justify-between gap-2"
                        >
                          <span className="font-semibold text-[#6F5643] truncate">{KEYBIND_LABELS[action]?.[locale] ?? label}:</span>
                          <button
                            type="button"
                            onClick={() => {
                              soundManager.playCue('select');
                              setListeningAction(isListening ? null : action);
                            }}
                            className={`px-2.5 py-1 rounded-md text-xs font-black uppercase transition-all cursor-pointer shadow-2xs border ${
                              isListening
                                ? 'bg-amber-100 text-amber-900 border-amber-500 animate-pulse'
                                : 'bg-[#EADBCE] hover:bg-[#D4C3A3] text-[#3D2614] border-[#CBB59D]'
                            }`}
                          >
                            {isListening ? t('settingsModal.listeningKey', undefined, locale) : boundKey.toUpperCase()}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: PRIVACY & LEGAL */}
            {activeTab === 'PRIVACY' && (
              <PrivacyLegalTabContent
                locale={locale}
                anonymousUserId={anonymousUserId}
                researchConsent={researchConsent}
                onResetAnonymousUserId={resetAnonymousUserId}
                onDeclineResearchConsent={declineResearchConsent}
                onOpenResearchModal={() => setShowResearchConsentEditor(true)}
              />
            )}

            {/* TAB 5: CREDITS & ATTRIBUTION */}
            {activeTab === 'CREDITS' && (
              <CreditsTabContent locale={locale} />
            )}
          </div>

          {/* Footer Bar: Reset to Defaults & Save Hint */}
          <div className="flex items-center justify-between pt-3.5 border-t-2 border-[#EADBCE] shrink-0">
            <button
              type="button"
              onClick={() => {
                soundManager.playCue('undo');
                resetToDefaults();
              }}
              className="text-xs font-black text-[#8C6D53] hover:text-[#3D2614] flex items-center gap-1.5 cursor-pointer transition-colors p-1"
            >
              <RotateCcw size={15} />
              <span>{t('settingsModal.resetDefaults', undefined, locale)}</span>
            </button>

            <span className="text-xs font-bold text-[#8C6D53]">
              {t('settingsModal.autoSavedHint', undefined, locale)}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Confirmation Modal to switch language & reload cleanly */}
      <LanguageConfirmModal
        isOpen={Boolean(pendingLocale)}
        targetLocale={pendingLocale}
        onClose={() => setPendingLocale(null)}
      />

      {showResearchConsentEditor && (
        <ResearchConsentModal
          initialStep={researchConsent === 'GRANTED' ? 'STEP2' : 'STEP1'}
          onComplete={() => setShowResearchConsentEditor(false)}
        />
      )}
    </ModalBackdrop>
  );
};
