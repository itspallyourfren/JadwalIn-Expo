// src/screens/DeckThinningModal.tsx - PG-06 Deck Thinning Full Grid Album + Pop-up Detail 2-Click + Skip Confirm (Wide Landscape)
import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, X, Clock, Sparkles, AlertTriangle, ArrowRight, RotateCcw, Lock } from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { ModalBackdrop } from '../components/ModalBackdrop';
import { modalVariants } from '../components/motion';
import { getClosingPhaseCard } from '../data/closingPhaseCards';
import { getFallacyCard, isFallacyCard } from '../data/fallacyCards';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import teknikJson from '../data/teknik.json';
import type { ActiveRunState, TechniqueData, TechniqueId } from '../data/types';
import { canThinTechnique, drawCards, getCardTier, getCardTierBadgeStyle, isCharacterExclusiveTechnique } from '../engine/deck';
import { createRng } from '../engine/rng';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tTier, tPhase, localizeTechnique } from '../engine/i18n';
import { evaluateRuntimeAchievements } from '../engine/achievement';
import { triggerAchievementUnlock } from '../store/achievementActionsHelper';
import type { AchievementId } from '../data/types';

type DeckThinningModalProps = {
  isOpen: boolean;
  onClose: () => void;
  run?: ActiveRunState | null;
};

export const DeckThinningModal: React.FC<DeckThinningModalProps> = ({ isOpen, onClose, run: propRun }) => {
  const storeRun = useGameStore((s) => s.currentRun);
  const currentRun = propRun !== undefined ? propRun : storeRun;
  const locale = useSettingsStore((s) => s.locale);
  const [selectedCardId, setSelectedCardId] = useState<TechniqueId | null>(null);
  const [isDeleteConfirming, setIsDeleteConfirming] = useState<boolean>(false);
  const [isSkipConfirming, setIsSkipConfirming] = useState<boolean>(false);

  const deckCards = useMemo(() => {
    if (!currentRun?.deck) return [];
    return currentRun.deck
      .map((id) => (teknikJson as TechniqueData[]).find((t) => t && t.id === id) ?? getFallacyCard(id) ?? getClosingPhaseCard(id))
      .filter((c): c is TechniqueData => Boolean(c))
      .map((c) => localizeTechnique(c, locale));
  }, [currentRun?.deck, locale]);

  const selectedCard = useMemo(
    () => (selectedCardId ? deckCards.find((c) => c.id === selectedCardId) ?? null : null),
    [deckCards, selectedCardId]
  );

  if (!isOpen || !currentRun) return null;

  const handleOpenCardDetail = (cardId: TechniqueId) => {
    soundManager.playCue('select');
    setSelectedCardId(cardId);
    setIsDeleteConfirming(false);
  };

  const handleCloseCardDetail = () => {
    soundManager.playCue('close');
    setSelectedCardId(null);
    setIsDeleteConfirming(false);
  };

  const handleConfirmRemove = () => {
    if (!selectedCardId) return;
    const check = canThinTechnique(selectedCardId, currentRun.deck);
    if (!check.canThin) return;
    const cardId = selectedCardId;
    soundManager.playCue('delete');

    useGameStore.setState((s) => {
      if (!s.currentRun) return s;
      const nextDeck = [...s.currentRun.deck];
      const idx = nextDeck.indexOf(cardId);
      if (idx !== -1) nextDeck.splice(idx, 1);

      let nextDraw = [...s.currentRun.drawPile];
      const drawIdx = nextDraw.indexOf(cardId);
      if (drawIdx !== -1) nextDraw.splice(drawIdx, 1);

      let nextDiscard = [...s.currentRun.discardPile];
      const discardIdx = nextDiscard.indexOf(cardId);
      if (discardIdx !== -1) nextDiscard.splice(discardIdx, 1);

      const nextHand = [...s.currentRun.hand];
      const handIdx = nextHand.indexOf(cardId);
      let nextRngState = s.currentRun.rngState;

      if (handIdx !== -1) {
        nextHand.splice(handIdx, 1);
        const isNindyaStudio = s.currentRun.characterId === 'CHR-11' && s.currentRun.isStudioCharrette;
        if (!isNindyaStudio) {
          nextRngState = ((s.currentRun.rngState ?? s.currentRun.seed) + 31) >>> 0;
          const rng = createRng(nextRngState);
          let replacement = drawCards(nextDraw, nextDiscard, 1, rng, s.currentRun.phase);
          if (replacement.drawn.length === 0 && (nextDraw.length > 0 || nextDiscard.length > 0)) {
            replacement = drawCards(nextDraw, nextDiscard, 1, rng, undefined);
          }
          if (replacement.drawn.length > 0) {
            nextHand.push(...replacement.drawn);
            nextDraw = replacement.drawPile;
            nextDiscard = replacement.discardPile;
          }
        }
      }

      const isFallacy = cardId.startsWith('FAL_');
      const nextThinnedCount = (s.currentRun.thinnedFallacyCount ?? 0) + (isFallacy ? 1 : 0);
      const nextThinnedUnique = isFallacy
        ? Array.from(new Set([...(s.currentRun.thinnedUniqueFallacies ?? []), cardId]))
        : (s.currentRun.thinnedUniqueFallacies ?? []);

      const nextRunState = {
        ...s.currentRun,
        rngState: nextRngState,
        deck: nextDeck,
        drawPile: nextDraw,
        discardPile: nextDiscard,
        hand: nextHand,
        thinningUsed: true,
        thinnedFallacyCount: nextThinnedCount,
        thinnedUniqueFallacies: nextThinnedUnique,
        decisionStartedAt: Date.now(),
        pendingFloatingAlerts: [
          ...(s.currentRun.pendingFloatingAlerts ?? []),
          isFallacy
            ? { text: `✨ Kesesatan Logika Dihapus: ${selectedCard?.name ?? cardId}`, type: 'gain' as const }
            : { text: `🗑️ Rapikan Catatan: ${selectedCard?.name ?? cardId} Dibuang`, type: 'info' as const },
        ],
      };

      const unlockedSet = new Set<AchievementId>(s.archive.unlockedAchievements ?? []);
      const newlyUnlocked = evaluateRuntimeAchievements(nextRunState, unlockedSet, {
        actionType: 'THINNING',
        thinnedFallacyId: cardId,
      });

      if (newlyUnlocked.length > 0) {
        setTimeout(() => {
          triggerAchievementUnlock(newlyUnlocked, useGameStore.getState, useGameStore.setState);
        }, 100);
      }

      return {
        currentRun: nextRunState,
      };
    });

    setSelectedCardId(null);
    setIsDeleteConfirming(false);
    onClose();
  };

  const handleConfirmSkip = () => {
    soundManager.playSfx('click');
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? { ...s.currentRun, thinningUsed: true, decisionStartedAt: Date.now() }
        : null,
    }));
    setIsSkipConfirming(false);
    setSelectedCardId(null);
    setIsDeleteConfirming(false);
    onClose();
  };

  return (
    <>
      {/* 1. Modal Utama: Album Grid Penuh (Master View 4-Kolom) */}
      <ModalBackdrop zIndex="z-[100]">
        <motion.div
          variants={modalVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="w-[1320px] max-w-[95%] h-[860px] max-h-[900px] select-none"
        >
          <div className="w-full h-full rounded-2xl bg-[var(--color-paper-cream)] border-2 border-[var(--color-coffee-roast)] p-6 shadow-2xl relative overflow-hidden flex flex-col justify-between gap-4">
            {/* Header Utama */}
            <div className="flex items-center justify-between border-b border-[var(--color-coffee-roast)]/20 pb-3 shrink-0">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Trash2 size={18} className="text-[var(--color-leather-cedar)]" />
                  <span className="text-xs font-black text-[var(--color-leather-cedar)] uppercase tracking-widest">
                    {t('thinningModal.sub', undefined, locale)}
                  </span>
                </div>
                <h2 className="text-2xl md:text-3xl font-black text-[var(--color-ink)]">
                  {t('thinningModal.title', undefined, locale)}
                </h2>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-[var(--color-ink-muted)] font-bold hidden md:inline">
                  {t('thinningModal.tapHint', undefined, locale)}
                </span>
                <button
                  type="button"
                  onClick={() => setIsSkipConfirming(true)}
                  className="p-2.5 rounded-xl bg-[var(--color-paper-card)] hover:bg-[var(--color-paper-warm)] text-[var(--color-coffee-umber)] cursor-pointer transition-colors border border-[var(--color-coffee-roast)]/30"
                  title={t('thinningModal.skipBtn', undefined, locale)}
                >
                  <X size={22} />
                </button>
              </div>
            </div>

            {/* Album Grid Penuh 4-Kolom (Scrollable, Proporsional 3:4) */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-2 rounded-xl border border-[var(--color-coffee-roast)]/20 bg-[var(--color-paper-card)]/40 p-4">
              <div className="grid grid-cols-4 gap-4">
                {deckCards.map((card, idx) => {
                  const isExclusive = isCharacterExclusiveTechnique(card.id);
                  const isFallacy = isFallacyCard(card.id);

                  return (
                    <motion.div
                      key={`${card.id}-${idx}`}
                      whileHover={{ scale: 1.03, y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleOpenCardDetail(card.id)}
                      className={`p-3.5 rounded-2xl flex flex-col justify-between transition-all cursor-pointer border-2 shadow-xs relative overflow-hidden flat-sheen select-none ${
                        isExclusive
                          ? 'bg-[var(--color-paper-cream)] border-amber-400/80 hover:border-amber-500'
                          : isFallacy
                          ? 'bg-[#FEF2F2] border-red-400 hover:border-red-600'
                          : 'bg-[var(--color-paper-card)] border-[var(--color-coffee-roast)]/30 hover:border-[var(--color-coffee-roast)] hover:bg-[var(--color-paper-white)]'
                      }`}
                    >
                      <div>
                        {/* Badge Eksklusif Karakter jika Terkunci */}
                        {isExclusive && (
                          <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 bg-amber-100 border border-amber-300 text-amber-900 text-xs font-black px-2 py-0.5 rounded-md shadow-xs">
                            <Lock size={10} className="text-amber-800" />
                            <span>{t('thinningModal.exclusiveBadge', undefined, locale)}</span>
                          </div>
                        )}

                        {/* Gambar Fisik Kartu Tegak (Uncropped) */}
                        <div className="w-full flex items-center justify-center mb-2.5 pointer-events-none overflow-visible">
                          <FigmaCardView
                            card={card}
                            width={216}
                          />
                        </div>

                        {/* Rarity & Biaya Energi */}
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span className={`text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded border ${isFallacy ? 'bg-red-100 text-red-900 border-red-300' : getCardTierBadgeStyle(card.rarity)}`}>
                            {isFallacy ? t('cardInspector.fallacyBadge', undefined, locale) : tTier(getCardTier(card.rarity), locale)}
                          </span>
                          <span className={`text-xs font-black px-2 py-0.5 rounded border ${isFallacy ? 'text-red-900 bg-red-50 border-red-200' : 'text-blue-900 bg-blue-50 border-blue-200'}`}>
                            {isFallacy ? t('cardInspector.fallacyBadge', undefined, locale) : `⚡ ${card.energy}`}
                          </span>
                        </div>

                        <h4 className="font-black text-base text-[var(--color-ink)] truncate leading-tight">
                          {card.name}
                        </h4>
                      </div>

                      {/* Tombol Periksa */}
                      <div className="mt-3.5 pt-2.5 border-t border-[var(--color-coffee-roast)]/15">
                        {isExclusive ? (
                          <span className="text-xs font-black uppercase tracking-wider py-2 px-2.5 rounded-lg w-full flex items-center justify-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-900">
                            <Lock size={12} className="text-amber-800" />
                            <span>{t('thinningModal.exclusiveLocked', undefined, locale)}</span>
                          </span>
                        ) : (
                          <span className="text-xs font-black uppercase tracking-wider py-2 px-2.5 rounded-lg w-full block text-center bg-[var(--color-paper-warm)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors">
                            {t('thinningModal.inspectRemove', undefined, locale)}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Footer Modal Utama */}
            <div className="flex items-center justify-between pt-1 border-t border-[var(--color-coffee-roast)]/20 text-sm text-[var(--color-ink-muted)] shrink-0">
              <span className="font-bold">
                {t('thinningModal.totalStoredPrefix', undefined, locale)}
                <span className="font-black text-base text-[var(--color-ink)]">{deckCards.length}</span>
                {t('thinningModal.minCardsNote', undefined, locale)}
              </span>
              <button
                type="button"
                onClick={() => setIsSkipConfirming(true)}
                className="px-6 py-3 rounded-xl bg-[var(--color-paper-card)] hover:bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 text-sm font-black text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer transition-colors flat-sheen"
              >
                {t('thinningModal.skipBtn', undefined, locale)}
              </button>
            </div>
          </div>
        </motion.div>
      </ModalBackdrop>

      {/* 2. Pop-up Detail Kartu (Wide Landscape: Gambar Kartu Lebih Besar, Tanpa Scroll Deskripsi, Stat Seimbang) */}
      <AnimatePresence>
        {selectedCard && (
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 select-none"
            onClick={(e) => {
              if (e.target === e.currentTarget) handleCloseCardDetail();
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="w-[1140px] max-w-[95%] rounded-2xl bg-[var(--color-paper-cream)] border-2 border-[var(--color-coffee-roast)] p-7 shadow-2xl relative flex flex-col gap-6"
            >
              {/* Header Pop-up Detail */}
              <div className="flex items-center justify-between border-b border-[var(--color-coffee-roast)]/20 pb-3">
                {isCharacterExclusiveTechnique(selectedCard.id) ? (
                  <div className="flex items-center gap-2">
                    <Lock size={18} className="text-amber-700" />
                    <span className="text-sm font-black text-amber-900 uppercase tracking-wider">
                      {t('thinningModal.detailExclusiveHeader', undefined, locale)}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Trash2 size={18} className="text-rose-700" />
                    <span className="text-sm font-black text-[var(--color-leather-cedar)] uppercase tracking-wider">
                      {t('thinningModal.detailReviewHeader', undefined, locale)}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleCloseCardDetail}
                  className="p-2 rounded-lg bg-[var(--color-paper-card)] hover:bg-[var(--color-paper-warm)] text-[var(--color-coffee-umber)] cursor-pointer transition-colors border border-[var(--color-coffee-roast)]/30"
                  title={t('thinningModal.closeDetails', undefined, locale)}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Body Split Kiri-Kanan (Wide Format) */}
              <div className="grid grid-cols-12 gap-8 items-stretch">
                {/* Kolom Kiri: Kartu Fisik Utuh Jauh Lebih Besar */}
                <div className="col-span-5 flex flex-col items-center justify-center py-1">
                  <div className="w-full max-w-[340px] flex items-center justify-center pointer-events-none overflow-visible">
                    <FigmaCardView
                      card={selectedCard}
                      width={320}
                    />
                  </div>
                  <div className="mt-3.5 flex items-center gap-1.5 text-sm font-bold text-[var(--color-ink)] bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 py-1.5 px-4 rounded-xl">
                    <Clock size={15} className="text-[var(--color-leather-cedar)]" />
                    <span>{t('thinningModal.timePrefix', undefined, locale)}{selectedCard.timeRequirement === 'Bebas' ? t('common.anytime', undefined, locale) : `${t('common.phase', undefined, locale)} ${tPhase(selectedCard.timeRequirement, locale)}`}</span>
                  </div>
                </div>

                {/* Kolom Kanan: Rincian Stat Seimbang & Deskripsi Bebas Scroll */}
                <div className="col-span-7 flex flex-col justify-between bg-[var(--color-paper-white)] border-2 border-[var(--color-coffee-roast)]/20 rounded-2xl p-6 shadow-xs gap-3.5">
                  <div className="space-y-3">
                    {/* Header Kartu */}
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-leather-cedar)] mb-1">
                        <span className={`px-2 py-0.5 rounded border font-black text-xs uppercase ${getCardTierBadgeStyle(selectedCard.rarity)}`}>
                          {tTier(getCardTier(selectedCard.rarity), locale)}
                        </span>
                      </div>
                      <h3 className="text-2xl md:text-3xl font-black text-[var(--color-ink)] leading-tight">
                        {selectedCard.name}
                      </h3>
                    </div>

                    {/* Stat Grid 3 Vitalitas (Ukuran Seimbang & Proporsional) */}
                    <div className="grid grid-cols-3 gap-2.5 py-2 border-y border-[var(--color-coffee-roast)]/20 text-center">
                      <div className="bg-blue-50 border border-blue-200 rounded-xl py-1.5 px-2">
                        <span className="block text-xs font-black text-blue-900 leading-none mb-1 tracking-wider">{t('common.energy', undefined, locale).toUpperCase()}</span>
                        <span className="text-lg font-black text-blue-700">
                          {selectedCard.energy > 0 ? `+${selectedCard.energy}` : selectedCard.energy}
                        </span>
                      </div>
                      <div className="bg-amber-50 border border-amber-200 rounded-xl py-1.5 px-2">
                        <span className="block text-xs font-black text-amber-900 leading-none mb-1 tracking-wider">{t('common.joy', undefined, locale).toUpperCase()}</span>
                        <span className="text-lg font-black text-amber-700">
                          {selectedCard.joy > 0 ? `+${selectedCard.joy}` : selectedCard.joy}
                        </span>
                      </div>
                      <div className="bg-rose-50 border border-rose-200 rounded-xl py-1.5 px-2">
                        <span className="block text-xs font-black text-rose-900 leading-none mb-1 tracking-wider">{t('common.stress', undefined, locale).toUpperCase()}</span>
                        <span className="text-lg font-black text-rose-700">
                          {selectedCard.stress > 0 ? `+${selectedCard.stress}` : selectedCard.stress}
                        </span>
                      </div>
                    </div>

                    {/* Output Grid: Pemahaman & Progres */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-1.5 flex justify-between items-center">
                        <span className="text-xs font-bold text-emerald-900">{t('common.understanding', undefined, locale)}</span>
                        <span className="text-sm font-black text-emerald-700">+{selectedCard.understanding} pt</span>
                      </div>
                      <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-1.5 flex justify-between items-center">
                        <span className="text-xs font-bold text-amber-900">{t('common.progress', undefined, locale)}</span>
                        <span className="text-sm font-black text-amber-700">+{selectedCard.progress} pt</span>
                      </div>
                    </div>

                    {/* Efek Khusus Kartu: Bebas Scroll (Tanpa Scrollbar) */}
                    <div className="pt-1">
                      {selectedCard.specialEffect ? (
                        <div className="bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 rounded-xl p-3 text-xs md:text-sm flex items-start gap-2 shadow-xs">
                          <Sparkles size={16} className="text-[#B45309] shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <span className="font-black text-xs text-[var(--color-coffee-roast)] uppercase tracking-wider block mb-0.5">
                              {t('cardInspector.specialEffectTitle', undefined, locale)}
                            </span>
                            <span className="text-[var(--color-ink)] font-semibold leading-relaxed block whitespace-pre-line">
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

                    {/* Status / Peringatan */}
                    {isCharacterExclusiveTechnique(selectedCard.id) ? (
                      <div className="p-3 rounded-xl bg-amber-50 border-2 border-amber-300 text-amber-950 text-xs md:text-sm font-bold flex items-start gap-2.5 shadow-xs">
                        <Lock size={18} className="text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-black uppercase tracking-wide block text-amber-900 mb-0.5">
                            {t('thinningModal.exclusiveCannotRemoveTitle', undefined, locale)}
                          </span>
                          <span className="leading-relaxed">
                            {t('thinningModal.exclusiveCannotRemoveDesc', undefined, locale)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-black flex items-center gap-2">
                        <AlertTriangle size={15} className="text-rose-600 shrink-0" />
                        <span>{t('thinningModal.discardWarning', undefined, locale)}</span>
                      </div>
                    )}
                  </div>

                  {/* Tombol Eksekusi Hapus (Mekanisme 2-Click Stabil Tanpa Animasi Grow/Float) */}
                  <div className="pt-2 flex flex-col gap-2">
                    {isCharacterExclusiveTechnique(selectedCard.id) ? (
                      <>
                        <div className="w-full py-3.5 px-5 rounded-xl bg-stone-100 border-2 border-stone-300 text-stone-500 font-black text-sm md:text-base tracking-wider flex items-center justify-center gap-2 cursor-not-allowed select-none shadow-xs">
                          <Lock size={18} />
                          <span>{t('thinningModal.exclusiveCannotRemoveBtn', undefined, locale)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCloseCardDetail}
                          className="w-full py-3 px-4 rounded-xl bg-[var(--color-paper-card)] hover:bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 text-xs font-black text-[var(--color-ink)] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <RotateCcw size={14} />
                          <span>{t('thinningModal.returnBinder', undefined, locale)}</span>
                        </button>
                      </>
                    ) : (
                      <>
                        {!isDeleteConfirming ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundManager.playSfx('click');
                              setIsDeleteConfirming(true);
                            }}
                            className="w-full py-3.5 px-5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-black text-base tracking-wider flex items-center justify-center gap-2.5 cursor-pointer shadow-md flat-sheen transition-colors active:scale-[0.99]"
                          >
                            <Trash2 size={18} />
                            <span>{t('thinningModal.discardBtn', undefined, locale)}</span>
                            <ArrowRight size={16} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleConfirmRemove}
                            className="w-full py-3.5 px-5 rounded-xl bg-rose-800 hover:bg-rose-900 text-white font-black text-base tracking-wider flex items-center justify-center gap-2.5 cursor-pointer shadow-md ring-2 ring-rose-400 flat-sheen transition-colors active:scale-[0.99]"
                          >
                            <AlertTriangle size={18} className="text-amber-300" />
                            <span>{t('thinningModal.confirmDiscardBtn', { name: (selectedCard.name || '').toUpperCase() }, locale)}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleCloseCardDetail}
                          className="text-xs font-bold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] flex items-center justify-center gap-1.5 py-1 cursor-pointer transition-colors"
                        >
                          <RotateCcw size={13} />
                          <span>{t('thinningModal.cancelSelection', undefined, locale)}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. Dialog Konfirmasi Lewati (Batal Rapikan Catatan) */}
      <AnimatePresence>
        {isSkipConfirming && (
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/65 select-none"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsSkipConfirming(false);
            }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="w-[500px] max-w-[95%] rounded-2xl bg-[var(--color-paper-cream)] border-2 border-[var(--color-coffee-roast)] p-7 shadow-2xl flex flex-col items-center text-center gap-5"
            >
              <div className="w-16 h-16 rounded-2xl bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 flex items-center justify-center text-[var(--color-coffee-roast)] shadow-xs">
                <AlertTriangle size={32} className="text-[var(--color-accent-amber)]" />
              </div>

              <div>
                <h3 className="text-2xl font-black text-[var(--color-ink)] mb-2">
                  {t('thinningModal.skipTitle', undefined, locale)}
                </h3>
                <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed font-medium">
                  {t('thinningModal.skipDesc', undefined, locale)}
                </p>
              </div>

              <div className="w-full flex flex-col gap-2.5 pt-2 border-t border-[var(--color-coffee-roast)]/20">
                <button
                  type="button"
                  onClick={() => setIsSkipConfirming(false)}
                  className="w-full py-3.5 rounded-xl bg-[var(--color-coffee-roast)] hover:bg-[var(--color-coffee-umber)] text-[var(--color-paper-cream)] font-black text-base tracking-wide cursor-pointer transition-colors flat-sheen shadow-sm"
                >
                  {t('thinningModal.skipReturnBtn', undefined, locale)}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSkip}
                  className="w-full py-3 rounded-xl bg-[var(--color-paper-card)] hover:bg-[var(--color-paper-warm)] border border-[var(--color-coffee-roast)]/30 text-sm font-black text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer transition-colors flat-sheen"
                >
                  {t('thinningModal.skipConfirmBtn', undefined, locale)}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
