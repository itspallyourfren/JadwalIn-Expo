// src/engine/expoAdvisor.ts — Pure contextual "What Should I Do?" evaluator for Expo Help (?) button
import type { LocaleId } from '../data/locales/types'
import type { ActiveRunState, TechniqueData, TechniqueId } from '../data/types'
import { isFallacyCard } from '../data/fallacyCards'
import teknikJson from '../data/teknik.json'
import { calcEffectiveCardStats } from './techniqueStats'
import { localizeTask } from './i18n'

export type ExpoAdviceUrgency = 'normal' | 'warning' | 'ready' | 'action'

export type ExpoAdviceResult = {
  id: string
  urgency: ExpoAdviceUrgency
  pose: 'ngomong' | 'hmm' | 'thumb' | 'celebrate'
  badge: string
  title: string
  message: string
  recommendedCards: Array<{ id: TechniqueId; name: string }>
}

const ALL_TECHNIQUES = teknikJson as TechniqueData[]

const isCardPlayableInPhase = (card: TechniqueData, phase: ActiveRunState['phase']): boolean =>
  card.timeRequirement === 'Bebas' || card.timeRequirement === phase

export const evaluateExpoAdvice = (
  run: ActiveRunState,
  locale: LocaleId = 'id'
): ExpoAdviceResult => {
  const isEn = locale === 'en'
  const pinnedIds = run.pinnedTaskIds ?? []
  const activeTasks = run.activeTasks.filter((t) => t.status === 'ACTIVE')
  const pinnedActiveTasks = activeTasks.filter((t) => pinnedIds.includes(t.id))
  const targetTask =
    pinnedActiveTasks.find((t) => t.id === run.selectedTaskId) ??
    pinnedActiveTasks[0] ??
    activeTasks[0]

  const playableCards = run.hand
    .filter((id) => !isFallacyCard(id))
    .map((id) => ALL_TECHNIQUES.find((c) => c.id === id))
    .filter((c): c is TechniqueData => Boolean(c))
    .filter((c) => isCardPlayableInPhase(c, run.phase))
    .map((c) => ({
      card: c,
      eff: calcEffectiveCardStats(c, run, targetTask?.id ?? null),
    }))

  const affordableCards = playableCards.filter(({ eff }) => run.stats.energy + eff.energy >= 0)
  const hasFallacy = run.hand.some((id) => isFallacyCard(id))

  // 1. Modal-level guidance first
  if (run.pendingTaskArrival) {
    const loc = localizeTask(run.pendingTaskArrival, locale)
    return {
      id: 'modal-task-arrival',
      urgency: 'action',
      pose: 'ngomong',
      badge: isEn ? 'NEW TASK ARRIVED' : 'TUGAS BARU MASUK',
      title: isEn ? 'Accept Your New Task' : 'Terima Tugas Baru Ini',
      message: isEn
        ? `Task "${loc.title}" just arrived! Click Put on Desk to work on it right away, or save it in your Task Drawer.`
        : `Tugas "${loc.title}" baru saja masuk! Klik Taruh di Meja Belajar biar bisa langsung kamu kerjakan.`,
      recommendedCards: [],
    }
  }

  if (run.expoPendingDraftOptions && run.expoPendingDraftOptions.length > 0) {
    return {
      id: 'modal-draft',
      urgency: 'action',
      pose: 'thumb',
      badge: isEn ? 'NEW TECHNIQUE' : 'IDE BELAJAR BARU',
      title: isEn ? 'Pick 1 Study Card' : 'Pilih 1 Kartu Teknik',
      message: isEn
        ? 'Click one of the 3 cards on the left to inspect its Understanding and Progress stats, then confirm to add it to your hand.'
        : 'Klik salah satu dari 3 kartu di sebelah kiri untuk melihat efek Pemahaman dan Progresnya, lalu konfirmasi.',
      recommendedCards: [],
    }
  }

  if (run.pendingEventId) {
    return {
      id: 'modal-event',
      urgency: 'action',
      pose: 'hmm',
      badge: isEn ? 'CAMPUS EVENT' : 'KEJADIAN KAMPUS',
      title: isEn ? 'Choose Your Response' : 'Pilih Sikapmu',
      message: isEn
        ? 'Compare how each option changes your Energy, Joy, Stress, Understanding, and Progress before picking.'
        : 'Bandingkan efek Energi, Joy, Stres, Pemahaman, dan Progres pada dua pilihan sebelum menentukan keputusan.',
      recommendedCards: [],
    }
  }

  if (run.lastRestResult) {
    return {
      id: 'modal-rest',
      urgency: 'normal',
      pose: 'thumb',
      badge: isEn ? 'REST OUTCOME' : 'HASIL ISTIRAHAT',
      title: isEn ? 'Click Card to Continue' : 'Klik Kartu untuk Lanjut',
      message: isEn
        ? 'Your Energy and Stress just recovered. Click the rest outcome card to move to the next phase.'
        : 'Energi dan Stresmu baru saja dipulihkan. Klik kartu hasil Istirahat untuk lanjut ke babak berikutnya.',
      recommendedCards: [],
    }
  }

  // 2. Ready to turn in (highest gameplay priority!)
  const readyTask = pinnedActiveTasks.find((t) => {
    const u = run.courseUnderstanding[t.course] ?? 0
    return t.progress >= t.targetProgress && u >= t.targetUnderstanding
  })
  if (readyTask) {
    const loc = localizeTask(readyTask, locale)
    return {
      id: 'task-ready',
      urgency: 'ready',
      pose: 'celebrate',
      badge: isEn ? 'READY TO SUBMIT' : 'SIAP DIKUMPULKAN',
      title: isEn ? 'Turn In Your Completed Task!' : 'Tugas Sudah Siap Dikumpulkan!',
      message: isEn
        ? `Both Understanding and Progress for "${loc.title}" are full! Click the green Submit Now button on the task card on the left.`
        : `Pemahaman dan Progres untuk Tugas "${loc.title}" sudah penuh! Klik tombol hijau Kumpulkan Sekarang di kartu tugas sebelah kiri.`,
      recommendedCards: [],
    }
  }

  // 3. Empty desk while tasks wait in drawer
  if (pinnedActiveTasks.length === 0 && activeTasks.length > 0) {
    return {
      id: 'desk-empty',
      urgency: 'warning',
      pose: 'hmm',
      badge: isEn ? 'EMPTY DESK' : 'MEJA KOSONG',
      title: isEn ? 'Pick a Task from the Drawer' : 'Ambil Tugas dari Laci',
      message: isEn
        ? 'You still have active Tasks in the drawer! Click Open Task Drawer on the left and pin one to your desk.'
        : 'Masih ada Tugas aktif di Laci Tugas! Klik Buka Laci Tugas di kiri lalu taruh ke meja belajar.',
      recommendedCards: [],
    }
  }

  // 4. Energy exhausted / cannot afford any card in hand
  if (run.stats.energy <= 1 || (playableCards.length > 0 && affordableCards.length === 0)) {
    return {
      id: 'energy-low',
      urgency: 'warning',
      pose: 'hmm',
      badge: isEn ? 'LOW ENERGY' : 'ENERGI MENIPIS',
      title: isEn ? 'Take a Quick Rest First' : 'Energi Hampir Habis!',
      message: isEn
        ? 'Your Energy is too low to play study cards safely. Click Take a Rest in the bottom-right to recharge Energy and lower Stress.'
        : 'Energimu tidak cukup untuk memainkan kartu belajar! Klik Istirahat Sejenak di kanan bawah untuk memulihkan Energi dan meredam Stres.',
      recommendedCards: [],
    }
  }

  // 5. Critical Stress
  if (run.stats.stress >= 8) {
    const calmCards = affordableCards
      .filter(({ eff }) => eff.stress < 0 || eff.joy > 0)
      .slice(0, 2)
      .map(({ card }) => ({ id: card.id, name: card.name }))
    return {
      id: 'stress-high',
      urgency: 'warning',
      pose: 'hmm',
      badge: isEn ? 'HIGH STRESS' : 'STRES TINGGI',
      title: isEn ? 'Cool Down Your Stress' : 'Redakan Stresmu Dulu',
      message: isEn
        ? 'Your Stress is running high! Take a Quick Rest in the bottom-right or play a low-stress card that boosts Joy.'
        : 'Stresmu sudah tinggi! Ambil Istirahat Sejenak di kanan bawah atau pilih kartu santai yang menambah Joy.',
      recommendedCards: calmCards,
    }
  }

  // 6. Asymmetry A: Understanding full, Progress still low
  if (targetTask) {
    const loc = localizeTask(targetTask, locale)
    const u = run.courseUnderstanding[targetTask.course] ?? 0
    const uFull = u >= targetTask.targetUnderstanding
    const pFull = targetTask.progress >= targetTask.targetProgress

    if (uFull && !pFull) {
      const progCards = [...affordableCards]
        .sort((a, b) => b.eff.progress - a.eff.progress)
        .filter((x) => x.eff.progress > 0)
        .slice(0, 2)
        .map(({ card }) => ({ id: card.id, name: card.name }))

      return {
        id: 'understanding-full-progress-low',
        urgency: 'action',
        pose: 'ngomong',
        badge: isEn ? 'FOCUS ON PROGRESS' : 'BUTUH PROGRES',
        title: isEn ? 'Understanding Full — Push Progress!' : 'Pemahaman Penuh, Kejar Progres!',
        message: isEn
          ? `Understanding for "${loc.title}" is already enough, but Progress is still ${targetTask.progress}/${targetTask.targetProgress}. Play a card with high Progress!`
          : `Pemahaman untuk "${loc.title}" sudah penuh, tapi Progres masih ${targetTask.progress}/${targetTask.targetProgress}. Pilih kartu dengan Progres paling besar!`,
        recommendedCards: progCards,
      }
    }

    // 7. Asymmetry B: Progress full (100%), Understanding still low!
    if (pFull && !uFull) {
      const undCards = [...affordableCards]
        .sort((a, b) => b.eff.understanding - a.eff.understanding)
        .filter((x) => x.eff.understanding > 0)
        .slice(0, 2)
        .map(({ card }) => ({ id: card.id, name: card.name }))

      return {
        id: 'progress-full-understanding-low',
        urgency: 'action',
        pose: 'hmm',
        badge: isEn ? 'NEED UNDERSTANDING' : 'BUTUH PEMAHAMAN',
        title: isEn ? 'Progress Full — Boost Understanding!' : 'Progres Penuh, Kejar Pemahaman!',
        message: isEn
          ? `Progress for "${loc.title}" is already 100%, but Understanding is still ${u}/${targetTask.targetUnderstanding}! Play a card that adds Understanding before you can turn it in.`
          : `Progres untuk "${loc.title}" sudah 100%, tapi Pemahaman masih ${u}/${targetTask.targetUnderstanding}! Mainkan kartu penambah Pemahaman supaya Tugas bisa dikumpulkan.`,
        recommendedCards: undCards,
      }
    }
  }

  // 8. Low Joy warning
  if (run.stats.joy <= 2) {
    const joyCards = affordableCards
      .filter(({ eff }) => eff.joy > 0)
      .slice(0, 2)
      .map(({ card }) => ({ id: card.id, name: card.name }))
    return {
      id: 'joy-low',
      urgency: 'warning',
      pose: 'hmm',
      badge: isEn ? 'LOW JOY' : 'JOY RENDAH',
      title: isEn ? 'Lift Your Mood' : 'Jaga Joy Tetap Aman',
      message: isEn
        ? 'Your Joy is quite low. Taking a Quick Rest or playing a fun card keeps your study pace healthy.'
        : 'Joy kamu sedang rendah. Mengambil Istirahat Sejenak atau kartu penambah Joy bikin belajarmu tetap seimbang.',
      recommendedCards: joyCards,
    }
  }

  // 9. Logical Fallacy card in hand
  if (hasFallacy) {
    const safeCards = affordableCards.slice(0, 2).map(({ card }) => ({ id: card.id, name: card.name }))
    return {
      id: 'fallacy-in-hand',
      urgency: 'warning',
      pose: 'hmm',
      badge: isEn ? 'THINKING TRAP' : 'JEBAKAN PIKIRAN',
      title: isEn ? 'Logical Fallacy in Your Hand!' : 'Ada Jebakan Pikiran di Tangan!',
      message: isEn
        ? 'The red card weakens your study stats this phase and cannot be played. Use Reroll if available, or pick the safest study card!'
        : 'Kartu merah membuat aksi belajarmu terganggu di babak ini. Pakai Cari Ide Lain jika masih ada kuota, atau pilih kartu belajar paling aman!',
      recommendedCards: safeCards,
    }
  }

  // 10. Bhumi Overwhelmed (CHR-07)
  if (run.characterId === 'CHR-07' && run.isOverwhelmed) {
    return {
      id: 'bhumi-overwhelmed',
      urgency: 'warning',
      pose: 'hmm',
      badge: isEn ? 'OVERWHELMED' : 'KELELAHAN MENTAL',
      title: isEn ? 'Bhumi Needs Recovery' : 'Bhumi Sedang Kewalahan',
      message: isEn
        ? 'Pressure piled too high and drained Bhumi’s reserve. Take a Quick Rest to stabilize Energy and Stress.'
        : 'Tekanan menumpuk dan menguras cadangan Energi Bhumi. Ambil Istirahat Sejenak untuk memulihkan ritme.',
      recommendedCards: [],
    }
  }

  // 11. Final day stretch
  if (run.cycle >= 2 && (run.phase === 'Sore' || run.phase === 'Malam')) {
    const bestFinishers = [...affordableCards]
      .sort((a, b) => (b.eff.progress + b.eff.understanding) - (a.eff.progress + a.eff.understanding))
      .slice(0, 2)
      .map(({ card }) => ({ id: card.id, name: card.name }))
    return {
      id: 'final-stretch',
      urgency: 'action',
      pose: 'ngomong',
      badge: isEn ? 'FINAL PHASES' : 'BABAK TERAKHIR',
      title: isEn ? 'Last Day — Finish Your Active Task!' : 'Hari Terakhir — Tuntaskan Tugasmu!',
      message: isEn
        ? 'Day 2 is wrapping up soon. Focus on the Task closest to completion so you can turn it in before Night ends!'
        : 'Hari ke-2 hampir selesai! Fokus selesaikan Tugas yang paling dekat 100% dan kumpulkan sebelum babak Malam berakhir.',
      recommendedCards: bestFinishers,
    }
  }

  // 12. Default steady guidance
  const bestDefault = [...affordableCards]
    .sort((a, b) => (b.eff.progress + b.eff.understanding) - (a.eff.progress + a.eff.understanding))
    .slice(0, 2)
    .map(({ card }) => ({ id: card.id, name: card.name }))

  return {
    id: 'steady-default',
    urgency: 'normal',
    pose: 'thumb',
    badge: isEn ? 'STUDY GUIDE' : 'ARAHAN BELAJAR',
    title: isEn ? 'Pick a Task & Play a Card' : 'Pilih Tugas & Mainkan Kartu',
    message: isEn
      ? 'Select your target Task on the left, click a study card below to grow both Understanding and Progress, then hit Execute!'
      : 'Pastikan Tugas di kiri aktif, pilih kartu belajar di bawah untuk menaikkan Pemahaman dan Progres, lalu klik Kerjakan Tugas!',
    recommendedCards: bestDefault,
  }
}
