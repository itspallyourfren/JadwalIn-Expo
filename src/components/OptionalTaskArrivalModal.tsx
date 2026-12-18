// src/components/OptionalTaskArrivalModal.tsx - Pop-up Tawaran Tugas Opsional & Lanjut Tingkat Lomba
import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Trophy, Microscope, Users, Sparkles, Check, X } from 'lucide-react'
import { COMPETITION_IPK_MODIFIERS } from '../data/constants'
import type { OptionalTaskState } from '../data/types'
import { getNextCompetitionTier } from '../engine/tasks'
import { localizeTask, t, tCompetitionTier } from '../engine/i18n'
import { useSettingsStore } from '../store/useSettingsStore'
import { soundManager } from './AudioPlayer'
import { ModalBackdrop } from './ModalBackdrop'

interface OptionalTaskArrivalModalProps {
  offer: OptionalTaskState | null
  competitionContinue: OptionalTaskState | null
  onAcceptOffer: () => void
  onRejectOffer: () => void
  onResolveCompetitionContinue: (shouldContinue: boolean) => void
}

export const OptionalTaskArrivalModal: React.FC<OptionalTaskArrivalModalProps> = ({
  offer,
  competitionContinue,
  onAcceptOffer,
  onRejectOffer,
  onResolveCompetitionContinue,
}) => {
  const locale = useSettingsStore((s) => s.locale)

  if (competitionContinue) {
    const curTier = competitionContinue.currentTier ?? 'Universitas'
    const nextTier = getNextCompetitionTier(curTier)
    if (!nextTier) return null
    const curBoost = (COMPETITION_IPK_MODIFIERS[curTier] ?? 0).toFixed(2)
    const nextBoost = (COMPETITION_IPK_MODIFIERS[nextTier] ?? 0).toFixed(2)

    return (
      <AnimatePresence>
        <ModalBackdrop zIndex="z-[110]" className="p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            className="w-full max-w-lg rounded-2xl bg-[#FAF6EE] border-2 border-[#3D2614] shadow-xl p-6 text-[#3D2614] select-none"
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FEF3C7] border border-[#D97706] text-xs font-black uppercase tracking-wider text-[#92400E]">
                <Trophy size={14} />
                <span>{t('optionalTask.compContinueBadge', undefined, locale)}</span>
              </span>
            </div>

            <h2 className="text-2xl font-black text-[#3D2614] leading-tight mb-2">
              {t('optionalTask.compContinueTitle', { tier: tCompetitionTier(curTier, locale) }, locale)}
            </h2>
            <p className="text-base font-medium text-[#5C3D24] leading-relaxed mb-6">
              {t(
                'optionalTask.compContinueBody',
                {
                  tier: tCompetitionTier(curTier, locale),
                  boost: curBoost,
                  nextTier: tCompetitionTier(nextTier, locale),
                  nextBoost,
                },
                locale
              )}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  soundManager.playCue('cancel')
                  onResolveCompetitionContinue(false)
                }}
                className="px-4 py-3 rounded-xl bg-[#F4EBE1] hover:bg-[#EADBCE] border-2 border-[#CBB59D] text-[#3D2614] font-black text-base cursor-pointer transition-colors flat-sheen"
              >
                {t('optionalTask.compStopBtn', undefined, locale)}
              </button>
              <button
                onClick={() => {
                  soundManager.playCue('success')
                  onResolveCompetitionContinue(true)
                }}
                className="px-4 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] border-2 border-[#78350F] text-[#FAF6EE] font-black text-base cursor-pointer transition-colors flat-sheen flex items-center justify-center gap-2"
              >
                <Trophy size={18} />
                <span>{t('optionalTask.compContinueBtn', { nextTier: tCompetitionTier(nextTier, locale) }, locale)}</span>
              </button>
            </div>
          </motion.div>
        </ModalBackdrop>
      </AnimatePresence>
    )
  }

  if (!offer) return null

  const localized = localizeTask(offer, locale)
  const categoryLabel =
    offer.category === 'Organisasi'
      ? t('optionalTask.catOrganisasi', undefined, locale)
      : offer.category === 'Penelitian'
        ? t('optionalTask.catPenelitian', undefined, locale)
        : t('optionalTask.catPerlombaan', undefined, locale)

  const CategoryIcon =
    offer.category === 'Organisasi'
      ? Users
      : offer.category === 'Penelitian'
        ? Microscope
        : Trophy

  const categoryColor =
    offer.category === 'Organisasi'
      ? 'bg-[#E0F2FE] border-[#0284C7] text-[#0369A1]'
      : offer.category === 'Penelitian'
        ? 'bg-[#ECFDF5] border-[#059669] text-[#047857]'
        : 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'

  const rewardPreview =
    offer.category === 'Organisasi'
      ? t('optionalTask.rewardOrg', undefined, locale)
      : offer.category === 'Penelitian'
        ? t('optionalTask.rewardRes', undefined, locale)
        : t(
            'optionalTask.rewardComp',
            {
              tier: tCompetitionTier(offer.currentTier ?? 'Universitas', locale),
              boost: (COMPETITION_IPK_MODIFIERS[offer.currentTier ?? 'Universitas'] ?? 0.03).toFixed(2),
            },
            locale
          )

  return (
    <AnimatePresence>
      <ModalBackdrop zIndex="z-[110]" className="p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          className="w-full max-w-lg rounded-2xl bg-[#FAF6EE] border-2 border-[#0284C7] shadow-xl p-6 text-[#3D2614] select-none"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#E0F2FE] border border-[#0284C7] text-xs font-black uppercase tracking-wider text-[#0369A1]">
              <Sparkles size={14} />
              <span>{t('optionalTask.badge', undefined, locale)}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-black uppercase tracking-wider ${categoryColor}`}
            >
              <CategoryIcon size={14} />
              <span>{categoryLabel}</span>
            </span>
          </div>

          <h2 className="text-2xl font-black text-[#3D2614] leading-snug mb-2">
            {localized.title}
          </h2>
          {offer.description && (
            <p className="text-base font-medium text-[#5C3D24] leading-relaxed mb-4">
              {offer.description}
            </p>
          )}

          <div className="rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] p-4 mb-5 space-y-2">
            <div className="text-xs font-black uppercase tracking-wider text-[#7A583A]">
              {t('optionalTask.rewardPreviewTitle', undefined, locale)}
            </div>
            <div className="text-base font-bold text-[#3D2614] leading-snug">
              {rewardPreview}
            </div>
            <div className="flex items-center gap-3 pt-1 text-sm font-black text-[#5C3D24]">
              <span>
                {t('common.progress', undefined, locale)}: 0 / {offer.targetProgress}
              </span>
              {offer.targetUnderstanding !== undefined && offer.targetUnderstanding > 0 && (
                <span>
                  · {t('common.understanding', undefined, locale)}: 0 / {offer.targetUnderstanding}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                soundManager.playCue('cancel')
                onRejectOffer()
              }}
              className="px-4 py-3 rounded-xl bg-[#F4EBE1] hover:bg-[#EADBCE] border-2 border-[#CBB59D] text-[#3D2614] font-black text-base cursor-pointer transition-colors flat-sheen flex items-center justify-center gap-2"
            >
              <X size={18} />
              <span>{t('optionalTask.rejectBtn', undefined, locale)}</span>
            </button>
            <button
              onClick={() => {
                soundManager.playCue('success')
                onAcceptOffer()
              }}
              className="px-4 py-3 rounded-xl bg-[#0369A1] hover:bg-[#075985] border-2 border-[#0C4A6E] text-[#FAF6EE] font-black text-base cursor-pointer transition-colors flat-sheen flex items-center justify-center gap-2"
            >
              <Check size={18} />
              <span>{t('optionalTask.acceptBtn', undefined, locale)}</span>
            </button>
          </div>
        </motion.div>
      </ModalBackdrop>
    </AnimatePresence>
  )
}
