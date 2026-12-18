// src/App.tsx — Root Stage & Screen Router for Jadwal-In! Expo Version
import { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useState } from 'react'
import { AnimatePresence, motion, MotionConfig, type Variants } from 'framer-motion'
import { AudioPlayer } from './components/AudioPlayer'
import { StageContainer } from './components/StageContainer'
import type { CharacterId } from './data/types'
import { ExpoHomeScreen } from './screens/ExpoHomeScreen'
import { useGameStore } from './store/useGameStore'
import { useSettingsStore } from './store/useSettingsStore'

const CharacterSelectScreen = lazy(() =>
  import('./screens/CharacterSelectScreen').then((m) => ({ default: m.CharacterSelectScreen }))
)
const CharacterBriefingScreen = lazy(() =>
  import('./screens/CharacterBriefingScreen').then((m) => ({ default: m.CharacterBriefingScreen }))
)
const GameplayScreen = lazy(() =>
  import('./screens/GameplayScreen').then((m) => ({ default: m.GameplayScreen }))
)
const ExpoResultScreen = lazy(() =>
  import('./screens/ExpoResultScreen').then((m) => ({ default: m.ExpoResultScreen }))
)
const StoryDialoguePlayer = lazy(() =>
  import('./components/StoryDialoguePlayer').then((m) => ({ default: m.StoryDialoguePlayer }))
)

const screenTransitionVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.24, ease: 'easeOut' } },
  exit: { opacity: 0, transition: { duration: 0.18, ease: 'easeIn' } },
}

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error?: Error | null }> {
  state: { hasError: boolean; error?: Error | null } = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('JadwalIn Expo Uncaught Error:', error, errorInfo)
  }

  handleReset = () => {
    try {
      useGameStore.getState().quitToMainMenu()
    } catch {
      // ignore
    }
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#FAF6EE] text-[#3D2614]">
          <h2 className="text-2xl font-black mb-2 text-[#991B1B]">Terjadi Kendala Memuat Layar</h2>
          <p className="text-base text-[#5C3D24] mb-6 max-w-md">
            Klik tombol di bawah untuk mengatur ulang sesi demo dan kembali ke beranda.
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="px-6 py-3 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] font-black text-base cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

export function App() {
  const currentRun = useGameStore((s) => s.currentRun)
  const initRun = useGameStore((s) => s.initRun)
  const quitToMainMenu = useGameStore((s) => s.quitToMainMenu)

  const reducedMotion = useSettingsStore((s) => s.reducedMotion)
  const highContrast = useSettingsStore((s) => s.highContrast)
  const textScale = useSettingsStore((s) => s.textScale)
  const locale = useSettingsStore((s) => s.locale)

  useEffect(() => {
    const root = document.documentElement
    root.lang = locale
    root.classList.toggle('reduced-motion', reducedMotion)
    root.classList.toggle('high-contrast', highContrast)
    root.classList.remove('text-scale-small', 'text-scale-normal', 'text-scale-large', 'text-scale-extra')
    if (textScale === 'Kecil') root.classList.add('text-scale-small')
    else if (textScale === 'Besar') root.classList.add('text-scale-large')
    else if (textScale === 'Ekstra') root.classList.add('text-scale-extra')
    else root.classList.add('text-scale-normal')
  }, [reducedMotion, highContrast, textScale, locale])

  const [isCharSelect, setIsCharSelect] = useState(false)
  const [briefingCharId, setBriefingCharId] = useState<CharacterId | null>(null)
  const [lastCharacterId, setLastCharacterId] = useState<CharacterId>('CHR-01')

  useEffect(() => {
    const prefetch = () => {
      for (const src of [
        '/assets/bg/tabletop_game.webp',
        '/assets/cards/templates/frame_standar.webp',
        '/assets/cards/templates/frame_logical_fallacy.webp',
        '/assets/expo/qr-jadwalin.svg',
      ]) {
        const img = new Image()
        img.src = src
      }
      void import('./screens/CharacterSelectScreen')
      void import('./screens/CharacterBriefingScreen')
      void import('./screens/GameplayScreen')
      void import('./screens/ExpoResultScreen')
      void import('./components/StoryDialoguePlayer')
    }
    const timer = window.setTimeout(prefetch, 600)
    return () => window.clearTimeout(timer)
  }, [])

  const handleOpenCharSelect = () => {
    quitToMainMenu()
    setBriefingCharId(null)
    setIsCharSelect(true)
  }

  const handleProceedToBriefing = (charId: CharacterId) => {
    setLastCharacterId(charId)
    setBriefingCharId(charId)
    setIsCharSelect(false)
  }

  const handleConfirmStartBriefing = (charId: CharacterId) => {
    setLastCharacterId(charId)
    setBriefingCharId(null)
    setIsCharSelect(false)
    initRun(charId)
  }

  const handlePlayAgain = () => {
    const charId = currentRun?.characterId ?? lastCharacterId
    setBriefingCharId(null)
    setIsCharSelect(false)
    initRun(charId)
  }

  const handleBackHome = () => {
    quitToMainMenu()
    setBriefingCharId(null)
    setIsCharSelect(false)
  }

  const screenKey = (() => {
    if (briefingCharId) return 'char_briefing'
    if (isCharSelect) return 'char_select'
    if (!currentRun) return 'expo_home'
    if (
      (currentRun.gameState === 'STATE_SEMESTER_INIT' ||
        currentRun.gameState === 'STATE_FINALE_CLIMAX') &&
      currentRun.activeStoryId
    ) {
      return 'story_scene'
    }
    if (currentRun.gameState === 'STATE_RUN_COMPLETE' || currentRun.gameState === 'STATE_GAME_OVER') {
      return 'expo_result'
    }
    return 'gameplay'
  })()

  const audioScreen: 'menu' | 'game' | 'ending' =
    screenKey === 'gameplay' || screenKey === 'story_scene'
      ? 'game'
      : screenKey === 'expo_result'
      ? 'ending'
      : 'menu'

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>
      <StageContainer>
        <AudioPlayer screen={audioScreen} />
        <ErrorBoundary>
          <Suspense fallback={null}>
            <AnimatePresence mode="wait">
              {screenKey === 'expo_home' && (
                <motion.div
                  key="expo_home"
                  variants={screenTransitionVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="w-full h-full absolute inset-0 overflow-hidden"
                >
                  <ExpoHomeScreen onStartDemo={handleOpenCharSelect} />
                </motion.div>
              )}

              {screenKey === 'char_select' && (
                <motion.div
                  key="char_select"
                  variants={screenTransitionVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="w-full h-full absolute inset-0 overflow-hidden"
                >
                  <CharacterSelectScreen
                    onProceedToBriefing={handleProceedToBriefing}
                    onBack={handleBackHome}
                  />
                </motion.div>
              )}

              {screenKey === 'char_briefing' && briefingCharId && (
                <motion.div
                  key={`char_briefing_${briefingCharId}`}
                  variants={screenTransitionVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="w-full h-full absolute inset-0 overflow-hidden"
                >
                  <CharacterBriefingScreen
                    characterId={briefingCharId}
                    onBack={handleOpenCharSelect}
                    onConfirmStart={handleConfirmStartBriefing}
                  />
                </motion.div>
              )}

              {screenKey === 'story_scene' && currentRun?.activeStoryId && (
                <motion.div
                  key={`story_${currentRun.activeStoryId}`}
                  variants={screenTransitionVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="w-full h-full absolute inset-0 overflow-hidden"
                >
                  <StoryDialoguePlayer
                    key={currentRun.activeStoryId}
                    storyId={currentRun.activeStoryId}
                    characterId={currentRun.characterId}
                    allowFastSkipPreference={false}
                    onComplete={() => useGameStore.getState().dismissStoryAction()}
                    onSkipScene={() => useGameStore.getState().dismissStoryAction()}
                  />
                </motion.div>
              )}

              {screenKey === 'gameplay' && (
                <motion.div
                  key={`gameplay_${currentRun?.runStartedAt ?? 'run'}`}
                  variants={screenTransitionVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="w-full h-full absolute inset-0 overflow-hidden"
                >
                  <GameplayScreen
                    onQuit={handleBackHome}
                    onStartNewRun={handleOpenCharSelect}
                    onStartRecommendedChar={handleProceedToBriefing}
                  />
                </motion.div>
              )}

              {screenKey === 'expo_result' && (
                <motion.div
                  key="expo_result"
                  variants={screenTransitionVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="w-full h-full absolute inset-0 overflow-hidden"
                >
                  <ExpoResultScreen
                    onPlayAgain={handlePlayAgain}
                    onChangeCharacter={handleOpenCharSelect}
                    onBackHome={handleBackHome}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </Suspense>
        </ErrorBoundary>
      </StageContainer>
    </MotionConfig>
  )
}

export default App
