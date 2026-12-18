// src/components/GameplayBottomControls.tsx - Desk Bottom Controls: Reroll, Execute, and Rest
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Coffee, Play, Check } from 'lucide-react';
import type { TechniqueData } from '../data/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, localizeTechnique } from '../engine/i18n';

export interface GameplayBottomControlsProps {
  rerollsLeft: number;
  isTutorialMode: boolean;
  selectedCard: TechniqueData | null;
  selectedCardId: string | null;
  isRestSelected: boolean;
  isTimeBlocking: boolean;
  hasPlayableCard?: boolean;
  isRestDisabled?: boolean;
  isRerollDisabled?: boolean;
  rerollDisabledHint?: string;
  restDisabledHint?: string;
  onReroll: () => void;
  onExecute: () => void;
  onCancelSelection: () => void;
  onToggleRest: () => void;
  onHoverRestChange?: (isHovered: boolean) => void;
}

const GameplayBottomControlsComponent: React.FC<GameplayBottomControlsProps> = ({
  rerollsLeft,
  isTutorialMode,
  selectedCard,
  selectedCardId: _selectedCardId,
  isRestSelected,
  isTimeBlocking: _isTimeBlocking,
  hasPlayableCard = true,
  isRestDisabled: isRestDisabledProp,
  isRerollDisabled: isRerollDisabledProp,
  rerollDisabledHint,
  restDisabledHint,
  onReroll,
  onExecute,
  onCancelSelection,
  onToggleRest,
  onHoverRestChange,
}) => {
  const isRestDisabled = isRestDisabledProp ?? false;
  const isRerollDisabled = (isRerollDisabledProp ?? false) || rerollsLeft <= 0;
  const locale = useSettingsStore((s) => s.locale);
  const localizedCard = selectedCard ? localizeTechnique(selectedCard, locale) : null;
  const canRest = !isRestDisabled;
  const hasSelectedAction = Boolean(selectedCard || isRestSelected);
  const hasAnyActionAvailable = hasPlayableCard || canRest;

  // Execution is allowed if player selected an action, OR emergency skip if no actions are available
  const isEmergencySkip = !hasSelectedAction && !hasAnyActionAvailable;
  const canExecute = hasSelectedAction || isEmergencySkip;

  return (
    <div className="w-full flex items-center justify-center gap-14 mt-2 select-none relative z-20">
      {/* 1. REROLL (Circular Button) */}
      <div id="tutorial-reroll" className="flex flex-col items-center">
        <motion.button
          whileHover={!isRerollDisabled ? { scale: 1.08 } : {}}
          whileTap={!isRerollDisabled ? { scale: 0.94 } : {}}
          disabled={isRerollDisabled}
          onClick={onReroll}
          className={`w-21 h-21 rounded-full flex items-center justify-center transition-all select-none border-2 flat-sheen ${
            isRerollDisabled
              ? 'bg-[var(--color-paper-card)] border-[var(--color-coffee-roast)]/30 opacity-40 cursor-not-allowed text-[var(--color-ink-subtle)]'
              : 'bg-[var(--color-paper-cream)] hover:bg-[var(--color-paper-warm)] border-[var(--color-coffee-roast)] text-[var(--color-ink)] cursor-pointer'
          }`}
          title={rerollDisabledHint || t('hud.rerollBtn', undefined, locale)}
        >
          <RotateCcw size={30} className="text-[var(--color-coffee-roast)]" />
        </motion.button>
        <span className="text-base font-black uppercase tracking-wider text-[var(--color-paper-cream)] mt-1.5 leading-none">
          {t('hud.rerollBtn', undefined, locale)}
        </span>
        <span className="text-sm font-extrabold text-[var(--color-peanut-light)] leading-none mt-1">
          {isRerollDisabled && rerollDisabledHint
            ? rerollDisabledHint
            : t('bottomControls.rerollQuota', { count: rerollsLeft }, locale)}
        </span>
      </div>

      {/* 2. EXECUTE (Center Hero) */}
      <div id="tutorial-execute-button" className="flex flex-col items-center">
        <motion.button
          whileHover={canExecute ? { scale: 1.02 } : {}}
          whileTap={canExecute ? { scale: 0.98 } : {}}
          onClick={canExecute ? onExecute : undefined}
          disabled={!canExecute}
          className={`w-[420px] h-21 rounded-2xl border-2 flex flex-col justify-center px-7 transition-all select-none relative overflow-hidden flat-sheen ${
            hasSelectedAction
              ? 'bg-[var(--color-coffee-roast)] hover:bg-[var(--color-coffee-umber)] border-[var(--color-coffee-umber)] text-[var(--color-paper-cream)] font-black cursor-pointer'
              : isEmergencySkip
              ? 'bg-[var(--color-peanut-tan)] hover:bg-[var(--color-peanut-light)] border-[var(--color-coffee-umber)] text-[var(--color-coffee-dark)] font-black cursor-pointer'
              : 'bg-[#FAF6EE]/20 border-dashed border-[#FAF6EE]/40 opacity-35 cursor-not-allowed text-[#FAF6EE]/70'
          }`}
          title={
            hasSelectedAction
              ? t('bottomControls.studyHeroSelected', undefined, locale)
              : isEmergencySkip
              ? t('bottomControls.outOfEnergyHint', undefined, locale)
              : t('bottomControls.studyHeroChoose', undefined, locale)
          }
        >
          <span
            className={`text-sm uppercase tracking-widest font-black leading-tight ${
              hasSelectedAction
                ? 'text-[var(--color-peanut-light)]'
                : isEmergencySkip
                ? 'text-[var(--color-coffee-dark)]'
                : 'text-[#FAF6EE]/60'
            }`}
          >
            {hasSelectedAction
              ? t('bottomControls.studyHeroSelected', undefined, locale)
              : isEmergencySkip
              ? t('bottomControls.studyHeroNoAction', undefined, locale)
              : t('bottomControls.studyHeroChoose', undefined, locale)}
          </span>
          <span
            className={`font-black truncate max-w-[320px] leading-tight mt-0.5 ${
              hasSelectedAction
                ? 'text-[var(--color-paper-cream)] text-xl'
                : isEmergencySkip
                ? 'text-[var(--color-coffee-dark)] text-xl'
                : 'text-[#FAF6EE]/80 text-lg'
            }`}
          >
            {localizedCard
              ? localizedCard.name.toUpperCase()
              : isRestSelected
              ? t('hud.quickRestBtn', undefined, locale).toUpperCase()
              : isEmergencySkip
              ? t('bottomControls.studyHeroNoAction', undefined, locale)
              : t('hud.studyBtn', undefined, locale)}
          </span>
          <div
            className={`absolute right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full border flex items-center justify-center ${
              hasSelectedAction
                ? 'bg-white/10 border-white/20 text-[var(--color-paper-cream)]'
                : isEmergencySkip
                ? 'bg-[var(--color-coffee-dark)]/15 border-[var(--color-coffee-dark)]/30 text-[var(--color-coffee-dark)]'
                : 'bg-white/5 border-white/10 text-white/30'
            }`}
          >
            {hasSelectedAction ? (
              <Check size={24} className="stroke-[3]" />
            ) : (
              <Play size={20} fill="currentColor" className="opacity-25 ml-0.5" />
            )}
          </div>
        </motion.button>

        {/* Secondary cancel shortcut or hint below execute button */}
        <div className="h-[28px] flex items-center justify-center mt-1">
          <AnimatePresence mode="wait">
            {!isTutorialMode && (selectedCard || isRestSelected) ? (
              <motion.button
                key="cancel-btn"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                onClick={onCancelSelection}
                className="flex items-center gap-1.5 text-sm font-black text-rose-700 hover:text-rose-900 cursor-pointer transition-colors px-3.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 select-none flat-sheen"
                title={t('bottomControls.cancelAction', undefined, locale)}
              >
                <RotateCcw size={14} className="stroke-[3]" />
                <span>{t('bottomControls.cancelAction', undefined, locale)} <span className="keyboard-shortcut-badge">(Esc)</span></span>
              </motion.button>
            ) : isEmergencySkip ? (
              <motion.span
                key="emergency-text"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm font-bold text-[var(--color-peanut-light)] select-none"
              >
                {t('bottomControls.outOfEnergyHint', undefined, locale)}
              </motion.span>
            ) : (
              <motion.span
                key="dimmed-hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.7, 1, 0.7] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="text-sm font-bold text-[var(--color-paper-card)]/90 select-none animate-pulse"
              >
                {t('bottomControls.idleHint', undefined, locale)}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 3. REST (Circular Button) */}
      <div id="tutorial-rest-button" className="flex flex-col items-center">
        <motion.button
          whileHover={!isRestDisabled ? { scale: 1.08 } : {}}
          whileTap={!isRestDisabled ? { scale: 0.94 } : {}}
          disabled={isRestDisabled}
          onClick={onToggleRest}
          onMouseEnter={() => { if (!isRestDisabled) onHoverRestChange?.(true); }}
          onMouseLeave={() => onHoverRestChange?.(false)}
          className={`w-21 h-21 rounded-full flex items-center justify-center transition-all select-none border-2 flat-sheen ${
            isRestDisabled
              ? 'bg-[var(--color-paper-card)] border-[var(--color-coffee-roast)]/30 opacity-40 cursor-not-allowed text-[var(--color-ink-subtle)]'
              : isRestSelected
              ? 'bg-[var(--color-peanut-tan)] border-[var(--color-coffee-umber)] text-[var(--color-coffee-dark)] cursor-pointer'
              : 'bg-[var(--color-paper-cream)] hover:bg-[var(--color-paper-warm)] border-[var(--color-coffee-roast)] text-[var(--color-ink)] cursor-pointer'
          }`}
          title={restDisabledHint || t('hud.quickRestBtn', undefined, locale)}
        >
          <Coffee
            size={30}
            className={isRestSelected && !isRestDisabled ? 'text-[var(--color-coffee-dark)]' : 'text-[var(--color-coffee-roast)]'}
          />
        </motion.button>
        <span
          className={`text-base font-black uppercase tracking-wider mt-1.5 leading-none ${
            isRestDisabled ? 'text-[var(--color-paper-card)]/60' : isRestSelected ? 'text-[var(--color-peanut-light)]' : 'text-[var(--color-paper-cream)]'
          }`}
        >
          {t('hud.quickRestBtn', undefined, locale)}
        </span>
        <div className="min-h-[14px] flex items-center justify-center mt-1">
          {isRestDisabled && restDisabledHint && (
            <span className="text-xs font-extrabold text-amber-200 leading-none">{restDisabledHint}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export const GameplayBottomControls = React.memo(GameplayBottomControlsComponent);
