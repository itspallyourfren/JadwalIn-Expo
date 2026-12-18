// src/engine/i18n.ts - Pure TypeScript Multi-Language Engine
import { UI_ID } from '../data/locales/ui_id';
import {
  tAchievementCategory,
  tAchievementSubCategory,
} from '../data/locales/achievementCategories';
import {
  OPTIONAL_CATEGORY_LOCALES,
  COMPETITION_TIER_LOCALES,
  OPTIONAL_TASK_LOCALES,
} from '../data/locales/optionalTaskLocales';
import {
  formatActionLogTitleImpl,
  formatActionLogDescriptionImpl,
  formatActionLogEffectImpl,
  localizeFloatingBadgeTextImpl,
  findLocalizedTaskName,
} from './i18nActionLog';
import type {
  LocaleId,
  TranslationKey,
  TranslationParams,
  LocaleDataOverlay,
} from '../data/locales/types';
export type { LocaleId };
import type { ActionLogEntry, CardTier, Phase, Rarity, TaskScale, RealWorldTechnique } from '../data/types';

import { preloadStoryLocale } from './storyTranslationHelper';
import { EXPO_TASKS_BY_CHARACTER } from '../data/expoConfig';

function getInitialLocale(): LocaleId {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      const raw = globalThis.localStorage.getItem('jadwalin-expo-settings');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.state?.locale === 'en' || parsed?.state?.locale === 'id') {
          return parsed.state.locale as LocaleId;
        }
      }
    }
  } catch {}
  return 'id';
}

let activeLocale: LocaleId = getInitialLocale();
if (activeLocale !== 'id') {
  void preloadLocaleBundle(activeLocale);
  void preloadStoryLocale(activeLocale);
}

export function setActiveLocale(locale: LocaleId): void {
  activeLocale = locale;
  if (locale !== 'id') {
    void preloadLocaleBundle(locale);
    void preloadStoryLocale(locale);
  }
}

export function getActiveLocale(): LocaleId {
  return activeLocale;
}

// In-memory registry for loaded data overlays (non-ID locales load dynamically)
const dataOverlays: Partial<Record<LocaleId, LocaleDataOverlay>> = {};

export function registerDataOverlay(locale: LocaleId, overlay: LocaleDataOverlay): void {
  const current = dataOverlays[locale];
  dataOverlays[locale] = {
    ...current,
    ...overlay,
    techniques: { ...current?.techniques, ...overlay.techniques },
    characters: { ...current?.characters, ...overlay.characters },
    courses: { ...current?.courses, ...overlay.courses },
    tasks: { ...current?.tasks, ...overlay.tasks },
    rests: { ...current?.rests, ...overlay.rests },
    events: { ...current?.events, ...overlay.events },
    endings: { ...current?.endings, ...overlay.endings },
    achievements: { ...current?.achievements, ...overlay.achievements },
  };
}

export function getDataOverlay(locale: LocaleId): LocaleDataOverlay | undefined {
  return dataOverlays[locale];
}

const UI_DICTIONARIES: Partial<Record<LocaleId, Record<string, unknown>>> = {
  id: UI_ID as unknown as Record<string, unknown>,
};

type RealWorldOverlayMap = Record<string, Record<string, Record<string, string>>>;
const realWorldOverlays: RealWorldOverlayMap = {};
const localeBundlePromises: Partial<Record<LocaleId, Promise<void>>> = {};

async function loadLocaleParts(
  locale: Exclude<LocaleId, 'id'>,
  uiImport: Promise<Record<string, unknown>>,
  uiExportKey: string,
  dataImport: Promise<{ default: unknown }>,
  rwImport: Promise<{ default: unknown }>
): Promise<void> {
  const [uiMod, dataMod, rwMod] = await Promise.all([uiImport, dataImport, rwImport]);
  UI_DICTIONARIES[locale] = uiMod[uiExportKey] as Record<string, unknown>;
  registerDataOverlay(locale, dataMod.default as LocaleDataOverlay);
  realWorldOverlays[locale] = rwMod.default as RealWorldOverlayMap[string];
}

export function preloadLocaleBundle(locale: LocaleId): Promise<void> {
  if (locale === 'id' || (UI_DICTIONARIES[locale] && dataOverlays[locale])) return Promise.resolve();
  if (localeBundlePromises[locale]) return localeBundlePromises[locale]!;

  const loader =
    locale === 'en'
      ? loadLocaleParts('en', import('../data/locales/ui_en'), 'UI_EN', import('../data/locales/data_en.json'), import('../data/locales/real_world_en.json'))
      : Promise.resolve();

  localeBundlePromises[locale] = loader;
  return loader;
}

function getNestedValue(obj: Record<string, unknown>, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

export function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    return key in params ? String(params[key]) : `{{${key}}}`;
  });
}

/**
 * Pure translation resolver with fallback chain:
 * locale -> en (if slang) -> id -> key fallback
 */
export function t(key: TranslationKey, params?: TranslationParams, locale: LocaleId = activeLocale): string {
  // 1. Try target locale
  const dict = UI_DICTIONARIES[locale];
  if (dict) {
    const val = getNestedValue(dict, key);
    if (val !== undefined) return interpolate(val, params);
  }

  // 2. Fallback for en-slang to standard en
  if (locale === 'en-slang') {
    const enDict = UI_DICTIONARIES.en;
    if (enDict) {
      const val = getNestedValue(enDict, key);
      if (val !== undefined) return interpolate(val, params);
    }
  }

  // 3. Fallback to base Indonesian (id)
  if (locale !== 'id') {
    const baseDict = UI_DICTIONARIES.id;
    if (baseDict) {
      const val = getNestedValue(baseDict, key);
      if (val !== undefined) return interpolate(val, params);
    }
  }

  // 4. Return raw key if completely missing
  return interpolate(key, params);
}

export function tPhase(phase: Phase | string, locale: LocaleId = activeLocale): string {
  const trimmed = String(phase).trim();
  if (!trimmed) return '';
  if (trimmed === 'Bebas') return t('common.anytime', undefined, locale);
  if (trimmed.includes(',') || trimmed.includes('/')) {
    return trimmed
      .split(/\s*[,/]\s*/)
      .filter(Boolean)
      .map((part) => (part === 'Bebas' ? t('common.anytime', undefined, locale) : t(`phases.${part}`, undefined, locale)))
      .join(', ');
  }
  return t(`phases.${trimmed}`, undefined, locale);
}

export function tScale(scale: TaskScale, locale: LocaleId = activeLocale): string {
  return t(`scales.${scale}`, undefined, locale);
}

export function tTier(tier: CardTier, locale: LocaleId = activeLocale): string {
  return t(`tiers.${tier}`, undefined, locale);
}

export function tRarity(rarity: Rarity | string, locale: LocaleId = activeLocale): string {
  if (rarity === 'Biasa' || rarity === 'Langka' || rarity === 'Epik' || rarity === 'Paripurna') {
    return tTier(rarity as CardTier, locale);
  }
  return t(`rarities.${rarity}`, undefined, locale);
}

const DAY_TRANSLATIONS: Record<string, Partial<Record<LocaleId, string>>> = {
  Senin: { en: 'Monday', 'en-slang': 'Monday', zh: '周一', ja: '月曜日', 'es-MX': 'Lunes' },
  Selasa: { en: 'Tuesday', 'en-slang': 'Tuesday', zh: '周二', ja: '火曜日', 'es-MX': 'Martes' },
  Rabu: { en: 'Wednesday', 'en-slang': 'Wednesday', zh: '周三', ja: '水曜日', 'es-MX': 'Miércoles' },
  Kamis: { en: 'Thursday', 'en-slang': 'Thursday', zh: '周四', ja: '木曜日', 'es-MX': 'Jueves' },
  Jumat: { en: 'Friday', 'en-slang': 'Friday', zh: '周五', ja: '金曜日', 'es-MX': 'Viernes' },
  Sabtu: { en: 'Saturday', 'en-slang': 'Saturday', zh: '周六', ja: '土曜日', 'es-MX': 'Sábado' },
  Minggu: { en: 'Sunday', 'en-slang': 'Sunday', zh: '周日', ja: '日曜日', 'es-MX': 'Domingo' },
};

export function tDay(dayName: string, locale: LocaleId = activeLocale): string {
  if (locale === 'id') return dayName;
  return DAY_TRANSLATIONS[dayName]?.[locale] ?? dayName;
}

export function tCourse(courseName: string, locale: LocaleId = activeLocale): string {
  if (locale === 'id') return courseName;
  const overlay = dataOverlays[locale];
  if (overlay?.courses && courseName in overlay.courses) {
    return overlay.courses[courseName]!;
  }
  return courseName;
}

export function cleanCardName(rawName: string): string {
  if (!rawName) return '';
  let name = rawName;
  // Standardize any legacy Indonesian card names to canonical English
  if (name.includes('Prinsip Pareto')) name = name.replace('Prinsip Pareto', 'Pareto Principle');
  if (name.includes('Metode Feynman')) name = name.replace('Metode Feynman', 'Feynman Technique');
  if (name.includes('Sistem Kebut Semalam')) name = name.replace('Sistem Kebut Semalam (SKS)', 'All-Nighter Cramming').replace('Sistem Kebut Semalam', 'All-Nighter Cramming');
  if (name.includes('Matriks Eisenhower')) name = name.replace('Matriks Eisenhower', 'Eisenhower Matrix');
  if (name.includes('Hukum Parkinson')) name = name.replace('Hukum Parkinson', "Parkinson's Law");

  // Remove exclusive card notes: (Kartu Eksklusif ...) or (Exclusive Card ...)
  name = name.replace(/\s*\([^)]*Eksklusif[^)]*\)/gi, '');
  name = name.replace(/\s*\([^)]*Exclusive[^)]*\)/gi, '');

  // Remove Indonesian fallacy translations in parentheses
  name = name.replace(/\s*\(Menyerang Pribadi\)/gi, '')
             .replace(/\s*\(Mendistorsi Masalah\)/gi, '')
             .replace(/\s*\(Bias Kesintasan\)/gi, '')
             .replace(/\s*\(Menelan Otoritas Mentah\)/gi, '')
             .replace(/\s*\(Menelan Mentah\)/gi, '')
             .replace(/\s*\(Dilema Hitam-Putih\)/gi, '');

  return name.trim();
}

export function localizeTechnique<T extends { id: string; name: string; description: string; specialEffect?: string }>(
  technique: T,
  locale: LocaleId = activeLocale
): T {
  const cleanedName = cleanCardName(technique.name);
  if (locale === 'id') {
    return {
      ...technique,
      name: cleanedName,
    };
  }
  const overlay = dataOverlays[locale]?.techniques?.[technique.id];

  return {
    ...technique,
    // Name stays original English as mandated: "untuk nama kartu tetep apke inggris aja as usual, yang berubah hanya penjelasannya aja"
    name: overlay?.name ? cleanCardName(overlay.name) : cleanedName,
    description: overlay?.description ?? technique.description,
    specialEffect: overlay?.specialEffect ?? technique.specialEffect,
  };
}

export function tOptionalCategory(category: string, locale: LocaleId = activeLocale): string {
  const table = OPTIONAL_CATEGORY_LOCALES[category as keyof typeof OPTIONAL_CATEGORY_LOCALES];
  return table ? table[locale] : category;
}

export function tCompetitionTier(tier: string, locale: LocaleId = activeLocale): string {
  const table = COMPETITION_TIER_LOCALES[tier as keyof typeof COMPETITION_TIER_LOCALES];
  return table ? table[locale] : tier;
}

export function localizeTask<T extends { id?: string; definitionId?: string; name?: string; title?: string; description?: string; course?: string; isCourseStudyTask?: boolean }>(
  task: T,
  locale: LocaleId = activeLocale
): T & { title: string; name: string } {
  if (locale === 'id') {
    return {
      ...task,
      name: task.name ?? task.title ?? '',
      title: task.title ?? task.name ?? '',
    };
  }
  const course = (task as any).course ? tCourse((task as any).course, locale) : undefined;
  const rawName = task.name ?? task.title ?? '';
  const allExpoTasks = Object.values(EXPO_TASKS_BY_CHARACTER).flat();
  const expoMatch = allExpoTasks.find((et) => et.id === task.id && (et.nameId === rawName || !rawName));
  if (expoMatch && locale === 'en') {
    return {
      ...task,
      ...(course ? { course } : {}),
      name: expoMatch.nameEn,
      title: expoMatch.nameEn,
    };
  }
  if (task.isCourseStudyTask || rawName.startsWith('Lanjut Mempelajari ')) {
    const coursePart = course ?? tCourse(rawName.replace(/^Lanjut Mempelajari\s+/, ''), locale);
    const prefixMap: Record<Exclude<LocaleId, 'id'>, string> = {
      en: `Continue Studying: ${coursePart}`,
      'en-slang': `Chill Study: ${coursePart}`,
      zh: `继续研习：${coursePart}`,
      ja: `発展学習：${coursePart}`,
      'es-MX': `Seguir Estudiando: ${coursePart}`,
    };
    const localized = prefixMap[locale];
    return {
      ...task,
      name: localized,
      title: localized,
      ...(course ? { course } : {}),
    };
  }

  // V2 Optional Tasks (may carry runtime IDs like OPT-... or a "(Tier)" suffix)
  const tierMatch = rawName.match(/\s*\((Universitas|Kota|Provinsi|Nasional|Internasional)\)\s*$/);
  const baseName = tierMatch ? rawName.slice(0, rawName.length - tierMatch[0].length).trim() : rawName;
  const optEntry = OPTIONAL_TASK_LOCALES.find(
    (entry) =>
      (task.definitionId && entry.id === task.definitionId) ||
      (task.id && task.id.startsWith(entry.id)) ||
      entry.idName === baseName
  );
  if (optEntry) {
    const locTitleBase = optEntry.titles[locale];
    const locTitle = tierMatch ? `${locTitleBase} (${tCompetitionTier(tierMatch[1], locale)})` : locTitleBase;
    return {
      ...task,
      name: locTitle,
      title: locTitle,
      description: optEntry.descriptions[locale],
      ...(course ? { course } : {}),
    };
  }

  const rawOverlay = task.id ? dataOverlays[locale]?.tasks?.[task.id] : undefined;
  const overlayTitle =
    typeof rawOverlay === 'string'
      ? rawOverlay
      : (rawOverlay?.title ?? rawOverlay?.name);
  return {
    ...task,
    name: overlayTitle ?? task.name ?? task.title ?? '',
    title: overlayTitle ?? task.title ?? task.name ?? '',
    description: typeof rawOverlay === 'string' ? task.description : ((rawOverlay as any)?.description ?? task.description),
    ...(course ? { course } : {}),
  };
}

const REST_SPECIAL_EFFECTS: Record<string, Partial<Record<LocaleId, string>>> = {
  IST_01: {
    en: 'If triggered during the Noon phase, restores an extra +3 Energy and lowers Stress by an extra -2. If triggered during any other phase, grants the standard vital changes.',
    'en-slang': 'If triggered during the Noon phase, restores an extra +3 Stamina and lowers Panic by an extra -2. If triggered during any other phase, grants the standard vital changes.',
    ja: '昼フェーズに発動した場合、追加で体力+3を回復し、ストレスをさらに-2軽減します。それ以外のフェーズでは表記通りの通常効果となります。',
    zh: '若在中午回合触发，额外恢复+3体力并多消除-2压力。若在其他回合触发，则获得标准的数值变动。',
    'es-MX': 'Si ocurre en la fase del Mediodía, recupera +3 de Energía extra y reduce -2 de Estrés adicional. En cualquier otra fase, aplica los valores estándar.',
  },
  IST_02: {
    en: 'If triggered during the Night phase, grants an extra +1 Joy and all Energy recovery and Stress reduction effects are boosted by 1.5x throughout the next cycle.',
    'en-slang': 'If triggered during the Night phase, drops an extra +1 Vibes and boosts all Stamina recovery & Panic relief by 1.5x throughout the next cycle.',
    ja: '夜フェーズに発動した場合、追加でやる気+1を回復し、翌サイクルの間すべての体力回復およびストレス軽減効果が1.5倍に強化されます。',
    zh: '若在夜晚回合触发，额外恢复+1心情，且次日整天内所有体力恢复与压力降低效果均提升至1.5倍。',
    'es-MX': 'Si ocurre en la fase de la Noche, da +1 Joy extra y toda recuperación de Energía y reducción de Estrés aumenta 1.5x durante el siguiente ciclo.',
  },
  IST_03: {
    en: 'Wake up in total panic; instantly skips the next phase due to running late (PRIORITY EFFECT).',
    'en-slang': 'Wake up in total panic; instantly skips the next phase due to running late (PRIORITY EFFECT).',
    ja: 'パニック状態で目を覚まします。遅刻により次の1フェーズが即座にスキップされます（優先発動）。',
    zh: '惊慌中醒来；因迟到而直接跳过接下来的1个回合（优先级效果）。',
    'es-MX': 'Despiertas en pánico absoluto; se salta la siguiente fase de inmediato por llegar tarde (EFECTO PRIORITARIO).',
  },
  IST_04: {
    en: 'Comprehension points allocated to a random course. Grants an extra +5 bonus points if that course comprehension is currently below 40.',
    'en-slang': 'Comprehension points allocated to a random course. Grants an extra +5 bonus points if that course comprehension is currently below 40.',
    ja: 'ランダムな1科目に理解度が付与されます。その科目の理解度が現在40未満の場合、さらに+5のボーナス理解度を獲得。',
    zh: '随机为1门课程分配理解度。若该课程当前的理解度低于40点，额外赠送+5点随机理解度加成。',
    'es-MX': 'Otorga puntos de Comprensión a una materia al azar. Da un bono extra de +5 si la comprensión de esa materia está por debajo de 40.',
  },
  IST_05: {
    en: 'Reduces Understanding point effectiveness by 20% on study actions for the next 2 phases. 40% chance to amuse you with funny content (+1 Joy).',
    'en-slang': 'Cuts Brain Juice effectiveness by 20% on grind moves for the next 2 phases. 40% chance to catch funny memes (+1 Vibes).',
    ja: '今後2フェーズの間、学習アクションによる理解度獲得効率が20%低下します。40%の確率で面白い投稿に癒やされやる気+1。',
    zh: '接下来2个回合内的学习行动中，理解度获得效率降低20%。有40%概率刷到搞笑内容（+1心情）。',
    'es-MX': 'Reduce la efectividad de Entendimiento en 20% en las siguientes 2 fases. 40% de probabilidad de alegrarte con memes (+1 Ánimo).',
  },
  IST_06: {
    en: 'If Vibes are currently below 5, instantly boosts Vibes up to exactly 8.',
    'en-slang': 'If Vibes are currently below 5, instantly boosts Vibes up to exactly 8.',
    ja: '現在のやる気(Joy)が5未満の場合、即座に8まで一気に引き上げます。',
    zh: '若当前心情(Joy)低于5点，立即将心情直接补满至8点。',
    'es-MX': 'Si el Joy actual está por debajo de 5, lo sube de inmediato a exactamente 8.',
  },
  IST_07: {
    en: 'Can only trigger in Night phases. Grants huge Vibes (+8), but actions in the next phase cost 2x Stamina due to staying up late.',
    'en-slang': 'Can only trigger in Night phases. Grants huge Vibes (+8), but actions in the next phase cost 2x Stamina due to staying up late.',
    ja: '夜フェーズ限定。大量のやる気(+8)を得られますが、夜更かしの代償として次フェーズのアクション消費エネルギーが2倍になります。',
    zh: '仅在夜晚回合出现。提供丰厚的心情(+8)，但因熬夜导致次日首个行动需要消耗2倍精力。',
    'es-MX': 'Solo puede ocurrir en la Noche. Da mucho Joy (+8), pero las acciones de la siguiente fase costarán el doble de Energía por desvelarte.',
  },
  IST_08: {
    en: 'Comprehension allocated to 1 random course. Increases Comprehension gains by +10% on your next study action.',
    'en-slang': 'Comprehension allocated to 1 random course. Increases Comprehension gains by +10% on your next study action.',
    ja: 'ランダムな1科目に理解度を付与。次フェーズの学習アクションによる理解度獲得量が10%アップします。',
    zh: '随机为1门课程分配理解度。下个回合的学习行动获得的理解度提升10%。',
    'es-MX': 'Otorga Comprensión a una materia al azar. Aumenta la ganancia de Comprensión en un 10% para la siguiente acción de estudio.',
  },
  IST_09: {
    en: 'Commonly appears at Noon. If you have active assignments on your desk, adds +1 extra Stress.',
    'en-slang': 'Commonly appears at Noon. If you have active assignments on your desk, adds +1 extra Stress.',
    ja: '昼フェーズに頻出。机の上に進行中の課題がある場合、ストレスが追加で+1蓄積します。',
    zh: '高发于中午时段。若书桌上有进行中的作业，额外增加+1压力。',
    'es-MX': 'Frecuente al Mediodía. Si tienes tareas activas en la mesa, suma +1 de Estrés adicional.',
  },
  IST_10: {
    en: 'Commonly appears at Night. Increases Stamina cost of your next study action by +1.',
    'en-slang': 'Commonly appears at Night. Increases Stamina cost of your next study action by +1.',
    ja: '夜フェーズに頻出。次フェーズの学習アクションに必要な消費エネルギーが+1増加します。',
    zh: '高发于夜晚时段。次日首个学习行动的精力消耗增加+1点。',
    'es-MX': 'Frecuente en la Noche. El costo de Energía de tu siguiente acción de estudio aumentará en +1.',
  },
  IST_11: {
    en: 'Food coma drowsiness: Progress efficiency on your next study action drops by 10%.',
    'en-slang': 'Food coma drowsiness: Grind progress on your next study action drops by 10%.',
    ja: '満腹による強烈な眠気：次フェーズの課題進捗効率が10%低下します。',
    zh: '饱餐后的困意昏沉：下个回合的学习行动进度效率降低10%。',
    'es-MX': 'Somnolencia por el mal del puerco: La eficiencia de avance en la siguiente acción de estudio baja 10%.',
  },
  IST_12: {
    en: 'Productive procrastination: Stamina is burned organizing the dorm room instead of tackling assignments.',
    'en-slang': 'Productive procrastination: Stamina is burned organizing the dorm room instead of tackling assignments.',
    ja: '生産的な先延ばし：課題に向き合う代わりに部屋の掃除で体力を消費してしまいます。',
    zh: '富有成效的拖延：精力都花在了整理房间上，而非真正动手写作业。',
    'es-MX': 'Procrastinación productiva: Gastas energía limpiando el cuarto en vez de ponerte a hacer la tarea.',
  },
  IST_13: {
    en: 'If triggered during Morning or Afternoon, restores an extra +2 Energy and boosts study Progress efficiency by +10% in the next phase.',
    'en-slang': 'If hit during Morning or Afternoon, restores +2 extra Stamina and buffs next-phase grind efficiency by +10%.',
    ja: '朝または夕方フェーズに発動した場合、追加で体力+2を回復し、次フェーズの課題進捗効率が+10%アップします。',
    zh: '若在早晨或傍晚回合触发，额外恢复+2体力，并在下个回合提升+10%学习进度效率。',
    'es-MX': 'Si ocurre en la Mañana o Tarde, recupera +2 de Energía extra y aumenta +10% la eficiencia de avance en la siguiente fase.',
  },
  IST_14: {
    en: 'Understanding (+3) is allocated to 1 random course. If current Stress is 5 or higher, lowers Stress by an extra -2.',
    'en-slang': 'Brain Juice (+3) goes to 1 random course. If Panic is 5 or higher, drops an extra -2 Panic.',
    ja: 'ランダムな1科目に理解度+3を付与。現在のストレスが5以上の場合、さらにストレスを-2軽減します。',
    zh: '随机为1门课程分配+3理解度。若当前压力达到5或以上，额外降低-2压力。',
    'es-MX': 'Otorga +3 de Entendimiento a 1 materia al azar. Si tu Estrés actual es 5 o más, reduce -2 de Estrés extra.',
  },
  IST_15: {
    en: 'If triggered during Morning or Night, lowers Stress by an extra -1 thanks to the soothing warmth.',
    'en-slang': 'If hit in Morning or Night, drops -1 extra Panic from the cozy tea vibes.',
    ja: '朝または夜フェーズに発動した場合、温かいお茶の癒やし効果でさらにストレス-1。',
    zh: '若在早晨或夜晚回合触发，热茶的舒缓感将额外降低-1压力。',
    'es-MX': 'Si ocurre en la Mañana o Noche, reduce -1 de Estrés adicional gracias al calor reconfortante.',
  },
  IST_16: {
    en: 'Provides a quiet breather away from screens and textbooks with zero side effects on the next phase.',
    'en-slang': 'Gives you a peaceful screen-free breather with zero debuffs on the next phase.',
    ja: '画面や教科書から離れて静かに一息つき、次フェーズへのデメリットは一切ありません。',
    zh: '远离屏幕与课本片刻，享受宁静喘息，对下个回合没有任何负面影响。',
    'es-MX': 'Te da un respiro tranquilo lejos de pantallas y libros, sin efectos secundarios en la siguiente fase.',
  },
  IST_17: {
    en: 'If current Energy is below 4, restores an extra +1 Energy as stiff muscles relax.',
    'en-slang': 'If Stamina is under 4, gives +1 extra Stamina as your stiff shoulders loosen up.',
    ja: '現在の体力が4未満の場合、筋肉がほぐれて追加で体力+1を回復します。',
    zh: '若当前体力低于4点，随着肌肉放松额外恢复+1体力。',
    'es-MX': 'Si tu Energía actual es menor a 4, recupera +1 de Energía extra al relajar los músculos.',
  },
  IST_18: {
    en: 'A brief friendly chat without eating into study time; if current Joy is below 4, restores +1 extra Joy.',
    'en-slang': 'Quick hallway banter without wasting grind time; if Vibes are under 4, grants +1 extra Vibes.',
    ja: '学習時間を削らない気軽な挨拶。現在のやる気(Joy)が4未満なら追加で+1回復します。',
    zh: '不耽误学习的简短寒暄；若当前心情低于4点，额外恢复+1心情。',
    'es-MX': 'Una charla rápida sin quitarte tiempo de estudio; si tu Ánimo es menor a 4, recupera +1 extra.',
  },
  IST_19: {
    en: 'Refreshes your mood with a light street snack without causing heavy food-coma drowsiness.',
    'en-slang': 'Refreshes your mood with a light snack without catching a food coma debuff.',
    ja: '軽いおやつで気分をリフレッシュ。食べ過ぎによる眠気ペナルティは発生しません。',
    zh: '用轻便小食提振心情，且不会引发饱腹犯困的负面效果。',
    'es-MX': 'Refresca tu ánimo con un antojito ligero sin provocar pesadez ni sueño.',
  },
  IST_20: {
    en: 'Understanding (+2) is allocated randomly to 1 course while organizing scattered study notes.',
    'en-slang': 'Brain Juice (+2) goes to 1 random course while sorting out your messy notes.',
    ja: '散らばったノートを整理する過程で、ランダムな1科目に理解度+2が付与されます。',
    zh: '在整理散落笔记的同时，随机为1门课程增加+2理解度。',
    'es-MX': 'Otorga +2 de Entendimiento a 1 materia al azar mientras ordenas tus apuntes.',
  },
};

export function tRestSpecialEffect(restId: string, locale: LocaleId = activeLocale): string | undefined {
  if (locale === 'id') return undefined;
  return REST_SPECIAL_EFFECTS[restId]?.[locale];
}

export function localizeRest<T extends { id?: string; name: string; description?: string; specialEffect?: string }>(
  rest: T,
  locale: LocaleId = activeLocale
): T {
  if (locale === 'id' || !rest.id) return rest;
  const overlay = dataOverlays[locale]?.rests?.[rest.id];
  const translatedSpecial = tRestSpecialEffect(rest.id, locale);
  return {
    ...rest,
    name: overlay?.name ?? rest.name,
    description: overlay?.description ?? rest.description,
    specialEffect: translatedSpecial ?? (overlay as any)?.specialEffect ?? rest.specialEffect,
  };
}

export function localizeCharacter<T extends {
  id: string;
  name: string;
  major: string;
  faculty?: string;
  traitName?: string;
  positiveTrait?: string;
  negativeTrait?: string;
  finalProjectSpawn?: string;
  description?: string;
}>(char: T, locale: LocaleId = activeLocale): T {
  if (locale === 'id') return char;
  const overlay = dataOverlays[locale]?.characters?.[char.id];
  if (!overlay) return char;
  return {
    ...char,
    name: overlay.name ?? char.name,
    major: overlay.major ?? char.major,
    faculty: overlay.faculty ?? char.faculty,
    traitName: overlay.traitName ?? char.traitName,
    positiveTrait: overlay.positiveTrait ?? char.positiveTrait,
    negativeTrait: overlay.negativeTrait ?? char.negativeTrait,
    finalProjectSpawn: overlay.finalProjectSpawn ?? char.finalProjectSpawn,
    description: overlay.description ?? char.description,
  };
}

export { tAchievementCategory, tAchievementSubCategory };

export function localizeAchievement<T extends {
  id: string;
  name: string;
  desc: string;
  hint?: string;
  category?: string;
  sub_category?: string;
}>(ach: T, locale: LocaleId = activeLocale): T {
  if (locale === 'id') return ach;
  const overlay = dataOverlays[locale]?.achievements?.[ach.id];
  return {
    ...ach,
    name: overlay?.name ?? ach.name,
    desc: overlay?.desc ?? ach.desc,
    hint: overlay?.hint ?? ach.hint,
    category: tAchievementCategory(ach.category, locale),
    sub_category: tAchievementSubCategory(ach.sub_category, locale),
  };
}

export function localizeBriefing<T extends {
  characterId: string;
  extendedLore: string;
  laymanSkill: {
    skillName: string;
    summary: string;
    coreMechanicTitle: string;
    coreMechanicDesc: string;
    advantageTitle: string;
    advantageDesc: string;
    challengeTitle: string;
    challengeDesc: string;
    studentAdvice: string;
  };
}>(briefing: T, locale: LocaleId = activeLocale): T {
  if (locale === 'id') return briefing;
  const overlay = dataOverlays[locale]?.characters?.[briefing.characterId];
  if (!overlay) return briefing;

  return {
    ...briefing,
    extendedLore: overlay.extendedLore ?? briefing.extendedLore,
    laymanSkill: {
      ...briefing.laymanSkill,
      skillName: overlay.skillName ?? overlay.traitName ?? briefing.laymanSkill.skillName,
      summary: overlay.summary ?? overlay.positiveTrait ?? briefing.laymanSkill.summary,
      coreMechanicDesc: overlay.coreMechanicDesc ?? briefing.laymanSkill.coreMechanicDesc,
      advantageDesc: overlay.advantageDesc ?? briefing.laymanSkill.advantageDesc,
      challengeDesc: overlay.challengeDesc ?? briefing.laymanSkill.challengeDesc,
      studentAdvice: overlay.studentAdvice ?? briefing.laymanSkill.studentAdvice,
    },
  };
}

export function localizeEvent<T extends { id: string; title: string; narrative?: string; description?: string; choiceA?: any; choiceB?: any; optionA?: string; optionB?: string }>(
  event: T,
  locale: LocaleId = activeLocale
): T {
  if (locale === 'id') return event;
  const overlay = dataOverlays[locale]?.events?.[event.id] as any;
  if (!overlay) return event;
  return {
    ...event,
    title: overlay.title ?? event.title,
    narrative: overlay.description ?? event.narrative,
    description: overlay.description ?? event.description,
    choiceA: event.choiceA ? {
      ...event.choiceA,
      label: overlay.optionA ?? event.choiceA.label,
      text: overlay.optionA ?? event.choiceA.text,
      thought: overlay.thoughtA ?? event.choiceA.thought,
    } : event.choiceA,
    choiceB: event.choiceB ? {
      ...event.choiceB,
      label: overlay.optionB ?? event.choiceB.label,
      text: overlay.optionB ?? event.choiceB.text,
      thought: overlay.thoughtB ?? event.choiceB.thought,
    } : event.choiceB,
    optionA: overlay.optionA ?? event.optionA,
    optionB: overlay.optionB ?? event.optionB,
  };
}

export function localizeEnding<T extends { id: string; title: string }>(
  ending: T,
  locale: LocaleId = activeLocale
): T {
  if (locale === 'id') return ending;
  const overlay = dataOverlays[locale]?.endings?.[ending.id];
  if (!overlay) return ending;
  return {
    ...ending,
    title: overlay.title ?? ending.title,
    epilogue: overlay.description ?? (ending as any).epilogue,
    reflection: overlay.conditionDescription ?? (ending as any).reflection,
    description: overlay.description ?? (ending as any).description,
    conditionDescription: overlay.conditionDescription ?? (ending as any).conditionDescription,
  };
}

const STORY_EXPRESSIONS: Record<string, Partial<Record<LocaleId, string>>> = {
  Biasa: { en: 'Calm', 'en-slang': 'Chill', zh: '平常', ja: '平常', 'es-MX': 'Tranquilo' },
  Fokus: { en: 'Focused', 'en-slang': 'Locked In', zh: '专注', ja: '集中', 'es-MX': 'Enfocado' },
  Senang: { en: 'Happy', 'en-slang': 'Hyped', zh: '开心', ja: '喜悦', 'es-MX': 'Feliz' },
  Panik: { en: 'Panicked', 'en-slang': 'Freaking Out', zh: '慌张', ja: 'パニック', 'es-MX': 'En Pánico' },
  Lelah: { en: 'Tired', 'en-slang': 'Exhausted', zh: '疲惫', ja: '疲弊', 'es-MX': 'Agotado' },
  Hangat: { en: 'Warm', 'en-slang': 'Wholesome', zh: '温和', ja: '温和', 'es-MX': 'Cálido' },
  Cemas: { en: 'Anxious', 'en-slang': 'Stressed', zh: '焦虑', ja: '不安', 'es-MX': 'Ansioso' },
  Bangga: { en: 'Proud', 'en-slang': 'Flexing', zh: '自豪', ja: '誇り', 'es-MX': 'Orgulloso' },
  Sinis: { en: 'Cynical', 'en-slang': 'Salty', zh: '讽刺', ja: '皮肉', 'es-MX': 'Cínico' },
  Malu: { en: 'Embarrassed', 'en-slang': 'Shy', zh: '害羞', ja: '照れ', 'es-MX': 'Apenado' },
  Getir: { en: 'Bitter', 'en-slang': 'Down Bad', zh: '苦涩', ja: '苦笑', 'es-MX': 'Agridulce' },
  Code_Blue: { en: 'Code Blue', 'en-slang': 'Emergency', zh: '紧急代号', ja: '緊急警報', 'es-MX': 'Código Azul' },
  Tertekan: { en: 'Under Pressure', 'en-slang': 'Cooked', zh: '压力', ja: '圧迫感', 'es-MX': 'Agobiado' },
  Kaget: { en: 'Shocked', 'en-slang': 'Shook', zh: '吃惊', ja: '驚愕', 'es-MX': 'Sorprendido' },
  Semangat: { en: 'Fired Up', 'en-slang': 'Pumped', zh: '干劲', ja: '気合', 'es-MX': 'Con Todo' },
  Khawatir: { en: 'Worried', 'en-slang': 'Concerned', zh: '担忧', ja: '心配', 'es-MX': 'Preocupado' },
  Sedih: { en: 'Sad', 'en-slang': 'Down', zh: '难过', ja: '悲哀', 'es-MX': 'Triste' },
};

export function tStoryExpression(expr: string, locale: LocaleId = activeLocale): string {
  if (locale === 'id') return expr;
  return STORY_EXPRESSIONS[expr]?.[locale] ?? expr;
}

const CARD_CATEGORIES: Record<string, Partial<Record<LocaleId, string>>> = {
  Semua: { en: 'All', 'en-slang': 'All', zh: '全部', ja: 'すべて', 'es-MX': 'Todos' },
  'Manajemen Waktu': { en: 'Time Management', 'en-slang': 'Time Management', zh: '时间管理', ja: '時間管理', 'es-MX': 'Gestión del Tiempo' },
  'Metode Belajar Kognitif': { en: 'Cognitive Learning', 'en-slang': 'Cognitive Learning', zh: '认知学习法', ja: '認知学習法', 'es-MX': 'Aprendizaje Cognitivo' },
  'Regulasi Diri & Psikologi': { en: 'Self-Regulation & Psychology', 'en-slang': 'Self-Regulation & Psychology', zh: '自我调节与心理', ja: '自己調整・心理', 'es-MX': 'Autorregulación y Psicología' },
  'Strategi Eksekusi & Fokus': { en: 'Execution & Focus', 'en-slang': 'Execution & Focus', zh: '执行策略与专注', ja: '実行戦略・集中', 'es-MX': 'Ejecución y Enfoque' },
  'Kesehatan & Pemulihan': { en: 'Health & Recovery', 'en-slang': 'Health & Recovery', zh: '健康与恢复', ja: '健康・回復', 'es-MX': 'Salud y Recuperación' },
  'Belajar Bersama & Bantuan': { en: 'Collaborative Learning & Support', 'en-slang': 'Group Study & Help', zh: '协作学习与辅导', ja: '共同学習・サポート', 'es-MX': 'Estudio en Grupo y Apoyo' },
  'Metakognisi & Refleksi': { en: 'Metacognition & Reflection', 'en-slang': 'Mindset & Review', zh: '元认知与反思', ja: 'メタ認知・振り返り', 'es-MX': 'Metacognición y Reflexión' },
};

export function tCardCategory(cat: string, locale: LocaleId = activeLocale): string {
  if (locale === 'id') return cat;
  return CARD_CATEGORIES[cat]?.[locale] ?? cat;
}

const REAL_WORLD_CREATOR_LOCALES: Record<string, Partial<Record<LocaleId, string>>> = {
  TEK_06: {
    en: 'Robert Wilson et al. & Carl Lewis',
    'en-slang': 'Robert Wilson et al. & Carl Lewis',
    zh: '罗伯特·威尔逊等与卡尔·刘易斯',
    ja: 'ロバート・ウィルソン他＆カール・ルイス',
    'es-MX': 'Robert Wilson et al. y Carl Lewis',
  },
  TEK_16: {
    en: 'Hermann Ebbinghaus & John Dunlosky et al.',
    'en-slang': 'Hermann Ebbinghaus & John Dunlosky et al.',
    zh: '赫尔曼·艾宾浩斯与约翰·邓罗斯基等',
    ja: 'ヘルマン・エビングハウス＆ジョン・ダンロスキー他',
    'es-MX': 'Hermann Ebbinghaus y John Dunlosky et al.',
  },
  FAL_01: {
    en: 'John Locke & Classical Logic Tradition',
    'en-slang': 'John Locke & Classical Logic Tradition',
    zh: '约翰·洛克与古典逻辑传统',
    ja: 'ジョン・ロック＆古典論理学の伝統',
    'es-MX': 'John Locke y la Tradición Lógica Clásica',
  },
  FAL_02: {
    en: 'Aristotle & Modern Informal Logic',
    'en-slang': 'Aristotle & Modern Informal Logic',
    zh: '亚里士多德与现代非形式逻辑',
    ja: 'アリストテレス＆現代非形式論理学',
    'es-MX': 'Aristóteles y la Lógica Informal Moderna',
  },
  FAL_05: {
    en: 'Dichotomous Logic Tradition & Aaron T. Beck',
    'en-slang': 'Dichotomous Logic Tradition & Aaron T. Beck',
    zh: '二分逻辑传统与阿伦·贝克',
    ja: '二分法論理の伝統＆アーロン・ベック',
    'es-MX': 'Tradición Lógica Dicotómica y Aaron T. Beck',
  },
  TEK_59: {
    en: 'Recovery Psychology & Social Restoration',
    'en-slang': 'Recovery Psychology & Social Restoration',
    zh: '复原心理学与社会修复',
    ja: '回復心理学＆社会関係の修復',
    'es-MX': 'Psicología de Recuperación y Restauración Social',
  },
  NEG_01: {
    en: 'Nostalgic Rumination & Rosy Retrospection',
    'en-slang': 'Nostalgic Rumination & Rosy Retrospection',
    zh: '怀旧反刍与美好回忆偏误',
    ja: 'ノスタルジア的反芻＆バラ色の回顧',
    'es-MX': 'Rumiación Nostálgica y Retrospección Rosa',
  },
};

const REAL_WORLD_YEAR_LOCALES: Record<string, Partial<Record<LocaleId, string>>> = {
  FAL_02: {
    en: '350 BCE / 1950s',
    'en-slang': '350 BCE / 1950s',
    zh: '公元前350年 / 20世纪50年代',
    ja: '紀元前350年 / 1950年代',
    'es-MX': '350 a.C. / 1950s',
  },
  TEK_08: {
    en: '1970s',
    'en-slang': '1970s',
    zh: '20世纪70年代',
    ja: '1970年代',
    'es-MX': 'década de 1970',
  },
  TEK_30: {
    en: '1940s / 2010',
    'en-slang': '1940s / 2010',
    zh: '20世纪40年代 / 2010',
    ja: '1940年代 / 2010',
    'es-MX': 'década de 1940 / 2010',
  },
  NEG_01: {
    en: 'Modern Cognitive Psychology',
    'en-slang': 'Modern Cognitive Psychology',
    zh: '现代认知心理学',
    ja: '現代認知心理学',
    'es-MX': 'Psicología Cognitiva Moderna',
  },
  NEG_02: {
    en: 'Clinical Psychology',
    'en-slang': 'Clinical Psychology',
    zh: '临床心理学',
    ja: '臨床心理学',
    'es-MX': 'Psicología Clínica',
  },
};

export function localizeRealWorldTechnique(
  technique: RealWorldTechnique,
  locale: LocaleId = activeLocale
): RealWorldTechnique {
  if (locale === 'id') return technique;
  const overlay = realWorldOverlays[locale]?.[technique.id];
  const localizedCreator = overlay?.creator ?? REAL_WORLD_CREATOR_LOCALES[technique.id]?.[locale] ?? technique.creator;
  const localizedYear = overlay?.originYear ?? REAL_WORLD_YEAR_LOCALES[technique.id]?.[locale] ?? technique.originYear;
  return {
    ...technique,
    category: tCardCategory(technique.category, locale) as any,
    creator: localizedCreator,
    originYear: localizedYear,
    realDefinition: overlay?.realDefinition ?? technique.realDefinition,
    cognitiveMechanism: overlay?.cognitiveMechanism ?? technique.cognitiveMechanism,
    practicalApplication: overlay?.practicalApplication ?? technique.practicalApplication,
    gameplayContext: overlay?.gameplayContext ?? technique.gameplayContext,
  };
}

export function tAchievementTrigger(trigger: string, locale: LocaleId = activeLocale): string {
  if (locale === 'id') return trigger;
  if (trigger === 'Runtime (In-Game)') {
    if (locale === 'ja') return 'プレイ中（リアルタイム）';
    if (locale === 'zh') return '游戏进行中 (实时)';
    if (locale === 'es-MX') return 'En Partida (En Vivo)';
    return 'Runtime (In-Game)';
  }
  if (trigger === 'Run-End Evaluation') {
    if (locale === 'ja') return '学期末評価時';
    if (locale === 'zh') return '学期结束结算';
    if (locale === 'es-MX') return 'Evaluación de Fin de Semestre';
    return 'Run-End Evaluation';
  }
  return trigger;
}

export function tDuration(seconds: number | string, locale: LocaleId = activeLocale): string {
  const num = typeof seconds === 'number' ? seconds : parseFloat(seconds);
  const formatted = isNaN(num) ? String(seconds) : num.toFixed(1);
  if (locale === 'id') return `${formatted} dtk`;
  if (locale === 'ja' || locale === 'zh') return `${formatted}秒`;
  return `${formatted}s`;
}

export function tSpeedOption(spd: 'Normal' | 'Cepat' | 'Instan', locale: LocaleId = activeLocale): string {
  if (locale === 'id') {
    return spd === 'Normal' ? 'Normal (40ms)' : spd === 'Cepat' ? 'Cepat (15ms)' : 'Instan (Tanpa Jeda)';
  }
  if (locale === 'ja') {
    return spd === 'Normal' ? '標準 (40ms)' : spd === 'Cepat' ? '高速 (15ms)' : '瞬間 (待機なし)';
  }
  if (locale === 'zh') {
    return spd === 'Normal' ? '标准 (40ms)' : spd === 'Cepat' ? '快速 (15ms)' : '瞬间 (无等待)';
  }
  if (locale === 'es-MX') {
    return spd === 'Normal' ? 'Normal (40ms)' : spd === 'Cepat' ? 'Rápido (15ms)' : 'Instantáneo (Sin Pausa)';
  }
  return spd === 'Normal' ? 'Normal (40ms)' : spd === 'Cepat' ? 'Fast (15ms)' : 'Instant (No Delay)';
}

export function tAutoPlayDelayOption(spd: 'Santai' | 'Normal' | 'Cepat', locale: LocaleId = activeLocale): string {
  if (locale === 'id') {
    return spd === 'Santai' ? 'Santai (3 Detik)' : spd === 'Normal' ? 'Normal (2 Detik)' : 'Cepat (1 Detik)';
  }
  if (locale === 'ja') {
    return spd === 'Santai' ? 'ゆっくり (3秒)' : spd === 'Normal' ? '標準 (2秒)' : '高速 (1秒)';
  }
  if (locale === 'zh') {
    return spd === 'Santai' ? '悠闲 (3秒)' : spd === 'Normal' ? '标准 (2秒)' : '快速 (1秒)';
  }
  if (locale === 'es-MX') {
    return spd === 'Santai' ? 'Relajado (3s)' : spd === 'Normal' ? 'Normal (2s)' : 'Rápido (1s)';
  }
  return spd === 'Santai' ? 'Relaxed (3s)' : spd === 'Normal' ? 'Normal (2s)' : 'Fast (1s)';
}

export function tTextScaleOption(scale: 'Kecil' | 'Normal' | 'Besar' | 'Ekstra', locale: LocaleId = activeLocale): string {
  const pctMap = { Kecil: '92%', Normal: '100%', Besar: '108%', Ekstra: '116%' };
  const labelMap: Record<string, Partial<Record<LocaleId, string>>> = {
    Kecil: { en: 'Small', 'en-slang': 'Small', zh: '小', ja: '小', 'es-MX': 'Pequeño' },
    Normal: { en: 'Normal', 'en-slang': 'Normal', zh: '标准', ja: '標準', 'es-MX': 'Normal' },
    Besar: { en: 'Large', 'en-slang': 'Large', zh: '大', ja: '大', 'es-MX': 'Grande' },
    Ekstra: { en: 'Extra', 'en-slang': 'Extra', zh: '特大', ja: '特大', 'es-MX': 'Extra' },
  };
  const label = locale === 'id' ? scale : (labelMap[scale]?.[locale] ?? scale);
  return `${label} (${pctMap[scale]})`;
}

export function tTempoLabel(rawLabel: string, locale: LocaleId = activeLocale): string {
  if (locale === 'id') return rawLabel;
  if (rawLabel.includes('Spontan') || rawLabel.includes('Spontaneous')) {
    if (locale === 'zh') return '果断直觉型';
    if (locale === 'ja') return '直感・即断タイプ';
    if (locale === 'es-MX') return 'Decisor Espontáneo y Ágil';
    if (locale === 'en-slang') return 'Fast & Instinctive';
    return 'Fast & Decisive';
  }
  if (rawLabel.includes('Analitis') || rawLabel.includes('Analytical')) {
    if (locale === 'zh') return '深思分析型';
    if (locale === 'ja') return '分析・熟考タイプ';
    if (locale === 'es-MX') return 'Planificador Analítico y Metódico';
    if (locale === 'en-slang') return 'Calculated & Deep';
    return 'Analytical & Deliberate';
  }
  if (locale === 'zh') return '稳健均衡型';
  if (locale === 'ja') return '慎重・バランス型';
  if (locale === 'es-MX') return 'Deliberado-Equilibrado';
  return 'Deliberate-Balanced';
}

export function tPlayStyleCategory(category: string, locale: LocaleId = activeLocale): string {
  const map: Record<string, Record<LocaleId, string>> = {
    KONSISTEN: {
      id: 'KONSISTEN',
      en: 'CONSISTENT',
      'en-slang': 'STEADY',
      zh: '持之以恒',
      ja: '継続重視',
      'es-MX': 'CONSTANTE',
    },
    DEADLINER: {
      id: 'DEADLINER',
      en: 'DEADLINER',
      'en-slang': 'CLUTCH',
      zh: '冲刺型',
      ja: '追い込み型',
      'es-MX': 'DE ÚLTIMA HORA',
    },
    STRATEGIS: {
      id: 'STRATEGIS',
      en: 'STRATEGIC',
      'en-slang': 'BIG BRAIN',
      zh: '策略统筹',
      ja: '戦略家',
      'es-MX': 'ESTRATÉGICO',
    },
    REHAT: {
      id: 'REHAT',
      en: 'RECOVERY',
      'en-slang': 'CHILL',
      zh: '注重休整',
      ja: '休息重視',
      'es-MX': 'EQUILIBRIO VITAL',
    },
    SEIMBANG: {
      id: 'SEIMBANG',
      en: 'BALANCED',
      'en-slang': 'WELL-ROUNDED',
      zh: '全面均衡',
      ja: 'バランス型',
      'es-MX': 'BALANCEADO',
    },
  };
  return map[category]?.[locale] ?? category;
}

const ACTION_LOG_CTX = {
  t,
  tCourse,
  tScale,
  localizeRest,
  localizeTask,
  localizeEvent,
};

export function localizeFloatingBadgeText(text: string, locale: LocaleId = activeLocale): string {
  return localizeFloatingBadgeTextImpl(text, locale, ACTION_LOG_CTX);
}

export function formatActionLogTitle(item: ActionLogEntry, locale: LocaleId = activeLocale): string {
  return formatActionLogTitleImpl(item, locale, ACTION_LOG_CTX);
}

export function formatActionLogDescription(item: ActionLogEntry, locale: LocaleId = activeLocale): string {
  return formatActionLogDescriptionImpl(item, locale, ACTION_LOG_CTX);
}

export function formatActionLogEffect(eff: string, locale: LocaleId = activeLocale): string {
  return formatActionLogEffectImpl(eff, locale, ACTION_LOG_CTX);
}

export function tTaskName(rawName: string, locale: LocaleId = activeLocale): string {
  if (locale === 'id') return rawName;
  return findLocalizedTaskName(rawName, locale, ACTION_LOG_CTX);
}

