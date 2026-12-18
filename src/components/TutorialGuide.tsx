// src/components/TutorialGuide.tsx - Comprehensive Interactive UI Tour & Guided Sandbox
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { driver, type Driver, type DriveStep } from 'driver.js'
import 'driver.js/dist/driver.css'
import { LogOut } from 'lucide-react'
import { soundManager } from './AudioPlayer'
import {
  INTERACTIVE_TUTORIAL_STEPS,
  getInteractiveTutorialSteps,
  getInteractiveTutorialLabels,
  getInteractivePracticeStepText,
  getDriverStageConfig,
  type TutorialModalView,
} from './GameplayHelpTour'
import { LectureSlot } from './LectureSlot'
import { TutorialCompletionModal } from './TutorialCompletionModal'
import type { CharacterId, Phase, TaskRunState, TechniqueId } from '../data/types'
import { useGameStore } from '../store/useGameStore'
import { useSettingsStore } from '../store/useSettingsStore'

export interface TutorialGuideProps {
  phase: Phase
  cycle: number
  activeTasks: TaskRunState[]
  selectedCardId?: TechniqueId | null
  isRestSelected?: boolean
  isSidebarOpen?: boolean
  isTurnInModalOpen?: boolean
  onSetSidebarOpen?: (open: boolean) => void
  onStartNewRun: () => void
  onStartRecommendedChar?: (characterId: CharacterId) => void
  onQuit: () => void
}

export type TutorialInteractiveStep =
  | 'TOUR'
  | 'PRACTICE_PIN_TASK'
  | 'PRACTICE_ACTIVATE_TASK'
  | 'PRACTICE_REROLL'
  | 'PRACTICE_REST'
  | 'PRACTICE_EXECUTE_REST'
  | 'PRACTICE_REST_OUTCOME'
  | 'SELECT_POMODORO'
  | 'EXECUTE_POMODORO'
  | 'CLICK_TURN_IN'
  | 'CONFIRM_TURN_IN'
  | 'COMPLETED'

type StepDef = {
  element: string
  title: string
  description: string
  side: 'top' | 'bottom' | 'left' | 'right'
  align: 'start' | 'center' | 'end'
  badge?: string
  bannerTitle?: string
  instruction?: string
  tip?: string
}

export const TutorialGuide: React.FC<TutorialGuideProps> = ({
  activeTasks,
  selectedCardId = null,
  isRestSelected = false,
  isSidebarOpen = false,
  isTurnInModalOpen = false,
  onSetSidebarOpen,
  onStartNewRun,
  onStartRecommendedChar,
  onQuit,
}) => {
  const locale = useSettingsStore((s) => s.locale)
  const currentRun = useGameStore((s) => s.currentRun)
  const finishTutorialRun = useGameStore((s) => s.finishTutorialRun)
  const quitTutorialRun = useGameStore((s) => s.quitTutorialRun)

  const [tourCompleted, setTourCompleted] = useState(false)
  const [showLecturePreview, setShowLecturePreview] = useState(false)
  const [isCompletedModalOpen, setIsCompletedModalOpen] = useState(false)
  const [hasPracticedActivateTask, setHasPracticedActivateTask] = useState(false)
  const [hasPracticedRest, setHasPracticedRest] = useState(false)
  const prevRestResultRef = useRef<boolean>(false)

  const driverInstanceRef = useRef<Driver | null>(null)
  const stepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentModalViewRef = useRef<TutorialModalView>('NONE')

  // Zero-scroll lock to prevent any element or window from shifting horizontally
  useEffect(() => {
    const lockScroll = () => {
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0)
      if (document.documentElement.scrollLeft !== 0) document.documentElement.scrollLeft = 0
      if (document.body.scrollLeft !== 0) document.body.scrollLeft = 0
      const container = document.getElementById('stage-viewport-container')
      if (container && container.scrollLeft !== 0) container.scrollLeft = 0
      const wrapper = document.getElementById('stage-viewport-wrapper')
      if (wrapper && wrapper.scrollLeft !== 0) wrapper.scrollLeft = 0
      const stage = document.getElementById('game-stage')
      if (stage && stage.scrollLeft !== 0) stage.scrollLeft = 0
    }
    window.addEventListener('scroll', lockScroll, { capture: true, passive: true })
    return () => window.removeEventListener('scroll', lockScroll, { capture: true })
  }, [])

  useEffect(() => {
    const hasResult = Boolean(currentRun?.lastRestResult)
    if (prevRestResultRef.current && !hasResult) setHasPracticedRest(true)
    prevRestResultRef.current = hasResult
  }, [currentRun?.lastRestResult])

  useEffect(() => {
    if (tourCompleted) document.body.classList.add('driver-interactive-sandbox')
    else document.body.classList.remove('driver-interactive-sandbox')
    return () => document.body.classList.remove('driver-interactive-sandbox')
  }, [tourCompleted])

  const applyModalView = useCallback((view: TutorialModalView) => {
    window.scrollTo(0, 0)
    currentModalViewRef.current = view
    window.dispatchEvent(new CustomEvent('jadwalin:tutorial-char-modal', { detail: view === 'CHAR_MODAL' }))
    setShowLecturePreview(view === 'LECTURE_PREVIEW')
    onSetSidebarOpen?.(view === 'DOSSIER')
  }, [onSetSidebarOpen])

  const isTask3Pinned = (currentRun?.pinnedTaskIds ?? []).includes('TSK-0103')
  const hasRerolled = (currentRun?.rerollsLeft ?? 2) < 2
  const journalTask = activeTasks.find((t) => t.id === 'TSK-0101')
  const isJournalCompleted = !journalTask || journalTask.status === 'COMPLETED'
  const isJournalReady = journalTask && journalTask.progress >= journalTask.targetProgress

  useEffect(() => {
    if (tourCompleted && isTask3Pinned && isSidebarOpen) {
      const timer = setTimeout(() => { onSetSidebarOpen?.(false); window.scrollTo(0, 0) }, 350)
      return () => clearTimeout(timer)
    }
  }, [tourCompleted, isTask3Pinned, isSidebarOpen, onSetSidebarOpen])

  const currentStep: TutorialInteractiveStep = !tourCompleted
    ? 'TOUR'
    : isJournalCompleted
    ? 'COMPLETED'
    : isTurnInModalOpen
    ? 'CONFIRM_TURN_IN'
    : isJournalReady
    ? 'CLICK_TURN_IN'
    : !isTask3Pinned
    ? 'PRACTICE_PIN_TASK'
    : !hasPracticedActivateTask
    ? 'PRACTICE_ACTIVATE_TASK'
    : !hasRerolled
    ? 'PRACTICE_REROLL'
    : currentRun?.lastRestResult
    ? 'PRACTICE_REST_OUTCOME'
    : !hasPracticedRest
    ? isRestSelected ? 'PRACTICE_EXECUTE_REST' : 'PRACTICE_REST'
    : selectedCardId === 'TEK_01'
    ? 'EXECUTE_POMODORO'
    : 'SELECT_POMODORO'

  // Click listener for PRACTICE_ACTIVATE_TASK step
  useEffect(() => {
    if (currentStep !== 'PRACTICE_ACTIVATE_TASK') return
    const handleCardClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (target.closest('#tutorial-task-card-TSK-0101') || target.closest('#tutorial-pin-slots')) {
        soundManager.playSfx('card')
        useGameStore.getState().setSelectedTaskId('TSK-0101')
        setHasPracticedActivateTask(true)
      }
    }
    window.addEventListener('click', handleCardClick, true)
    return () => window.removeEventListener('click', handleCardClick, true)
  }, [currentStep])

  // Click & key listener for PRACTICE_REST_OUTCOME step
  useEffect(() => {
    if (currentStep !== 'PRACTICE_REST_OUTCOME') return
    let dismissed = false

    const handleOutcomeDismiss = () => {
      if (dismissed) return
      dismissed = true
      soundManager.playSfx('click')
      useGameStore.getState().clearLastRestResult()
      setHasPracticedRest(true)
      if (driverInstanceRef.current?.isActive()) {
        driverInstanceRef.current.destroy()
        driverInstanceRef.current = null
      }
    }

    const handleClick = (e: MouseEvent | PointerEvent) => {
      const target = e.target as HTMLElement | null
      // Do not dismiss if the player is clicking the skip tour button
      if (target && (target.closest('#skip-tutorial-btn') || target.closest('button')?.textContent?.includes('TUTORIAL') || target.closest('button')?.textContent?.includes('教学') || target.closest('button')?.textContent?.includes('チュートリアル'))) {
        return
      }
      e.stopPropagation()
      handleOutcomeDismiss()
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.stopPropagation()
        handleOutcomeDismiss()
      }
    }

    window.addEventListener('click', handleClick, true)
    window.addEventListener('pointerdown', handleClick, true)
    window.addEventListener('keydown', handleKey, true)
    return () => {
      window.removeEventListener('click', handleClick, true)
      window.removeEventListener('pointerdown', handleClick, true)
      window.removeEventListener('keydown', handleKey, true)
    }
  }, [currentStep])

  // 1. Comprehensive 25-Step Driver.js UI Walkthrough on mount
  useEffect(() => {
    let isCancelled = false
    const navigateToStep = (targetIdx: number) => {
      window.scrollTo(0, 0)
      if (isCancelled || !driverInstanceRef.current) return
      if (stepTimerRef.current) clearTimeout(stepTimerRef.current)
      if (targetIdx < 0) return
      if (targetIdx >= INTERACTIVE_TUTORIAL_STEPS.length) {
        applyModalView('NONE'); setTourCompleted(true); driverInstanceRef.current.destroy(); return
      }
      const targetDef = INTERACTIVE_TUTORIAL_STEPS[targetIdx]
      const prevView = currentModalViewRef.current
      const nextView = targetDef.modalView
      if (prevView !== nextView) {
        applyModalView(nextView)
        const waitMs = nextView === 'DOSSIER' ? 280 : prevView === 'DOSSIER' ? 220 : 90
        stepTimerRef.current = setTimeout(() => {
          window.scrollTo(0, 0)
          if (!isCancelled && driverInstanceRef.current) driverInstanceRef.current.moveTo(targetIdx)
        }, waitMs)
      } else {
        driverInstanceRef.current.moveTo(targetIdx)
      }
    }

    const stepsDef = getInteractiveTutorialSteps(locale)
    const labels = getInteractiveTutorialLabels(locale)
    const driveSteps: DriveStep[] = stepsDef.map((s) => ({
      element: s.element,
      popover: { title: s.title, description: s.description, side: s.side, align: s.align },
    }))

    const timer = setTimeout(() => {
      if (isCancelled) return
      window.scrollTo(0, 0)
      const { stagePadding, stageRadius } = getDriverStageConfig()
      const driverObj = driver({
        animate: true, allowClose: false, allowKeyboardControl: false, allowScroll: false, smoothScroll: false,
        overlayOpacity: 0.72, overlayClickBehavior: 'none', stagePadding, stageRadius,
        popoverClass: 'crystal-driver-popover', nextBtnText: labels.next, prevBtnText: labels.prev,
        doneBtnText: labels.done, showProgress: true, progressText: labels.progress,
        onPopoverRender: () => { window.scrollTo(0, 0); soundManager.playSfx('open') },
        onNextClick: (_el, _step, { state }) => navigateToStep((state.activeIndex ?? 0) + 1),
        onPrevClick: (_el, _step, { state }) => navigateToStep((state.activeIndex ?? 0) - 1),
        onDoneClick: () => { applyModalView('NONE'); setTourCompleted(true); driverObj.destroy() },
        onDestroyed: () => { if (!isCancelled) { applyModalView('NONE'); setTourCompleted(true) } },
        steps: driveSteps,
      })
      driverInstanceRef.current = driverObj
      driverObj.drive(0)
    }, 80)

    return () => {
      isCancelled = true
      clearTimeout(timer)
      if (stepTimerRef.current) clearTimeout(stepTimerRef.current)
      applyModalView('NONE')
      if (driverInstanceRef.current) {
        try { driverInstanceRef.current.destroy() } catch { /* ignore */ }
        driverInstanceRef.current = null
      }
      document.body.classList.remove('driver-active', 'driver-fade', 'driver-simple', 'driver-no-scroll')
      document.querySelectorAll('.driver-overlay, .driver-popover').forEach((el) => el.remove())
    }
  }, [applyModalView, locale])

  const getStepDefinition = (): StepDef | null => {
    switch (currentStep) {
      case 'PRACTICE_PIN_TASK': {
        const text = getInteractivePracticeStepText('PRACTICE_PIN_TASK', isSidebarOpen ? 'drawer' : 'slot', locale)
        return isSidebarOpen
          ? {
              element: '#task-pin-button-TSK-0103',
              side: 'left',
              align: 'center',
              ...text,
            }
          : {
              element: document.querySelector('#tutorial-empty-pin-slot-2') ? '#tutorial-empty-pin-slot-2' : '#tutorial-pin-slots',
              side: 'bottom',
              align: 'center',
              ...text,
            }
      }
      case 'PRACTICE_ACTIVATE_TASK': {
        const text = getInteractivePracticeStepText('PRACTICE_ACTIVATE_TASK', 'normal', locale)
        return {
          element: document.querySelector('#tutorial-task-card-TSK-0101') ? '#tutorial-task-card-TSK-0101' : '#tutorial-pin-slots',
          side: 'bottom',
          align: 'start',
          ...text,
        }
      }
      case 'PRACTICE_REROLL': {
        const text = getInteractivePracticeStepText('PRACTICE_REROLL', 'normal', locale)
        return {
          element: '#tutorial-reroll',
          side: 'top',
          align: 'center',
          ...text,
        }
      }
      case 'PRACTICE_REST': {
        const text = getInteractivePracticeStepText('PRACTICE_REST', 'normal', locale)
        return {
          element: '#tutorial-rest-button',
          side: 'top',
          align: 'center',
          ...text,
        }
      }
      case 'PRACTICE_EXECUTE_REST': {
        const text = getInteractivePracticeStepText('PRACTICE_EXECUTE_REST', 'normal', locale)
        return {
          element: '#tutorial-execute-button',
          side: 'top',
          align: 'center',
          ...text,
        }
      }
      case 'PRACTICE_REST_OUTCOME': {
        const text = getInteractivePracticeStepText('PRACTICE_REST_OUTCOME', 'normal', locale)
        return {
          element: '#tutorial-rest-outcome-card',
          side: 'bottom',
          align: 'center',
          ...text,
        }
      }
      case 'SELECT_POMODORO': {
        const text = getInteractivePracticeStepText('SELECT_POMODORO', 'normal', locale)
        return {
          element: document.querySelector('#tutorial-card-TEK_01')
            ? '#tutorial-card-TEK_01'
            : document.querySelector('[id^="tutorial-card-TEK_01"]')
            ? '[id^="tutorial-card-TEK_01"]'
            : '#tutorial-hand-cards',
          side: 'top',
          align: 'center',
          ...text,
        }
      }
      case 'EXECUTE_POMODORO': {
        const text = getInteractivePracticeStepText('EXECUTE_POMODORO', 'normal', locale)
        return {
          element: '#tutorial-execute-button',
          side: 'top',
          align: 'center',
          ...text,
        }
      }
      case 'CLICK_TURN_IN': {
        const text = getInteractivePracticeStepText('CLICK_TURN_IN', 'normal', locale)
        return {
          element: '#tutorial-turnin-button',
          side: 'left',
          align: 'start',
          ...text,
        }
      }
      case 'CONFIRM_TURN_IN': {
        const text = getInteractivePracticeStepText('CONFIRM_TURN_IN', 'normal', locale)
        return {
          element: '#tutorial-confirm-turnin',
          side: 'top',
          align: 'center',
          ...text,
        }
      }
      default:
        return null
    }
  }

  const stepDef = getStepDefinition()

  // 2. Interactive Phase Step Spotlight via Driver.js
  useEffect(() => {
    if (!tourCompleted) return
    if (currentStep === 'COMPLETED') {
      if (driverInstanceRef.current?.isActive()) { driverInstanceRef.current.destroy(); driverInstanceRef.current = null }
      setIsCompletedModalOpen(true); return
    }
    if (!stepDef) return

    let attempts = 0
    let retryTimer: ReturnType<typeof setTimeout> | null = null

    const highlightStep = () => {
      window.scrollTo(0, 0)
      const el = document.querySelector(stepDef.element)
      if (!el) {
        if (attempts < 6) { attempts++; retryTimer = setTimeout(highlightStep, 80) }
        return
      }

      if (driverInstanceRef.current?.isActive()) driverInstanceRef.current.destroy()
      const { stagePadding, stageRadius } = getDriverStageConfig()
      const interactiveDriver = driver({
        animate: true, allowClose: false, allowKeyboardControl: false, allowScroll: false, smoothScroll: false,
        overlayOpacity: 0.65, overlayClickBehavior: 'none', stagePadding, stageRadius,
        popoverClass: 'crystal-driver-popover interactive-step-popover', showButtons: [],
        onPopoverRender: () => {
          window.scrollTo(0, 0)
          const c = document.getElementById('stage-viewport-container')
          if (c && c.scrollLeft !== 0) c.scrollLeft = 0
          const w = document.getElementById('stage-viewport-wrapper')
          if (w && w.scrollLeft !== 0) w.scrollLeft = 0
          const s = document.getElementById('game-stage')
          if (s && s.scrollLeft !== 0) s.scrollLeft = 0
          soundManager.playSfx('open')
        },
      })

      driverInstanceRef.current = interactiveDriver
      interactiveDriver.highlight({
        element: stepDef.element,
        popover: { title: stepDef.title, description: stepDef.description, side: stepDef.side, align: stepDef.align, showButtons: [] },
      })
    }

    const delay = isSidebarOpen && currentStep === 'PRACTICE_PIN_TASK' ? 350 : 100
    const timer = setTimeout(highlightStep, delay)
    return () => { clearTimeout(timer); if (retryTimer) clearTimeout(retryTimer) }
  }, [tourCompleted, currentStep, isSidebarOpen, locale])

  const exitTour = (action: () => void) => {
    window.scrollTo(0, 0)
    soundManager.playSfx('click')
    applyModalView('NONE')
    if (driverInstanceRef.current?.isActive()) { driverInstanceRef.current.destroy(); driverInstanceRef.current = null }
    action()
  }

  return (
    <>
      {showLecturePreview && (
        <div className="pointer-events-none">
          <LectureSlot onAttend={() => {}} onSkip={() => {}} absenceCount={0} />
        </div>
      )}

      {/* Top Floating Skip Button */}
      <div className="absolute top-3 right-6 z-[1000000001] flex items-center gap-3 pointer-events-auto">
        <motion.button
          id="skip-tutorial-btn"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => exitTour(() => { quitTutorialRun(); onQuit() })}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#991B1B] text-xs font-black tracking-wide shadow-sm cursor-pointer transition-all select-none relative overflow-hidden flat-sheen"
          title={locale === 'id' ? 'Keluar dari tutorial dan kembali ke menu utama' : 'Exit tutorial and return to main menu'}
        >
          <LogOut size={13} />
          <span>
            {locale === 'id' ? 'LEWATI TUTORIAL' :
             locale === 'en-slang' ? 'SKIP TUTORIAL' :
             locale === 'zh' ? '跳过教学' :
             locale === 'ja' ? 'チュートリアルをスキップ' :
             locale === 'es-MX' ? 'SALTAR TUTORIAL' :
             'SKIP TUTORIAL'}
          </span>
        </motion.button>
      </div>

      {/* Completion Modal with Win Standards & Formulas */}
      <TutorialCompletionModal
        isOpen={isCompletedModalOpen}
        onStartNewRun={() => exitTour(() => { finishTutorialRun(); onStartNewRun() })}
        onStartRecommendedChar={
          onStartRecommendedChar
            ? (charId) => exitTour(() => { finishTutorialRun(); onStartRecommendedChar(charId) })
            : undefined
        }
        onReturnToMainMenu={() => exitTour(() => { quitTutorialRun(); onQuit() })}
      />
    </>
  )
}
