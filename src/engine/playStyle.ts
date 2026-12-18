// src/engine/playStyle.ts - Game-based & Theory-informed Play Style Profile Evaluator
import type { CharacterData, RunSummary } from '../data/types';
import type { LocaleId } from '../data/locales/types';
import karakterJson from '../data/karakter.json';
import { EXPERT_CHARACTERS } from '../data/expertCharacters';
import { getActiveLocale, t } from './i18n';

export interface PlayStyleDimension {
  key: string;
  label: string;
  value: string;
  description: string;
  score: number; // 0 - 100
}

export interface MbtiMirrorSummary {
  characterMbti: string;
  playerRunMbti: string;
  syncPercent: number; // 0 | 25 | 50 | 75 | 100
  mirrorNote: string;
}

export interface PlayStyleProfile {
  title: string;
  tagline: string;
  description: string;
  badgeColor: string;
  dimensions: PlayStyleDimension[];
  dominantCategory: 'KONSISTEN' | 'DEADLINER' | 'STRATEGIS' | 'REHAT' | 'SEIMBANG';
  mbtiMirror: MbtiMirrorSummary;
}

const PLAY_STYLE_LOCALES: Record<
  'SEIMBANG' | 'DEADLINER' | 'REHAT' | 'STRATEGIS' | 'KONSISTEN',
  Record<
    string,
    { title: string; tagline: string; description: string }
  >
> = {
  SEIMBANG: {
    id: {
      title: 'Pelajar Fleksibel (Adaptive Balancer)',
      tagline: 'Adaptif Menyelaraskan Tugas & Energi',
      description: 'Kamu bermain dengan tempo seimbang, tahu kapan harus mengejar target tugas dan kapan harus menjaga kondisi fisik agar tetap stabil.',
    },
    en: {
      title: 'Adaptive Balancer',
      tagline: 'Harmonizing Coursework & Energy',
      description: 'You pace yourself smoothly, knowing precisely when to push coursework deadlines and when to recharge your vitality.',
    },
    'en-slang': {
      title: 'Balanced Grinder',
      tagline: 'Vibes on Check, Grades in Hand',
      description: 'You kept it chill and balanced, knowing when to lock in and when to kick back without tweaking out.',
    },
    zh: {
      title: '灵活自律学者',
      tagline: '完美平衡学业与充沛精力',
      description: '你的节奏非常均衡，深谙何时全力赶工、何时放松回血以保持状态稳定。',
    },
    ja: {
      title: '柔軟なバランサー',
      tagline: '課題と活力を巧みに調和',
      description: 'バランスの取れたペースで進め、課題の進行と体調管理のメリハリを心得ています。',
    },
    'es-MX': {
      title: 'Estudiante Flexible',
      tagline: 'Equilibrio Óptimo de Tareas y Energía',
      description: 'Mantienes un ritmo equilibrado, sabiendo cuándo acelerar entregas y cuándo recargar pilas.',
    },
  },
  DEADLINER: {
    id: {
      title: 'Penunggang Adrenalin (The Clutch Deadliner)',
      tagline: 'Daya Ledak Maksimal Menjelang Tenggat',
      description: 'Kamu menyukai sensasi urgensi! Fokus belajarmu meledak di detik-detik genting atau babak malam, memanfaatkan momentum Aturan 85% untuk menuntaskan semester.',
    },
    en: {
      title: 'The Clutch Deadliner',
      tagline: 'Explosive Focus Under Pressure',
      description: 'You thrive under crunch time! Your focus peaks in late-night sessions and clutch moments, riding the 85% Rule to clear the semester.',
    },
    'en-slang': {
      title: 'Clutch King Deadliner',
      tagline: 'Straight Adrenaline Midnight Menace',
      description: 'You thrive in absolute chaos! Pulling midnight marathons and 85% clutch turn-ins right before the buzzer.',
    },
    zh: {
      title: '极限冲刺者',
      tagline: '临近截止日的爆发力',
      description: '你热衷于紧迫感！在深夜与关键时刻专注力拉满，善用85%冲刺法则拿下学期。',
    },
    ja: {
      title: '土壇場のクラッチャー',
      tagline: '締切間際の爆発的な集中力',
      description: '切迫感こそが原動力！深夜や土壇場で集中を極限まで高め、85%ルールを駆使して乗り切りました。',
    },
    'es-MX': {
      title: 'El Estratega de Último Minuto',
      tagline: 'Enfoque Explosivo Bajo Presión',
      description: '¡Te apasiona la urgencia! Tu concentración explota a altas horas de la noche con la regla del 85%.',
    },
  },
  REHAT: {
    id: {
      title: 'Penjaga Kesejahteraan (Wellness Guardian)',
      tagline: 'Mengutamakan Kebugaran & Anti-Burnout',
      description: 'Bagi kamu, kesehatan mental dan stamina adalah kunci utama. Kamu sangat berhati-hati dengan tingkat stres dan selalu memastikan energi tetap prima.',
    },
    en: {
      title: 'Wellness Guardian',
      tagline: 'Prioritizing Balance & Burnout Prevention',
      description: 'Mental endurance and well-being come first. You carefully regulate stress and ensure energy stays refreshed.',
    },
    'en-slang': {
      title: 'Self-Care Captain',
      tagline: 'Anti-Burnout & Pure Chill Vibes',
      description: 'Burnout? Never heard of her. You prioritize staying sane and keeping your stamina crispy clean.',
    },
    zh: {
      title: '心身调养守护者',
      tagline: '拒绝内耗，预防倦怠',
      description: '身心健康与充沛体力是你的基石。你对压力值极为警觉，时刻保持元气满满。',
    },
    ja: {
      title: 'ウェルネスの守護者',
      tagline: 'バーンアウトを防ぐ休息の達人',
      description: 'メンタルヘルスと活力を最優先。ストレスを緻密にコントロールし、常に快調を維持します。',
    },
    'es-MX': {
      title: 'Guardián del Bienestar',
      tagline: 'Salud Mental y Cero Burnout',
      description: 'Tu bienestar y resistencia son la clave. Cuidas tus niveles de estrés y mantienes tu energía al máximo.',
    },
  },
  STRATEGIS: {
    id: {
      title: 'Perancang Terstruktur (Strategic Tactician)',
      tagline: 'Perhitungan Matang di Setiap Babak',
      description: 'Setiap kartu yang kamu mainkan dipertimbangkan dengan cermat. Kamu gemar membangun pemahaman materi kuliah secara menyeluruh sebelum mengeksekusi tugas besar.',
    },
    en: {
      title: 'Strategic Tactician',
      tagline: 'Methodical Mastery & Deep Planning',
      description: 'Every move is calculated. You prefer building comprehensive subject understanding before executing major assignments.',
    },
    'en-slang': {
      title: 'Big Brain Tactician',
      tagline: 'Galaxy Brain Math Every Phase',
      description: 'You play 4D chess with every single card. Big brain theory first, then demolish big assignments easy.',
    },
    zh: {
      title: '策略谋划大师',
      tagline: '运筹帷幄，深谋远虑',
      description: '每张卡牌都深思熟虑。你习惯先建立扎实的知识点理解，再去攻克繁重的大作业。',
    },
    ja: {
      title: '戦略的タクティシャン',
      tagline: 'すべてのターンにおける綿密な計算',
      description: '打つ手すべてが緻密。大きな課題に挑む前に、講義内容を完璧に理解する理論派です。',
    },
    'es-MX': {
      title: 'Táctico Estratégico',
      tagline: 'Cálculo Preciso en Cada Fase',
      description: 'Cada movimiento está medido. Construyes una comprensión sólida antes de ejecutar entregas mayores.',
    },
  },
  KONSISTEN: {
    id: {
      title: 'Spesialis Eksekusi (High-Volume Finisher)',
      tagline: 'Gerak Cepat Menguras Laci Tugas',
      description: 'Fokusmu adalah mencentang daftar tugas secepat mungkin. Produktivitas tinggi dan efisiensi waktu menjadi senjatamu menghadapi tantangan semester.',
    },
    en: {
      title: 'High-Volume Finisher',
      tagline: 'Rapid Execution & Relentless Delivery',
      description: 'Clearing assignments with speed is your priority. High efficiency and swift throughput guide your semester triumph.',
    },
    'en-slang': {
      title: 'Speedrun Task Demon',
      tagline: 'Speedrunning The Entire Syllabus',
      description: 'Absolute delivery machine. You speedrun through tasks and clear the board like a speedrunner on caffeine.',
    },
    zh: {
      title: '高效执行专家',
      tagline: '快刀斩乱麻，清空任务抽屉',
      description: '你的目标就是光速清空任务清单。高效率与执行力是你攻坚克难的杀手锏。',
    },
    ja: {
      title: '高効率フィニッシャー',
      tagline: '圧倒的スピードで課題を一掃',
      description: '課題リストを素早く消化するのが信条。高い生産性と効率的な時間配分で突き進みます。',
    },
    'es-MX': {
      title: 'Ejecutor Imparable',
      tagline: 'Entrega Rápida y Productividad Total',
      description: 'Tu prioridad es vaciar la lista de tareas. Alta productividad y velocidad son tus mejores armas.',
    },
  },
};

/**
 * Menganalisis riwayat aksi, dek akhir, dan metrik run untuk menghasilkan
 * profil gaya main / gaya belajar yang ramah game dan berakar dari perilaku nyata pemain.
 */
export const evaluatePlayStyle = (
  summary: RunSummary,
  locale: LocaleId = getActiveLocale()
): PlayStyleProfile => {
  const history = summary.actionHistory ?? [];
  const cardActions = history.filter((a) => a.type === 'CARD');
  const restActions = history.filter((a) => a.type === 'REST');
  const totalActions = Math.max(1, cardActions.length + restActions.length);

  // 1. Pacing & Rest Ratio (Ritme Belajar vs Rehat)
  const restRatio = restActions.length / totalActions;
  const isHighRest = restRatio >= 0.35;
  const isLowRest = restRatio <= 0.15;

  // 2. Deadline / Clutch Timing (Aksi di babak akhir atau malam hari)
  const nightActions = history.filter((a) => a.phase === 'Malam' && a.type === 'CARD');
  const nightRatio = cardActions.length > 0 ? nightActions.length / cardActions.length : 0;
  const isNightOwl = nightRatio >= 0.35;

  // 3. Clutch Submissions (Deterministic via action title)
  const clutchTurnIns = history.filter(
    (a) => a.type === 'TURN_IN' && (a.title.toLowerCase().includes('nekat') || a.title.toLowerCase().includes('85%'))
  );
  const hasClutch = clutchTurnIns.length > 0;

  // 4. Decision Speed (Latensi Pikir)
  const avgDecision = summary.avgCardDecisionMs ?? 0;
  const isIntuitive = avgDecision > 0 && avgDecision < 2500;
  const isContemplative = avgDecision >= 6000;

  // 5. Academic vs Task Bias (Pemahaman vs Progres)
  let totalProgChange = 0;
  let totalUndChange = 0;
  for (const a of history) {
    if (a.deltaProgress) {
      for (const p of a.deltaProgress) totalProgChange += p.delta;
    }
    if (a.deltaUnderstanding) {
      for (const u of a.deltaUnderstanding) totalUndChange += u.delta;
    }
  }

  // Tentukan Profil Utama
  let dominantCategory: PlayStyleProfile['dominantCategory'] = 'SEIMBANG';
  let badgeColor = 'bg-amber-100 border-amber-300 text-amber-900';

  if (hasClutch || (isNightOwl && isLowRest)) {
    dominantCategory = 'DEADLINER';
    badgeColor = 'bg-rose-100 border-rose-300 text-rose-900';
  } else if (isHighRest) {
    dominantCategory = 'REHAT';
    badgeColor = 'bg-teal-100 border-teal-300 text-teal-900';
  } else if (isContemplative || (totalUndChange > totalProgChange * 1.5)) {
    dominantCategory = 'STRATEGIS';
    badgeColor = 'bg-indigo-100 border-indigo-300 text-indigo-900';
  } else if (isLowRest && summary.completedTasksCount >= 5) {
    dominantCategory = 'KONSISTEN';
    badgeColor = 'bg-emerald-100 border-emerald-300 text-emerald-900';
  }

  const categoryStrings = PLAY_STYLE_LOCALES[dominantCategory]?.[locale] ?? PLAY_STYLE_LOCALES[dominantCategory].en;
  const title = categoryStrings.title;
  const tagline = categoryStrings.tagline;
  const description = categoryStrings.description;

  // Dimensi Rapor
  const tempoLabel = t('playStyle.dimTempoLabel', undefined, locale);
  const tempoValue = t(
    isHighRest ? 'playStyle.dimTempoHighRest' : isLowRest ? 'playStyle.dimTempoLowRest' : 'playStyle.dimTempoBalanced',
    undefined,
    locale
  );

  const timingLabel = t('playStyle.dimTimingLabel', undefined, locale);
  const timingValue = t(isNightOwl ? 'playStyle.dimTimingNight' : 'playStyle.dimTimingDay', undefined, locale);

  const decisionLabel = t('playStyle.dimDecisionLabel', undefined, locale);
  const decisionValue = t(
    isIntuitive ? 'playStyle.dimDecisionFast' : isContemplative ? 'playStyle.dimDecisionDeliberate' : 'playStyle.dimDecisionSteady',
    undefined,
    locale
  );

  const focusLabel = t('playStyle.dimFocusLabel', undefined, locale);
  const focusValue = t(totalUndChange > totalProgChange ? 'playStyle.dimFocusTheory' : 'playStyle.dimFocusOutput', undefined, locale);

  const dimensions: PlayStyleDimension[] = [
    {
      key: 'tempo',
      label: tempoLabel,
      value: tempoValue,
      description: t('playStyle.descRest', { pct: Math.round(restRatio * 100) }, locale),
      score: Math.min(100, Math.round(restRatio * 200)),
    },
    {
      key: 'timing',
      label: timingLabel,
      value: timingValue,
      description: t('playStyle.descNight', { pct: Math.round(nightRatio * 100) }, locale),
      score: Math.min(100, Math.round(nightRatio * 100)),
    },
    {
      key: 'decision',
      label: decisionLabel,
      value: decisionValue,
      description: avgDecision > 0 ? t('playStyle.descDecision', { sec: (avgDecision / 1000).toFixed(1) }, locale) : '-',
      score: Math.min(100, Math.max(10, Math.round((avgDecision / 6000) * 100))),
    },
    {
      key: 'focus',
      label: focusLabel,
      value: focusValue,
      description: t('playStyle.descFocus', undefined, locale),
      score: totalUndChange + totalProgChange > 0 ? Math.round((totalUndChange / (totalUndChange + totalProgChange)) * 100) : 50,
    },
  ];

  return {
    title,
    tagline,
    description,
    badgeColor,
    dimensions,
    dominantCategory,
    mbtiMirror: evaluateRunMbtiMirror(summary, locale),
  };
};

const SOCIAL_REST_KEYWORDS = ['nongkrong', 'ngobrol', 'teman', 'kantin', 'makan', 'kafe', 'main'];
const ALL_CHARS: CharacterData[] = [...(karakterJson as CharacterData[]), ...EXPERT_CHARACTERS];

/**
 * Memetakan 4 huruf MBTI gaya main aktual pemain dari riwayat aksi dan
 * membandingkannya dengan MBTI bawaan karakter.
 */
export const evaluateRunMbtiMirror = (
  summary: RunSummary,
  locale: LocaleId = getActiveLocale()
): MbtiMirrorSummary => {
  const char = ALL_CHARS.find((c) => c.id === summary.characterId);
  const characterMbti = (char?.mbti ?? 'ENFJ').toUpperCase();
  const history = summary.actionHistory ?? [];

  let socialRestCount = 0;
  let soloRestCount = 0;
  let dayCardCount = 0;
  let nightCardCount = 0;
  let totalProg = 0;
  let totalUnd = 0;
  let hasClutch = false;

  for (const a of history) {
    if (a.type === 'REST') {
      const lowerTitle = a.title.toLowerCase();
      if (SOCIAL_REST_KEYWORDS.some((kw) => lowerTitle.includes(kw))) socialRestCount += 1;
      else soloRestCount += 1;
    } else if (a.type === 'CARD') {
      if (a.phase === 'Malam') nightCardCount += 1;
      else dayCardCount += 1;
    } else if (a.type === 'TURN_IN') {
      const lower = a.title.toLowerCase();
      if (lower.includes('nekat') || lower.includes('85%')) hasClutch = true;
    }
    if (a.deltaProgress) {
      for (const p of a.deltaProgress) totalProg += p.delta;
    }
    if (a.deltaUnderstanding) {
      for (const u of a.deltaUnderstanding) totalUnd += u.delta;
    }
  }

  const cardCount = Math.max(1, dayCardCount + nightCardCount);
  const restCount = socialRestCount + soloRestCount;
  const restRatio = restCount / Math.max(1, cardCount + restCount);
  const nightRatio = nightCardCount / cardCount;

  const letter1 = (socialRestCount > soloRestCount || (restCount === 0 && dayCardCount >= nightCardCount * 2)) ? 'E' : 'I';
  const letter2 = totalProg >= totalUnd ? 'S' : 'N';
  const letter3 = (restRatio >= 0.25 || (summary.finalJoy ?? 0) >= 6) ? 'F' : 'T';
  const letter4 = (hasClutch || nightRatio >= 0.32) ? 'P' : 'J';

  const playerRunMbti = `${letter1}${letter2}${letter3}${letter4}`;
  let matches = 0;
  for (let i = 0; i < 4; i++) {
    if (characterMbti[i] === playerRunMbti[i]) matches += 1;
  }
  const syncPercent = matches * 25;

  const mirrorNote = t(
    syncPercent >= 75 ? 'playStyle.mbtiSyncHigh' : syncPercent === 50 ? 'playStyle.mbtiSyncMid' : 'playStyle.mbtiSyncLow',
    undefined,
    locale
  );

  return {
    characterMbti,
    playerRunMbti,
    syncPercent,
    mirrorNote,
  };
};
