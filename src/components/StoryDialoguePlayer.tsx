// src/components/StoryDialoguePlayer.tsx - Production-Grade Visual Novel Narrative Player
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, Play, Pause, SkipForward, Sliders, BookOpen, X } from 'lucide-react'
import { CrystalBackdrop } from './CrystalBackdrop'
import { soundManager } from './AudioPlayer'
import {
  getCharacterAsset,
  getEndingAsset,
  getCharacterExpressionAsset,
  getNpcAsset,
  getPlayableCharacterIdFromName,
} from '../data/assetMap'
import { getStorySceneLines } from '../engine/story'
import { useSettingsStore } from '../store/useSettingsStore'
import { t, tStoryExpression } from '../engine/i18n'
import { EXPERT_CHARACTERS } from '../data/expertCharacters'
import karakterJson from '../data/karakter.json'
import type { CharacterId, StoryDialogueLine, StorySpriteExpression } from '../data/types'

const SPRITE_TRANSITION = {
  opacity: { duration: 0.28, ease: 'easeInOut' as const },
  filter: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
  scale: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
  y: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
}

interface StoryDialoguePlayerProps {
  storyId: string
  characterId: CharacterId
  onComplete: () => void
  onSkipScene?: () => void
  allowFastSkipPreference?: boolean
}

export const StoryDialoguePlayer: React.FC<StoryDialoguePlayerProps> = ({
  storyId,
  characterId,
  onComplete,
  onSkipScene,
  allowFastSkipPreference = true,
}) => {
  const [dialogueIndex, setDialogueIndex] = useState<number>(0)
  const [displayedText, setDisplayedText] = useState<string>('')
  const [isTyping, setIsTyping] = useState<boolean>(false)
  const [isAutoPlay, setIsAutoPlay] = useState<boolean>(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false)
  const [isLogOpen, setIsLogOpen] = useState<boolean>(false)

  const {
    isStoryEnabled,
    setStoryEnabled,
    textSpeed,
    setTextSpeed,
    autoPlaySpeed,
    setAutoPlaySpeed,
    bgmVolume,
    setBgmVolume,
    sfxVolume,
    setSfxVolume,
    locale,
  } = useSettingsStore()

  const [feedbackToast, setFeedbackToast] = useState<string | null>(null)
  const hasCompletedRef = useRef<boolean>(false)

  const charAsset = getCharacterAsset(characterId)
  const charData =
    karakterJson.find((c) => c.id === characterId) ??
    EXPERT_CHARACTERS.find((c) => c.id === characterId) ??
    karakterJson[0]

  const sceneLines: StoryDialogueLine[] = useMemo(() => {
    return getStorySceneLines(storyId, locale)
  }, [storyId, locale])

  // Guard against stale dialogueIndex out of bounds
  const safeDialogueIndex = dialogueIndex < sceneLines.length ? dialogueIndex : 0
  const currentLine: StoryDialogueLine | undefined = sceneLines[safeDialogueIndex]

  // Track the protagonist's (or left-side speaker's) last active spoken expression
  const [lastProtagonistExpression, setLastProtagonistExpression] = useState<StorySpriteExpression>('Biasa')
  const [interlocutorExpressions, setInterlocutorExpressions] = useState<Record<string, StorySpriteExpression>>({})

  // Reset all scene state when storyId changes
  useEffect(() => {
    clearTypewriter()
    setDialogueIndex(0)
    setDisplayedText('')
    setIsTyping(false)
    hasCompletedRef.current = false
    setLastProtagonistExpression('Biasa')
    setInterlocutorExpressions({})
  }, [storyId])

  // Sync dialogueIndex if out of bounds
  useEffect(() => {
    if (sceneLines.length > 0 && dialogueIndex >= sceneLines.length) {
      setDialogueIndex(0)
    }
  }, [dialogueIndex, sceneLines.length])

  // Helper to reliably identify if speaker is the player character (across raw and localized names)
  const isProtagonistSpeaker = useCallback(
    (speakerName?: string) => {
      if (!speakerName) return false
      const clean = speakerName.trim()
      if (clean === charData.name) return true
      const charIdFromSpeaker = getPlayableCharacterIdFromName(clean)
      return charIdFromSpeaker === characterId
    },
    [charData.name, characterId]
  )

  const isNarratorSpeaker = useCallback((speaker?: string, pos?: string) => {
    if (pos === 'None') return true
    if (!speaker) return true
    const s = speaker.trim()
    return (
      s === 'Narator' ||
      s === 'Narasi Penutup' ||
      s === 'Narrator' ||
      s === 'ナレーター' ||
      s === '旁白' ||
      s === 'Closing Narrative' ||
      s === '尾声结语' ||
      s === 'エピローグ・ナレーション' ||
      s === 'Epílogo'
    )
  }, [])

  const isEpilogueWithoutProtagonist = useMemo(() => {
    return (
      sceneLines.some((l) => l.Kategori === 'Ending_Epilogue') &&
      !sceneLines.some((l) => isProtagonistSpeaker(l.Nama_Pembicara))
    )
  }, [sceneLines, isProtagonistSpeaker])

  useEffect(() => {
    if (
      currentLine &&
      (isProtagonistSpeaker(currentLine.Nama_Pembicara) ||
        (!isEpilogueWithoutProtagonist && currentLine.Posisi_Sprite === 'Kiri'))
    ) {
      if (currentLine.Ekspresi_Sprite) {
        setLastProtagonistExpression(currentLine.Ekspresi_Sprite as StorySpriteExpression)
      }
    }
  }, [currentLine, isProtagonistSpeaker, isEpilogueWithoutProtagonist])

  useEffect(() => {
    if (!currentLine) return
    const isInterlocutor =
      !isNarratorSpeaker(currentLine.Nama_Pembicara, currentLine.Posisi_Sprite) &&
      !isProtagonistSpeaker(currentLine.Nama_Pembicara)

    if (isInterlocutor && currentLine.Ekspresi_Sprite) {
      setInterlocutorExpressions((prev) => ({
        ...prev,
        [currentLine.Nama_Pembicara]: currentLine.Ekspresi_Sprite as StorySpriteExpression,
      }))
    }
  }, [currentLine, isProtagonistSpeaker, isNarratorSpeaker])

  // Typewriter timer reference
  const typewriterTimerRef = useRef<NodeJS.Timeout | null>(null)

  const clearTypewriter = useCallback(() => {
    if (typewriterTimerRef.current) {
      clearInterval(typewriterTimerRef.current)
      typewriterTimerRef.current = null
    }
  }, [])

  // Typewriter animation with configurable textSpeed
  useEffect(() => {
    clearTypewriter()
    if (!currentLine) {
      setDisplayedText('')
      setIsTyping(false)
      return
    }

    const fullText = currentLine.Teks_Dialog
    const effectiveSpeed = textSpeed ?? 'Normal'
    const speedMs = effectiveSpeed === 'Instan' ? 0 : effectiveSpeed === 'Cepat' ? 8 : 18

    if (speedMs === 0) {
      setDisplayedText(fullText)
      setIsTyping(false)
      return
    }

    // Immediately show first character to prevent any blank frame while typing
    setDisplayedText(fullText.slice(0, 1))
    setIsTyping(true)

    let charIndex = 1
    typewriterTimerRef.current = setInterval(() => {
      charIndex += 1
      setDisplayedText(fullText.slice(0, charIndex))
      if (charIndex >= fullText.length) {
        clearTypewriter()
        setIsTyping(false)
      }
    }, speedMs)

    return () => clearTypewriter()
  }, [currentLine, clearTypewriter, textSpeed])

  // Safety auto-skip jika scene tidak memiliki baris dialog
  useEffect(() => {
    if (!storyId || sceneLines.length === 0) {
      if (!hasCompletedRef.current) {
        hasCompletedRef.current = true
        onComplete()
      }
    }
  }, [storyId, sceneLines.length, onComplete])

  // Advance dialogue handler
  const handleNextDialogue = useCallback(() => {
    if (hasCompletedRef.current) return
    if (isTyping && currentLine) {
      clearTypewriter()
      setDisplayedText(currentLine.Teks_Dialog)
      setIsTyping(false)
      soundManager.playSfx('click')
      return
    }

    const currentIndex = dialogueIndex < sceneLines.length ? dialogueIndex : 0
    if (currentIndex < sceneLines.length - 1) {
      soundManager.playSfx('click')
      setDialogueIndex(currentIndex + 1)
    } else {
      hasCompletedRef.current = true
      clearTypewriter()
      soundManager.playSfx('card')
      onComplete()
    }
  }, [isTyping, currentLine, dialogueIndex, sceneLines.length, clearTypewriter, onComplete])

  // Auto-Play timer with configurable autoPlaySpeed
  useEffect(() => {
    if (!isAutoPlay || isTyping || !currentLine || hasCompletedRef.current || isSettingsOpen || isLogOpen) return
    const delayMs = autoPlaySpeed === 'Cepat' ? 1500 : autoPlaySpeed === 'Santai' ? 3800 : 2500
    const timer = setTimeout(() => {
      handleNextDialogue()
    }, delayMs)
    return () => clearTimeout(timer)
  }, [isAutoPlay, isTyping, currentLine, handleNextDialogue, autoPlaySpeed, isSettingsOpen, isLogOpen])

  // Skip scene handler
  const handleSkip = useCallback(() => {
    if (hasCompletedRef.current) return
    hasCompletedRef.current = true
    clearTypewriter()
    soundManager.playSfx('click')
    if (onSkipScene) {
      onSkipScene()
    } else {
      onComplete()
    }
  }, [clearTypewriter, onSkipScene, onComplete])

  // Keyboard navigation: Space/Enter = next, Esc = skip or close modal, L = Log, P = Pengaturan
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault()
        if (isSettingsOpen) {
          setIsSettingsOpen(false)
          return
        }
        if (isLogOpen) {
          setIsLogOpen(false)
          return
        }
        handleSkip()
      } else if (e.code === 'KeyL') {
        e.preventDefault()
        if (!isSettingsOpen) {
          setIsLogOpen((prev) => !prev)
        }
      } else if (e.code === 'KeyP') {
        e.preventDefault()
        if (!isLogOpen) {
          setIsSettingsOpen((prev) => !prev)
        }
      } else if (e.code === 'Space' || e.code === 'Enter') {
        if (!isSettingsOpen && !isLogOpen) {
          e.preventDefault()
          handleNextDialogue()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleNextDialogue, handleSkip, isSettingsOpen, isLogOpen])

  // Toggle fast skip preference via Settings Store
  const handleToggleFastSkip = (skipChecked: boolean) => {
    setStoryEnabled(!skipChecked)
    soundManager.playSfx('click')
    setFeedbackToast(
      skipChecked
        ? (locale === 'zh' ? '已启用：后续游戏将直接进入各阶段，无需等待剧情。' : locale === 'ja' ? '有効：今後はストーリー演出をスキップして直接フェーズを開始します。' : locale === 'es-MX' ? 'Activado: Las fases iniciarán directamente sin pausas narrativas.' : (locale === 'en' || locale === 'en-slang') ? 'Enabled: Games will jump straight into phases without story interludes.' : 'Opsi Aktif: Ke depannya game akan langsung masuk babak tanpa jeda cerita.')
        : (locale === 'zh' ? '已停用：每次阶段转换时将始终播放完整剧情。' : locale === 'ja' ? '無効：フェーズ移行時に常にストーリーを表示します。' : locale === 'es-MX' ? 'Desactivado: Siempre se mostrará la historia en cada cambio de fase.' : (locale === 'en' || locale === 'en-slang') ? 'Disabled: Story scenes will always play during phase transitions.' : 'Opsi Nonaktif: Cerita akan selalu ditayangkan setiap perpindahan babak.')
    )
    setTimeout(() => setFeedbackToast(null), 2800)
  }

  // Interlocutor detection (tracks active or latest right-side speaker in multi-NPC scenes)
  const isNpcDialogueLine = useCallback(
    (line: StoryDialogueLine) =>
      !isNarratorSpeaker(line.Nama_Pembicara, line.Posisi_Sprite) &&
      !isProtagonistSpeaker(line.Nama_Pembicara) &&
      (!isEpilogueWithoutProtagonist || line.Posisi_Sprite !== 'Kiri'),
    [isNarratorSpeaker, isProtagonistSpeaker, isEpilogueWithoutProtagonist]
  )

  const hasNpcInScene = useMemo(() => {
    return sceneLines.some(isNpcDialogueLine)
  }, [sceneLines, isNpcDialogueLine])

  const leftNpcName = useMemo(() => {
    if (!isEpilogueWithoutProtagonist) return null
    if (currentLine && currentLine.Posisi_Sprite === 'Kiri' && !isNarratorSpeaker(currentLine.Nama_Pembicara, currentLine.Posisi_Sprite)) {
      return currentLine.Nama_Pembicara
    }
    for (let i = safeDialogueIndex - 1; i >= 0; i--) {
      const l = sceneLines[i]
      if (l && l.Posisi_Sprite === 'Kiri' && !isNarratorSpeaker(l.Nama_Pembicara, l.Posisi_Sprite)) {
        return l.Nama_Pembicara
      }
    }
    const firstLeft = sceneLines.find((l) => l.Posisi_Sprite === 'Kiri' && !isNarratorSpeaker(l.Nama_Pembicara, l.Posisi_Sprite))
    return firstLeft?.Nama_Pembicara ?? null
  }, [isEpilogueWithoutProtagonist, currentLine, safeDialogueIndex, sceneLines, isNarratorSpeaker])

  const interlocutorName = useMemo(() => {
    if (currentLine && isNpcDialogueLine(currentLine)) {
      return currentLine.Nama_Pembicara
    }
    for (let i = safeDialogueIndex - 1; i >= 0; i--) {
      if (sceneLines[i] && isNpcDialogueLine(sceneLines[i])) {
        return sceneLines[i].Nama_Pembicara
      }
    }
    const firstNpcLine = sceneLines.find(isNpcDialogueLine)
    return firstNpcLine?.Nama_Pembicara ?? 'Lawan Bicara'
  }, [currentLine, safeDialogueIndex, sceneLines, isNpcDialogueLine])

  const hasProtagonistInScene = useMemo(() => {
    if (isEpilogueWithoutProtagonist) {
      return Boolean(leftNpcName)
    }
    return sceneLines.some(
      (line) =>
        isProtagonistSpeaker(line.Nama_Pembicara) ||
        line.Posisi_Sprite === 'Kiri' ||
        !isNarratorSpeaker(line.Nama_Pembicara, line.Posisi_Sprite)
    )
  }, [isEpilogueWithoutProtagonist, leftNpcName, sceneLines, isProtagonistSpeaker, isNarratorSpeaker])

  const isNarrator = isNarratorSpeaker(currentLine?.Nama_Pembicara, currentLine?.Posisi_Sprite)

  const isSpeakerLeft =
    !isNarrator &&
    (isEpilogueWithoutProtagonist
      ? currentLine?.Posisi_Sprite === 'Kiri'
      : isProtagonistSpeaker(currentLine?.Nama_Pembicara))
  const isSpeakerRight = !isNarrator && hasNpcInScene && !isSpeakerLeft

  const sceneContextText = useMemo(() => {
    return sceneLines.map((l) => `${l.Teks_Dialog} ${l.Catatan_Konteks ?? ''}`).join(' ')
  }, [sceneLines])

  // Dynamic Background
  const sceneBackground = useMemo(() => {
    if (currentLine?.Kategori === 'Ending_Universal' && currentLine?.Kondisi_Pemicu) {
      return getEndingAsset(currentLine.Kondisi_Pemicu).image
    }
    if (currentLine?.Kategori === 'Ending_Epilogue') {
      return charAsset.bg
    }
    if (currentLine?.Kondisi_Pemicu === 'Kewalahan') return '/assets/bg/tabletop_game.webp'
    if (currentLine?.Kondisi_Pemicu === 'Santai') return '/assets/bg/bg_college_time.webp'
    return charAsset.bg
  }, [currentLine, charAsset.bg])

  const leftNpcCharId = leftNpcName ? getPlayableCharacterIdFromName(leftNpcName) : null
  const activeLeftExpression = leftNpcName
    ? (interlocutorExpressions[leftNpcName] ?? 'Biasa')
    : lastProtagonistExpression
  const leftSpriteName = leftNpcName ?? charData.name
  const characterExpressionSrc = leftNpcName
    ? (leftNpcCharId
        ? getCharacterExpressionAsset(leftNpcCharId, activeLeftExpression)
        : getNpcAsset(leftNpcName, sceneContextText))
    : getCharacterExpressionAsset(characterId, lastProtagonistExpression)
  const interlocutorCharId = getPlayableCharacterIdFromName(interlocutorName)
  const activeInterlocutorExpression = interlocutorExpressions[interlocutorName] ?? 'Biasa'
  const rightSpriteSrc = interlocutorCharId
    ? getCharacterExpressionAsset(interlocutorCharId, activeInterlocutorExpression)
    : getNpcAsset(interlocutorName, sceneContextText)

  // Lightweight visual effects & atmosphere mood
  const currentExpressionLower = currentLine?.Ekspresi_Sprite?.toLowerCase() ?? ''
  const isHighTension =
    currentLine?.Kondisi_Pemicu === 'Kewalahan' ||
    ['panik', 'marah', 'menangis', 'tertekan', 'terpukul', 'code_blue'].includes(currentExpressionLower)
  const isCodeBlue = currentExpressionLower === 'code_blue'
  const isWarmMood =
    currentLine?.Kondisi_Pemicu === 'Santai' ||
    ['hangat', 'senang', 'bangga'].includes(currentExpressionLower)

  return (
    <div
      onClick={handleNextDialogue}
      className="relative w-full h-full overflow-hidden select-none bg-[#2A1810] cursor-pointer"
    >
      {/* 1. Latar Belakang Kristal / Suasana */}
      <CrystalBackdrop src={sceneBackground} />

      {/* 1b. Dynamic Ambient Mood Tint (Lightweight pure CSS overlay) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-15 transition-all duration-700 ${
          isCodeBlue
            ? 'bg-cyan-950/20 shadow-[inset_0_0_140px_rgba(6,182,212,0.25)]'
            : isHighTension
            ? 'bg-rose-950/15 shadow-[inset_0_0_140px_rgba(190,18,60,0.22)]'
            : isWarmMood
            ? 'bg-amber-950/10 shadow-[inset_0_0_120px_rgba(245,158,11,0.12)]'
            : 'bg-transparent'
        }`}
      />

      {/* 2. Top Bar Visual Novel (Log, Pengaturan, Auto, Lewati [Esc]) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute top-4 right-6 z-50 flex items-center gap-2.5 pointer-events-auto"
      >
        {/* Tombol Log Riwayat Dialog */}
        <button
          onClick={() => {
            soundManager.playSfx('click')
            setIsLogOpen(true)
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF6EE]/95 hover:bg-[#FAF6EE] text-[#5C3D28] border border-[#D4C3A3] font-black text-xs uppercase tracking-wider shadow-sm cursor-pointer transition-all active:scale-95"
          title="Buka Catatan Riwayat Dialog [L]"
        >
          <BookOpen size={12} />
          <span>{t('common.log', undefined, locale)}</span>
        </button>

        {/* Tombol Pengaturan Cerita Visual Novel */}
        <button
          onClick={() => {
            soundManager.playSfx('click')
            setIsSettingsOpen(true)
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF6EE]/95 hover:bg-[#FAF6EE] text-[#5C3D28] border border-[#D4C3A3] font-black text-xs uppercase tracking-wider shadow-sm cursor-pointer transition-all active:scale-95"
          title="Pengaturan Teks & Audio [P]"
        >
          <Sliders size={12} />
          <span>{t('common.settings', undefined, locale)}</span>
        </button>

        {/* Tombol Auto-Play */}
        <button
          onClick={() => {
            soundManager.playSfx('click')
            setIsAutoPlay(!isAutoPlay)
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider border shadow-sm cursor-pointer transition-all active:scale-95 ${
            isAutoPlay
              ? 'bg-[#B45309] text-[#FAF6EE] border-[#D4AF37]'
              : 'bg-[#FAF6EE]/95 text-[#5C3D28] border-[#D4C3A3] hover:bg-[#FAF6EE]'
          }`}
        >
          {isAutoPlay ? <Pause size={12} /> : <Play size={12} />}
          <span>{isAutoPlay ? t('storyPlayer.autoOn', undefined, locale) : t('storyPlayer.autoOff', undefined, locale)}</span>
        </button>

        {/* Tombol Lewati */}
        <button
          onClick={handleSkip}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF6EE]/95 hover:bg-[#FAF6EE] text-[#5C3D28] border-2 border-[#D4C3A3] font-black text-xs uppercase tracking-wider shadow-sm cursor-pointer transition-all active:scale-95"
        >
          <SkipForward size={12} />
          <span>{t('storyPlayer.skipPrompt', undefined, locale)}</span>
        </button>
      </div>

      {/* 3. Stage Karakter 16:9 (Z-10, Berdiri di Balik Meja Belajar) */}
      <div
        className={`absolute inset-0 pointer-events-none z-10 flex items-end pb-0 overflow-hidden ${
          !hasNpcInScene ? 'justify-center' : 'justify-between px-14'
        }`}
      >
        {/* Karakter Protagonis (Kiri) */}
        <div
          className={`relative h-[1020px] flex items-end justify-center transition-all duration-500 ${
            !hasNpcInScene ? 'w-[780px]' : 'w-[680px]'
          }`}
        >
          {hasProtagonistInScene && (
            <div className="relative w-full h-full flex items-end justify-center">
              <AnimatePresence mode="sync">
                <motion.img
                  key={`sprite-left-${leftSpriteName}-${activeLeftExpression}-${characterExpressionSrc}`}
                  src={characterExpressionSrc}
                  alt={`${leftSpriteName} - ${activeLeftExpression}`}
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: 1,
                    filter: isSpeakerLeft
                      ? 'brightness(1) contrast(1)'
                      : isNarrator
                      ? 'brightness(0.7) contrast(0.95)'
                      : 'brightness(0.55) contrast(0.92)',
                    scale: isSpeakerLeft ? 1.025 : isNarrator ? 1.0 : 0.975,
                    y: isSpeakerLeft ? 0 : isNarrator ? 8 : 14,
                  }}
                  exit={{ opacity: 0 }}
                  transition={SPRITE_TRANSITION}
                  className="absolute bottom-0 h-full w-auto object-contain origin-bottom drop-shadow-[0_16px_28px_rgba(20,10,5,0.65)] will-change-transform"
                />
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Karakter NPC / Lawan Bicara (Kanan) */}
        {hasNpcInScene && (
          <div className="relative w-[680px] h-[1020px] flex items-end justify-center">
            <div className="relative w-full h-full flex items-end justify-center">
              <AnimatePresence mode="sync">
                <motion.img
                  key={`sprite-right-${interlocutorName}-${activeInterlocutorExpression}-${rightSpriteSrc}`}
                  src={rightSpriteSrc}
                  alt={`${interlocutorName} - ${activeInterlocutorExpression}`}
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: 1,
                    filter: isSpeakerRight
                      ? 'brightness(1) contrast(1)'
                      : isNarrator
                      ? 'brightness(0.7) contrast(0.95)'
                      : 'brightness(0.55) contrast(0.92)',
                    scale: isSpeakerRight ? 1.025 : isNarrator ? 1.0 : 0.975,
                    y: isSpeakerRight ? 0 : isNarrator ? 8 : 14,
                  }}
                  exit={{ opacity: 0 }}
                  transition={SPRITE_TRANSITION}
                  className="absolute bottom-0 h-full w-auto object-contain origin-bottom drop-shadow-[0_16px_28px_rgba(20,10,5,0.65)] scale-x-[-1] will-change-transform"
                />
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>

      {/* 4. Permukaan Meja Belajar Akademik (Z-20, Menutup Garis Pinggang Karakter) */}
      <div className="absolute inset-x-0 bottom-0 h-[180px] z-20 pointer-events-none bg-[#24140D] border-t-4 border-[#5C3D28] shadow-[0_-14px_32px_rgba(15,8,4,0.75)] flex flex-col justify-between">
        <div className="w-full flex flex-col">
          <div className="h-2 w-full bg-[#3D2614] border-b border-[#180C07]" />
          <div className="h-1 w-full bg-[#5C3D28]/40" />
        </div>
        <div className="h-2 w-full bg-[#180C07]" />
      </div>

      {/* 5. Kotak Dialog Kertas Memo di Bagian Bawah (Z-30, di Atas Meja Belajar) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-full max-w-5xl px-4">
        <motion.div
          key={`dialogue-box-${safeDialogueIndex}`}
          animate={isHighTension ? { x: [0, -3, 3, -2, 2, 0] } : { x: 0 }}
          transition={{ duration: 0.22, ease: 'easeInOut' }}
          onClick={handleNextDialogue}
          className="relative w-full rounded-2xl bg-[#FAF6EE] border-3 border-[#8C6D53] p-6 shadow-2xl cursor-pointer hover:border-[#3D2614] transition-all select-none"
        >
          {/* Badge Pembicara */}
          <div className="absolute -top-4.5 left-7 flex items-center gap-2">
            <div className="px-4 py-1.5 rounded-lg bg-[#3D2614] border-2 border-[#8C6D53] shadow-md flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#D4AF37]" />
              <span className="text-sm font-black text-[#FAF6EE] tracking-wide uppercase">
                {currentLine?.Nama_Pembicara ?? 'Narator'}
              </span>
            </div>

            {currentLine?.Ekspresi_Sprite && currentLine.Ekspresi_Sprite !== 'Biasa' && (
              <span className="px-2.5 py-1 rounded-md bg-[#EADBCE] text-[#5C3D28] text-xs font-black uppercase tracking-wider border border-[#CBB59D]">
                {tStoryExpression(currentLine.Ekspresi_Sprite, locale)}
              </span>
            )}
          </div>

          {/* Isi Percakapan (Typewriter Display) */}
          <div className="min-h-[76px] flex items-center pt-2">
            <p className="text-xl font-extrabold text-[#3D2614] leading-relaxed tracking-tight">
              {displayedText}
              {isTyping && <span className="inline-block w-2 h-5 bg-[#3D2614] ml-1 animate-pulse" />}
            </p>
          </div>

          {/* Footer Bar Dialog: Bersih, hanya petunjuk lanjut */}
          <div className="flex items-center justify-end pt-2 mt-1 text-xs">
            <span className="text-xs font-black text-[#8C6D53] animate-bounce">
              {t('storyPlayer.clickToContinue', undefined, locale)}
            </span>
          </div>
        </motion.div>
      </div>

      {/* 6. Feedback Toast */}
      <AnimatePresence>
        {feedbackToast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl bg-[#3D2614] text-[#FAF6EE] border-2 border-[#D4AF37] shadow-xl text-xs font-black flex items-center gap-2.5"
          >
            <CheckCircle2 size={16} className="text-[#D4AF37]" />
            <span>{feedbackToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 7. Modal Pengaturan Visual Novel */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 z-60 flex items-center justify-center p-6 bg-black/60 pointer-events-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-lg rounded-2xl bg-[#FAF6EE] border-3 border-[#8C6D53] p-6 shadow-2xl flex flex-col gap-4 text-[#3D2614]"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b-2 border-[#D4C3A3]">
                <div className="flex items-center gap-2">
                  <Sliders size={18} className="text-[#8C6D53]" />
                  <h3 className="text-base font-black uppercase tracking-wide">{t('storyPlayer.settingsTitle', undefined, locale)}</h3>
                </div>
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="p-1 rounded-lg hover:bg-[#EADBCE] text-[#5C3D28] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Opsi 1: Kecepatan Teks */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-black text-[#5C3D28] uppercase tracking-wider">{t('storyPlayer.textSpeedLabel', undefined, locale)}</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['Normal', 'Cepat', 'Instan'] as const).map((spd) => (
                    <button
                      key={spd}
                      onClick={() => {
                        setTextSpeed(spd)
                        soundManager.playSfx('click')
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                        textSpeed === spd
                          ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614] shadow-sm'
                          : 'bg-[#F5EFE6] text-[#5C3D28] border-[#D4C3A3] hover:bg-[#EADBCE]'
                      }`}
                    >
                      {spd === 'Normal' ? 'Normal (18ms)' : spd === 'Cepat' ? (locale === 'zh' ? '快速 (8ms)' : locale === 'ja' ? '高速 (8ms)' : locale === 'es-MX' ? 'Rápido (8ms)' : (locale === 'en' || locale === 'en-slang') ? 'Fast (8ms)' : 'Cepat (8ms)') : (locale === 'zh' ? '即时 (0ms)' : locale === 'ja' ? '瞬時 (0ms)' : locale === 'es-MX' ? 'Instantáneo (0ms)' : (locale === 'en' || locale === 'en-slang') ? 'Instant (0ms)' : 'Instan (0ms)')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Opsi 2: Jeda Lanjut Otomatis (Auto-Play) */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-black text-[#5C3D28] uppercase tracking-wider">{t('storyPlayer.autoPlayLabel', undefined, locale)}</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['Santai', 'Normal', 'Cepat'] as const).map((spd) => (
                    <button
                      key={spd}
                      onClick={() => {
                        setAutoPlaySpeed(spd)
                        soundManager.playSfx('click')
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                        autoPlaySpeed === spd
                          ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614] shadow-sm'
                          : 'bg-[#F5EFE6] text-[#5C3D28] border-[#D4C3A3] hover:bg-[#EADBCE]'
                      }`}
                    >
                      {spd === 'Santai' ? (locale === 'zh' ? '从容 (3.8s)' : locale === 'ja' ? 'ゆっくり (3.8s)' : locale === 'es-MX' ? 'Pausado (3.8s)' : (locale === 'en' || locale === 'en-slang') ? 'Relaxed (3.8s)' : 'Santai (3.8s)') : spd === 'Normal' ? 'Normal (2.5s)' : (locale === 'zh' ? '快速 (1.5s)' : locale === 'ja' ? '高速 (1.5s)' : locale === 'es-MX' ? 'Rápido (1.5s)' : (locale === 'en' || locale === 'en-slang') ? 'Fast (1.5s)' : 'Cepat (1.5s)')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Opsi 3: Volume Musik BGM & SFX */}
              <div className="flex flex-col gap-2.5 pt-1">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-black text-[#5C3D28]">
                    <span>{t('storyPlayer.bgmLabel', undefined, locale)}</span>
                    <span>{Math.round(bgmVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={bgmVolume}
                    onChange={(e) => {
                      setBgmVolume(parseFloat(e.target.value))
                      soundManager.playVolumeFeedback()
                    }}
                    className="w-full h-2 bg-[#D4C3A3] rounded-lg accent-[#3D2614] cursor-pointer"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-black text-[#5C3D28]">
                    <span>{t('storyPlayer.sfxLabel', undefined, locale)}</span>
                    <span>{Math.round(sfxVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={sfxVolume}
                    onChange={(e) => {
                      setSfxVolume(parseFloat(e.target.value))
                      soundManager.playVolumeFeedback()
                    }}
                    className="w-full h-2 bg-[#D4C3A3] rounded-lg accent-[#3D2614] cursor-pointer"
                  />
                </div>
              </div>

              {/* Opsi 4: Lewati Otomatis Cerita */}
              {allowFastSkipPreference && (
                <div className="pt-2 border-t border-[#D4C3A3]">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!isStoryEnabled}
                      onChange={(e) => handleToggleFastSkip(e.target.checked)}
                      className="w-4 h-4 rounded border-[#8C6D53] accent-[#3D2614] cursor-pointer"
                    />
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-[#3D2614]">{t('storyPlayer.autoSkipToggle', undefined, locale)}</span>
                      <span className="text-xs text-[#7A583A]">{t('storyPlayer.autoSkipDesc', undefined, locale)}</span>
                    </div>
                  </label>
                </div>
              )}

              {/* Tombol Tutup */}
              <div className="flex justify-end pt-2 border-t border-[#D4C3A3]">
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-5 py-2 rounded-xl bg-[#3D2614] text-[#FAF6EE] text-xs font-black uppercase tracking-wider hover:bg-[#5C3D28] cursor-pointer active:scale-95 transition-all shadow-sm"
                >
                  {t('storyPlayer.finishBtn', undefined, locale)}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 8. Modal Log Riwayat Dialog */}
      <AnimatePresence>
        {isLogOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 z-60 flex items-center justify-center p-6 bg-black/60 pointer-events-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-2xl h-[780px] max-h-[820px] rounded-2xl bg-[#FAF6EE] border-3 border-[#8C6D53] p-6 shadow-2xl flex flex-col gap-4 text-[#3D2614]"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b-2 border-[#D4C3A3]">
                <div className="flex items-center gap-2">
                  <BookOpen size={18} className="text-[#8C6D53]" />
                  <h3 className="text-base font-black uppercase tracking-wide">{t('storyPlayer.logTitle', undefined, locale)}</h3>
                </div>
                <button
                  onClick={() => setIsLogOpen(false)}
                  className="p-1 rounded-lg hover:bg-[#EADBCE] text-[#5C3D28] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Daftar Percakapan yang Telah Lewat */}
              <div className="flex-1 overflow-y-auto pr-2 flex flex-col gap-2.5 min-h-[200px] max-h-[480px]">
                {sceneLines.slice(0, safeDialogueIndex + 1).map((line, idx) => (
                  <div
                    key={`log-line-${idx}`}
                    className="p-3 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] flex flex-col gap-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#3D2614] text-[#FAF6EE] text-xs font-black uppercase tracking-wide">
                        {line.Nama_Pembicara}
                      </span>
                      {line.Ekspresi_Sprite && line.Ekspresi_Sprite !== 'Biasa' && (
                        <span className="text-xs font-bold text-[#7A583A] uppercase tracking-wider">
                          ({line.Ekspresi_Sprite})
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-[#3D2614] leading-relaxed">
                      {line.Teks_Dialog}
                    </p>
                  </div>
                ))}
              </div>

              {/* Tombol Tutup */}
              <div className="flex justify-end pt-2 border-t border-[#D4C3A3]">
                <button
                  onClick={() => setIsLogOpen(false)}
                  className="px-5 py-2 rounded-xl bg-[#3D2614] text-[#FAF6EE] text-xs font-black uppercase tracking-wider hover:bg-[#5C3D28] cursor-pointer active:scale-95 transition-all shadow-sm"
                >
                  {t('storyPlayer.closeBtn', undefined, locale)}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
