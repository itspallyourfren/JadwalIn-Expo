// src/components/ConditionTray.tsx - Clean Vector Icon Active Status Tray with GlassPanel Tooltips
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Zap,
  Flame,
  Sun,
  Moon,
  Clock,
  Snowflake,
  Brain,
  Sparkles,
  AlertTriangle,
  AlertOctagon,
  Bot,
  Scale,
  Crown,
  FlaskConical,
  Music,
  Camera,
  Repeat,
  Tag,
  HeartCrack,
  FileX,
  Drama,
  BookOpen,
  ShieldCheck,
  X,
  type LucideIcon,
} from 'lucide-react';
import { soundManager } from '../components/AudioPlayer';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, type LocaleId } from '../engine/i18n';
import type { ActiveRunState, ConditionState, KarsaSinId } from '../data/types';
import { EVENT_CONDITION_DISPLAY, getEventConditionDisplay } from '../engine/campusEvent';
import {
  getCourtVariantInfo,
  REACTION_DEFINITIONS,
  isDraftingFatigued,
  calcRasheedEasyAiProgress,
  calcNindyaEasyUncollectedBonus,
} from '../engine/expertMechanics';
import { calcSeruniSarasvatiBonus } from '../engine/seruniMechanics';
import { calcSenjaIcebergFlatBonus } from '../engine/senjaMechanics';
import { SENJA_TITLES_META } from '../data/senjaCards';
import { calcKarsaFpCounter } from '../engine/karsaMechanics';
import { KARSA_SINS_META } from '../data/karsaCards';
import { KARSA_MASK_ICONS } from '../data/assetMap';
import { KARSA_FINALE_TURNS, KARSA_FP_THRESHOLD, KARSA_SINS_ORDER } from '../data/constants';
import { ModalBackdrop } from './ModalBackdrop';
import {
  CAMPUS_EVENT_PREFIX,
  CONDITION_TYPE_BADGE_LABELS,
  STATIC_CONDITION_LOCALES,
} from '../data/locales/conditionLocales';
import { getDynamicConditionText } from '../data/locales/dynamicConditionLocales';
import { isFallacyCard } from '../data/fallacyCards';

interface ConditionTrayProps {
  conditions: ConditionState[];
  characterId: string;
  mentalBurden: number;
  stress?: number;
  burnoutStreak?: number;
  joy?: number;
  apathyStreak?: number;
  run?: ActiveRunState;
}

export interface ConditionMeta {
  title: string;
  desc: string;
  type: 'BUFF' | 'DEBUFF' | 'SPECIAL';
  icon: LucideIcon;
  colorClass: string;
  customImageSrc?: string;
  karsaSin?: KarsaSinId;
}

const CONDITION_META: Record<string, ConditionMeta> = {
  theZone: {
    title: 'The Zone',
    desc: 'Fokus puncak & tenang (Joy >= 7, Stres <= 4): Setiap kartu belajar memberi bonus +5 Progres dan hemat 1 Energi selama 2 babak (3 babak untuk Sheva), hilang jika Joy < 7 atau Stres > 4.',
    type: 'BUFF',
    icon: Zap,
    colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
  },
  adrenalineRush: {
    title: 'Adrenaline Rush',
    desc: 'Kebut tenggat di malam hari: Progres pengerjaan tugas meningkat 2x lipat dan bebas kantuk malam ini, tetapi besok Pagi Stres naik +4 dan Energi sisa 1.',
    type: 'BUFF',
    icon: Flame,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  calmNoon: {
    title: 'Calm Noon',
    desc: 'Rehat sore yang menenangkan (-3 Stres): Saat memasuki babak Malam, setiap aksi belajarmu otomatis menyumbang bonus +4 Progres ke 2 tugas aktif secara acak (jeda 1 hari).',
    type: 'BUFF',
    icon: Sun,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  buff_calm_noon: {
    title: 'Calm Noon',
    desc: 'Rehat sore yang menenangkan (-3 Stres): Saat memasuki babak Malam, setiap aksi belajarmu otomatis menyumbang bonus +4 Progres ke 2 tugas aktif secara acak (jeda 1 hari).',
    type: 'BUFF',
    icon: Sun,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  calm_noon_cooldown: {
    title: 'Calm Noon (Masa Jeda)',
    desc: 'Efek Calm Noon sedang beristirahat sementara dan bisa terpicu lagi setelah melewati jeda 1 hari penuh.',
    type: 'SPECIAL',
    icon: Clock,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  chronicBurnout: {
    title: 'Kelelahan Akut',
    desc: 'Pikiran dan energimu terkuras habis akibat stres berlebih. Jika dibiarkan sampai 3 babak, tubuhmu bakal tumbang karena kelelahan.',
    type: 'DEBUFF',
    icon: Flame,
    colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
  },
  sleepDebt: {
    title: 'Sleep Debt (Kurang Tidur)',
    desc: 'Kebablasan bangun akibat begadang 3 malam berturut-turut: Kamu otomatis melewatkan 1 babak Pagi.',
    type: 'DEBUFF',
    icon: Moon,
    colorClass: 'text-stone-800 border-stone-400 bg-stone-200',
  },
  competition_fail_stress: {
    title: 'Tekanan Pasca-Lomba',
    desc: 'Target lomba tidak tercapai tepat waktu: Menimbulkan +1 Stres sementara selama 2 siklus (tanpa penalti IPK).',
    type: 'DEBUFF',
    icon: Flame,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  taskFreeze: {
    title: 'Task Freeze (Kewalahan Tugas)',
    desc: 'Pikiran buntu karena Joy habis (0) atau lebih dari 3 tugas mepet tenggat: Pemulihan Joy saat Istirahat Sejenak menjadi 75% (minimal +2) sampai Joy kembali ke angka 2.',
    type: 'DEBUFF',
    icon: Snowflake,
    colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
  },
  overCapMastery: {
    title: 'Penguasaan Materi Mendalam',
    desc: 'Pemahaman mata kuliah menembus 101%–120%: Menjamin nilai tugas berada di rentang A- atau A (dijamin A mutlak jika mencapai 120%).',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  in_a_mood: {
    title: 'In A Mood',
    desc: 'Suasana hati lagi pas (Nirmala): Bonus +15% Progres dan +15% Poin Pemahaman pada babak ini.',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-purple-900 border-purple-400 bg-purple-100',
  },
  debuff_doomscrolling: {
    title: 'Doomscrolling',
    desc: 'Terdistraksi linimasa medsos: Perolehan Poin Pemahaman saat belajar berkurang 20%.',
    type: 'DEBUFF',
    icon: AlertTriangle,
    colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
  },
  debuff_late_hangout: {
    title: 'Begadang Nongkrong',
    desc: 'Kurang tidur karena nongkrong larut malam: Kartu belajar menguras Energi 2x lipat lebih banyak.',
    type: 'DEBUFF',
    icon: Moon,
    colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
  },
  debuff_binge_watch: {
    title: 'Lelah Maraton Serial',
    desc: 'Mata lelah sehabis nonton maraton: Setiap kartu belajar menguras ekstra 1 Energi.',
    type: 'DEBUFF',
    icon: AlertTriangle,
    colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
  },
  debuff_food_coma: {
    title: 'Food Coma (Kekenyangan)',
    desc: 'Kantuk berat sehabis makan kenyang: Progres pengerjaan tugas berkurang 10%.',
    type: 'DEBUFF',
    icon: Snowflake,
    colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
  },
  buff_conscious: {
    title: 'Conscious',
    desc: 'Adaptasi fokus terarah (Stres < 3): Perolehan Poin Pemahaman materi belajar naik +15% hingga akhir hari.',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  buff_subconscious: {
    title: 'Subconscious',
    desc: 'Katarsis mental total (Stres = 0): Seluruh perolehan Progres dan Poin Pemahaman meningkat +20% hingga akhir hari.',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  buff_temptation_bundling: {
    title: 'Temptation Bundling',
    desc: 'Belajar sambil menikmati hiburan favorit: Selama efek ini aktif, semangatmu (Joy) tidak akan berkurang saat memakai kartu belajar yang menguras Joy.',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  buff_135_rule: {
    title: 'Aturan 1-3-5 (Rehat 2x Lipat)',
    desc: 'Jadwal kerja sudah tertata rapi: Saat kamu mengambil Istirahat Sejenak berikutnya, pemulihan Energi menjadi 2x lipat lebih besar (Joy dan Stres normal).',
    type: 'BUFF',
    icon: Sun,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  buff_time_blocking: {
    title: 'Time Blocking',
    desc: 'Jadwal fokus terkunci rapat: Progres pengerjaan tugas meningkat +25% dan hemat 1 Energi per kartu, tetapi pemulihan saat Istirahat Sejenak berkurang 25%.',
    type: 'SPECIAL',
    icon: Clock,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  buff_woop: {
    title: 'Perisai Mental WOOP',
    desc: 'Kendala belajar sudah diantisipasi: Jika kamu memakai kartu atau menghadapi kejadian yang menaikkan banyak Stres, kenaikan Stres ditahan maksimal hanya +1 poin.',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
  },
  buff_premortem: {
    title: 'Simulasi Pre-Mortem',
    desc: 'Skenario terburuk sudah diantisipasi: Progres dan Poin Pemahaman naik 1.75x lipat (+75%), sementara Stres dikunci aman di angka 9 (kebal bahaya Burnout).',
    type: 'SPECIAL',
    icon: Flame,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  buff_feynman: {
    title: 'Feynman Technique',
    desc: 'Menjelaskan ulang materi dengan bahasa sederhana: Perolehan Poin Pemahaman dari kartu belajar meningkat +25%.',
    type: 'BUFF',
    icon: Brain,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  buff_leitner: {
    title: 'Sistem Kotak Leitner',
    desc: 'Hafalan kartu catatan terstruktur: Perolehan Poin Pemahaman dari kartu belajar meningkat +15%.',
    type: 'BUFF',
    icon: Brain,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  buff_blurting: {
    title: 'Metode Blurting',
    desc: 'Menuangkan isi ingatan ke kertas: Setiap kali kartu belajarmu menghasilkan Poin Pemahaman, seluruh tugas aktif lain juga mendapat cipratan Progres sebesar 4x poin pemahaman tersebut.',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-purple-900 border-purple-400 bg-purple-100',
  },
  buff_interleaving: {
    title: 'Rotasi Materi (Interleaving)',
    desc: 'Belajar bersilangan antar-mata kuliah: Setiap kali berganti mengerjakan tugas dari mata kuliah berbeda, kamu mendapat bonus +15 Pemahaman dan +10 Progres (meningkat +5 di setiap pergantian berikutnya).',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
  },
  buff_mind_mapping: {
    title: 'Mind Mapping',
    desc: 'Peta konsep terhubung rapi di kepala: Seluruh kartu belajar yang menghasilkan progres tugas mendapat bonus tambahan +33% Progres.',
    type: 'BUFF',
    icon: Brain,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  buff_side_hustle: {
    title: 'Manajemen Side Hustle',
    desc: 'Terbiasa mengatur proyek sampingan: Beban pikiran dari tumpukan tugas di meja berkurang 1 poin (-1 Beban Mental) selama efek ini aktif.',
    type: 'BUFF',
    icon: Zap,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  buff_eisenhower: {
    title: 'Eisenhower Matrix',
    desc: 'Prioritas tugas penting-mendesak sudah jelas: Setiap kartu belajar yang menambah progres pengerjaan tugas mendapat bonus tambahan +8 Progres.',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  buff_ivy_lee: {
    title: 'Metode Ivy Lee (Prioritas Pagi)',
    desc: 'Daftar prioritas esok hari sudah disiapkan malam ini: Pada babak Pagi berikutnya, kartu belajar atau hadir kuliah hemat 1 Energi (-1⚡) dan mendapat bonus +6 Progres.',
    type: 'BUFF',
    icon: Sun,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  buff_flow_state: {
    title: 'Flow State (Fokus Mengalir)',
    desc: 'Pikiran menyatu penuh dengan tugas: Selama 2 babak ke depan, segala kenaikan Stres dari kartu belajar maupun kejadian kampus dibatalkan sepenuhnya (0 tambahan Stres).',
    type: 'BUFF',
    icon: Zap,
    colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
  },
  buff_deep_sleep: {
    title: 'Tidur Malam Berkualitas',
    desc: 'Tubuh pulih maksimal sehabis tidur nyenyak: Setiap kali mengambil Istirahat Sejenak, pemulihan Energi dan penurunan Stres meningkat 1.5x lipat.',
    type: 'BUFF',
    icon: Moon,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  buff_sleep_clarity: {
    title: 'Pikiran Jernih (Konsolidasi Tidur)',
    desc: 'Otak segar sehabis tidur nyenyak berkualitas: Total Beban Mental dikunci menjadi 1, serta seluruh perolehan Pemahaman & Progres meningkat +25%.',
    type: 'BUFF',
    icon: Moon,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  buff_prime_focus: {
    title: 'Prime Focus (Ritme Biologis Puncak)',
    desc: 'Jam biologis berada di puncak kejernihan pagi: Seluruh perolehan Pemahaman & Progres meningkat +35% selama 2 Babak ke depan.',
    type: 'BUFF',
    icon: Sun,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
  buff_novel_reading: {
    title: 'Pikiran Segar (Sehabis Baca Novel)',
    desc: 'Imajinasi dan fokus kembali rileks: Perolehan Poin Pemahaman dari kartu belajar meningkat +10%.',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  code_blue: {
    title: 'Darurat Medis: CODE BLUE',
    desc: 'Kondisi kolaps klinis! Energi dan Joy terkunci di angka 1, serta Stres bertambah +1 tiap babak. Segera mainkan kartu Revival saat muncul di tangan.',
    type: 'DEBUFF',
    icon: AlertOctagon,
    colorClass: 'text-rose-900 border-rose-600 bg-rose-100',
  },
  overwhelmed: {
    title: 'Overwhelmed (Kewalahan Adaptasi)',
    desc: 'Sistem adaptasi mental macet: Kartu Adapt terkunci, Cadangan Energi hangus, dan perolehan Progres serta Pemahaman berkurang 50%.',
    type: 'DEBUFF',
    icon: Brain,
    colorClass: 'text-purple-900 border-purple-500 bg-purple-100',
  },
  sleep_inertia: {
    title: 'Sleep Inertia (Kantuk Berat)',
    desc: 'Bangun tidur mendadak: Efisiensi fokus pengerjaan tugas berkurang 30% (Progres ×0.7) selama babak ini.',
    type: 'DEBUFF',
    icon: Snowflake,
    colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
  },
  nsdr_alertness: {
    title: 'Kewaspadaan NSDR',
    desc: 'Fokus mendalam sehabis protokol istirahat NSDR: Perolehan Poin Pemahaman dan Progres meningkat +25% pada babak ini.',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  exercise_snack_focus: {
    title: 'Fokus Olahraga Mikro',
    desc: 'Aliran darah dan oksigen segar ke otak: Seluruh kartu belajar hemat 1 Energi dan mendapat bonus +15% Progres.',
    type: 'BUFF',
    icon: Zap,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  tahu_celah: {
    title: 'Tahu Celah Kuliah',
    desc: 'Memahami celah penilaian dosen: Kartu belajar yang menambah progres mendapat bonus +20% Progres pada tugas aktif.',
    type: 'BUFF',
    icon: Sparkles,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  meja_bersih: {
    title: 'Meja Belajar Bersih',
    desc: 'Meja belajar rapi dan bebas distraksi: Mengurangi beban pikiran (-1 Beban Mental) dan memberi bonus +2 Progres tiap kartu.',
    type: 'BUFF',
    icon: Sun,
    colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
  },
  jam_terbang: {
    title: 'Jam Terbang Mahasiswa',
    desc: 'Pengalaman matang menghadapi ritme semester: Seluruh perolehan Pemahaman & Progres kartu belajar meningkat +15% sampai akhir semester.',
    type: 'BUFF',
    icon: Crown,
    colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
  },
};

export const resolveConditionMeta = (c: ConditionState, locale: LocaleId = 'id'): { meta: ConditionMeta; badgeCount: number } => {
  if (c.key === 'habit_stacking_count') {
    const count = Math.max(1, parseInt(c.name.match(/\d+/)?.[0] ?? '1', 10));
    const currentBonus = count >= 2 ? (count - 1) * 6 : 0;
    const nextBonus = count * 6;
    const loc = getDynamicConditionText('habit_stacking_count', locale, { count, currentBonus, nextBonus });
    return {
      badgeCount: count,
      meta: {
        title: loc?.title ?? `Habit Stacking (Rantai Kebiasaan x${count})`,
        desc: loc?.desc ?? `Kebiasaan kecil yang terus ditumpuk secara konsisten! Kartu Habit Stacking telah kamu pakai ${count} kali (+${currentBonus} Progres terakhir). Pemakaian berikutnya akan langsung memberi bonus +${nextBonus} Progres!`,
        type: 'BUFF',
        icon: Sparkles,
        colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
      },
    };
  }

  if (c.key === 'seinfeld_streak') {
    const streak = Math.max(1, parseInt(c.name.match(/x(\d+)/)?.[1] ?? c.name.match(/\d+/)?.[0] ?? '1', 10));
    const nextStreak = streak + 1;
    const nextBonus = 8 + nextStreak * 2;
    const loc = getDynamicConditionText('seinfeld_streak', locale, { streak, nextStreak, nextBonus });
    return {
      badgeCount: c.durationTurns > 0 ? c.durationTurns : streak,
      meta: {
        title: loc?.title ?? `Rantai Konsistensi Seinfeld (x${streak})`,
        desc: loc?.desc ?? `Jangan putus rantai belajarmu! Kartu Seinfeld Strategy dijamin muncul lagi di tanganmu babak berikutnya. Jika dipakai beruntun (x${nextStreak}), kamu mendapat total +${nextBonus} Progres!`,
        type: 'BUFF',
        icon: Flame,
        colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
      },
    };
  }

  if (c.key === 'leitner_box_count') {
    const box = Math.max(1, Math.min(3, parseInt(c.name.match(/(\d+)/)?.[1] ?? '1', 10)));
    const nextBox = Math.min(3, box + 1);
    const nextBoxReward =
      nextBox === 2
        ? '+16 Pemahaman & +1 Joy'
        : '+21 Pemahaman, +2 Joy, dan -1 Stres';
    const loc = getDynamicConditionText('leitner_box_count', locale, { box, nextBox });
    return {
      badgeCount: box,
      meta: {
        title: loc?.title ?? `Sistem Leitner (Kotak ${box}/3)`,
        desc: loc?.desc ?? `Kartu catatanmu sudah naik ke Kotak ${box} dari 3 tingkat penguasaan. Saat kamu memakai kartu Leitner System lagi, tingkatnya naik ke Kotak ${nextBox} (${nextBoxReward}).`,
        type: 'BUFF',
        icon: Brain,
        colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
      },
    };
  }

  if (c.key === 'interleaving_switch_count') {
    const switches = Math.max(1, parseInt(c.name.match(/x(\d+)/)?.[1] ?? '1', 10));
    const nextBonusUnd = 15 + switches * 5;
    const nextBonusProg = 10 + switches * 5;
    const loc = getDynamicConditionText('interleaving_switch_count', locale, { switches, nextBonusUnd, nextBonusProg });
    return {
      badgeCount: switches,
      meta: {
        title: loc?.title ?? `Rotasi Interleaving (Pergantian x${switches})`,
        desc: loc?.desc ?? `Kamu telah berganti mata kuliah sebanyak ${switches} kali saat Interleaving aktif! Pergantian matkul berikutnya akan memberi bonus bertingkat +${nextBonusUnd} Pemahaman dan +${nextBonusProg} Progres!`,
        type: 'BUFF',
        icon: Sparkles,
        colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
      },
    };
  }

  if (EVENT_CONDITION_DISPLAY[c.key]) {
    const evt = getEventConditionDisplay(c.key, locale);
    const prefix = CAMPUS_EVENT_PREFIX[locale] ?? CAMPUS_EVENT_PREFIX.en;
    return {
      badgeCount: c.durationTurns > 0 ? c.durationTurns : 0,
      meta: {
        title: `${prefix}: ${evt.title}`,
        desc: evt.desc,
        type: evt.type,
        icon: evt.type === 'DEBUFF' ? AlertTriangle : evt.type === 'SPECIAL' ? Clock : Sparkles,
        colorClass:
          evt.type === 'DEBUFF'
            ? 'text-rose-900 border-rose-400 bg-rose-100'
            : evt.type === 'SPECIAL'
            ? 'text-amber-900 border-amber-400 bg-amber-100'
            : 'text-emerald-900 border-emerald-400 bg-emerald-100',
      },
    };
  }

  if (CONDITION_META[c.key]) {
    const base = CONDITION_META[c.key];
    const loc = locale !== 'id' ? STATIC_CONDITION_LOCALES[locale]?.[c.key] : undefined;
    return {
      badgeCount: c.durationTurns > 0 ? c.durationTurns : 0,
      meta: loc ? { ...base, title: loc.title, desc: loc.desc } : base,
    };
  }

  const parenMatch = c.name.match(/^([^(]+)\(([^)]+)\)/);
  const cleanTitle = parenMatch ? parenMatch[1].trim() : c.name;
  const detailHint = parenMatch ? parenMatch[2].trim() : '';
  const fallbackLoc = getDynamicConditionText('fallback_condition', locale, { title: cleanTitle, hint: detailHint });

  return {
    badgeCount: c.durationTurns > 0 ? c.durationTurns : 0,
    meta: {
      title: fallbackLoc?.title ?? cleanTitle,
      desc: fallbackLoc?.desc ?? (detailHint
        ? `Kondisi aktif pada karakter: ${detailHint}.`
        : `Kondisi "${cleanTitle}" sedang aktif memengaruhi aktivitas belajarmu.`),
      type: c.key.startsWith('debuff_') ? 'DEBUFF' : 'BUFF',
      icon: c.key.startsWith('debuff_') ? AlertTriangle : Sparkles,
      colorClass: c.key.startsWith('debuff_')
        ? 'text-rose-900 border-rose-400 bg-rose-100'
        : 'text-[var(--color-ink)] border-[var(--color-coffee-roast)]/40 bg-[var(--color-paper-card)]',
    },
  };
};

export const ConditionTray: React.FC<ConditionTrayProps> = ({
  conditions,
  characterId,
  mentalBurden,
  stress = 0,
  burnoutStreak = 0,
  joy = 10,
  apathyStreak = 0,
  run,
}) => {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [isOverflowOpen, setIsOverflowOpen] = useState(false);
  const [isKarsaGuideOpen, setIsKarsaGuideOpen] = useState(false);
  const locale = useSettingsStore((s) => s.locale);
  const dyn = (
    key: string,
    idTitle: string,
    idDesc: string,
    params: Record<string, string | number> = {}
  ) => getDynamicConditionText(key, locale, params) ?? { title: idTitle, desc: idDesc };

  const items: Array<{
    key: string;
    name: string;
    turns: number;
    badgeText?: string;
    meta: ReturnType<typeof resolveConditionMeta>['meta'];
  }> = [
    ...conditions
      .filter((c) => c.key !== 'senja_rumination' && c.key !== 'senja_title_bodoh')
      .map((c) => {
      const { meta, badgeCount } = resolveConditionMeta(c, locale);
      const titleKey = `conditions.${c.key}Title`;
      const descKey = `conditions.${c.key}Desc`;
      const locTitle = t(titleKey as any, undefined, locale);
      const locDesc = t(descKey as any, undefined, locale);
      return {
        key: c.key,
        name: locTitle !== titleKey ? locTitle : c.name,
        turns: badgeCount,
        meta: {
          ...meta,
          title: locTitle !== titleKey ? locTitle : meta.title,
          desc: locDesc !== descKey ? locDesc : meta.desc,
        },
      };
    }),
  ];

  if (stress >= 10) {
    const loc = dyn(
      'hazard_burnout',
      `Pikiran Tertekan [Babak ${burnoutStreak + 1}/3]`,
      `Kepala terasa mau pecah karena stres maksimal selama ${burnoutStreak + 1} babak berturut-turut. Jika dibiarkan sampai 3 babak, tubuhmu bakal tumbang dan terpaksa cuti kuliah. Segera ambil waktu istirahat atau kurangi beban stres!`,
      { step: burnoutStreak + 1 }
    );
    items.push({
      key: 'hazard_burnout',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'DEBUFF' as const,
        icon: AlertTriangle,
        colorClass: 'text-rose-900 border-rose-500 bg-rose-100',
      },
    });
  }

  if (joy === 0) {
    const loc = dyn(
      'hazard_apathy',
      `Hilang Semangat [Babak ${apathyStreak + 1}/4]`,
      `Kamu merasa hampa dan kehilangan motivasi selama ${apathyStreak + 1} babak berturut-turut. Jika dibiarkan sampai 4 babak, kamu bakal menyerah dan putus kuliah. Luangkan waktu untuk bersantai atau lakukan hal yang kamu sukai!`,
      { step: apathyStreak + 1 }
    );
    items.push({
      key: 'hazard_apathy',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'DEBUFF' as const,
        icon: AlertOctagon,
        colorClass: 'text-rose-900 border-rose-500 bg-rose-100',
      },
    });
  }

  if (mentalBurden >= 4) {
    const loc = dyn(
      'mental_burden',
      'Beban Mental Berat',
      `Akumulasi tugas aktif (${mentalBurden}/6): Setiap poin di atas 6 memangkas Progres -10% (maksimal -40%) dan menambah konsumsi Energi.`,
      { mentalBurden }
    );
    items.push({
      key: 'mental_burden',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'DEBUFF' as const,
        icon: Brain,
        colorClass: 'text-purple-900 border-purple-400 bg-purple-100',
      },
    });
  }

  if (stress >= 8 && stress < 10 && characterId !== 'CHR-14') {
    const loc = dyn(
      'hazard_high_stress',
      `Stres Tinggi [Ambang Bahaya ${stress}/10]`,
      `Stres berada di level ${stress}/10: Efisiensi perolehan progres belajar berkurang -25% dan sangat rentan memicu Burnout jika menyentuh angka 10. Ambil Istirahat Sejenak untuk meredakan stres!`,
      { stress }
    );
    items.push({
      key: 'hazard_high_stress',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'DEBUFF' as const,
        icon: Flame,
        colorClass: 'text-amber-900 border-amber-500 bg-amber-100',
      },
    });
  }

  const absCount = run?.absenceCount ?? 0;
  if (absCount >= 1) {
    const loc = dyn(
      'hazard_absence_warning',
      `Batas Presensi Kritis [${absCount}/1 Bolos]`,
      `Kamu telah membolos kuliah sebanyak ${absCount} kali (toleransi maksimal 1 kali). Jika membolos 1 kali lagi, kamu akan langsung Dikeluarkan dari Kampus (Drop Out)!`,
      { absenceCount: absCount }
    );
    items.push({
      key: 'hazard_absence_warning',
      name: loc.title,
      turns: absCount,
      meta: {
        ...loc,
        type: 'DEBUFF' as const,
        icon: AlertTriangle,
        colorClass: 'text-rose-900 border-rose-500 bg-rose-100',
      },
    });
  }

  const sdNights = run?.sleepDebtNights ?? 0;
  if (sdNights >= 1 && sdNights < 3) {
    const loc = dyn(
      'hazard_sleep_debt_buildup',
      `Begadang Beruntun [${sdNights}/3 Malam]`,
      `Kamu sudah begadang ${sdNights} malam berturut-turut. Jika mencapai 3 malam tanpa tidur cukup, kamu akan mengalami Sleep Debt dan otomatis melewatkan 1 babak Pagi!`,
      { nights: sdNights }
    );
    items.push({
      key: 'hazard_sleep_debt_buildup',
      name: loc.title,
      turns: sdNights,
      meta: {
        ...loc,
        type: 'DEBUFF' as const,
        icon: Moon,
        colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
      },
    });
  }

  if (run?.isClutchSubmitted) {
    const loc = dyn(
      'clutch_submit_active',
      'Aturan 85% Aktif (Kumpul Nekat)',
      'Tugas Akhir telah dikumpulkan secara nekat di atas 85% progres! Kamu terbebas dari beban tugas akhir dan berhak melangkah menuju sidang kelulusan.'
    );
    items.push({
      key: 'clutch_submit_active',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'SPECIAL' as const,
        icon: Sparkles,
        colorClass: 'text-purple-900 border-purple-400 bg-purple-100',
      },
    });
  }

  if (run?.endgamePhase?.isActive && run?.endgamePhase.choiceMode === 'CONTINUE') {
    const loc = dyn(
      'closing_phase_active',
      'Fase Penutupan Semester',
      'Seluruh siklus kuliah utama telah berakhir. Kamu berada di fase bebas untuk menyelesaikan sisa tugas atau menaikkan pemahaman sebelum sidang evaluasi IPK!'
    );
    items.push({
      key: 'closing_phase_active',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'SPECIAL' as const,
        icon: Clock,
        colorClass: 'text-amber-900 border-amber-500 bg-amber-100',
      },
    });
  }

  const ipkBonus = run?.competitionIpkBonus ?? 0;
  if (ipkBonus > 0) {
    const loc = dyn(
      'competition_ipk_bonus',
      `Juara Lomba Akademik (+${ipkBonus.toFixed(2)} IPK)`,
      `Prestasi membanggakan di kompetisi kampus! Memberikan suntikan bonus permanen sebesar +${ipkBonus.toFixed(2)} ke IPK akhir semestermu.`,
      { bonus: ipkBonus.toFixed(2) }
    );
    items.push({
      key: 'competition_ipk_bonus',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'BUFF' as const,
        icon: Crown,
        colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
      },
    });
  }

  const fallacyCount = run?.hand?.filter((id) => isFallacyCard(id)).length ?? 0;
  if (fallacyCount > 0) {
    const fLoc = dyn(
      'hand_fallacy_aura',
      `Aura Kesesatan Pikir (${fallacyCount} Kartu di Tangan)`,
      'Pikiran terdistorsi kesesatan logika! Kartu Kesesatan Logika di tangan memicu penalti pasif pada seluruh kartu belajar yang kamu mainkan. Mainkan kartu ini atau lakukan Reroll untuk membersihkan tanganmu!',
      { count: fallacyCount }
    );
    items.push({
      key: 'hand_fallacy_aura',
      name: fLoc.title,
      turns: fallacyCount,
      meta: {
        ...fLoc,
        type: 'DEBUFF' as const,
        icon: AlertTriangle,
        colorClass: 'text-rose-900 border-rose-500 bg-rose-100',
      },
    });
  }

  if (run?.pendingHandMods) {
    const phm = run.pendingHandMods;
    if ((phm.handSizeBonus ?? 0) > 0) {
      const loc = dyn(
        'pending_hand_size_bonus',
        `Pilihan Ide Belajar (+${phm.handSizeBonus} Kartu)`,
        `Inspirasi belajar terbuka lebar: Di babak berikutnya, pilihan kartu di tanganmu bertambah +${phm.handSizeBonus} kartu ekstra.`,
        { bonus: phm.handSizeBonus ?? 1 }
      );
      items.push({
        key: 'pending_hand_size_bonus',
        name: loc.title,
        turns: phm.expiresInPhases ?? 1,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Sparkles,
          colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
        },
      });
    }

    if ((phm.freeRerolls ?? 0) > 0) {
      const loc = dyn(
        'pending_free_rerolls',
        `Peluang Cari Ide Gratis (${phm.freeRerolls} Reroll)`,
        `Kamu memiliki ${phm.freeRerolls} kesempatan Cari Ide Lain (Reroll) gratis tanpa mengurangi kuota reroll harianmu!`,
        { count: phm.freeRerolls ?? 1 }
      );
      items.push({
        key: 'pending_free_rerolls',
        name: loc.title,
        turns: phm.freeRerolls ?? 1,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Sparkles,
          colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
        },
      });
    }

    if (phm.reservedCategory && phm.reservedCategory.length > 0) {
      const catText = phm.reservedCategory.join(', ');
      const loc = dyn(
        'pending_reserved_category',
        `Fokus Kategori Khusus (${catText})`,
        `Tangan kartu pada babak berikutnya dijamin memuat kartu dengan kategori [${catText}].`,
        { category: catText }
      );
      items.push({
        key: 'pending_reserved_category',
        name: loc.title,
        turns: phm.expiresInPhases ?? 1,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Sparkles,
          colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
        },
      });
    }

    if (phm.reservedStudyCard) {
      const loc = dyn(
        'pending_reserved_study_card',
        'Jaminan Kartu Belajar Inti',
        'Pikiran terfokus pada materi kuliah: Tangan kartu pada babak berikutnya dijamin memuat minimal 1 kartu teknik belajar inti!'
      );
      items.push({
        key: 'pending_reserved_study_card',
        name: loc.title,
        turns: phm.expiresInPhases ?? 1,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Brain,
          colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
        },
      });
    }

    if ((phm.focusCap ?? 0) > 0) {
      const loc = dyn(
        'pending_focus_cap',
        `Kapasitas Fokus Terbatas (${phm.focusCap} Babak)`,
        `Fokus belajar dibatasi maksimal ${phm.focusCap} babak sebelum perlu mengambil waktu istirahat penyegaran.`,
        { cap: phm.focusCap ?? 1 }
      );
      items.push({
        key: 'pending_focus_cap',
        name: loc.title,
        turns: phm.expiresInPhases ?? 1,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Clock,
          colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
        },
      });
    }
  }

  if (run?.pendingEffects && run.pendingEffects.length > 0) {
    if (run.pendingEffects.some((e) => e.type === 'sleepConsolidation')) {
      const loc = dyn(
        'pending_sleep_consolidation',
        'Konsolidasi Memori Tidur',
        'Proses konsolidasi ingatan sedang berlangsung saat tidur malam. Pemahaman materi akan otomatis dicairkan saat bangun di babak Pagi esok hari!'
      );
      items.push({
        key: 'pending_sleep_consolidation',
        name: loc.title,
        turns: 1,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Moon,
          colorClass: 'text-indigo-900 border-indigo-400 bg-indigo-100',
        },
      });
    }
    if (run.pendingEffects.some((e) => e.type === 'ifThenCheck')) {
      const loc = dyn(
        'pending_if_then_plan',
        'Rencana Implementasi If-Then',
        'Komitmen tindakan belajar telah dirancang. Jika kamu memenuhi komitmen tindakan sesuai rencana, kamu akan mendapat bonus progres dan pemulihan semangat!'
      );
      items.push({
        key: 'pending_if_then_plan',
        name: loc.title,
        turns: 1,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Sparkles,
          colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
        },
      });
    }
  }

  const defCount = run?.deferredReturnCards?.length ?? 0;
  if (defCount > 0) {
    const loc = dyn(
      'deferred_return_cards',
      `Kartu Tertunda (${defCount} Kartu)`,
      `Ada ${defCount} kartu teknik yang sedang ditangguhkan dan akan otomatis kembali ke tangan atau tumpukan kartu pada siklus/babak berikutnya.`,
      { count: defCount }
    );
    items.push({
      key: 'deferred_return_cards',
      name: loc.title,
      turns: defCount,
      meta: {
        ...loc,
        type: 'SPECIAL' as const,
        icon: Clock,
        colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
      },
    });
  }

  const ltmCount = run?.longTermMemoryPile?.length ?? 0;
  if (ltmCount > 0) {
    const loc = dyn(
      'long_term_memory_pile',
      `Memori Jangka Panjang (${ltmCount} Kartu)`,
      `Sebanyak ${ltmCount} kartu konsep penting telah tersimpan di memori jangka panjang dan siap dipanggil kembali saat dibutuhkan tanpa membebani tumpukan kartu aktif.`,
      { count: ltmCount }
    );
    items.push({
      key: 'long_term_memory_pile',
      name: loc.title,
      turns: ltmCount,
      meta: {
        ...loc,
        type: 'BUFF' as const,
        icon: Brain,
        colorClass: 'text-purple-900 border-purple-400 bg-purple-100',
      },
    });
  }

  const failStreak = run?.riskFailStreak ?? 0;
  if (failStreak >= 2) {
    const loc = dyn(
      'taruhan_safety_net',
      `Jaring Pengaman Taruhan (Gagal ${failStreak}x)`,
      `Kamu telah mengalami kegagalan taruhan risiko tinggi sebanyak ${failStreak} kali berturut-turut. Jaring pengaman aktif: Efek kartu berisiko berikutnya dijamin berhasil atau meminimalkan kerugian!`,
      { streak: failStreak }
    );
    items.push({
      key: 'taruhan_safety_net',
      name: loc.title,
      turns: failStreak,
      meta: {
        ...loc,
        type: 'BUFF' as const,
        icon: Scale,
        colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
      },
    });
  }

  // --- CHR-01 Raden ---
  if (characterId === 'CHR-01') {
    if (run?.phase === 'Malam') {
      const loc = dyn(
        'raden_night_fatigue',
        'Kelelahan Malam (Raden)',
        'Pasif Karakter: Di babak Malam, konsentrasi Raden menurun sehingga kartu belajar membutuhkan ekstra 1 Energi.'
      );
      items.push({
        key: 'raden_night_fatigue',
        name: loc.title,
        turns: 0,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: Moon,
          colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
        },
      });
    }
    const locSoc = dyn(
      'raden_social_rest',
      'Rehat Sosial (Raden)',
      'Pasif Karakter: Setiap kali mengambil Istirahat Sejenak, Raden memulihkan +1 Joy tambahan dari interaksi sosial.'
    );
    items.push({
      key: 'raden_social_rest',
      name: locSoc.title,
      turns: 0,
      meta: {
        ...locSoc,
        type: 'BUFF' as const,
        icon: Sun,
        colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
      },
    });
  }

  if (characterId === 'CHR-02') {
    if (run?.phase === 'Pagi') {
      const loc = dyn(
        'nirmala_morning_sluggish',
        'Lesu Pagi (Nocturnal Muse)',
        'Pasif Karakter: Di babak Pagi, pilihan kartu berkurang 1 (hanya 2 kartu) dan pemulihan energi istirahat terpotong 50%.'
      );
      items.push({
        key: 'nirmala_morning_sluggish',
        name: loc.title,
        turns: 0,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: Clock,
          colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
        },
      });
    }
    const surgeLoc = dyn(
      'night_surge',
      'Night Surge (Nirmala)',
      'Pasif: Progres pengerjaan kartu & pemahaman meningkat 1.5x lipat (+50%) saat babak Malam.'
    );
    items.push({
      key: 'night_surge',
      name: surgeLoc.title,
      turns: 0,
      meta: {
        ...surgeLoc,
        type: 'BUFF' as const,
        icon: Moon,
        colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
      },
    });
  }

  // --- CHR-03 Celyn ---
  if (characterId === 'CHR-03') {
    const loc = dyn(
      'celyn_perfectionist',
      'Perfeksionis Ambisius (Celyn)',
      'Pasif Karakter: Dapat memoles tugas hingga 120%, kartu ≥10 Progres memberi +10% Pemahaman, Tugas Akhir ≥100% memberi +0.05 IPK; kartu >10 Progres memicu +1 Stres dan dilarang memakai Aturan 85%.'
    );
    items.push({
      key: 'celyn_perfectionist',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'SPECIAL' as const,
        icon: Crown,
        colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
      },
    });
  }

  // --- CHR-04 Fabian ---
  if (characterId === 'CHR-04') {
    if (run?.phase === 'Pagi') {
      const loc = dyn(
        'fabian_morning_hustle',
        'Semangat Pagi (Fabian)',
        'Pasif Karakter: Di babak Pagi, Fabian memulai hari dengan 4 pilihan kartu di tangan (+1 kartu ekstra).'
      );
      items.push({
        key: 'fabian_morning_hustle',
        name: loc.title,
        turns: 0,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Sun,
          colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
        },
      });
    }
    const threatLoc = dyn(
      'fabian_no_rest_threat',
      'Tekanan Workaholic (Fabian)',
      'Pasif Karakter: Jika melewati 1 hari penuh (4 babak) tanpa mengambil istirahat sama sekali, Fabian terkena kelelahan -3 Energi keesokan paginya.'
    );
    items.push({
      key: 'fabian_no_rest_threat',
      name: threatLoc.title,
      turns: 0,
      meta: {
        ...threatLoc,
        type: 'DEBUFF' as const,
        icon: Flame,
        colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
      },
    });
    const sideLoc = dyn(
      'fabian_side_hustle',
      'Side Hustle (Fabian)',
      'Pasif Karakter: Kartu eksklusif Side Hustle (1x per Chapter) mengurangi -1 Beban Mental selama 3 babak dan memicu bonus acak.'
    );
    items.push({
      key: 'fabian_side_hustle',
      name: sideLoc.title,
      turns: 0,
      meta: {
        ...sideLoc,
        type: 'BUFF' as const,
        icon: Zap,
        colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
      },
    });
  }

  // --- CHR-05 Divan ---
  if (characterId === 'CHR-05') {
    const loc = dyn(
      'divan_reflective_learner',
      'Pembelajar Reflektif (Divan)',
      'Pasif Karakter: Setiap istirahat memberi +2 Energi ekstra & +150% Pemahaman pada rehat edukatif, namun kartu praktis (0 Pemahaman) berkurang -20% Progres.'
    );
    items.push({
      key: 'divan_reflective_learner',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'BUFF' as const,
        icon: Brain,
        colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
      },
    });
  }

  // --- CHR-06 Sheva ---
  if (characterId === 'CHR-06') {
    const loc = dyn(
      'sheva_deep_architect',
      'Arsitek Sistem (Sheva)',
      'Pasif Karakter: Pemahaman struktur kode dan logika sistematis membuat kartu berlabel Teknik Analitis memberi bonus +25% Progres.'
    );
    items.push({
      key: 'sheva_deep_architect',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'BUFF' as const,
        icon: Sparkles,
        colorClass: 'text-indigo-900 border-indigo-400 bg-indigo-100',
      },
    });
  }

  // --- CHR-07 Bhumi ---
  if (characterId === 'CHR-07') {
    if (run?.adaptUsedThisCycle) {
      const loc = dyn(
        'bhumi_adapt_cooldown',
        'Cooldown Adaptasi (1x per Hari)',
        'Kartu teknik Adapt telah digunakan pada hari ini. Kamu baru bisa menggunakan kartu Adapt kembali pada siklus berikutnya.'
      );
      items.push({
        key: 'bhumi_adapt_cooldown',
        name: loc.title,
        turns: 1,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: Clock,
          colorClass: 'text-stone-800 border-stone-400 bg-stone-200',
        },
      });
    }
    const bStacks = run?.burdenStacks ?? 0;
    const isOverwhelmed = Boolean(run?.isOverwhelmed);
    const left = run?.overwhelmedCyclesLeft ?? 0;
    if (isOverwhelmed) {
      const loc = dyn(
        'bhumi_overwhelmed',
        `Overwhelmed (${left} Hari Tersisa)`,
        'Sistem adaptif macet total. Kartu Adapt terkunci, Cadangan Energi hangus (0), Stres min 4, Energi max 4, Joy max 1, dan penalti -50% Pemahaman & Progres.',
        { left }
      );
      items.push({
        key: 'bhumi_overwhelmed',
        name: loc.title,
        turns: left,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: Brain,
          colorClass: 'text-purple-900 border-purple-500 bg-purple-100',
        },
      });
    } else {
      const riskPct = (bStacks * 0.75).toFixed(1);
      const loc = dyn(
        'bhumi_burden_stacks',
        `Beban Adaptasi (${bStacks} Stack)`,
        `Setiap pemakaian kartu Adapt menambah 1–5 stack beban. Setiap stack memicu +0.75% risiko Overwhelmed di awal setiap babak (Risiko saat ini: ${riskPct}%).`,
        { bStacks, riskPct }
      );
      items.push({
        key: 'bhumi_burden_stacks',
        name: loc.title,
        turns: bStacks,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: Brain,
          colorClass: 'text-purple-900 border-purple-400 bg-purple-100',
        },
      });
    }

    const reserve = run?.energyReserve ?? 0;
    if (reserve > 0) {
      const loc = dyn(
        'bhumi_energy_reserve',
        `Cadangan Energi (${reserve}⚡)`,
        'Energi tersimpan hasil konversi adaptif. Akan otomatis digunakan untuk menutup kekurangan energi saat memainkan kartu teknik.',
        { reserve }
      );
      items.push({
        key: 'bhumi_energy_reserve',
        name: loc.title,
        turns: reserve,
        badgeText: `+${reserve}`,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Zap,
          colorClass: 'text-blue-900 border-blue-400 bg-blue-100',
        },
      });
    }
  }

  // --- CHR-08 Mahika ---
  if (characterId === 'CHR-08') {
    const cStacks = run?.criticalStacks ?? 0;
    const isCodeBlue = Boolean(run?.isCodeBlue);

    if (isCodeBlue) {
      const cbPhases = run?.codeBluePhasesCount ?? 0;
      const loc = dyn(
        'mahika_code_blue',
        `Darurat Medis: CODE BLUE (${cbPhases}/8 Babak Menuju Kolaps)`,
        `Kondisi kegawatdaruratan klinis aktif! Energi dan Joy terkunci di 1, stres bertambah +1 tiap babak. Peluang menarik kartu Revival adalah 33%. Jika bertahan selama 8 babak (2 cycle) tanpa memainkan kartu Revival, Mahika akan mengalami kolaps mental (Drop Out karena Burnout).`,
        { cbPhases }
      );
      items.push({
        key: 'mahika_code_blue',
        name: loc.title,
        turns: cbPhases,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: AlertOctagon,
          colorClass: 'text-rose-900 border-rose-600 bg-rose-100',
        },
      });
    } else if (cStacks > 0) {
      const loc = dyn(
        'mahika_critical_stacks',
        `Ambang Kritis (${cStacks}/3 Akumulasi Stres Penuh)`,
        `Stres telah mencapai titik maksimal (10) sebanyak ${cStacks} kali (kumulatif). Jika mencapai 3 kali, Mahika akan langsung memasuki fase darurat CODE BLUE! Pemulihan istirahat berkurang 33% per stack.`,
        { cStacks }
      );
      items.push({
        key: 'mahika_critical_stacks',
        name: loc.title,
        turns: cStacks,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: Flame,
          colorClass: 'text-rose-900 border-rose-500 bg-rose-100',
        },
      });
    }

    if (!isCodeBlue && cStacks === 0) {
      const loc = dyn(
        'mahika_istirahat_prima',
        'Istirahat Prima (+50% Pemulihan)',
        'Pemulihan klinis: Selama tidak berada di ambang kritis, aksi Istirahat Sejenak memulihkan 50% lebih banyak Energi dan mengikis stres lebih efektif.'
      );
      items.push({
        key: 'mahika_istirahat_prima',
        name: loc.title,
        turns: 0,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Sun,
          colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
        },
      });
    }

    const triageLoc = dyn(
      'mahika_triage_permanent',
      'Triase Klinis (Naluri Meja Belajar)',
      'Naluri dokter gawat darurat: Mahika memetakan urgensi tiap tugas di mejanya dalam 3 tingkatan (Stabil +15%, Prioritas +30%, Gawat Darurat +45% Progres). Pantau penanda sticky note triase pada lembar tugas di meja!'
    );
    items.push({
      key: 'mahika_triage_permanent',
      name: triageLoc.title,
      turns: 0,
      meta: {
        ...triageLoc,
        type: 'BUFF' as const,
        icon: Sparkles,
        colorClass: 'text-teal-900 border-teal-500 bg-teal-100',
      },
    });

    const completedCount = run?.activeTasks?.filter((t) => t.status === 'COMPLETED').length ?? 0;
    if (completedCount > 0) {
      const uBonus = completedCount * 3;
      const pBonus = completedCount * 4;
      const loc = dyn(
        'mahika_veni_vidi_vici',
        `Veni Vidi Vici (+${pBonus}% Progres, +${uBonus}% Paham)`,
        `Dedikasi dokter muda: Setiap tugas yang berhasil dikumpulkan memberikan dorongan motivasi belajar permanen sebesar +${pBonus}% Progres dan +${uBonus}% Poin Pemahaman pada seluruh aksi berikutnya (Saat ini: ${completedCount} tugas selesai).`,
        { pBonus, uBonus, completedCount }
      );
      items.push({
        key: 'mahika_veni_vidi_vici',
        name: loc.title,
        turns: completedCount,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Sparkles,
          colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
        },
      });
    }
  }

  // --- CHR-09 Rendra ---
  if (characterId === 'CHR-09') {
    const dStacks = run?.devilStacks ?? 0;
    const isCourt = Boolean(run?.isTheCourt);
    const cdLeft = run?.carpeDiemCyclesLeft ?? 0;
    const jmLeft = run?.judgementCyclesLeft ?? 0;
    const totalU = Object.values(run?.courseUnderstanding ?? {}).reduce((sum, v) => sum + (v ?? 0), 0);
    const emperorSplash = Math.floor(totalU * 0.1);

    const empLoc = dyn(
      'rendra_the_emperor',
      `The Emperor (+${emperorSplash} Progres Menyebar)`,
      `Kharisma & Pemahaman Menyeluruh: Rendra menguasai gambaran besar materi kuliah. Setiap akumulasi pemahaman dari seluruh mata kuliah (saat ini total ${totalU} poin pemahaman) menghasilkan tambahan +${emperorSplash} progres belajar setiap kali Rendra belajar menggunakan cara apa pun. Progres tambahan ini otomatis mengalir dan menyebar merata ke tugas-tugas kuliah yang sedang aktif (baik yang di meja maupun di laci tugas). Jika malam hari terjadi Sidang Putusan (The Court), kelipatan vonis sidang juga ikut melipatgandakan bonus ini!`,
      { emperorSplash, totalU }
    );
    items.push({
      key: 'rendra_the_emperor',
      name: empLoc.title,
      turns: emperorSplash,
      meta: {
        ...empLoc,
        type: 'BUFF' as const,
        icon: Crown,
        colorClass: 'text-amber-900 border-amber-600 bg-amber-50',
      },
    });

    if (isCourt) {
      const courtInfo = getCourtVariantInfo(run?.courtVariant);
      const loc = dyn(
        'rendra_the_court',
        `Sidang Malam: ${courtInfo.label}`,
        `Pengali Efek: ${courtInfo.multiplierText} · Peluang Berkah: ${courtInfo.blessingChancePercent}%\nKomposisi Meja: ${courtInfo.compositionText}\n💡 Petunjuk: ${courtInfo.tacticalHint}`,
        {
          courtLabel: courtInfo.label,
          mult: courtInfo.multiplierText,
          blessingPct: courtInfo.blessingChancePercent,
          comp: courtInfo.compositionText,
          hint: courtInfo.tacticalHint,
        }
      );
      items.push({
        key: 'rendra_the_court',
        name: loc.title,
        turns: 0,
        meta: {
          ...loc,
          type: 'SPECIAL' as const,
          icon: Scale,
          colorClass: 'text-amber-900 border-amber-500 bg-amber-100',
        },
      });
    } else {
      const courtChance = (dStacks * 1.5).toFixed(1);
      const loc = dyn(
        'rendra_devil_stacks',
        `Devil's Stake (${dStacks} Stack)`,
        `Akumulasi taruhan malam: Setiap kartu teknik biasa yang dimainkan menambah +1 stack (+1,5% peluang The Court saat Malam). Peluang The Court saat ini: ${courtChance}%.`,
        { dStacks, courtChance }
      );
      items.push({
        key: 'rendra_devil_stacks',
        name: loc.title,
        turns: dStacks,
        meta: {
          ...loc,
          type: 'SPECIAL' as const,
          icon: Scale,
          colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
        },
      });
    }

    if (cdLeft > 0) {
      const loc = dyn(
        'rendra_carpe_diem',
        `Carpe Diem (${cdLeft} Hari)`,
        'Kemenangan spektakuler di Mahkamah Malam! Progres dan perolehan pemahaman berlipat ganda, dan energi melimpah.',
        { cdLeft }
      );
      items.push({
        key: 'rendra_carpe_diem',
        name: loc.title,
        turns: cdLeft,
        meta: {
          ...loc,
          type: 'BUFF' as const,
          icon: Zap,
          colorClass: 'text-emerald-900 border-emerald-500 bg-emerald-100',
        },
      });
    }

    if (jmLeft > 0) {
      const loc = dyn(
        'rendra_judgement',
        `Judgement (${jmLeft} Hari)`,
        'Hukuman Mahkamah Malam akibat kalah taruhan: Energi terkunci dan penalti stres.',
        { jmLeft }
      );
      items.push({
        key: 'rendra_judgement',
        name: loc.title,
        turns: jmLeft,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: AlertTriangle,
          colorClass: 'text-rose-900 border-rose-500 bg-rose-100',
        },
      });
    }
  }

  // --- CHR-10 Rasheed ---
  if (characterId === 'CHR-10') {
    const isCrash = Boolean(run?.isAiCatastrophicCrash);
    const driftRiskPct = Math.round(run?.aiDriftRisk ?? 0);
    const hasAiTask = Boolean(run?.aiSlotTaskId);

    const preLoc = dyn(
      'rasheed_ai_pretraining',
      'Riset Kognitif AI (Pasif Bawaan)',
      hasAiTask
        ? 'Asisten AI aktif melakukan riset & pemodelan (+8~20 Pemahaman tiap babak pada mata kuliah tugas di Slot 2).'
        : 'Asisten AI melakukan crawling & riset mandiri (+5~15 Pemahaman tiap babak pada mata kuliah acak).',
      { hasAiTask: hasAiTask ? 1 : 0 }
    );
    items.push({
      key: 'rasheed_ai_pretraining',
      name: preLoc.title,
      turns: hasAiTask ? 20 : 15,
      meta: {
        ...preLoc,
        type: 'BUFF' as const,
        icon: Sparkles,
        colorClass: 'text-indigo-900 border-indigo-400 bg-indigo-100',
      },
    });

    const extraBurden = (!isCrash && driftRiskPct >= 25) ? Math.floor(driftRiskPct / 25) : 0;
    const copilotLoc = dyn(
      'rasheed_ai_copilot',
      isCrash
        ? 'AI Co-Pilot (RUSAK / ERROR)'
        : hasAiTask
        ? `AI Co-Pilot Aktif (${driftRiskPct}% Drift${extraBurden > 0 ? ` · +${extraBurden} Beban` : ''})`
        : 'AI Co-Pilot (Standby)',
      isCrash
        ? 'Sistem AI mengalami kerusakan logika! Buka terminal Sudoku 4x4 untuk mereparasi bobot model (memakan 2 babak belajar di lab).'
        : hasAiTask
        ? `Tugas di Slot 2 dikerjakan otomatis oleh AI (+8~15 Progres/babak). Peluang error: ${driftRiskPct}%. Setiap 25% drift menyumbang +1 Beban Mental (${extraBurden > 0 ? `saat ini +${extraBurden}` : 'belum ada'}).`
        : 'Slot 2 kosong. Pasang tugas berlabel [AI] ke Slot Co-Pilot agar dikerjakan otomatis tiap babak.',
      { isCrash: isCrash ? 1 : 0, hasAiTask: hasAiTask ? 1 : 0, driftRiskPct, extraBurden }
    );
    items.push({
      key: 'rasheed_ai_copilot',
      name: copilotLoc.title,
      turns: driftRiskPct,
      meta: {
        ...copilotLoc,
        type: isCrash ? ('DEBUFF' as const) : ('BUFF' as const),
        icon: Bot,
        colorClass: isCrash
          ? 'text-rose-900 border-rose-500 bg-rose-100'
          : 'text-sky-900 border-sky-400 bg-sky-100',
      },
    });

    // 4 Bug Diagnostik AI (Noticeable Debuff di Status Bar)
    if (run?.activeAiIssues && run.activeAiIssues.length > 0) {
      for (const issue of run.activeAiIssues) {
        if (issue === 'HALLUCINATION') {
          const loc = dyn(
            'ai_issue_hallucination',
            'Debuff AI: Halusinasi Bobot Model',
            'Bobot model AI terdistorsi: Output pengerjaan tugas di Slot 2 berisiko mengalami anomali (-2~4 Progres) dan menambah +1 sel kosong Sudoku saat debug.'
          );
          items.push({
            key: 'ai_issue_hallucination',
            name: loc.title,
            turns: 1,
            meta: {
              ...loc,
              type: 'DEBUFF' as const,
              icon: Brain,
              colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
            },
          });
        } else if (issue === 'API_ERROR') {
          const loc = dyn(
            'ai_issue_api_error',
            'Debuff AI: API Error Overload',
            'Gateway API cloud AI timeout / rate limit: AI Co-Pilot berhenti memproses tugas (0 progres) dan menambah +1 sel kosong Sudoku saat debug.'
          );
          items.push({
            key: 'ai_issue_api_error',
            name: loc.title,
            turns: 1,
            meta: {
              ...loc,
              type: 'DEBUFF' as const,
              icon: AlertTriangle,
              colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
            },
          });
        } else if (issue === 'LOW_PERFORM') {
          const loc = dyn(
            'ai_issue_low_perform',
            'Debuff AI: Thermal Throttling',
            'VRAM komputasi lab panas / throttling: Kecepatan pengerjaan tugas AI di Slot 2 dipotong 50% dan menambah +1 sel kosong Sudoku saat debug.'
          );
          items.push({
            key: 'ai_issue_low_perform',
            name: loc.title,
            turns: 1,
            meta: {
              ...loc,
              type: 'DEBUFF' as const,
              icon: Zap,
              colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
            },
          });
        } else if (issue === 'DISCONNECT') {
          const loc = dyn(
            'ai_issue_disconnect',
            'Debuff AI: Socket Disconnect',
            'Koneksi socket sub-agent ke server lab kampus putus: Pasif continuous pemahaman AI tidak masuk (0 pemahaman) dan menambah +2 sel kosong Sudoku saat debug.'
          );
          items.push({
            key: 'ai_issue_disconnect',
            name: loc.title,
            turns: 2,
            meta: {
              ...loc,
              type: 'DEBUFF' as const,
              icon: AlertOctagon,
              colorClass: 'text-rose-900 border-rose-500 bg-rose-100',
            },
          });
        }
      }
    }
  }

  // --- CHR-11 Nindya ---
  if (characterId === 'CHR-11') {
    if (isDraftingFatigued(stress, mentalBurden)) {
      const loc = dyn(
        'nindya_drafting_fatigue',
        'Kelelahan Menggambar Maket',
        'Tangan lelah sehabis maraton studio: Kartu teknik studio berikutnya memerlukan tambahan 1 Energi.'
      );
      items.push({
        key: 'nindya_drafting_fatigue',
        name: loc.title,
        turns: 1,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: Flame,
          colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
        },
      });
    }

    const isScaleLocked = Boolean(run?.scaleLockActive);
    const isStudio = Boolean(run?.isStudioCharrette);
    const isHangover = Boolean(run?.isStudioHangover);

    if (isScaleLocked) {
      const loc = dyn(
        'nindya_scale_lock',
        'Scale Lock (Studio Dasar)',
        'Bimbingan ketat dosen: Kamu wajib menyelesaikan dan mengumpulkan seluruh 3 tugas Kecil studio sebelum diizinkan menyentuh tugas skala Sedang, Besar, atau Tugas Akhir.'
      );
      items.push({
        key: 'nindya_scale_lock',
        name: loc.title,
        turns: 0,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: AlertTriangle,
          colorClass: 'text-amber-900 border-amber-500 bg-amber-100',
        },
      });
    }

    const bonusPct = mentalBurden >= 6 ? 50 : mentalBurden >= 3 ? 25 : 0;
    const gritLoc = dyn(
      'nindya_daya_dukung',
      `Daya Dukung Arsitektur (+${bonusPct}% Progres)`,
      `Ketahanan mahasiswa arsitektur: Semakin tinggi beban mental dari tugas di meja, semakin cepat progres pengerjaan karya (Beban ${mentalBurden}/6 -> Bonus +${bonusPct}%).`,
      { bonusPct, mentalBurden }
    );
    items.push({
      key: 'nindya_daya_dukung',
      name: gritLoc.title,
      turns: bonusPct,
      meta: {
        ...gritLoc,
        type: 'BUFF' as const,
        icon: Sparkles,
        colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
      },
    });

    if (isStudio) {
      const loc = dyn(
        'nindya_studio_charrette',
        'Studio Charrette (Fokus Immortal)',
        'Studio maket arsitektur berlangsung: Energi tidak berkurang (biaya 0), Joy terkunci di 1, dan Stres terkunci di 9. Hanya 5 kartu terpilih yang bisa dimainkan hari ini.'
      );
      items.push({
        key: 'nindya_studio_charrette',
        name: loc.title,
        turns: 0,
        meta: {
          ...loc,
          type: 'SPECIAL' as const,
          icon: Sparkles,
          colorClass: 'text-purple-900 border-purple-500 bg-purple-100',
        },
      });
    }

    if (isHangover) {
      const loc = dyn(
        'nindya_studio_hangover',
        'Studio Hangover (1 Siklus Penuh)',
        'Efek samping begadang maraton di studio: Energi maksimal dibatasi 5, Joy maksimal dibatasi 5, dan Stres minimal 5 sepanjang hari.'
      );
      items.push({
        key: 'nindya_studio_hangover',
        name: loc.title,
        turns: 0,
        meta: {
          ...loc,
          type: 'DEBUFF' as const,
          icon: Flame,
          colorClass: 'text-stone-800 border-stone-400 bg-stone-200',
        },
      });
    }
  }

  // --- CHR-12 Pia ---
  if (characterId === 'CHR-12' && run?.piaActiveReaction) {
    const reactionKey = run.piaActiveReaction;
    const def = Object.values(REACTION_DEFINITIONS).find((r) => r.key === reactionKey || r.name === reactionKey);
    const rName = def?.name ?? reactionKey;
    const pos = def?.positiveEffect ?? '+ Efek Katalis Aktif';
    const neg = def?.negativeEffect ?? '- Efek Samping Beban Aktif';
    const isExtinguished = (reactionKey === 'leChatelierEquilibrium' || reactionKey === 'leChatelierDynamicEquilibrium') && Boolean(run?.isLeChatelierExtinguished);
    const ch = run?.piaActiveChapter ?? 1;

    const katLoc = dyn(
      'pia_reaction_katalis',
      isExtinguished ? `Katalis Kimia: ${rName} [PADAM]` : `Katalis Kimia: ${rName} (Katalis)`,
      isExtinguished
        ? '⚠️ Seluruh buff padam sementara selama Stres >= 8, dan pulih otomatis jika Stres turun di bawah 8.'
        : `Efek Katalis Chapter ${ch}: ${pos}`,
      { rName, chapter: ch, pos, isExtinguished: isExtinguished ? 1 : 0 }
    );
    items.push({
      key: 'pia_reaction_katalis',
      name: katLoc.title,
      turns: 0,
      meta: {
        ...katLoc,
        type: isExtinguished ? ('DEBUFF' as const) : ('BUFF' as const),
        icon: isExtinguished ? AlertTriangle : FlaskConical,
        colorClass: isExtinguished
          ? 'text-stone-700 border-stone-400 bg-stone-200 line-through opacity-80'
          : 'text-emerald-900 border-emerald-400 bg-emerald-100',
      },
    });

    const toxLoc = dyn(
      'pia_reaction_beban',
      `Beban Toksik: ${rName} (Toksisitas)`,
      `Efek Samping Chapter ${ch}: ${neg}`,
      { rName, chapter: ch, neg }
    );
    items.push({
      key: 'pia_reaction_beban',
      name: toxLoc.title,
      turns: 0,
      meta: {
        ...toxLoc,
        type: 'DEBUFF' as const,
        icon: AlertTriangle,
        colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
      },
    });
  }

  // --- CHR-13 Seruni ---
  if (characterId === 'CHR-13' && run) {
    const slotLen = (run.seruniScoreSlots ?? []).length;
    const isScoreReady = Boolean(run.seruniIsScoreReady);
    const overchargeJoy = run.seruniOverchargeJoy ?? 0;
    const fatigueTurns = run.seruniPostConcertFatigueTurns ?? 0;

    const melodyLoc = dyn(
      'seruni_magical_melody',
      slotLen === 6 ? 'Partitur 6/7 — 1 Not Lagi Meledak!' : `Magical Melody (${slotLen}/7 Nada)`,
      slotLen === 6
        ? 'Partitur sudah terisi 6/7! Memainkan 1 kartu bernada lagi langsung mengaktifkan Ledakan Partitur (not ke-7 hingga ke-1 berbunyi berurutan)!'
        : `Partitur terisi ${slotLen}/7 not musik. Sekitar 60% kartu di tangan membawa not acak (Do–Si), dan tiap not unik baru memberi +1 Energi & +1 Joy. Not ke-7 langsung memicu Ledakan Partitur (7→1) otomatis!`,
      { count: slotLen, ready: isScoreReady ? 1 : 0 }
    );
    items.push({
      key: 'seruni_magical_melody',
      name: melodyLoc.title,
      turns: 0,
      meta: {
        ...melodyLoc,
        type: 'SPECIAL' as const,
        icon: Music,
        colorClass: isScoreReady
          ? 'text-amber-950 border-amber-500 bg-amber-200'
          : 'text-amber-900 border-amber-400 bg-amber-100',
      },
    });

    if (overchargeJoy > 0) {
      const ocLoc = dyn(
        'seruni_overcharge_joy',
        `Cadangan Joy (+${overchargeJoy})`,
        `Perisai Cadangan Joy sebesar +${overchargeJoy} siap menyerap penurunan Joy negatif terlebih dahulu sebelum mengurangi Joy utama.`,
        { amount: overchargeJoy }
      );
      items.push({
        key: 'seruni_overcharge_joy',
        name: ocLoc.title,
        turns: 0,
        badgeText: `+${overchargeJoy}`,
        meta: {
          ...ocLoc,
          type: 'BUFF' as const,
          icon: Sparkles,
          colorClass: 'text-emerald-900 border-emerald-400 bg-emerald-100',
        },
      });
    }

    if (fatigueTurns > 0) {
      const fatLoc = dyn(
        'seruni_post_concert_fatigue',
        `Pasca-Konser Lelah (${fatigueTurns}b)`,
        'Kelelahan pasca-konser: pilihan kartu di tangan berkurang -1 dan pemulihan Energi dari istirahat dibatasi maksimal +1.',
        { turns: fatigueTurns }
      );
      items.push({
        key: 'seruni_post_concert_fatigue',
        name: fatLoc.title,
        turns: fatigueTurns,
        meta: {
          ...fatLoc,
          type: 'DEBUFF' as const,
          icon: AlertTriangle,
          colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
        },
      });
    }

    if ((run.stats?.stress ?? 0) >= 10) {
      const gugupLoc = dyn(
        'seruni_gugup_panggung',
        'Gugup Panggung (Stres 10)',
        'Stres mencapai batas maksimal: kartu teknik belajar tidak dapat menghasilkan not musik hingga Stres kembali turun di bawah 10.',
        {}
      );
      items.push({
        key: 'seruni_gugup_panggung',
        name: gugupLoc.title,
        turns: 0,
        meta: {
          ...gugupLoc,
          type: 'DEBUFF' as const,
          icon: AlertOctagon,
          colorClass: 'text-rose-900 border-rose-500 bg-rose-100',
        },
      });
    }

    const sarasvatiStacks = run.seruniSarasvatiStacks ?? 0;
    const sarasvati = calcSeruniSarasvatiBonus(sarasvatiStacks, run.stats?.stress ?? 0);
    const sarasvatiLoc = dyn(
      'seruni_sarasvati',
      `Sarasvati (${sarasvatiStacks} Stack · ${sarasvati.effectivenessPct}%)`,
      `Pasif permanen Sarasvati: +1 stack tiap not dimainkan & +3 bonus stack saat Ledakan Partitur (1 siklus = 10 stack). Efektivitas dipengaruhi Stres (0–3: 100%, 4–6: 75%, 7–9: 50%, 10: 25%). Boost aktif: +${sarasvati.perCardBonus} Pemahaman & +${sarasvati.perCardBonus} Progres per kartu.`,
      { stacks: sarasvatiStacks, pct: sarasvati.effectivenessPct, bonus: sarasvati.perCardBonus }
    );
    items.push({
      key: 'seruni_sarasvati',
      name: sarasvatiLoc.title,
      turns: 0,
      badgeText: String(sarasvatiStacks),
      meta: {
        ...sarasvatiLoc,
        type: 'BUFF' as const,
        icon: Sparkles,
        colorClass:
          sarasvatiStacks > 0
            ? 'text-teal-900 border-teal-500 bg-teal-100'
            : 'text-stone-700 border-stone-400 bg-stone-100',
      },
    });
  }

  // --- CHR-22 Bhumi (Mindfulness) ---
  if (characterId === 'CHR-22') {
    const loc = dyn(
      'bhumi_mindfulness',
      'Mindfulness (Peredam Stres)',
      'Kenaikan Stres > +3 ditahan di +3 dan kelebihannya otomatis menjadi Energi & Joy. Tugas Besar/TA -20% progres dasar, tugas baru +1 Stres, dan Joy positif -1.',
      {}
    );
    items.push({
      key: 'bhumi_mindfulness',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'SPECIAL' as const,
        icon: Brain,
        colorClass: 'text-amber-900 border-amber-400 bg-amber-100',
      },
    });
  }

  // --- CHR-23 Rasheed (Friendly Companion) ---
  if (characterId === 'CHR-23' && run) {
    const pinnedIds = run.pinnedTaskIds ?? [];
    const target =
      (run.selectedTaskId ? run.activeTasks.find((t) => t.id === run.selectedTaskId && t.status === 'ACTIVE') : undefined) ??
      pinnedIds.map((pid) => run.activeTasks.find((t) => t.id === pid && t.status === 'ACTIVE')).find(Boolean);
    const und = target ? (run.courseUnderstanding[target.course] ?? 0) : 0;
    const aiProg = calcRasheedEasyAiProgress(und);
    const loc = dyn(
      'rasheed_friendly_companion',
      `Friendly Companion (+${aiProg} Progres/Babak)`,
      `Asisten AI membantu mencicil +${aiProg} Progres otomatis setiap pergantian babak (berdasarkan Pemahaman matkul). Perolehan Pemahaman -30% & Beban Mental +1 per tugas.`,
      { aiProg }
    );
    items.push({
      key: 'rasheed_friendly_companion',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: 'SPECIAL' as const,
        icon: Bot,
        colorClass: 'text-cyan-900 border-cyan-400 bg-cyan-100',
      },
    });
  }

  // --- CHR-24 Nindya (Resilient Builder) ---
  if (characterId === 'CHR-24' && run) {
    const uncollected = calcNindyaEasyUncollectedBonus(run.activeTasks ?? []);
    const pinnedCount = (run.pinnedTaskIds ?? []).filter((id) =>
      run.activeTasks?.some((t) => t.id === id && t.status === 'ACTIVE')
    ).length;
    const isLowDesk = pinnedCount < 2;
    const loc = dyn(
      'nindya_resilient_builder',
      `Resilient Builder (+${uncollected} Progres)`,
      `Bonus +${uncollected} Progres dari tugas belum dikumpul & +1 Energi saat tugas tuntas. Meja < 2 tugas: biaya kartu +2⚡ (${isLowDesk ? 'AKTIF SEKARANG' : 'Aman'}). Asistensi otomatis di 50%/75% (TA: 25%/50%/75%/90%).`,
      { uncollected, isLowDesk: isLowDesk ? 1 : 0 }
    );
    items.push({
      key: 'nindya_resilient_builder',
      name: loc.title,
      turns: 0,
      meta: {
        ...loc,
        type: isLowDesk ? ('DEBUFF' as const) : ('SPECIAL' as const),
        icon: Zap,
        colorClass: isLowDesk
          ? 'text-rose-900 border-rose-400 bg-rose-100'
          : 'text-blue-900 border-blue-400 bg-blue-100',
      },
    });
  }

  // --- CHR-14 Senja (Memoire) ---
  if (characterId === 'CHR-14' && run) {
    const resPct = run.senjaResilienceBonusPct ?? 0;
    const resLoc = dyn(
      'senja_resilience',
      `Resiliensi (+${resPct}%)`,
      `Pasif Memoire: +1% Progres (+0.5% Pemahaman) tiap babak yang dilewati; mengunjungi babak masa lalu yang pernah dikunjungi menambah bonus lebih besar (+1.5%, +2%, dst., maks +80%). Akumulasi saat ini: +${resPct}%.`,
      { pct: resPct }
    );
    items.push({
      key: 'senja_resilience',
      name: resLoc.title,
      turns: 0,
      badgeText: `+${resPct}%`,
      meta: {
        ...resLoc,
        type: 'BUFF' as const,
        icon: Repeat,
        colorClass: 'text-amber-900 border-amber-500 bg-amber-100',
      },
    });

    const icebergStacks = run.senjaIcebergStacks ?? run.exhaustPile?.length ?? 0;
    const icebergFlat = calcSenjaIcebergFlatBonus(run.exhaustPile);
    const iceLoc = dyn(
      'senja_iceberg',
      `Iceberg (+${icebergFlat} Flat · ${icebergStacks} Exhaust)`,
      `Pasif Iceberg: Setiap kartu yang masuk Exhaust Pile memberikan +2 FLAT Pemahaman & Progres per aksi belajar (tidak terpengaruh persentase lain). Saat ini ada ${icebergStacks} kartu ter-exhaust.`,
      { flat: icebergFlat, stacks: icebergStacks }
    );
    items.push({
      key: 'senja_iceberg',
      name: iceLoc.title,
      turns: 0,
      badgeText: icebergFlat > 0 ? `+${icebergFlat}` : '0',
      meta: {
        ...iceLoc,
        type: 'BUFF' as const,
        icon: Snowflake,
        colorClass: icebergFlat > 0 ? 'text-sky-900 border-sky-500 bg-sky-100' : 'text-stone-700 border-stone-400 bg-stone-100',
      },
    });

    if ((run.senjaRuminationTurnsLeft ?? 0) > 0) {
      const rumTurns = run.senjaRuminationTurnsLeft ?? 0;
      const rumLoc = dyn(
        'senja_rumination',
        `Ruminasi (${rumTurns} Babak)`,
        `Pasca-Nostalgia (${rumTurns} babak tersisa): Ukuran tangan +2 (5 kartu), setiap kartu yang dimainkan langsung masuk Exhaust, dan 1 kartu Pikiran Negatif unik pasti muncul setiap babak.`,
        { turns: rumTurns }
      );
      items.push({
        key: 'senja_rumination',
        name: rumLoc.title,
        turns: rumTurns,
        meta: {
          ...rumLoc,
          type: 'SPECIAL' as const,
          icon: Camera,
          colorClass: 'text-indigo-900 border-indigo-500 bg-indigo-100',
        },
      });
    }

    if ((run.senjaRuminationTurnsLeft ?? 0) > 0 && run.senjaMemoryTaggedActive) {
      const memLoc = dyn(
        'senja_memori_tag',
        'Memori Aktif (Kartu Tangan)',
        'Semua kartu teknik mendapat tag Memori selama Ruminasi: seluruh efek menjadi 3× lipat! Jika Stres <= Biaya Energi, menjadi Memori Positif; jika Stres > Biaya Energi, menjadi Memori Terkutuk (tetap 3× lalu langsung masuk Exhaust saat dimainkan).',
        {}
      );
      items.push({
        key: 'senja_memori_tag',
        name: memLoc.title,
        turns: 0,
        meta: {
          ...memLoc,
          type: 'SPECIAL' as const,
          icon: Sparkles,
          colorClass: 'text-cyan-900 border-cyan-500 bg-cyan-100',
        },
      });
    }

    if ((run.senjaRuminationTurnsLeft ?? 0) === 0 && (run.senjaMemorabiliaLockedHand?.turnsLeft ?? 0) > 0) {
      const mTurns = run.senjaMemorabiliaLockedHand?.turnsLeft ?? 0;
      const mLoc = dyn(
        'senja_memorabilia_lock',
        `Memorabilia: Tangan Terkunci (${mTurns} Babak)`,
        `Kombinasi kartu di tangan saat ini terkunci dan terus kembali selama ${mTurns} babak berikutnya.`,
        { turns: mTurns }
      );
      items.push({
        key: 'senja_memorabilia_lock',
        name: mLoc.title,
        turns: mTurns,
        meta: {
          ...mLoc,
          type: 'DEBUFF' as const,
          icon: AlertTriangle,
          colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
        },
      });
    }

    if ((run.senjaRuminationTurnsLeft ?? 0) === 0 && (run.senjaHelplessnessLockTurns ?? 0) > 0) {
      const hTurns = run.senjaHelplessnessLockTurns ?? 0;
      const hLoc = dyn(
        'senja_helplessness_lock',
        `Learned Helplessness: Energi 3 (${hTurns} Babak)`,
        `Energi terkunci tetap di angka 3 selama ${hTurns} babak tersisa akibat pikiran ketidakberdayaan.`,
        { turns: hTurns }
      );
      items.push({
        key: 'senja_helplessness_lock',
        name: hLoc.title,
        turns: hTurns,
        meta: {
          ...hLoc,
          type: 'DEBUFF' as const,
          icon: AlertOctagon,
          colorClass: 'text-rose-900 border-rose-500 bg-rose-100',
        },
      });
    }

    if ((run.senjaRuminationTurnsLeft ?? 0) > 0 && run.senjaClaustrumActiveThisTurn) {
      const clLoc = dyn(
        'senja_claustrum',
        'Claustrum: Semua Kartu akan Exhaust',
        'Efek Ruminasi Claustrophobia: Setelah aksi babak ini selesai, seluruh kartu teknik di tanganmu langsung masuk Exhaust Pile.',
        {}
      );
      items.push({
        key: 'senja_claustrum',
        name: clLoc.title,
        turns: 1,
        meta: {
          ...clLoc,
          type: 'DEBUFF' as const,
          icon: AlertTriangle,
          colorClass: 'text-indigo-900 border-indigo-500 bg-indigo-100',
        },
      });
    }

    if ((run.senjaRuminationTurnsLeft ?? 0) === 0 && (run.senjaNextTurnSingleTechOnly || run.senjaNextTurnNoTechCards)) {
      const lockLoc = dyn(
        run.senjaNextTurnNoTechCards ? 'senja_avoidant_lock' : 'senja_claustrophobia_lock',
        run.senjaNextTurnNoTechCards ? 'Avoidant: Tanpa Kartu Teknik' : 'Claustrophobia: Hanya 1 Kartu Teknik',
        run.senjaNextTurnNoTechCards
          ? 'Kamu tidak menarik kartu teknik pada babak berikutnya dan harus Istirahat Sejenak untuk memulihkan diri.'
          : 'Hanya 1 kartu teknik yang akan ditarik pada babak berikutnya (bebas kartu Pikiran Negatif / Kesesatan Logika).',
        {}
      );
      items.push({
        key: run.senjaNextTurnNoTechCards ? 'senja_avoidant_lock' : 'senja_claustrophobia_lock',
        name: lockLoc.title,
        turns: 1,
        meta: {
          ...lockLoc,
          type: 'DEBUFF' as const,
          icon: HeartCrack,
          colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
        },
      });
    }

    if ((run.senjaRuminationTurnsLeft ?? 0) === 0 && (run.senjaTitledFlatOnlyTurns ?? 0) > 0) {
      const tTurns = run.senjaTitledFlatOnlyTurns ?? 0;
      const tLoc = dyn(
        'senja_titled_flat',
        `Titled: Tanpa Efek Khusus (${tTurns} Babak)`,
        `Kartu teknik hanya memberikan angka dasar statis tanpa efek khusus tambahan selama ${tTurns} babak tersisa.`,
        { turns: tTurns }
      );
      items.push({
        key: 'senja_titled_flat',
        name: tLoc.title,
        turns: tTurns,
        meta: {
          ...tLoc,
          type: 'DEBUFF' as const,
          icon: Tag,
          colorClass: 'text-stone-900 border-stone-500 bg-stone-200',
        },
      });
    }

    for (const titleKey of run.senjaPermanentTitles ?? []) {
      const meta = SENJA_TITLES_META[titleKey];
      const titleLoc = dyn(
        `senja_title_${titleKey}`,
        `Gelar: ${meta.name}`,
        meta.effectDesc,
        {}
      );
      items.push({
        key: `senja_title_${titleKey}`,
        name: titleLoc.title,
        turns: 0,
        meta: {
          ...titleLoc,
          type: 'DEBUFF' as const,
          icon: Tag,
          colorClass: 'text-stone-900 border-stone-700 bg-stone-200',
        },
      });
    }
  }

  // --- CHR-15 Karsa (Seven Deadly Sins & Finale Performance) ---
  if (characterId === 'CHR-15' && run) {
    const activeMask = run.karsaActiveMask ?? null;
    const isFinale = Boolean(run.karsaIsInFinale);
    const idStacks = run.karsaIdStacks ?? 0;
    const superegoStacks = run.karsaSuperegoStacks ?? 0;
    const egoStacks = run.karsaEgoStacks ?? 0;
    const fp = calcKarsaFpCounter(idStacks, superegoStacks, egoStacks);

    if (activeMask) {
      const sinName = t(`karsa.sin_${activeMask}_name`, undefined, locale);
      const sinPos = t(`karsa.sin_${activeMask}_pos`, undefined, locale);
      const sinNeg = t(`karsa.sin_${activeMask}_neg`, undefined, locale);
      const maskLoc = dyn(
        'karsa_active_mask',
        isFinale ? `Topeng Finale: ${sinName} (Bebas Penalti)` : `Topeng Aktif: ${sinName}`,
        isFinale ? `Kekuatan (+): ${sinPos}. Efek negatif dinonaktifkan selama Finale Performance.` : `Kekuatan (+): ${sinPos} · Beban (-): ${sinNeg}`,
        { sin: sinName, pos: sinPos, neg: sinNeg, finale: isFinale ? 1 : 0 }
      );
      items.push({
        key: 'karsa_active_mask',
        name: maskLoc.title,
        turns: isFinale ? (run.karsaFinaleTurnsLeft ?? 0) : 0,
        badgeText: isFinale ? 'BUFF' : undefined,
        meta: {
          ...maskLoc,
          type: isFinale ? ('BUFF' as const) : ('SPECIAL' as const),
          icon: Drama,
          customImageSrc: KARSA_MASK_ICONS[activeMask],
          karsaSin: activeMask,
          colorClass: isFinale
            ? 'text-emerald-950 border-emerald-600 bg-emerald-100'
            : 'text-amber-950 border-amber-500 bg-amber-100',
        },
      });
    }

    if (!run.karsaFpTriggered || isFinale) {
      const fpLoc = dyn(
        'karsa_freud_fp',
        isFinale
          ? `Final Performance (${run.karsaFinalePoolProgress ?? 0}P / ${run.karsaFinalePoolUnderstanding ?? 0}U)`
          : `Final Performance (${fp}/${KARSA_FP_THRESHOLD} Stack)`,
        isFinale
          ? `Berjalan di luar waktu normal. Semua Progres & Pemahaman (${(run.karsaFinalePoolProgress ?? 0) + (run.karsaFinalePoolUnderstanding ?? 0)}) serta Vitalitas (${run.karsaFinalePoolVitality ?? 0}) ditampung eksitu untuk diledakkan acak + Overcharge!`
          : `Id: ${idStacks} · Superego: ${superegoStacks} · Ego: ${egoStacks}. Total Stack Final Performance = Id + Superego + Ego (${fp}/${KARSA_FP_THRESHOLD} Stack).`,
        {
          fp,
          threshold: KARSA_FP_THRESHOLD,
          id: idStacks,
          superego: superegoStacks,
          ego: egoStacks,
          prog: run.karsaFinalePoolProgress ?? 0,
          und: run.karsaFinalePoolUnderstanding ?? 0,
          finale: isFinale ? 1 : 0,
        }
      );
      items.push({
        key: 'karsa_freud_fp',
        name: fpLoc.title,
        turns: isFinale ? (run.karsaFinaleTurnsLeft ?? 0) : 0,
        badgeText: isFinale ? 'FINALE' : `${fp}/${KARSA_FP_THRESHOLD}`,
        meta: {
          ...fpLoc,
          type: 'SPECIAL' as const,
          icon: Sparkles,
          colorClass: isFinale
            ? 'text-amber-950 border-amber-600 bg-amber-200'
            : 'text-emerald-950 border-emerald-500 bg-emerald-100',
        },
      });
    }
  }

  if ((run?.exhaustPile?.length ?? 0) > 0) {
    const exhaustCount = run!.exhaustPile.length;
    const exLoc = dyn(
      'exhausted_cards_summary',
      `Catatan Hangus (${exhaustCount} Kartu)`,
      `Sebanyak ${exhaustCount} kartu belajar telah ter-exhaust permanen dan keluar dari deck selama sisa semester ini. Buka menu Kartu di sisi kanan untuk melihat kartu apa saja yang hangus.`,
      { count: exhaustCount }
    );
    items.push({
      key: 'exhausted_cards_summary',
      name: exLoc.title,
      turns: 0,
      badgeText: `${exhaustCount}`,
      meta: {
        ...exLoc,
        type: 'DEBUFF' as const,
        icon: FileX,
        colorClass: 'text-rose-900 border-rose-400 bg-rose-100',
      },
    });
  }

  if (items.length === 0) return null;

  const MAX_VISIBLE_CONDITIONS = 5;
  const PRIORITY_VISIBLE_KEYS = new Set(['karsa_active_mask', 'karsa_freud_fp', 'exhausted_cards_summary']);
  const visibleItems =
    items.length <= MAX_VISIBLE_CONDITIONS
      ? items
      : (() => {
          const priorityItems = items.filter((it) => PRIORITY_VISIBLE_KEYS.has(it.key));
          const regularItems = items.filter((it) => !PRIORITY_VISIBLE_KEYS.has(it.key));
          const remainingSlots = Math.max(0, MAX_VISIBLE_CONDITIONS - priorityItems.length);
          return [...priorityItems, ...regularItems.slice(0, remainingSlots)];
        })();
  const visibleSet = new Set(visibleItems.map((it) => it.key));
  const overflowItems = items.filter((it) => !visibleSet.has(it.key));

  return (
    <div className="flex items-center gap-2 relative select-none">
      {visibleItems.map((item) => {
        const Icon = item.meta.icon;

        return (
          <div
            key={item.key}
            onClick={() => {
              if (item.key.startsWith('ai_issue_')) {
                soundManager.playCue('warning');
                useGameStore.getState().openSudokuDebug();
              } else if (item.key === 'karsa_active_mask' || item.key === 'karsa_freud_fp') {
                soundManager.playCue('open');
                setHoveredKey(null);
                setIsKarsaGuideOpen(true);
              }
            }}
            onMouseEnter={() => {
              setIsOverflowOpen(false);
              setHoveredKey(item.key);
            }}
            onMouseLeave={() => setHoveredKey(null)}
            className={`relative w-12 h-12 rounded-xl border flex items-center justify-center cursor-pointer transition-transform hover:scale-105 ${item.meta.colorClass}`}
          >
            {item.meta.customImageSrc ? (
              <img
                src={item.meta.customImageSrc}
                alt={item.meta.title}
                className="w-8 h-8 object-contain pointer-events-none"
                draggable={false}
              />
            ) : (
              <Icon size={22} />
            )}

            {(item.turns > 0 || item.badgeText !== undefined) && (
              <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 bg-[var(--color-coffee-dark)] border border-[var(--color-paper-cream)] rounded-full text-xs font-black text-[var(--color-paper-cream)] leading-none">
                {item.badgeText ?? item.turns}
              </span>
            )}

            {/* Flat Paper Popover Tooltip (Muncul ke Bawah Drop-down, 100% Solid & Bebas Terpotong) */}
            {hoveredKey === item.key && (
              <div className="absolute top-full mt-3 left-0 z-[100] w-[420px] pointer-events-none text-left select-none drop-shadow-xl">
                <div className="w-full bg-[#FAF6EE] border-2 border-[var(--color-coffee-roast)] rounded-xl p-4 space-y-2 shadow-xl relative">
                  {/* Panah Indikator ke Atas */}
                  <div className="absolute -top-1.5 left-4 w-3.5 h-3.5 bg-[#FAF6EE] border-t-2 border-l-2 border-[var(--color-coffee-roast)] rotate-45" />

                  <div className="flex items-center justify-between border-b border-[var(--color-coffee-roast)]/20 pb-1.5 relative z-10 gap-2">
                    <span className="font-black text-base text-[var(--color-ink)] truncate">
                      {item.meta.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-black tracking-wider uppercase shrink-0 ${
                        item.meta.type === 'BUFF'
                          ? 'bg-emerald-100 border border-emerald-300 text-emerald-800'
                          : item.meta.type === 'SPECIAL'
                          ? 'bg-amber-100 border border-amber-300 text-amber-800'
                          : 'bg-rose-100 border border-rose-300 text-rose-800'
                      }`}
                    >
                      {CONDITION_TYPE_BADGE_LABELS[locale][item.meta.type]}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-ink)] font-semibold leading-relaxed relative z-10 whitespace-pre-line">
                    {item.meta.desc}
                  </p>
                  {item.key === 'karsa_active_mask' && item.meta.karsaSin && run && (
                    <div className="pt-1.5 space-y-1.5 border-t border-[var(--color-coffee-roast)]/15 relative z-10">
                      <div className="px-2.5 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#10B981]/70 text-[#065F46] text-xs font-bold leading-snug flex items-start gap-1.5">
                        <Sparkles size={13} className="shrink-0 mt-0.5 text-[#059669]" />
                        <span>{t(`karsa.sin_${item.meta.karsaSin}_pos`, undefined, locale)}</span>
                      </div>
                      <div
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold leading-snug flex items-start gap-1.5 ${
                          run.karsaIsInFinale
                            ? 'bg-[#F5EFE6] border-[#CBB59D] text-[#78716C] line-through'
                            : 'bg-[#FFF1F2] border-[#FB7185] text-[#9F1239]'
                        }`}
                      >
                        <Flame size={13} className="shrink-0 mt-0.5" />
                        <span>
                          {run.karsaIsInFinale
                            ? t('karsa.debuffNegated', undefined, locale)
                            : t(`karsa.sin_${item.meta.karsaSin}_neg`, undefined, locale)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold text-[#92400E] pt-0.5">
                        <BookOpen size={13} />
                        <span>{t('karsa.guideClickHint', undefined, locale)}</span>
                      </div>
                    </div>
                  )}
                  {item.key === 'karsa_freud_fp' && run && (
                    <div className="pt-1.5 space-y-2 border-t border-[var(--color-coffee-roast)]/15 relative z-10">
                      {!run.karsaIsInFinale && (() => {
                        const idS = run.karsaIdStacks ?? 0;
                        const supS = run.karsaSuperegoStacks ?? 0;
                        const egoS = run.karsaEgoStacks ?? 0;
                        const fpVal = calcKarsaFpCounter(idS, supS, egoS);
                        const pct = Math.min(100, Math.round((fpVal / KARSA_FP_THRESHOLD) * 100));
                        return (
                          <div className="w-full h-2.5 rounded-full bg-[#EADBCE] border border-[#8C6D53] overflow-hidden">
                            <div
                              className="h-full transition-all duration-300"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: fpVal >= KARSA_FP_THRESHOLD ? '#D97706' : '#15803D',
                              }}
                            />
                          </div>
                        );
                      })()}
                      <div className="grid grid-cols-3 gap-1.5">
                        <div className="px-2 py-1 rounded-md bg-[#FFF1F2] border border-[#FDA4AF] text-center">
                          <span className="block text-xs font-black text-[#9F1239] truncate">{t('karsa.idLabel', undefined, locale)}</span>
                          <span className="text-sm font-black text-[#881337]">{run.karsaIdStacks ?? 0}</span>
                        </div>
                        <div className="px-2 py-1 rounded-md bg-[#EFF6FF] border border-[#93C5FD] text-center">
                          <span className="block text-xs font-black text-[#1E40AF] truncate">{t('karsa.superegoLabel', undefined, locale)}</span>
                          <span className="text-sm font-black text-[#1E3A8A]">{run.karsaSuperegoStacks ?? 0}</span>
                        </div>
                        <div className="px-2 py-1 rounded-md bg-[#ECFDF5] border border-[#6EE7B7] text-center">
                          <span className="block text-xs font-black text-[#065F46] truncate">{t('karsa.egoLabel', undefined, locale)}</span>
                          <span className="text-sm font-black text-[#064E3B]">{run.karsaEgoStacks ?? 0}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold text-[#92400E]">
                        <BookOpen size={13} />
                        <span>{t('karsa.guideClickHint', undefined, locale)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {overflowItems.length > 0 && (
        <div
          className="relative"
          onMouseEnter={() => {
            setHoveredKey(null);
            setIsOverflowOpen(true);
          }}
          onMouseLeave={() => setIsOverflowOpen(false)}
        >
          <button
            type="button"
            aria-label={t('topBar.moreConditionsTitle', { count: overflowItems.length }, locale)}
            onClick={() => {
              soundManager.playSfx('click');
              setHoveredKey(null);
              setIsOverflowOpen((v) => !v);
            }}
            className="w-12 h-12 rounded-xl border-2 border-[var(--color-coffee-roast)] bg-[#F5EFE6] hover:bg-[#EADBCE] text-[var(--color-ink)] font-black text-sm flex items-center justify-center cursor-pointer transition-transform hover:scale-105 tabular-nums"
          >
            +{overflowItems.length}
          </button>

          {isOverflowOpen && (
            <div className="absolute top-full mt-3 left-0 z-[100] w-[480px] text-left select-none drop-shadow-xl pointer-events-auto">
              <div className="w-full bg-[#FAF6EE] border-2 border-[var(--color-coffee-roast)] rounded-xl p-4 space-y-2.5 shadow-xl relative">
                <div className="absolute -top-1.5 left-4 w-3.5 h-3.5 bg-[#FAF6EE] border-t-2 border-l-2 border-[var(--color-coffee-roast)] rotate-45" />
                <div className="flex items-center justify-between border-b border-[var(--color-coffee-roast)]/20 pb-1.5">
                  <span className="font-black text-sm uppercase tracking-wider text-[var(--color-ink)]">
                    {t('topBar.moreConditionsTitle', { count: overflowItems.length }, locale)}
                  </span>
                </div>
                <div className="max-h-[360px] overflow-y-auto custom-scrollbar pr-1 space-y-2">
                  {overflowItems.map((ov) => {
                    const OvIcon = ov.meta.icon;
                    return (
                      <div
                        key={ov.key}
                        className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#F5EFE6] border border-[#D4C3A3]"
                      >
                        <div className={`relative w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${ov.meta.colorClass}`}>
                          <OvIcon size={18} />
                          {(ov.turns > 0 || ov.badgeText !== undefined) && (
                            <span className="absolute -bottom-1 -right-1 px-1 py-0.5 bg-[var(--color-coffee-dark)] border border-[var(--color-paper-cream)] rounded-full text-xs font-black text-[var(--color-paper-cream)] leading-none">
                              {ov.badgeText ?? ov.turns}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-sm text-[var(--color-ink)] leading-snug">
                              {ov.meta.title}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-black tracking-wider uppercase shrink-0 ${
                                ov.meta.type === 'BUFF'
                                  ? 'bg-emerald-100 border border-emerald-300 text-emerald-800'
                                  : ov.meta.type === 'SPECIAL'
                                  ? 'bg-amber-100 border border-amber-300 text-amber-800'
                                  : 'bg-rose-100 border border-rose-300 text-rose-800'
                              }`}
                            >
                              {CONDITION_TYPE_BADGE_LABELS[locale][ov.meta.type]}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--color-ink-muted)] font-semibold leading-snug mt-0.5 whitespace-pre-line">
                            {ov.meta.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CHR-15 Karsa Playbill 7 Masks Guide Modal (Opened from Status Bar) */}
      <AnimatePresence>
        {isKarsaGuideOpen && characterId === 'CHR-15' && run && (
          <ModalBackdrop zIndex="z-[120]" onClose={() => setIsKarsaGuideOpen(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              className="w-[840px] max-w-[94vw] max-h-[86vh] flex flex-col bg-[#FAF6EE] border-2 border-[#3D2614] rounded-3xl shadow-2xl overflow-hidden select-none"
            >
              <div className="px-6 py-4 bg-[#3D2614] text-[#FAF6EE] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5">
                  <Drama size={20} className="text-[#FDE68A]" />
                  <h3 className="text-lg font-black tracking-tight">
                    {t('karsa.guideModalTitle', undefined, locale)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsKarsaGuideOpen(false)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FAF6EE] hover:bg-[#FEF3C7] text-[#241711] text-xs font-black uppercase flex items-center gap-1 cursor-pointer"
                >
                  <X size={16} />
                  <span>{t('karsa.guideClose', undefined, locale)}</span>
                </button>
              </div>

              <div className="p-5 overflow-y-auto custom-scrollbar space-y-3">
                {/* Live Freud Ledger & FP Meter */}
                <div className="p-3.5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] space-y-2.5">
                  {(() => {
                    const idS = run.karsaIdStacks ?? 0;
                    const supS = run.karsaSuperegoStacks ?? 0;
                    const egoS = run.karsaEgoStacks ?? 0;
                    const fpVal = calcKarsaFpCounter(idS, supS, egoS);
                    const pct = Math.min(100, Math.round((fpVal / KARSA_FP_THRESHOLD) * 100));
                    return (
                      <>
                        {run.karsaIsInFinale ? (
                          <div className="px-3 py-2 rounded-xl bg-[#FEF3C7] border-2 border-[#D97706] flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#92400E] uppercase tracking-wide">
                              <ShieldCheck size={14} />
                              {t('karsa.finaleBanner', { turns: KARSA_FINALE_TURNS + 1 - Math.max(1, run.karsaFinaleTurnsLeft ?? 1) }, locale)}
                            </span>
                            <span className="text-xs font-black text-[#78350F]">
                              {t('karsa.finalePoolStats', { prog: run.karsaFinalePoolProgress ?? 0, und: run.karsaFinalePoolUnderstanding ?? 0 }, locale)}
                            </span>
                          </div>
                        ) : (
                          <div>
                            <div className="flex items-center justify-between text-xs font-black text-[#3D2614] mb-1">
                              <span>{t('karsa.fpCounterLabel', undefined, locale)}</span>
                              <span className={fpVal >= KARSA_FP_THRESHOLD ? 'text-[#B45309]' : ''}>
                                {fpVal}/{KARSA_FP_THRESHOLD}{' '}
                                {fpVal >= KARSA_FP_THRESHOLD ? `· ${t('karsa.fpReadyTag', undefined, locale)}` : ''}
                              </span>
                            </div>
                            <div className="w-full h-2.5 rounded-full bg-[#EADBCE] border border-[#8C6D53] overflow-hidden">
                              <div
                                className="h-full transition-all duration-300"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: fpVal >= KARSA_FP_THRESHOLD ? '#D97706' : '#15803D',
                                }}
                              />
                            </div>
                          </div>
                        )}
                        <div className="grid grid-cols-3 gap-2">
                          <div className="px-2.5 py-1.5 rounded-lg bg-[#FFF1F2] border border-[#FDA4AF] text-center">
                            <span className="block text-xs font-black text-[#9F1239]">{t('karsa.idLabel', undefined, locale)}</span>
                            <span className="text-base font-black text-[#881337]">{idS}</span>
                          </div>
                          <div className="px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] border border-[#93C5FD] text-center">
                            <span className="block text-xs font-black text-[#1E40AF]">{t('karsa.superegoLabel', undefined, locale)}</span>
                            <span className="text-base font-black text-[#1E3A8A]">{supS}</span>
                          </div>
                          <div className="px-2.5 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#6EE7B7] text-center">
                            <span className="block text-xs font-black text-[#065F46]">{t('karsa.egoLabel', undefined, locale)}</span>
                            <span className="text-base font-black text-[#064E3B]">{egoS}</span>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#D97706] text-xs font-bold text-[#78350F]">
                  {t('karsa.fpFormulaHint', undefined, locale)}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {KARSA_SINS_ORDER.map((sin) => {
                    const m = KARSA_SINS_META[sin];
                    const isCurrent = run.karsaActiveMask === sin;
                    return (
                      <div
                        key={sin}
                        className="rounded-2xl border-2 p-3 flex items-start gap-3"
                        style={{
                          backgroundColor: isCurrent ? m.paperTintHex : '#F5EFE6',
                          borderColor: isCurrent ? m.borderHex : '#D4C3A3',
                        }}
                      >
                        <div
                          className="w-14 h-14 rounded-xl border-2 shrink-0 flex items-center justify-center p-1 bg-[#FAF6EE]"
                          style={{ borderColor: m.borderHex }}
                        >
                          <img
                            src={KARSA_MASK_ICONS[sin]}
                            alt={t(`karsa.sin_${sin}_name`, undefined, locale)}
                            className="w-11 h-11 object-contain"
                            draggable={false}
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-black text-[#2C1810]">
                              {t(`karsa.sin_${sin}_name`, undefined, locale)}
                            </span>
                            <span className="text-xs font-extrabold text-[#5C3D28]">
                              {t(`karsa.sin_${sin}_trig`, undefined, locale)}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-[#065F46] leading-snug">
                            + {t(`karsa.sin_${sin}_pos`, undefined, locale)}
                          </p>
                          <p className="text-xs font-bold text-[#9F1239] leading-snug">
                            − {t(`karsa.sin_${sin}_neg`, undefined, locale)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </ModalBackdrop>
        )}
      </AnimatePresence>
    </div>
  );
};
