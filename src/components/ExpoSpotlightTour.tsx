// src/components/ExpoSpotlightTour.tsx — 4-step skippable Driver.js mini spotlight for Expo visitors
import React, { useEffect, useRef } from 'react'
import { driver, type Driver, type DriveStep } from 'driver.js'
import 'driver.js/dist/driver.css'
import { useSettingsStore } from '../store/useSettingsStore'
import { t } from '../engine/i18n'

export interface ExpoSpotlightTourProps {
  isActive: boolean
  onFinish: () => void
}

const findFirstMatching = (selectors: string[]): string | undefined => {
  for (const sel of selectors) {
    if (document.querySelector(sel)) return sel
  }
  return undefined
}

export const ExpoSpotlightTour: React.FC<ExpoSpotlightTourProps> = ({ isActive, onFinish }) => {
  const locale = useSettingsStore((s) => s.locale)
  const driverRef = useRef<Driver | null>(null)
  const finishedRef = useRef(false)

  useEffect(() => {
    if (!isActive) return
    finishedRef.current = false

    const safeFinish = () => {
      if (finishedRef.current) return
      finishedRef.current = true
      try {
        driverRef.current?.destroy()
      } catch {
        // ignore
      }
      driverRef.current = null
      onFinish()
    }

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

      const handSel = findFirstMatching(['#tutorial-hand-cards', '[id^="tutorial-card-"]', '#tutorial-execute-button'])
      if (handSel && handSel !== '#tutorial-execute-button') {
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
        safeFinish()
        return
      }

      const instance = driver({
        showProgress: true,
        allowClose: true,
        overlayClickBehavior: 'close',
        nextBtnText: t('expo.tour.next', undefined, locale),
        prevBtnText: '←',
        doneBtnText: t('expo.tour.done', undefined, locale),
        popoverClass: 'jadwalin-expo-popover',
        stagePadding: 10,
        stageRadius: 14,
        onDestroyStarted: () => {
          safeFinish()
        },
        steps,
      })

      driverRef.current = instance
      instance.drive()
    }, 350)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        safeFinish()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown, true)
      try {
        driverRef.current?.destroy()
      } catch {
        // ignore
      }
      driverRef.current = null
    }
  }, [isActive, locale, onFinish])

  if (!isActive) return null

  return (
    <button
      type="button"
      onClick={() => {
        try {
          driverRef.current?.destroy()
        } catch {
          // ignore
        }
        onFinish()
      }}
      className="fixed top-6 left-1/2 -translate-x-1/2 z-[100001] px-5 py-2.5 rounded-xl bg-[#FAF6EE] hover:bg-[#EADBCE] border-2 border-[#3D2614] text-[#3D2614] font-black text-sm uppercase tracking-wider shadow-lg cursor-pointer pointer-events-auto"
    >
      {t('expo.tour.skip', undefined, locale)} ✕
    </button>
  )
}
