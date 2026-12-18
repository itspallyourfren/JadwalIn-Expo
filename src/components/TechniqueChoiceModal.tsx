import React, { useMemo } from 'react'
import type { TechniqueChoiceState } from '../data/types'
import { useSettingsStore } from '../store/useSettingsStore'
import { t } from '../engine/i18n'
import { localizeTechniqueChoice } from '../engine/techniqueChoice'

interface TechniqueChoiceModalProps {
  choice: TechniqueChoiceState
  onSelect: (optionId: string) => void
  onDismiss: () => void
}

export const TechniqueChoiceModal: React.FC<TechniqueChoiceModalProps> = ({
  choice: rawChoice,
  onSelect,
  onDismiss,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const choice = useMemo(() => localizeTechniqueChoice(rawChoice, locale), [rawChoice, locale]);
  const getRiskBadge = (riskProfile?: string) => {
    switch (riskProfile) {
      case 'Aman':
        return { text: t('techniqueChoice.riskSafe', undefined, locale), bg: 'bg-[#E8F5E9] text-[#2E7D32] border-[#A5D6A7]' }
      case 'Seimbang':
        return { text: t('techniqueChoice.riskBalanced', undefined, locale), bg: 'bg-[#E3F2FD] text-[#1565C0] border-[#90CAF9]' }
      case 'Taruhan':
        return { text: t('techniqueChoice.riskGamble', undefined, locale), bg: 'bg-[#FFEBEE] text-[#C62828] border-[#EF9A9A]' }
      case 'Paripurna':
        return { text: t('techniqueChoice.riskMastery', undefined, locale), bg: 'bg-[#F3E5F5] text-[#6A1B9A] border-[#CE93D8]' }
      default:
        return { text: t('techniqueChoice.riskStandard', undefined, locale), bg: 'bg-[#F5EFE6] text-[#5C3D24] border-[#D4C3A3]' }
    }
  }

  return (
    <div
      id="technique-choice-modal"
      className="fixed inset-0 z-[110] flex items-center justify-center p-6 select-none pointer-events-auto"
      style={{ background: 'rgba(36, 23, 17, 0.78)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss()
      }}
    >
      <div
        id="technique-choice-card"
        className="relative w-full max-w-[620px] bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-6 shadow-2xl flex flex-col gap-4 pointer-events-auto cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#EADBCE] pb-3 shrink-0">
          <div>
            <span className="text-xs font-black text-[#8C6D53] uppercase tracking-wider block">
              {t('techniqueChoice.strategicDecision', undefined, locale)}
            </span>
            <h2 className="text-2xl font-black text-[#3D2614] mt-0.5 leading-snug">
              {choice.title}
            </h2>
          </div>
          <button
            id="technique-choice-close-button"
            type="button"
            onClick={onDismiss}
            className="p-2 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border border-[#D4C3A3] text-[#3D2614] cursor-pointer transition-colors flat-sheen pointer-events-auto"
            title={t('techniqueChoice.cancelCard', undefined, locale)}
          >
            ✕
          </button>
        </div>

        {/* Prompt */}
        <p className="text-base font-bold text-[#3D2614] leading-relaxed">
          {choice.prompt}
        </p>

        {/* Options List */}
        <div className="flex flex-col gap-3 py-1 overflow-y-auto max-h-[380px]">
          {choice.options.map((opt) => {
            const badge = getRiskBadge(opt.riskProfile)
            return (
              <button
                key={opt.id}
                id={`technique-choice-option-${opt.id}`}
                type="button"
                onClick={() => onSelect(opt.id)}
                className="group relative flex flex-col items-start gap-1 p-4 rounded-xl border-2 border-[#D4C3A3] bg-[#F5EFE6] hover:bg-[#EADBCE] hover:border-[#8C6D53] transition-all cursor-pointer text-left pointer-events-auto flat-sheen"
              >
                <div className="w-full flex items-center justify-between gap-2">
                  <span className="text-base font-black text-[#3D2614] group-hover:text-[#241711] leading-snug">
                    {opt.label}
                  </span>
                  {opt.riskProfile && (
                    <span
                      className={`text-xs font-black px-2 py-0.5 rounded-md border shrink-0 uppercase tracking-wider ${badge.bg}`}
                    >
                      {badge.text}
                    </span>
                  )}
                </div>
                {opt.description && (
                  <p className="text-sm font-semibold text-[#5C3D24] leading-relaxed mt-0.5">
                    {opt.description}
                  </p>
                )}
              </button>
            )
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-2 border-t border-[#EADBCE]">
          <button
            id="technique-choice-dismiss-button"
            type="button"
            onClick={onDismiss}
            className="px-5 py-2.5 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] text-[#3D2614] text-xs font-black uppercase tracking-wider cursor-pointer pointer-events-auto transition-colors"
          >
            {t('common.cancel', undefined, locale)}
          </button>
        </div>
      </div>
    </div>
  )
}
