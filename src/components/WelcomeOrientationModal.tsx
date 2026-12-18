// src/components/WelcomeOrientationModal.tsx - Friendly 4-Question First-Time Student Orientation & Recommendation
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, BookOpen, ChevronRight, Play, Sparkles, X } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import { ModalBackdrop } from './ModalBackdrop';
import { useSettingsStore } from '../store/useSettingsStore';
import { ANNA_SQUARE_SPRITES } from '../data/annaCompanionData';
import { CHARACTER_ASSETS } from '../data/assetMap';
import charactersData from '../data/karakter.json';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import { WELCOME_ORIENTATION_COPY } from '../data/locales/welcomeOrientationLocales';
import {
  recommendOrientationResult,
  type ChallengeAnswer,
  type DeckExperienceAnswer,
  type OrientationAnswers,
  type PlayerGoalAnswer,
  type StudyHabitAnswer,
} from '../engine/welcomeOrientation';
import type { CharacterId } from '../data/types';

interface WelcomeOrientationModalProps {
  isOpen: boolean;
  onSkip: () => void;
  onStartInteractiveTutorial: () => void;
  onOpenGuidebook: () => void;
  onStartWithCharacter: (characterId: CharacterId) => void;
}

export const WelcomeOrientationModal: React.FC<WelcomeOrientationModalProps> = ({
  isOpen,
  onSkip,
  onStartInteractiveTutorial,
  onOpenGuidebook,
  onStartWithCharacter,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const setRecommendedStarterCharId = useSettingsStore((s) => s.setRecommendedStarterCharId);
  const copy = WELCOME_ORIENTATION_COPY[locale] ?? WELCOME_ORIENTATION_COPY.id;

  const [step, setStep] = useState<number>(1);
  const [answers, setAnswers] = useState<Partial<OrientationAnswers>>({});

  if (!isOpen) return null;

  const handleResetAndSkip = () => {
    soundManager.playSfx('click');
    setRecommendedStarterCharId(null);
    setStep(1);
    setAnswers({});
    onSkip();
  };

  const handleSelectQ1 = (val: DeckExperienceAnswer) => {
    soundManager.playCue('select');
    setAnswers((prev) => ({ ...prev, deckExperience: val }));
    setStep(2);
  };

  const handleSelectQ2 = (val: PlayerGoalAnswer) => {
    soundManager.playCue('select');
    setAnswers((prev) => ({ ...prev, goal: val }));
    setStep(3);
  };

  const handleSelectQ3 = (val: StudyHabitAnswer) => {
    soundManager.playCue('select');
    setAnswers((prev) => ({ ...prev, studyHabit: val }));
    setStep(4);
  };

  const handleSelectQ4 = (val: ChallengeAnswer) => {
    soundManager.playCue('select');
    setAnswers((prev) => ({ ...prev, challenge: val }));
    setStep(5);
  };

  const completedAnswers: OrientationAnswers = {
    deckExperience: answers.deckExperience ?? 'new',
    goal: answers.goal ?? 'both',
    studyHabit: answers.studyHabit ?? 'social',
    challenge: answers.challenge ?? 'balanced',
  };

  const recommendation = step === 5 ? recommendOrientationResult(completedAnswers, locale) : null;
  const recCharId = recommendation?.recommendedCharacterId ?? 'CHR-01';
  const recCharData =
    charactersData.find((c) => c.id === recCharId) ??
    EXPERT_CHARACTERS.find((c) => c.id === recCharId);
  const recCharAsset = CHARACTER_ASSETS[recCharId];

  const currentQuestion =
    step === 1
      ? { title: copy.q1Title, options: copy.q1Options, onPick: handleSelectQ1 }
      : step === 2
      ? { title: copy.q2Title, options: copy.q2Options, onPick: handleSelectQ2 }
      : step === 3
      ? { title: copy.q3Title, options: copy.q3Options, onPick: handleSelectQ3 }
      : { title: copy.q4Title, options: copy.q4Options, onPick: handleSelectQ4 };

  return (
    <ModalBackdrop zIndex="z-50" onClose={handleResetAndSkip}>
      <div className="w-[880px] max-w-[95%] bg-[#FAF6EE] border-2 border-[#8C6D53] rounded-3xl shadow-2xl p-7 flex flex-col justify-between select-none text-[#3D2614]">
        {/* Header with Anna Greeting */}
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#EADBCE] pb-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#8C6D53] bg-[#F5EFE6] shrink-0 shadow-xs">
              <img
                src={step === 5 ? ANNA_SQUARE_SPRITES.celebrate : ANNA_SQUARE_SPRITES.ngomong}
                alt="Anna"
                className="w-full h-full object-cover"
                draggable={false}
              />
            </div>
            <div className="min-w-0">
              <span className="inline-block text-xs font-black tracking-widest text-[#92400E] uppercase px-3 py-0.5 rounded-lg bg-[#FEF3C7] border border-[#FCD34D]">
                {copy.headerTag}
              </span>
              <h3 className="font-black text-2xl text-[#3D2614] mt-1 tracking-wide">
                {step === 5 ? copy.resultTitle : copy.headerTitle}
              </h3>
              <p className="text-sm font-semibold text-[#5C3D24] mt-0.5 leading-snug">
                {step === 5 ? copy.resultSub : copy.annaGreeting}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetAndSkip}
            className="p-2 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] text-[#5C3D24] hover:text-[#3D2614] transition-colors cursor-pointer border border-[#CBB59D] shrink-0"
            aria-label={copy.skipBtn}
          >
            <X size={22} />
          </button>
        </div>

        {/* Body: 4-Question Flow OR Personalized Result */}
        <div className="my-5 min-h-[290px] flex flex-col justify-center">
          <AnimatePresence mode="wait">
            {step <= 4 ? (
              <motion.div
                key={`q-${step}`}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.16 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xl font-black text-[#3D2614]">{currentQuestion.title}</h4>
                  <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-lg bg-[#EADBCE] text-[#5C3D24] shrink-0">
                    {copy.stepCounter.replace('{{step}}', String(step))}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {currentQuestion.options.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => (currentQuestion.onPick as (v: typeof opt.value) => void)(opt.value)}
                      className="w-full text-left px-5 py-3.5 rounded-2xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#D4C3A3] hover:border-[#8C6D53] flex items-center justify-between gap-4 cursor-pointer transition-all group flat-sheen"
                    >
                      <div>
                        <div className="text-base font-black text-[#3D2614]">{opt.label}</div>
                        <div className="text-sm font-medium text-[#7A583A] mt-0.5">{opt.sub}</div>
                      </div>
                      <ChevronRight
                        size={20}
                        className="text-[#8C6D53] group-hover:translate-x-1 transition-transform shrink-0"
                      />
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              recommendation && (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-2 gap-4 items-stretch"
                >
                  {/* Left Card: Recommended Tutorial */}
                  <div className="rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <span className="text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#DBEAFE] text-[#1E3A8A] border border-[#93C5FD]">
                        {copy.tutorialRecLabel}
                      </span>
                      <p className="text-base font-bold text-[#3D2614] leading-relaxed mt-3">
                        {recommendation.tutorialReason}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          soundManager.playCue('select');
                          setRecommendedStarterCharId(recCharId);
                          if (recommendation.recommendedTutorial === 'guidebook') {
                            onOpenGuidebook();
                          } else {
                            onStartInteractiveTutorial();
                          }
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-[#FAF6EE] text-sm font-black tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs flat-sheen"
                      >
                        {recommendation.recommendedTutorial === 'guidebook' ? (
                          <BookOpen size={18} />
                        ) : (
                          <Sparkles size={18} />
                        )}
                        <span>
                          {recommendation.recommendedTutorial === 'guidebook'
                            ? copy.openGuidebookBtn
                            : copy.startInteractiveBtn}
                        </span>
                      </button>

                      {recommendation.recommendedTutorial !== 'guidebook' && (
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playSfx('click');
                            setRecommendedStarterCharId(recCharId);
                            onOpenGuidebook();
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-[#FAF6EE] hover:bg-[#EADBCE] text-[#5C3D24] border border-[#CBB59D] text-xs font-black tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <BookOpen size={14} />
                          <span>{copy.openGuidebookBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right Card: Recommended Starter Character */}
                  <div className="rounded-2xl bg-[#FFFBF5] border-2 border-[#8C6D53] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <span className="text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D]">
                        {copy.charRecLabel}
                      </span>

                      <div className="flex items-center gap-3.5 mt-3">
                        <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#8C6D53] bg-[#F5EFE6] shrink-0">
                          <img
                            src={recCharAsset?.avatar}
                            alt={recCharData?.name ?? recCharId}
                            className="w-full h-full object-cover"
                            draggable={false}
                          />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xl font-black text-[#3D2614] leading-tight">
                            {recCharData?.name ?? recCharAsset?.name}
                          </h4>
                          <p className="text-xs font-bold text-[#7A583A] mt-0.5 truncate">
                            {recCharData?.major} · {recCharData?.traitName}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm font-semibold text-[#5C3D24] leading-relaxed mt-3">
                        {recommendation.characterReason}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playCue('select');
                        setRecommendedStarterCharId(null);
                        onStartWithCharacter(recCharId);
                      }}
                      className="w-full py-3 px-4 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] text-sm font-black tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs flat-sheen"
                    >
                      <Play size={16} fill="currentColor" />
                      <span>
                        {copy.startWithCharBtn.replace('{{name}}', recCharData?.name ?? recCharAsset?.name ?? '')}
                      </span>
                    </button>
                  </div>
                </motion.div>
              )
            )}
          </AnimatePresence>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between pt-3.5 border-t-2 border-[#EADBCE]">
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setStep((s) => Math.max(1, s - 1));
                }}
                className="px-4 py-2 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] text-[#5C3D24] border border-[#D4C3A3] text-sm font-black flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowLeft size={15} />
                <span>{copy.backBtn}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleResetAndSkip}
            className="px-4 py-2 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] text-[#5C3D24] border border-[#CBB59D] text-sm font-black cursor-pointer transition-colors"
          >
            {step === 5 ? copy.chooseSelfBtn : copy.skipBtn}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
};
