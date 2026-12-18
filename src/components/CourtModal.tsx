// game/src/components/CourtModal.tsx
// Rendra's Midnight Moot Court Trial Interface (CHR-09)
// Strictly follows School Utility & Student Notebook design rules (No blur, no gradients, flat solid paper)
import React, { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Scale, Gavel, Sparkles, AlertTriangle, ShieldAlert, Award, ArrowRight, Eye } from 'lucide-react'
import { soundManager } from './AudioPlayer'
import { ModalBackdrop } from './ModalBackdrop'
import type { ActiveRunState } from '../data/types'
import { rollTarotVariant, rollTheCourtCards, type CourtCard, type TarotVariant } from '../engine/expertMechanics'
import { createRng } from '../engine/rng'
import { useSettingsStore } from '../store/useSettingsStore'

export interface CourtModalProps {
  isOpen: boolean
  run: ActiveRunState
  onChoice: (choiceIndex: number) => void
}

type CourtPhase = 'SELECTION' | 'REVEALED'

const TAROT_VARIANT_DETAILS: Record<
  TarotVariant,
  { label: string; multiplierText: string; stakes: string; riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME' }
> = {
  'The Fool': {
    label: 'THE FOOL (0)',
    multiplierText: '3× Pengali Semua Efek',
    stakes: '1 Kartu Teknik (Carpe Diem) vs 4 Kartu Devil Negatif (Judgement).',
    riskLevel: 'HIGH',
  },
  'The High Priestess': {
    label: 'THE HIGH PRIESTESS (II)',
    multiplierText: '2× s.d. 3× Pengali',
    stakes: '1 Teknik (2× CD) & 1 Devil Positif (3× CD) vs 3 Devil Negatif (2× Judgement).',
    riskLevel: 'MEDIUM',
  },
  'Wheel of Fortune': {
    label: 'WHEEL OF FORTUNE (X)',
    multiplierText: '4× Pengali Kartu Teknik',
    stakes: '1 Teknik (4× CD) vs 4 Devil Kosong (Judgement tanpa efek instan).',
    riskLevel: 'HIGH',
  },
  'Justice': {
    label: 'JUSTICE (XI)',
    multiplierText: '1× s.d. 4× Pengali Acak',
    stakes: '3 Kartu Teknik & 2 Devil Netral. Bebas mutlak dari Carpe Diem maupun Judgement!',
    riskLevel: 'LOW',
  },
  'The Hanged Man': {
    label: 'THE HANGED MAN (XII)',
    multiplierText: '2× Pengali Semua Efek',
    stakes: '1 Kartu Teknik (Carpe Diem) & 4 Devil Netral. Bebas dari risiko Judgement!',
    riskLevel: 'LOW',
  },
  'The Hermit': {
    label: 'THE HERMIT (IX)',
    multiplierText: '2× Pengali Semua Efek',
    stakes: '1 Teknik (Carpe Diem), 3 Devil Positif (Netral), 1 Devil Negatif (Judgement).',
    riskLevel: 'MEDIUM',
  },
  'Death': {
    label: 'DEATH (XIII)',
    multiplierText: '2× Pengali Hukuman',
    stakes: 'Kelima (5) kartu adalah Devil Negatif! Memilih yang mana pun pasti memicu Judgement.',
    riskLevel: 'EXTREME',
  },
}

const RISK_BADGE_STYLE: Record<string, string> = {
  LOW: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  MEDIUM: 'bg-blue-100 text-blue-800 border-blue-300',
  HIGH: 'bg-amber-100 text-amber-900 border-amber-300',
  EXTREME: 'bg-rose-100 text-rose-900 border-rose-400',
}

export const CourtModal: React.FC<CourtModalProps> = ({ isOpen, run, onChoice }) => {
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null)
  const [courtPhase, setCourtPhase] = useState<CourtPhase>('SELECTION')

  // Deterministic seed generation based on run.seed + cycle * 71
  const { variant, courtCards } = useMemo(() => {
    if (!run) return { variant: 'The Fool' as TarotVariant, courtCards: [] as CourtCard[] }
    const courtRng = createRng(run.seed + run.cycle * 71)
    const v = rollTarotVariant(courtRng)
    const cards = rollTheCourtCards(v, courtRng)
    return { variant: v, courtCards: cards }
  }, [run?.seed, run?.cycle])

  if (!isOpen || !run || run.characterId !== 'CHR-09') return null

  const locale = useSettingsStore.getState().locale
  const variantInfo = TAROT_VARIANT_DETAILS[variant] ?? TAROT_VARIANT_DETAILS['The Fool']
  const activeCard = selectedSlot !== null ? courtCards[selectedSlot] : null

  const handleSelectCard = (index: number) => {
    if (courtPhase !== 'SELECTION') return
    soundManager.playCue('select')
    setSelectedSlot(index)
  }

  const handleConfirmChoice = () => {
    if (selectedSlot === null) return
    soundManager.playSfx('stamp_high')
    setCourtPhase('REVEALED')
  }

  const handleProceedAfterReveal = () => {
    if (selectedSlot === null) return
    soundManager.playCue('open')
    onChoice(selectedSlot)
    // Reset local phase
    setCourtPhase('SELECTION')
    setSelectedSlot(null)
  }

  return (
    <ModalBackdrop zIndex="z-[140]">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="w-[1080px] max-w-[95%] rounded-2xl bg-[#1C130E] border-4 border-[#8C6D53] p-7 text-[#FAF6EE] select-none shadow-2xl relative overflow-hidden flex flex-col gap-5"
      >
        {/* Top Header Seal Bar */}
        <div className="flex items-center justify-between border-b border-[#8C6D53]/40 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#2E2018] border border-[#B45309] flex items-center justify-center text-[#F59E0B]">
              <Scale size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black tracking-widest text-[#B45309] uppercase">
                  SIDANG PERADILAN MALAM · THE COURT
                </span>
                <span className="text-xs font-black px-2 py-0.5 rounded bg-[#2E2018] border border-[#8C6D53] text-[#FAF6EE]">
                  CYCLE {run.cycle} · MALAM
                </span>
              </div>
              <h2 className="text-2xl font-black text-[#FAF6EE] tracking-tight leading-tight">
                Taruhan Nasib Mahasiswa Hukum (Rendra)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider border ${
                RISK_BADGE_STYLE[variantInfo.riskLevel]
              }`}
            >
              RISIKO: {variantInfo.riskLevel}
            </span>
          </div>
        </div>

        {/* Tarot Variant Banner */}
        <div className="rounded-xl bg-[#2A1B13] border border-[#B45309]/60 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#3D2614] border border-[#D97706] flex items-center justify-center text-[#F59E0B]">
              <Gavel size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-[#F59E0B] tracking-wide">
                  VARIAN AKTIF: {variantInfo.label}
                </h3>
                <span className="text-xs font-black px-2 py-0.5 rounded bg-[#1C130E] border border-[#B45309] text-[#FAF6EE]">
                  {variantInfo.multiplierText}
                </span>
              </div>
              <p className="text-xs font-medium text-[#D4C3A3] mt-0.5">{variantInfo.stakes}</p>
            </div>
          </div>

          <div className="text-right text-xs text-[#A89078] font-bold">
            <div>
              {locale === 'id' ? 'Dilarang Istirahat · Biaya 0⚡ (Gratis)' :
               locale === 'en-slang' ? 'No Rest Allowed · 0⚡ (Free to Play)' :
               locale === 'zh' ? '禁止休息 · 消耗 0⚡ (免费)' :
               locale === 'ja' ? '休息不可 · コスト 0⚡ (無料)' :
               locale === 'es-MX' ? 'Sin Descanso · Coste 0⚡ (Gratis)' :
               'No Rest Allowed · Cost 0⚡ (Free)'}
            </div>
            <div className="text-[#F59E0B] font-black">
              {locale === 'id' ? 'Wajib Memilih Tepat 1 Kartu' :
               locale === 'en-slang' ? 'Pick Exactly 1 Card' :
               locale === 'zh' ? '必须且仅可选择1张卡牌' :
               locale === 'ja' ? '必ず1枚カードを選択' :
               locale === 'es-MX' ? 'Debes Elegir Exactamente 1 Carta' :
               'Must Choose Exactly 1 Card'}
            </div>
          </div>
        </div>

        {/* 5 Disguised Cards Fan Row */}
        <div className="grid grid-cols-5 gap-3.5 my-1">
          {courtCards.map((card, idx) => {
            const isSelected = selectedSlot === idx
            const isRevealed = courtPhase === 'REVEALED'

            return (
              <motion.button
                key={`court-card-${idx}`}
                whileHover={!isRevealed ? { scale: 1.03, y: -4 } : {}}
                whileTap={!isRevealed ? { scale: 0.98 } : {}}
                onClick={() => handleSelectCard(idx)}
                disabled={isRevealed}
                className={`h-[280px] rounded-xl border-2 p-3.5 flex flex-col justify-between transition-all select-none cursor-pointer text-left relative flat-sheen ${
                  isSelected
                    ? 'bg-[#3A2417] border-[#F59E0B] ring-2 ring-[#F59E0B]/30 shadow-lg'
                    : 'bg-[#241710] border-[#8C6D53]/60 hover:border-[#D4C3A3] shadow-md'
                }`}
              >
                {/* Top Badge: Card Number */}
                <div className="flex items-center justify-between text-xs font-black tracking-wider uppercase">
                  <span className="px-1.5 py-0.5 rounded bg-[#1C130E] border border-[#8C6D53] text-[#FAF6EE]">
                    BERKAS #{idx + 1}
                  </span>
                  <span className="text-[#F59E0B] font-black">0⚡ GRATIS</span>
                </div>

                {/* Card Center Emblem */}
                <div className="flex flex-col items-center justify-center my-auto text-center gap-2">
                  <div className="w-14 h-14 rounded-full bg-[#1C130E] border-2 border-[#B45309] flex items-center justify-center text-[#F59E0B] shadow-inner">
                    {isRevealed && isSelected ? (
                      card.outcome === 'CARPE_DIEM' ? (
                        <Sparkles size={26} className="text-emerald-400" />
                      ) : card.outcome === 'JUDGEMENT' ? (
                        <AlertTriangle size={26} className="text-rose-500" />
                      ) : (
                        <Award size={26} className="text-amber-400" />
                      )
                    ) : (
                      <Eye size={24} className="opacity-80" />
                    )}
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-xs font-black tracking-wider text-[#FAF6EE] block">
                      {isRevealed && isSelected
                        ? card.cardType === 'TECHNIQUE'
                          ? 'TEKNIK ASLI'
                          : card.cardType === 'DEVIL_POSITIF'
                          ? 'DEVIL POSITIF'
                          : card.cardType === 'DEVIL_NETRAL'
                          ? 'DEVIL NETRAL'
                          : card.cardType === 'DEVIL_NEGATIF'
                          ? 'DEVIL NEGATIF'
                          : 'DEVIL KOSONG'
                        : 'THE DEVIL HIMSELF'}
                    </span>
                    <span className="text-xs text-[#A89078] font-bold block">
                      {isRevealed && isSelected
                        ? `Pengali ${card.multiplier}× Lipat`
                        : 'Identitas Terselubung'}
                    </span>
                  </div>
                </div>

                {/* Bottom Mystery Stat Tickers */}
                <div className="border-t border-[#8C6D53]/40 pt-2 flex items-center justify-between text-xs font-black text-[#D4C3A3]">
                  <span>VITALITAS: ???</span>
                  <span className="text-[#F59E0B]">{isSelected ? '✓ TERPILIH' : 'PILIH'}</span>
                </div>
              </motion.button>
            )
          })}
        </div>

        {/* Verdict Details Panel (If Revealed) */}
        <AnimatePresence>
          {courtPhase === 'REVEALED' && activeCard && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className={`rounded-xl p-4 border-2 flex items-center justify-between ${
                activeCard.outcome === 'CARPE_DIEM'
                  ? 'bg-emerald-950 border-emerald-500 text-emerald-100'
                  : activeCard.outcome === 'JUDGEMENT'
                  ? 'bg-rose-950 border-rose-500 text-rose-100'
                  : 'bg-amber-950 border-amber-500 text-amber-100'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/20">
                  {activeCard.outcome === 'CARPE_DIEM' ? (
                    <Sparkles size={24} className="text-emerald-400" />
                  ) : activeCard.outcome === 'JUDGEMENT' ? (
                    <ShieldAlert size={24} className="text-rose-400" />
                  ) : (
                    <Award size={24} className="text-amber-400" />
                  )}
                </div>
                <div>
                  <h4 className="text-base font-black tracking-wide uppercase">
                    {activeCard.outcome === 'CARPE_DIEM'
                      ? 'VONIS KEMENANGAN: KONDISI POSITIF CARPE DIEM AKTIF!'
                      : activeCard.outcome === 'JUDGEMENT'
                      ? 'VONIS HUKUMAN: BEBAN PIKIRAN JUDGEMENT MENIMPA!'
                      : 'VONIS IMBANG: EFEK DEVIL TERAPLIKASIKAN!'}
                  </h4>
                  <p className="text-xs font-semibold opacity-90 mt-0.5">
                    {activeCard.outcome === 'CARPE_DIEM'
                      ? 'Esok hari: Energi 10 Tak Terbatas, Joy 2× Lipat, Splash +30% Progres (2 tugas), +50% Paham (4 matkul), Beban Mental 0 pt.'
                      : activeCard.outcome === 'JUDGEMENT'
                      ? 'Esok hari: Energi Pagi 0⚡, Regen & Joy -50%, Stres +100% (2×), Pemahaman & Progres dipotong -70%!'
                      : activeCard.devilEffect
                      ? `Efek Devil: ${activeCard.devilEffect.desc} (Dikalikan ${activeCard.multiplier}×).`
                      : 'Kartu teknik normal dieksekusi tanpa kondisi khusus Carpe Diem / Judgement.'}
                  </p>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleProceedAfterReveal}
                className="px-6 py-3 rounded-xl bg-[#FAF6EE] text-[#1C130E] hover:bg-[#F5EFE6] font-black text-xs uppercase tracking-wider flex items-center gap-2 border border-[#8C6D53] shadow-md cursor-pointer transition-colors flat-sheen"
              >
                <span>Lanjutkan Menuju Fajar</span>
                <ArrowRight size={16} />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Actions (If Selection Phase) */}
        {courtPhase === 'SELECTION' && (
          <div className="flex items-center justify-between border-t border-[#8C6D53]/40 pt-4 mt-auto">
            <span className="text-xs text-[#A89078] font-bold">
              {selectedSlot !== null
                ? `Berkas #${selectedSlot + 1} terpilih. Tekan [Ketuk Palu Sidang] untuk membuka vonis.`
                : 'Pilih salah satu dari 5 berkas kartu terselubung di atas untuk melanjutkan.'}
            </span>

            <motion.button
              whileHover={{ scale: selectedSlot !== null ? 1.03 : 1 }}
              whileTap={{ scale: selectedSlot !== null ? 0.97 : 1 }}
              onClick={handleConfirmChoice}
              disabled={selectedSlot === null}
              className={`px-7 py-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer flat-sheen ${
                selectedSlot !== null
                  ? 'bg-[#B45309] hover:bg-[#D97706] text-[#FAF6EE] border border-[#F59E0B] shadow-md'
                  : 'bg-[#2E2018] text-[#8C6D53] border border-[#452E1E] cursor-not-allowed'
              }`}
            >
              <Gavel size={16} />
              <span>Ketuk Palu Sidang (Buka Vonis)</span>
            </motion.button>
          </div>
        )}
      </motion.div>
    </ModalBackdrop>
  )
}
