// src/screens/ExpoResultScreen.tsx — Booth-friendly simplified ending with full-game gallery & QR
import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Clock,
  RotateCcw,
  Users,
  Home,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  BookOpen,
  AlertTriangle,
} from 'lucide-react'
import { CrystalBackdrop } from '../components/CrystalBackdrop'
import { RealWorldDetailModal } from '../components/RealWorldDetailModal'
import { soundManager } from '../components/AudioPlayer'
import { EXPO_GALLERY_SLIDES, EXPO_MAIN_GAME_URL, EXPO_QR_ASSET_PATH } from '../data/expoConfig'
import { getCharacterAsset } from '../data/assetMap'
import { FALLACY_CARDS, FALLACY_REAL_WORLD_ENTRIES } from '../data/fallacyCards'
import teknikRealitaJson from '../data/teknik_realita.json'
import teknikJson from '../data/teknik.json'
import type { RealWorldTechnique, TechniqueData, TechniqueId } from '../data/types'
import { evaluateExpoResult } from '../engine/expoRun'
import { useGameStore } from '../store/useGameStore'
import { useSettingsStore } from '../store/useSettingsStore'
import { t, localizeTask } from '../engine/i18n'

export interface ExpoResultScreenProps {
  onPlayAgain: () => void
  onChangeCharacter: () => void
  onBackHome: () => void
}

export const ExpoResultScreen: React.FC<ExpoResultScreenProps> = ({
  onPlayAgain,
  onChangeCharacter,
  onBackHome,
}) => {
  const currentRun = useGameStore((s) => s.currentRun)
  const locale = useSettingsStore((s) => s.locale)
  const [slideIdx, setSlideIdx] = useState(0)
  const [selectedRealWorldIdx, setSelectedRealWorldIdx] = useState<number | null>(null)

  const summary = useMemo(() => (currentRun ? evaluateExpoResult(currentRun) : null), [currentRun])

  const allTechniques = teknikJson as TechniqueData[]
  const allRealWorld = useMemo(
    () => [...(teknikRealitaJson as RealWorldTechnique[]), ...FALLACY_REAL_WORLD_ENTRIES],
    []
  )

  const usedRealWorldEntries = useMemo(() => {
    if (!summary) return []
    const ids: TechniqueId[] = [...summary.usedTechniques]
    if (summary.seenFallacyId && !ids.includes(summary.seenFallacyId)) {
      ids.push(summary.seenFallacyId)
    }
    return ids
      .map((id) => allRealWorld.find((rw) => rw.id === id))
      .filter((rw): rw is RealWorldTechnique => Boolean(rw))
  }, [summary, allRealWorld])

  if (!currentRun || !summary) return null

  const charAsset = getCharacterAsset(currentRun.characterId)
  const fallacyCard = summary.seenFallacyId
    ? FALLACY_CARDS.find((f) => f.id === summary.seenFallacyId)
    : null
  const activeSlide = EXPO_GALLERY_SLIDES[slideIdx % EXPO_GALLERY_SLIDES.length]

  const predicateStyles =
    summary.predicate === 'mantap'
      ? { bg: 'bg-[#16A34A]', border: 'border-[#14532D]', text: 'text-[#FAF6EE]' }
      : summary.predicate === 'santai'
      ? { bg: 'bg-[#D97706]', border: 'border-[#78350F]', text: 'text-[#FAF6EE]' }
      : { bg: 'bg-[#5170FF]', border: 'border-[#1E3A8A]', text: 'text-[#FAF6EE]' }

  const handleOpenTechniqueNote = (id: TechniqueId) => {
    const idx = usedRealWorldEntries.findIndex((rw) => rw.id === id)
    if (idx >= 0) {
      soundManager.playSfx('click')
      setSelectedRealWorldIdx(idx)
    }
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#F5EFE6] text-[#3D2614] select-none flex items-center justify-center p-10">
      <CrystalBackdrop src="/assets/bg/bg_main_menu.webp" />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative z-20 w-full max-w-[1760px] h-[960px] grid grid-cols-12 gap-8"
      >
        {/* Left Column: Session Result & Used Techniques */}
        <section className="col-span-6 bg-[#FAF6EE] border-2 border-[#3D2614] rounded-3xl p-8 shadow-xl flex flex-col justify-between">
          <div className="space-y-5">
            {/* Header Row */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={charAsset.avatar}
                  alt={charAsset.name}
                  className="w-20 h-20 rounded-2xl border-2 border-[#3D2614] object-cover"
                />
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-[#7A583A]">
                    {t('expo.result.eyebrow', undefined, locale)}
                  </p>
                  <h1 className="text-3xl font-black text-[#3D2614] mt-0.5">{charAsset.name}</h1>
                </div>
              </div>
              <div
                className={`px-5 py-2.5 rounded-2xl border-2 font-black text-lg uppercase tracking-wide ${predicateStyles.bg} ${predicateStyles.border} ${predicateStyles.text}`}
              >
                {t(`expo.result.predicates.${summary.predicate}Title`, undefined, locale)}
              </div>
            </div>

            <p className="text-base font-semibold leading-relaxed text-[#4A321F] bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-xl p-4">
              {t(`expo.result.predicates.${summary.predicate}Desc`, undefined, locale)}
            </p>

            {/* Score & Tasks Completed */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#F4EBE1] border-2 border-[#CBB59D] rounded-2xl p-4">
                <p className="text-xs font-black uppercase tracking-wider text-[#7A583A]">
                  {t('expo.result.scoreLabel', undefined, locale)}
                </p>
                <p className="text-4xl font-black text-[#3D2614] tabular-nums mt-1">
                  {summary.score}
                </p>
              </div>
              <div className="bg-[#F4EBE1] border-2 border-[#CBB59D] rounded-2xl p-4">
                <p className="text-xs font-black uppercase tracking-wider text-[#7A583A]">
                  {t('expo.result.tasksLabel', undefined, locale)}
                </p>
                <p className="text-4xl font-black text-[#16A34A] tabular-nums mt-1">
                  {summary.completedCount} / {summary.totalTasks}
                </p>
              </div>
            </div>

            {/* 2 Task Statuses */}
            <div className="space-y-2.5">
              {currentRun.activeTasks.map((task) => {
                const loc = localizeTask(task, locale)
                const done = task.status === 'COMPLETED'
                const pct = Math.min(100, Math.round((task.progress / Math.max(1, task.targetProgress)) * 100))
                return (
                  <div
                    key={task.id}
                    className={`px-4 py-3 rounded-xl border-2 flex items-center justify-between gap-3 ${
                      done
                        ? 'bg-[#F0FDF4] border-[#16A34A]'
                        : 'bg-[#F5EFE6] border-[#D4C3A3]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {done ? (
                        <CheckCircle2 size={22} className="text-[#16A34A] shrink-0" />
                      ) : (
                        <Clock size={22} className="text-[#7A583A] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-base font-black text-[#3D2614] leading-snug">{loc.name}</p>
                        <p className="text-sm font-semibold text-[#7A583A]">{loc.course}</p>
                      </div>
                    </div>
                    <span className="text-base font-black tabular-nums text-[#3D2614] shrink-0">
                      {done ? '100%' : `${pct}%`}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Used Techniques Chips */}
            <div className="bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <BookOpen size={18} className="text-[#5C3D24]" />
                <h2 className="text-base font-black text-[#3D2614]">
                  {t('expo.result.techniquesTitle', undefined, locale)}
                </h2>
              </div>
              <p className="text-sm font-medium text-[#7A583A]">
                {t('expo.result.techniquesHint', undefined, locale)}
              </p>
              {summary.usedTechniques.length === 0 ? (
                <p className="text-sm font-semibold text-[#7A583A] italic">
                  {t('expo.result.noTechniques', undefined, locale)}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 pt-1">
                  {summary.usedTechniques.map((id) => {
                    const card = allTechniques.find((c) => c.id === id)
                    const label = card?.name ?? 'Study Technique'
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleOpenTechniqueNote(id)}
                        className="px-3.5 py-2 rounded-xl bg-[#FAF6EE] hover:bg-[#EADBCE] border-2 border-[#3D2614] text-sm font-black text-[#3D2614] cursor-pointer transition-colors"
                      >
                        {label} →
                      </button>
                    )
                  })}
                </div>
              )}
              {fallacyCard && (
                <button
                  type="button"
                  onClick={() => handleOpenTechniqueNote(fallacyCard.id)}
                  className="mt-2 w-full text-left px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] border-2 border-[#EF4444] text-sm font-bold text-[#991B1B] flex items-start gap-2.5 cursor-pointer"
                >
                  <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                  <span>{t('expo.result.fallacyNote', { name: fallacyCard.name }, locale)}</span>
                </button>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                soundManager.playCue('select')
                onPlayAgain()
              }}
              className="flat-sheen h-16 rounded-2xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] font-black text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw size={20} />
              <span>{t('expo.result.playAgain', undefined, locale)}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click')
                onChangeCharacter()
              }}
              className="flat-sheen h-16 rounded-2xl bg-[#F4EBE1] hover:bg-[#EADBCE] border-2 border-[#3D2614] text-[#3D2614] font-black text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <Users size={20} />
              <span>{t('expo.result.changeChar', undefined, locale)}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click')
                onBackHome()
              }}
              className="flat-sheen h-16 rounded-2xl bg-[#FAF6EE] hover:bg-[#EADBCE] border-2 border-[#CBB59D] text-[#5C3D24] font-black text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home size={20} />
              <span>{t('expo.result.backHome', undefined, locale)}</span>
            </button>
          </div>
        </section>

        {/* Right Column: Full-Game Gallery Carousel + QR Code */}
        <section className="col-span-6 bg-[#FAF6EE] border-2 border-[#3D2614] rounded-3xl p-8 shadow-xl flex flex-col justify-between gap-6">
          {/* Gallery */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black text-[#3D2614]">
                {t('expo.result.galleryTitle', undefined, locale)}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click')
                    setSlideIdx((i) => (i - 1 + EXPO_GALLERY_SLIDES.length) % EXPO_GALLERY_SLIDES.length)
                  }}
                  aria-label="Previous slide"
                  className="w-11 h-11 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#3D2614] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft size={22} />
                </button>
                <span className="text-sm font-black tabular-nums px-2">
                  {slideIdx + 1} / {EXPO_GALLERY_SLIDES.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click')
                    setSlideIdx((i) => (i + 1) % EXPO_GALLERY_SLIDES.length)
                  }}
                  aria-label="Next slide"
                  className="w-11 h-11 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#3D2614] flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight size={22} />
                </button>
              </div>
            </div>

            <div className="w-full h-[380px] rounded-2xl border-2 border-[#3D2614] bg-[#241711] overflow-hidden">
              <img
                src={activeSlide.image}
                alt={t(activeSlide.titleKey, undefined, locale)}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-4">
              <h3 className="text-lg font-black text-[#3D2614]">
                {t(activeSlide.titleKey, undefined, locale)}
              </h3>
              <p className="text-base font-medium text-[#5C3D24] mt-1 leading-snug">
                {t(activeSlide.descKey, undefined, locale)}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2">
              {EXPO_GALLERY_SLIDES.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIdx(i)}
                  aria-label={`Slide ${i + 1}`}
                  className={`h-2.5 rounded-full cursor-pointer transition-all ${
                    i === slideIdx ? 'w-10 bg-[#3D2614]' : 'w-2.5 bg-[#CBB59D]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* QR Banner */}
          <div className="bg-[#F4EBE1] border-2 border-[#3D2614] rounded-2xl p-5 flex items-center gap-6">
            <div className="w-40 h-40 shrink-0 bg-[#FAF6EE] border-2 border-[#3D2614] rounded-xl p-2.5 flex items-center justify-center">
              <img
                src={EXPO_QR_ASSET_PATH}
                alt="QR jadwalin.xyz"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-3">
              <h3 className="text-2xl font-black text-[#3D2614]">
                {t('expo.result.qrTitle', undefined, locale)}
              </h3>
              <p className="text-base font-semibold text-[#5C3D24] leading-snug">
                {t('expo.result.qrDesc', undefined, locale)}
              </p>
              <a
                href={EXPO_MAIN_GAME_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flat-sheen inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] font-black text-base"
              >
                <span>https://jadwalin.xyz</span>
                <ExternalLink size={18} />
              </a>
            </div>
          </div>
        </section>
      </motion.div>

      <RealWorldDetailModal
        isOpen={selectedRealWorldIdx !== null}
        onClose={() => setSelectedRealWorldIdx(null)}
        technique={selectedRealWorldIdx !== null ? usedRealWorldEntries[selectedRealWorldIdx] ?? null : null}
        onNext={() =>
          setSelectedRealWorldIdx((i) =>
            i === null || usedRealWorldEntries.length === 0 ? null : (i + 1) % usedRealWorldEntries.length
          )
        }
        onPrev={() =>
          setSelectedRealWorldIdx((i) =>
            i === null || usedRealWorldEntries.length === 0
              ? null
              : (i - 1 + usedRealWorldEntries.length) % usedRealWorldEntries.length
          )
        }
        currentIndex={selectedRealWorldIdx ?? 0}
        totalCount={usedRealWorldEntries.length}
      />
    </div>
  )
}
