// src/screens/CampusEventModal.tsx - Anime Visual Novel Story Prompt with GlassPanel
import React from 'react';
import { motion } from 'framer-motion';
import { MessageSquareQuote, CheckCircle2, Paperclip, Pin } from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { GlassPanel } from '../components/GlassPanel';
import { ModalBackdrop } from '../components/ModalBackdrop';
import { modalVariants } from '../components/motion';
import { getCharacterAsset } from '../data/assetMap';
import eventJson from '../data/event_kampus.json';
import type { CampusEventChoice, CampusEventData, EventId } from '../data/types';
import { getEventConditionDisplay, getCampusEventFeedback, parseSpecialStatus } from '../engine/campusEvent';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tPhase, localizeEvent } from '../engine/i18n';

export interface CampusEventModalProps {
  eventId: EventId | null;
  onClose: () => void;
  onSetInterludeMessage?: (msg: string | null) => void;
}

export const CampusEventModal: React.FC<CampusEventModalProps> = ({
  eventId,
  onClose,
  onSetInterludeMessage,
}) => {
  const currentRun = useGameStore((s) => s.currentRun);
  const resolveCampusEvent = useGameStore((s) => s.resolveCampusEvent);
  const locale = useSettingsStore((s) => s.locale);
  const [isResolving, setIsResolving] = React.useState(false);

  React.useEffect(() => {
    setIsResolving(false);
  }, [eventId]);

  const campusEvents = eventJson as unknown as CampusEventData[];
  const rawEvent = (eventId ? campusEvents.find((e) => e.id === eventId) : null) ?? campusEvents[0];
  const event = localizeEvent(rawEvent, locale);
  const charAsset = getCharacterAsset(currentRun?.characterId ?? 'CHR-01');

  const handleApplyChoice = React.useCallback((choice: CampusEventChoice) => {
    if (isResolving || !currentRun || !eventId) return;

    setIsResolving(true);
    soundManager.playSfx('success');

    const feedback = getCampusEventFeedback(choice, currentRun, locale);
    if (feedback.interludeText) {
      onSetInterludeMessage?.(feedback.interludeText);
    }

    resolveCampusEvent(choice, event.title);
    onClose();
  }, [isResolving, currentRun, eventId, event.title, locale, onSetInterludeMessage, resolveCampusEvent, onClose]);

  // Keyboard accessibility: 1 / A for Choice A, 2 / B for Choice B
  React.useEffect(() => {
    if (!eventId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleApplyChoice(event.choiceA);
      } else if (e.key === '2' || e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        handleApplyChoice(event.choiceB);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [eventId, event, handleApplyChoice]);

  if (!eventId || !currentRun) return null;

  const renderChoiceStatPills = (choice: CampusEventChoice) => {
    const cond = parseSpecialStatus(choice.specialStatus, currentRun.cycle);
    const condDisplay = cond ? getEventConditionDisplay(cond.key, locale) : undefined;
    return (
      <div className="space-y-2.5 pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {choice.progress !== 0 && (
            <span
              className={`px-2 py-0.5 rounded-md text-xs font-black tracking-wide ${
                choice.progress > 0
                  ? 'bg-[#FDF4FF] border border-[#E879F9] text-[#86198F]'
                  : 'bg-[#FEF2F2] border border-[#F87171] text-[#991B1B]'
              }`}
            >
              {choice.progress > 0 ? `+${choice.progress}` : choice.progress} {t('common.progress', undefined, locale)}
            </span>
          )}
          {choice.understanding !== 0 && (
            <span
              className={`px-2 py-0.5 rounded-md text-xs font-black tracking-wide ${
                choice.understanding > 0
                  ? 'bg-[#FFF7ED] border border-[#FB923C] text-[#9A3412]'
                  : 'bg-[#FAF6EE] border border-[#A8A29E] text-[#78716C]'
              }`}
            >
              {choice.understanding > 0 ? `+${choice.understanding}` : choice.understanding} {t('common.understanding', undefined, locale)}
            </span>
          )}
          {choice.energy !== 0 && (
            <span
              className={`px-2 py-0.5 rounded-md text-xs font-black tracking-wide ${
                choice.energy > 0
                  ? 'bg-[#EFF6FF] border border-[#60A5FA] text-[#1E40AF]'
                  : 'bg-[#FAF6EE] border border-[#A8A29E] text-[#3D2614]'
              }`}
            >
              {choice.energy > 0 ? `+${choice.energy}` : choice.energy} {t('common.energy', undefined, locale)}
            </span>
          )}
          {choice.joy !== 0 && (
            <span
              className={`px-2 py-0.5 rounded-md text-xs font-black tracking-wide ${
                choice.joy > 0
                  ? 'bg-[#FEFCE8] border border-[#FACC15] text-[#854D0E]'
                  : 'bg-[#FAF6EE] border border-[#A8A29E] text-[#78716C]'
              }`}
            >
              {choice.joy > 0 ? `+${choice.joy}` : choice.joy} {t('common.joy', undefined, locale)}
            </span>
          )}
          {choice.stress !== 0 && (
            <span
              className={`px-2 py-0.5 rounded-md text-xs font-black tracking-wide ${
                choice.stress < 0
                  ? 'bg-[#F0FDF4] border border-[#4ADE80] text-[#166534]'
                  : 'bg-[#FEF2F2] border border-[#F87171] text-[#991B1B]'
              }`}
            >
                {choice.stress > 0 ? `+${choice.stress}` : choice.stress} {t('common.stress', undefined, locale)}
            </span>
          )}
          {choice.deadlineExtendBabak && choice.deadlineExtendBabak > 0 && (
            <span className="px-2 py-0.5 rounded-md text-xs font-black tracking-wide bg-[#EFF6FF] border border-[#60A5FA] text-[#1E40AF]">
              {t('campusEvent.deadlineExtendPill', { n: choice.deadlineExtendBabak }, locale)}
            </span>
          )}
          {choice.conditionalUnderstandingBonus && (
            <span className="px-2 py-0.5 rounded-md text-xs font-black tracking-wide bg-[#FFF7ED] border border-[#FB923C] text-[#9A3412]">
              {t('campusEvent.conditionalBonusPill', {
                min: choice.conditionalUnderstandingBonus.minCourseUnderstanding,
                und: choice.conditionalUnderstandingBonus.extraUnderstanding,
                joy: choice.conditionalUnderstandingBonus.extraJoy,
              }, locale)}
            </span>
          )}
          {choice.randomOutcome && (
            <span className="px-2 py-0.5 rounded-md text-xs font-black tracking-wide bg-[#FEFCE8] border border-[#FACC15] text-[#854D0E]">
              {t('campusEvent.randomGamblePill', undefined, locale)}
            </span>
          )}
        </div>
        {cond && (
          <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#34D399] text-[#065F46] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black tracking-wide">
                {t('topBar.conditionsTitle', undefined, locale)}: {condDisplay?.title ?? cond.name}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#065F46] text-[#ECFDF5] text-xs font-black">
                {cond.durationTurns} {t('common.phase', undefined, locale)}
              </span>
            </div>
            {condDisplay?.desc && (
              <p className="text-sm font-semibold text-[#064E3B] leading-snug">
                {condDisplay.desc}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <ModalBackdrop zIndex="z-[120]">
      <motion.div
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="w-[1080px] max-w-[95%] select-none pointer-events-auto"
      >
        <GlassPanel
          shape="cutBoth"
          tone="glass-strong"
          className="w-full"
          innerClassName="p-7 flex flex-col gap-5 text-[var(--color-coffee-roast)]"
        >
          {/* 1. Header Banner */}
          <div className="flex items-center justify-between border-b border-[var(--color-coffee-umber)]/20 pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded bg-[var(--color-accent-amber)]/20 border border-[var(--color-accent-amber)]/40 text-xs font-black tracking-widest text-[var(--color-coffee-roast)] uppercase">
                  {t('campusEvent.badge', undefined, locale)}
                </span>
                <span className="text-[var(--color-coffee-umber)]/50 text-xs">·</span>
                <span className="text-xs text-[var(--color-coffee-umber)] font-extrabold">
                  {t('common.cycle', { cycle: currentRun.cycle }, locale)} / 16
                </span>
              </div>
              <h2 className="text-2xl font-black text-[var(--color-coffee-roast)] tracking-wide">
                {event.title}
              </h2>
            </div>

            <div className="text-right">
              <span className="px-3.5 py-1.5 rounded-lg bg-[var(--color-paper-card)] border border-[var(--color-coffee-umber)]/30 text-xs font-black text-[var(--color-coffee-roast)] uppercase tracking-wider block">
                {t('common.phase', undefined, locale)}: {tPhase(currentRun.phase, locale).toUpperCase()}
              </span>
            </div>
          </div>

          {/* 2. Visual Novel Dialogue Area (Narrative) */}
          <div className="flex items-center gap-5 bg-[var(--color-paper-card)] border border-[var(--color-coffee-umber)]/25 rounded-2xl p-5 relative">
            {/* Character Avatar Portrait */}
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-[var(--color-coffee-umber)]/40 bg-white">
                <img
                  src={charAsset.avatar}
                  alt={charAsset.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <span
                className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border border-[var(--color-coffee-roast)] flex items-center justify-center text-xs font-bold text-white shadow"
                style={{ backgroundColor: charAsset.themeColor }}
              >
                ★
              </span>
            </div>

            {/* Narrative Text */}
            <div className="flex-1 pr-8 flex flex-col justify-center min-h-[80px]">
              <span className="text-xs font-black text-[var(--color-burden)] uppercase tracking-widest block mb-1">
                {charAsset.name}:
              </span>
              <p className="text-lg text-[var(--color-coffee-roast)] font-semibold leading-relaxed italic">
                "{event.narrative}"
              </p>
            </div>

            {/* Decorative Quote Icon */}
            <MessageSquareQuote size={26} className="text-[var(--color-coffee-umber)]/25 absolute top-4 right-4 pointer-events-none" />
          </div>

          {/* 3. Decision Choices (Two Stylized Notebook Memo Cards) */}
          <div className="grid grid-cols-2 gap-5 pt-1 pointer-events-auto">
            {/* OPSI A - Warm Amber Coffee Tone with Tape & Clip */}
            <motion.div
              whileHover={{ scale: 1.015, y: -2 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => handleApplyChoice(event.choiceA)}
              className="cursor-pointer group flex flex-col relative pointer-events-auto"
            >
              <div className="h-full p-5 pt-6 rounded-2xl border-2 transition-all flex flex-col justify-between gap-4 relative overflow-hidden shadow-sm border-[var(--color-accent-amber)]/50 hover:border-[var(--color-accent-amber)] bg-[#FAF4EA] hover:bg-[#FFF9F0] hover:shadow-md">
                {/* Visual Accessory: Top Washi Tape (Amber Tan) */}
                <div className="absolute top-0 left-6 w-24 h-3 bg-[#E4C59E]/75 border-b border-[#CFA877]/60 rotate-[-1deg] rounded-b pointer-events-none" />

                {/* Visual Accessory: Metallic Paperclip Top Right */}
                <div className="absolute -top-1.5 right-6 z-20 text-[var(--color-accent-amber)] pointer-events-none drop-shadow-sm rotate-[12deg]">
                  <Paperclip size={24} className="stroke-[2.5]" />
                </div>

                {/* Translucent Watermark Letter A */}
                <span className="absolute -bottom-7 -right-2 text-[125px] font-black pointer-events-none select-none leading-none z-0 text-[var(--color-accent-amber)]/[0.12] group-hover:text-[var(--color-accent-amber)]/[0.22] transition-opacity">
                  A
                </span>

                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3 border-b border-[var(--color-accent-amber)]/25 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-[var(--color-accent-amber)]" />
                      <h3 className="font-black text-xl text-[var(--color-coffee-roast)] leading-snug">
                        {event.choiceA.label || event.choiceA.text}
                      </h3>
                    </div>
                  </div>

                  {event.choiceA.thought && (
                    <div className="p-4 rounded-xl border transition-colors shadow-inner bg-[#F3E8D7]/80 border-[var(--color-accent-amber)]/20 group-hover:bg-[#FBEEDC]">
                      <p className="text-base text-[var(--color-coffee-roast)] italic font-semibold leading-relaxed">
                        "{event.choiceA.thought}"
                      </p>
                    </div>
                  )}

                  {renderChoiceStatPills(event.choiceA)}
                </div>

                {/* Direct Action Button Bar */}
                <div className="relative z-10 overflow-hidden pt-3 border-t border-[var(--color-accent-amber)]/25 text-[var(--color-coffee-dark)] flex items-center justify-between text-sm font-black transition-colors group-hover:text-[#B45309]">
                  <span className="tracking-wide flex items-center gap-1.5 font-black">
                    {t('campusEvent.chooseA', undefined, locale)}
                  </span>
                  <CheckCircle2 size={18} className="text-[var(--color-accent-amber)] group-hover:scale-110 transition-transform" />
                </div>
              </div>
            </motion.div>

            {/* OPSI B - Slate Academic Tan Tone with Pushpin */}
            <motion.div
              whileHover={{ scale: 1.015, y: -2 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => handleApplyChoice(event.choiceB)}
              className="cursor-pointer group flex flex-col relative pointer-events-auto"
            >
              <div className="h-full p-5 pt-6 rounded-2xl border-2 transition-all flex flex-col justify-between gap-4 relative overflow-hidden shadow-sm border-[var(--color-coffee-roast)]/40 hover:border-[var(--color-coffee-roast)] bg-[#F5EFE7] hover:bg-[#FAF5EE] hover:shadow-md">
                {/* Visual Accessory: Top Washi Tape (Cedar Kraft) */}
                <div className="absolute top-0 left-6 w-24 h-3 bg-[#D9C7B5]/85 border-b border-[#B8A28E]/60 rotate-[1deg] rounded-b pointer-events-none" />

                {/* Visual Accessory: Pushpin Top Right */}
                <div className="absolute top-1.5 right-6 z-20 text-[var(--color-leather-cedar)] pointer-events-none drop-shadow-sm rotate-[-15deg]">
                  <Pin size={20} className="fill-[var(--color-leather-cedar)]" />
                </div>

                {/* Translucent Watermark Letter B */}
                <span className="absolute -bottom-7 -right-2 text-[125px] font-black pointer-events-none select-none leading-none z-0 text-[var(--color-coffee-umber)]/[0.12] group-hover:text-[var(--color-coffee-umber)]/[0.22] transition-opacity">
                  B
                </span>

                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3 border-b border-[var(--color-coffee-roast)]/20 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-[var(--color-coffee-roast)]" />
                      <h3 className="font-black text-xl text-[var(--color-coffee-roast)] leading-snug">
                        {event.choiceB.label || event.choiceB.text}
                      </h3>
                    </div>
                  </div>

                  {event.choiceB.thought && (
                    <div className="p-4 rounded-xl border transition-colors shadow-inner bg-[#E8DDD0]/80 border-[var(--color-coffee-roast)]/15 group-hover:bg-[#EFE4D7]">
                      <p className="text-base text-[var(--color-coffee-roast)] italic font-semibold leading-relaxed">
                        "{event.choiceB.thought}"
                      </p>
                    </div>
                  )}

                  {renderChoiceStatPills(event.choiceB)}
                </div>

                {/* Direct Action Button Bar */}
                <div className="relative z-10 overflow-hidden pt-3 border-t border-[var(--color-coffee-roast)]/20 text-[var(--color-coffee-roast)] flex items-center justify-between text-sm font-black transition-colors group-hover:text-[#5C3D28]">
                  <span className="tracking-wide flex items-center gap-1.5 font-black">
                    {t('campusEvent.chooseB', undefined, locale)}
                  </span>
                  <CheckCircle2 size={18} className="text-[var(--color-coffee-roast)] group-hover:scale-110 transition-transform" />
                </div>
              </div>
            </motion.div>
          </div>
        </GlassPanel>
      </motion.div>
    </ModalBackdrop>
  );
};
