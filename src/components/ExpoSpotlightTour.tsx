// src/components/ExpoSpotlightTour.tsx — Interactive Driver.js walkthrough from first card to receiving Task 2
import React, { useEffect, useRef, useState } from 'react'
import { driver, type Driver, type DriveStep } from 'driver.js'
import 'driver.js/dist/driver.css'
import type { ActiveRunState, TaskRunState, TechniqueId } from '../data/types'
import { useSettingsStore } from '../store/useSettingsStore'
import { t } from '../engine/i18n'

export interface ExpoSpotlightTourProps {
  isActive: boolean
  run: ActiveRunState
  selectedCardId: TechniqueId | null
  isTurnInModalOpen: boolean
  isDraftOpen: boolean
  onFinish: () => void
}

type GuidedStage =
  | 'INTRO_TOUR'
  | 'SELECT_CARD'
  | 'EXECUTE_CARD'
  | 'CLICK_TURN_IN'
  | 'CONFIRM_TURN_IN'
  | 'CONFIRM_STAMP_CONTINUE'
  | 'WAIT_FOR_DRAFT'
  | 'RECEIVE_NEW_TASK'
  | 'DONE'

const findFirstMatching = (selectors: string[]): string | undefined => {
  for (const sel of selectors) {
    if (document.querySelector(sel)) return sel
  }
  return undefined
}

const isFirstTaskReady = (run: ActiveRunState, task?: TaskRunState): boolean => {
  if (!task || task.status === 'COMPLETED') return false
  const u = run.courseUnderstanding[task.course] ?? 0
  return task.progress >= task.targetProgress && u >= task.targetUnderstanding
}

export const ExpoSpotlightTour: React.FC<ExpoSpotlightTourProps> = ({
  isActive,
  run,
  selectedCardId,
  isTurnInModalOpen,
  isDraftOpen,
  onFinish,
}) => {
  const locale = useSettingsStore((s) => s.locale)
  const [introDone, setIntroDone] = useState(false)
  const [confirmClicked, setConfirmClicked] = useState(false)
  const driverRef = useRef<Driver | null>(null)
  const finishedRef = useRef(false)
  const sawNewTaskModalRef = useRef(false)

  const firstTask = run.activeTasks[0]
  const firstTaskDone = firstTask?.status === 'COMPLETED'
  const firstTaskReady = isFirstTaskReady(run, firstTask)
  const hasArrivalModal = Boolean(run.pendingTaskArrival)

  if (hasArrivalModal) {
    sawNewTaskModalRef.current = true
  }

  const stage: GuidedStage = !isActive
    ? 'DONE'
    : !introDone
    ? 'INTRO_TOUR'
    : isDraftOpen
    ? 'WAIT_FOR_DRAFT'
    : hasArrivalModal
    ? 'RECEIVE_NEW_TASK'
    : sawNewTaskModalRef.current || (run.expoSpawnedTaskCount ?? run.activeTasks.length) >= 2
    ? 'DONE'
    : firstTaskDone
    ? 'WAIT_FOR_DRAFT'
    : isTurnInModalOpen
    ? confirmClicked
      ? 'CONFIRM_STAMP_CONTINUE'
      : 'CONFIRM_TURN_IN'
    : firstTaskReady
    ? 'CLICK_TURN_IN'
    : selectedCardId
    ? 'EXECUTE_CARD'
    : 'SELECT_CARD'

  const destroyDriver = () => {
    try {
      driverRef.current?.destroy()
    } catch {
      // ignore
    }
    driverRef.current = null
    document.body.classList.remove(
      'driver-active',
      'driver-fade',
      'driver-simple',
      'driver-no-scroll',
      'driver-interactive-sandbox'
    )
    document.querySelectorAll('.driver-overlay, .driver-popover').forEach((el) => el.remove())
  }

  // Toggle CSS sandbox flag so interactive elements (#tutorial-hand-cards, #tutorial-execute-button, etc.) stay clickable
  useEffect(() => {
    if (isActive && introDone && stage !== 'DONE') {
      document.body.classList.add('driver-interactive-sandbox')
    } else {
      document.body.classList.remove('driver-interactive-sandbox')
    }
    return () => {
      document.body.classList.remove('driver-interactive-sandbox')
    }
  }, [isActive, introDone, stage])

  // Complete cleanly once player finishes accepting the newly arrived Task 2
  useEffect(() => {
    if (stage === 'DONE' && isActive && !finishedRef.current) {
      finishedRef.current = true
      destroyDriver()
      onFinish()
    }
  }, [stage, isActive, onFinish])

  // Stage 1: Initial 4-step Driver.js UI intro
  useEffect(() => {
    if (!isActive || stage !== 'INTRO_TOUR') return

    const timer = window.setTimeout(() => {
      const steps: DriveStep[] = []
      const taskSel = findFirstMatching(['#tutorial-active-tasks', '#tutorial-pin-slots'])
      if (taskSel) {
        steps.push({
          element: taskSel,
          popover: {
            title: t('expo.tour.step1Title', undefined, locale),
            description: t('expo.tour.step1Desc', undefined, locale),
            side: 'right',
            align: 'start',
          },
        })
      }
      const vitalsSel = findFirstMatching(['#tutorial-vitals', '#tutorial-stat-energy'])
      if (vitalsSel) {
        steps.push({
          element: vitalsSel,
          popover: {
            title: t('expo.tour.step3Title', undefined, locale),
            description: t('expo.tour.step3Desc', undefined, locale),
            side: 'bottom',
            align: 'end',
          },
        })
      }
      const handSel = findFirstMatching(['#tutorial-hand-cards', '[id^="tutorial-card-"]'])
      if (handSel) {
        steps.push({
          element: handSel,
          popover: {
            title: t('expo.tour.step2Title', undefined, locale),
            description: t('expo.tour.step2Desc', undefined, locale),
            side: 'top',
            align: 'center',
          },
        })
      }
      const execSel = findFirstMatching(['#tutorial-execute-button'])
      if (execSel) {
        steps.push({
          element: execSel,
          popover: {
            title: t('expo.tour.step4Title', undefined, locale),
            description: t('expo.tour.step4Desc', undefined, locale),
            side: 'top',
            align: 'center',
          },
        })
      }

      if (steps.length === 0) {
        setIntroDone(true)
        return
      }

      const instance = driver({
        showProgress: true,
        allowClose: false,
        overlayOpacity: 0.65,
        overlayClickBehavior: 'none',
        nextBtnText: t('expo.tour.next', undefined, locale),
        prevBtnText: '←',
        doneBtnText: t('expo.tour.done', undefined, locale),
        popoverClass: 'jadwalin-expo-popover',
        stagePadding: 10,
        stageRadius: 14,
        onNextClick: (_el, _step, { state }) => {
          if ((state.activeIndex ?? 0) >= steps.length - 1) {
            setIntroDone(true)
            instance.destroy()
          } else {
            instance.moveNext()
          }
        },
        onDoneClick: () => {
          setIntroDone(true)
          instance.destroy()
        },
        steps,
      })

      driverRef.current = instance
      instance.drive()
    }, 300)

    return () => {
      window.clearTimeout(timer)
      destroyDriver()
    }
  }, [isActive, stage, locale])

  // Stage 2+: Interactive step-by-step highlight up to accepting new Task 2
  useEffect(() => {
    if (!isActive || stage === 'INTRO_TOUR' || stage === 'DONE') return
    if (stage === 'WAIT_FOR_DRAFT') {
      destroyDriver()
      return
    }

    const stepMap: Record<
      Exclude<GuidedStage, 'INTRO_TOUR' | 'WAIT_FOR_DRAFT' | 'DONE'>,
      { selectors: string[]; title: string; description: string; side: 'top' | 'bottom' | 'left' | 'right'; align: 'start' | 'center' | 'end' }
    > = {
      SELECT_CARD: {
        selectors: ['#tutorial-card-TEK_01', '[id^="tutorial-card-"]', '#tutorial-hand-cards'],
        title: t('expo.tour.playSelectTitle', undefined, locale),
        description: t('expo.tour.playSelectDesc', undefined, locale),
        side: 'top',
        align: 'center',
      },
      EXECUTE_CARD: {
        selectors: ['#tutorial-execute-button'],
        title: t('expo.tour.playExecTitle', undefined, locale),
        description: t('expo.tour.playExecDesc', undefined, locale),
        side: 'top',
        align: 'center',
      },
      CLICK_TURN_IN: {
        selectors: ['#tutorial-turnin-button', '#tutorial-active-tasks'],
        title: t('expo.tour.turnInBtnTitle', undefined, locale),
        description: t('expo.tour.turnInBtnDesc', undefined, locale),
        side: 'right',
        align: 'center',
      },
      CONFIRM_TURN_IN: {
        selectors: ['#tutorial-confirm-turnin', '#tutorial-turnin-continue'],
        title: t('expo.tour.turnInConfirmTitle', undefined, locale),
        description: t('expo.tour.turnInConfirmDesc', undefined, locale),
        side: 'top',
        align: 'center',
      },
      CONFIRM_STAMP_CONTINUE: {
        selectors: ['#tutorial-turnin-continue', '#tutorial-confirm-turnin'],
        title: t('expo.tour.turnInConfirmTitle', undefined, locale),
        description: t('expo.tour.turnInConfirmDesc', undefined, locale),
        side: 'top',
        align: 'center',
      },
      RECEIVE_NEW_TASK: {
        selectors: ['#expo-task-arrival-pin', '#expo-task-arrival-drawer'],
        title: t('expo.tour.receiveTaskTitle', undefined, locale),
        description: t('expo.tour.receiveTaskDesc', undefined, locale),
        side: 'top',
        align: 'center',
      },
    }

    const cfg = stepMap[stage]
    let cancelled = false
    let attempts = 0
    let retryTimer: number | undefined

    const tryHighlight = () => {
      if (cancelled) return
      const targetSel = findFirstMatching(cfg.selectors)
      if (!targetSel) {
        if (attempts < 10) {
          attempts += 1
          retryTimer = window.setTimeout(tryHighlight, 90)
        }
        return
      }
      if (driverRef.current?.isActive()) {
        try {
          driverRef.current.destroy()
        } catch {
          // ignore
        }
      }
      const instance = driver({
        animate: true,
        allowClose: false,
        allowKeyboardControl: false,
        overlayOpacity: 0.45,
        overlayClickBehavior: 'none',
        popoverClass: 'jadwalin-expo-popover',
        stagePadding: 10,
        stageRadius: 14,
        showButtons: [],
        showProgress: false,
      })
      driverRef.current = instance
      document.body.classList.add('driver-interactive-sandbox')
      instance.highlight({
        element: targetSel,
        popover: {
          title: cfg.title,
          description: cfg.description,
          side: cfg.side,
          align: cfg.align,
          showButtons: [],
        },
      })
    }

    const timer = window.setTimeout(tryHighlight, 120)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      if (retryTimer !== undefined) window.clearTimeout(retryTimer)
      destroyDriver()
    }
  }, [isActive, stage, locale])

  // Escape shortcut to skip tour cleanly
  useEffect(() => {
    if (!isActive) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishedRef.current = true
        destroyDriver()
        onFinish()
      }
    }
    const onCaptureClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('#tutorial-confirm-turnin')) {
        setConfirmClicked(true)
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('click', onCaptureClick, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('click', onCaptureClick, true)
    }
  }, [isActive, onFinish])

  if (!isActive) return null

  return (
    <button
      id="expo-skip-tour-btn"
      type="button"
      onClick={() => {
        finishedRef.current = true
        destroyDriver()
        onFinish()
      }}
      className="fixed top-6 left-1/2 -translate-x-1/2 z-[100010] px-5 py-2.5 rounded-xl bg-[#FAF6EE] hover:bg-[#EADBCE] border-2 border-[#3D2614] text-[#3D2614] font-black text-sm uppercase tracking-wider shadow-lg cursor-pointer pointer-events-auto"
    >
      {t('expo.tour.skip', undefined, locale)} ✕
    </button>
  )
}
