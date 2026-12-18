// src/engine/campusEvent.ts - Pure engine for Campus Events EVT_01 to EVT_12 v2.0
import eventJson from '../data/event_kampus.json'
import type {
  CampusEventChoice,
  CampusEventData,
  ConditionState,
  EventId,
  EventTargetScope,
  Phase,
  PlayerStats,
  TaskId,
  TaskRunState,
  TaskScale,
} from '../data/types'
import { clampStat, getChapter } from './formula'
import { t, type LocaleId } from './i18n'
import { getEventConditionDisplay } from '../data/eventConditionTranslations'

export type EventModifierRule = {
  understandingDelta?: number
  morningUnderstandingDelta?: number
  progressDelta?: number
  progressScales?: TaskScale[]
  targetProgressPct?: number
  energyDelta?: number
  energyRefundOnCost?: number
  energyRefundScales?: TaskScale[]
  joyDelta?: number
  stressDelta?: number
  stressGainMult?: number
  lockJoyIncrease?: boolean
  nightStudyPenalty?: boolean
  restJoyDelta?: number
  restStressDelta?: number
}

export const EVENT_CONDITION_MODIFIERS: Record<string, EventModifierRule> = {
  evt_shortcut_master: { energyRefundOnCost: 1, understandingDelta: -4 },
  evt_pemahaman_dangkal: { understandingDelta: -2 },
  evt_fondasi_teori_kuat: { understandingDelta: 2 },
  evt_adrenalin_lembur: { progressDelta: 5, progressScales: ['Besar'], energyDelta: -1 },
  evt_kebugaran_prima: { energyRefundOnCost: 1, stressDelta: -1 },
  evt_apresiasi_dosen: { understandingDelta: 2 },
  evt_fokus_tunggal: { progressDelta: 4, progressScales: ['Besar', 'Tugas Akhir'] },
  evt_referensi_lengkap: { understandingDelta: 2 },
  evt_dompet_aman_mindful: { restJoyDelta: 1 },
  evt_mood_booster: { joyDelta: 1, energyDelta: -1 },
  evt_konsentrasi_penuh: { understandingDelta: 2 },
  evt_solo_carry: { progressDelta: 3, progressScales: ['Besar'], energyDelta: -1 },
  evt_integritas_kelompok: { energyRefundOnCost: 1 },
  evt_drama_kelompok: { joyDelta: -1, energyRefundOnCost: 1 },
  evt_recharge_sosial: { stressGainMult: 0.7, morningUnderstandingDelta: -2 },
  evt_fokus_ulet: { understandingDelta: 2, joyDelta: -1 },
  evt_fomo_tongkrongan: { joyDelta: -1, energyRefundOnCost: 1, energyRefundScales: ['Kecil'] },
  evt_teknisi_mandiri: { understandingDelta: 2 },
  evt_fasilitas_lab_kampus: { progressDelta: 2, progressScales: ['Besar', 'Sedang'] },
  evt_masa_pemulihan: { restJoyDelta: 2, restStressDelta: -2, nightStudyPenalty: true },
  evt_adrenalin_tempur: { energyDelta: -1, understandingDelta: 2 },
  evt_tubuh_ringkih: { energyDelta: -1, lockJoyIncrease: true },
  evt_uang_saku_tebal: { restJoyDelta: 2 },
  evt_kompak_bareng_tim: { energyRefundOnCost: 1, energyRefundScales: ['Besar'] },
  evt_data_cepat_saji: { progressDelta: 2, progressScales: ['Tugas Akhir'], stressDelta: 1 },
  evt_riset_empiris_solid: { understandingDelta: 3, progressScales: ['Tugas Akhir'] },
  evt_pengalaman_industri: { stressDelta: -1, energyDelta: -1 },
  evt_fokus_kelulusan: { progressDelta: 3, progressScales: ['Tugas Akhir'] },
  evt_beasiswa_terdaftar: {},
  evt_disegani: { understandingDelta: 1 },
}

export type EventConditionDisplayInfo = {
  title: string
  desc: string
  type: 'BUFF' | 'DEBUFF' | 'SPECIAL'
}

export const EVENT_CONDITION_DISPLAY: Record<string, EventConditionDisplayInfo> = {
  evt_shortcut_master: {
    title: 'Shortcut Master',
    desc: 'Jalan pintas AI: Kartu belajar lebih hemat 1 Energi, tetapi perolehan Poin Pemahaman berkurang -4 poin karena kurang mendalami materi.',
    type: 'SPECIAL',
  },
  evt_pemahaman_dangkal: {
    title: 'Pemahaman Dangkal',
    desc: 'Konsep materi belum matang: Perolehan Poin Pemahaman dari setiap kartu belajar berkurang -2 poin.',
    type: 'DEBUFF',
  },
  evt_fondasi_teori_kuat: {
    title: 'Fondasi Teori Kuat',
    desc: 'Konsep dasar dikuasai matang: Setiap kartu belajar yang menambah pemahaman memberi bonus ekstra +2 Poin Pemahaman.',
    type: 'BUFF',
  },
  evt_adrenalin_lembur: {
    title: 'Adrenalin Lembur',
    desc: 'Sisa pacuan begadang semalam: Pengerjaan Tugas Besar mendapat bonus +5 Progres, tetapi menguras ekstra 1 Energi karena tubuh lelah.',
    type: 'SPECIAL',
  },
  evt_kebugaran_prima: {
    title: 'Kebugaran Prima',
    desc: 'Tubuh bugar dan pikiran jernih sehabis tidur cukup: Kartu belajar lebih hemat 1 Energi dan kenaikan Stres berkurang 1 poin.',
    type: 'BUFF',
  },
  evt_apresiasi_dosen: {
    title: 'Apresiasi Dosen',
    desc: 'Dipercaya dosen pengampu: Setiap kartu belajar yang menambah pemahaman memberi bonus ekstra +2 Poin Pemahaman.',
    type: 'BUFF',
  },
  evt_fokus_tunggal: {
    title: 'Fokus Tunggal',
    desc: 'Fokus penuh tanpa cabang pikiran: Pengerjaan Tugas Besar dan Tugas Akhir (Skripsi) mendapat bonus +4 Progres per kartu.',
    type: 'BUFF',
  },
  evt_referensi_lengkap: {
    title: 'Referensi Lengkap',
    desc: 'Pegangan buku rujukan lengkap di meja: Setiap kartu belajar yang menambah pemahaman memberi bonus ekstra +2 Poin Pemahaman.',
    type: 'BUFF',
  },
  evt_dompet_aman_mindful: {
    title: 'Dompet Aman & Mindful',
    desc: 'Keuangan kos aman terkendali: Setiap kali mengambil Istirahat Sejenak, kamu mendapat tambahan pemulihan +1 Joy.',
    type: 'BUFF',
  },
  evt_mood_booster: {
    title: 'Mood Booster',
    desc: 'Suasana hati seru sehabis nongkrong: Setiap kartu belajar memberi +1 Joy, tetapi menguras ekstra 1 Energi karena lelah bersosialisasi.',
    type: 'SPECIAL',
  },
  evt_konsentrasi_penuh: {
    title: 'Konsentrasi Penuh',
    desc: 'Suasana kamar kos tenang dan hening: Setiap kartu belajar yang menambah pemahaman memberi bonus ekstra +2 Poin Pemahaman.',
    type: 'BUFF',
  },
  evt_solo_carry: {
    title: 'Solo Carry',
    desc: 'Menggendong tugas kelompok sendirian: Pengerjaan Tugas Besar mendapat bonus +3 Progres, tetapi menguras ekstra 1 Energi per kartu.',
    type: 'SPECIAL',
  },
  evt_integritas_kelompok: {
    title: 'Integritas Kelompok',
    desc: 'Pembagian beban tugas sudah adil sesuai porsi: Kartu belajar yang membutuhkan energi menjadi lebih hemat 1 Energi.',
    type: 'BUFF',
  },
  evt_drama_kelompok: {
    title: 'Drama Kelompok',
    desc: 'Suasana kelompok canggung: Kartu belajar hemat 1 Energi, tetapi mengurangi 1 Joy setiap beraktivitas.',
    type: 'SPECIAL',
  },
  evt_recharge_sosial: {
    title: 'Recharge Sosial',
    desc: 'Pikiran segar sehabis kumpul bareng teman: Kenaikan Stres berkurang 30%, tetapi di babak Pagi perolehan Poin Pemahaman berkurang -2 poin.',
    type: 'SPECIAL',
  },
  evt_fokus_ulet: {
    title: 'Fokus Ulet',
    desc: 'Tekun belajar di kamar meski menahan bosan: Perolehan Poin Pemahaman bertambah +2 poin, tetapi Joy berkurang 1 poin saat belajar.',
    type: 'SPECIAL',
  },
  evt_fomo_tongkrongan: {
    title: 'FOMO Tongkrongan',
    desc: 'Pikiran terdistraksi keseruan teman: Pengerjaan Tugas Kecil hemat 1 Energi, tetapi mengurangi 1 Joy.',
    type: 'SPECIAL',
  },
  evt_teknisi_mandiri: {
    title: 'Teknisi Mandiri',
    desc: 'Terbiasa mengatasi kendala teknis sendiri: Setiap kartu belajar yang menambah pemahaman memberi bonus ekstra +2 Poin Pemahaman.',
    type: 'BUFF',
  },
  evt_fasilitas_lab_kampus: {
    title: 'Fasilitas Lab Kampus',
    desc: 'Nugas pakai komputer lab kampus yang stabil: Pengerjaan Tugas Sedang dan Tugas Besar mendapat bonus +2 Progres per kartu.',
    type: 'BUFF',
  },
  evt_masa_pemulihan: {
    title: 'Masa Pemulihan',
    desc: 'Tubuh sedang pemulihan sehabis sakit: Istirahat Sejenak memberi bonus +2 Joy & meredakan -2 Stres ekstra, tetapi belajar di babak Malam hanya menghasilkan 50% Progres & Pemahaman.',
    type: 'SPECIAL',
  },
  evt_adrenalin_tempur: {
    title: 'Adrenalin Tempur',
    desc: 'Memaksakan kuliah saat kurang enak badan: Perolehan Poin Pemahaman bertambah +2 poin, tetapi setiap aksi belajar menguras ekstra 1 Energi.',
    type: 'SPECIAL',
  },
  evt_tubuh_ringkih: {
    title: 'Tubuh Ringkih',
    desc: 'Fisik masih lemas: Aksi belajar menguras ekstra 1 Energi dan semangat (Joy) tidak bisa bertambah sementara waktu.',
    type: 'DEBUFF',
  },
  evt_uang_saku_tebal: {
    title: 'Uang Saku Tebal',
    desc: 'Dompet tebal sehabis lembur kerja paruh waktu: Setiap aksi Istirahat Sejenak memberi bonus tambahan +2 Joy.',
    type: 'BUFF',
  },
  evt_kompak_bareng_tim: {
    title: 'Kompak Bareng Tim',
    desc: 'Kerja kelompok kompak dan rapi: Kartu belajar untuk mengerjakan Tugas Besar menjadi lebih hemat 1 Energi.',
    type: 'BUFF',
  },
  evt_data_cepat_saji: {
    title: 'Data Cepat Saji',
    desc: 'Kuesioner skripsi cepat terkumpul lewat undian hadiah: Pengerjaan Tugas Akhir (Skripsi) mendapat bonus +2 Progres, tetapi menambah +1 Stres karena data rawan bias.',
    type: 'SPECIAL',
  },
  evt_riset_empiris_solid: {
    title: 'Riset Empiris Solid',
    desc: 'Data lapangan skripsi sangat kuat dan valid: Setiap aksi belajar pada Tugas Akhir (Skripsi) memberi bonus ekstra +3 Poin Pemahaman.',
    type: 'BUFF',
  },
  evt_pengalaman_industri: {
    title: 'Pengalaman Industri',
    desc: 'Mental terlatih di tempat magang: Kenaikan Stres berkurang 1 poin saat belajar, tetapi menguras ekstra 1 Energi (batas Energi harian maks 9) karena membagi waktu dengan magang.',
    type: 'SPECIAL',
  },
  evt_fokus_kelulusan: {
    title: 'Fokus Kelulusan',
    desc: 'Fokus penuh mengejar wisuda tepat waktu: Setiap aksi pengerjaan Tugas Akhir (Skripsi) mendapat bonus tambahan +3 Progres.',
    type: 'BUFF',
  },
  evt_beasiswa_terdaftar: {
    title: 'Beasiswa Terdaftar',
    desc: 'Harapan lolos beasiswa menenangkan pikiran: Di setiap pergantian hari selama 2 hari ke depan, Stres otomatis berkurang -1.',
    type: 'BUFF',
  },
  evt_disegani: {
    title: 'Disegani',
    desc: 'Keberanian bersikap membuatmu disegani tim: Setiap aksi belajar selama 2 babak mendapat tambahan +1 Poin Pemahaman.',
    type: 'BUFF',
  },
}

export { getEventConditionDisplay }

export const applyEventTechniqueModifiers = (
  conditions: ConditionState[] | undefined,
  phase: Phase,
  targetTask: TaskRunState | undefined,
  baseStats: PlayerStats,
  current: { progressGain: number; extraUnderstanding: number; energyCost: number; nextJoy: number; nextStress: number }
) => {
  const out = { ...current }
  for (const cond of conditions ?? []) {
    const rule = EVENT_CONDITION_MODIFIERS[cond.key]
    if (!rule) continue
    const scaleMatch = (scales?: TaskScale[]) => !scales || (!!targetTask && scales.includes(targetTask.scale))
    const isScaleMatched = scaleMatch(rule.progressScales)
    if (rule.understandingDelta) {
      if (rule.understandingDelta < 0 && out.extraUnderstanding > 0) {
        out.extraUnderstanding = Math.max(0, out.extraUnderstanding + rule.understandingDelta)
      } else if (rule.understandingDelta > 0 && out.extraUnderstanding > 0) {
        out.extraUnderstanding += rule.understandingDelta
      }
    }
    if (rule.morningUnderstandingDelta && phase === 'Pagi' && out.extraUnderstanding > 0) {
      out.extraUnderstanding = Math.max(0, out.extraUnderstanding + rule.morningUnderstandingDelta)
    }
    if (rule.progressDelta && isScaleMatched && out.progressGain > 0) {
      out.progressGain = Math.max(0, out.progressGain + rule.progressDelta)
    }
    if (rule.targetProgressPct && isScaleMatched && out.progressGain > 0) {
      out.progressGain += Math.max(1, Math.round((targetTask?.targetProgress ?? 100) * rule.targetProgressPct))
    }
    if (rule.nightStudyPenalty && phase === 'Malam') {
      out.progressGain = Math.round(out.progressGain * 0.5)
      if (out.extraUnderstanding > 0) out.extraUnderstanding = Math.round(out.extraUnderstanding * 0.5)
    }
    if (rule.energyDelta && isScaleMatched && (out.energyCost < 0 || out.progressGain > 0 || out.extraUnderstanding > 0)) {
      out.energyCost += rule.energyDelta
    }
    if (rule.energyRefundOnCost && out.energyCost < 0 && scaleMatch(rule.energyRefundScales)) {
      out.energyCost = Math.min(0, out.energyCost + rule.energyRefundOnCost)
    }
    if (rule.joyDelta) out.nextJoy = clampStat(out.nextJoy + rule.joyDelta)
    if (rule.stressDelta && isScaleMatched) out.nextStress = clampStat(out.nextStress + rule.stressDelta)
    if (rule.stressGainMult && out.nextStress > baseStats.stress) {
      const gain = out.nextStress - baseStats.stress
      out.nextStress = clampStat(baseStats.stress + Math.floor(gain * rule.stressGainMult))
    }
    if (rule.lockJoyIncrease && out.nextJoy > baseStats.joy) {
      out.nextJoy = baseStats.joy
    }
  }
  return out
}

export const applyEventRestModifiers = (
  conditions: ConditionState[] | undefined,
  current: { deltaJoy: number; deltaStress: number }
) => {
  let { deltaJoy, deltaStress } = current
  for (const cond of conditions ?? []) {
    const rule = EVENT_CONDITION_MODIFIERS[cond.key]
    if (!rule) continue
    if (rule.restJoyDelta) deltaJoy += rule.restJoyDelta
    if (rule.restStressDelta) deltaStress += rule.restStressDelta
  }
  return { deltaJoy, deltaStress }
}

export const getCampusEventData = (id: EventId): CampusEventData | undefined => {
  return (eventJson as CampusEventData[]).find((e) => e.id === id)
}

export const isChapterEligible = (chapterText: string, currentChapter: number): boolean => {
  const matchRange = chapterText.match(/(\d+)\s*-\s*(\d+)/)
  if (matchRange) {
    const minCh = parseInt(matchRange[1], 10)
    const maxCh = parseInt(matchRange[2], 10)
    return currentChapter >= minCh && currentChapter <= maxCh
  }
  const matchSingle = chapterText.match(/(\d+)/)
  if (matchSingle) {
    const ch = parseInt(matchSingle[1], 10)
    return currentChapter === ch
  }
  return true
}

export const isPhaseEligible = (waktuPemicu: string, phase: Phase): boolean => {
  if (waktuPemicu === 'Bebas') return true
  const tokens = waktuPemicu.split(/[/,]/).map((s) => s.trim())
  return tokens.includes(phase)
}

export const rollCampusEvent = (
  cycle: number,
  phase: Phase,
  rng: () => number
): EventId | null => {
  const chapter = getChapter(cycle)
  // Base chance per chapter dari Mekanik_Game I37:K42 (Ch 1 = 5%, Ch 2 = 7%, Ch 3 = 9%, Ch 4 = 11%)
  const chances = [0.05, 0.07, 0.09, 0.11]
  const chance = chances[chapter - 1] ?? 0.05

  if (rng() >= chance) return null

  const eligible = (eventJson as CampusEventData[]).filter((e) => {
    return isChapterEligible(e.chapter, chapter) && isPhaseEligible(e.waktuPemicu, phase)
  })

  if (eligible.length === 0) return null
  const idx = Math.floor(rng() * eligible.length)
  return eligible[idx].id
}

export const resolveEventTargetTask = (
  tasks: TaskRunState[],
  selectedTaskId: TaskId | null,
  scope?: EventTargetScope
): TaskRunState | null => {
  if (!scope || scope === 'Tidak Ada') return null

  const activeTasks = tasks.filter((t) => t.status === 'ACTIVE')
  if (activeTasks.length === 0) return null

  const selected = activeTasks.find((t) => t.id === selectedTaskId)

  switch (scope) {
    case 'Khusus Tugas Besar':
      if (selected && selected.scale === 'Besar') return selected
      return activeTasks.find((t) => t.scale === 'Besar') ?? null

    case 'Khusus Tugas Sedang':
      if (selected && selected.scale === 'Sedang') return selected
      return activeTasks.find((t) => t.scale === 'Sedang') ?? null

    case 'Khusus Tugas Kecil':
      if (selected && selected.scale === 'Kecil') return selected
      return activeTasks.find((t) => t.scale === 'Kecil') ?? null

    case 'Eksklusif Skripsi / TA':
      return activeTasks.find((t) => t.scale === 'Tugas Akhir') ?? null

    case 'Khusus Tugas Besar & Sedang':
      if (selected && (selected.scale === 'Besar' || selected.scale === 'Sedang')) return selected
      return activeTasks.find((t) => t.scale === 'Besar') ?? activeTasks.find((t) => t.scale === 'Sedang') ?? null

    case 'Khusus Tugas Kecil & Sedang':
      if (selected && (selected.scale === 'Kecil' || selected.scale === 'Sedang')) return selected
      return activeTasks.find((t) => t.scale === 'Kecil') ?? activeTasks.find((t) => t.scale === 'Sedang') ?? null

    case 'Khusus Tugas Besar & Tugas Akhir':
      if (selected && (selected.scale === 'Tugas Akhir' || selected.scale === 'Besar')) return selected
      return activeTasks.find((t) => t.scale === 'Tugas Akhir') ?? activeTasks.find((t) => t.scale === 'Besar') ?? null

    case 'Acak (Semua Tugas Aktif)':
    default:
      return selected ?? activeTasks[0] ?? null
  }
}

export const parseSpecialStatus = (statusStr?: string, currentCycle?: number): ConditionState | null => {
  if (!statusStr || statusStr === 'Tidak Ada') return null
  const nameMatch = statusStr.match(/"([^"]+)"/)
  const name = nameMatch ? nameMatch[1] : statusStr.split(':')[0].trim()
  const key = `evt_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`

  let durationTurns = 4
  const babakMatch = statusStr.match(/(\d+)\s*Babak/i)
  const hariMatch = statusStr.match(/(\d+)\s*Hari/i)
  if (babakMatch) {
    durationTurns = parseInt(babakMatch[1], 10)
  } else if (hariMatch) {
    durationTurns = parseInt(hariMatch[1], 10) * 4
  } else if (statusStr.includes('Hingga Akhir Chapter') && currentCycle) {
    const cycleInChapter = ((currentCycle - 1) % 4) + 1
    const remainingCycles = 4 - cycleInChapter + 1
    durationTurns = remainingCycles * 4
  }

  return { key, name, durationTurns }
}

export type CampusEventFeedbackBadge = {
  text: string
  type: 'gain' | 'loss' | 'stress' | 'progress' | 'info'
}

export type CampusEventChoiceFeedback = {
  items: CampusEventFeedbackBadge[]
  activeEffectName: string | null
  interludeText: string
}

export const getCampusEventFeedback = (
  choice: CampusEventChoice,
  run: { cycle: number; activeConditions?: ConditionState[] },
  locale: LocaleId = 'id'
): CampusEventChoiceFeedback => {
  const items: CampusEventFeedbackBadge[] = []
  const hasFlowState = (run.activeConditions ?? []).some((c) => c.key === 'buff_flow_state')
  const hasWoop = (run.activeConditions ?? []).some((c) => c.key === 'buff_woop')

  // 1. Progres Pengerjaan
  if (choice.progress > 0) {
    items.push({ text: `+${choice.progress} ${t('common.progress', undefined, locale)}`, type: 'progress' })
  }

  // 2. Pemahaman
  if (choice.understanding > 0) {
    items.push({ text: `+${choice.understanding} ${t('common.understanding', undefined, locale)}`, type: 'gain' })
  } else if (choice.understanding < 0) {
    items.push({ text: `${choice.understanding} ${t('common.understanding', undefined, locale)}`, type: 'loss' })
  }

  // 3. Energi
  if (choice.energy > 0) {
    items.push({ text: `+${choice.energy} ${t('common.energy', undefined, locale)}`, type: 'gain' })
  } else if (choice.energy < 0) {
    items.push({ text: `${choice.energy} ${t('common.energy', undefined, locale)}`, type: 'loss' })
  }

  // 4. Joy
  if (choice.joy > 0) {
    items.push({ text: `+${choice.joy} ${t('common.joy', undefined, locale)}`, type: 'gain' })
  } else if (choice.joy < 0) {
    items.push({ text: `${choice.joy} ${t('common.joy', undefined, locale)}`, type: 'loss' })
  }

  // 5. Stres (Memperhitungkan Flow State & W.O.O.P.)
  if (hasFlowState && choice.stress > 0) {
    items.push({ text: t('campusEvent.flowStateZeroStress', undefined, locale), type: 'gain' })
  } else if (hasWoop && choice.stress > 1) {
    items.push({ text: t('campusEvent.woopBlockedStress', undefined, locale), type: 'stress' })
  } else if (choice.stress > 0) {
    items.push({ text: `+${choice.stress} ${t('common.stress', undefined, locale)}`, type: 'stress' })
  } else if (choice.stress < 0) {
    items.push({ text: `${choice.stress} ${t('common.stress', undefined, locale)}`, type: 'gain' })
  }

  // 6. Efek Status Khusus
  const cond = parseSpecialStatus(choice.specialStatus, run.cycle)
  let activeEffectName: string | null = null
  if (cond) {
    const condDisplay = getEventConditionDisplay(cond.key, locale)
    const effectName = condDisplay?.title ?? cond.name
    activeEffectName = effectName
    items.push({
      text: t('campusEvent.effectActiveBadge', { effect: effectName }, locale),
      type: 'gain',
    })
  } else if (hasFlowState && choice.stress > 0) {
    activeEffectName = 'Flow State'
    items.push({
      text: t('campusEvent.effectActiveBadge', { effect: 'Flow State' }, locale),
      type: 'gain',
    })
  }

  const choiceTitle = choice.label || choice.text || t('campusEvent.defaultChoiceTitle', undefined, locale)
  const interludeText = activeEffectName
    ? t('campusEvent.toastTakenWithEffect', { choice: choiceTitle, effect: activeEffectName }, locale)
    : t('campusEvent.toastTaken', { choice: choiceTitle }, locale)

  return { items, activeEffectName, interludeText }
}


