// src/data/assetMap.ts - Asset Mapping Registry for Characters, Cards, and Backgrounds
import type { CharacterId, TechniqueId } from './types'

export const CHARACTER_ASSETS: Record<
  CharacterId,
  {
    name: string
    avatar: string
    sprite: string
    splash: string
    bg: string
    themeColor: string
    themeBorder: string
    tintBg: string
  }
> = {
  'CHR-01': {
    name: 'Raden',
    avatar: '/assets/char/avatars/avatar_chr_01_raden.webp',
    sprite: '/assets/char/sprites/sprite_chr_01_raden.webp',
    splash: '/assets/char/splash/splash_chr_01_raden.webp',
    bg: '/assets/char/bg/bg_chr_01_raden.webp',
    themeColor: '#f59e0b',
    themeBorder: 'border-amber-400/40',
    tintBg: 'bg-amber-500/10',
  },
  'CHR-02': {
    name: 'Nirmala',
    avatar: '/assets/char/avatars/avatar_chr_02_nirmala.webp',
    sprite: '/assets/char/sprites/sprite_chr_02_nirmala.webp',
    splash: '/assets/char/splash/splash_chr_02_nirmala.webp',
    bg: '/assets/char/bg/bg_chr_02_nirmala.webp',
    themeColor: '#6366f1',
    themeBorder: 'border-indigo-400/40',
    tintBg: 'bg-indigo-500/10',
  },
  'CHR-03': {
    name: 'Celyn',
    avatar: '/assets/char/avatars/avatar_chr_03_celyn.webp',
    sprite: '/assets/char/sprites/sprite_chr_03_celyn.webp',
    splash: '/assets/char/splash/splash_chr_03_celyn.webp',
    bg: '/assets/char/bg/bg_chr_03_celyn.webp',
    themeColor: '#f43f5e',
    themeBorder: 'border-rose-400/40',
    tintBg: 'bg-rose-500/10',
  },
  'CHR-04': {
    name: 'Fabian',
    avatar: '/assets/char/avatars/avatar_chr_04_fabian.webp',
    sprite: '/assets/char/sprites/sprite_chr_04_fabian.webp',
    splash: '/assets/char/splash/splash_chr_04_fabian.webp',
    bg: '/assets/char/bg/bg_chr_04_fabian.webp',
    themeColor: '#10b981',
    themeBorder: 'border-emerald-400/40',
    tintBg: 'bg-emerald-500/10',
  },
  'CHR-05': {
    name: 'Divan',
    avatar: '/assets/char/avatars/avatar_chr_05_divan.webp',
    sprite: '/assets/char/sprites/sprite_chr_05_divan.webp',
    splash: '/assets/char/splash/splash_chr_05_divan.webp',
    bg: '/assets/char/bg/bg_chr_05_divan.webp',
    themeColor: '#0ea5e9',
    themeBorder: 'border-sky-400/40',
    tintBg: 'bg-sky-500/10',
  },
  'CHR-06': {
    name: 'Sheva',
    avatar: '/assets/char/avatars/avatar_chr_06_sheva.webp',
    sprite: '/assets/char/sprites/sprite_chr_06_sheva.webp',
    splash: '/assets/char/splash/splash_chr_06_sheva.webp',
    bg: '/assets/char/bg/bg_chr_06_sheva.webp',
    themeColor: '#e11d48',
    themeBorder: 'border-rose-500/40',
    tintBg: 'bg-rose-950/20',
  },
  'CHR-07': {
    name: 'Bhumi',
    avatar: '/assets/char/avatars/avatar_chr_07_bhumi.webp',
    sprite: '/assets/char/sprites/sprite_chr_07_bhumi.webp',
    splash: '/assets/char/splash/splash_chr_07_bhumi.webp',
    bg: '/assets/char/bg/bg_chr_07_bhumi.webp',
    themeColor: '#c26724',
    themeBorder: 'border-amber-600/40',
    tintBg: 'bg-amber-600/10',
  },
  'CHR-08': {
    name: 'Mahika',
    avatar: '/assets/char/avatars/avatar_chr_08_mahika.webp',
    sprite: '/assets/char/sprites/sprite_chr_08_mahika.webp',
    splash: '/assets/char/splash/splash_chr_08_mahika.webp',
    bg: '/assets/char/bg/bg_chr_08_mahika.webp',
    themeColor: '#e11d48',
    themeBorder: 'border-rose-500/40',
    tintBg: 'bg-rose-500/10',
  },
  'CHR-09': {
    name: 'Rendra',
    avatar: '/assets/char/avatars/avatar_chr_09_rendra.webp',
    sprite: '/assets/char/sprites/sprite_chr_09_rendra.webp',
    splash: '/assets/char/splash/splash_chr_09_rendra.webp',
    bg: '/assets/char/bg/bg_chr_09_rendra.webp',
    themeColor: '#881337',
    themeBorder: 'border-red-950/40',
    tintBg: 'bg-red-950/20',
  },
  'CHR-10': {
    name: 'Rasheed',
    avatar: '/assets/char/avatars/avatar_chr_10_rasheed.webp',
    sprite: '/assets/char/sprites/sprite_chr_10_rasheed.webp',
    splash: '/assets/char/splash/splash_chr_10_rasheed.webp',
    bg: '/assets/char/bg/bg_chr_10_rasheed.webp',
    themeColor: '#06b6d4',
    themeBorder: 'border-cyan-400/40',
    tintBg: 'bg-cyan-500/10',
  },
  'CHR-11': {
    name: 'Nindya',
    avatar: '/assets/char/avatars/avatar_chr_11_nindya.webp',
    sprite: '/assets/char/sprites/sprite_chr_11_nindya.webp',
    splash: '/assets/char/splash/splash_chr_11_nindya.webp',
    bg: '/assets/char/bg/bg_chr_11_nindya.webp',
    themeColor: '#2563eb',
    themeBorder: 'border-blue-500/40',
    tintBg: 'bg-blue-500/10',
  },
  'CHR-12': {
    name: 'Pia',
    avatar: '/assets/char/avatars/avatar_chr_12_pia.webp',
    sprite: '/assets/char/sprites/sprite_chr_12_pia.webp',
    splash: '/assets/char/splash/splash_chr_12_pia.webp',
    bg: '/assets/char/bg/bg_chr_12_pia.webp',
    themeColor: '#9333ea',
    themeBorder: 'border-purple-500/40',
    tintBg: 'bg-purple-500/10',
  },
  'CHR-13': {
    name: 'Seruni',
    avatar: '/assets/char/avatars/avatar_chr_13_seruni.webp',
    sprite: '/assets/char/sprites/sprite_chr_13_seruni.webp',
    splash: '/assets/char/splash/splash_chr_13_seruni.webp',
    bg: '/assets/char/bg/bg_chr_13_seruni.webp',
    themeColor: '#d97706',
    themeBorder: 'border-amber-500/50',
    tintBg: 'bg-amber-100/25',
  },
  'CHR-14': {
    name: 'Senja',
    avatar: '/assets/char/avatars/avatar_chr_14_senja.webp',
    sprite: '/assets/char/sprites/sprite_chr_14_senja.webp',
    splash: '/assets/char/splash/splash_chr_14_senja.webp',
    bg: '/assets/char/bg/bg_chr_14_senja.webp',
    themeColor: '#ea580c',
    themeBorder: 'border-orange-500/40',
    tintBg: 'bg-orange-500/10',
  },
  'CHR-15': {
    name: 'Karsa',
    avatar: '/assets/char/avatars/avatar_chr_15_karsa.webp',
    sprite: '/assets/char/sprites/sprite_chr_15_karsa.webp',
    splash: '/assets/char/splash/splash_chr_15_karsa.webp',
    bg: '/assets/char/bg/bg_chr_15_karsa.webp',
    themeColor: '#15803d',
    themeBorder: 'border-emerald-700/40',
    tintBg: 'bg-emerald-700/10',
  },
  // Varian Baru (Reuse aset basis karakter asli sementara)
  'CHR-16': {
    name: 'Raden',
    avatar: '/assets/char/avatars/avatar_chr_01_raden.webp',
    sprite: '/assets/char/sprites/sprite_chr_01_raden.webp',
    splash: '/assets/char/splash/splash_chr_01_raden.webp',
    bg: '/assets/char/bg/bg_chr_01_raden.webp',
    themeColor: '#f59e0b',
    themeBorder: 'border-amber-400/40',
    tintBg: 'bg-amber-500/10',
  },
  'CHR-17': {
    name: 'Nirmala',
    avatar: '/assets/char/avatars/avatar_chr_02_nirmala.webp',
    sprite: '/assets/char/sprites/sprite_chr_02_nirmala.webp',
    splash: '/assets/char/splash/splash_chr_02_nirmala.webp',
    bg: '/assets/char/bg/bg_chr_02_nirmala.webp',
    themeColor: '#6366f1',
    themeBorder: 'border-indigo-400/40',
    tintBg: 'bg-indigo-500/10',
  },
  'CHR-18': {
    name: 'Celyn',
    avatar: '/assets/char/avatars/avatar_chr_03_celyn.webp',
    sprite: '/assets/char/sprites/sprite_chr_03_celyn.webp',
    splash: '/assets/char/splash/splash_chr_03_celyn.webp',
    bg: '/assets/char/bg/bg_chr_03_celyn.webp',
    themeColor: '#f43f5e',
    themeBorder: 'border-rose-400/40',
    tintBg: 'bg-rose-500/10',
  },
  'CHR-19': {
    name: 'Fabian',
    avatar: '/assets/char/avatars/avatar_chr_04_fabian.webp',
    sprite: '/assets/char/sprites/sprite_chr_04_fabian.webp',
    splash: '/assets/char/splash/splash_chr_04_fabian.webp',
    bg: '/assets/char/bg/bg_chr_04_fabian.webp',
    themeColor: '#eab308',
    themeBorder: 'border-yellow-500/40',
    tintBg: 'bg-yellow-500/10',
  },
  'CHR-20': {
    name: 'Divan',
    avatar: '/assets/char/avatars/avatar_chr_05_divan.webp',
    sprite: '/assets/char/sprites/sprite_chr_05_divan.webp',
    splash: '/assets/char/splash/splash_chr_05_divan.webp',
    bg: '/assets/char/bg/bg_chr_05_divan.webp',
    themeColor: '#10b981',
    themeBorder: 'border-emerald-400/40',
    tintBg: 'bg-emerald-500/10',
  },
  'CHR-21': {
    name: 'Sheva',
    avatar: '/assets/char/avatars/avatar_chr_06_sheva.webp',
    sprite: '/assets/char/sprites/sprite_chr_06_sheva.webp',
    splash: '/assets/char/splash/splash_chr_06_sheva.webp',
    bg: '/assets/char/bg/bg_chr_06_sheva.webp',
    themeColor: '#3b82f6',
    themeBorder: 'border-blue-400/40',
    tintBg: 'bg-blue-500/10',
  },
  'CHR-22': {
    name: 'Bhumi',
    avatar: '/assets/char/avatars/avatar_chr_07_bhumi.webp',
    sprite: '/assets/char/sprites/sprite_chr_07_bhumi.webp',
    splash: '/assets/char/splash/splash_chr_07_bhumi.webp',
    bg: '/assets/char/bg/bg_chr_07_bhumi.webp',
    themeColor: '#c26724',
    themeBorder: 'border-amber-600/40',
    tintBg: 'bg-amber-600/10',
  },
  'CHR-23': {
    name: 'Rasheed',
    avatar: '/assets/char/avatars/avatar_chr_10_rasheed.webp',
    sprite: '/assets/char/sprites/sprite_chr_10_rasheed.webp',
    splash: '/assets/char/splash/splash_chr_10_rasheed.webp',
    bg: '/assets/char/bg/bg_chr_10_rasheed.webp',
    themeColor: '#06b6d4',
    themeBorder: 'border-cyan-400/40',
    tintBg: 'bg-cyan-500/10',
  },
  'CHR-24': {
    name: 'Nindya',
    avatar: '/assets/char/avatars/avatar_chr_11_nindya.webp',
    sprite: '/assets/char/sprites/sprite_chr_11_nindya.webp',
    splash: '/assets/char/splash/splash_chr_11_nindya.webp',
    bg: '/assets/char/bg/bg_chr_11_nindya.webp',
    themeColor: '#2563eb',
    themeBorder: 'border-blue-500/40',
    tintBg: 'bg-blue-500/10',
  },
}

export const CARD_ASSETS: Record<TechniqueId, string> = {
  TEK_01: '/assets/cards/tek_01_pomodoro.webp',
  TEK_02: '/assets/cards/tek_02_task_chunking.webp',
  TEK_03: '/assets/cards/tek_03_temptation_bundling.webp',
  TEK_04: '/assets/cards/tek_04_zeigarnik.webp',
  TEK_05: '/assets/cards/tek_05_seinfeld.webp',
  TEK_06: '/assets/cards/tek_06_85_rule.webp',
  TEK_07: '/assets/cards/tek_07_ulysses.webp',
  TEK_08: '/assets/cards/tek_08_10_minute.webp',
  TEK_09: '/assets/cards/tek_09_eat_that_frog.webp',
  TEK_10: '/assets/cards/tek_10_pareto.webp',
  TEK_11: '/assets/cards/tek_11_1_3_5.webp',
  TEK_12: '/assets/cards/tek_12_time_blocking.webp',
  TEK_13: '/assets/cards/tek_13_woop.webp',
  TEK_14: '/assets/cards/tek_14_premortem.webp',
  TEK_15: '/assets/cards/tek_15_feynman.webp',
  TEK_16: '/assets/cards/tek_16_recall.webp',
  TEK_17: '/assets/cards/tek_17_sq3r.webp',
  TEK_18: '/assets/cards/tek_18_blurting.webp',
  TEK_19: '/assets/cards/tek_19_interleaving.webp',
  TEK_20: '/assets/cards/tek_20_leitner.webp',
  TEK_21: '/assets/cards/tek_21_mind_mapping.webp',
  TEK_22: '/assets/cards/tek_22_dual_coding.webp',
  TEK_23: '/assets/cards/tek_23_side_hustle.webp',
  TEK_24: '/assets/cards/tek_24_exhaust.webp',
  TEK_25: '/assets/cards/tek_25_eisenhower_matrix.webp',
  TEK_26: '/assets/cards/tek_26_structured_procrastination.webp',
  TEK_27: '/assets/cards/tek_27_action_method_sprint.webp',
  TEK_28: '/assets/cards/tek_28_ivy_lee_method.webp',
  TEK_29: '/assets/cards/tek_29_flow_state_sprint.webp',
  TEK_30: '/assets/cards/tek_30_kanban_focus.webp',
  TEK_31: '/assets/cards/tek_31_5_second_rule.webp',
  TEK_32: '/assets/cards/tek_32_rubber_duck_debugging.webp',
  TEK_33: '/assets/cards/tek_33_biological_prime_time.webp',
  TEK_34: '/assets/cards/tek_34_parkinson_law.webp',
  TEK_35: '/assets/cards/tek_35_habit_stacking.webp',
  TEK_36: '/assets/cards/tek_36_adapt.webp',
  TEK_37: '/assets/cards/tek_37_revival.webp',
  TEK_38: '/assets/cards/tek_38_the_devil_himself.webp',
  TEK_39: '/assets/cards/illustrations/tek (39).webp',
  TEK_40: '/assets/cards/illustrations/tek (40).webp',
  TEK_41: '/assets/cards/illustrations/tek (41).webp',
  TEK_42: '/assets/cards/illustrations/tek (42).webp',
  TEK_43: '/assets/cards/illustrations/tek (43).webp',
  TEK_44: '/assets/cards/illustrations/tek (44).webp',
  TEK_45: '/assets/cards/illustrations/tek (45).webp',
  TEK_46: '/assets/cards/illustrations/tek (46).webp',
  TEK_47: '/assets/cards/illustrations/tek (47).webp',
  TEK_48: '/assets/cards/illustrations/tek (48).webp',
  TEK_49: '/assets/cards/illustrations/tek (49).webp',
  TEK_50: '/assets/cards/illustrations/tek (50).webp',
  TEK_51: '/assets/cards/illustrations/tek (51).webp',
  TEK_52: '/assets/cards/illustrations/tek (52).webp',
  TEK_53: '/assets/cards/illustrations/tek (53).webp',
  TEK_54: '/assets/cards/illustrations/tek (54).webp',
  TEK_55: '/assets/cards/illustrations/tek (55).webp',
  TEK_56: '/assets/cards/illustrations/tek (56).webp',
  TEK_57: '/assets/cards/illustrations/tek (57).webp',
  TEK_58: '/assets/cards/illustrations/tek (58).webp',
  TEK_59: '/assets/cards/illustrations/tek (59).webp',
  TEK_60: '/assets/cards/illustrations/tek (60).webp',
  FAL_01: '/assets/cards/illustrations/fallacy/tek (40).webp',
  FAL_02: '/assets/cards/illustrations/fallacy/tek (41).webp',
  FAL_03: '/assets/cards/illustrations/fallacy/tek (42).webp',
  FAL_04: '/assets/cards/illustrations/fallacy/tek (43).webp',
  FAL_05: '/assets/cards/illustrations/fallacy/tek (44).webp',
  NEG_01: '/assets/cards/illustrations/senja_memorabilia.webp',
  NEG_02: '/assets/cards/illustrations/senja_claustrophobia.webp',
  NEG_03: '/assets/cards/illustrations/senja_learned_helplessness.webp',
  NEG_04: '/assets/cards/illustrations/senja_avoidant.webp',
  NEG_05: '/assets/cards/illustrations/senja_titled.webp',
  SIN_01: '/assets/cards/illustrations/karsa_mask_wrath.webp',
  SIN_02: '/assets/cards/illustrations/karsa_mask_pride.webp',
  SIN_03: '/assets/cards/illustrations/karsa_mask_greed.webp',
  SIN_04: '/assets/cards/illustrations/karsa_mask_sloth.webp',
  SIN_05: '/assets/cards/illustrations/karsa_mask_gluttony.webp',
  SIN_06: '/assets/cards/illustrations/karsa_mask_envy.webp',
  SIN_07: '/assets/cards/illustrations/karsa_mask_lust.webp',
}

export const KARSA_MASK_ICONS = {
  wrath: '/assets/cards/masks/mask_icon_wrath.webp',
  pride: '/assets/cards/masks/mask_icon_pride.webp',
  greed: '/assets/cards/masks/mask_icon_greed.webp',
  sloth: '/assets/cards/masks/mask_icon_sloth.webp',
  gluttony: '/assets/cards/masks/mask_icon_gluttony.webp',
  envy: '/assets/cards/masks/mask_icon_envy.webp',
  lust: '/assets/cards/masks/mask_icon_lust.webp',
} as const

export function getCharacterAsset(id: CharacterId) {
  return CHARACTER_ASSETS[id] ?? CHARACTER_ASSETS['CHR-01']
}

export function getCardAsset(id: TechniqueId): string {
  if (CARD_ASSETS[id]) return CARD_ASSETS[id]
  const match = id.match(/^TEK_(\d+)$/)
  if (match) {
    const num = parseInt(match[1], 10)
    return `/assets/cards/illustrations/tek (${num}).webp`
  }
  return '/assets/cards/tek_01_pomodoro.webp'
}

export function getEndingAsset(endingId: string) {
  const endingNum = endingId.replace('END_', '');
  return {
    image: `/assets/ending/end_${endingNum}.webp`,
    badgeIcon: endingId.startsWith('END_0') && Number(endingNum) <= 6 ? '🎓' : '⚠️',
  }
}

export function getCharacterExpressionAsset(charId: CharacterId, expression?: string): string {
  const normExpr = (expression || 'Biasa').trim().toLowerCase();
  const exprMap: Record<string, string> = {
    biasa: 'biasa',
    normal: 'biasa',
    tenang: 'biasa',
    senang: 'senang',
    senyum: 'senang',
    tersenyum: 'senang',
    panik: 'panik',
    lelah: 'lelah',
    fokus: 'fokus',
    tegas: 'fokus',
    anggun: 'anggun',
    getir: 'getir',
    tertekan: 'tertekan',
    menangis: 'menangis',
    malu: 'malu',
    code_blue: 'code_blue',
    sinis: 'sinis',
    marah: 'marah',
    terpukul: 'terpukul',
    bangga: 'bangga',
    hangat: 'hangat',
    sedih: 'sedih',
    kaget: 'kaget',
    pasrah: 'pasrah',
    cemas: 'cemas',
    percaya_diri: 'percaya_diri',
    'percaya diri': 'percaya_diri',
  };
  let cleanExpr = exprMap[normExpr] ?? 'biasa';

  // Karakter V3 Seruni (CHR-13) memiliki 5 aset ekspresi: anggun, biasa, fokus, percaya_diri, senang
  if (charId === 'CHR-13') {
    const seruniValid = ['anggun', 'biasa', 'fokus', 'percaya_diri', 'senang'];
    if (!seruniValid.includes(cleanExpr)) {
      if (['hangat', 'bangga'].includes(cleanExpr)) {
        cleanExpr = 'senang';
      } else if (['tertekan', 'panik', 'marah', 'sinis', 'cemas'].includes(cleanExpr)) {
        cleanExpr = 'fokus';
      } else if (['lelah', 'sedih', 'getir', 'pasrah', 'terpukul', 'menangis'].includes(cleanExpr)) {
        cleanExpr = 'anggun';
      } else {
        cleanExpr = 'biasa';
      }
    }
    return `/assets/char/expressions/chr_13_seruni_${cleanExpr}.webp`;
  }

  // Karakter V3 Karsa (CHR-15) memiliki 6 aset ekspresi: biasa, fokus, lelah, marah, percaya_diri, senang
  if (charId === 'CHR-15') {
    const karsaValid = ['biasa', 'fokus', 'lelah', 'marah', 'percaya_diri', 'senang'];
    if (!karsaValid.includes(cleanExpr)) {
      if (['hangat', 'bangga'].includes(cleanExpr)) {
        cleanExpr = 'senang';
      } else if (['tertekan', 'panik', 'sinis', 'cemas', 'kaget'].includes(cleanExpr)) {
        cleanExpr = 'marah';
      } else if (['getir', 'pasrah', 'sedih', 'terpukul', 'menangis'].includes(cleanExpr)) {
        cleanExpr = 'lelah';
      } else {
        cleanExpr = 'biasa';
      }
    }
    return `/assets/char/expressions/chr_15_karsa_${cleanExpr}.webp`;
  }

  // Karakter V3 Senja (CHR-14) memiliki 3 aset ekspresi: biasa, datar, lelah
  if (charId === 'CHR-14') {
    const senjaValid = ['biasa', 'datar', 'lelah'];
    if (!senjaValid.includes(cleanExpr)) {
      if (['tertekan', 'sedih', 'getir', 'pasrah', 'terpukul', 'menangis', 'panik', 'cemas'].includes(cleanExpr)) {
        cleanExpr = 'lelah';
      } else if (['fokus', 'sinis', 'marah'].includes(cleanExpr)) {
        cleanExpr = 'datar';
      } else {
        cleanExpr = 'biasa';
      }
    }
    return `/assets/char/expressions/chr_14_senja_${cleanExpr}.webp`;
  }

  // 6 Karakter Legacy (CHR-01 s.d. CHR-06) hanya memiliki 5 aset ekspresi: biasa, fokus, lelah, panik, senang
  const isLegacyChar = ['CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06'].includes(charId);
  const EXPERT_SIGNATURES: Record<string, string> = {
    'CHR-07': 'getir',
    'CHR-08': 'code_blue',
    'CHR-09': 'sinis',
    'CHR-10': 'bangga',
    'CHR-11': 'tertekan',
    'CHR-12': 'malu',
  };

  if (isLegacyChar) {
    const legacyValid = ['biasa', 'fokus', 'lelah', 'panik', 'senang'];
    if (!legacyValid.includes(cleanExpr)) {
      if (['hangat', 'bangga', 'senyum', 'tertawa'].includes(cleanExpr)) {
        cleanExpr = 'senang';
      } else if (['cemas', 'tertekan', 'kaget'].includes(cleanExpr)) {
        cleanExpr = 'panik';
      } else if (['marah', 'sinis', 'code_blue', 'percaya_diri'].includes(cleanExpr)) {
        cleanExpr = 'fokus';
      } else if (['getir', 'pasrah', 'sedih', 'terpukul', 'menangis'].includes(cleanExpr)) {
        cleanExpr = 'lelah';
      } else {
        cleanExpr = 'biasa';
      }
    }
  } else {
    // 6 Karakter Expert (CHR-07 s.d. CHR-12): 5 ekspresi standar + 1 ekspresi khas per karakter
    const sig = EXPERT_SIGNATURES[charId];
    const expertValid = ['biasa', 'fokus', 'lelah', 'panik', 'senang', sig].filter(Boolean);
    if (!expertValid.includes(cleanExpr)) {
      if (['hangat', 'bangga', 'senyum', 'tertawa'].includes(cleanExpr)) {
        cleanExpr = sig === 'bangga' ? 'bangga' : 'senang';
      } else if (['cemas', 'kaget'].includes(cleanExpr)) {
        cleanExpr = 'panik';
      } else if (['tertekan', 'marah', 'terpukul'].includes(cleanExpr)) {
        cleanExpr = sig === 'tertekan' ? 'tertekan' : sig === 'getir' ? 'getir' : 'panik';
      } else if (['sinis', 'percaya_diri'].includes(cleanExpr)) {
        cleanExpr = sig === 'sinis' ? 'sinis' : 'fokus';
      } else if (['getir', 'pasrah', 'sedih', 'menangis'].includes(cleanExpr)) {
        cleanExpr = sig === 'getir' ? 'getir' : 'lelah';
      } else if (['malu'].includes(cleanExpr)) {
        cleanExpr = sig === 'malu' ? 'malu' : 'biasa';
      } else {
        cleanExpr = 'biasa';
      }
    }
  }

  const charCodeMap: Record<string, string> = {
    'CHR-01': 'chr_01_raden',
    'CHR-02': 'chr_02_nirmala',
    'CHR-03': 'chr_03_celyn',
    'CHR-04': 'chr_04_fabian',
    'CHR-05': 'chr_05_divan',
    'CHR-06': 'chr_06_sheva',
    'CHR-07': 'chr_07_bhumi',
    'CHR-08': 'chr_08_mahika',
    'CHR-09': 'chr_09_rendra',
    'CHR-10': 'chr_10_rasheed',
    'CHR-11': 'chr_11_nindya',
    'CHR-12': 'chr_12_pia',
    'CHR-13': 'chr_13_seruni',
    'CHR-14': 'chr_14_senja',
    'CHR-22': 'chr_07_bhumi',
    'CHR-23': 'chr_10_rasheed',
    'CHR-24': 'chr_11_nindya',
  };

  const code = charCodeMap[charId];
  if (code) {
    return `/assets/char/expressions/${code}_${cleanExpr}.webp`;
  }
  return CHARACTER_ASSETS[charId]?.splash ?? '/assets/char/mascot_anna.webp';
}

export const NPC_ASSETS = {
  mahasiswa: '/assets/char/npc/npc_mahasiswa.webp',
  mahasiswi: '/assets/char/npc/npc_mahasiswi.webp',
  dosenPria: '/assets/char/npc/npc_dosen_pria.webp',
  dosenWanita: '/assets/char/npc/npc_dosen_wanita.webp',
  ayah: '/assets/char/npc/npc_ayah.webp',
  ibu: '/assets/char/npc/npc_ibu.webp',
} as const;

export type NpcAssetKey = keyof typeof NPC_ASSETS;

export const CHARACTER_NAME_TO_ID: Record<string, CharacterId> = {
  raden: 'CHR-01',
  nirmala: 'CHR-02',
  celyn: 'CHR-03',
  fabian: 'CHR-04',
  divan: 'CHR-05',
  sheva: 'CHR-06',
  bhumi: 'CHR-07',
  mahika: 'CHR-08',
  rendra: 'CHR-09',
  rasheed: 'CHR-10',
  nindya: 'CHR-11',
  pia: 'CHR-12',
  seruni: 'CHR-13',
  senja: 'CHR-14',
  karsa: 'CHR-15',
} as const;

export function getPlayableCharacterIdFromName(speakerName?: string): CharacterId | null {
  if (!speakerName) return null;
  const name = speakerName.trim().toLowerCase();

  const isExcluded =
    name.includes('ibu') ||
    name.includes('mama') ||
    name.includes('bunda') ||
    name.includes('ayah') ||
    name.includes('bapak') ||
    name.includes('papa') ||
    name.includes('dosen') ||
    name.includes('prof') ||
    name.includes('dekan') ||
    name.includes('rektor') ||
    name.includes('staf') ||
    name.includes('dokter') ||
    name.includes('teman') ||
    name.includes('orang tua') ||
    name.includes('orangtua');

  if (isExcluded) return null;

  for (const [key, charId] of Object.entries(CHARACTER_NAME_TO_ID)) {
    if (name.includes(key)) {
      return charId;
    }
  }
  return null;
}

export function getNpcAsset(speakerName?: string, contextText?: string): string {
  const name = (speakerName || '').trim().toLowerCase();
  const ctx = (contextText || '').toLowerCase();

  // 0. Explicit mother / older female parent (Checked before character names to handle "Ibu Raden", "Mama Nirmala")
  if (
    name === 'ibu' ||
    name === 'mama' ||
    name === 'bunda' ||
    name.startsWith('ibu ') ||
    name.startsWith('bu ') ||
    name.includes(' ibu') ||
    name.includes('mama') ||
    name.includes('bunda')
  ) {
    return NPC_ASSETS.ibu;
  }

  // 1. Explicit father / older male parent (Checked before character names to handle "Ayah Raden", "Bapak Fabian")
  if (
    name === 'ayah' ||
    name === 'bapak' ||
    name === 'papa' ||
    name.startsWith('ayah ') ||
    name.startsWith('bapak ') ||
    name.startsWith('pak ') ||
    name.includes(' ayah') ||
    name.includes('bapak')
  ) {
    return NPC_ASSETS.ayah;
  }

  // 2. Check if speaker is one of the main playable characters
  const mainCharacterSprites: Record<string, string> = {
    raden: '/assets/char/sprites/sprite_chr_01_raden.webp',
    nirmala: '/assets/char/sprites/sprite_chr_02_nirmala.webp',
    celyn: '/assets/char/sprites/sprite_chr_03_celyn.webp',
    fabian: '/assets/char/sprites/sprite_chr_04_fabian.webp',
    divan: '/assets/char/sprites/sprite_chr_05_divan.webp',
    sheva: '/assets/char/sprites/sprite_chr_06_sheva.webp',
    bhumi: '/assets/char/sprites/sprite_chr_07_bhumi.webp',
    mahika: '/assets/char/sprites/sprite_chr_08_mahika.webp',
    rendra: '/assets/char/sprites/sprite_chr_09_rendra.webp',
    rasheed: '/assets/char/sprites/sprite_chr_10_rasheed.webp',
    nindya: '/assets/char/sprites/sprite_chr_11_nindya.webp',
    pia: '/assets/char/sprites/sprite_chr_12_pia.webp',
    seruni: '/assets/char/sprites/sprite_chr_13_seruni.webp',
    senja: '/assets/char/sprites/sprite_chr_14_senja.webp',
    karsa: '/assets/char/sprites/sprite_chr_15_karsa.webp',
  };

  for (const [key, spritePath] of Object.entries(mainCharacterSprites)) {
    if (name.includes(key)) {
      return spritePath;
    }
  }

  // 3. Generic Parent label ("Orang Tua", "Orang Tua Wali")
  if (name.includes('orang tua') || name.includes('orangtua')) {
    if (ctx.includes('ibu') || ctx.includes('mama') || ctx.includes('bunda') || ctx.includes('wanita') || ctx.includes('perempuan')) {
      return NPC_ASSETS.ibu;
    }
    return NPC_ASSETS.ayah;
  }

  // 4. Academic & Older Authority / Professional Figures
  const isAuthorityRole =
    name.includes('dosen') ||
    name.includes('pembimbing') ||
    name.includes('penguji') ||
    name.includes('prof') ||
    name.includes('dekan') ||
    name.includes('rektor') ||
    name.includes('kepala') ||
    name.includes('kaprodi') ||
    name.includes('konselor') ||
    name.includes('komisi') ||
    name.includes('staf') ||
    name.includes('manajer') ||
    name.includes('kurator');

  if (isAuthorityRole) {
    if (
      name.includes('wanita') ||
      name.includes('perempuan') ||
      ctx.includes('bu.') ||
      ctx.includes('bu,') ||
      ctx.includes(' ibu') ||
      ctx.includes('ibu.') ||
      ctx.includes('ibu,')
    ) {
      return NPC_ASSETS.dosenWanita;
    }
    return NPC_ASSETS.dosenPria;
  }

  // 5. Female student / peer figures
  if (
    name.includes('sarah') ||
    name.includes('maya') ||
    name.includes('萨拉') ||
    name.includes('玛雅') ||
    name.includes('サラ') ||
    name.includes('マヤ') ||
    name.includes('cewek') ||
    name.includes('mahasiswi') ||
    name.includes('perempuan') ||
    name.includes('wanita') ||
    name.includes('siti') ||
    name.includes('rina') ||
    name.includes('putri') ||
    name.includes('dina')
  ) {
    return NPC_ASSETS.mahasiswi;
  }

  // 6. Default male student / peer figure (Dimas, Rian, Budi, Teman Lab, Rekan Kerja, etc.)
  return NPC_ASSETS.mahasiswa;
}

export const PIA_LAB_ASSETS = {
  reagentHPlus: '/assets/cards/reagent_h_plus.webp',
  reagentOHMinus: '/assets/cards/reagent_oh_minus.webp',
  reagentCatalyst: '/assets/cards/reagent_catalyst.webp',
  apparatusTestTube: '/assets/cards/apparatus_test_tube.webp',
  apparatusErlenmeyer: '/assets/cards/apparatus_erlenmeyer.webp',
  stampLabApproved: '/assets/cards/stamp_lab_approved.webp',
  tabletopPiaLab: '/assets/bg/tabletop_pia_lab.webp',
} as const;

export const KARSA_FINALE_TABLETOP_BG = '/assets/bg/tabletop_karsa_finale.webp';
