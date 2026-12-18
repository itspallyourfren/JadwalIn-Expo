// src/components/TutorialModal.tsx - Comprehensive 8-Chapter Guidebook Binder Modal
import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen,
  Calendar,
  Zap,
  GraduationCap,
  ClipboardList,
  Coffee,
  Layers,
  Users,
  Trophy,
  X,
  CheckCircle2,
  AlertTriangle,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronLeft,
  ChevronRight,
  Crosshair,
} from 'lucide-react'
import { soundManager } from './AudioPlayer'
import { GlassPanel } from './GlassPanel'
import { ModalBackdrop } from './ModalBackdrop'
import { useSettingsStore } from '../store/useSettingsStore'
import { t } from '../engine/i18n'
import { ACADEMIC_GUIDE_DATA } from '../data/locales/tutorialGuideData'
import type { LocaleId } from '../data/locales/types'
import type { ActiveRunState } from '../data/types'
import charactersData from '../data/karakter.json'
import { EXPERT_CHARACTERS } from '../data/expertCharacters'
import type {
  CharacterCategoryFilter,
  GuideCardItem,
  GuidebookChapterId,
  RestValenceFilter,
} from '../data/locales/guidebookTypes'

interface TutorialModalProps {
  isOpen: boolean
  onClose: () => void
  isInGame?: boolean
  currentRun?: ActiveRunState | null
  onStartSpotlightTour?: () => void
  initialChapter?: GuidebookChapterId
}

const CHAPTER_ICONS: Record<GuidebookChapterId, React.ElementType> = {
  basics: Calendar,
  vitals: Zap,
  lectures: GraduationCap,
  tasks: ClipboardList,
  rest: Coffee,
  cards: Layers,
  characters: Users,
  endings: Trophy,
}

const TONE_CLASSES: Record<NonNullable<GuideCardItem['tone']>, { card: string; title: string; badge: string }> = {
  neutral: {
    card: 'bg-[#FAF6EE] border-[#D4C3A3]',
    title: 'text-[#3D2614]',
    badge: 'bg-[#EADBCE] text-[#5C3D24] border-[#CBB59D]',
  },
  amber: {
    card: 'bg-[#FAF6EE] border-[#FCD34D]',
    title: 'text-[#92400E]',
    badge: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  },
  emerald: {
    card: 'bg-[#FAF6EE] border-[#86EFAC]',
    title: 'text-[#166534]',
    badge: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  },
  rose: {
    card: 'bg-[#FAF6EE] border-[#FCA5A5]',
    title: 'text-[#991B1B]',
    badge: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
  },
  sky: {
    card: 'bg-[#FAF6EE] border-[#7DD3FC]',
    title: 'text-[#075985]',
    badge: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
  },
  purple: {
    card: 'bg-[#FAF6EE] border-[#D8B4FE]',
    title: 'text-[#6B21A8]',
    badge: 'bg-[#F3E8FF] text-[#6B21A8] border-[#E9D5FF]',
  },
}

const GRADE_TONE_CLASSES: Record<string, string> = {
  emerald: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
  sky: 'bg-[#E0F2FE] text-[#075985] border-[#7DD3FC]',
  amber: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]',
  orange: 'bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74]',
  rose: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
  neutral: 'bg-[#F5EFE6] text-[#3D2614] border-[#D4C3A3]',
}

export interface RestStatBadge {
  value: string
  label: string
  className: string
}

export function parseRestStatBadges(statsStr: string, locale: LocaleId): RestStatBadge[] {
  const tokens: RestStatBadge[] = []
  const regex = /([+-]\d+)\s*(⚡|★|⚠|[^\s]+)/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(statsStr)) !== null) {
    const value = match[1]
    const rawKind = match[2]
    const isPositive = value.startsWith('+')

    if (rawKind === '⚡') {
      tokens.push({
        value,
        label: t('common.energy', undefined, locale),
        className: isPositive
          ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#93C5FD]'
          : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5]',
      })
    } else if (rawKind === '★') {
      tokens.push({
        value,
        label: t('common.joy', undefined, locale),
        className: isPositive
          ? 'bg-[#FEFCE8] text-[#A16207] border-[#FDE047]'
          : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5]',
      })
    } else if (rawKind === '⚠') {
      tokens.push({
        value,
        label: t('common.stress', undefined, locale),
        className: !isPositive
          ? 'bg-[#ECFDF5] text-[#047857] border-[#6EE7B7]'
          : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5]',
      })
    } else {
      tokens.push({
        value,
        label: t('common.understanding', undefined, locale),
        className: 'bg-[#FFF7ED] text-[#C2410C] border-[#FDBA74]',
      })
    }
  }
  return tokens
}

const GuideCard: React.FC<{ item: GuideCardItem; compact?: boolean }> = ({ item, compact = false }) => {
  const tone = TONE_CLASSES[item.tone ?? 'neutral']
  return (
    <div className={`${compact ? 'p-4.5' : 'p-5'} rounded-2xl border-2 shadow-xs ${tone.card}`}>
      <div className="flex items-start justify-between gap-3 mb-2">
        <h4 className={`font-black text-xl leading-snug ${tone.title}`}>{item.title}</h4>
        {item.badge && (
          <span className={`px-3 py-1 rounded-lg text-sm font-black uppercase tracking-wider border shrink-0 ${tone.badge}`}>
            {item.badge}
          </span>
        )}
      </div>
      <p className="text-base text-[#5C3D24] font-semibold leading-relaxed">{item.summary}</p>
      {item.bullets && item.bullets.length > 0 && (
        <ul className="mt-3 space-y-2 text-base text-[#3D2614] font-medium leading-relaxed">
          {item.bullets.map((b, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="text-[#8C6D53] font-black mt-0.5">•</span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export const TutorialModal: React.FC<TutorialModalProps> = ({
  isOpen,
  onClose,
  isInGame = false,
  currentRun = null,
  onStartSpotlightTour,
  initialChapter = 'basics',
}) => {
  const [activeChapter, setActiveChapter] = useState<GuidebookChapterId>(initialChapter)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [restFilter, setRestFilter] = useState<RestValenceFilter>('all')
  const [charFilter, setCharFilter] = useState<CharacterCategoryFilter>('all')
  const contentScrollRef = useRef<HTMLDivElement | null>(null)

  const locale = useSettingsStore((s) => s.locale)
  const guide = ACADEMIC_GUIDE_DATA[locale] ?? ACADEMIC_GUIDE_DATA.id

  useEffect(() => {
    if (isOpen && initialChapter) {
      setActiveChapter(initialChapter)
    }
  }, [isOpen, initialChapter])

  useEffect(() => {
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0
    }
  }, [activeChapter])

  if (!isOpen) return null

  const activeIndex = Math.max(
    0,
    guide.chapters.findIndex((c) => c.id === activeChapter)
  )
  const currentChapterMeta = guide.chapters[activeIndex] ?? guide.chapters[0]
  const prevChapter = activeIndex > 0 ? guide.chapters[activeIndex - 1] : null
  const nextChapter = activeIndex < guide.chapters.length - 1 ? guide.chapters[activeIndex + 1] : null

  const filteredRests =
    restFilter === 'all' ? guide.rest.items : guide.rest.items.filter((r) => r.valence === restFilter)

  const filteredChars =
    charFilter === 'all'
      ? guide.characters.items
      : guide.characters.items.filter((c) => c.category === charFilter)

  const handleSelectChapter = (id: GuidebookChapterId) => {
    soundManager.playSfx('click')
    setActiveChapter(id)
  }

  return (
    <AnimatePresence>
      <ModalBackdrop zIndex="z-[120]" onClose={onClose}>
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.18 }}
          className="w-[1440px] max-w-[95%] h-[880px] max-h-[92%]"
        >
          <GlassPanel
            shape="cutBoth"
            tone="glass-strong"
            className="w-full h-full"
            innerClassName="p-7 flex flex-col justify-between text-[#3D2614] h-full"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b-2 border-[#D4C3A3]/70 pb-4 shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#EADBCE] border-2 border-[#CBB59D] flex items-center justify-center text-[#3D2614] shadow-xs">
                  <BookOpen size={24} />
                </div>
                <div>
                  <h3 className="font-black text-3xl text-[#3D2614] tracking-wide">
                    {guide.headerTitle}
                  </h3>
                  <p className="text-base text-[#7A583A] font-bold mt-0.5">{guide.headerDesc}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {onStartSpotlightTour && (
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click')
                      onStartSpotlightTour()
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] border-2 border-[#3D2614] text-sm font-black tracking-wide flex items-center gap-2 cursor-pointer transition-colors shadow-xs flat-sheen"
                  >
                    <Crosshair size={18} />
                    <span>{t('tutorialV2.spotlightTourBtn', undefined, locale)}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click')
                    onClose()
                  }}
                  className="p-2.5 rounded-xl bg-[#FAF6EE] hover:bg-[#FEE2E2] text-[#7A583A] hover:text-[#991B1B] border-2 border-[#D4C3A3] hover:border-[#FECACA] transition-colors cursor-pointer"
                  title={guide.closeTooltip}
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            {/* In-Game Contextual Emergency Diagnosis Strip */}
            {isInGame && currentRun && (() => {
              const activeChar =
                charactersData.find((c) => c.id === currentRun.characterId) ??
                EXPERT_CHARACTERS.find((c) => c.id === currentRun.characterId)
              const hasReadyTask = currentRun.activeTasks.some(
                (tk) => tk.status === 'ACTIVE' && tk.progress >= tk.targetProgress
              )
              const alerts: string[] = []
              if (currentRun.stats.stress >= 8) {
                alerts.push(t('tutorialV2.emergencyStress', { stress: currentRun.stats.stress }, locale))
              }
              if (currentRun.stats.joy <= 2) {
                alerts.push(t('tutorialV2.emergencyJoy', { joy: currentRun.stats.joy }, locale))
              }
              if (currentRun.absenceCount >= 1) {
                alerts.push(t('tutorialV2.emergencyAbsence', { count: currentRun.absenceCount }, locale))
              }
              if (hasReadyTask) {
                alerts.push(t('tutorialV2.emergencyReadyTask', undefined, locale))
              }
              const isAlert = currentRun.stats.stress >= 8 || currentRun.stats.joy <= 2 || currentRun.absenceCount >= 1
              return (
                <div
                  className={`mt-3 px-4 py-3 rounded-xl border-2 flex items-center justify-between gap-4 shrink-0 ${
                    isAlert
                      ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                      : 'bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <AlertTriangle size={20} className="shrink-0 mt-0.5" />
                    <div className="text-sm font-bold leading-snug">
                      <span className="font-black uppercase tracking-wider mr-2">
                        {t('tutorialV2.emergencyTitle', undefined, locale)}:
                      </span>
                      <span>
                        {alerts.length > 0 ? alerts.join(' · ') : t('tutorialV2.emergencySafe', undefined, locale)}
                      </span>
                    </div>
                  </div>
                  {activeChar && (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playSfx('click')
                        setCharFilter(EXPERT_CHARACTERS.some((c) => c.id === activeChar.id) ? 'expert' : 'regular')
                        setActiveChapter('characters')
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#FAF6EE] hover:bg-[#EADBCE] text-[#3D2614] border-2 border-[#CBB59D] text-xs font-black uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
                    >
                      {t('tutorialV2.openCharGuideBtn', { name: activeChar.name }, locale)}
                    </button>
                  )}
                </div>
              )
            })()}

            {/* 2-Panel Binder Body */}
            <div className="flex-1 flex my-4 min-h-0">
              {/* Left Chapter Index (Smooth Collapsible) */}
              <AnimatePresence initial={false}>
                {isSidebarOpen && (
                  <motion.div
                    key="guidebook-sidebar"
                    initial={{ width: 0, opacity: 0, marginRight: 0 }}
                    animate={{ width: 290, opacity: 1, marginRight: 20 }}
                    exit={{ width: 0, opacity: 0, marginRight: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="shrink-0 overflow-hidden flex"
                  >
                    <div className="w-[300px] shrink-0 flex flex-col bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-3.5 overflow-y-auto">
                      <div className="px-2.5 py-1.5 text-sm font-black uppercase tracking-wider text-[#7A583A]">
                        {guide.chapterLabel}
                      </div>
                      <div className="space-y-2 mt-1">
                        {guide.chapters.map((ch) => {
                          const Icon = CHAPTER_ICONS[ch.id]
                          const isActive = ch.id === activeChapter
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => handleSelectChapter(ch.id)}
                              className={`w-full text-left px-3.5 py-3 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 flat-sheen ${
                                isActive
                                  ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614] shadow-sm'
                                  : 'bg-[#FAF6EE] text-[#3D2614] border-[#D4C3A3] hover:bg-[#EADBCE]/60'
                              }`}
                            >
                              <div
                                className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                                  isActive ? 'bg-[#5C3D24] text-[#FDE68A]' : 'bg-[#EADBCE] text-[#5C3D24]'
                                }`}
                              >
                                <Icon size={18} />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`text-sm font-black ${
                                      isActive ? 'text-[#FDE68A]' : 'text-[#8C6D53]'
                                    }`}
                                  >
                                    {ch.num}
                                  </span>
                                  <span className="font-black text-base leading-tight truncate">
                                    {ch.label}
                                  </span>
                                </div>
                                <p
                                  className={`text-sm font-semibold mt-0.5 leading-snug ${
                                    isActive ? 'text-[#EADBCE]' : 'text-[#7A583A]'
                                  }`}
                                >
                                  {ch.subtitle}
                                </p>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Right Content Sheet */}
              <div className="flex-1 flex flex-col bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-2xl p-5 min-w-0 min-h-0">
                <div className="flex items-center justify-between gap-4 border-b-2 border-[#D4C3A3]/70 pb-3 mb-4 shrink-0">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <button
                      type="button"
                      data-testid="toggle-guidebook-sidebar"
                      aria-expanded={isSidebarOpen}
                      aria-label={guide.chapterLabel}
                      onClick={() => {
                        soundManager.playSfx('click')
                        setIsSidebarOpen((prev) => !prev)
                      }}
                      className={`px-4 py-2.5 rounded-xl border-2 text-sm font-black uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer shrink-0 flat-sheen ${
                        isSidebarOpen
                          ? 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
                          : 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614] hover:bg-[#5C3D24]'
                      }`}
                    >
                      {isSidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
                      <span>{guide.chapterLabel}</span>
                    </button>
                    <div className="min-w-0">
                      <span className="text-sm font-black uppercase tracking-wider text-[#8C6D53]">
                        {currentChapterMeta.num} · {currentChapterMeta.subtitle}
                      </span>
                      <h4 className="font-black text-2xl text-[#3D2614] leading-snug truncate">
                        {currentChapterMeta.label}
                      </h4>
                    </div>
                  </div>

                  {/* Contextual Filter Pills */}
                  {activeChapter === 'rest' && (
                    <div className="flex items-center gap-2 shrink-0">
                      {(
                        [
                          ['all', guide.filters.all],
                          ['Positif', guide.filters.positive],
                          ['Netral', guide.filters.neutral],
                          ['Negatif', guide.filters.negative],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            soundManager.playSfx('click')
                            setRestFilter(val)
                          }}
                          className={`px-4 py-2 rounded-xl text-sm font-black uppercase tracking-wider border-2 cursor-pointer transition-colors ${
                            restFilter === val
                              ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                              : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  {activeChapter === 'characters' && (
                    <div className="flex items-center gap-2 shrink-0">
                      {(
                        [
                          ['all', guide.filters.all],
                          ['regular', guide.filters.regular],
                          ['expert', guide.filters.expert],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            soundManager.playSfx('click')
                            setCharFilter(val)
                          }}
                          className={`px-4 py-2 rounded-xl text-sm font-black uppercase tracking-wider border-2 cursor-pointer transition-colors ${
                            charFilter === val
                              ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                              : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#EADBCE]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Scrollable Chapter Body */}
                <div ref={contentScrollRef} className="flex-1 overflow-y-auto pr-2 space-y-4">
                  {activeChapter === 'basics' && (
                    <>
                      <p className="text-lg font-semibold text-[#5C3D24] leading-relaxed bg-[#FAF6EE] p-4.5 rounded-xl border border-[#D4C3A3]">
                        {guide.basics.intro}
                      </p>
                      <div className="space-y-4">
                        {guide.basics.cards.map((c, i) => (
                          <GuideCard key={i} item={c} />
                        ))}
                      </div>
                    </>
                  )}

                  {activeChapter === 'vitals' && (
                    <>
                      <p className="text-lg font-semibold text-[#5C3D24] leading-relaxed bg-[#FAF6EE] p-4.5 rounded-xl border border-[#D4C3A3]">
                        {guide.vitals.intro}
                      </p>
                      <div className="grid grid-cols-3 gap-4">
                        {guide.vitals.vitalCards.map((c, i) => (
                          <GuideCard key={i} item={c} compact />
                        ))}
                      </div>
                      <GuideCard item={guide.vitals.burdenCard} />
                      <h5 className="font-black text-lg text-[#3D2614] pt-1">
                        {guide.vitals.conditionsTitle}
                      </h5>
                      <div className="grid grid-cols-3 gap-4">
                        {guide.vitals.conditionCards.map((c, i) => (
                          <GuideCard key={i} item={c} compact />
                        ))}
                      </div>
                    </>
                  )}

                  {activeChapter === 'lectures' && (
                    <>
                      <p className="text-lg font-semibold text-[#5C3D24] leading-relaxed bg-[#FAF6EE] p-4.5 rounded-xl border border-[#D4C3A3]">
                        {guide.lectures.intro}
                      </p>
                      <div className="grid grid-cols-2 gap-4">
                        {guide.lectures.lectureCards.map((c, i) => (
                          <GuideCard key={i} item={c} />
                        ))}
                      </div>
                      <GuideCard item={guide.lectures.formulaCard} />
                      <div className="p-5 bg-[#FAF6EE] rounded-2xl border-2 border-[#D4C3A3]">
                        <h5 className="font-black text-xl text-[#3D2614] mb-1">
                          {guide.lectures.gradeTableTitle}
                        </h5>
                        <p className="text-base font-medium text-[#7A583A] mb-3">
                          {guide.lectures.gradeTableNote}
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                          {guide.lectures.gradeRows.map((row, idx) => (
                            <div
                              key={idx}
                              className={`flex items-center justify-between px-4 py-3 rounded-xl border font-bold text-base ${
                                GRADE_TONE_CLASSES[row.tone] ?? GRADE_TONE_CLASSES.neutral
                              }`}
                            >
                              <span className="font-black">{row.range}</span>
                              <span className="text-right">{row.breakdown}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {activeChapter === 'tasks' && (
                    <>
                      <p className="text-lg font-semibold text-[#5C3D24] leading-relaxed bg-[#FAF6EE] p-4.5 rounded-xl border border-[#D4C3A3]">
                        {guide.tasks.intro}
                      </p>
                      <div className="grid grid-cols-2 gap-4">
                        {guide.tasks.scaleCards.map((c, i) => (
                          <GuideCard key={i} item={c} compact />
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        {guide.tasks.specialCards.map((c, i) => (
                          <GuideCard key={i} item={c} />
                        ))}
                      </div>
                      <h5 className="font-black text-lg text-[#3D2614] pt-1">
                        {guide.tasks.optionalTitle}
                      </h5>
                      <div className="space-y-3.5">
                        {guide.tasks.optionalCards.map((c, i) => (
                          <GuideCard key={i} item={c} compact />
                        ))}
                      </div>
                      <GuideCard item={guide.tasks.closingCard} />
                    </>
                  )}

                  {activeChapter === 'rest' && (
                    <>
                      <p className="text-lg font-semibold text-[#5C3D24] leading-relaxed bg-[#FAF6EE] p-4.5 rounded-xl border border-[#D4C3A3]">
                        {guide.rest.intro}
                      </p>
                      <div className="grid grid-cols-2 gap-4">
                        {guide.rest.mechanicCards.map((c, i) => (
                          <GuideCard key={i} item={c} />
                        ))}
                      </div>
                      <h5 className="font-black text-lg text-[#3D2614] pt-1">
                        {guide.rest.catalogTitle}
                      </h5>
                      <div className="grid grid-cols-2 gap-3.5">
                        {filteredRests.map((item, idx) => {
                          const badgeTone =
                            item.valence === 'Positif'
                              ? 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                              : item.valence === 'Negatif'
                              ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]'
                              : 'bg-[#EADBCE] text-[#5C3D24] border-[#CBB59D]'
                          return (
                            <div
                              key={idx}
                              className="p-4.5 rounded-xl bg-[#FAF6EE] border-2 border-[#D4C3A3] flex flex-col justify-between gap-2.5"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                  <span className="font-black text-lg text-[#3D2614]">{item.name}</span>
                                  <span className={`px-2.5 py-0.5 rounded-md text-sm font-black border ${badgeTone}`}>
                                    {item.rarity}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                                  {parseRestStatBadges(item.stats, locale).map((badge, bIdx) => (
                                    <span
                                      key={bIdx}
                                      className={`px-2.5 py-1 rounded-lg text-sm font-black border ${badge.className}`}
                                    >
                                      {badge.value} {badge.label}
                                    </span>
                                  ))}
                                </div>
                                <p className="text-base font-medium text-[#5C3D24] leading-relaxed">{item.effect}</p>
                              </div>
                              <div className="text-sm font-black text-[#7A583A] pt-2 border-t border-dashed border-[#D4C3A3]">
                                MBTI: {item.mbti}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </>
                  )}

                  {activeChapter === 'cards' && (
                    <>
                      <p className="text-lg font-semibold text-[#5C3D24] leading-relaxed bg-[#FAF6EE] p-4.5 rounded-xl border border-[#D4C3A3]">
                        {guide.cards.intro}
                      </p>
                      <div className="grid grid-cols-3 gap-4">
                        {guide.cards.cycleCards.map((c, i) => (
                          <GuideCard key={i} item={c} compact />
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        {guide.cards.comboCards.map((c, i) => (
                          <GuideCard key={i} item={c} />
                        ))}
                      </div>
                      <h5 className="font-black text-lg text-[#991B1B] pt-1 flex items-center gap-2">
                        <AlertTriangle size={20} />
                        <span>{guide.cards.fallacyTitle}</span>
                      </h5>
                      <div className="grid grid-cols-2 gap-3.5">
                        {guide.cards.fallacyCards.map((c, i) => (
                          <GuideCard key={i} item={c} compact />
                        ))}
                      </div>
                    </>
                  )}

                  {activeChapter === 'characters' && (
                    <>
                      <p className="text-lg font-semibold text-[#5C3D24] leading-relaxed bg-[#FAF6EE] p-4.5 rounded-xl border border-[#D4C3A3]">
                        {guide.characters.intro}
                      </p>
                      <div className="space-y-4">
                        {filteredChars.map((ch, idx) => {
                          const catBadge =
                            ch.category === 'expert'
                              ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]'
                              : 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                          return (
                            <div
                              key={idx}
                              className="p-5 rounded-2xl bg-[#FAF6EE] border-2 border-[#D4C3A3] shadow-xs"
                            >
                              <div className="flex items-start justify-between gap-3 mb-2">
                                <div>
                                  <h5 className="font-black text-xl text-[#3D2614]">
                                    {ch.name} · {ch.traitName}
                                  </h5>
                                  <p className="text-base font-bold text-[#7A583A] mt-0.5">
                                    {ch.role} · {ch.initialStats}
                                  </p>
                                </div>
                                <span
                                  className={`px-3 py-1 rounded-lg text-sm font-black uppercase border shrink-0 ${catBadge}`}
                                >
                                  {ch.category === 'expert'
                                    ? guide.filters.expert
                                    : guide.filters.regular}
                                </span>
                              </div>
                              <ul className="space-y-2 text-base font-medium text-[#3D2614] leading-relaxed mt-3">
                                {ch.mechanics.map((m, mIdx) => (
                                  <li key={mIdx} className="flex items-start gap-2.5">
                                    <span className="text-[#8C6D53] font-black mt-0.5">•</span>
                                    <span>{m}</span>
                                  </li>
                                ))}
                              </ul>
                              <div className="mt-3.5 p-3.5 rounded-xl bg-[#F5EFE6] border border-[#CBB59D] text-base text-[#3D2614] font-semibold leading-relaxed">
                                <span className="font-black text-[#166534] mr-1.5">
                                  {guide.filters.charStrategyLabel}:
                                </span>
                                {ch.strategy}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </>
                  )}

                  {activeChapter === 'endings' && (
                    <>
                      <p className="text-lg font-semibold text-[#5C3D24] leading-relaxed bg-[#FAF6EE] p-4.5 rounded-xl border border-[#D4C3A3]">
                        {guide.endings.intro}
                      </p>
                      <GuideCard item={guide.endings.scoreCard} />
                      <h5 className="font-black text-lg text-[#166534] pt-1 flex items-center gap-2">
                        <CheckCircle2 size={20} />
                        <span>{guide.endings.victoryTitle}</span>
                      </h5>
                      <div className="grid grid-cols-2 gap-3.5">
                        {guide.endings.items
                          .filter((e) => e.category === 'Victory')
                          .map((e, i) => (
                            <div
                              key={i}
                              className="p-4.5 rounded-xl bg-[#FAF6EE] border-2 border-[#86EFAC]"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="font-black text-lg text-[#166534]">
                                  {e.label} · {e.title}
                                </span>
                                <span className="px-2.5 py-0.5 rounded text-sm font-black bg-[#DCFCE7] text-[#166534] border border-[#86EFAC] shrink-0">
                                  {e.rank}
                                </span>
                              </div>
                              <p className="text-base font-medium text-[#3D2614] leading-relaxed">
                                {e.requirement}
                              </p>
                            </div>
                          ))}
                      </div>
                      <h5 className="font-black text-lg text-[#991B1B] pt-1 flex items-center gap-2">
                        <AlertTriangle size={20} />
                        <span>{guide.endings.defeatTitle}</span>
                      </h5>
                      <div className="grid grid-cols-2 gap-3.5">
                        {guide.endings.items
                          .filter((e) => e.category === 'Defeat')
                          .map((e, i) => (
                            <div
                              key={i}
                              className="p-4.5 rounded-xl bg-[#FAF6EE] border-2 border-[#FCA5A5]"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="font-black text-lg text-[#991B1B]">
                                  {e.label} · {e.title}
                                </span>
                                <span className="px-2.5 py-0.5 rounded text-sm font-black bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] shrink-0">
                                  {e.rank}
                                </span>
                              </div>
                              <p className="text-base font-medium text-[#3D2614] leading-relaxed">
                                {e.requirement}
                              </p>
                            </div>
                          ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Chapter Navigation */}
            <div className="pt-3 border-t-2 border-[#D4C3A3]/70 flex items-center justify-between gap-4 shrink-0">
              <div className="flex-1 flex justify-start">
                {prevChapter && (
                  <button
                    type="button"
                    onClick={() => handleSelectChapter(prevChapter.id)}
                    className="relative overflow-hidden px-5 h-12 bg-[#FAF6EE] hover:bg-[#EADBCE] text-[#3D2614] border-2 border-[#D4C3A3] text-base font-black rounded-xl flex items-center gap-2 cursor-pointer transition-colors flat-sheen"
                  >
                    <ChevronLeft size={20} />
                    <span>{prevChapter.num} · {prevChapter.label}</span>
                  </button>
                )}
              </div>

              <div className="px-4 py-1.5 rounded-xl bg-[#EADBCE] border border-[#CBB59D] text-sm font-black tracking-wider text-[#5C3D24] uppercase shrink-0">
                {currentChapterMeta.num} / 0{guide.chapters.length}
              </div>

              <div className="flex-1 flex justify-end">
                {nextChapter && (
                  <button
                    type="button"
                    onClick={() => handleSelectChapter(nextChapter.id)}
                    className="relative overflow-hidden px-5 h-12 bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] border-2 border-[#3D2614] text-base font-black rounded-xl flex items-center gap-2 cursor-pointer transition-colors shadow-sm flat-sheen"
                  >
                    <span>{nextChapter.num} · {nextChapter.label}</span>
                    <ChevronRight size={20} />
                  </button>
                )}
              </div>
            </div>
          </GlassPanel>
        </motion.div>
      </ModalBackdrop>
    </AnimatePresence>
  )
}
