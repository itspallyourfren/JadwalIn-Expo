// game/src/components/PiaReagentModal.tsx
// On-Screen Tabletop Chemistry Lab Mode for Pia (CHR-12)
import React, { useState, useMemo, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  AlertCircle, CheckCircle2,
  RotateCcw, BookOpen, X, Check, Play,
} from 'lucide-react'
import { soundManager } from './AudioPlayer'
import type { ActiveRunState } from '../data/types'
import {
  synthesizePiaReagents, REACTION_DEFINITIONS,
  type ReagentType, type ChemicalReactionResult,
} from '../engine/expertMechanics'
import { useGameStore } from '../store/useGameStore'
import { useSettingsStore } from '../store/useSettingsStore'
import { PIA_LAB_ASSETS } from '../data/assetMap'

const REACTION_I18N: Record<string, {
  pos: Record<string, string>
  neg: Record<string, string>
}> = {
  piranhaSolution: {
    pos: {
      en: '+50% Progress on all study technique cards',
      'en-slang': '+50% Progress on all study technique cards',
      zh: '所有学习卡牌进度推进 +50%',
      ja: '全勉強テクニックカードの進捗 +50%',
      'es-MX': '+50% de Progreso en todas las cartas de estudio',
    },
    neg: {
      en: '+1 Stress whenever playing a study technique card',
      'en-slang': '+1 Stress whenever playing a study technique card',
      zh: '每次打出学习卡牌时压力 +1',
      ja: '勉強テクニック使用時にストレス +1',
      'es-MX': '+1 de Estrés al jugar una carta de técnica de estudio',
    },
  },
  phosphateBufferedSaline: {
    pos: {
      en: 'Stress cannot exceed 5; resting recovery +50%; +35% Understanding',
      'en-slang': 'Panic cannot exceed 5; resting recovery +50%; +35% Brain Juice',
      zh: '压力不会超过 5 点；休息恢复效果 +50%；理解度 +35%',
      ja: 'ストレスが5を超えない；休息回復量 +50%；理解度 +35%',
      'es-MX': 'El estrés no supera 5; descanso +50%; +35% Entendimiento',
    },
    neg: {
      en: 'Progress penalized by -5%',
      'en-slang': 'Progress penalized by -5%',
      zh: '任务进度微幅削减 -5%',
      ja: '課題進捗が -5% 減少',
      'es-MX': 'Avance penalizado con -5%',
    },
  },
  zieglerNattaPolymerization: {
    pos: {
      en: 'Always draw 4 cards per phase; +20% Progress & +35% Understanding; +1 Joy each Morning',
      'en-slang': 'Always draw 4 cards; +20% Progress & +35% Brain Juice; +1 Vibe each Morning',
      zh: '每阶段固定抽取 4 张手牌；进度 +20% 且理解度 +35%；每日清晨心情 +1',
      ja: '毎フェーズ手札4枚；進捗 +20% ＆ 理解度 +35%；毎朝メンタル +1',
      'es-MX': 'Roba 4 cartas por fase; +20% Avance y +35% Entendimiento; +1 Ánimo cada Mañana',
    },
    neg: {
      en: 'Study technique cards cost +1 Energy during Night phases',
      'en-slang': 'Study cards cost +1 extra Stamina at Night',
      zh: '夜晚阶段打出学习卡牌能量消耗 +1',
      ja: '夜フェーズのみテクニックカードの消費エネルギー +1',
      'es-MX': 'Las cartas de estudio cuestan +1 Energía en la Noche',
    },
  },
  acidicTitrationCurve: {
    pos: {
      en: '+35% Progress, +15% Understanding, and -1 Energy cost during Morning & Afternoon',
      'en-slang': '+35% Progress, +15% Brain Juice, and -1 Stamina cost during Morning & Afternoon',
      zh: '早晨与下午阶段获得 +35% 进度、+15% 理解度并降低 -1 能量费用',
      ja: '朝・昼フェーズで進捗 +35%、理解度 +15% かつ消費エネルギー -1',
      'es-MX': '+35% Avance, +15% Entendimiento y -1 Pilas en Mañana y Tarde',
    },
    neg: {
      en: '-1 Joy every Night phase',
      'en-slang': '-1 Vibe every Night phase',
      zh: '夜间阶段心情 -1',
      ja: '夜フェーズごとにやる気 -1',
      'es-MX': '-1 de Ánimo cada Noche',
    },
  },
  fischerEsterification: {
    pos: {
      en: 'Task completion surplus progress splashes +15% across all tasks on desk',
      'en-slang': 'Finished task progress splashes +15% onto all desk tasks',
      zh: '任务完成时的溢出进度溅射 +15% 到书桌上所有任务',
      ja: '完了課題の余剰進捗が机上の全課題に +15% 波及',
      'es-MX': 'El avance al terminar tareas salpica +15% a todas las tareas en mesa',
    },
    neg: {
      en: '+1 Stress when splash triggers (max 1x per phase)',
      'en-slang': '+1 Panic when splash triggers (max 1x per phase)',
      zh: '触发溅射时压力 +1（每阶段最多 1 次）',
      ja: '波及発生時にストレス +1（1フェーズ最大1回）',
      'es-MX': '+1 Estrés al salpicar (máx. 1 vez por fase)',
    },
  },
  alkalineBufferSalt: {
    pos: {
      en: 'Technique card Energy cost never exceeds 1 Energy (cap 1 E)',
      'en-slang': 'Technique card Stamina cost never exceeds 1 (cap 1 E)',
      zh: '技巧卡牌能量消耗绝不突破 1 点（能量上限 1 点）',
      ja: 'テクニックカードのエネルギー消費が1以下に固定',
      'es-MX': 'El costo de cartas nunca supera 1 de Energía (tope 1 E)',
    },
    neg: {
      en: 'Max Understanding is capped at 70 per course while Chapter reaction is active',
      'en-slang': 'Max Brain Juice capped at 70 per course during active Chapter',
      zh: '当前章节生效期间各科理解度上限锁定为 70 点',
      ja: '本章の有効期間中、各科目の最大理解度が70で上限固定',
      'es-MX': 'Entendimiento máximo limitado a 70 por materia durante el Capítulo activo',
    },
  },
  hydroxideFlocculation: {
    pos: {
      en: 'Rest actions recover 2x stats (+100%) and reduce -3 Stress',
      'en-slang': 'Rest recovers 2x stats (+100%) & cuts -3 Panic',
      zh: '休息行动恢复效果翻倍（+100%）并减少 -3 压力',
      ja: '休息の回復量が2倍（+100%）＆ストレス -3',
      'es-MX': 'Descansar recupera el doble (+100%) y baja -3 Estrés',
    },
    neg: {
      en: 'Hand size is restricted to 2 cards during Morning phases',
      'en-slang': 'Hand size capped at 2 cards only during Morning phases',
      zh: '早晨阶段手牌上限限制为 2 张',
      ja: '朝フェーズのみ手札枚数が2枚に制限',
      'es-MX': 'Mano limitada a 2 cartas solo en la Mañana',
    },
  },
  grignardReagentSynthesis: {
    pos: {
      en: 'Each finished task grants +1 permanent Reroll & +20 Understanding; +15% Progress & +15% Understanding',
      'en-slang': 'Finished tasks give +1 Reroll & +20 Brain Juice; +15% Progress & +15% Brain Juice',
      zh: '每完成一项任务提供永久 +1 次重掷与 +20 理解度；进度与理解度均 +15%',
      ja: '課題完了ごとにリロール +1・理解度 +20；進捗＆理解度 +15%',
      'es-MX': 'Cada tarea terminada da +1 Cambio de Idea y +20 Entendimiento; +15% Avance y Entendimiento',
    },
    neg: {
      en: 'If any deadline <= 4 phases, Joy is capped at max 4',
      'en-slang': 'If any deadline <= 4 phases, Vibes are capped at max 4',
      zh: '若存在截止期 <= 4 阶段的任务，心情上限限制为 4',
      ja: '締め切りが4フェーズ以内の課題がある場合、やる気の上限が4に制限',
      'es-MX': 'Si hay plazo <= 4 fases, el Ánimo queda limitado a máximo 4',
    },
  },
  fractionalCrystallization: {
    pos: {
      en: 'Whenever Understanding increases, automatically grants +7 free Progress to related task',
      'en-slang': 'Whenever Brain Juice rises, automatically grants +7 free Progress to the task',
      zh: '理解度上升时自动为关联任务增加 +7 免费进度',
      ja: '理解度上昇時、関連課題に自動で進捗 +7 付与',
      'es-MX': 'Cada vez que sube Entendimiento, suma +7 de Avance gratis a la tarea',
    },
    neg: {
      en: 'Cannot play technique cards during Night phases',
      'en-slang': 'Cannot play technique cards during Night phases',
      zh: '夜间阶段无法打出技巧卡牌',
      ja: '夜フェーズにテクニックカードを使用不可',
      'es-MX': 'No se pueden jugar cartas en la fase de Noche',
    },
  },
  leChatelierEquilibrium: {
    pos: {
      en: '+15% Progress, +15% Understanding, and +1 Energy Reserve each Morning',
      'en-slang': '+15% Progress, +15% Brain Juice, and +1 Energy Reserve each Morning',
      zh: '每天清晨获得 +15% 进度、+15% 理解度与 +1 能量储备',
      ja: '毎朝、進捗 +15%、理解度 +15%、予備エネルギー +1 獲得',
      'es-MX': '+15% de Progreso, +15% de Comprensión y +1 de Reserva de Energía cada Mañana',
    },
    neg: {
      en: 'If Stress reaches 8, buffs pause temporarily until Stress drops below 8',
      'en-slang': 'If Panic hits 8, buffs pause until Panic drops under 8',
      zh: '若压力触及 8 点，增益暂时熄灭直至压力回落至 8 以下恢复',
      ja: 'ストレスが8に達すると一時停止し、8未満へ下がると再発動',
      'es-MX': 'Si Estrés llega a 8, los bonos se pausan hasta bajar de 8',
    },
  },
}

export interface PiaReagentModalProps {
  isOpen: boolean
  run: ActiveRunState
  onSynthesize?: (reagents: [ReagentType, ReagentType, ReagentType]) => void
  onClose?: () => void
}

const REAGENT_ASSET_MAP: Record<ReagentType, string> = {
  'H+': PIA_LAB_ASSETS.reagentHPlus,
  'OH-': PIA_LAB_ASSETS.reagentOHMinus,
  Cat: PIA_LAB_ASSETS.reagentCatalyst,
}

// 9-Card Hand Pool: 3 H+, 3 OH-, 3 Cat
const HAND_REAGENT_POOL: ReagentType[] = [
  'H+', 'H+', 'H+',
  'OH-', 'OH-', 'OH-',
  'Cat', 'Cat', 'Cat',
]

// Card & Slot Geometry (Matched to CardFan.tsx physics)
const CARD_SIZE = 224
const HOVER_LIFT = 76
const SLOT_SPACING_X = 236
const SLOT_TARGET_Y = -268
const PLAY_THRESHOLD_Y = -75
const PLAY_THRESHOLD_VELOCITY = -480

function getNineCardFanTransform(index: number, total: number) {
  const offset = index - (total - 1) / 2
  const groupIndex = Math.floor(index / 3) - 1 // -1 (H+), 0 (OH-), +1 (Cat)
  const rotate = offset * 4.5
  const x = offset * 132 + groupIndex * 28
  const y = Math.abs(offset) * 6.5
  return { rotate, x, y }
}

export const PiaReagentModal: React.FC<PiaReagentModalProps> = ({
  isOpen,
  run: _run,
  onSynthesize,
  onClose,
}) => {
  const shouldReduceMotion = useReducedMotion()
  const locale = useSettingsStore((s) => s.locale)
  const [selectedCardIndices, setSelectedCardIndices] = useState<number[]>([])
  const [hoveredHandIndex, setHoveredHandIndex] = useState<number | null>(null)
  const [showCodex, setShowCodex] = useState(false)
  const [isSynthesizing, setIsSynthesizing] = useState(false)

  // Deterministic slight tilt per thrown card index (like CardFan pileTransforms)
  const slotTilts = useRef<number[]>([-3.5, 2.5, -2.0, 3.0, -2.5, 3.5, -3.0, 2.0, -2.5])

  const slots: [ReagentType | null, ReagentType | null, ReagentType | null] = [
    selectedCardIndices[0] !== undefined ? HAND_REAGENT_POOL[selectedCardIndices[0]] : null,
    selectedCardIndices[1] !== undefined ? HAND_REAGENT_POOL[selectedCardIndices[1]] : null,
    selectedCardIndices[2] !== undefined ? HAND_REAGENT_POOL[selectedCardIndices[2]] : null,
  ]

  const activeReaction = useMemo<ChemicalReactionResult | null>(() => {
    if (!slots[0] || !slots[1] || !slots[2]) return null
    try {
      return synthesizePiaReagents([slots[0], slots[1], slots[2]])
    } catch {
      return null
    }
  }, [slots[0], slots[1], slots[2]])

  if (!isOpen) return null

  const handleThrowOrReturnCard = (handIndex: number) => {
    if (isSynthesizing) return
    soundManager.playSfx('card')
    setSelectedCardIndices((prev) => {
      if (prev.includes(handIndex)) {
        return prev.filter((idx) => idx !== handIndex)
      }
      if (prev.length >= 3) {
        return [prev[0], prev[1], handIndex]
      }
      return [...prev, handIndex]
    })
  }

  const handleRemoveSlot = (slotIdx: number) => {
    if (isSynthesizing || selectedCardIndices[slotIdx] === undefined) return
    soundManager.playCue('cancel')
    setSelectedCardIndices((prev) => prev.filter((_, i) => i !== slotIdx))
  }

  const handleReset = () => {
    if (isSynthesizing || selectedCardIndices.length === 0) return
    soundManager.playCue('cancel')
    setSelectedCardIndices([])
  }

  const handleQuickFill = (reagents: [ReagentType, ReagentType, ReagentType]) => {
    if (isSynthesizing) return
    soundManager.playSfx('card')
    const picked: number[] = []
    for (const r of reagents) {
      const idx = HAND_REAGENT_POOL.findIndex((type, i) => type === r && !picked.includes(i))
      if (idx !== -1) picked.push(idx)
    }
    setSelectedCardIndices(picked)
    setShowCodex(false)
  }

  const handleConfirmSynthesize = () => {
    if (!slots[0] || !slots[1] || !slots[2] || isSynthesizing) return
    setIsSynthesizing(true)
    soundManager.playSfx('stamp_high')

    setTimeout(() => {
      if (onSynthesize) {
        onSynthesize([slots[0]!, slots[1]!, slots[2]!])
      } else {
        useGameStore.getState().synthesizePiaReaction([slots[0]!, slots[1]!, slots[2]!])
      }
      setIsSynthesizing(false)
      onClose?.()
    }, 600)
  }

  const cardTransition = shouldReduceMotion
    ? { duration: 0.16, ease: 'easeOut' as const }
    : { damping: 28, mass: 0.9, stiffness: 320, type: 'spring' as const }

  return (
    <div
      aria-label="LEMBAR LAPORAN PRAKTIKUM STOIKIOMETRI"
      className="fixed inset-0 z-[25] pointer-events-none flex flex-col justify-end p-6 select-none overflow-hidden"
    >
      <span className="sr-only">LEMBAR LAPORAN PRAKTIKUM STOIKIOMETRI</span>

      {/* ===================================================================== */}
      {/* MAIN TABLETOP STAGE: REACTION EFFECT BAR + 3 SLOTS + 9-CARD FAN       */}
      {/* ===================================================================== */}
      <div
        className="relative h-[520px] w-full flex items-end justify-center select-none"
        onMouseLeave={() => setHoveredHandIndex(null)}
      >
        {/* 1. COMPACT REACTION EFFECT BAR (Centered Title on Top, Left-Right Positive/Negative Below) */}
        <AnimatePresence>
          {activeReaction && (
            <motion.div
              key={activeReaction.key}
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              style={{ bottom: 472 }}
              className="pointer-events-auto absolute left-1/2 -translate-x-1/2 z-30 w-[668px] bg-[#FAF6EE]/95 border-3 border-[#362217] rounded-2xl shadow-2xl px-5 py-3.5 flex flex-col gap-2.5"
            >
              {/* Top Row: Centered Reaction Title */}
              <div className="flex flex-col items-center justify-center text-center border-b-2 border-[#D4C3A3] pb-2">
                <span className="text-xs font-black uppercase tracking-widest text-[#B45309]">
                  {slots.map((s) => `[${s}]`).join(' + ')}
                </span>
                <h3 className="text-xl font-black text-[#241711] tracking-tight leading-snug mt-0.5">
                  {activeReaction.name}
                </h3>
              </div>

              {/* Bottom Row: Left Positive Effect | Right Negative Effect */}
              <div className="grid grid-cols-2 gap-3">
                <div className="px-3.5 py-2.5 rounded-xl border-2 border-[#16A34A] bg-[#16A34A]/10 flex items-center gap-2.5">
                  <CheckCircle2 size={18} className="text-[#16A34A] shrink-0" />
                  <p className="text-sm font-black text-[#14532D] leading-snug">
                    {REACTION_I18N[activeReaction.key]?.pos[locale] ?? activeReaction.positiveEffect}
                  </p>
                </div>

                <div className="px-3.5 py-2.5 rounded-xl border-2 border-rose-400 bg-rose-50 flex items-center gap-2.5">
                  <AlertCircle size={18} className="text-rose-600 shrink-0" />
                  <p className="text-sm font-black text-rose-900 leading-snug">
                    {REACTION_I18N[activeReaction.key]?.neg[locale] ?? activeReaction.negativeEffect}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 2. THREE SEMI-TRANSPARENT TARGET BOXES ON THE TABLE */}
        {[0, 1, 2].map((slotIdx) => {
          const isFilled = slots[slotIdx] !== null
          const slotX = (slotIdx - 1) * SLOT_SPACING_X
          return (
            <div
              key={`slot-box-${slotIdx}`}
              onClick={() => isFilled && handleRemoveSlot(slotIdx)}
              style={{
                bottom: 256,
                marginLeft: -98,
                transform: `translateX(${slotX}px)`,
              }}
              className={`pointer-events-auto absolute left-1/2 w-[196px] h-[196px] rounded-3xl border-3 flex flex-col items-center justify-center transition-all z-10 ${
                isFilled
                  ? 'border-[#FAF6EE]/90 bg-[#FAF6EE]/15 shadow-2xl cursor-pointer'
                  : 'border-dashed border-[#FAF6EE]/45 bg-[#1A0F0A]/30'
              }`}
            >
              {!isFilled && (
                <img
                  src={PIA_LAB_ASSETS.apparatusTestTube}
                  alt=""
                  className="w-20 h-20 object-contain opacity-35 pointer-events-none"
                />
              )}
            </div>
          )
        })}

        {/* Slam Stamp Climax Overlay Over the 3 Slots */}
        <AnimatePresence>
          {isSynthesizing && (
            <motion.div
              initial={{ scale: 2.2, opacity: 0, rotate: -14 }}
              animate={{ scale: 1, opacity: 1, rotate: -6 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', damping: 14, stiffness: 240 }}
              style={{ bottom: 230 }}
              className="absolute left-1/2 -translate-x-1/2 z-[60] pointer-events-none"
            >
              <img
                src={PIA_LAB_ASSETS.stampLabApproved}
                alt="Terverifikasi"
                className="w-56 h-56 object-contain drop-shadow-2xl"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3. NINE REAGENT CARDS (Direct 1:1 Assets, Real CardFan Throw Animation) */}
        {HAND_REAGENT_POOL.map((reagentType, handIndex) => {
          const assetPath = REAGENT_ASSET_MAP[reagentType]
          const slotIdx = selectedCardIndices.indexOf(handIndex)
          const isPlayed = slotIdx !== -1
          const isHovered = hoveredHandIndex === handIndex
          const fan = getNineCardFanTransform(handIndex, HAND_REAGENT_POOL.length)

          let target: { rotate: number; scale: number; x: number; y: number }
          let zIndex: number

          if (isPlayed) {
            target = {
              rotate: slotTilts.current[handIndex] ?? 0,
              scale: 0.86,
              x: (slotIdx - 1) * SLOT_SPACING_X,
              y: SLOT_TARGET_Y,
            }
            zIndex = isHovered ? 55 : 45 + slotIdx
          } else {
            const neighborShift =
              hoveredHandIndex !== null && !isHovered && !selectedCardIndices.includes(hoveredHandIndex)
                ? (Math.sign(handIndex - hoveredHandIndex) * 22) /
                  Math.max(1, Math.abs(handIndex - hoveredHandIndex))
                : 0

            target = {
              rotate: isHovered ? fan.rotate * 0.25 : fan.rotate,
              scale: isHovered ? 1.14 : 1,
              x: fan.x + neighborShift,
              y: fan.y - (isHovered ? HOVER_LIFT : 0),
            }
            zIndex = isHovered ? 35 : 15 + handIndex
          }

          return (
            <motion.div
              key={`reagent-card-${handIndex}`}
              animate={target}
              transition={cardTransition}
              style={{
                bottom: -12,
                marginLeft: -CARD_SIZE / 2,
                width: CARD_SIZE,
                height: CARD_SIZE,
                zIndex,
                willChange: 'transform',
              }}
              className="pointer-events-auto absolute left-1/2 transform-gpu"
            >
              <motion.div
                drag={isPlayed ? false : 'y'}
                dragConstraints={{ bottom: 0, top: -360 }}
                dragElastic={0.15}
                dragSnapToOrigin
                onDragEnd={(_e, info) => {
                  setHoveredHandIndex(null)
                  if (
                    info.offset.y < PLAY_THRESHOLD_Y ||
                    info.velocity.y < PLAY_THRESHOLD_VELOCITY
                  ) {
                    handleThrowOrReturnCard(handIndex)
                  }
                }}
                onTap={() => {
                  setHoveredHandIndex(null)
                  handleThrowOrReturnCard(handIndex)
                }}
                onMouseEnter={() => setHoveredHandIndex(handIndex)}
                onPointerEnter={() => setHoveredHandIndex(handIndex)}
                onMouseLeave={() => {
                  if (hoveredHandIndex === handIndex) setHoveredHandIndex(null)
                }}
                className={`w-full h-full flex items-center justify-center transform-gpu ${
                  isPlayed ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
                }`}
              >
                <img
                  src={assetPath}
                  alt={reagentType}
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.55)] select-none"
                />
              </motion.div>
            </motion.div>
          )
        })}
      </div>

      {/* ===================================================================== */}
      {/* BOTTOM TACTILE CONTROLS (Matching GameplayBottomControls)             */}
      {/* ===================================================================== */}
      <div className="pointer-events-auto w-full flex items-center justify-center gap-14 mt-2 pb-1 select-none relative z-20">
        {/* 1. Left Circular Button: Reset Reagen */}
        <div className="flex flex-col items-center">
          <motion.button
            type="button"
            whileHover={selectedCardIndices.length > 0 ? { scale: 1.08 } : {}}
            whileTap={selectedCardIndices.length > 0 ? { scale: 0.94 } : {}}
            disabled={selectedCardIndices.length === 0 || isSynthesizing}
            onClick={handleReset}
            className={`w-21 h-21 rounded-full flex items-center justify-center transition-all select-none border-2 flat-sheen ${
              selectedCardIndices.length === 0
                ? 'bg-[var(--color-paper-card)] border-[var(--color-coffee-roast)]/30 opacity-40 cursor-not-allowed text-[var(--color-ink-subtle)]'
                : 'bg-[var(--color-paper-cream)] hover:bg-[var(--color-paper-warm)] border-[var(--color-coffee-roast)] text-[var(--color-ink)] cursor-pointer'
            }`}
            title={locale === 'id' ? 'Kembalikan semua kartu reagen ke tangan' : 'Return all reagent cards to hand'}
          >
            <RotateCcw size={30} className="text-[var(--color-coffee-roast)]" />
          </motion.button>
          <span className="text-base font-black uppercase tracking-wider text-[var(--color-paper-cream)] mt-1.5 leading-none">
            Reset
          </span>
          <span className="text-sm font-extrabold text-[var(--color-peanut-light)] leading-none mt-1">
            {selectedCardIndices.length}/3 {locale === 'zh' ? '槽位' : locale === 'ja' ? 'スロット' : locale === 'es-MX' ? 'Ranuras' : (locale === 'en' || locale === 'en-slang') ? 'Slots' : 'Slot'}
          </span>
        </div>

        {/* 2. Center Hero Execute Button: Sintesis Reagen & Mulai Babak */}
        <div className="flex flex-col items-center">
          <motion.button
            type="button"
            whileHover={activeReaction && !isSynthesizing ? { scale: 1.02 } : {}}
            whileTap={activeReaction && !isSynthesizing ? { scale: 0.98 } : {}}
            disabled={!activeReaction || isSynthesizing}
            onClick={handleConfirmSynthesize}
            className={`w-[420px] h-21 rounded-2xl border-2 flex flex-col justify-center px-7 transition-all select-none relative overflow-hidden flat-sheen ${
              activeReaction && !isSynthesizing
                ? 'bg-[var(--color-coffee-roast)] hover:bg-[var(--color-coffee-umber)] border-[var(--color-coffee-umber)] text-[var(--color-paper-cream)] font-black cursor-pointer shadow-xl'
                : 'bg-[#FAF6EE]/20 border-dashed border-[#FAF6EE]/40 opacity-50 cursor-not-allowed text-[#FAF6EE]/80'
            }`}
          >
            <span
              className={`text-sm uppercase tracking-widest font-black leading-tight truncate max-w-[310px] ${
                activeReaction ? 'text-[var(--color-peanut-light)]' : 'text-[#FAF6EE]/70'
              }`}
            >
              {activeReaction
                ? activeReaction.name.toUpperCase()
                : (locale === 'zh' ? `放入 3 张试剂 (${selectedCardIndices.length}/3)` : locale === 'ja' ? `試薬3枚をセット (${selectedCardIndices.length}/3)` : locale === 'es-MX' ? `COLOCA 3 REACTIVOS (${selectedCardIndices.length}/3)` : (locale === 'en' || locale === 'en-slang') ? `DEPLOY 3 REAGENTS (${selectedCardIndices.length}/3)` : `LEMPAR 3 REAGEN (${selectedCardIndices.length}/3)`)}
            </span>
            <span className="font-black text-xl text-[var(--color-paper-cream)] leading-tight mt-0.5">
              {isSynthesizing
                ? (locale === 'zh' ? '正在合成试剂...' : locale === 'ja' ? '試薬を合成中...' : locale === 'es-MX' ? 'Sintetizando Reactivos...' : (locale === 'en' || locale === 'en-slang') ? 'Synthesizing Reagents...' : 'Menyintesis Reagen...')
                : (locale === 'zh' ? '合成试剂并开始阶段' : locale === 'ja' ? '試薬を合成してフェーズ開始' : locale === 'es-MX' ? 'Sintetizar Reactivos e Iniciar Fase' : (locale === 'en' || locale === 'en-slang') ? 'Synthesize & Start Phase' : 'Sintesis Reagen & Mulai Babak')}
            </span>
            <div
              className={`absolute right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full border flex items-center justify-center ${
                activeReaction
                  ? 'bg-white/10 border-white/20 text-[var(--color-paper-cream)]'
                  : 'bg-white/5 border-white/10 text-white/30'
              }`}
            >
              {activeReaction ? (
                <Check size={24} className="stroke-[3]" />
              ) : (
                <Play size={20} fill="currentColor" className="opacity-25 ml-0.5" />
              )}
            </div>
          </motion.button>
          <div className="h-[28px]" />
        </div>

        {/* 3. Right Circular Button: 10 Formula Stoikiometri */}
        <div className="flex flex-col items-center">
          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              soundManager.playSfx('click')
              setShowCodex((v) => !v)
            }}
            className={`w-21 h-21 rounded-full flex items-center justify-center transition-all select-none border-2 flat-sheen cursor-pointer ${
              showCodex
                ? 'bg-[var(--color-peanut-tan)] border-[var(--color-coffee-umber)] text-[var(--color-coffee-dark)]'
                : 'bg-[var(--color-paper-cream)] hover:bg-[var(--color-paper-warm)] border-[var(--color-coffee-roast)] text-[var(--color-ink)]'
            }`}
            title={locale === 'id' ? 'Buka Catatan 10 Formula Reaksi Stoikiometri' : 'Open 10 Stoichiometric Reaction Formulas'}
          >
            <BookOpen
              size={30}
              className={showCodex ? 'text-[var(--color-coffee-dark)]' : 'text-[var(--color-coffee-roast)]'}
            />
          </motion.button>
          <span className="text-base font-black uppercase tracking-wider text-[var(--color-paper-cream)] mt-1.5 leading-none">
            {locale === 'zh' ? '10 种配方' : locale === 'ja' ? '10の調合式' : locale === 'es-MX' ? '10 Fórmulas' : (locale === 'en' || locale === 'en-slang') ? '10 Formulas' : '10 Formula'}
          </span>
          <span className="text-sm font-extrabold text-[var(--color-peanut-light)] leading-none mt-1">
            {locale === 'zh' ? '实验手册' : locale === 'ja' ? 'レシピ集' : locale === 'es-MX' ? 'Recetario' : (locale === 'en' || locale === 'en-slang') ? 'Recipe Book' : 'Buku Resep'}
          </span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* FLOATING 10-FORMULA CODEX PANEL (Like CardInspectorPanel)             */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {showCodex && (
          <motion.div
            initial={{ opacity: 0, x: 30, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 30, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto absolute right-24 bottom-36 z-[70] w-[540px] max-h-[660px] bg-[#FAF6EE] border-3 border-[#362217] rounded-2xl shadow-2xl p-5 flex flex-col"
          >
            <div className="flex items-center justify-between border-b-2 border-[#362217] pb-3 mb-3">
              <div>
                <h3 className="text-lg font-black text-[#241711] uppercase tracking-wide flex items-center gap-2">
                  <BookOpen size={20} className="text-[#B45309]" />
                  {locale === 'zh' ? '10 种化学配方手册' : locale === 'ja' ? '10種の化学調合レシピ' : locale === 'es-MX' ? '10 Fórmulas de Reacción' : (locale === 'en' || locale === 'en-slang') ? '10 Stoichiometric Formulas' : '10 Formula Stoikiometri'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCodex(false)}
                className="p-2 rounded-xl border-2 border-[#362217] bg-[#F5EDE0] hover:bg-[#EDE2D1] text-[#241711] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2.5">
              {Object.entries(REACTION_DEFINITIONS).map(([comboKey, def]) => {
                const reagents = comboKey.split(',') as [ReagentType, ReagentType, ReagentType]
                return (
                  <div
                    key={comboKey}
                    className="p-3 rounded-xl border-2 border-[#362217] bg-[#F5EDE0] hover:bg-[#EDE2D1] transition-all flex flex-col gap-1.5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {reagents.map((r, i) => (
                          <span
                            key={i}
                            className="text-xs font-black px-2 py-0.5 rounded bg-[#362217] text-[#FAF6EE]"
                          >
                            {r}
                          </span>
                        ))}
                        <span className="text-base font-black text-[#241711] ml-1">{def.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickFill(reagents)}
                        className="px-3 py-1.5 rounded-lg border-2 border-[#362217] bg-[#FAF6EE] hover:bg-[#362217] hover:text-[#FAF6EE] text-xs font-black uppercase transition-all cursor-pointer shrink-0"
                      >
                        {locale === 'zh' ? '装配' : locale === 'ja' ? 'セット' : locale === 'es-MX' ? 'Cargar' : (locale === 'en' || locale === 'en-slang') ? 'Equip' : 'Pasang'}
                      </button>
                    </div>

                    <div className="text-sm font-bold leading-snug mt-0.5">
                      <span className="text-[#16A34A] block">✓ {REACTION_I18N[def.key]?.pos[locale] ?? def.positiveEffect}</span>
                      <span className="text-rose-700 block mt-0.5">⚠️ {REACTION_I18N[def.key]?.neg[locale] ?? def.negativeEffect}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
