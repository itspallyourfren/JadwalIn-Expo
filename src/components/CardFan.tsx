import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { AnimeCardView } from './AnimeCardView';
import { soundManager } from './AudioPlayer';
import { CardDetailTouchModal } from './CardDetailTouchModal';
import { getClosingPhaseCard } from '../data/closingPhaseCards';
import { getFallacyCard, isFallacyCard } from '../data/fallacyCards';
import { getSenjaNegativeThoughtCard, isSenjaNegativeThoughtCard } from '../data/senjaCards';
import { resolveSenjaMemoryTagStatus } from '../engine/senjaMechanics';
import { getTechniqueDisabledReason, isTechniquePlayable } from '../engine/deck';
import { calcEffectiveCardEnergy, calcEffectiveCardStats, type EffectiveCardStats } from '../engine/technique';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeTechnique } from '../engine/i18n';
import teknikJson from '../data/teknik.json';
import { isSeruniGugupPanggung } from '../engine/seruniMechanics';
import type { KarsaSinId, Phase, SeruniNoteType, TechniqueData, TechniqueId } from '../data/types';

export type CardFanProps = {
  hand: TechniqueId[];
  selectedCardId: TechniqueId | null;
  hoveredCardId?: TechniqueId | null;
  selectedCardIndex?: number | null;
  hoveredCardIndex?: number | null;
  currentEnergy: number;
  currentStress?: number;
  currentPhase?: Phase;
  hasActiveFinalProject?: boolean;
  allowedCardId?: TechniqueId | null;
  characterId?: string;
  isCodeBlue?: boolean;
  isStudyPrevAction?: boolean;
  isTargetTaskLowProgress?: boolean;
  seruniHandNotes?: Array<SeruniNoteType | null>;
  seruniIsScoreReady?: boolean;
  onPlayCard: (id: TechniqueId, handIndex?: number) => void;
  onCancelCard: () => void;
  onHoverCard?: (id: TechniqueId | null, handIndex?: number | null) => void;
};

type PileTransform = { rotate: number; x: number; y: number };

const cardWidth = 330;
const hoverLift = 80;
const pileLift = -255;
const playThresholdY = -80;
const playThresholdVelocity = -500;
const fanSpacing = 210;

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function fanTransform(index: number, count: number, spacing: number) {
  const offset = index - (count - 1) / 2;
  const stepDeg = count > 1 ? 4 : 0;
  const rotate = offset * stepDeg;
  return { rotate, x: offset * spacing, y: Math.abs(rotate) * 1.25 };
}

export const CardFan: React.FC<CardFanProps> = ({
  hand,
  selectedCardId,
  hoveredCardId,
  selectedCardIndex,
  hoveredCardIndex,
  currentEnergy,
  currentStress = 0,
  currentPhase,
  hasActiveFinalProject,
  allowedCardId,
  characterId,
  isCodeBlue,
  isStudyPrevAction,
  isTargetTaskLowProgress,
  seruniHandNotes,
  seruniIsScoreReady,
  onPlayCard,
  onCancelCard,
  onHoverCard,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const locale = useSettingsStore((s) => s.locale);
  const pileTransforms = useRef(new Map<string, PileTransform>());
  const [internalHoveredId, setInternalHoveredId] = useState<TechniqueId | null>(null);
  const [internalHoveredIndex, setInternalHoveredIndex] = useState<number | null>(null);
  const [bumpingIndex, setBumpingIndex] = useState<number | null>(null);
  const [touchInspectCard, setTouchInspectCard] = useState<{
    card: TechniqueData;
    handIndex: number;
    isPlayable: boolean;
    disabledReason: string | null;
    isFree?: boolean;
    effectiveEnergy?: number;
    effectiveStats?: EffectiveCardStats;
    karsaMask?: KarsaSinId | null;
  } | null>(null);
  const run = useGameStore((s) => s.currentRun);
  const allTeknik = teknikJson as TechniqueData[];

  const activeHoveredId = hoveredCardId !== undefined ? hoveredCardId : internalHoveredId;
  const activeHoveredIndex = hoveredCardIndex !== undefined ? hoveredCardIndex : internalHoveredIndex;
  const activeHoveredRef = useRef<{ id: TechniqueId | null; index: number | null }>({
    id: activeHoveredId,
    index: activeHoveredIndex,
  });
  activeHoveredRef.current = { id: activeHoveredId, index: activeHoveredIndex };

  const updateHover = (id: TechniqueId | null, index: number | null = null) => {
    activeHoveredRef.current = { id, index };
    setInternalHoveredId(id);
    setInternalHoveredIndex(index);
    onHoverCard?.(id, index);
  };

  useEffect(() => {
    for (const key of pileTransforms.current.keys()) {
      if (selectedCardIndex === null && key !== selectedCardId) pileTransforms.current.delete(key);
    }
    updateHover(null);
  }, [selectedCardId, selectedCardIndex]);

  useEffect(() => {
    if (activeHoveredId && !hand.includes(activeHoveredId as TechniqueId)) {
      updateHover(null);
    }
  }, [hand, activeHoveredId]);

  useEffect(() => {
    if (hoveredCardId === null && internalHoveredId !== null) {
      setInternalHoveredId(null);
      setInternalHoveredIndex(null);
      activeHoveredRef.current = { id: null, index: null };
    }
  }, [hoveredCardId, internalHoveredId]);

  const cardTransition = shouldReduceMotion
    ? { duration: 0.16, ease: 'easeOut' as const }
    : { damping: 28, mass: 0.9, stiffness: 320, type: 'spring' as const };

  const getPileTransform = (id: string): PileTransform => {
    const existing = pileTransforms.current.get(id);
    if (existing) return existing;
    const created = {
      rotate: randomBetween(-7, 7),
      x: randomBetween(-12, 12),
      y: pileLift + randomBetween(-6, 6),
    };
    pileTransforms.current.set(id, created);
    return created;
  };

  return (
    <div
      className="relative h-[460px] w-full flex items-end justify-center select-none"
      onMouseLeave={() => updateHover(null)}
      onPointerLeave={() => updateHover(null)}
    >
      {characterId === 'CHR-02' && currentPhase === 'Pagi' && hand.length <= 2 && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber-100/95 border border-amber-300 text-amber-900 text-xs font-black tracking-wider uppercase pointer-events-none shadow-xs z-20 flex items-center gap-1.5">
          <span>🌙 {t('cardFan.sluggishMorning', undefined, locale)}</span>
        </div>
      )}
      {characterId === 'CHR-08' && (isCodeBlue || hand.length === 0) && hand.length === 0 && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center p-6 bg-[#FFF1F2] border-2 border-[#E11D48] rounded-2xl shadow-xl max-w-lg text-center z-20 pointer-events-none">
          <div className="flex items-center gap-2 text-[#E11D48] font-black text-lg mb-1.5">
            <span className="text-2xl animate-pulse">🚨</span>
            <span>{t('cardFan.codeBlueTitle', undefined, locale)}</span>
          </div>
          <p className="text-[#881337] text-sm font-semibold leading-relaxed mb-3">
            {t('cardFan.codeBlueDesc', undefined, locale)}
          </p>
          <div className="bg-white/90 rounded-xl px-4 py-2 border border-[#FECDD3] text-xs text-[#9F1239] font-black tracking-wide">
            {t('cardFan.codeBlueAction', undefined, locale)}
          </div>
        </div>
      )}
      {hand.map((cardId, handIndex) => {
        const rawCard = allTeknik.find((t) => t.id === cardId) ?? getFallacyCard(cardId) ?? getClosingPhaseCard(cardId) ?? getSenjaNegativeThoughtCard(cardId);
        if (!rawCard) return null;
        const card = localizeTechnique(rawCard, locale);
        const isNegCard = isSenjaNegativeThoughtCard(cardId);
        const isFallacy = isFallacyCard(cardId) || isNegCard || card.isPlayable === false;

        const isPlayed =
          selectedCardIndex !== undefined && selectedCardIndex !== null
            ? handIndex === selectedCardIndex
            : cardId === selectedCardId;
        const isCardAllowed = allowedCardId === undefined || allowedCardId === null || cardId === allowedCardId;
        const isSenjaTitledActive =
          characterId === 'CHR-14' &&
          (run?.senjaRuminationTurnsLeft ?? 0) === 0 &&
          (run?.senjaTitledFlatOnlyTurns ?? 0) > 0;
        const isFree =
          (!isSenjaTitledActive && card.id === 'TEK_32' && isStudyPrevAction) ||
          (!isSenjaTitledActive && card.id === 'TEK_31' && isTargetTaskLowProgress) ||
          (characterId === 'CHR-09' && card.id === 'TEK_38') ||
          card.id === 'TEK_36';
        const cardKarsaMask =
          characterId === 'CHR-15' && !run?.karsaIsInFinale && !isFallacy
            ? (run?.karsaHandMasks?.[handIndex] ?? null)
            : null;
        const activeDeskTasks = (run?.pinnedTaskIds ?? [])
          .map((pid) => run?.activeTasks?.find((t) => t.id === pid && t.status === 'ACTIVE'))
          .filter((t): t is NonNullable<typeof t> => Boolean(t));
        const selectedTask =
          (run?.selectedTaskId && (run?.pinnedTaskIds ?? []).includes(run.selectedTaskId)
            ? run?.activeTasks?.find((t) => t.id === run.selectedTaskId && t.status === 'ACTIVE')
            : undefined) ?? activeDeskTasks[0];
        const isCourtOrFinale =
          Boolean(run?.karsaIsInFinale) ||
          Boolean(run?.isTheCourt || (run?.courtCards && run.courtCards.length > 0));
        const hasNoDeskTask = Boolean(run && !isCourtOrFinale && activeDeskTasks.length === 0 && card.id !== 'TEK_38');
        const effectiveStats = run
          ? calcEffectiveCardStats(card, run, selectedTask?.id ?? null, isFree, cardKarsaMask, handIndex)
          : undefined;
        const effectiveEnergy = effectiveStats?.energy ?? (run
          ? calcEffectiveCardEnergy(card, run, selectedTask?.id ?? null, isFree, cardKarsaMask)
          : (isFree ? 0 : card.energy));
        const targetCourseUnderstanding = selectedTask && run ? (run.courseUnderstanding[selectedTask.course] ?? 0) : undefined;
        const cardContext = {
          targetTaskScale: selectedTask?.scale,
          targetCourseUnderstanding,
          targetCourseName: selectedTask?.course,
          hasNoDeskTask,
        };
        const isPlayable = isTechniquePlayable(
          card,
          currentEnergy,
          currentPhase ?? 'Pagi',
          !!hasActiveFinalProject,
          allowedCardId,
          characterId,
          isFree,
          effectiveEnergy,
          cardContext
        );
        const disabledReason = !isPlayable
          ? getTechniqueDisabledReason(
              card,
              currentEnergy,
              currentPhase ?? 'Pagi',
              !!hasActiveFinalProject,
              allowedCardId,
              characterId,
              isFree,
              effectiveEnergy,
              cardContext,
              locale
            )
          : null;
        const isHovered =
          activeHoveredIndex !== null
            ? handIndex === activeHoveredIndex
            : cardId === activeHoveredId;

        let target: { rotate: number; scale: number; x: number; y: number };
        let zIndex: number;

        if (isPlayed) {
          const pile = getPileTransform(`${cardId}_${handIndex}`);
          target = { rotate: pile.rotate, scale: 1.05, x: pile.x, y: pile.y };
          // Played card always commands highest z-index
          zIndex = 50;
        } else {
          const dynamicFanSpacing = hand.length >= 6 ? 158 : hand.length >= 5 ? 182 : fanSpacing;
          const fan = fanTransform(handIndex, hand.length, dynamicFanSpacing);
          const hoveredIdx = activeHoveredIndex !== null ? activeHoveredIndex : hand.indexOf(activeHoveredId as TechniqueId);
          const neighborShift =
            hoveredIdx !== -1 && !isHovered
              ? (Math.sign(handIndex - hoveredIdx) * 24) /
                Math.max(1, Math.abs(handIndex - hoveredIdx))
              : 0;

          // When a card is placed on table, suppress extreme hover lifts on remaining hand cards
          const currentLift = selectedCardId ? (isHovered ? 14 : 0) : (isHovered ? hoverLift : 0);

          target = {
            rotate: isHovered ? fan.rotate * 0.25 : fan.rotate,
            scale: isHovered ? (selectedCardId ? 1.03 : 1.08) : 1,
            x: fan.x + neighborShift,
            y: fan.y - currentLift,
          };
          zIndex = selectedCardId
            ? (isHovered ? 20 : 10 + handIndex)
            : (isHovered ? 30 : 10 + handIndex);
        }

        return (
          <motion.div
            key={`${cardId}_${handIndex}`}
            id={hand.indexOf(cardId) === handIndex ? `tutorial-card-${cardId}` : `tutorial-card-${cardId}-${handIndex}`}
            data-card-id={cardId}
            animate={target}
            transition={cardTransition}
            style={{ bottom: isPlayed ? 12 : -30, marginLeft: -cardWidth / 2, zIndex, willChange: 'transform' }}
            className={`absolute left-1/2 transform-gpu ${!isCardAllowed && !isPlayed ? 'opacity-30 pointer-events-none' : ''}`}
          >
            <motion.div
              drag={isPlayed || !isPlayable || isFallacy ? false : 'y'}
              dragConstraints={{ bottom: 0, top: -380 }}
              dragElastic={0.15}
              dragSnapToOrigin
              animate={
                bumpingIndex === handIndex
                  ? { x: [0, -10, 10, -7, 7, -3, 3, 0], rotate: [0, -2.5, 2.5, -1.5, 1.5, 0] }
                  : { x: 0, rotate: 0 }
              }
              transition={bumpingIndex === handIndex ? { duration: 0.34, ease: 'easeInOut' } : undefined}
              style={{ willChange: isPlayed ? 'auto' : 'transform' }}
              onDragEnd={(_e, info) => {
                updateHover(null);
                if (
                  !isFallacy &&
                  (info.offset.y < playThresholdY || info.velocity.y < playThresholdVelocity)
                ) {
                  onPlayCard(cardId, handIndex);
                }
              }}
              onTap={() => {
                if (isFallacy) {
                  soundManager.playCue('close');
                  setBumpingIndex(handIndex);
                  setTimeout(() => {
                    setBumpingIndex((prev) => (prev === handIndex ? null : prev));
                  }, 360);
                  updateHover(cardId, handIndex);
                  return;
                }
                updateHover(null);
                if (isPlayed) {
                  onCancelCard();
                } else if (isPlayable) {
                  // Langsung mainkan/taruh kartu ke meja belajar (zero delay, tanpa double click)
                  onPlayCard(cardId, handIndex);
                } else {
                  // Jika kartu tidak bisa dimainkan (energi kurang / jam tidak cocok), buka modal info penjelas
                  setTouchInspectCard({ card, handIndex, isPlayable, disabledReason, isFree, effectiveEnergy, effectiveStats, karsaMask: cardKarsaMask });
                }
              }}
              onMouseEnter={() => {
                if (!isPlayed) updateHover(cardId, handIndex);
              }}
              onPointerEnter={() => {
                if (!isPlayed) updateHover(cardId, handIndex);
              }}
              onMouseLeave={() => {
                if (
                  activeHoveredRef.current.index === handIndex ||
                  activeHoveredRef.current.id === cardId
                ) {
                  updateHover(null);
                }
              }}
              onPointerLeave={() => {
                if (
                  activeHoveredRef.current.index === handIndex ||
                  activeHoveredRef.current.id === cardId
                ) {
                  updateHover(null);
                }
              }}
              className={`transform-gpu ${
                isPlayed
                  ? 'cursor-pointer'
                  : isPlayable
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-not-allowed'
              }`}
            >
              <AnimeCardView
                card={card}
                isPlayable={isPlayable}
                isPlayed={isPlayed}
                isHovered={isHovered}
                width={cardWidth}
                disabledReason={disabledReason}
                effectiveEnergy={effectiveEnergy}
                effectiveStats={effectiveStats}
                characterId={characterId}
                seruniNote={seruniHandNotes?.[handIndex] ?? null}
                seruniIsScoreReady={Boolean(seruniIsScoreReady)}
                seruniIsGugup={characterId === 'CHR-13' && isSeruniGugupPanggung(currentStress)}
                senjaMemoryStatus={
                  characterId === 'CHR-14' &&
                  (run?.senjaRuminationTurnsLeft ?? 0) > 0 &&
                  run?.senjaMemoryTaggedActive &&
                  !isFallacy
                    ? resolveSenjaMemoryTagStatus(run.stats.stress, effectiveEnergy)
                    : null
                }
                isSenjaForcedCard={
                  characterId === 'CHR-14' &&
                  (run?.senjaRuminationTurnsLeft ?? 0) > 0 &&
                  run?.senjaHelplessnessForcedCardIdx !== null &&
                  run?.senjaHelplessnessForcedCardIdx !== undefined &&
                  handIndex === run.senjaHelplessnessForcedCardIdx
                }
                isSenjaClaustrum={
                  characterId === 'CHR-14' &&
                  (run?.senjaRuminationTurnsLeft ?? 0) > 0 &&
                  Boolean(run?.senjaClaustrumActiveThisTurn) &&
                  !isSenjaNegativeThoughtCard(cardId)
                }
                karsaMask={cardKarsaMask}
                locale={locale}
              />
            </motion.div>

            {/* Tactical Anime RPG Cancel Selection Banner: Positioned safely at TOP of played card */}
            {isPlayed && (
              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="absolute -top-14 left-1/2 -translate-x-1/2 flex items-center justify-center whitespace-nowrap z-50 pointer-events-auto"
              >
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    updateHover(null);
                    onCancelCard();
                  }}
                  className="flat-sheen relative h-12 px-5 rounded-xl bg-[#FAF6EE] hover:bg-[#F5EFE6] border-2 border-[#B91C1C] text-[#B91C1C] cursor-pointer transition-colors flex items-center gap-3 select-none shadow-sm"
                  title="Batalkan pilihan kartu ini (bisa tekan tombol ini, tombol ESC, atau klik kartu langsung)"
                >
                  {/* Emblem Icon */}
                  <div className="w-7 h-7 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] flex items-center justify-center text-[#B91C1C]">
                    <RotateCcw size={16} className="stroke-[2.5]" />
                  </div>

                  {/* Label & Shortcut Badge */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs uppercase tracking-wider font-black text-[#B91C1C]">
                      {t('cardFan.cancelSelect', undefined, locale)}
                    </span>
                    <span className="keyboard-shortcut-badge text-xs font-black px-1.5 py-0.5 rounded bg-[#FEE2E2] text-[#B91C1C] border border-[#FCA5A5]">
                      ESC
                    </span>
                  </div>
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        );
      })}

      {/* Touch Screen Card Detail Inspection Modal */}
      <CardDetailTouchModal
        isOpen={Boolean(touchInspectCard)}
        card={touchInspectCard?.card ?? null}
        isPlayable={touchInspectCard?.isPlayable ?? false}
        disabledReason={touchInspectCard?.disabledReason}
        isFree={touchInspectCard?.isFree}
        effectiveEnergy={touchInspectCard?.effectiveEnergy}
        effectiveStats={touchInspectCard?.effectiveStats}
        isSenjaRumination={characterId === 'CHR-14' ? (run?.senjaRuminationTurnsLeft ?? 0) > 0 : undefined}
        isSenjaTitledActive={characterId === 'CHR-14' && (run?.senjaRuminationTurnsLeft ?? 0) === 0 && (run?.senjaTitledFlatOnlyTurns ?? 0) > 0}
        characterId={characterId}
        karsaMask={touchInspectCard?.karsaMask ?? null}
        isKarsaFinale={Boolean(characterId === 'CHR-15' && run?.karsaIsInFinale)}
        senjaMemoryStatus={
          characterId === 'CHR-14' &&
          (run?.senjaRuminationTurnsLeft ?? 0) > 0 &&
          run?.senjaMemoryTaggedActive &&
          touchInspectCard?.card &&
          !isFallacyCard(touchInspectCard.card.id) &&
          !isSenjaNegativeThoughtCard(touchInspectCard.card.id)
            ? resolveSenjaMemoryTagStatus(run.stats.stress, touchInspectCard.effectiveEnergy ?? touchInspectCard.card.energy)
            : null
        }
        isSenjaForcedCard={
          characterId === 'CHR-14' &&
          (run?.senjaRuminationTurnsLeft ?? 0) > 0 &&
          Boolean(touchInspectCard) &&
          run?.senjaHelplessnessForcedCardIdx !== null &&
          run?.senjaHelplessnessForcedCardIdx !== undefined &&
          touchInspectCard?.handIndex === run.senjaHelplessnessForcedCardIdx
        }
        isSenjaClaustrum={
          characterId === 'CHR-14' &&
          (run?.senjaRuminationTurnsLeft ?? 0) > 0 &&
          Boolean(run?.senjaClaustrumActiveThisTurn) &&
          Boolean(touchInspectCard?.card) &&
          !isSenjaNegativeThoughtCard(touchInspectCard!.card.id)
        }
        onPlaceOnTable={(id) => {
          if (touchInspectCard) {
            onPlayCard(id, touchInspectCard.handIndex);
            setTouchInspectCard(null);
          }
        }}
        onClose={() => setTouchInspectCard(null)}
      />
    </div>
  );
};
