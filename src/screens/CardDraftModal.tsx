// src/screens/CardDraftModal.tsx - PG-05 Card Drafting Modal with Split-View Detail & Confirmation
import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Clock, CheckCircle2, ArrowRight } from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { ModalBackdrop } from '../components/ModalBackdrop';
import { modalVariants } from '../components/motion';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import teknikJson from '../data/teknik.json';
import type { TechniqueData, TechniqueId } from '../data/types';
import { generateDraftOptions, getCardTier, getCardTierBadgeStyle } from '../engine/deck';
import { buildNextExpoArrivalTask } from '../engine/expoRun';
import { getChapter } from '../engine/formula';
import { createRng } from '../engine/rng';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tTier, tPhase, localizeTechnique } from '../engine/i18n';

type CardDraftModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export const CardDraftModal: React.FC<CardDraftModalProps> = ({ isOpen, onClose }) => {
  const currentRun = useGameStore((s) => s.currentRun);
  const locale = useSettingsStore((s) => s.locale);
  const [selectedCardId, setSelectedCardId] = useState<TechniqueId | null>(null);

  const draftOptions = useMemo<TechniqueData[]>(() => {
    if (!currentRun) return [];
    if (currentRun.isExpoMode && currentRun.expoPendingDraftOptions?.length) {
      const allTek = teknikJson as TechniqueData[];
      return currentRun.expoPendingDraftOptions
        .map((id) => allTek.find((c) => c.id === id))
        .filter((c): c is TechniqueData => Boolean(c));
    }
    const rng = createRng(currentRun.seed + currentRun.cycle * 999);
    const chapter = getChapter(currentRun.cycle);
    return generateDraftOptions(currentRun.deck, rng, undefined, chapter, currentRun.characterId);
  }, [currentRun?.seed, currentRun?.cycle, currentRun?.deck, currentRun?.isExpoMode, currentRun?.expoPendingDraftOptions]);

  const rawSelectedCard = useMemo(
    () => draftOptions.find((c) => c.id === selectedCardId) ?? null,
    [draftOptions, selectedCardId]
  );
  const selectedCard = rawSelectedCard ? localizeTechnique(rawSelectedCard, locale) : null;

  const deckPhaseStats = useMemo(() => {
    const counts = { Bebas: 0, Pagi: 0, Siang: 0, Sore: 0, Malam: 0, total: 0 };
    if (!currentRun?.deck) return counts;
    const allTek = teknikJson as TechniqueData[];
    for (const id of currentRun.deck) {
      const c = allTek.find((t) => t.id === id);
      if (!c) continue;
      counts.total++;
      const req = c.timeRequirement ?? 'Bebas';
      if (req in counts) counts[req as keyof typeof counts]++;
    }
    return counts;
  }, [currentRun?.deck]);

  if (!isOpen || !currentRun) return null;

  const handleSelectCard = (cardId: TechniqueId) => {
    soundManager.playCue('select');
    setSelectedCardId(cardId);
  };

  const handleConfirmPick = () => {
    if (!selectedCardId) return;
    soundManager.playCue('reward');
    const cardId = selectedCardId;
    useGameStore.setState((s) => {
      if (!s.currentRun) return s;
      const isAlreadyInDeck = s.currentRun.deck.includes(cardId);
      const nextHand = s.currentRun.isExpoMode && s.currentRun.hand.length < 4 ? [...s.currentRun.hand, cardId] : s.currentRun.hand;
      let nextTaskArrival = s.currentRun.pendingTaskArrival ?? null;
      let nextSpawnedCount = s.currentRun.expoSpawnedTaskCount ?? s.currentRun.activeTasks.length;
      if (s.currentRun.isExpoMode && s.currentRun.expoPendingTaskAfterDraft && !nextTaskArrival) {
        nextTaskArrival = buildNextExpoArrivalTask(s.currentRun);
        if (nextTaskArrival) nextSpawnedCount = Math.max(nextSpawnedCount, 2);
      }
      return {
        currentRun: {
          ...s.currentRun,
          deck: isAlreadyInDeck ? s.currentRun.deck : [...s.currentRun.deck, cardId],
          drawPile: isAlreadyInDeck ? s.currentRun.drawPile : [...s.currentRun.drawPile, cardId],
          hand: nextHand,
          expoPendingDraftOptions: null,
          expoPendingTaskAfterDraft: false,
          pendingTaskArrival: nextTaskArrival,
          expoSpawnedTaskCount: nextSpawnedCount,
          lastDraftCycle: s.currentRun.cycle,
          decisionStartedAt: Date.now(),
          pendingFloatingAlerts: [
            ...(s.currentRun.pendingFloatingAlerts ?? []),
            { text: `✨ Kartu Baru: ${rawSelectedCard?.name ?? cardId}`, type: 'gain' },
          ],
        },
      };
    });
    setSelectedCardId(null);
    onClose();
  };

  const handleSkip = () => {
    soundManager.playCue('cancel');
    useGameStore.setState((s) => {
      if (!s.currentRun) return s;
      if (s.currentRun.isExpoMode) {
        let nextTaskArrival = s.currentRun.pendingTaskArrival ?? null;
        let nextSpawnedCount = s.currentRun.expoSpawnedTaskCount ?? s.currentRun.activeTasks.length;
        if (s.currentRun.expoPendingTaskAfterDraft && !nextTaskArrival) {
          nextTaskArrival = buildNextExpoArrivalTask(s.currentRun);
          if (nextTaskArrival) nextSpawnedCount = Math.max(nextSpawnedCount, 2);
        }
        return {
          currentRun: {
            ...s.currentRun,
            expoPendingDraftOptions: null,
            expoPendingTaskAfterDraft: false,
            pendingTaskArrival: nextTaskArrival,
            expoSpawnedTaskCount: nextSpawnedCount,
          },
        };
      }
      return {
        currentRun: {
          ...s.currentRun,
          lastDraftCycle: s.currentRun.cycle,
          decisionStartedAt: Date.now(),
        },
      };
    });
    setSelectedCardId(null);
    onClose();
  };

  return (
    <ModalBackdrop zIndex="z-[100]">
      <motion.div
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="w-[1240px] max-w-[95%] select-none"
      >
        <div className="w-full rounded-2xl bg-[var(--color-paper-cream)] border-2 border-[var(--color-coffee-roast)] p-7 flex flex-col gap-5 shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--color-coffee-roast)]/20 pb-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles size={18} className="text-[var(--color-accent-amber)]" />
                <span className="text-xs font-black text-[var(--color-leather-cedar)] uppercase tracking-widest">
                  {t('draftModal.sub', undefined, locale)}
                </span>
              </div>
              <h2 className="text-2xl font-black text-[var(--color-ink)]">
                {t('draftModal.title', undefined, locale)}
              </h2>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <p className="text-xs text-[var(--color-ink-muted)] font-bold max-w-sm text-right">
                {t('draftModal.hint', undefined, locale)}
              </p>
              <div className="flex items-center gap-1.5 flex-wrap justify-end px-3 py-1 rounded-xl bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/25 text-xs font-black text-[var(--color-ink)]">
                <span className="text-[var(--color-leather-cedar)]">
                  {t('docket.deckSummaryLabel', { total: deckPhaseStats.total }, locale)}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--color-paper-white)] border border-[var(--color-coffee-roast)]/20">
                  🕒 {t('common.anytime', undefined, locale)}: {deckPhaseStats.Bebas}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--color-paper-white)] border border-[var(--color-coffee-roast)]/20">
                  🌅 {tPhase('Pagi', locale)}: {deckPhaseStats.Pagi}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--color-paper-white)] border border-[var(--color-coffee-roast)]/20">
                  ☀️ {tPhase('Siang', locale)}: {deckPhaseStats.Siang}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--color-paper-white)] border border-[var(--color-coffee-roast)]/20">
                  🌇 {tPhase('Sore', locale)}: {deckPhaseStats.Sore}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--color-paper-white)] border border-[var(--color-coffee-roast)]/20">
                  🌙 {tPhase('Malam', locale)}: {deckPhaseStats.Malam}
                </span>
              </div>
            </div>
          </div>

          {/* Split-View: Kiri (3 Kartu Opsi) + Kanan (Panel Detail & Konfirmasi) */}
          <div className="grid grid-cols-12 gap-6 items-stretch min-h-[460px]">
            {/* Kolom Kiri: 3 Kartu Drafting (7 Kolom) */}
            <div className="col-span-7 flex flex-col justify-between gap-3">
              <div className="grid grid-cols-3 gap-3.5 h-full items-stretch">
                {draftOptions.map((card) => {
                  const isSelected = selectedCardId === card.id;

                  return (
                    <motion.div
                      key={card.id}
                      whileHover={{ scale: 1.02, y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSelectCard(card.id)}
                      className={`rounded-2xl p-2.5 flex flex-col justify-between cursor-pointer transition-all border-2 select-none relative overflow-hidden flat-sheen ${
                        isSelected
                          ? 'bg-[var(--color-paper-white)] border-[var(--color-accent-amber)] shadow-lg ring-2 ring-[var(--color-accent-amber)]/30'
                          : 'bg-[var(--color-paper-card)] border-[var(--color-coffee-roast)]/30 hover:border-[var(--color-coffee-roast)]'
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute top-0 inset-x-0 h-1.5 bg-[var(--color-accent-amber)]" />
                      )}

                      <div className="w-full flex items-center justify-center mb-1.5 pointer-events-none overflow-visible">
                        <FigmaCardView
                          card={card}
                          width={192}
                        />
                      </div>

                      <div className="text-center mt-0.5">
                        <span className={`inline-block text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded border mb-0.5 ${getCardTierBadgeStyle(card.rarity)}`}>
                          {tTier(getCardTier(card.rarity), locale)}
                        </span>
                        <h4 className="font-black text-sm text-[var(--color-ink)] truncate leading-tight">
                          {localizeTechnique(card, locale).name}
                        </h4>
                      </div>

                      <div className="mt-1.5 pt-1.5 border-t border-[var(--color-coffee-roast)]/15 flex items-center justify-center">
                        <span
                          className={`text-xs font-black uppercase tracking-wider py-1 px-3 rounded-lg w-full text-center transition-colors ${
                            isSelected
                              ? 'bg-[var(--color-coffee-roast)] text-[var(--color-paper-cream)]'
                              : 'bg-[var(--color-paper-warm)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                          }`}
                        >
                          {isSelected ? t('draftModal.selectedBtn', undefined, locale) : t('draftModal.inspectBtn', undefined, locale)}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Tombol Lewati di Bawah Kolom Kiri */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSkip}
                  className="px-5 py-2.5 rounded-xl bg-[var(--color-paper-card)] hover:bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 text-xs font-black text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer transition-colors flat-sheen"
                >
                  {t('draftModal.skipBtn', undefined, locale)}
                </button>
              </div>
            </div>

            {/* Kolom Kanan: Panel Detail Kartu & Tombol Konfirmasi (5 Kolom) */}
            <div className="col-span-5 rounded-2xl bg-[var(--color-paper-white)] border-2 border-[var(--color-coffee-roast)]/30 p-5 flex flex-col justify-between shadow-xs">
              <AnimatePresence mode="wait">
                {selectedCard ? (
                  <motion.div
                    key={selectedCard.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.15 }}
                    className="flex flex-col justify-between h-full"
                  >
                    <div>
                      {/* Header Kartu */}
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--color-coffee-roast)]/20">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-leather-cedar)] mb-0.5">
                            <span className={`px-2 py-0.5 rounded border font-black text-xs uppercase ${getCardTierBadgeStyle(selectedCard.rarity)}`}>
                              {tTier(getCardTier(selectedCard.rarity), locale)}
                            </span>
                          </div>
                          <h3 className="text-xl font-black text-[var(--color-ink)] leading-tight">
                            {selectedCard.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-bold text-[var(--color-ink)] bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 px-2.5 py-1 rounded-lg shrink-0">
                          <Clock size={13} className="text-[var(--color-leather-cedar)]" />
                          <span>
                            {selectedCard.timeRequirement === 'Bebas'
                              ? t('common.anytime', undefined, locale)
                              : `${t('common.phase', undefined, locale)} ${tPhase(selectedCard.timeRequirement, locale)}`}
                          </span>
                        </div>
                      </div>

                      {/* Stat Grid: Energi, Joy, Stres */}
                      <div className="grid grid-cols-3 gap-2 py-3 border-b border-[var(--color-coffee-roast)]/20 text-center">
                        <div className="bg-blue-50/80 border border-blue-200 rounded-lg p-1.5">
                          <span className="block text-xs font-black text-blue-900 leading-none mb-1">{t('common.energy', undefined, locale).toUpperCase()}</span>
                          <span className="text-base font-black text-blue-700">
                            {selectedCard.energy > 0 ? `+${selectedCard.energy}` : selectedCard.energy}
                          </span>
                        </div>
                        <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-1.5">
                          <span className="block text-xs font-black text-amber-900 leading-none mb-1">{t('common.joy', undefined, locale).toUpperCase()}</span>
                          <span className="text-base font-black text-amber-700">
                            {selectedCard.joy > 0 ? `+${selectedCard.joy}` : selectedCard.joy}
                          </span>
                        </div>
                        <div className="bg-rose-50/80 border border-rose-200 rounded-lg p-1.5">
                          <span className="block text-xs font-black text-rose-900 leading-none mb-1">{t('common.stress', undefined, locale).toUpperCase()}</span>
                          <span className="text-base font-black text-rose-700">
                            {selectedCard.stress > 0 ? `+${selectedCard.stress}` : selectedCard.stress}
                          </span>
                        </div>
                      </div>

                      {/* Output Grid: Pemahaman & Progres */}
                      <div className="grid grid-cols-2 gap-2 py-3 border-b border-[var(--color-coffee-roast)]/20">
                        <div className="bg-emerald-50/80 border border-emerald-200 rounded-lg px-3 py-1.5 flex justify-between items-center">
                          <span className="text-xs font-bold text-emerald-900">{t('common.understanding', undefined, locale)}</span>
                          <span className="text-sm font-black text-emerald-700">+{selectedCard.understanding} pt</span>
                        </div>
                        <div className="bg-amber-50/80 border border-amber-200 rounded-lg px-3 py-1.5 flex justify-between items-center">
                          <span className="text-xs font-bold text-amber-900">{t('common.progress', undefined, locale)}</span>
                          <span className="text-sm font-black text-amber-700">+{selectedCard.progress} pt</span>
                        </div>
                      </div>

                      {/* Efek Khusus Kartu */}
                      <div className="py-3 max-h-[160px] overflow-y-auto pr-1">
                        {selectedCard.specialEffect ? (
                          <div className="bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 rounded-lg p-2.5 text-xs flex items-start gap-2 shadow-xs">
                            <Sparkles size={14} className="text-[#B45309] shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <span className="font-black text-xs text-[var(--color-coffee-roast)] uppercase tracking-wider block mb-0.5">
                                {t('cardInspector.specialEffectTitle', undefined, locale)}
                              </span>
                              <span className="text-sm text-[var(--color-ink)] font-semibold leading-relaxed block whitespace-pre-line">
                                {selectedCard.specialEffect}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-[var(--color-ink-muted)] italic py-1">
                            {t('cardInspector.noSpecialEffect', undefined, locale)}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Tombol Konfirmasi Final (Step 2) */}
                    <div className="pt-3 border-t border-[var(--color-coffee-roast)]/20">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleConfirmPick}
                        className="w-full py-3.5 px-4 rounded-xl bg-[var(--color-coffee-roast)] hover:bg-[var(--color-coffee-umber)] text-[var(--color-paper-cream)] font-black text-base tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-md flat-sheen"
                      >
                        <CheckCircle2 size={18} className="text-[var(--color-accent-amber)]" />
                        <span>{t('draftModal.confirmBtn', undefined, locale)}: {selectedCard.name.toUpperCase()}</span>
                        <ArrowRight size={16} />
                      </motion.button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty-state"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center h-full text-center p-6 text-[var(--color-ink-muted)]"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 flex items-center justify-center mb-3 text-[var(--color-coffee-roast)]">
                      <Sparkles size={24} />
                    </div>
                    <h4 className="font-black text-base text-[var(--color-ink)] mb-1">
                      {t('draftModal.emptyTitle', undefined, locale)}
                    </h4>
                    <p className="text-sm leading-relaxed max-w-xs font-semibold">
                      {t('draftModal.emptyDesc', undefined, locale)}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>
    </ModalBackdrop>
  );
};
