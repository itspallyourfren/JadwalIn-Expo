// game/src/components/CriticalConditionNoticeModal.tsx
// Memo-styled Critical Notice Modal for 5 Expert Character Emergency States
// Strictly follows School Utility & Student Notebook design rules (No blur, no gradients, flat solid paper)
import React, { useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  HeartPulse,
  Brain,
  Compass,
  Scale,
  Cpu,
  Sparkles,
  Check,
  ShieldAlert,
} from 'lucide-react'
import { soundManager } from './AudioPlayer'
import { ModalBackdrop } from './ModalBackdrop'
import { useSettingsStore } from '../store/useSettingsStore'
import type { ActiveRunState, CriticalNoticeType } from '../data/types'

export interface CriticalConditionNoticeModalProps {
  isOpen: boolean
  noticeType?: CriticalNoticeType | null
  run: ActiveRunState
  onClose: () => void
}

type CriticalStateConfig = {
  memoTitle: string
  subHeader: string
  badgeText: string
  stampText: string
  stampColorClass: string
  borderColorClass: string
  accentBgClass: string
  icon: React.ReactNode
  narrativeText: string
  vitalityHighlights: Array<{ label: string; value: string; colorClass: string }>
  rulePoints: string[]
  recommendedAction: string
  confirmButtonText: string
}

export const CriticalConditionNoticeModal: React.FC<CriticalConditionNoticeModalProps> = ({
  isOpen,
  noticeType,
  run,
  onClose,
}) => {
  const locale = useSettingsStore((s) => s.locale)

  // Infer notice type if not explicitly supplied
  const effectiveNotice: CriticalNoticeType = useMemo(() => {
    if (noticeType) return noticeType
    if (run.criticalConditionNotice?.type) return run.criticalConditionNotice.type
    if (run.characterId === 'CHR-07' && run.isOverwhelmed) return 'OVERWHELMED'
    if (run.characterId === 'CHR-08' && run.isCodeBlue) return 'CODE_BLUE'
    if (run.characterId === 'CHR-09' && (run.isTheCourt || run.modalQueue?.includes('COURT') || (run.devilStacks ?? 0) >= 5)) return 'THE_COURT'
    if (run.characterId === 'CHR-10' && run.isAiCatastrophicCrash) return 'AI_CRASH'
    if (run.characterId === 'CHR-11' && run.isStudioCharrette) return 'STUDIO_CHARRETTE'
    return 'OVERWHELMED'
  }, [noticeType, run])

  // Play audio alarm on mount
  useEffect(() => {
    if (isOpen) {
      soundManager.playCue('warning')
    }
  }, [isOpen, effectiveNotice])

  // Keyboard dismiss listener
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  const config: CriticalStateConfig = useMemo(() => {
    const isEn = locale === 'en' || locale === 'en-slang'
    const isZh = locale === 'zh'
    const isJa = locale === 'ja'
    const isEs = locale === 'es-MX'

    switch (effectiveNotice) {
      case 'CODE_BLUE':
        return {
          memoTitle: isZh ? '医疗紧急事态：CODE BLUE 阶段' : isJa ? '医療非常事態：CODE BLUE フェーズ' : isEs ? 'EMERGENCIA MÉDICA: FASE CÓDIGO AZUL' : isEn ? 'MEDICAL EMERGENCY: CODE BLUE PHASE' : 'DARURAT MEDIS: FASE CODE BLUE',
          subHeader: isZh ? '临床急诊科与教学医院重症监护室 (ICU)' : isJa ? '臨床救急部門・大学付属病院集中治療室 (ICU)' : isEs ? 'Departamento de Urgencias Médicas y UCI, Hospital Universitario' : isEn ? 'Clinical Emergency Dept & ICU, University Teaching Hospital' : 'Departemen Kegawatdaruratan Klinis & ICU Rumah Sakit Pendidikan',
          badgeText: isZh ? '危急情况 · 3 层满额压力积累' : isJa ? '緊急事態 · ストレス上限累積 3回' : isEs ? 'ESTADO CRÍTICO · 3 ACUMULACIONES DE ESTRÉS' : isEn ? 'CRITICAL CONDITION · 3 FULL STRESS STACKS' : 'KONDISI KRITIS · 3 AKUMULASI STRES PENUH',
          stampText: 'CODE BLUE',
          stampColorClass: 'text-rose-700 border-rose-700 bg-rose-50',
          borderColorClass: 'border-rose-600',
          accentBgClass: 'bg-rose-100',
          icon: <HeartPulse size={28} className="text-rose-700" />,
          narrativeText: isZh
            ? '极度疲劳与压力过载突破临界线。心律失常，急救复苏医疗团队已被紧急呼叫接管书桌！'
            : isJa
            ? '極度の疲労とストレス飽和が危険域に達しました。不整脈が検知され、蘇生チームが勉強机に急行しています！'
            : isEs
            ? 'El agotamiento extremo y la saturación de estrés alcanzaron el límite crítico. Arritmia detectada; ¡el equipo de reanimación toma el control de tu escritorio de estudio!'
            : isEn
            ? 'Extreme exhaustion and stress saturation reached a critical threshold. Irregular heartbeat detected; the ER resuscitation team is called in to take over your study desk!'
            : 'Kelelahan ekstrem dan saturasi stres mencapai ambang batas kritis. Detak jantung tak beraturan, tim resusitasi ruangan darurat dipanggil untuk mengambil alih meja belajarmu!',
          vitalityHighlights: [
            { label: isZh ? '能量锁定' : isJa ? 'エネルギー固定' : isEs ? 'Energía Bloqueada' : isEn ? 'Locked Energy' : 'Energi Terkunci', value: '1', colorClass: 'text-blue-700' },
            { label: isZh ? '心情锁定' : isJa ? 'やる気固定' : isEs ? 'Ánimo Bloqueado' : isEn ? 'Locked Joy' : 'Joy Terkunci', value: '1', colorClass: 'text-amber-700' },
            { label: isZh ? '压力自动递增' : isJa ? 'ストレス自動増加' : isEs ? 'Estrés Automático' : isEn ? 'Auto Stress Inflow' : 'Stres Naik Otomatis', value: isZh ? '+1 / 阶段' : isJa ? '+1 / フェーズ' : isEs ? '+1 / Fase' : isEn ? '+1 / Phase' : '+1 / Babak', colorClass: 'text-rose-700' },
          ],
          rulePoints: isZh
            ? [
                '手牌数量 = 0（除非触发 33% 概率抽取专属卡牌 Revival）。',
                '重掷按键 [R] 完全锁定；休息必定触发发呆（Spaced Out）无收益状态。',
                '在 Code Blue 阶段免疫心力衰竭失败（压力允许暂时超过 10 点）。',
              ]
            : isJa
            ? [
                '手札枚数 = 0（専売特許カード Revival を引く確率 33% を除く）。',
                'リロール [R] は完全施錠；休息は 100% ぼんやり状態（Spaced Out、効果なし）となります。',
                'Code Blue 発動中は燃え尽きゲームオーバーが無効（ストレスが 10 を突破可能）。',
              ]
            : isEs
            ? [
                'Cartas en mano = 0 (Excepto 33% de probabilidad de robar la carta exclusiva Revival).',
                'Reroll [R] bloqueado; descansar genera 100% estado Spaced Out sin efectos.',
                'Inmune a la derrota por Burnout durante Código Azul (el estrés puede superar 10).',
              ]
            : isEn
            ? [
                'Hand size = 0 (Except 33% chance to draw the exclusive Revival card).',
                'Reroll action [R] is locked; resting 100% results in a Spaced Out condition with no effect.',
                'Immune to Burnout defeat while Code Blue is active (Stress may exceed 10).',
              ]
            : [
                'Jumlah kartu di tangan = 0 (Kecuali 33% peluang menarik kartu eksklusif Revival).',
                'Aksi Cari Ide Lain [R] dikunci total; istirahat 100% menghasilkan kondisi melamun (Spaced Out tanpa efek).',
                'Kebal terhadap kekalahan Burnout selama fase Code Blue berlangsung (Stres diizinkan melampaui 10).',
              ],
          recommendedAction: isZh
            ? '一旦抽到专属卡牌 Revival 请立即激活，即可复苏并直接跳至下一周期的清晨！'
            : isJa
            ? '手札に Revival が出現したら即座に使用し、翌朝のフェーズへと緊急蘇生してください！'
            : isEs
            ? '¡Activa la carta Revival en cuanto aparezca para reanimarte y saltar directo a la Mañana del siguiente ciclo!'
            : isEn
            ? 'Activate Revival as soon as it appears in hand to resuscitate and skip straight to the next Morning cycle!'
            : 'Nyalakan kartu Revival begitu muncul di tangan untuk resusitasi dan melompat langsung ke Pagi cycle berikutnya!',
          confirmButtonText: isZh ? '继续急救监护' : isJa ? '医療処置を継続する' : isEs ? 'Continuar Atención Médica' : isEn ? 'Proceed with Medical Care' : 'Lanjutkan Penanganan Medis',
        }

      case 'OVERWHELMED':
        return {
          memoTitle: isZh ? '观察记录表：身心过载（OVERWHELMED）' : isJa ? '観察記録票：消耗・過負荷（OVERWHELMED）' : isEs ? 'FICHA DE OBSERVACIÓN: AGOTAMIENTO Y COLAPSO' : isEn ? 'OBSERVATION NOTE: EXHAUSTION & OVERWHELMED' : 'LEMBAR OBSERVASI: EXHAUSTION & OVERWHELMED',
          subHeader: isZh ? '心理学院心理咨询与情绪调节指导中心' : isJa ? '心理学部学生カウンセリング・感情調整支援室' : isEs ? 'Oficina de Orientación Psicológica y Regulación Emocional' : isEn ? 'Counseling & Emotional Regulation Bureau, Faculty of Psychology' : 'Biro Konseling & Penataan Regulasi Emosi Fakultas Psikologi',
          badgeText: isZh ? '心理枯竭 · 适应机制停滞' : isJa ? '精神的燃え尽き · 適応システム麻痺' : isEs ? 'BURNOUT PSÍQUICO · SISTEMA ADAPTATIVO PARALIZADO' : isEn ? 'MENTAL BURNOUT · ADAPTIVE SYSTEM STALLED' : 'BURNOUT PSIKIS · SISTEMA ADAPTIF MACET',
          stampText: 'OVERWHELMED',
          stampColorClass: 'text-purple-800 border-purple-800 bg-purple-50',
          borderColorClass: 'border-purple-600',
          accentBgClass: 'bg-purple-100',
          icon: <Brain size={28} className="text-purple-700" />,
          narrativeText: isZh
            ? '过于频繁地强行转化内在压力，导致认知系统彻底瘫痪。思维混乱，储备精力归零，身体开始抗拒处理任何课业！'
            : isJa
            ? '過度なストレス変換の強制により、認知機能が停止しました。思考が乱れ、予備エネルギーは蒸発し、体が課題の受領を拒否しています！'
            : isEs
            ? 'Forzar la conversión de estrés interior con tanta frecuencia paralizó tu cognición. ¡Mente agotada, energía de reserva evaporada y tu cuerpo rechaza las tareas!'
            : isEn
            ? 'Forcing inner stress conversions too often paralyzed your cognitive system. Your mind is tangled, reserve energy vanished, and your body refuses to process coursework!'
            : 'Terlalu sering memaksa konversi stres batin membuat sistem kognitifmu lumpuh. Pikiran kusut, energi cadangan menguap, dan tubuh menolak memproses tugas perkuliahan!',
          vitalityHighlights: [
            { label: isZh ? '压力下限' : isJa ? 'ストレス下限' : isEs ? 'Estrés Mínimo' : isEn ? 'Minimum Stress' : 'Stres Minimum', value: '≥ 4', colorClass: 'text-rose-700' },
            { label: isZh ? '能量上限' : isJa ? 'エネルギー上限' : isEs ? 'Energía Máxima' : isEn ? 'Maximum Energy' : 'Energi Maksimal', value: '≤ 4', colorClass: 'text-blue-700' },
            { label: isZh ? '心情上限' : isJa ? 'やる気上限' : isEs ? 'Ánimo Máximo' : isEn ? 'Maximum Joy' : 'Joy Maksimal', value: '≤ 1', colorClass: 'text-amber-700' },
          ],
          rulePoints: isZh
            ? [
                '专属卡牌 Adapt 被锁定，整整 1 个周期无法打出。',
                '全部积攒的储备能量即刻清零。',
                '所有获得的理解度点数与任务进度削减 -50%。',
              ]
            : isJa
            ? [
                '専用カード Adapt が施錠され、1サイクル丸ごと使用不可になります。',
                '蓄積された予備エネルギーはすべて消失し 0 にリセットされます。',
                '課題の進捗および理解度獲得量が -50% 減少します。',
              ]
            : isEs
            ? [
                'La carta exclusiva Adapt queda BLOQUEADA durante 1 ciclo entero.',
                'Toda la energía acumulada en reserva se borra de inmediato y vuelve a 0.',
                'La obtención de Comprensión y Progreso de tareas se reduce un -50%.',
              ]
            : isEn
            ? [
                'Exclusive card Adapt is LOCKED and cannot be played for 1 full cycle.',
                'All stored reserve energy is wiped immediately and reset to 0.',
                'Understanding gains and task Progress are penalized by -50%.',
              ]
            : [
                'Kartu eksklusif Adapt TERKUNCI dan tidak dapat dimainkan selama 1 cycle penuh.',
                'Seluruh tabungan energi cadangan hangus seketika dan di-reset menjadi 0.',
                'Perolehan Poin Pemahaman dan Progres pengerjaan tugas dipotong sebesar -50%.',
              ],
          recommendedAction: isZh
            ? '以保命为主。切勿承接新任务，优先安排休息直至过载状态结束。'
            : isJa
            ? '生存に専念してください。新規課題の引き受けを控え、過負荷が解けるまで休息を最優先にしましょう。'
            : isEs
            ? 'Concéntrate en resistir. Evita nuevas tareas y prioriza descansar hasta que pase la Sobrecarga.'
            : isEn
            ? 'Focus on survival. Avoid claiming new tasks and prioritize resting until the Overwhelmed state clears.'
            : 'Fokus bertahan hidup. Jangan mengambil tugas baru dan prioritaskan istirahat hingga masa Overwhelmed berakhir.',
          confirmButtonText: isZh ? '已理解当前极限' : isJa ? '限界を理解した' : isEs ? 'Entiendo Mis Límites' : isEn ? 'I Understand My Limits' : 'Saya Pahami Batasanku',
        }

      case 'STUDIO_CHARRETTE':
        return {
          memoTitle: isZh ? '官方通告：建筑学院通宵工作营（CHARRETTE）' : isJa ? '公式通達：建築設計スタジオ缶詰合宿（シャレット）' : isEs ? 'COMUNICADO: ENCIERRO DE ESTUDIO DE ARQUITECTURA' : isEn ? 'OFFICIAL NOTICE: ARCHITECTURE STUDIO CHARRETTE' : 'SURAT EDARAN: KARANTINA STUDIO ARSITEKTUR',
          subHeader: isZh ? '建筑设计与 A0 结构模型工作坊主管' : isJa ? '建築設計・A0構造模型スタジオコーディネーター' : isEs ? 'Coordinación de Taller de Diseño y Maquetas A0' : isEn ? 'Design Studio & A0 Structural Modeling Coordinator' : 'Koordinator Studio Perancangan & Pemodelan Struktur A0',
          badgeText: isZh ? '特攻截稿 · 章节收官周期' : isJa ? '合宿締め切り · 各章最終サイクル' : isEs ? 'ENTREGA FINAL CHARRETTE · CIERRE DE CAPÍTULO' : isEn ? 'CHARRETTE DEADLINE · CHAPTER FINAL CYCLE' : 'DEADLINE CHARRETTE · CYCLE AKHIR CHAPTER',
          stampText: 'CHARRETTE',
          stampColorClass: 'text-amber-800 border-amber-800 bg-amber-50',
          borderColorClass: 'border-amber-600',
          accentBgClass: 'bg-amber-100',
          icon: <Compass size={28} className="text-amber-800" />,
          narrativeText: isZh
            ? '工作室铃声大作！大门已从外部锁死。A0 硫酸纸、丁字尺和模型胶水将与困意彻夜鏖战至黎明！'
            : isJa
            ? 'ベルが鳴り響きスタジオの扉は外から施錠されました！A0トレーシングペーパー、T定規、模型用ボンドとともに、夜明けまで眠気と戦い抜きます。'
            : isEs
            ? '¡Suena la campana del taller! Puertas cerradas por fuera. Papel albanene A0, reglas T y pegamento listos para desafiar el sueño hasta el amanecer.'
            : isEn
            ? 'The studio bell rings! Doors are locked from the outside. A0 tracing paper, T-squares, and mock-up glue battle sleepiness all night until dawn.'
            : 'Lonceng studio berbunyi! Pintu studio dikunci dari luar. Kertas kalkir A0, penggaris T, dan lem maket siap beradu dengan kantuk sepanjang hari hingga fajar menyingsing.',
          vitalityHighlights: [
            { label: isZh ? '无限能量' : isJa ? '無限エネルギー' : isEs ? 'Energía Ilimitada' : isEn ? 'Immortal Energy' : 'Energi Immortal', value: isZh ? '10（费用 0）' : isJa ? '10（消費 0）' : isEs ? '10 (Costo 0)' : isEn ? '10 (0 Cost)' : '10 (Biaya 0)', colorClass: 'text-emerald-700' },
            { label: isZh ? '心情 / 压力' : isJa ? 'やる気 / ストレス' : isEs ? 'Ánimo / Estrés' : isEn ? 'Joy / Stress' : 'Joy / Stres', value: isZh ? '锁定 (1 / 9)' : isJa ? '固定 (1 / 9)' : isEs ? 'Fijados (1 / 9)' : isEn ? 'Locked (1 / 9)' : 'Kunci (1 / 9)', colorClass: 'text-amber-700' },
            { label: isZh ? '起始手牌' : isJa ? '初期手札' : isEs ? 'Cartas en Mano' : isEn ? 'Hand Cards' : 'Kartu Tangan', value: isZh ? '5 张（不再补牌）' : isJa ? '5枚（追加ドロー無）' : isEs ? '5 (Sin Robo)' : isEn ? '5 Cards (No Draw)' : '5 Kartu (No Draw)', colorClass: 'text-purple-700' },
          ],
          rulePoints: isZh
            ? [
                '所有技巧卡牌消耗 0 点能量；工作营期间心情锁定为 1，压力锁定为 9。',
                '宁迪雅在清晨抽取 5 张卡牌（后续阶段不再抽牌，禁止重掷）。',
                '允许休息跳过阶段，且不丢弃手牌。',
                '次日触发整整 1 个周期的宿醉虚脱（能量与心情上限 5，压力下限 5）。',
              ]
            : isJa
            ? [
                '全テクニックカードのエネルギー消費が 0；合宿中はやる気 1、ストレス 9 で固定されます。',
                '朝フェーズに 5 枚ドロー（以降のフェーズでの通常補充・リロールは不可）。',
                '手札を維持したまま休息でフェーズを進めることが可能です。',
                '翌日は 1 サイクル丸ごとスタジオ二日酔い（エネルギー・やる気上限5、ストレス下限5）が発生。',
              ]
            : isEs
            ? [
                'Todas las cartas cuestan 0 de Energía; Ánimo bloqueado en 1 y Estrés en 9 durante el taller.',
                'Nindya roba 5 cartas por la Mañana (sin robos posteriores y sin reroll).',
                'Se permite descansar para pasar la fase sin descartar mano.',
                'Resaca de Taller al día siguiente durante 1 ciclo (Energía y Ánimo máx 5, Estrés mín 5).',
              ]
            : isEn
            ? [
                'All technique cards cost 0 Energy; Joy is locked at 1 and Stress at 9 throughout the charrette.',
                'Nindya draws 5 cards in the Morning (no redraws in later phases, reroll disabled).',
                'Resting is allowed to skip phases without discarding your hand.',
                'Studio Hangover triggers for 1 full cycle the next day (Energy & Joy max 5, Stress min 5).',
              ]
            : [
                'Seluruh kartu teknik berbiaya 0 Energi; Joy terkunci di 1 dan Stres terkunci di 9 sepanjang studio.',
                'Nindya menarik 5 kartu unik di Pagi hari (tanpa draw baru di babak berikutnya dan tanpa reroll).',
                'Aksi istirahat diizinkan untuk melewati babak tanpa membuang kartu tangan.',
                'Studio Hangover berlangsung 1 siklus penuh di hari berikutnya (Energi & Joy maks 5, Stres min 5).',
              ],
          recommendedAction: isZh
            ? '充分利用零消耗能量，在今日全力推进大篇幅建筑模型与图纸进度！'
            : isJa
            ? 'ノーコストの活力を活かし、本日中に建築課題の進捗を一気に押し上げてください！'
            : isEs
            ? '¡Aprovecha la energía infinita para avanzar a fondo en las maquetas y planos hoy!'
            : isEn
            ? 'Harness unlimited energy to push massive progress on architectural studio projects today!'
            : 'Manfaatkan energi tanpa batas untuk memacu progres tugas studio maket sebesar-besarnya hari ini!',
          confirmButtonText: isZh ? '进入工作营绘图台' : isJa ? '製図台へ向かう' : isEs ? 'Entrar al Taller' : isEn ? 'Enter Studio Table' : 'Masuk Meja Studio',
        }

      case 'THE_COURT':
        return {
          memoTitle: run.courtVariant
            ? (isZh ? `传票：终极法庭（THE COURT - ${run.courtVariant.toUpperCase()}）` : isJa ? `召喚状：夜間法廷（THE COURT - ${run.courtVariant.toUpperCase()}）` : isEs ? `CITATORIO: EL TRIBUNAL (${run.courtVariant.toUpperCase()})` : `SUMMONS: THE COURT (${run.courtVariant.toUpperCase()})`)
            : (isZh ? '传票：深夜裁决法庭（THE COURT）' : isJa ? '召喚状：深夜の審判所（THE COURT）' : isEs ? 'CITATORIO: EL TRIBUNAL NOCTURNO' : isEn ? 'SUMMONS: NIGHT TRIBUNAL (THE COURT)' : 'SURAT PANGGILAN: MAHKAMAH MALAM (THE COURT)'),
          subHeader: isZh ? '模拟法庭与学生投机仲裁委员会' : isJa ? '模擬法廷・学生思惑仲裁委員会' : isEs ? 'Tribunal Estudiantil y Comisión de Arbitraje Especulativo' : isEn ? 'Moot Court & Student Speculative Arbitration Bureau' : 'Biro Sidang Peradilan Semu & Arbitrase Spekulasi Mahasiswa',
          badgeText: run.courtVariant
            ? (isZh ? `塔罗变体：${run.courtVariant.toUpperCase()}` : isJa ? `タロット変体：${run.courtVariant.toUpperCase()}` : isEs ? `VARIANTE TAROT: ${run.courtVariant.toUpperCase()}` : `TAROT VARIANT: ${run.courtVariant.toUpperCase()}`)
            : (isZh ? '深夜审判 · 7 大塔罗变体' : isJa ? '深夜裁判 · 7種のタロット' : isEs ? 'JUICIO NOCTURNO · 7 VARIANTES DE TAROT' : isEn ? 'NIGHT TRIBUNAL · 7 TAROT VARIANTS' : 'PENGADILAN MALAM · 7 VARIAN TAROT'),
          stampText: 'THE COURT',
          stampColorClass: 'text-amber-900 border-amber-900 bg-amber-50',
          borderColorClass: 'border-amber-700',
          accentBgClass: 'bg-amber-100',
          icon: <Scale size={28} className="text-amber-900" />,
          narrativeText: isZh
            ? '你对 The Devil Himself 卡牌的赌注已累积至宿命的临界点。神秘审判团宣告开庭，你必须择一而行以裁决整个学期的命运！'
            : isJa
            ? 'The Devil Himself による賭けの代償が宿命の臨界に達しました。謎めいた裁判長団のもと法廷が開かれ、学期の命運を決める1枚の選択を迫られます！'
            : isEs
            ? 'Las apuestas con The Devil Himself alcanzaron el límite del destino. Se abre la sesión nocturna ante un misterioso tribunal. ¡Elige una carta para decidir tu semestre!'
            : isEn
            ? 'Your wagers on The Devil Himself reached the fateful limit. The night tribunal convenes before a cloaked panel of judges. Exactly one card must be chosen to seal your semester!'
            : 'Tumpukan kartu taruhan The Devil Himself telah mencapai ambang takdir. Sidang malam dibuka di hadapan majelis hakim misterius. Satu kartu wajib dipilih untuk menentukan nasib semestermu!',
          vitalityHighlights: [
            { label: isZh ? '可选卡牌' : isJa ? 'カード選択' : isEs ? 'Opciones de Carta' : isEn ? 'Card Choices' : 'Pilihan Kartu', value: isZh ? '5 张恶魔牌' : isJa ? '悪魔牌 5枚' : isEs ? '5 Diablos' : '5 Devil', colorClass: 'text-purple-700' },
            { label: isZh ? '打出消耗' : isJa ? '実行コスト' : isEs ? 'Costo' : isEn ? 'Execution Cost' : 'Biaya Eksekusi', value: isZh ? '0 点能量' : isJa ? '0 エネルギー' : isEs ? '0 Energía' : isEn ? '0 Energy' : '0 Energi', colorClass: 'text-emerald-700' },
            { label: isZh ? '审判判决' : isJa ? '判決結果' : isEs ? 'Veredicto' : isEn ? 'Tribunal Verdict' : 'Hasil Sidang', value: 'Carpe Diem / Judgement', colorClass: 'text-rose-700' },
          ],
          rulePoints: isZh
            ? [
                '手牌将填满 5 张零能量消耗的 The Devil Himself 神秘卡牌。',
                '重掷 [R] 与休息全部禁用；你必须且只能选择并打出其中 1 张。',
                '打出的卡牌将决定是获得 Carpe Diem 祝福（锁定 10 点能量）还是遭受 Judgement 惩罚（0 能量，-70% 惩罚）。',
              ]
            : isJa
            ? [
                '手札はコスト 0 の The Devil Himself カード 5 枚で満たされます。',
                'リロール [R] と休息は施錠され、必ず 1 枚を選んでプレイしなければなりません。',
                '選択結果により強力な Carpe Diem（エネルギー10維持）か悲惨な Judgement（エネルギー0、進捗-70%）が下されます。',
              ]
            : isEs
            ? [
                'Tu mano recibe 5 cartas de The Devil Himself a costo cero (0 de Energía).',
                'Reroll [R] y Descanso bloqueados; debes elegir y jugar exactamente 1 carta.',
                'La carta elegida otorga el beneficio Carpe Diem (10 de Energía fija) o el castigo Judgement (0 Energía, -70% penalización).',
              ]
            : isEn
            ? [
                'Your hand is stacked with 5 free-to-play The Devil Himself cards (0 Energy cost).',
                'Reroll [R] and Resting are locked; you must choose and play exactly 1 card.',
                'The chosen card yields either the glorious Carpe Diem buff (infinite 10 Energy) or the crushing Judgement debuff (0 Energy, -70% penalty).',
              ]
            : [
                'Tanganmu diisi 5 kartu misterius The Devil Himself berbiaya gratis (0 Energi).',
                'Aksi Cari Ide Lain [R] dan Istirahat dikunci rapat; kamu wajib memilih dan memainkan tepat 1 kartu.',
                'Kartu terpilih dapat memicu kondisi positif Carpe Diem (Energi 10 tak terbatas) atau beban pikiran Judgement (Energi 0, penalti -70%).',
              ],
          recommendedAction: isZh
            ? '注意今晚法庭展示的塔罗牌相（The Fool、High Priestess、Death 等），以此权衡你的豪赌风险。'
            : isJa
            ? '今夜のタロット変体（The Fool, High Priestess, Death 等）を注視し、賭けのリスクを慎重に見極めてください。'
            : isEs
            ? 'Presta atención a la variante de Tarot de esta noche (The Fool, High Priestess, Death, etc.) para medir el riesgo de tu apuesta.'
            : isEn
            ? "Pay close attention to tonight's Tarot variant (The Fool, High Priestess, Death, etc.) to calculate the stakes."
            : 'Perhatikan nama varian Tarot sidang malam ini (The Fool, High Priestess, Death, dll.) untuk menakar risiko taruhanmu.',
          confirmButtonText: isZh ? '出庭受审' : isJa ? '法廷へ出頭する' : isEs ? 'Comparecer ante el Tribunal' : isEn ? 'Face the Tribunal' : 'Hadapi Mahkamah Malam',
        }

      case 'AI_CRASH':
      default:
        return {
          memoTitle: isZh ? '故障报告：人工智能灾难性崩溃（AI CRASH）' : isJa ? '障害報告書：AI 破滅的クラッシュ（AI CRASH）' : isEs ? 'REPORTE DE INCIDENTE: COLAPSO CATASTRÓFICO DE IA' : isEn ? 'INCIDENT REPORT: CATASTROPHIC AI CRASH' : 'LAPORAN INSIDEN: CATASTROPHIC AI CRASH',
          subHeader: isZh ? '自主机器人工程与智能计算重点实验室' : isJa ? '自律ロボット工学・知能情報処理実験室' : isEs ? 'Laboratorio de Robótica Autónoma y Cómputo Inteligente' : isEn ? 'Autonomous Robotics & Intelligent Computing Lab' : 'Laboratorium Rekayasa Robotika Otonom & Komputasi Cerdas',
          badgeText: isZh ? '内核恐慌 · 子智能体完全瘫痪' : isJa ? 'カーネルパニック · サブエージェント完全停止' : isEs ? 'KERNEL PANIC · SUB-AGENTE TOTALMENTE CAÍDO' : isEn ? 'KERNEL PANIC · SUB-AGENT TOTAL CRASH' : 'KERNEL PANIC · SUB-AGENT MATI TOTAL',
          stampText: 'SYS_CRASH',
          stampColorClass: 'text-emerald-800 border-emerald-800 bg-emerald-50',
          borderColorClass: 'border-emerald-600',
          accentBgClass: 'bg-emerald-100',
          icon: <Cpu size={28} className="text-emerald-800" />,
          narrativeText: isZh
            ? 'AI 模型的累积漂移超出了宿舍 GPU 显存容限。子智能体服务器彻底宕机并在寄存器中陷入死循环！'
            : isJa
            ? 'AIモデルの蓄積ドリフトがアパートのGPUメモリ許容量を突破。サブエージェントが完全クラッシュし、無限ループに突入しました！'
            : isEs
            ? 'La desviación acumulada del modelo superó la memoria de la GPU del cuarto. ¡El servidor del sub-agente colapsó y cayó en un bucle infinito!'
            : isEn
            ? 'Cumulative AI model drift exceeded the GPU memory limits of your dorm rig. The sub-agent server suffered a catastrophic crash, trapping register memory in an infinite loop!'
            : 'Drift akumulatif model AI melampaui toleransi memori GPU kosan. Server sub-agent mengalami crash total dan menghasilkan infinite loop pada memori register!',
          vitalityHighlights: [
            { label: isZh ? 'AI 自动槽位' : isJa ? 'AI自動進行スロット' : isEs ? 'Ranura IA Autónoma' : isEn ? 'Autonomous AI Slot' : 'Slot AI Otonom', value: isZh ? '故障 / 损毁' : isJa ? 'エラー / 停止' : isEs ? 'ERROR / DAÑADA' : isEn ? 'ERROR / CRASHED' : 'ERROR / RUSAK', colorClass: 'text-rose-700' },
            { label: isZh ? '系统修复方式' : isJa ? 'システム修復' : isEs ? 'Reparación del Sistema' : isEn ? 'System Repair' : 'Reparasi Sistem', value: 'Sudoku 4×4', colorClass: 'text-blue-700' },
            { label: isZh ? '停机维修时间' : isJa ? '所要時間' : isEs ? 'Tiempo de Reparación' : isEn ? 'Downtime' : 'Waktu Reparasi', value: isZh ? '消耗 2 个阶段' : isJa ? '2フェーズ消費' : isEs ? 'Salta 2 Fases' : isEn ? 'Skips 2 Phases' : 'Skip 2 Babak', colorClass: 'text-amber-800' },
          ],
          rulePoints: isZh
            ? [
                '槽位 2 任务的自动推进完全停止，直至调试修复完成。',
                '拉希德必须解开 4×4 逻辑数独终端（填入数字 1–4，提供 3 次调试器提示）。',
                '修复需耗费实验室 2 个学习阶段。期间的课程将被系统计为旷课！',
                '修复完成后，AI 累积漂移值消除 50%–100%。',
              ]
            : isJa
            ? [
                'デバッグ修復が完了するまで、スロット2の自動進捗は完全に凍結されます。',
                'ラシードは 4×4 数独ロジック盤を解く必要があります（1〜4の数字、デバッガヒント3回）。',
                '修復には実験室で2フェーズを費やします。該当時間の講義は自動的に欠席扱いとなります！',
                '修復完了後、蓄積されたAIドリフトが50%〜100%解消されます。'
              ]
            : isEs
            ? [
                'El progreso automático de la Ranura 2 se congela por completo hasta completar la reparación.',
                'Rasheed debe resolver el tablero de lógica Sudoku 4×4 (números 1 al 4, 3 pistas disponibles).',
                'La reparación consume 2 fases en el laboratorio. ¡Las clases en ese horario se contarán como faltas!',
                'Tras la reparación, el drift acumulado de la IA se reduce entre 50% y 100%.'
              ]
            : isEn
            ? [
                'Automated task progress in Slot 2 halts entirely until debug protocol is completed.',
                'Rasheed must solve the 4×4 Sudoku logic grid (numbers 1-4, 3 debugger hints available).',
                'Repair takes 2 study phases in the lab. Any lecture during those hours is logged as Skipped!',
                'Upon repair, accumulated AI drift drops by 50%–100%.',
              ]
            : [
                'Progres otomatis tugas di Slot 2 terhenti total hingga prosedur reparasi diselesaikan.',
                'Rasheed wajib memecahkan papan logika Sudoku 4×4 (angka 1 s.d. 4, tersedia 3x bantuan debugger).',
                'Reparasi memakan waktu 2 babak belajar di lab. Jadwal kuliah di jam tersebut otomatis dihitung Bolos!',
                'Pasca-reparasi, akumulasi drift AI berkurang 50%–100%.',
              ],
          recommendedAction: isZh
            ? '启动 4×4 数独终端，填入 1–4 逻辑数字，紧急关头可使用调试器提示。'
            : isJa
            ? '4×4数独ターミナルを起動し、1〜4の数字を埋め、困った際はデバッガヒントを活用してください。'
            : isEs
            ? 'Abre la terminal de Sudoku 4×4, completa los dígitos del 1 al 4 y usa pistas de depuración si te trabas.'
            : isEn
            ? 'Launch the 4×4 Sudoku terminal, fill in digits 1–4, and call upon debugger hints if stuck.'
            : 'Buka terminal Sudoku 4×4, lengkapi angka logika 1–4, dan gunakan bantuan debugger jika terdesak.',
          confirmButtonText: isZh ? '开启修复协议' : isJa ? '修復プロトコルを開始' : isEs ? 'Iniciar Protocolo de Reparación' : isEn ? 'Launch Repair Protocol' : 'Buka Protokol Reparasi',
        }
    }
  }, [effectiveNotice, locale, run.courtVariant])

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <ModalBackdrop zIndex="z-[140]" onClose={onClose}>
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="relative w-full max-w-2xl select-none pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Main Flat Paper Memo Sheet */}
          <div
            className={`w-full bg-[#FAF6EE] border-4 ${config.borderColorClass} rounded-2xl shadow-2xl p-6 sm:p-7 flex flex-col gap-5 relative overflow-hidden`}
          >
            {/* Top Official Memo Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-[#D4C3A3] relative">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-14 h-14 rounded-xl ${config.accentBgClass} border-2 border-[#D4C3A3] flex items-center justify-center shrink-0 shadow-xs`}
                >
                  {config.icon}
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#EADBCE] border border-[#CBB59D] text-[#3D2614]">
                      {config.badgeText}
                    </span>
                    <span className="text-xs text-[#7A583A] font-bold">
                      {locale === 'zh' ? `第 ${run.cycle} 天` : locale === 'ja' ? `第 ${run.cycle} 日` : locale === 'es-MX' ? `Ciclo ${run.cycle}` : (locale === 'en' || locale === 'en-slang') ? `Cycle ${run.cycle}` : `Cycle ${run.cycle}`} · {
                        run.characterId === 'CHR-09' && (run.isTheCourt || run.courtCards)
                          ? (run.courtVariant?.replace(/_/g, ' ') ?? 'The Court')
                          : run.characterId === 'CHR-08' && run.isCodeBlue
                          ? 'Code Blue'
                          : run.characterId === 'CHR-11' && run.isStudioCharrette
                          ? 'Studio Charrette'
                          : run.phase
                      }
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-[#3D2614] tracking-wide mt-0.5 uppercase">
                    {config.memoTitle}
                  </h2>
                  <span className="text-xs font-bold text-[#7A583A] mt-0.5">
                    {config.subHeader}
                  </span>
                </div>
              </div>

              {/* Dynamic Vintage Ink Stamp */}
              <div
                className={`hidden sm:flex px-3 py-1.5 border-2 border-dashed rounded-lg font-black text-xs tracking-widest uppercase rotate-6 shadow-xs shrink-0 ${config.stampColorClass}`}
              >
                {config.stampText}
              </div>
            </div>

            {/* Narrative / Context Letterbox */}
            <div className="p-3.5 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] text-xs sm:text-sm font-semibold text-[#5C3D24] leading-relaxed italic">
              "{config.narrativeText}"
            </div>

            {/* Vitality Locks & Stat Clamps Row */}
            <div className="grid grid-cols-3 gap-2.5">
              {config.vitalityHighlights.map((v, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#D4C3A3] flex flex-col items-center justify-center text-center shadow-xs"
                >
                  <span className="text-xs font-bold text-[#7A583A] uppercase tracking-wider">
                    {v.label}
                  </span>
                  <span className={`text-base sm:text-lg font-black ${v.colorClass} mt-0.5`}>
                    {v.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Operational Rules Memorandum */}
            <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#D4C3A3] space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-[#3D2614] flex items-center gap-1.5 pb-1 border-b border-[#D4C3A3]/50">
                <ShieldAlert size={14} className="text-[#B45309]" />
                {locale === 'zh' ? '机制规则与系统限制：' : locale === 'ja' ? 'システム制限・メカニクス規定：' : locale === 'es-MX' ? 'Reglas de Mecánicas y Límites del Sistema:' : (locale === 'en' || locale === 'en-slang') ? 'Mechanic Rules & System Limits:' : 'Ketentuan Mekanik & Batasan Sistem:'}
              </span>
              <ul className="space-y-1.5 text-xs text-[#5C3D24] font-medium">
                {config.rulePoints.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B45309] mt-1.5 shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Survival Directive Note */}
            <div className="p-3 rounded-xl bg-[#F4EBE1] border border-[#CBB59D] flex items-center gap-2.5 text-xs font-bold text-[#3D2614]">
              <Sparkles size={16} className="text-[#B45309] shrink-0" />
              <span>
                <strong className="text-[#5C3D24]">
                  {locale === 'zh' ? '行动指南：' : locale === 'ja' ? '行動指針：' : locale === 'es-MX' ? 'Directriz de Acción:' : (locale === 'en' || locale === 'en-slang') ? 'Action Directive:' : 'Petunjuk Tindakan:'}
                </strong>{' '}
                {config.recommendedAction}
              </span>
            </div>

            {/* Action Confirmation Button */}
            <div className="pt-2 flex justify-end">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onClose}
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] text-xs sm:text-sm font-black tracking-wider uppercase flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors flat-sheen"
              >
                <Check size={16} className="stroke-[3]" />
                <span>{config.confirmButtonText}</span>
                <span className="text-xs font-bold text-[#FAF6EE]/70 bg-[#241711] px-1.5 py-0.5 rounded border border-[#FAF6EE]/20 ml-1">
                  [ESC / ENTER]
                </span>
              </motion.button>
            </div>
          </div>
        </motion.div>
      </ModalBackdrop>
    </AnimatePresence>
  )
}
