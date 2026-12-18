// src/engine/i18nActionLog.ts - Pure localization helpers for Action Log & Floating Badges across all 6 locales
import type { ActionLogEntry, RestData, CampusEventData, TaskScale } from '../data/types';
import restJson from '../data/istirahat.json';
import taskJson from '../data/tugas_karakter.json';
import eventJson from '../data/event_kampus.json';

export type ActionLogLocale = 'id' | 'en' | 'en-slang' | 'zh' | 'ja' | 'es-MX';

type SimpleTaskItem = { id?: string; name: string; description?: string };

export interface I18nActionLogCtx {
  t: (key: string, params?: Record<string, string | number>, locale?: ActionLogLocale) => string;
  tCourse: (course: string, locale?: ActionLogLocale) => string;
  tScale: (scale: TaskScale, locale?: ActionLogLocale) => string;
  localizeRest: (rest: RestData, locale?: ActionLogLocale) => RestData;
  localizeTask: (task: SimpleTaskItem, locale?: ActionLogLocale) => SimpleTaskItem;
  localizeEvent: (ev: CampusEventData, locale?: ActionLogLocale) => CampusEventData;
}

const ALL_RESTS = restJson as unknown as RestData[];
const ALL_TASKS = taskJson as unknown as SimpleTaskItem[];
const ALL_EVENTS = eventJson as unknown as CampusEventData[];

const pick = (locale: ActionLogLocale, map: Record<Exclude<ActionLogLocale, 'id'>, string>): string =>
  locale === 'id' ? map.en : (map[locale] ?? map.en);

export function findLocalizedTaskName(rawName: string, locale: ActionLogLocale, ctx: I18nActionLogCtx): string {
  const found = ALL_TASKS.find((t) => t.name === rawName);
  return found ? ctx.localizeTask(found, locale).name : ctx.localizeTask({ name: rawName }, locale).name;
}

function findLocalizedEvent(rawTitle: string, locale: ActionLogLocale, ctx: I18nActionLogCtx): CampusEventData | null {
  const found = ALL_EVENTS.find((e) => e.title === rawTitle);
  return found ? ctx.localizeEvent(found, locale) : null;
}

export function localizeFloatingBadgeTextImpl(
  text: string,
  locale: ActionLogLocale,
  ctx: I18nActionLogCtx
): string {
  if (locale === 'id' || !text) return text;

  // 1. Stat delta badges: "+15 Progres", "+3 Pemahaman", "-2 Energi", "+1 Joy", "+2 Stres"
  const statMatch = text.match(/^([+-]?\d+)\s+(Progres|Pemahaman|Energi|Joy|Stres)(.*)$/i);
  if (statMatch) {
    const num = statMatch[1];
    const rawStat = statMatch[2].toLowerCase();
    const rest = statMatch[3] ?? '';
    const keyMap: Record<string, string> = {
      progres: 'common.progress',
      pemahaman: 'common.understanding',
      energi: 'common.energy',
      joy: 'common.joy',
      stres: 'common.stress',
    };
    const label = ctx.t(keyMap[rawStat] ?? 'common.progress', undefined, locale);
    let suffix = rest;
    if (rest.includes('Flow State')) {
      suffix = ' (Flow State)';
    } else if (rest.includes('Tertahan WOOP')) {
      suffix = pick(locale, {
        en: ' (Blocked by WOOP)',
        'en-slang': ' (WOOP Blocked)',
        zh: '（WOOP 抵消）',
        ja: '（WOOP軽減）',
        'es-MX': ' (Bloqueado WOOP)',
      });
    }
    return `${num} ${label}${suffix}`;
  }

  // 2. Fallacy infiltration: "⚠️ Kesesatan Logika Masuk: <Name>"
  const fallacyMatch = text.match(/Kesesatan Logika Masuk:\s*(.+)$/i);
  if (fallacyMatch) {
    const name = fallacyMatch[1].trim();
    return pick(locale, {
      en: `⚠️ Logical Fallacy Added: ${name}`,
      'en-slang': `⚠️ Fallacy Trap Added: ${name}`,
      zh: `⚠️ 逻辑谬误混入：${name}`,
      ja: `⚠️ 誤謬カード混入：${name}`,
      'es-MX': `⚠️ Falacia Añadida: ${name}`,
    });
  }

  // 3. Sleep consolidation: "✨ Konsolidasi Tidur: +X Pemahaman (Course)"
  const sleepMatch = text.match(/Konsolidasi Tidur:\s*\+(\d+)\s*Pemahaman\s*\(([^)]+)\)/i);
  if (sleepMatch) {
    const gain = sleepMatch[1];
    const course = ctx.tCourse(sleepMatch[2].trim(), locale);
    const undLabel = ctx.t('common.understanding', undefined, locale);
    return pick(locale, {
      en: `✨ Sleep Consolidation: +${gain} ${undLabel} (${course})`,
      'en-slang': `✨ Sleep Sync: +${gain} ${undLabel} (${course})`,
      zh: `✨ 睡眠记忆巩固：+${gain} ${undLabel}（${course}）`,
      ja: `✨ 睡眠記憶定着：+${gain} ${undLabel}（${course}）`,
      'es-MX': `✨ Consolidación del Sueño: +${gain} ${undLabel} (${course})`,
    });
  }

  // 4. Commitment fulfilled: "🎯 Komitmen Ditepati: +12 Progres"
  const commitMatch = text.match(/Komitmen Ditepati:\s*\+(\d+)\s*Progres/i);
  if (commitMatch) {
    const gain = commitMatch[1];
    const progLabel = ctx.t('common.progress', undefined, locale);
    return pick(locale, {
      en: `🎯 Commitment Kept: +${gain} ${progLabel}`,
      'en-slang': `🎯 Promise Kept: +${gain} ${progLabel}`,
      zh: `🎯 承诺兑现：+${gain} ${progLabel}`,
      ja: `🎯 コミット達成：+${gain} ${progLabel}`,
      'es-MX': `🎯 Compromiso Cumplido: +${gain} ${progLabel}`,
    });
  }

  // 5. Simple status badges
  if (text.includes('Pikiran Jernih')) {
    return pick(locale, {
      en: '✨ Clear Mind Active!',
      'en-slang': '✨ Clear Mind Buff!',
      zh: '✨ 思维清明已激活！',
      ja: '✨ 明晰な頭脳が発動！',
      'es-MX': '✨ ¡Mente Clara Activa!',
    });
  }
  if (text.includes('Tebakan Akurat')) {
    return pick(locale, {
      en: '🎯 Accurate Guess!',
      'en-slang': '🎯 Nailed the Guess!',
      zh: '🎯 精准预判！',
      ja: '🎯 予測的中！',
      'es-MX': '🎯 ¡Predicción Exacta!',
    });
  }
  if (text.includes('Janji Komitmen Diikat')) {
    return pick(locale, {
      en: '📝 Commitment Locked In',
      'en-slang': '📝 Promise Locked In',
      zh: '📝 行动承诺已绑定',
      ja: '📝 実行計画をセット',
      'es-MX': '📝 Compromiso Fijado',
    });
  }
  if (text.includes('Bolos Kuliah')) {
    return pick(locale, {
      en: '+1 Class Absence',
      'en-slang': '+1 Skipped Class',
      zh: '+1 旷课记录',
      ja: '+1 講義欠席',
      'es-MX': '+1 Falta a Clase',
    });
  }

  if (text.includes('Pemahaman Nol (Straw Man)')) {
    return pick(locale, {
      en: '⚠️ Zero Understanding (Straw Man)',
      'en-slang': '⚠️ 0 Understanding (Straw Man)',
      zh: '⚠️ 理解度归零 (Straw Man)',
      ja: '⚠️ 理解度ゼロ (Straw Man)',
      'es-MX': '⚠️ Entendimiento Cero (Straw Man)',
    });
  }
  if (text.includes('Progres -50% (Survivorship Bias)')) {
    return pick(locale, {
      en: '⚠️ Progress -50% (Survivorship Bias)',
      'en-slang': '⚠️ -50% Progress (Survivorship Bias)',
      zh: '⚠️ 进度 -50% (Survivorship Bias)',
      ja: '⚠️ 進捗 -50% (Survivorship Bias)',
      'es-MX': '⚠️ Avance -50% (Survivorship Bias)',
    });
  }
  if (text.includes('+2 Stres (Ad Hominem)')) {
    return pick(locale, {
      en: '⚠️ +2 Stress (Ad Hominem)',
      'en-slang': '⚠️ +2 Stress (Ad Hominem)',
      zh: '⚠️ +2 压力 (Ad Hominem)',
      ja: '⚠️ +2 ストレス (Ad Hominem)',
      'es-MX': '⚠️ +2 Estrés (Ad Hominem)',
    });
  }
  if (text.includes('+2 Biaya Energi (Appeal to Authority)')) {
    return pick(locale, {
      en: '⚠️ +2 Energy Cost (Appeal to Authority)',
      'en-slang': '⚠️ +2 Energy Cost (Appeal to Authority)',
      zh: '⚠️ +2 体力消耗 (Appeal to Authority)',
      ja: '⚠️ +2 体力消費 (Appeal to Authority)',
      'es-MX': '⚠️ +2 Costo de Pilas (Appeal to Authority)',
    });
  }
  if (text.includes('-2 Joy (False Dilemma)')) {
    return pick(locale, {
      en: '⚠️ -2 Joy (False Dilemma)',
      'en-slang': '⚠️ -2 Vibe (False Dilemma)',
      zh: '⚠️ -2 愉悦 (False Dilemma)',
      ja: '⚠️ -2 メンタル (False Dilemma)',
      'es-MX': '⚠️ -2 Ánimo (False Dilemma)',
    });
  }
  if (text.includes('Aturan 85%: Tugas Akhir Dikumpulkan')) {
    return pick(locale, {
      en: '⚠️ 85% Rule: Final Project Submitted!',
      'en-slang': '⚠️ 85% Clutch: Thesis Shipped!',
      zh: '⚠️ 85%法则：毕业设计已突击提交！',
      ja: '⚠️ 85%ルール：卒業制作を緊急提出！',
      'es-MX': '⚠️ Regla del 85%: ¡Tesis Entregada!',
    });
  }

  for (const [needle, table] of MBTI_AFFINITY_TRANSLATIONS) {
    if (text.includes(needle)) return pick(locale, table);
  }

  const efMatch = text.match(/Efek\s+(.+?)\s+Telah Aktif!?/i);
  if (efMatch) {
    return ctx.t('campusEvent.effectActiveBadge', { effect: efMatch[1].trim() }, locale);
  }

  // V2 Task System & Closing Phase floating badges
  const urgentTaskMatch = text.match(/^⚠️\s*(.+?)\s+harus segera dikerjakan!$/i);
  if (urgentTaskMatch) {
    const tName = findLocalizedTaskName(urgentTaskMatch[1].trim(), locale, ctx);
    return pick(locale, {
      en: `⚠️ Urgent Task Arrived: ${tName}!`,
      'en-slang': `⚠️ Drop Incoming: ${tName}!`,
      zh: `⚠️ 紧急任务已送达：${tName}！`,
      ja: `⚠️ 必須課題が到着：${tName}！`,
      'es-MX': `⚠️ ¡Tarea Urgente: ${tName}!`,
    });
  }
  const newTaskMatch = text.match(/^📋\s*Tugas Baru Masuk:\s*(.+)$/i);
  if (newTaskMatch) {
    const tName = findLocalizedTaskName(newTaskMatch[1].trim(), locale, ctx);
    return pick(locale, {
      en: `📋 New Task Added: ${tName}`,
      'en-slang': `📋 New Quest Dropped: ${tName}`,
      zh: `📋 新任务已到达：${tName}`,
      ja: `📋 新しい課題が到着：${tName}`,
      'es-MX': `📋 Nueva Tarea: ${tName}`,
    });
  }
  if (text.includes('Pulang Kampung!')) {
    return pick(locale, {
      en: '🏡 Homecoming Break! Skipped 2 Cycles (No Absence)',
      'en-slang': '🏡 Homecoming Dip! Skipped 2 Cycles (Zero Penalty)',
      zh: '🏡 返乡休整！跳过 2 天（免除缺勤惩罚）',
      ja: '🏡 帰省リフレッシュ！2サイクルスキップ（欠席ペナルティなし）',
      'es-MX': '🏡 ¡Regreso a Casa! 2 Ciclos Saltados (Sin Faltas)',
    });
  }
  if (text.includes('Fase Penutup Dimulai')) {
    return pick(locale, {
      en: '✨ Post-Task Phase Started! Homecoming Break & Me Time added!',
      'en-slang': '✨ Chill Arc Started! Homecoming Break & Me Time dropped!',
      zh: '✨ 结课轻松阶段开启！Homecoming Break 与 Me Time 已加入卡组！',
      ja: '✨ 課題完了後のリラックス期間開始！特別カード2枚が追加！',
      'es-MX': '✨ ¡Cierre Relajado Iniciado! Homecoming Break y Me Time añadidos.',
    });
  }
  const masteryDoneMatch = text.match(/^🎓\s*Pemahaman\s+(.+?)\s+Tuntas/i);
  if (masteryDoneMatch) {
    const cName = ctx.tCourse(masteryDoneMatch[1].trim(), locale);
    return pick(locale, {
      en: `🎓 ${cName} Mastery Complete (120/120)!`,
      'en-slang': `🎓 ${cName} Maxed Out (120/120)!`,
      zh: `🎓 ${cName} 理解度已满（120/120）！`,
      ja: `🎓 ${cName} 理解度コンプリート（120/120）！`,
      'es-MX': `🎓 ¡Dominio de ${cName} Completo (120/120)!`,
    });
  }
  if (text.includes('Organisasi Selesai:')) {
    return pick(locale, {
      en: '🏛️ Organization Task Complete!',
      'en-slang': '🏛️ Org Side Quest Cleared!',
      zh: '🏛️ 社团任务完成！',
      ja: '🏛️ サークル課題完了！',
      'es-MX': '🏛️ ¡Tarea de Organización Completa!',
    });
  }
  if (text.includes('Riset Selesai (Fallback):')) {
    return pick(locale, {
      en: '🔬 Research Complete: +10 Understanding to lowest course!',
      'en-slang': '🔬 Research Cleared: +10 Brain Juice to lowest class!',
      zh: '🔬 科研完成：+10 理解度注入最低课程！',
      ja: '🔬 研究完了：理解度最小科目へ +10 付与！',
      'es-MX': '🔬 ¡Investigación Lista: +10 Entendimiento a la materia más baja!',
    });
  }
  if (text.includes('Riset Selesai:')) {
    return pick(locale, {
      en: '🔬 Research Complete: +20 Understanding & +15 Progress Shared!',
      'en-slang': '🔬 Research Cleared: +20 Brain Juice & +15 Progress Splashed!',
      zh: '🔬 科研任务完成：+20 理解度与 +15 进度已分配！',
      ja: '🔬 研究完了：理解度 +20 ＆ 進捗 +15 を配分！',
      'es-MX': '🔬 ¡Investigación Lista: +20 Entendimiento y +15 Avance!',
    });
  }
  if (text.includes('Lomba ') && text.includes('Selesai!')) {
    return pick(locale, {
      en: '🏆 Competition Tier Cleared! (+GPA Boost)',
      'en-slang': '🏆 Bracket Cleared! (+GPA Boost)',
      zh: '🏆 竞赛阶段晋级！（绩点加成已生效）',
      ja: '🏆 大会ステージ突破！（GPAボーナス獲得）',
      'es-MX': '🏆 ¡Nivel de Competencia Superado! (+Promedio)',
    });
  }
  const compAdvMatch = text.match(/Lanjut Lomba Tingkat\s+([^!]+)!/i);
  if (compAdvMatch) {
    const tier = compAdvMatch[1].trim();
    return pick(locale, {
      en: `🏆 Advanced to ${tier} Tier!`,
      'en-slang': `🏆 Queued Up for ${tier} Bracket!`,
      zh: `🏆 晋级 ${tier} 级别竞赛！`,
      ja: `🏆 ${tier}ステージへ進出！`,
      'es-MX': `🏆 ¡Avanzaste a nivel ${tier}!`,
    });
  }
  const optAccMatch = text.match(/Tugas\s+(.+?)\s+diterima!/i);
  if (optAccMatch) {
    const name = optAccMatch[1].trim();
    return pick(locale, {
      en: `📋 Optional Task Accepted: ${name}`,
      'en-slang': `📋 Side Quest Accepted: ${name}`,
      zh: `📋 已接取可选任务：${name}`,
      ja: `📋 任意課題を受注：${name}`,
      'es-MX': `📋 ¡Tarea Opcional Aceptada: ${name}!`,
    });
  }
  const optSkipMatch = text.match(/Tawaran\s+(.+?)\s+dilewati/i);
  if (optSkipMatch) {
    const name = optSkipMatch[1].trim();
    return pick(locale, {
      en: `⏭️ Offer Declined: ${name}`,
      'en-slang': `⏭️ Skipped Offer: ${name}`,
      zh: `⏭️ 已跳过任务：${name}`,
      ja: `⏭️ 提案を辞退：${name}`,
      'es-MX': `⏭️ Oferta Rechazada: ${name}`,
    });
  }
  const optDropMatch = text.match(/Tugas Opsional Dibatalkan:\s*(.+)$/i);
  if (optDropMatch) {
    const name = optDropMatch[1].trim();
    return pick(locale, {
      en: `📋 Optional Task Dropped: ${name}`,
      'en-slang': `📋 Side Quest Dropped: ${name}`,
      zh: `📋 已放弃可选任务：${name}`,
      ja: `📋 任意課題を辞退：${name}`,
      'es-MX': `📋 Tarea Opcional Cancelada: ${name}`,
    });
  }

  // 6. V2 Card effects & triggers
  if (text.includes('Konsolidasi Tidur Terjadwal')) {
    return pick(locale, {
      en: '🌙 Sleep Consolidation Scheduled',
      'en-slang': '🌙 Sleep Sync Queued',
      zh: '🌙 睡眠记忆巩固已排定',
      ja: '🌙 睡眠記憶定着をセット',
      'es-MX': '🌙 Consolidación del Sueño Programada',
    });
  }
  if (text.includes('Pusing Tidur Siang')) {
    return pick(locale, {
      en: '😵 Sleep Inertia (Progress ×0.7)',
      'en-slang': '😵 Nap Fog (Progress ×0.7)',
      zh: '😵 睡后眩晕（进度 ×0.7）',
      ja: '😵 睡眠慣性（進捗 ×0.7）',
      'es-MX': '😵 Inercia del Sueño (Avance ×0.7)',
    });
  }
  if (text.includes('Kewaspadaan NSDR')) {
    return pick(locale, {
      en: '⚡ NSDR Alertness (Understanding ×1.2)',
      'en-slang': '⚡ NSDR Focus Surge (Brain Juice ×1.2)',
      zh: '⚡ NSDR 清醒（理解度 ×1.2）',
      ja: '⚡ NSDR覚醒（理解度 ×1.2）',
      'es-MX': '⚡ Alerta NSDR (Entendimiento ×1.2)',
    });
  }
  if (text.includes('Fokus Olahraga (+10% Progres)')) {
    return pick(locale, {
      en: '🏃 Exercise Focus (+10% Progress)',
      'en-slang': '🏃 Workout Pump (+10% Grind)',
      zh: '🏃 运动专注（进度 +10%）',
      ja: '🏃 運動集中（進捗 +10%）',
      'es-MX': '🏃 Enfoque de Ejercicio (+10% Avance)',
    });
  }
  if (text.includes('Fokus Olahraga')) {
    return pick(locale, {
      en: '🏃 Exercise Focus (+1 Hand Card & +10% Progress)',
      'en-slang': '🏃 Workout Pump (+1 Card & +10% Grind)',
      zh: '🏃 运动专注（手牌 +1 且进度 +10%）',
      ja: '🏃 運動集中（手札 +1 ＆ 進捗 +10%）',
      'es-MX': '🏃 Enfoque de Ejercicio (+1 Carta y +10% Avance)',
    });
  }
  if (text.includes('Udara Segar')) {
    return pick(locale, {
      en: '🌳 Fresh Air (+1 Reroll)',
      'en-slang': '🌳 Fresh Air (+1 Reroll)',
      zh: '🌳 新鲜空气（+1 重掷机会）',
      ja: '🌳 外気浴（+1 リロール）',
      'es-MX': '🌳 Aire Fresco (+1 Cambio de Idea)',
    });
  }
  if (text.includes('Sinergi Peer Teaching')) {
    return pick(locale, {
      en: '👥 Peer Teaching Synergy (+18 Understanding)',
      'en-slang': '👥 Study Buddy Synergy (+18 Brain Juice)',
      zh: '👥 同伴教学联动（+18 理解度）',
      ja: '👥 ピアティーチング共鳴（+18 理解度）',
      'es-MX': '👥 Sinergia de Enseñanza Entre Pares (+18 Entendimiento)',
    });
  }
  if (text.includes('Tahu Celah')) {
    return pick(locale, {
      en: '💡 Knowledge Gap Found (+25% Next Understanding)',
      'en-slang': '💡 Gap Spotted (+25% Next Brain Juice)',
      zh: '💡 查漏补缺（下次学习理解度 +25%）',
      ja: '💡 弱点発見（次回の理解度 +25%）',
      'es-MX': '💡 Brecha Detectada (+25% Próximo Entendimiento)',
    });
  }
  if (text.includes('Kebanyakan Ngobrol')) {
    return pick(locale, {
      en: '🗣️ Too Much Chitchat (Low Focus)',
      'en-slang': '🗣️ Yapping Too Much (Lost Focus)',
      zh: '🗣️ 闲聊过多（注意力分散）',
      ja: '🗣️ 雑談過多（集中力低下）',
      'es-MX': '🗣️ Mucha Plática (Bajo Enfoque)',
    });
  }
  if (text.includes('Diskusi Kelompok Produktif')) {
    return pick(locale, {
      en: '👥 Productive Study Group!',
      'en-slang': '👥 Locked-in Study Sesh!',
      zh: '👥 高效小组讨论！',
      ja: '👥 有意義なグループ学習！',
      'es-MX': '👥 ¡Grupo de Estudio Productivo!',
    });
  }
  if (text.includes('Rapat Mendadak Dosen')) {
    return pick(locale, {
      en: '⚠️ Urgent Faculty Meeting (Brief Consult)',
      'en-slang': '⚠️ Prof Meeting Interrupted (Quick Wrap)',
      zh: '⚠️ 教师紧急会议（简短咨询）',
      ja: '⚠️ 教授の緊急会議（短時間相談）',
      'es-MX': '⚠️ Junta de Profesores (Consulta Rápida)',
    });
  }
  if (text.includes('Bimbingan Dosen: Jaminan Kartu Kognitif')) {
    return pick(locale, {
      en: '🎓 Office Hours: Guaranteed Cognitive Technique',
      'en-slang': '🎓 Office Hours: Guaranteed Meta Drop',
      zh: '🎓 教师答疑：必出认知学习卡',
      ja: '🎓 オフィスアワー：学習技法カード確定',
      'es-MX': '🎓 Asesoría Docente: Técnica Cognitiva Garantizada',
    });
  }
  if (text.includes('Error Log: Fokus 1 Kartu')) {
    return pick(locale, {
      en: '🔍 Error Log: Single-Card Focus (Effect ×1.5)',
      'en-slang': '🔍 Error Log: Hyperfocus (Effect ×1.5)',
      zh: '🔍 错题本：单卡极度专注（效果 ×1.5）',
      ja: '🔍 エラーログ：1枚集中（効果 ×1.5）',
      'es-MX': '🔍 Registro de Errores: Foco en 1 Carta (Efecto ×1.5)',
    });
  }
  if (text.includes('Uji Mandiri Berhasil')) {
    return pick(locale, {
      en: '💯 Practice Test Aced!',
      'en-slang': '💯 Practice Test Crushed!',
      zh: '💯 自测大获全胜！',
      ja: '💯 模擬テスト大成功！',
      'es-MX': '💯 ¡Examen de Práctica Dominado!',
    });
  }
  if (text.includes('Evaluasi Soal Keliru')) {
    return pick(locale, {
      en: '📝 Reviewing Mistaken Questions',
      'en-slang': '📝 Checking Missed Questions',
      zh: '📝 错题反思复盘',
      ja: '📝 誤答の見直し',
      'es-MX': '📝 Revisión de Errores',
    });
  }
  if (text.includes('Kalibrasi Meleset')) {
    return pick(locale, {
      en: '⚠️ Calibration Missed',
      'en-slang': '⚠️ Guess Missed',
      zh: '⚠️ 校准偏差',
      ja: '⚠️ 認識のズレ',
      'es-MX': '⚠️ Calibración Fallida',
    });
  }
  if (text.includes('Meja Bersih Bebas Distraksi')) {
    return pick(locale, {
      en: '✨ Clean Desk, Zero Distractions',
      'en-slang': '✨ Clean Desk, Zero Clutter',
      zh: '✨ 桌面整洁无干扰',
      ja: '✨ デスク清掃完了・集中環境',
      'es-MX': '✨ Escritorio Limpio Sin Distracciones',
    });
  }
  if (text.includes('Catatan Cornell: Jaminan Kartu Belajar')) {
    return pick(locale, {
      en: '📑 Cornell Notes: Guaranteed Study Card',
      'en-slang': '📑 Cornell Notes: Study Card Guaranteed',
      zh: '📑 康奈尔笔记：必出学习卡',
      ja: '📑 コーネル式ノート：学習カード確定',
      'es-MX': '📑 Notas Cornell: Carta de Estudio Garantizada',
    });
  }
  if (text.includes('Atasi Kertas Kosong')) {
    return pick(locale, {
      en: '⚡ Blank Page Conquered (+21 Progress)',
      'en-slang': '⚡ Blank Page Beaten (+21 Progress)',
      zh: '⚡ 克服空白纸张（+21 进度）',
      ja: '⚡ 白紙の壁を突破（+21 進捗）',
      'es-MX': '⚡ Página en Blanco Superada (+21 Avance)',
    });
  }
  if (text.includes('Menulis Cepat')) {
    return pick(locale, {
      en: '⚡ Rapid Freewriting (+14 Progress)',
      'en-slang': '⚡ Fast Freewriting (+14 Progress)',
      zh: '⚡ 自由心流写作（+14 进度）',
      ja: '⚡ フリーライティング（+14 進捗）',
      'es-MX': '⚡ Escritura Rápida (+14 Avance)',
    });
  }
  if (text.includes('Self-Compassion: Stres Mereda')) {
    return pick(locale, {
      en: '🕊️ Self-Compassion: Stress Relieved',
      'en-slang': '🕊️ Self-Compassion: Panic Dropped',
      zh: '🕊️ 自我关怀：压力大幅减轻',
      ja: '🕊️ セルフ・コンパッション：ストレス解消',
      'es-MX': '🕊️ Autocompasión: Estrés Aliviado',
    });
  }
  const debuffClearMatch = text.match(/Beban\s*'(.+?)'\s*Dihapus/i);
  if (debuffClearMatch) {
    return pick(locale, {
      en: `🕊️ Debuff Cleared: ${debuffClearMatch[1]}`,
      'en-slang': `🕊️ Cleansed Debuff: ${debuffClearMatch[1]}`,
      zh: `🕊️ 负面状态已消除：${debuffClearMatch[1]}`,
      ja: `🕊️ デバフ解除：${debuffClearMatch[1]}`,
      'es-MX': `🕊️ Carga Eliminada: ${debuffClearMatch[1]}`,
    });
  }
  if (text.includes('Spaced Echo Tuntas: +5 Penguasaan Materi')) {
    return pick(locale, {
      en: '👑 Spaced Echo Complete: +5 Mastery',
      'en-slang': '👑 Spaced Echo Maxed: +5 Mastery',
      zh: '👑 间隔回响达成：+5 知识精通',
      ja: '👑 分散リピート完了：+5 知識完全習得',
      'es-MX': '👑 Eco Espaciado Completo: +5 Dominio',
    });
  }
  const echoStageMatch = text.match(/Spaced Echo\s*\(Tahap\s*(\d+)\):\s*Kembali Besok/i);
  if (echoStageMatch) {
    const stage = echoStageMatch[1];
    return pick(locale, {
      en: `🔄 Spaced Echo (Stage ${stage}): Returns Tomorrow`,
      'en-slang': `🔄 Spaced Echo (Tier ${stage}): Back Tomorrow`,
      zh: `🔄 间隔回响（阶段 ${stage}）：明日归队`,
      ja: `🔄 分散リピート（段階 ${stage}）：明日手札へ復帰`,
      'es-MX': `🔄 Eco Espaciado (Etapa ${stage}): Regresa Mañana`,
    });
  }
  if (text.includes('Zona Pas Belajar')) {
    return pick(locale, {
      en: '🎯 Optimal Learning Zone (+18 Understanding)',
      'en-slang': '🎯 Goldilocks Zone (+18 Brain Juice)',
      zh: '🎯 黄金挑战区间（+18 理解度）',
      ja: '🎯 適度な難易度ゾーン（+18 理解度）',
      'es-MX': '🎯 Zona de Aprendizaje Óptima (+18 Entendimiento)',
    });
  }
  if (text.includes('Materi Terlalu Mudah')) {
    return pick(locale, {
      en: '📖 Material Too Easy',
      'en-slang': '📖 Too Easy, No Challenge',
      zh: '📖 课题过于简单',
      ja: '📖 難易度が低すぎる',
      'es-MX': '📖 Material Demasiado Fácil',
    });
  }
  if (text.includes('Materi Terlalu Sulit')) {
    return pick(locale, {
      en: '⚠️ Material Too Difficult (+2 Stress)',
      'en-slang': '⚠️ Way Too Hard (+2 Panic)',
      zh: '⚠️ 课题过难产生超载（+2 压力）',
      ja: '⚠️ 難易度が高すぎて混乱（+2 ストレス）',
      'es-MX': '⚠️ Material Demasiado Difícil (+2 Estrés)',
    });
  }
  if (text.includes('Konsep Sulit Ditembus')) {
    return pick(locale, {
      en: '💡 Hard Concept Cracked (+10 Understanding)',
      'en-slang': '💡 Tough Concept Beaten (+10 Brain Juice)',
      zh: '💡 攻破攻坚难点（+10 理解度）',
      ja: '💡 難解な概念を克服（+10 理解度）',
      'es-MX': '💡 Concepto Difícil Superado (+10 Entendimiento)',
    });
  }
  if (text.includes('Ide Cemerlang Muncul!')) {
    return pick(locale, {
      en: '💡 Eureka Moment! (+25 Progress)',
      'en-slang': '💡 Big Brain Epiphany! (+25 Progress)',
      zh: '💡 灵光一闪！顿悟迸发（+25 进度）',
      ja: '💡 ひらめき炸裂！（+25 進捗）',
      'es-MX': '💡 ¡Momento Eureka! (+25 Avance)',
    });
  }
  if (text.includes('Jalan Sore Santai')) {
    return pick(locale, {
      en: '🚶 Evening Walk (+4 Progress)',
      'en-slang': '🚶 Sunset Stroll (+4 Progress)',
      zh: '🚶 漫步傍晚校园（+4 进度）',
      ja: '🚶 夕方のキャンパス散歩（+4 進捗）',
      'es-MX': '🚶 Paseo Vespertino (+4 Avance)',
    });
  }
  if (text.includes('Menyelidiki Fakta')) {
    return pick(locale, {
      en: '🧠 Investigating Facts (+10 Understanding)',
      'en-slang': '🧠 Fact Checking Deep Dive (+10 Brain Juice)',
      zh: '🧠 深入探究事实原理（+10 理解度）',
      ja: '🧠 事実の深掘り調査（+10 理解度）',
      'es-MX': '🧠 Investigando Hechos (+10 Entendimiento)',
    });
  }
  if (text.includes('Membedakan Konsep Antar-Matkul')) {
    return pick(locale, {
      en: '🔄 Contrast Concepts Across Courses',
      'en-slang': '🔄 Cross-Class Concept Clash',
      zh: '🔄 跨课程对比概念差异',
      ja: '🔄 科目間の概念比較',
      'es-MX': '🔄 Comparando Conceptos Entre Materias',
    });
  }
  if (text.includes('Menguji Batas Materi')) {
    return pick(locale, {
      en: '⚠️ Stress-Testing Theory (+14 Understanding, +3 Stress)',
      'en-slang': '⚠️ Pushing Theory Limits (+14 Brain Juice, +3 Panic)',
      zh: '⚠️ 极限辨析反思（+14 理解度，+3 压力）',
      ja: '⚠️ 理論の限界検証（+14 理解度，+3 ストレス）',
      'es-MX': '⚠️ Probando Límites de la Materia (+14 Entendimiento, +3 Estrés)',
    });
  }
  if (text.includes('Sinergi Konsultasi Dosen: Jam Terbang Aktif!')) {
    return pick(locale, {
      en: '🔥 Faculty Synergy: Flight Hours Buff Active!',
      'en-slang': '🔥 Prof Synergy: Flight Hours Buff Active!',
      zh: '🔥 答疑联动：飞行经验专属光环已激活！',
      ja: '🔥 教授相談シナジー：経験値ボーナス発動！',
      'es-MX': '🔥 ¡Sinergia con Docente: Horas de Vuelo Activas!',
    });
  }
  if (text.includes('Latihan Terarah di Batas Kemampuan')) {
    return pick(locale, {
      en: '💪 Deliberate Practice at the Limit',
      'en-slang': '💪 Grinding at Edge of Skill',
      zh: '💪 极限刻意练习达成',
      ja: '💪 限界突破の意図的練習',
      'es-MX': '💪 Práctica Deliberada al Límite',
    });
  }
  if (text.includes('Me Time: Relaksasi')) {
    return pick(locale, {
      en: '☕ Me Time: Relaxation & +1 Reroll',
      'en-slang': '☕ Me Time: Chill Vibes & +1 Reroll',
      zh: '☕ 惬意独处：放松充电与 +1 重掷',
      ja: '☕ 自由時間：リフレッシュ＆ +1 リロール',
      'es-MX': '☕ Tiempo para Mí: Relax y +1 Cambio de Idea',
    });
  }

  // 7. V1 cards & mechanics
  if (text.includes('Task Chunking: Tugas Dipecah 3 Sub-Tugas')) {
    return pick(locale, {
      en: '✂️ Task Chunking: Split into 3 Sub-Tasks',
      'en-slang': '✂️ Task Chunking: Chunked into 3 Quests',
      zh: '✂️ 任务拆解：已化整为零分成 3 个子任务',
      ja: '✂️ タスク分割：3つの小課題へ細分化',
      'es-MX': '✂️ División de Tareas: Dividida en 3 Subtareas',
    });
  }
  if (text.includes('Kumpul Nekat: Tugas Langsung Selesai!')) {
    return pick(locale, {
      en: '⚡ Clutch Submit: Task Finished Instantly!',
      'en-slang': '⚡ Clutch Ship: Quest Instant Clear!',
      zh: '⚡ 突击抢交：任务立即宣告完成！',
      ja: '⚡ 緊急提出：課題が一瞬で完了！',
      'es-MX': '⚡ ¡Entrega Arriesgada: Tarea Completa al Instante!',
    });
  }
  if (text.includes('Kartu Kembali di Awal Chapter')) {
    return pick(locale, {
      en: '📦 Card Returns at Chapter Start',
      'en-slang': '📦 Card Bounces Back Next Chapter',
      zh: '📦 卡牌将于下个章节开始时归队',
      ja: '📦 カードは次のチャプター開始時に復帰',
      'es-MX': '📦 La Carta Regresará al Inicio del Capítulo',
    });
  }
  if (text.includes('Melewati 1 Babak Berikutnya')) {
    return pick(locale, {
      en: '⏰ Skipped 1 Upcoming Phase',
      'en-slang': '⏰ Fast-forwarded 1 Phase',
      zh: '⏰ 跳过接下来的 1 个时段',
      ja: '⏰ 次の1フェーズをスキップ',
      'es-MX': '⏰ Se Salta 1 Fase Siguiente',
    });
  }
  if (text.includes('Diskon Ivy Lee: Hemat 1 Energi & +6 Progres')) {
    return pick(locale, {
      en: '📋 Ivy Lee Discount: -1 Energy & +6 Progress',
      'en-slang': '📋 Ivy Lee Discount: -1 Stamina & +6 Grind',
      zh: '📋 艾维·利折扣：节省 1 体力且进度 +6',
      ja: '📋 アイビー・リー割引：体力 -1 & 進捗 +6',
      'es-MX': '📋 Descuento Ivy Lee: -1 Pilas y +6 Avance',
    });
  }
  if (text.includes('Diskon Ivy Lee: Biaya Energi -50%')) {
    return pick(locale, {
      en: '📋 Ivy Lee Discount: Energy Cost -50%',
      'en-slang': '📋 Ivy Lee Discount: Stamina Cost -50%',
      zh: '📋 艾维·利折扣：体力消耗减半（-50%）',
      ja: '📋 アイビー・リー割引：体力消費 -50%',
      'es-MX': '📋 Descuento Ivy Lee: Costo de Pilas -50%',
    });
  }
  if (text.includes('Interleaving: Bonus Rotasi Matkul')) {
    return pick(locale, {
      en: '🔄 Interleaving: Course Rotation Bonus',
      'en-slang': '🔄 Interleaving: Class Swap Boost',
      zh: '🔄 交错学习：科目轮换加成已触发',
      ja: '🔄 インターリービング：科目ローテーション補正',
      'es-MX': '🔄 Aprendizaje Intercalado: Bono por Rotación de Materias',
    });
  }
  if (text.includes('The Zone: +5 Progres & Hemat Energi') || text.includes('The Zone: +4 Progres & Hemat Energi')) {
    return pick(locale, {
      en: '🔥 The Zone: +5 Progress & Energy Discount',
      'en-slang': '🔥 In The Zone: +5 Progress & Cheap Stamina',
      zh: '🔥 心流极境：+5 进度并节省体力',
      ja: '🔥 ゾーン突入：進捗 +5 ＆ 体力節約',
      'es-MX': '🔥 En la Zona: +5 Avance y Ahorro de Pilas',
    });
  }
  if (text.includes('Deep Architect: +30% Progres The Zone')) {
    return pick(locale, {
      en: '📐 Deep Architect: +30% Progress in The Zone',
      'en-slang': '📐 Deep Architect: +30% Zone Boost',
      zh: '📐 深度架构：心流期间进度 +30%',
      ja: '📐 ディープアーキテクト：ゾーン進捗 +30%',
      'es-MX': '📐 Arquitecta Profunda: +30% Avance en la Zona',
    });
  }
  const triageMatch = text.match(/Triase Medis\s*\(\+(\d+)%\s*Progres\)/i);
  if (triageMatch) {
    const num = triageMatch[1];
    return pick(locale, {
      en: `🩺 Medical Triage (+${num}% Progress)`,
      'en-slang': `🩺 Triage Boost (+${num}% Grind)`,
      zh: `🩺 战地分诊（+${num}% 进度）`,
      ja: `🩺 トリアージ補正（+${num}% 進捗）`,
      'es-MX': `🩺 Triaje Médico (+${num}% Avance)`,
    });
  }
  const emperorMatch = text.match(/The Emperor:\s*\+(\d+)\s*Progres/i);
  if (emperorMatch) {
    const num = emperorMatch[1];
    return pick(locale, {
      en: `👑 The Emperor: +${num} Progress`,
      'en-slang': `👑 The Emperor: +${num} Grind`,
      zh: `👑 皇帝牌：+${num} 进度分配`,
      ja: `👑 皇帝の配分：+${num} 進捗`,
      'es-MX': `👑 El Emperador: +${num} Avance`,
    });
  }
  if (text.includes('Sinergi Malam Nirmala')) {
    return pick(locale, {
      en: '🌙 Nirmala Night Synergy (1.5x Progress & Understanding)',
      'en-slang': '🌙 Nirmala Night Mode (1.5x Progress & Brain Juice)',
      zh: '🌙 尼尔玛拉暗夜增幅（进度与理解度 1.5x）',
      ja: '🌙 ニルマラ夜間シナジー（進捗・理解度 1.5倍）',
      'es-MX': '🌙 Sinergia Nocturna de Nirmala (1.5x Avance y Entendimiento)',
    });
  }
  if (text.includes('Kelesuan Siang')) {
    return pick(locale, {
      en: '☀️ Afternoon Slump (-10% Understanding)',
      'en-slang': '☀️ Midday Slump (-10% Brain Juice)',
      zh: '☀️ 午后低潮（-10% 理解度）',
      ja: '☀️ 昼下がりの倦怠感（-10% 理解度）',
      'es-MX': '☀️ Letargo Vespertino (-10% Entendimiento)',
    });
  }
  if (text.includes('Kelelahan Malam')) {
    return pick(locale, {
      en: '🌙 Night Fatigue (+1 Energy Cost)',
      'en-slang': '🌙 Night Drag (+1 Stamina Cost)',
      zh: '🌙 夜间疲劳（体力消耗 +1）',
      ja: '🌙 夜間疲労（体力消費 +1）',
      'es-MX': '🌙 Fatiga Nocturna (+1 Costo de Pilas)',
    });
  }
  if (text.includes('Karya Celyn')) {
    return pick(locale, {
      en: '🎨 Celyn Craft (+10% Understanding)',
      'en-slang': '🎨 Celyn Craft (+10% Brain Juice)',
      zh: '🎨 塞琳匠心（+10% 理解度）',
      ja: '🎨 セリンの技巧（+10% 理解度）',
      'es-MX': '🎨 Trazo de Celyn (+10% Entendimiento)',
    });
  }
  if (text.includes('Perfeksionis Celyn')) {
    return pick(locale, {
      en: '💎 Celyn Perfectionism (+1 Stress)',
      'en-slang': '💎 Celyn Overthink (+1 Panic)',
      zh: '💎 塞琳完美主义（+1 压力）',
      ja: '💎 セリンの完璧主義（+1 ストレス）',
      'es-MX': '💎 Perfeccionismo de Celyn (+1 Estrés)',
    });
  }
  if (text.includes('Keraguan Skripsi Celyn')) {
    return pick(locale, {
      en: '📝 Celyn Thesis Hesitation (-5% Progress)',
      'en-slang': '📝 Celyn Thesis Doubts (-5% Progress)',
      zh: '📝 塞琳毕设迟疑（-5% 进度）',
      ja: '📝 セリンの卒論ためらい（-5% 進捗）',
      'es-MX': '📝 Dudas de Tesis de Celyn (-5% Avance)',
    });
  }
  if (text.includes('Reflective Learner')) {
    return pick(locale, {
      en: '📖 Reflective Learner (-20% Progress)',
      'en-slang': '📖 Reflective Learner (-20% Progress)',
      zh: '📖 反思型学习者（-20% 进度）',
      ja: '📖 内省的学習者（-20% 進捗）',
      'es-MX': '📖 Aprendiz Reflexivo (-20% Avance)',
    });
  }
  if (text.includes('Side Hustle: +3 Energi')) {
    return pick(locale, {
      en: '💼 Side Hustle: +3 Energy',
      'en-slang': '💼 Side Hustle: +3 Stamina',
      zh: '💼 副业回报：+3 体力',
      ja: '💼 副業収入：+3 体力',
      'es-MX': '💼 Chamba Extra: +3 Pilas',
    });
  }
  if (text.includes('Side Hustle: +3 Joy')) {
    return pick(locale, {
      en: '💼 Side Hustle: +3 Joy',
      'en-slang': '💼 Side Hustle: +3 Vibe',
      zh: '💼 副业回报：+3 愉悦',
      ja: '💼 副業収入：+3 メンタル',
      'es-MX': '💼 Chamba Extra: +3 Ánimo',
    });
  }
  if (text.includes('Side Hustle: -3 Stres')) {
    return pick(locale, {
      en: '💼 Side Hustle: -3 Stress',
      'en-slang': '💼 Side Hustle: -3 Panic',
      zh: '💼 副业回报：-3 压力',
      ja: '💼 副業収入：-3 ストレス',
      'es-MX': '💼 Chamba Extra: -3 Estrés',
    });
  }
  if (text.includes('Side Hustle: +6 Pemahaman')) {
    return pick(locale, {
      en: '💼 Side Hustle: +6 Understanding',
      'en-slang': '💼 Side Hustle: +6 Brain Juice',
      zh: '💼 副业回报：+6 理解度',
      ja: '💼 副業収入：+6 理解度',
      'es-MX': '💼 Chamba Extra: +6 Entendimiento',
    });
  }
  if (text.includes('Side Hustle: +10 Progres')) {
    return pick(locale, {
      en: '💼 Side Hustle: +10 Progress',
      'en-slang': '💼 Side Hustle: +10 Grind',
      zh: '💼 副业回报：+10 进度',
      ja: '💼 副業収入：+10 進捗',
      'es-MX': '💼 Chamba Extra: +10 Avance',
    });
  }
  if (text.includes('Side Hustle: -1 Joy (Molor)')) {
    return pick(locale, {
      en: '💼 Side Hustle: -1 Joy (Overtime)',
      'en-slang': '💼 Side Hustle: -1 Vibe (Delayed)',
      zh: '💼 副业拖延：-1 愉悦（小幅延误）',
      ja: '💼 副業遅延：-1 メンタル（軽微な遅れ）',
      'es-MX': '💼 Chamba Extra: -1 Ánimo (Atraso)',
    });
  }
  if (text.includes('Tertahan di 70% (Perlu ACC Dosen)')) {
    return pick(locale, {
      en: '📐 Capped at 70% (Professor Review Required)',
      'en-slang': '📐 Stuck at 70% (Needs Prof Stamp)',
      zh: '📐 进度锁死于 70%（需导师审阅答辩）',
      ja: '📐 70%で進行ストップ（教授の確認・承認が必須）',
      'es-MX': '📐 Bloqueado al 70% (Requiere Visto Bueno del Docente)',
    });
  }
  if (text.includes('Beban Mental > 6')) {
    const pct = text.match(/-(\d+%)/)?.[1] ?? '10%';
    return pick(locale, {
      en: `🧠 Mental Burden > 6 (-${pct} Progress)`,
      'en-slang': `🧠 Heavy Mental Load > 6 (-${pct} Grind)`,
      zh: `🧠 心理负荷 > 6（-${pct} 进度）`,
      ja: `🧠 精神負荷 > 6（進捗 -${pct}）`,
      'es-MX': `🧠 Carga Mental > 6 (-${pct} Avance)`,
    });
  }
  if (text.includes('Tugas Rampung (100%)')) {
    return pick(locale, {
      en: '🎉 Task 100% Finished!',
      'en-slang': '🎉 Quest 100% Cleared!',
      zh: '🎉 任务顺利圆满达成（100%）！',
      ja: '🎉 課題100%達成！',
      'es-MX': '🎉 ¡Tarea Terminada al 100%!',
    });
  }
  const condAddMatch = text.match(/^\s*✨?\s*\+\s*Kondisi:\s*(.+)$/i);
  if (condAddMatch) {
    const cName = condAddMatch[1].trim();
    return pick(locale, {
      en: `✨ + Condition: ${cName}`,
      'en-slang': `✨ + Status: ${cName}`,
      zh: `✨ + 状态：${cName}`,
      ja: `✨ + コンディション：${cName}`,
      'es-MX': `✨ + Condición: ${cName}`,
    });
  }

  // 8. Rest outcomes
  if (text.includes('Calm Noon (+4 Progres Malam)') || text.includes('Calm Noon (+6 Progres Malam)')) {
    return pick(locale, {
      en: '✨ Calm Noon (+4 Night Progress)',
      'en-slang': '✨ Calm Noon (+4 Night Grind)',
      zh: '✨ 静谧正午（夜间阶段 +4 任务进度）',
      ja: '✨ カームヌーン（夜フェーズで課題進捗 +4）',
      'es-MX': '✨ Tarde Serena (+4 Avance Nocturno)',
    });
  }
  if (text.includes('Tidur Nyenyak (Pemulihan 1.5x)')) {
    return pick(locale, {
      en: '😴 Deep Sleep (Recovery ×1.5)',
      'en-slang': '😴 Good Night Sleep (Heal ×1.5)',
      zh: '😴 深度好眠（全面恢复 ×1.5）',
      ja: '😴 熟睡モード（回復効果 1.5倍）',
      'es-MX': '😴 Sueño Profundo (Recuperación ×1.5)',
    });
  }
  if (text.includes('Membaca Novel (+10% Pemahaman)')) {
    return pick(locale, {
      en: '📖 Reading Novel (+10% Understanding)',
      'en-slang': '📖 Book Binging (+10% Brain Juice)',
      zh: '📖 阅读小说（理解效率 +10%）',
      ja: '📖 読書タイム（理解度効率 +10%）',
      'es-MX': '📖 Leyendo Novela (+10% Entendimiento)',
    });
  }
  if (text.includes('Doomscrolling (-20% Pemahaman)')) {
    return pick(locale, {
      en: '📱 Doomscrolling (-20% Understanding)',
      'en-slang': '📱 Doomscrolling (-20% Brain Juice)',
      zh: '📱 刷屏内耗（理解效率 -20%）',
      ja: '📱 ドゥームスクロール（理解度効率 -20%）',
      'es-MX': '📱 Doomscrolling (-20% Entendimiento)',
    });
  }
  if (text.includes('Nongkrong Kemaleman (Biaya Energi 2x)')) {
    return pick(locale, {
      en: '☕ Late Hangout (Energy Cost ×2)',
      'en-slang': '☕ Staying Out Late (Stamina Cost ×2)',
      zh: '☕ 深夜聚会游荡（体力消耗翻倍 ×2）',
      ja: '☕ 夜更かしカフェ巡り（体力消費 2倍）',
      'es-MX': '☕ Salida Tardía (Costo de Pilas ×2)',
    });
  }
  if (text.includes('Binge Watch (+1 Biaya Energi)')) {
    return pick(locale, {
      en: '📺 Binge Watching (+1 Energy Cost)',
      'en-slang': '📺 Show Binging (+1 Stamina Cost)',
      zh: '📺 连环追剧（体力消耗 +1）',
      ja: '📺 動画一気見（体力消費 +1）',
      'es-MX': '📺 Maratón de Series (+1 Costo de Pilas)',
    });
  }
  if (text.includes('Food Coma (-10% Progres)') || text.includes('Food Coma (-15% Progres)')) {
    return pick(locale, {
      en: '🍔 Food Coma (-10% Progress)',
      'en-slang': '🍔 Food Coma (-10% Grind)',
      zh: '🍔 饱腹困倦（行动进度 -10%）',
      ja: '🍔 満腹の眠気（進捗 -10%）',
      'es-MX': '🍔 Mal del Puerco (-10% Avance)',
    });
  }
  if (text.includes('Tidur Pulas (Lewati 1 Babak)')) {
    return pick(locale, {
      en: '💤 Overslept (Skipped 1 Phase)',
      'en-slang': '💤 Slept In (Skipped 1 Phase)',
      zh: '💤 酣睡过头（跳过 1 个时段）',
      ja: '💤 爆睡（1フェーズスキップ）',
      'es-MX': '💤 Sueño Pesado (1 Fase Saltada)',
    });
  }

  // 9. Night & morning transitions
  if (text.includes('Penalti Begadang: Joy & Energi Terbatas')) {
    return pick(locale, {
      en: '⚠️ All-Nighter Penalty: Joy & Energy Capped',
      'en-slang': '⚠️ All-Nighter Penalty: Vibe & Stamina Tanked',
      zh: '⚠️ 熬夜惩罚：体力和愉悦恢复受限',
      ja: '⚠️ 徹夜ペナルティ：気力・体力の回復制限',
      'es-MX': '⚠️ Penalización por Desvelo: Ánimo y Pilas Limitados',
    });
  }
  if (text.includes('Tidur Cukup: Energi Pulih Maksimal')) {
    return pick(locale, {
      en: '✨ Good Rest: Full Energy Restored',
      'en-slang': '✨ Solid Rest: Stamina Topped Off',
      zh: '✨ 充足睡眠：体力恢复满格',
      ja: '✨ 十分な睡眠：体力全快',
      'es-MX': '✨ Buen Descanso: Pilas al Máximo',
    });
  }
  if (text.includes('Drop Adrenaline Rush: Energi Drop ke 1 & Stres Naik')) {
    return pick(locale, {
      en: '⚠️ Adrenaline Crash: Energy Drops to 1 & Stress Surges',
      'en-slang': '⚠️ Adrenaline Crash: Stamina to 1 & Panic Spikes',
      zh: '⚠️ 肾上腺素骤降：体力归 1 且压力飙升',
      ja: '⚠️ アドレナリン切れ：体力激減・ストレス急増',
      'es-MX': '⚠️ Bajón de Adrenalina: Pilas a 1 y Estrés por los Cielos',
    });
  }
  if (text.includes('Sleep Debt: Lewatkan Babak Pagi')) {
    return pick(locale, {
      en: '⚠️ Sleep Debt: Morning Phase Skipped',
      'en-slang': '⚠️ Sleep Debt: Morning Phase Skipped',
      zh: '⚠️ 睡眠负债发作：早晨时段被迫跳过',
      ja: '⚠️ 睡眠負債：朝フェーズをスキップ',
      'es-MX': '⚠️ Deuda de Sueño: Fase Matutina Saltada',
    });
  }
  if (text.includes('Hustle Nonstop: Penalti -3 Energi Pagi') || text.includes('Hustle Nonstop: Penalti -2 Energi Pagi')) {
    return pick(locale, {
      en: '💼 Nonstop Hustle: -3 Morning Energy Penalty',
      'en-slang': '💼 Grind Never Stops: -3 Morning Stamina',
      zh: '💼 连续连轴转：清晨体力额外 -3',
      ja: '💼 休まぬ活動：朝の体力 -3',
      'es-MX': '💼 Trabajo Sin Parar: Penalización de -3 Pilas en la Mañana',
    });
  }

  // 10. Task turn-in & expert mechanics
  const taskDoneMatch = text.match(/^🎉\s*Tugas Selesai:\s*(.+)$/i);
  if (taskDoneMatch) {
    const tName = findLocalizedTaskName(taskDoneMatch[1].trim(), locale, ctx);
    return pick(locale, {
      en: `🎉 Task Complete: ${tName}`,
      'en-slang': `🎉 Quest Cleared: ${tName}`,
      zh: `🎉 任务完成：${tName}`,
      ja: `🎉 課題完了：${tName}`,
      'es-MX': `🎉 Tarea Completa: ${tName}`,
    });
  }
  if (text.includes('Tugas Ditolak (Belum Rampung)')) {
    return pick(locale, {
      en: '⚠️ Task Rejected (Incomplete)',
      'en-slang': '⚠️ Quest Rejected (Unfinished)',
      zh: '⚠️ 提交被拒（未达标驳回）',
      ja: '⚠️ 提出却下（未完了）',
      'es-MX': '⚠️ Tarea Rechazada (Incompleta)',
    });
  }
  const splashParentMatch = text.match(/Splash Progres:\s*\+(\d+)\s*\((.+)\)/i);
  if (splashParentMatch) {
    const gain = splashParentMatch[1];
    const pName = findLocalizedTaskName(splashParentMatch[2].trim(), locale, ctx);
    const progLabel = ctx.t('common.progress', undefined, locale);
    return pick(locale, {
      en: `🌊 Splash Progress: +${gain} ${progLabel} (${pName})`,
      'en-slang': `🌊 Splashed Progress: +${gain} ${progLabel} (${pName})`,
      zh: `🌊 进度溅射分享：+${gain} ${progLabel}（${pName}）`,
      ja: `🌊 進捗スプラッシュ配分：+${gain} ${progLabel}（${pName}）`,
      'es-MX': `🌊 Salpicadura de Avance: +${gain} ${progLabel} (${pName})`,
    });
  }
  if (text.includes('Fischer:')) {
    const pct = text.match(/\+(\d+%)/)?.[1] ?? '15%';
    return pick(locale, {
      en: `🧪 Fischer: +${pct} Desk Splash (+1 Stress)`,
      'en-slang': `🧪 Fischer: +${pct} Desk Splash (+1 Panic)`,
      zh: `🧪 费歇尔酯化：+${pct} 桌面溅射（+1 压力）`,
      ja: `🧪 フィッシャー反応：+${pct} デスク波及（+1 ストレス）`,
      'es-MX': `🧪 Fischer: +${pct} Salpicadura en Mesa (+1 Estrés)`,
    });
  }
  if (text.includes('Grignard:')) {
    const uVal = text.match(/\+(\d+)\s*Pemahaman/)?.[1] ?? '20';
    return pick(locale, {
      en: `🧪 Grignard: +1 Reroll & +${uVal} Understanding`,
      'en-slang': `🧪 Grignard: +1 Reroll & +${uVal} Brain Juice`,
      zh: `🧪 格氏试剂反应：+1 重掷与 +${uVal} 理解度`,
      ja: `🧪 グリニャール反応：+1 リロール ＆ +${uVal} 理解度`,
      'es-MX': `🧪 Grignard: +1 Cambio de Idea y +${uVal} Entendimiento`,
    });
  }
  if (text.includes('Beasiswa Terdaftar: -1 Stres Harian')) {
    return pick(locale, {
      en: '🎓 Scholarship Applicant: -1 Daily Stress',
      'en-slang': '🎓 Scholarship Pending: -1 Daily Panic',
      zh: '🎓 奖学金在审：每日压力 -1',
      ja: '🎓 奨学金申請中：毎日のストレス -1',
      'es-MX': '🎓 Beca Registrada: -1 Estrés Diario',
    });
  }
  if (text.includes('Tenggat +')) {
    const n = text.match(/\+(\d+)/)?.[1] ?? '4';
    return pick(locale, {
      en: `⏳ Deadline +${n} Phases`,
      'en-slang': `⏳ Deadline +${n} Phases`,
      zh: `⏳ 截止期限 +${n} 阶段`,
      ja: `⏳ 締切 +${n} フェーズ延長`,
      'es-MX': `⏳ Plazo +${n} Fases`,
    });
  }
  if (text.includes('Penguasaan Matkul >= 50%')) {
    return pick(locale, {
      en: '📚 Course Mastery >= 50%: +3 Understanding & +1 Joy',
      'en-slang': '📚 Subject Juice >= 50%: +3 Brain Juice & +1 Vibe',
      zh: '📚 课程理解 >= 50%：+3 理解度与 +1 愉悦',
      ja: '📚 科目理解 >= 50%：理解度 +3 ＆ メンタル +1',
      'es-MX': '📚 Dominio >= 50%: +3 Entendimiento y +1 Ánimo',
    });
  }
  if (text.includes('Adaptasi Sukses!')) {
    return pick(locale, {
      en: '🎲 Swift Adaptation Success! (+8 Mastery, +6 Progress, -2 Energy)',
      'en-slang': '🎲 Clutch Adaptation Win! (+8 Juice, +6 Progress, -2 Stamina)',
      zh: '🎲 快速适应成功！（+8 理解度，+6 进度，-2 体力）',
      ja: '🎲 迅速適応成功！（理解度 +8、進捗 +6、体力 -2）',
      'es-MX': '🎲 ¡Adaptación Exitosa! (+8 Entendimiento, +6 Avance, -2 Pilas)',
    });
  }
  if (text.includes('Adaptasi Terhambat')) {
    return pick(locale, {
      en: '🎲 Adaptation Setback (-3 Mastery, -4 Progress, +3 Stress)',
      'en-slang': '🎲 Adaptation Scuffed (-3 Juice, -4 Progress, +3 Panic)',
      zh: '🎲 适应受挫（-3 理解度，-4 进度，+3 压力）',
      ja: '🎲 適応に苦戦（理解度 -3、進捗 -4、ストレス +3）',
      'es-MX': '🎲 Adaptación Complicada (-3 Entendimiento, -4 Avance, +3 Estrés)',
    });
  }
  if (text.includes('Revival: Code Blue Pulih!')) {
    return pick(locale, {
      en: '✨ Revival: Code Blue Cleared!',
      'en-slang': '✨ Revival: Code Blue Cleared!',
      zh: '✨ 绝地复苏：代码危机已解除！',
      ja: '✨ リバイバル：コードブルー脱出！',
      'es-MX': '✨ ¡Revival: Código Azul Superado!',
    });
  }
  if (text.includes('Sudoku Selesai: AI Tervalidasi!')) {
    return pick(locale, {
      en: '🔧 Sudoku Solved: AI Validated!',
      'en-slang': '🔧 Sudoku Cleared: AI Validated!',
      zh: '🔧 数独验证通关：AI 模型已校准完毕！',
      ja: '🔧 数独クリア：AIシステムの校正完了！',
      'es-MX': '🔧 Sudoku Resuelto: ¡IA Validada!',
    });
  }
  if (text.includes('Menghabiskan 2 Babak')) {
    return pick(locale, {
      en: '⏳ Consumed 2 Phases',
      'en-slang': '⏳ 2 Phases Burned',
      zh: '⏳ 耗费 2 个时段',
      ja: '⏳ 2フェーズ消費',
      'es-MX': '⏳ Consumió 2 Fases',
    });
  }
  if (text.includes('ACC Dosen Disetujui! Kunci 70% Terbuka')) {
    return pick(locale, {
      en: '📐 Professor Approved! 70% Cap Unlocked',
      'en-slang': '📐 Prof Stamped! 70% Cap Unlocked',
      zh: '📐 导师审核通过！70% 进度枷锁已解锁',
      ja: '📐 教授の承認獲得！70%制限を解除',
      'es-MX': '📐 ¡Aprobado por el Docente! Límite del 70% Desbloqueado',
    });
  }
  if (text.includes('Coret Merah Dosen (-15% Progres)')) {
    return pick(locale, {
      en: '📐 Professor Corrections (-15% Progress)',
      'en-slang': '📐 Red-penciled by Prof (-15% Progress)',
      zh: '📐 导师红笔批注打回（-15% 进度）',
      ja: '📐 教授からの赤ペン修正（-15% 進捗）',
      'es-MX': '📐 Correcciones del Docente (-15% Avance)',
    });
  }
  const synthMatch = text.match(/Sintesis:\s*(.+)$/i);
  if (synthMatch) {
    const rName = synthMatch[1].trim();
    return pick(locale, {
      en: `🧪 Synthesis: ${rName}`,
      'en-slang': `🧪 Synthesis: ${rName}`,
      zh: `🧪 试剂合成：${rName}`,
      ja: `🧪 試薬合成：${rName}`,
      'es-MX': `🧪 Síntesis: ${rName}`,
    });
  }

  // 11. Drafting & Thinning
  const newCardMatch = text.match(/Kartu Baru:\s*(.+)$/i);
  if (newCardMatch) {
    const cName = newCardMatch[1].trim();
    return pick(locale, {
      en: `✨ New Card: ${cName}`,
      'en-slang': `✨ New Card: ${cName}`,
      zh: `✨ 新增卡牌：${cName}`,
      ja: `✨ 新カード獲得：${cName}`,
      'es-MX': `✨ Nueva Carta: ${cName}`,
    });
  }
  const thinCardMatch = text.match(/Rapikan Catatan:\s*(.+?)\s+Dibuang$/i);
  if (thinCardMatch) {
    const cName = thinCardMatch[1].trim();
    return pick(locale, {
      en: `🗑️ Deck Thinning: Discarded ${cName}`,
      'en-slang': `🗑️ Deck Trimmed: Dropped ${cName}`,
      zh: `🗑️ 整理笔记本：已移除 ${cName}`,
      ja: `🗑️ ノート整理：${cName} を破棄`,
      'es-MX': `🗑️ Depurar Apuntes: Descartada ${cName}`,
    });
  }
  const purgeFallacyMatch = text.match(/Kesesatan Logika Dihapus:\s*(.+)$/i);
  if (purgeFallacyMatch) {
    const cName = purgeFallacyMatch[1].trim();
    return pick(locale, {
      en: `✨ Logical Fallacy Purged: ${cName}`,
      'en-slang': `✨ Fallacy Cleansed: ${cName}`,
      zh: `✨ 逻辑谬误已彻底清除：${cName}`,
      ja: `✨ 誤謬カードを完全除外：${cName}`,
      'es-MX': `✨ Falacia Lógica Eliminada: ${cName}`,
    });
  }

  if (text.includes('Mindfulness: Stres Berlebih Dikonversi') || text.includes('Mindfulness: Stres Diredam')) {
    return pick(locale, {
      en: '🧘 Mindfulness: Stress Surges Converted!',
      'en-slang': '🧘 Mindfulness: Panic Converted!',
      zh: '🧘 正念转化：高压转为精力与愉悦！',
      ja: '🧘 マインドフルネス：過剰ストレスを変換！',
      'es-MX': '🧘 Mindfulness: ¡Estrés Convertido!',
    });
  }

  // Seruni (CHR-13 Magical Melody) Floating Badges
  const joyShieldMatch = text.match(/Cadangan Joy menahan -(\d+)\s*Joy/i);
  if (joyShieldMatch) {
    const amt = joyShieldMatch[1];
    return pick(locale, {
      en: `🛡️ Joy Reserve absorbed -${amt} Joy`,
      'en-slang': `🛡️ Vibe Shield tanked -${amt} Vibe`,
      zh: `🛡️ 备用愉悦护盾抵消了 -${amt} 愉悦扣除`,
      ja: `🛡️ 予備やる気シールドが -${amt} 減少を肩代わり`,
      'es-MX': `🛡️ Reserva de Ánimo absorbió -${amt} Ánimo`,
    });
  }
  if (text.includes('TANGGA NADA SEMPURNA')) {
    return pick(locale, {
      en: '🎼 PERFECT SCALE! 7-Note Harmony Explosion!',
      'en-slang': '🎼 PERFECT SCALE! 7-Note Symphony Drop!',
      zh: '🎼 完美音阶！七音和声大爆发！',
      ja: '🎼 完璧な音階！7音ハーモニー爆発！',
      'es-MX': '🎼 ¡ESCALA PERFECTA! ¡Armonía de 7 Notas!',
    });
  }
  if (text.includes('LEDAKAN PARTITUR! Konser 7 Nada Meledak')) {
    return pick(locale, {
      en: '🎼 SCORE EXPLOSION! 7-Note Concert Unleashed!',
      'en-slang': '🎼 SYMPHONY DROP! 7-Note Banger Unleashed!',
      zh: '🎼 乐谱爆发！7 音音乐会全面奏响！',
      ja: '🎼 演奏バースト！7音コンサート炸裂！',
      'es-MX': '🎼 ¡EXPLOSIÓN DE PARTITURA! ¡Concierto de 7 Notas!',
    });
  }
  const seruniSolMatch = text.match(/Ledakan Sol:\s*\+(\d+)\s*Progres/i);
  if (seruniSolMatch) {
    const amt = seruniSolMatch[1];
    return pick(locale, {
      en: `🎵 Sol Resonance: +${amt} Progress`,
      'en-slang': `🎵 Sol Hit: +${amt} Grind`,
      zh: `🎵 Sol 共鸣：+${amt} 任务进度`,
      ja: `🎵 ソの共鳴：進捗 +${amt}`,
      'es-MX': `🎵 Resonancia Sol: +${amt} Avance`,
    });
  }
  const seruniDoMatch = text.match(/Ledakan Do:\s*\+(\d+)\s*Pemahaman/i);
  if (seruniDoMatch) {
    const amt = seruniDoMatch[1];
    return pick(locale, {
      en: `🎵 Do Resonance: +${amt} Understanding`,
      'en-slang': `🎵 Do Hit: +${amt} Brain Juice`,
      zh: `🎵 Do 共鸣：+${amt} 理解度`,
      ja: `🎵 ドの共鳴：理解度 +${amt}`,
      'es-MX': `🎵 Resonancia Do: +${amt} Entendimiento`,
    });
  }
  const seruniFaMatch = text.match(/Ledakan Fa:\s*\+(\d+)%\s*Ciprat Progres/i);
  if (seruniFaMatch) {
    const pct = seruniFaMatch[1];
    return pick(locale, {
      en: `🎵 Fa Resonance: +${pct}% Progress Splash`,
      'en-slang': `🎵 Fa Splash: +${pct}% Task Progress`,
      zh: `🎵 Fa 共鸣：+${pct}% 进度飞溅`,
      ja: `🎵 ファの共鳴：進捗 +${pct}% 波及`,
      'es-MX': `🎵 Resonancia Fa: +${pct}% Salpique de Avance`,
    });
  }
  if (text.includes('Adrenalin Panggung:')) {
    return pick(locale, {
      en: '✨ Stage Adrenaline: +10 Joy, +10 Reserve, -4⚡, +2⚠️',
      'en-slang': '✨ Stage Rush: +10 Vibe, +10 Shield, -4⚡, +2⚠️',
      zh: '✨ 舞台肾上腺素：+10 愉悦、+10 备用愉悦、-4⚡、+2⚠️',
      ja: '✨ 舞台アドレナリン：やる気 +10・予備 +10・体力 -4・ストレス +2',
      'es-MX': '✨ Adrenalina Escénica: +10 Ánimo, +10 Reserva, -4⚡, +2⚠️',
    });
  }
  const seruniFalsStepMatch = text.match(/#(\d+)\s+Si:\s*Nada Fals\s*\(\+3 Stres\)/i);
  if (seruniFalsStepMatch) {
    const slotNum = seruniFalsStepMatch[1];
    return pick(locale, {
      en: `💢 #${slotNum} Si: Off-Key (+3 Stress)`,
      'en-slang': `💢 #${slotNum} Si: Sour Roll (+3 Panic)`,
      zh: `💢 #${slotNum} Si：走音 (+3 压力)`,
      ja: `💢 #${slotNum} Si：音外し (+3 ストレス)`,
      'es-MX': `💢 #${slotNum} Si: Nota Falsa (+3 Estrés)`,
    });
  }
  const seruniCascadeMatch = text.match(
    /^🎵\s*#(\d+)\s+([^:]+?):\s*([+-]?\d+%?)\s+(Pemahaman|Ciprat Progres|Progres|Energi|Joy|Stres)(.*)$/i
  );
  if (seruniCascadeMatch) {
    const [, slotNum, noteLabel, val, kind, suffix] = seruniCascadeMatch;
    const labelMap: Record<string, Record<Exclude<ActionLogLocale, 'id'>, string>> = {
      Pemahaman: { en: 'Understanding', 'en-slang': 'Brain Juice', zh: '理解度', ja: '理解度', 'es-MX': 'Entendimiento' },
      'Ciprat Progres': { en: 'Splash Progress', 'en-slang': 'Splash Grind', zh: '溅射进度', ja: '波及進捗', 'es-MX': 'Salpique Avance' },
      Progres: { en: 'Progress', 'en-slang': 'Grind', zh: '进度', ja: '進捗', 'es-MX': 'Avance' },
      Energi: { en: 'Energy', 'en-slang': 'Stamina', zh: '体力', ja: '体力', 'es-MX': 'Pilas' },
      Joy: { en: 'Joy', 'en-slang': 'Vibe', zh: '愉悦', ja: 'やる気', 'es-MX': 'Ánimo' },
      Stres: { en: 'Stress', 'en-slang': 'Panic', zh: '压力', ja: 'ストレス', 'es-MX': 'Estrés' },
    };
    const localizedKind = labelMap[kind]?.[locale] ?? kind;
    return `🎵 #${slotNum} ${noteLabel}: ${val} ${localizedKind}${suffix}`;
  }
  const seruniResonateMatch = text.match(/^🎵\s*#(\d+)\s+(.+?)\s+beresonansi$/i);
  if (seruniResonateMatch) {
    const [, slotNum, noteLabel] = seruniResonateMatch;
    return pick(locale, {
      en: `🎵 #${slotNum} ${noteLabel} resonated`,
      'en-slang': `🎵 #${slotNum} ${noteLabel} chimed in`,
      zh: `🎵 #${slotNum} ${noteLabel} 产生共鸣`,
      ja: `🎵 #${slotNum} ${noteLabel} が共鳴`,
      'es-MX': `🎵 #${slotNum} ${noteLabel} resonó`,
    });
  }
  const sarasvatiStackMatch = text.match(/Sarasvati\s*\+(\d+)\s*Stack\s*\(Total:\s*(\d+)\)/i);
  if (sarasvatiStackMatch) {
    const [, add, tot] = sarasvatiStackMatch;
    return pick(locale, {
      en: `🪷 Sarasvati +${add} Stacks (Total: ${tot})`,
      'en-slang': `🪷 Sarasvati +${add} Stacks (Total: ${tot})`,
      zh: `🪷 萨拉斯瓦蒂 +${add} 层（总计 ${tot} 层）`,
      ja: `🪷 サラスヴァティ +${add} 層（計 ${tot} 層）`,
      'es-MX': `🪷 Sarasvati +${add} Cargas (Total: ${tot})`,
    });
  }
  const seruniNewNoteMatch = text.match(/Nada Baru\s*\((\w+)\):\s*\+1⚡\s*&\s*\+1 Joy/i);
  if (seruniNewNoteMatch) {
    const note = seruniNewNoteMatch[1];
    return pick(locale, {
      en: `🎵 New Score Note (${note}): +1⚡ & +1 Joy!`,
      'en-slang': `🎵 Fresh Note (${note}): +1⚡ & +1 Vibe!`,
      zh: `🎵 新音符奖励 (${note})：+1⚡ & +1 愉悦！`,
      ja: `🎵 新音符ボーナス (${note})：体力 +1 & やる気 +1！`,
      'es-MX': `🎵 ¡Nueva Nota (${note}): +1⚡ y +1 Ánimo!`,
    });
  }
  const seruniFreeLecMatch = text.match(/Kuliah Gratis\s*\(Partitur 7\/7\):\s*\+(\d+)\s*Pemahaman\s*\((.+?)\),\s*0 Biaya/i);
  if (seruniFreeLecMatch) {
    const [, amt, courseRaw] = seruniFreeLecMatch;
    const course = ctx.tCourse(courseRaw.trim(), locale);
    return pick(locale, {
      en: `🎼 Free Lecture (7/7 Score): +${amt} Understanding (${course}), 0 Cost!`,
      'en-slang': `🎼 Free Class Pass (7/7 Score): +${amt} Brain Juice (${course}), 0 Cost!`,
      zh: `🎼 免费旁听公假（7/7 乐谱）：+${amt} 理解度（${course}），零消耗！`,
      ja: `🎼 公欠パス（楽譜 7/7）：+${amt} 理解度（${course}・消費ゼロ！）`,
      'es-MX': `🎼 Clase Gratis (Partitura 7/7): +${amt} Entendimiento (${course}), ¡Costo 0!`,
    });
  }
  const seruniNoteIn = text.match(/Not\s+(\w+)\s+masuk partitur\s+\((\d+\/7)\)/i);
  if (seruniNoteIn) {
    const [, note, frac] = seruniNoteIn;
    const hasSara = text.includes('Sarasvati');
    return pick(locale, {
      en: `🎵 Note ${note} added (${frac})${hasSara ? ' · 🪷 +1 Sarasvati' : ''}`,
      'en-slang': `🎵 Note ${note} stacked (${frac})${hasSara ? ' · 🪷 +1 Sarasvati' : ''}`,
      zh: `🎵 音符 ${note} 入谱 (${frac})${hasSara ? ' · 🪷 +1 萨拉斯瓦蒂' : ''}`,
      ja: `🎵 音符「${note}」追加 (${frac})${hasSara ? ' · 🪷 +1 サラスヴァティ' : ''}`,
      'es-MX': `🎵 Nota ${note} añadida (${frac})${hasSara ? ' · 🪷 +1 Sarasvati' : ''}`,
    });
  }
  const seruniDiscordMatch = text.match(/Nada Sumbang!\s*Slot\s*(\d+\/7)/i);
  if (seruniDiscordMatch) {
    const frac = seruniDiscordMatch[1];
    return pick(locale, {
      en: `💢 Off-Key Flub! Slot ${frac} landed muted (0 effect)`,
      'en-slang': `💢 Sour Note! Slot ${frac} whiffed (0 effect)`,
      zh: `💢 走音失误！槽位 ${frac} 无效 (0 效果)`,
      ja: `💢 外れ音！スロット ${frac} は不発 (効果0)`,
      'es-MX': `💢 ¡Nota Desafinada! Ranura ${frac} sin efecto`,
    });
  }
  if (text.includes('Partitur 7/7 Penuh! Siap Tampil')) {
    return pick(locale, {
      en: '✨ Score 7/7 Full! Next Phase Unlocks Score Explosion!',
      'en-slang': '✨ Staff 7/7 Stacked! Drop Next Card for Explosion!',
      zh: '✨ 乐谱 7/7 集齐！下回合可触发演奏大爆发！',
      ja: '✨ 楽譜 7/7 到達！次フェーズで演奏バースト可能！',
      'es-MX': '✨ ¡Partitura 7/7 Llena! ¡Lista para Explotar!',
    });
  }
  if (text.includes('Gugup Panggung (Stres 10)')) {
    return pick(locale, {
      en: '😰 Stage Fright (Stress 10): Cards won’t drop notes!',
      'en-slang': '😰 Stage Freeze (Panic 10): Zero notes dropping!',
      zh: '😰 舞台怯场（压力 10）：卡牌无法生成音符！',
      ja: '😰 舞台あがり症（ストレス10）：音符が生まれません！',
      'es-MX': '😰 Pánico Escénico (Estrés 10): ¡Las cartas no dan notas!',
    });
  }
  const dispAlertMatch = text.match(/Dispensasi Kuliah:\s*\+(\d+)\s*Pemahaman\s*\((.+?)\)\s*tanpa biaya/i);
  if (dispAlertMatch) {
    const [, amt, courseRaw] = dispAlertMatch;
    const course = ctx.tCourse(courseRaw.trim(), locale);
    return pick(locale, {
      en: `🎼 Lecture Dispensation: +${amt} Understanding (${course}, 0 Cost!)`,
      'en-slang': `🎼 Free Class Pass: +${amt} Brain Juice (${course}, 0 Cost!)`,
      zh: `🎼 演出公假免修：+${amt} 理解度（${course}，零消耗！）`,
      ja: `🎼 リサイタル公欠免除：+${amt} 理解度（${course}・消費ゼロ！）`,
      'es-MX': `🎼 Dispensa de Clase: +${amt} Entendimiento (${course}, ¡Costo 0!)`,
    });
  }
  const burnAlertMatch = text.match(/Nada Hangus!\s*4 not terbakar\s*\((\d+\/7)\)/i);
  if (burnAlertMatch) {
    const frac = burnAlertMatch[1];
    return pick(locale, {
      en: `🔥 Burned Notes! 4 notes scorched (${frac}), -5 Joy, +3 Stress`,
      'en-slang': `🔥 Whiffed Encore! 4 notes burned (${frac}), -5 Vibe, +3 Panic`,
      zh: `🔥 音符烧毁！4 个音符失效 (${frac})，-5 愉悦，+3 压力`,
      ja: `🔥 音符焼損！4個焼失 (${frac})・やる気 -5・ストレス +3`,
      'es-MX': `🔥 ¡Notas Quemadas! 4 ardieron (${frac}), -5 Ánimo, +3 Estrés`,
    });
  }
  if (text.includes('Mindfulness: Stres Berlebih Dikonversi') || text.includes('Mindfulness: Stres Diredam')) {
    return pick(locale, {
      en: '🧘 Mindfulness: Excess Stress Converted!',
      'en-slang': '🧘 Mindfulness: Excess Panic Converted!',
      zh: '🧘 正念：过量压力已转化！',
      ja: '🧘 マインドフルネス：余剰ストレスを変換！',
      'es-MX': '🧘 Mindfulness: ¡Estrés Excedente Convertido!',
    });
  }
  const newTaskStressMatch = text.match(/Beban Tugas Baru:\s*\+(\d+)\s*Stres/i);
  if (newTaskStressMatch) {
    const amt = newTaskStressMatch[1];
    const stressLbl = ctx.t('common.stress', undefined, locale);
    return pick(locale, {
      en: `🧘 New Task Burden: +${amt} ${stressLbl}`,
      'en-slang': `🧘 New Task Load: +${amt} ${stressLbl}`,
      zh: `🧘 新任务负担：+${amt} ${stressLbl}`,
      ja: `🧘 新課題の負担：+${amt} ${stressLbl}`,
      'es-MX': `🧘 Carga de Nueva Tarea: +${amt} ${stressLbl}`,
    });
  }
  const easyAiProgMatch = text.match(/Friendly Companion:\s*\+(\d+)\s*Progres/i);
  if (easyAiProgMatch) {
    const amt = easyAiProgMatch[1];
    const progLbl = ctx.t('common.progress', undefined, locale);
    return pick(locale, {
      en: `🤖 Friendly Companion: +${amt} ${progLbl}`,
      'en-slang': `🤖 Friendly Companion: +${amt} ${progLbl}`,
      zh: `🤖 友善伙伴：+${amt} ${progLbl}`,
      ja: `🤖 フレンドリー・コンパニオン：+${amt} ${progLbl}`,
      'es-MX': `🤖 Compañero Amigable: +${amt} ${progLbl}`,
    });
  }
  if (text.includes('Resilient Builder: +1 Energi')) {
    const engLbl = ctx.t('common.energy', undefined, locale);
    return pick(locale, {
      en: `⚡ Resilient Builder: +1 ${engLbl}`,
      'en-slang': `⚡ Resilient Builder: +1 ${engLbl}`,
      zh: `⚡ 坚韧建造者：+1 ${engLbl}`,
      ja: `⚡ レジリエント・ビルダー：+1 ${engLbl}`,
      'es-MX': `⚡ Constructora Resiliente: +1 ${engLbl}`,
    });
  }
  if (text.includes('Meja Sepi (+2 Biaya Energi)')) {
    const engLbl = ctx.t('common.energy', undefined, locale);
    return pick(locale, {
      en: `📐 Low Desk (+2 ${engLbl} Cost)`,
      'en-slang': `📐 Empty Desk (+2 ${engLbl} Cost)`,
      zh: `📐 桌面任务不足（+2 ${engLbl} 消耗）`,
      ja: `📐 机の課題不足（+${engLbl} コスト2）`,
      'es-MX': `📐 Mesa Baja (+2 Costo ${engLbl})`,
    });
  }
  const checkpointMatch = text.match(/Asistensi Tahap\s+(\d+)%\s+Tuntas/i);
  if (checkpointMatch) {
    const pct = checkpointMatch[1];
    return pick(locale, {
      en: `📐 Checkpoint ${pct}% Reached (Auto-ACC!)`,
      'en-slang': `📐 Checkpoint ${pct}% Cleared (Auto-ACC!)`,
      zh: `📐 阶段节点 ${pct}% 已达成（自动通过！）`,
      ja: `📐 中間段階 ${pct}% 到達（自動承認！）`,
      'es-MX': `📐 Punto de Control ${pct}% Listo (¡Auto-ACC!)`,
    });
  }

  // Senja (CHR-14 Memoire) Floating Badges
  if (text.includes('Roll Film Habis')) {
    return pick(locale, {
      en: '📷 Out of Film Rolls (0/5)',
      'en-slang': '📷 Film Spool Empty (0/5)',
      zh: '📷 胶卷已用尽 (0/5)',
      ja: '📷 フィルム切れ (0/5)',
      'es-MX': '📷 Sin Rollos de Película (0/5)',
    });
  }
  const hangusMatch = text.match(/Film Hangus!.*Sisa Film\s*(\d+\/5)/i);
  if (hangusMatch) {
    const rolls = hangusMatch[1];
    return pick(locale, {
      en: `🎞️ Film Burned! Album Full (3/3) • Film Left ${rolls}`,
      'en-slang': `🎞️ Film Scorched! Album Full (3/3) • Left ${rolls}`,
      zh: `🎞️ 底片烧毁！相册已满 (3/3) • 剩余胶卷 ${rolls}`,
      ja: `🎞️ フィルム焼損！アルバム満杯 (3/3) • 残り ${rolls}`,
      'es-MX': `🎞️ ¡Película Quemada! Álbum Lleno (3/3) • Rollos ${rolls}`,
    });
  }
  const potretMatch = text.match(/Potret Tersimpan:\s*Hari\s*(\d+)\s*\(([^)]+)\)\s*•\s*Sisa Film\s*(\d+\/5)/i);
  if (potretMatch) {
    const [, day, phRaw, rolls] = potretMatch;
    const rawPh = phRaw.trim();
    const ph =
      rawPh === 'Pagi'
        ? pick(locale, { en: 'Morning', 'en-slang': 'Morning', zh: '早晨', ja: '朝', 'es-MX': 'Mañana' })
        : rawPh === 'Siang'
        ? pick(locale, { en: 'Noon', 'en-slang': 'Noon', zh: '中午', ja: '昼', 'es-MX': 'Mediodía' })
        : rawPh === 'Sore'
        ? pick(locale, { en: 'Afternoon', 'en-slang': 'Afternoon', zh: '傍晚', ja: '夕方', 'es-MX': 'Tarde' })
        : pick(locale, { en: 'Night', 'en-slang': 'Night', zh: '夜晚', ja: '夜', 'es-MX': 'Noche' });
    return pick(locale, {
      en: `📷 Photo Saved: Day ${day} (${ph}) • Film ${rolls}`,
      'en-slang': `📷 Shot Locked: Day ${day} (${ph}) • Film ${rolls}`,
      zh: `📷 照片已定格：第 ${day} 天 (${ph}) • 胶卷 ${rolls}`,
      ja: `📷 撮影完了：${day}日目 (${ph}) • 残り ${rolls}`,
      'es-MX': `📷 Foto Guardada: Día ${day} (${ph}) • Rollos ${rolls}`,
    });
  }
  if (text.includes('Semua Kartu Ditandai Memori')) {
    return pick(locale, {
      en: '📸 Memorabilia (Rumination): All Cards Tagged Memory!',
      'en-slang': '📸 Memorabilia (Rumination): Memory Tag on Deck!',
      zh: '📸 纪念物（反刍）：全手牌附带「记忆」标签！',
      ja: '📸 Memorabilia（反芻）：全カードに「記憶」付与！',
      'es-MX': '📸 Memorabilia (Rumiación): ¡Cartas con Etiqueta Memoria!',
    });
  }
  if (text.includes('Memorabilia: -3 Joy & Tangan Dikunci 2 Babak')) {
    return pick(locale, {
      en: '📸 Memorabilia: -3 Joy & Hand Locked 2 Phases',
      'en-slang': '📸 Memorabilia: -3 Vibe & Hand Frozen 2 Phases',
      zh: '📸 纪念物：-3 愉悦且手牌锁定 2 回合',
      ja: '📸 Memorabilia：やる気 -3＆手札 2 フェーズ固定',
      'es-MX': '📸 Memorabilia: -3 Ánimo y Mano Bloqueada 2 Fases',
    });
  }
  if (text.includes('Claustrum: Semua Kartu Tangan Akan Exhaust')) {
    return pick(locale, {
      en: '📦 Claustrum: Whole Hand Will Exhaust!',
      'en-slang': '📦 Claustrum: Whole Hand About to Burn!',
      zh: '📦 幽闭空间：手牌即将全部消耗！',
      ja: '📦 Claustrum：手札がすべて消耗されます！',
      'es-MX': '📦 Claustrum: ¡Toda la Mano Irá a Agotadas!',
    });
  }
  if (text.includes('Claustrophobia: Babak Depan Hanya 1 Kartu Teknik')) {
    return pick(locale, {
      en: '📦 Claustrophobia: Next Phase 1 Technique Card Only',
      'en-slang': '📦 Claustrophobia: Only 1 Card Next Phase',
      zh: '📦 幽闭恐惧：下回合仅抽 1 张技巧卡',
      ja: '📦 Claustrophobia：次フェーズは勉強カード1枚のみ',
      'es-MX': '📦 Claustrophobia: Solo 1 Carta Técnica Próxima Fase',
    });
  }
  if (text.includes('Helplessness (Ruminasi): Paksaan Kartu Babak Depan')) {
    return pick(locale, {
      en: '⛓️ Helplessness (Rumination): Forced Play Next Phase!',
      'en-slang': '⛓️ Helplessness (Rumination): Forced Card Incoming!',
      zh: '⛓️ 习得性无助（反刍）：下回合强制出牌！',
      ja: '⛓️ Helplessness（反芻）：次フェーズ強制カード発生！',
      'es-MX': '⛓️ Helplessness (Rumiación): ¡Carta Forzada Próxima Fase!',
    });
  }
  if (text.includes('Energi 10 & 1 Kartu Wajib Terpilih')) {
    return pick(locale, {
      en: '⛓️ Helplessness: Energy 10 & 1 Card Marked Mandatory!',
      'en-slang': '⛓️ Helplessness: 10 Stamina & 1 Must-Play Card!',
      zh: '⛓️ 无助：精力回满 10 且 1 张牌设为强制必出！',
      ja: '⛓️ 無力感：体力 10 ＆強制使用カード 1 枚指定！',
      'es-MX': '⛓️ Helplessness: ¡Pilas 10 y 1 Carta Obligatoria!',
    });
  }
  if (text.includes('Energi Terkunci di 3')) {
    return pick(locale, {
      en: '⛓️ Learned Helplessness: Energy Locked at 3 (2 Phases)',
      'en-slang': '⛓️ Learned Helplessness: Stamina Stuck at 3 (2p)',
      zh: '⛓️ 习得性无助：精力锁定在 3（持续 2 回合）',
      ja: '⛓️ Learned Helplessness：体力 3 に固定（2フェーズ）',
      'es-MX': '⛓️ Learned Helplessness: Pilas Fijas en 3 (2 Fases)',
    });
  }
  const avRumDrawMatch = text.match(/Avoidant \(Ruminasi\): Tugas Meja Terlepas & -(\d+) Progres/i);
  if (text.includes('Avoidant (Ruminasi): 2 Tugas Akan Otomatis Di-Drop') || avRumDrawMatch) {
    const loss = avRumDrawMatch?.[1] ?? '20';
    return pick(locale, {
      en: `🚪 Avoidant (Rumination): Desk Cleared & -${loss} Progress!`,
      'en-slang': `🚪 Avoidant (Rumination): Desk Wiped & -${loss} Grind!`,
      zh: `🚪 回避（反刍）：桌面任务清空且倒退 -${loss} 进度！`,
      ja: `🚪 Avoidant（反芻）：机上の課題解除＆進捗 -${loss}！`,
      'es-MX': `🚪 Avoidant (Rumiación): ¡Escritorio Limpio y -${loss} Avance!`,
    });
  }
  if (text.includes('Avoidant: Babak Depan Tanpa Kartu Teknik')) {
    return pick(locale, {
      en: '🚪 Avoidant: Next Phase Zero Technique Cards',
      'en-slang': '🚪 Avoidant: Zero Study Cards Next Phase',
      zh: '🚪 回避：下回合无技巧卡可抽',
      ja: '🚪 Avoidant：次フェーズ手札 0 枚',
      'es-MX': '🚪 Avoidant: Próxima Fase Sin Cartas Técnicas',
    });
  }
  const avDeskMatch = text.match(/Avoidant: Tugas Meja Terlepas & -(\d+) Progres/i);
  if (avDeskMatch) {
    const loss = avDeskMatch[1];
    return pick(locale, {
      en: `🚪 Avoidant: Desk Unpinned & -${loss} Progress (+2 Stress)`,
      'en-slang': `🚪 Avoidant: Desk Bounced & -${loss} Grind (+2 Panic)`,
      zh: `🚪 回避反应：桌面任务退回且 -${loss} 进度（+2 压力）`,
      ja: `🚪 回避反応：机の課題解除＆進捗 -${loss}（+2 ストレス）`,
      'es-MX': `🚪 Avoidant: Tareas al Cajón y -${loss} Avance (+2 Estrés)`,
    });
  }
  const avDropMatch = text.match(/Avoidant:\s*(\d+)\s*Tugas Terlepas Otomatis/i);
  if (avDropMatch) {
    const cnt = avDropMatch[1];
    return pick(locale, {
      en: `🚪 Avoidant: ${cnt} Tasks Dropped Automatically!`,
      'en-slang': `🚪 Avoidant: ${cnt} Tasks Dropped Cold!`,
      zh: `🚪 回避防御：${cnt} 项任务自动脱手！`,
      ja: `🚪 回避反応：課題 ${cnt} 件が自動放棄！`,
      'es-MX': `🚪 Avoidant: ¡${cnt} Tareas Soltadas Automáticamente!`,
    });
  }
  if (text.includes('Stempel Gelar Negatif Mengintai')) {
    return pick(locale, {
      en: '🏷️ Titled (Rumination): A Permanent Scar Looms!',
      'en-slang': '🏷️ Titled (Rumination): Permanent Label Incoming!',
      zh: '🏷️ 贴标签（反刍）：永久负面称号正在逼近！',
      ja: '🏷️ Titled（反芻）：永続レッテルが迫っています！',
      'es-MX': '🏷️ Titled (Rumiación): ¡Un Título Permanente Acecha!',
    });
  }
  if (text.includes('Titled: Efek Khusus Kartu Mati 2 Babak')) {
    return pick(locale, {
      en: '🏷️ Titled: Special Card Effects Disabled 2 Phases',
      'en-slang': '🏷️ Titled: Vanilla Card Stats Only (2 Phases)',
      zh: '🏷️ 贴标签：技巧卡特殊效果失效 2 回合',
      ja: '🏷️ Titled：2フェーズ間カード特殊効果無効',
      'es-MX': '🏷️ Titled: Efectos Especiales Apagados 2 Fases',
    });
  }
  if (text.includes('Gelar Permanen:')) {
    const lbl = text.replace(/^.*Gelar Permanen:\s*/i, '').trim();
    return pick(locale, {
      en: `🏷️ Permanent Title: ${lbl}`,
      'en-slang': `🏷️ Permanent Label: ${lbl}`,
      zh: `🏷️ 获得永久称号：${lbl}`,
      ja: `🏷️ 永続称号付与：${lbl}`,
      'es-MX': `🏷️ Título Permanente: ${lbl}`,
    });
  }
  if (text.includes('Melawan Paksaan! Babak Depan Energi Menjadi 0')) {
    return pick(locale, {
      en: '⚡ Fought Coercion! Next Phase Energy Drops to 0',
      'en-slang': '⚡ Rebelled! Stamina Crashes to 0 Next Phase',
      zh: '⚡ 反抗强制出牌！下回合精力降为 0',
      ja: '⚡ 強制に反発！次フェーズ体力 0 に低下',
      'es-MX': '⚡ ¡Desafiaste la Fuerza! Pilas a 0 Próxima Fase',
    });
  }
  if (text.includes('Efek Fight-Back: Energi Drop ke 0')) {
    return pick(locale, {
      en: '⚡ Fight-Back Triggered: Energy Dropped to 0!',
      'en-slang': '⚡ Fight-Back Hit: Stamina Wiped to 0!',
      zh: '⚡ 反噬惩罚生效：精力归 0！',
      ja: '⚡ 反動ペナルティ発動：体力 0！',
      'es-MX': '⚡ ¡Contragolpe: Pilas Cayeron a 0!',
    });
  }
  const icebergMatch = text.match(/Iceberg\s*\+(\d+)\s*\(Total\s*\+(\d+)\s*Flat Paham & Progres\)/i);
  if (icebergMatch) {
    const [, add, tot] = icebergMatch;
    return pick(locale, {
      en: `🧊 Iceberg +${add} (Total +${tot} Flat Und & Prog)`,
      'en-slang': `🧊 Iceberg +${add} (Total +${tot} Flat Boost)`,
      zh: `🧊 冰山 +${add}（总计固定 +${tot} 理解与进度）`,
      ja: `🧊 氷山 +${add}（合計固定 +${tot} 理解度＆進捗）`,
      'es-MX': `🧊 Iceberg +${add} (Total +${tot} Fijo Ent. y Av.)`,
    });
  }
  if (text.includes('Nostalgia Aktif!') || text.includes('Kembali ke')) {
    return pick(locale, {
      en: '✨ Nostalgia Time-Leap Activated! Rumination 4 Phases',
      'en-slang': '✨ Nostalgia Rewind! Entering 4-Phase Rumination',
      zh: '✨ 怀旧光影激活！回溯记忆并开启 4 回合反刍',
      ja: '✨ ノスタルジア発動！記憶へ跳躍し反芻4フェーズ開始',
      'es-MX': '✨ ¡Nostalgia Activada! Regreso al Pasado y Rumiación 4 Fases',
    });
  }
  if (text.includes('Melamun Malam Sepi')) {
    return pick(locale, {
      en: '🌧️ Lonely Night Reverie (Joy ≤ 4): +1 Stress',
      'en-slang': '🌧️ Lonely Night Blues (Vibe ≤ 4): +1 Panic',
      zh: '🌧️ 深夜寂寥发呆（愉悦 ≤ 4）：+1 压力',
      ja: '🌧️ 孤独な夜更け（やる気 ≤ 4）：+1 ストレス',
      'es-MX': '🌧️ Noche Solitaria (Ánimo ≤ 4): +1 Estrés',
    });
  }
  if (text.includes('Tekanan 3 Tugas di Meja')) {
    return pick(locale, {
      en: '🌧️ Desk Overload (3 Active Tasks): +1 Stress',
      'en-slang': '🌧️ Crowded Desk (3 Tasks Pinned): +1 Panic',
      zh: '🌧️ 桌面 3 项任务重压：+1 压力',
      ja: '🌧️ 机の課題3件の重圧：+1 ストレス',
      'es-MX': '🌧️ Presión de 3 Tareas en Mesa: +1 Estrés',
    });
  }
  if (text.includes('Memori Negatif: Kartu Langsung Exhaust')) {
    return pick(locale, {
      en: '🌑 Negative Memory: Card Exhausted Permanently!',
      'en-slang': '🌑 Dark Memory: Card Burnt to Exhaust!',
      zh: '🌑 负面记忆：卡牌直接永久消耗！',
      ja: '🌑 ネガティブ記憶：カードが即座に消耗！',
      'es-MX': '🌑 Memoria Negativa: ¡Carta Agotada al Instante!',
    });
  }
  const memNegNameMatch = text.match(/Memori (?:Negatif|Terkutuk)(?:\s*\(3×\))?:\s*(.+?)\s+Hangus \(Exhaust\)/i);
  if (memNegNameMatch) {
    const cName = memNegNameMatch[1].trim();
    return pick(locale, {
      en: `🌑 Cursed Memory (3×): ${cName} Exhausted!`,
      'en-slang': `🌑 Cursed Memory (3×): ${cName} Burnt to Exhaust!`,
      zh: `🌑 诅咒记忆（3×）：${cName} 爆发后消耗！`,
      ja: `🌑 呪いの記憶（3×）：${cName} が永久消耗！`,
      'es-MX': `🌑 Memoria Maldita (3×): ¡${cName} Agotada!`,
    });
  }
  const negEntryMatch = text.match(/Pikiran Negatif Masuk:\s*(.+)$/i);
  if (negEntryMatch) {
    const cName = negEntryMatch[1].trim();
    return pick(locale, {
      en: `🌑 Negative Thought Entered: ${cName}`,
      'en-slang': `🌑 Dark Thought Slipped In: ${cName}`,
      zh: `🌑 消极思绪侵入：${cName}`,
      ja: `🌑 ネガティブ思考侵入：${cName}`,
      'es-MX': `🌑 Pensamiento Negativo Entró: ${cName}`,
    });
  }
  const exhaustCardMatch = text.match(/Kartu Keluar \(Exhaust\):\s*(.+)$/i);
  if (exhaustCardMatch) {
    const cName = exhaustCardMatch[1].trim();
    return pick(locale, {
      en: `🔥 Card Exhausted: ${cName}`,
      'en-slang': `🔥 Card Burned: ${cName}`,
      zh: `🔥 卡牌消耗移出：${cName}`,
      ja: `🔥 カード消耗（除外）：${cName}`,
      'es-MX': `🔥 Carta Agotada: ${cName}`,
    });
  }
  const storedCardMatch = text.match(/Kartu Disimpan Sementara:\s*(.+)$/i);
  if (storedCardMatch) {
    const cName = storedCardMatch[1].trim();
    return pick(locale, {
      en: `🧠 Stored Until Next Chapter: ${cName}`,
      'en-slang': `🧠 Parked Until Next Chapter: ${cName}`,
      zh: `🧠 暂存至下章节：${cName}`,
      ja: `🧠 次章まで一時保管：${cName}`,
      'es-MX': `🧠 Guardada Hasta el Próximo Capítulo: ${cName}`,
    });
  }
  const returnDeckMatch = text.match(/Kartu Kembali ke Dek:\s*(.+)$/i);
  if (returnDeckMatch) {
    const cName = returnDeckMatch[1].trim();
    return pick(locale, {
      en: `✨ Card Returned to Deck: ${cName}`,
      'en-slang': `✨ Card Back in Deck: ${cName}`,
      zh: `✨ 卡牌回归卡组：${cName}`,
      ja: `✨ デッキに復帰：${cName}`,
      'es-MX': `✨ Carta Regresó al Mazo: ${cName}`,
    });
  }
  const handEnterMatch = text.match(/Kartu Masuk Tangan:\s*(.+)$/i);
  if (handEnterMatch) {
    const cName = handEnterMatch[1].trim();
    return pick(locale, {
      en: `🃏 Added to Hand: ${cName}`,
      'en-slang': `🃏 Dropped into Hand: ${cName}`,
      zh: `🃏 卡牌加入手牌：${cName}`,
      ja: `🃏 手札に追加：${cName}`,
      'es-MX': `🃏 Añadida a tu Mano: ${cName}`,
    });
  }
  const handLeaveMatch = text.match(/Kartu Keluar Tangan:\s*(.+)$/i);
  if (handLeaveMatch) {
    const cName = handLeaveMatch[1].trim();
    return pick(locale, {
      en: `🌿 Left Hand: ${cName}`,
      'en-slang': `🌿 Cleared from Hand: ${cName}`,
      zh: `🌿 移出手牌：${cName}`,
      ja: `🌿 手札から消費：${cName}`,
      'es-MX': `🌿 Salió de tu Mano: ${cName}`,
    });
  }
  const rerollDrawnMatch = text.match(/Cari Ide Lain:\s*(\d+)\s*Kartu Baru Ditarik/i);
  if (rerollDrawnMatch) {
    const cnt = rerollDrawnMatch[1];
    return pick(locale, {
      en: `🔄 Reroll: ${cnt} New Cards Drawn`,
      'en-slang': `🔄 Reroll: Swapped ${cnt} Fresh Cards`,
      zh: `🔄 更换思路：抽取 ${cnt} 张新卡`,
      ja: `🔄 引き直し：新カード ${cnt} 枚ドロー`,
      'es-MX': `🔄 Reemplazo: ${cnt} Cartas Nuevas Robadas`,
    });
  }
  const clCardsMatch = text.match(/Claustrum:\s*(\d+)\s*Kartu Langsung Exhaust/i);
  if (clCardsMatch) {
    const cnt = clCardsMatch[1];
    return pick(locale, {
      en: `📦 Claustrum: ${cnt} Hand Cards Exhausted!`,
      'en-slang': `📦 Claustrum: ${cnt} Cards Burnt to Exhaust!`,
      zh: `📦 幽闭空间：${cnt} 张手牌直接消耗！`,
      ja: `📦 Claustrum：手札 ${cnt} 枚が即座に消耗！`,
      'es-MX': `📦 Claustrum: ¡${cnt} Cartas Agotadas!`,
    });
  }

  // Karsa (CHR-15 Seven Deadly Sins & Finale Performance) Floating Badges
  const karsaMaskOnMatch = text.match(/Topeng\s+(\w+)\s+Aktif\s*\(\+(\d+)\s*Id\s*·\s*(\d+)\)/i);
  if (karsaMaskOnMatch) {
    const [, sin, addAmt, idVal] = karsaMaskOnMatch;
    return pick(locale, {
      en: `🎭 ${sin} Mask Active (+${addAmt} Id · ${idVal})`,
      'en-slang': `🎭 ${sin} Mask On (+${addAmt} Id · ${idVal})`,
      zh: `🎭 ${sin} 面具激活（+${addAmt} 本我 · ${idVal}）`,
      ja: `🎭 ${sin} の仮面発動（+${addAmt} エス · ${idVal}）`,
      'es-MX': `🎭 Máscara ${sin} Activa (+${addAmt} Ello · ${idVal})`,
    });
  }
  const karsaPolosMatch = text.match(/Kartu Polos\s*\(\+1 Superego\s*·\s*(\d+)\)/i);
  if (karsaPolosMatch) {
    const val = karsaPolosMatch[1];
    return pick(locale, {
      en: `⚖️ Unmarked Card (+1 Superego · ${val})`,
      'en-slang': `⚖️ Clean Card (+1 Superego · ${val})`,
      zh: `⚖️ 无面具牌（+1 超我 · ${val}）`,
      ja: `⚖️ 素のカード（+1 超自我 · ${val}）`,
      'es-MX': `⚖️ Carta Limpia (+1 Superyó · ${val})`,
    });
  }
  const karsaGlutBadgeMatch = text.match(/Gluttony:\s*(\d+)\s*Kartu Aktif/i);
  if (karsaGlutBadgeMatch) {
    const cnt = karsaGlutBadgeMatch[1];
    return pick(locale, {
      en: `🐺 Gluttony: ${cnt} Cards Fired (2 Returned Safely)`,
      'en-slang': `🐺 Gluttony: ${cnt} Cards Fired (2 Safe to Deck)`,
      zh: `🐺 Gluttony：同时触发 ${cnt} 张牌（2 张安全归堆）`,
      ja: `🐺 Gluttony：${cnt} 枚同時発動（2枚は山札へ）`,
      'es-MX': `🐺 Gluttony: ${cnt} Cartas Activas (2 al Mazo)`,
    });
  }
  const karsaPrideBadgeMatch = text.match(/Pride Solo:\s*\+(\d+)\s*Progres ke\s*(\d+)\s*Tugas Laci/i);
  if (karsaPrideBadgeMatch) {
    const [, amt, cnt] = karsaPrideBadgeMatch;
    return pick(locale, {
      en: `🦁 Pride Solo: +${amt} Progress to ${cnt} Drawer Task(s)`,
      'en-slang': `🦁 Pride Solo: +${amt} Grind to ${cnt} Drawer Quest(s)`,
      zh: `🦁 Pride 独尊：抽屉 ${cnt} 项任务获得 +${amt} 进度`,
      ja: `🦁 Pride ソロ：引き出し課題 ${cnt} 件へ進捗 +${amt}`,
      'es-MX': `🦁 Pride Solitario: +${amt} Avance a ${cnt} Tarea(s) de Cajón`,
    });
  }
  const karsaLustDrainMatch = text.match(/Lust:\s*Energi Terkuras\s*\((\d+)\s*→\s*0/i);
  if (karsaLustDrainMatch) {
    const prevE = karsaLustDrainMatch[1];
    return pick(locale, {
      en: `🕊️ Lust: Energy Drained (${prevE}→0⚡)`,
      'en-slang': `🕊️ Lust: Stamina Wiped (${prevE}→0⚡)`,
      zh: `🕊️ Lust：体力耗尽（${prevE}→0⚡）`,
      ja: `🕊️ Lust：体力全損（${prevE}→0⚡）`,
      'es-MX': `🕊️ Lust: Pilas Agotadas (${prevE}→0⚡)`,
    });
  }
  const karsaPoolCardMatch = text.match(/Bar Performa Finale:\s*\+(\d+)\s*Progres,\s*\+(\d+)\s*Paham/i);
  if (karsaPoolCardMatch) {
    const [, gp, gu] = karsaPoolCardMatch;
    return pick(locale, {
      en: `🎭 Finale Bar: +${gp} Progress, +${gu} Understanding`,
      'en-slang': `🎭 Finale Bar: +${gp} Grind, +${gu} Brain Juice`,
      zh: `🎭 终幕能量条：+${gp} 进度，+${gu} 理解度`,
      ja: `🎭 フィナーレバー：進捗 +${gp}、理解度 +${gu}`,
      'es-MX': `🎭 Barra Finale: +${gp} Avance, +${gu} Entendimiento`,
    });
  }
  const karsaPoolLecMatch = text.match(/Bar Performa Finale:\s*\+(\d+)\s*Pemahaman/i);
  if (karsaPoolLecMatch) {
    const gu = karsaPoolLecMatch[1];
    return pick(locale, {
      en: `🎭 Finale Bar: +${gu} Understanding`,
      'en-slang': `🎭 Finale Bar: +${gu} Brain Juice`,
      zh: `🎭 终幕能量条：+${gu} 理解度`,
      ja: `🎭 フィナーレバー：理解度 +${gu}`,
      'es-MX': `🎭 Barra Finale: +${gu} Entendimiento`,
    });
  }
  const karsaPoolVitMatch = text.match(/Bar Performa Finale:\s*\+(\d+)\s*Vitalitas/i);
  if (karsaPoolVitMatch) {
    const gv = karsaPoolVitMatch[1];
    return pick(locale, {
      en: `🎭 Final Performance Bar: +${gv} Vitality`,
      'en-slang': `🎭 Final Performance Bar: +${gv} Vitality`,
      zh: `🎭 终幕能量条：+${gv} 活力`,
      ja: `🎭 フィナーレバー：バイタリティ +${gv}`,
      'es-MX': `🎭 Barra Final: +${gv} Vitalidad`,
    });
  }
  if (text.includes('60/60 Stack Final Performance Siap!')) {
    return pick(locale, {
      en: '🔥 60/60 Final Performance Stacks Ready!',
      'en-slang': '🔥 60/60 Final Performance Stacks Locked In!',
      zh: '🔥 60/60 层 Final Performance 已就绪！',
      ja: '🔥 60/60 スタック Final Performance 準備完了！',
      'es-MX': '🔥 ¡60/60 Stacks de Final Performance listos!',
    });
  }
  const karsaEgoLecMatch = text.match(/Hadir Kuliah\s*\(\+1 Ego\s*·\s*(\d+)\)/i);
  if (karsaEgoLecMatch) {
    const val = karsaEgoLecMatch[1];
    return pick(locale, {
      en: `🛡️ Attended Class (+1 Ego · ${val})`,
      'en-slang': `🛡️ Class Checked (+1 Ego · ${val})`,
      zh: `🛡️ 按时上课（+1 自我 · ${val}）`,
      ja: `🛡️ 講義出席（+1 自我 · ${val}）`,
      'es-MX': `🛡️ Asistió a Clase (+1 Yo · ${val})`,
    });
  }
  const karsaEgoRestMatch = text.match(/Istirahat\s*\(\+1 Ego\s*·\s*(\d+)\)/i);
  if (karsaEgoRestMatch) {
    const val = karsaEgoRestMatch[1];
    return pick(locale, {
      en: `🛡️ Rested (+1 Ego · ${val})`,
      'en-slang': `🛡️ Chilled Out (+1 Ego · ${val})`,
      zh: `🛡️ 休息调整（+1 自我 · ${val}）`,
      ja: `🛡️ 休憩（+1 自我 · ${val}）`,
      'es-MX': `🛡️ Descansó (+1 Yo · ${val})`,
    });
  }
  const karsaBurstVitMatch = text.match(/LEDAKAN FINALE:\s*\+(\d+)\s*Akademik\s*&\s*\+(\d+)\s*Vitalitas/i);
  if (karsaBurstVitMatch) {
    const [, ap, vp] = karsaBurstVitMatch;
    return pick(locale, {
      en: `🎆 FINAL BURST: +${ap} Academic & +${vp} Vitality!`,
      'en-slang': `🎆 FINAL BURST: +${ap} Academic & +${vp} Vitality!`,
      zh: `🎆 终幕引爆：+${ap} 学术 & +${vp} 活力！`,
      ja: `🎆 フィナーレ炸裂：学業 +${ap} & バイタリティ +${vp}！`,
      'es-MX': `🎆 EXPLOSIÓN FINAL: +${ap} Académico & +${vp} Vitalidad!`,
    });
  }
  const karsaBurstBadgeMatch = text.match(/LEDAKAN FINALE:\s*\+(\d+)\s*Progres\s*&\s*\+(\d+)\s*Paham/i);
  if (karsaBurstBadgeMatch) {
    const [, bp, bu] = karsaBurstBadgeMatch;
    return pick(locale, {
      en: `🎆 FINALE BURST: +${bp} Progress & +${bu} Understanding to Required Tasks!`,
      'en-slang': `🎆 FINALE BLAST: +${bp} Grind & +${bu} Brain Juice to Required Quests!`,
      zh: `🎆 终幕大爆发：向必做任务注入 +${bp} 进度与 +${bu} 理解度！`,
      ja: `🎆 フィナーレ大解放：必須課題へ進捗 +${bp} ＆理解度 +${bu}！`,
      'es-MX': `🎆 ESTALLIDO FINALE: +${bp} Avance y +${bu} Entendimiento a Tareas Obligatorias`,
    });
  }
  if (text.includes('Efek Topeng Kembali Normal')) {
    return pick(locale, {
      en: '🎭 Mask Effects Returned to Normal',
      'en-slang': '🎭 Mask Penalties Are Back On',
      zh: '🎭 面具负面代价已恢复生效',
      ja: '🎭 仮面の効果が通常状態に戻った',
      'es-MX': '🎭 Los Efectos de Máscara Volvieron a la Normalidad',
    });
  }
  if (text.includes('FINALE PERFORMANCE DIMULAI')) {
    return pick(locale, {
      en: '🎭 FINALE PERFORMANCE BEGINS! Pick 1 Penalty-Free Mask',
      'en-slang': '🎭 FINALE PERFORMANCE LIVE! Pick 1 Downside-Free Mask',
      zh: '🎭 终幕演出开幕！任选 1 副无惩罚面具',
      ja: '🎭 フィナーレ公演開幕！ペナルティ無しの仮面を1つ選択',
      'es-MX': '🎭 ¡FINALE PERFORMANCE INICIA! Elige 1 Máscara sin Castigos',
    });
  }
  const karsaFinaleMaskBadge = text.match(/Topeng Finale:\s*(\w+)\s*\(Bebas Penalti!\)/i);
  if (karsaFinaleMaskBadge) {
    const sin = karsaFinaleMaskBadge[1];
    return pick(locale, {
      en: `🎭 Finale Mask: ${sin} (Penalty-Free!)`,
      'en-slang': `🎭 Finale Mask: ${sin} (Zero Downsides!)`,
      zh: `🎭 终幕面具：${sin}（豁免惩罚！）`,
      ja: `🎭 フィナーレ仮面：${sin}（ペナルティ無し！）`,
      'es-MX': `🎭 Máscara Finale: ${sin} (¡Sin Castigos!)`,
    });
  }
  if (text.includes('Topeng Greed melarang aksi Istirahat')) {
    return pick(locale, {
      en: '🔒 Greed Mask forbids Resting!',
      'en-slang': '🔒 Greed Mask bans Chilling out!',
      zh: '🔒 Greed 面具禁止休息！',
      ja: '🔒 Greed の仮面により休憩は禁止されています！',
      'es-MX': '🔒 ¡La Máscara Greed prohíbe Descansar!',
    });
  }
  if (text.includes('Topeng Pride melarang Cari Ide Lain')) {
    return pick(locale, {
      en: '🔒 Pride Mask forbids Redrawing Ideas!',
      'en-slang': '🔒 Pride Mask blocks Fresh Draws!',
      zh: '🔒 Pride 面具禁止换牌重抽！',
      ja: '🔒 Pride の仮面により引き直し禁止！',
      'es-MX': '🔒 ¡La Máscara Pride prohíbe Cambiar Cartas!',
    });
  }
  if (text.includes('Topeng Greed melarang Cari Ide Lain')) {
    return pick(locale, {
      en: '🔒 Greed Mask forbids Redrawing Ideas!',
      'en-slang': '🔒 Greed Mask blocks Fresh Draws!',
      zh: '🔒 Greed 面具禁止换牌重抽！',
      ja: '🔒 Greed の仮面により引き直し禁止！',
      'es-MX': '🔒 ¡La Máscara Greed prohíbe Cambiar Cartas!',
    });
  }

  return text;
}

export function formatActionLogTitleImpl(
  item: ActionLogEntry,
  locale: ActionLogLocale,
  ctx: I18nActionLogCtx
): string {
  if (locale === 'id') return item.title;

  if (item.type === 'LECTURE') {
    const rawCourse =
      item.deltaUnderstanding?.[0]?.course ??
      item.title.replace(/^(Hadir Kuliah|Kuliah|Bolos Kuliah|Bolos Paksa.*?):\s*/i, '').trim();
    const isBolos = item.title.toLowerCase().includes('bolos');
    const translatedCourse = ctx.tCourse(rawCourse, locale);
    if (item.title.startsWith('Dispensasi Resital:') || item.title.startsWith('Kuliah Gratis:')) {
      const course = ctx.tCourse(item.title.replace(/^(Dispensasi Resital|Kuliah Gratis):\s*/i, '').trim(), locale);
      return pick(locale, {
        en: `Free Lecture Pass (7/7): ${course}`,
        'en-slang': `VIP Free Class (7/7): ${course}`,
        zh: `免费演出公假 (7/7)：${course}`,
        ja: `公演公欠パス (7/7)：${course}`,
        'es-MX': `Clase Gratis (7/7): ${course}`,
      });
    }
    if (isBolos) {
      return pick(locale, {
        en: `Missed Lecture: ${translatedCourse}`,
        'en-slang': `Skipped Class: ${translatedCourse}`,
        zh: `缺勤讲义: ${translatedCourse}`,
        ja: `講義欠席: ${translatedCourse}`,
        'es-MX': `Falta a Clase: ${translatedCourse}`,
      });
    }
    return pick(locale, {
      en: `Attended Lecture: ${translatedCourse}`,
      'en-slang': `Class Attendance: ${translatedCourse}`,
      zh: `出席讲义: ${translatedCourse}`,
      ja: `講義出席: ${translatedCourse}`,
      'es-MX': `Asistencia a Clase: ${translatedCourse}`,
    });
  }

  if (item.type === 'CARD') {
    if (item.title.startsWith('Mainkan:')) {
      const cardName = item.title.replace(/^Mainkan:\s*/i, '').trim();
      return pick(locale, {
        en: `Play: ${cardName}`,
        'en-slang': `Played: ${cardName}`,
        zh: `打出卡牌: ${cardName}`,
        ja: `カード使用: ${cardName}`,
        'es-MX': `Jugar: ${cardName}`,
      });
    }
    const devilMask = item.title.match(/^The Devil:\s*Menyamar Sebagai\s*(.+)$/i);
    if (devilMask) {
      const orig = devilMask[1].trim();
      return pick(locale, {
        en: `The Devil: Disguised as ${orig}`,
        'en-slang': `The Devil: Masked as ${orig}`,
        zh: `The Devil：伪装为 ${orig}`,
        ja: `The Devil：${orig} に擬態`,
        'es-MX': `The Devil: Disfrazado de ${orig}`,
      });
    }
    if (item.title.startsWith('The Devil Himself:')) {
      return pick(locale, {
        en: 'The Devil Himself: Fate Revealed',
        'en-slang': 'The Devil Himself: Fate Unlocked',
        zh: 'The Devil Himself：命运揭晓',
        ja: 'The Devil Himself：運命の開示',
        'es-MX': 'The Devil Himself: Destino Revelado',
      });
    }
    if (item.title.startsWith('Sidang Mahkamah:')) {
      const variant = item.title.replace(/^Sidang Mahkamah:\s*/i, '').trim();
      return pick(locale, {
        en: `Night Court: ${variant}`,
        'en-slang': `Night Court: ${variant}`,
        zh: `夜间审判：${variant}`,
        ja: `夜の審判：${variant}`,
        'es-MX': `Corte Nocturna: ${variant}`,
      });
    }
    if (item.title.includes('Malfungsi Model Rusak')) {
      return pick(locale, {
        en: '💥 AI Co-Pilot: Model Crash!',
        'en-slang': '💥 AI Co-Pilot: Model Bricked!',
        zh: '💥 AI 副驾驶：模型逻辑崩溃！',
        ja: '💥 AI Co-Pilot：モデル破損エラー！',
        'es-MX': '💥 AI Co-Pilot: ¡Fallo Crítico del Modelo!',
      });
    }
    if (item.title.includes('Batas 75% Tercapai')) {
      return pick(locale, {
        en: '🤖 AI Co-Pilot: 75% Cap Reached',
        'en-slang': '🤖 AI Co-Pilot: Hit 75% Cap',
        zh: '🤖 AI 副驾驶：已达 75% 上限',
        ja: '🤖 AI Co-Pilot：上限 75% に到達',
        'es-MX': '🤖 AI Co-Pilot: Límite del 75% Alcanzado',
      });
    }
    if (item.title.includes('Progres Otonom & Riset')) {
      return pick(locale, {
        en: '🤖 AI Co-Pilot: Autonomous Progress & Research',
        'en-slang': '🤖 AI Co-Pilot: Auto-Grind & Research',
        zh: '🤖 AI 副驾驶：自动推进与研究',
        ja: '🤖 AI Co-Pilot：自律進行＆リサーチ',
        'es-MX': '🤖 AI Co-Pilot: Avance Autónomo e Investigación',
      });
    }
    if (item.title.includes('Progres Otonom')) {
      return pick(locale, {
        en: '🤖 AI Co-Pilot: Autonomous Progress',
        'en-slang': '🤖 AI Co-Pilot: Auto-Grind',
        zh: '🤖 AI 副驾驶：自动推进',
        ja: '🤖 AI Co-Pilot：自律進行',
        'es-MX': '🤖 AI Co-Pilot: Avance Autónomo',
      });
    }
    if (item.title.includes('Riset Latar Belakang')) {
      return pick(locale, {
        en: '🤖 AI Co-Pilot: Background Research',
        'en-slang': '🤖 AI Co-Pilot: Background Crawling',
        zh: '🤖 AI 副驾驶：后台自主研究',
        ja: '🤖 AI Co-Pilot：バックグラウンド研究',
        'es-MX': '🤖 AI Co-Pilot: Investigación en Segundo Plano',
      });
    }
    if (item.title.includes('Sudoku 4x4 Selesai')) {
      return pick(locale, {
        en: '🔧 AI Terminal: Sudoku 4x4 Solved & Restored!',
        'en-slang': '🔧 AI Terminal: Sudoku 4x4 Cleared!',
        zh: '🔧 AI 终端：4x4 数独完成，系统已修复！',
        ja: '🔧 AI 端末：4x4 数独クリア＆システム復旧！',
        'es-MX': '🔧 Terminal IA: ¡Sudoku 4x4 Resuelto y Restaurado!',
      });
    }
    return item.title;
  }

  if (item.type === 'REST') {
    const hcMatch = item.title.match(/^Pulang Kampung\s*\((\d+)\s*Siklus\)$/i);
    if (hcMatch) {
      const n = hcMatch[1];
      return pick(locale, {
        en: `Homecoming Break (${n} Cycles)`,
        'en-slang': `Homecoming Break (${n} Cycles)`,
        zh: `返乡休整（跳过 ${n} 天）`,
        ja: `帰省リフレッシュ（${n}サイクル）`,
        'es-MX': `Regreso a Casa (${n} Ciclos)`,
      });
    }
    if (item.title === 'Istirahat Sejenak di Studio') {
      return pick(locale, {
        en: 'Quick Studio Break',
        'en-slang': 'Quick Studio Breather',
        zh: '工作室短暂小憩',
        ja: 'スタジオ小休止',
        'es-MX': 'Breve Pausa en el Taller',
      });
    }
    const rawRestName = item.title.replace(/^Istirahat:\s*/i, '').trim();
    const restObj = ALL_RESTS.find((r) => r.name === rawRestName);
    const restName = restObj ? ctx.localizeRest(restObj, locale).name : rawRestName;
    return pick(locale, {
      en: `Rest: ${restName}`,
      'en-slang': `Chill Out: ${restName}`,
      zh: `休息：${restName}`,
      ja: `休憩：${restName}`,
      'es-MX': `Descanso: ${restName}`,
    });
  }

  if (item.type === 'EVENT') {
    const rawEventTitle = item.title.replace(/^Event:\s*/i, '').trim();
    const locEv = findLocalizedEvent(rawEventTitle, locale, ctx);
    const title = locEv?.title ?? rawEventTitle;
    return pick(locale, {
      en: `Event: ${title}`,
      'en-slang': `Event: ${title}`,
      zh: `校园事件：${title}`,
      ja: `イベント：${title}`,
      'es-MX': `Evento: ${title}`,
    });
  }

  if (item.type === 'TASK') {
    if (item.title === 'Selesaikan Semester Lebih Awal') {
      return pick(locale, {
        en: 'Finish Semester Early',
        'en-slang': 'Wrap Up Semester Early',
        zh: '提前结束本学期',
        ja: '今学期を早期完了',
        'es-MX': 'Terminar el Semestre Anticipadamente',
      });
    }
    if (item.title === 'Memasuki Fase Penutup Semester') {
      return pick(locale, {
        en: 'Entered Post-Task Closing Phase',
        'en-slang': 'Entered Chill Closing Arc',
        zh: '进入结课轻松阶段',
        ja: '課題完了後のリラックス期間へ移行',
        'es-MX': 'Fase de Cierre Relajado Iniciada',
      });
    }
    const optAcceptMatch = item.title.match(/^Tugas Opsional\s*\(([^)]+)\):\s*(.+)$/i);
    if (optAcceptMatch) {
      const [, cat, name] = optAcceptMatch;
      return pick(locale, {
        en: `Optional Task Accepted (${cat}): ${name}`,
        'en-slang': `Side Quest Taken (${cat}): ${name}`,
        zh: `接取可选任务（${cat}）：${name}`,
        ja: `任意課題を受注（${cat}）：${name}`,
        'es-MX': `Tarea Opcional Aceptada (${cat}): ${name}`,
      });
    }
    const optRejectMatch = item.title.match(/^Tolak Tugas Opsional\s*\(([^)]+)\):\s*(.+)$/i);
    if (optRejectMatch) {
      const [, cat, name] = optRejectMatch;
      return pick(locale, {
        en: `Optional Task Declined (${cat}): ${name}`,
        'en-slang': `Side Quest Skipped (${cat}): ${name}`,
        zh: `跳过可选任务（${cat}）：${name}`,
        ja: `任意課題を辞退（${cat}）：${name}`,
        'es-MX': `Tarea Opcional Rechazada (${cat}): ${name}`,
      });
    }
    const compContMatch = item.title.match(/^Lanjut Lomba\s*\(([^)]+)\):\s*(.+)$/i);
    if (compContMatch) {
      const [, tier, name] = compContMatch;
      return pick(locale, {
        en: `Continue Competition (${tier}): ${name}`,
        'en-slang': `Entered Next Bracket (${tier}): ${name}`,
        zh: `继续晋级竞赛（${tier}）：${name}`,
        ja: `大会の次ステージへ挑戦（${tier}）：${name}`,
        'es-MX': `Continuar Competencia (${tier}): ${name}`,
      });
    }
    const compStopMatch = item.title.match(/^Berhenti Lomba\s*\(([^)]+)\):\s*(.+)$/i);
    if (compStopMatch) {
      const [, tier, name] = compStopMatch;
      return pick(locale, {
        en: `Stopped Competition (${tier}): ${name}`,
        'en-slang': `Cashed Out Competition (${tier}): ${name}`,
        zh: `止步当前竞赛（${tier}）：${name}`,
        ja: `大会の挑戦を終了（${tier}）：${name}`,
        'es-MX': `Competencia Finalizada (${tier}): ${name}`,
      });
    }
    if (item.title.includes('Nada Hangus')) {
      return pick(locale, {
        en: 'Burned Notes! Score 7/7 Skipped',
        'en-slang': 'Scorched Notes! Missed 7/7 Encore',
        zh: '音符烧毁！错过 7/7 演奏时机',
        ja: '音符焼損！7/7 演奏タイミング逸失',
        'es-MX': '¡Notas Quemadas! Se saltó Partitura 7/7',
      });
    }
    if (item.title.includes('Gagal Resital Awal')) {
      return pick(locale, {
        en: 'Failed Early Recital (Day 12 Deadline)',
        'en-slang': 'Missed Early Recital (Day 12 Cutoff)',
        zh: '初期独奏逾期未完成（第 12 天截止）',
        ja: '初期リサイタル未達（12日目締切）',
        'es-MX': 'Recital Inicial Fallido (Plazo Día 12)',
      });
    }
    const rawTask = item.title.replace(/^Tugas Masuk:\s*/i, '').trim();
    const locTask = findLocalizedTaskName(rawTask, locale, ctx);
    return pick(locale, {
      en: `New Assignment: ${locTask}`,
      'en-slang': `New Task Dropped: ${locTask}`,
      zh: `新任务下达：${locTask}`,
      ja: `新規課題：${locTask}`,
      'es-MX': `Nueva Tarea: ${locTask}`,
    });
  }

  if (item.type === 'TURN_IN') {
    const optDoneMatch = item.title.match(/^Selesai\s*\(([^)]+)\):\s*(.+)$/i);
    if (optDoneMatch) {
      const [, cat, name] = optDoneMatch;
      return pick(locale, {
        en: `Completed (${cat}): ${name}`,
        'en-slang': `Cleared (${cat}): ${name}`,
        zh: `已完成（${cat}）：${name}`,
        ja: `完了（${cat}）：${name}`,
        'es-MX': `Completado (${cat}): ${name}`,
      });
    }
    const optCancelMatch = item.title.match(/^Batal\s*\(([^)]+)\):\s*(.+)$/i);
    if (optCancelMatch) {
      const [, cat, name] = optCancelMatch;
      return pick(locale, {
        en: `Dropped (${cat}): ${name}`,
        'en-slang': `Cancelled (${cat}): ${name}`,
        zh: `已取消（${cat}）：${name}`,
        ja: `辞退（${cat}）：${name}`,
        'es-MX': `Cancelado (${cat}): ${name}`,
      });
    }
    if (item.title.includes('Kumpul Nekat TA')) {
      return pick(locale, {
        en: 'Clutch Thesis Submit (85% Rule)',
        'en-slang': 'Clutch Thesis Send (85% Rule)',
        zh: '毕业论文险胜提交（85% 规则）',
        ja: '卒論ギリギリ提出（85%ルール）',
        'es-MX': 'Entrega Clutch de Tesis (Regla 85%)',
      });
    }
    const isInvalid = item.title.includes('Kumpulkan Dini');
    const rawTask = item.title.replace(/^Kumpulkan(?:\s+Dini\s*\(Invalid\))?:\s*/i, '').trim();
    const locTask = findLocalizedTaskName(rawTask, locale, ctx);
    if (isInvalid) {
      return pick(locale, {
        en: `Early Submit (Invalid): ${locTask}`,
        'en-slang': `Early Send (Invalid): ${locTask}`,
        zh: `提前提交（无效）：${locTask}`,
        ja: `早期提出（無効）：${locTask}`,
        'es-MX': `Entrega Temprana (Inválida): ${locTask}`,
      });
    }
    return pick(locale, {
      en: `Submitted: ${locTask}`,
      'en-slang': `Turned In: ${locTask}`,
      zh: `已提交：${locTask}`,
      ja: `課題提出：${locTask}`,
      'es-MX': `Entregada: ${locTask}`,
    });
  }

  if (item.type === 'NIGHT') {
    const dayMatch = item.title.match(/Hari\s*(\d+)\s*→\s*Hari\s*(\d+)/i);
    if (dayMatch) {
      const [, d1, d2] = dayMatch;
      return pick(locale, {
        en: `Day Transition: Day ${d1} → Day ${d2}`,
        'en-slang': `Next Day: Day ${d1} → Day ${d2}`,
        zh: `日期切换：第 ${d1} 天 → 第 ${d2} 天`,
        ja: `日付変更：${d1}日目 → ${d2}日目`,
        'es-MX': `Cambio de Día: Día ${d1} → Día ${d2}`,
      });
    }
    if (item.title.includes('Bolos Paksa')) {
      const course = ctx.tCourse(item.title.replace(/^Bolos Paksa.*?:\s*/i, '').trim(), locale);
      return pick(locale, {
        en: `Forced Absence (Sleep Debt): ${course}`,
        'en-slang': `Slept Through Class: ${course}`,
        zh: `被迫旷课（睡眠债）：${course}`,
        ja: `強制欠席（睡眠負債）：${course}`,
        'es-MX': `Falta Forzada (Deuda de Sueño): ${course}`,
      });
    }
  }

  if (item.title.startsWith('Finale Performance: Ledakan Panggung Utama')) {
    return pick(locale, {
      en: 'Finale Performance: Main Stage Burst',
      'en-slang': 'Finale Performance: Main Stage Mega Burst',
      zh: '终幕演出：主舞台高能爆发',
      ja: 'フィナーレ公演：メインステージ大解放',
      'es-MX': 'Finale Performance: Estallido de Escenario Principal',
    });
  }

  return item.title;
}

export function formatActionLogDescriptionImpl(
  item: ActionLogEntry,
  locale: ActionLogLocale,
  ctx: I18nActionLogCtx
): string {
  if (locale === 'id') return item.description;

  if (item.type === 'LECTURE') {
    const courseRaw =
      item.deltaUnderstanding?.[0]?.course ??
      item.title.replace(/^(Hadir Kuliah|Kuliah|Bolos Kuliah|Bolos Paksa.*?):\s*/i, '').trim();
    const course = ctx.tCourse(courseRaw, locale);
    const points = item.deltaUnderstanding?.[0]?.delta ?? 20;
    const energy = item.deltaStats?.energy ?? -3;
    const stress = item.deltaStats?.stress ?? 1;
    const isBolos = item.title.toLowerCase().includes('bolos');

    if (item.title.startsWith('Dispensasi Resital:') || item.title.startsWith('Kuliah Gratis:')) {
      return pick(locale, {
        en: `7/7 score granted free lecture attendance for ${course} (+${points} Understanding, 0 Energy/Stress, 7/7 score preserved).`,
        'en-slang': `7/7 score hooked you up with a free class pass for ${course} (+${points} Brain Juice, 0 cost, 7/7 score kept).`,
        zh: `7/7 乐谱触发「${course}」免费演出公假（+${points} 理解度，0 体力/压力消耗，7/7 乐谱完整保留）。`,
        ja: `楽譜 7/7 により「${course}」を無料で出席（理解度 +${points}、消費ゼロ、7/7 楽譜維持）。`,
        'es-MX': `Partitura 7/7 activó clase gratis en ${course} (+${points} Entendimiento, 0 Pilas/Estrés, partitura intacta).`,
      });
    }
    if (isBolos) {
      return pick(locale, {
        en: `Skipped ${course} lecture (Absence recorded)`,
        'en-slang': `Skipped ${course} lecture (Absence racked up)`,
        zh: `缺席讲义 ${course}（已记录缺勤）`,
        ja: `${course} の講義を欠席（欠席回数にカウント）`,
        'es-MX': `Faltaste a la clase de ${course} (Falta registrada)`,
      });
    }

    return pick(locale, {
      en: `Attended lecture in ${course} (+${points} Comprehension, ${energy} Stamina, +${stress} Stress)`,
      'en-slang': `Attended lecture in ${course} (+${points} Brain Juice, ${energy} Stamina, +${stress} Panic)`,
      zh: `出席讲义 ${course} (+${points} 理解度, ${energy} 体力, +${stress} 压力)`,
      ja: `${course} の講義に出席 (+${points} 理解度, ${energy} 体力, +${stress} ストレス)`,
      'es-MX': `Asististe a la clase de ${course} (+${points} Comprensión, ${energy} Energía, +${stress} Estrés)`,
    });
  }

  if (item.type === 'REST') {
    const hcDescMatch = item.description.match(/Melompati\s+(\d+)\s+siklus\s+ke\s+Hari\s+(\d+)\s+\(([^)]+)\)/i);
    if (hcDescMatch) {
      const [, n, day, ph] = hcDescMatch;
      const locPhase = ctx.t(`phases.${ph}`, undefined, locale);
      return pick(locale, {
        en: `Skipped ${n} cycles to Day ${day} (${locPhase}) with no absence penalty.`,
        'en-slang': `Skipped ${n} cycles to Day ${day} (${locPhase}) — zero absence penalty.`,
        zh: `跳过 ${n} 天直接前往第 ${day} 天（${locPhase}），期间免除缺勤惩罚。`,
        ja: `${n}サイクルをスキップし、${day}日目（${locPhase}）へ移動（欠席ペナルティなし）。`,
        'es-MX': `Saltaste ${n} ciclos hasta el Día ${day} (${locPhase}) sin penalización por faltas.`,
      });
    }
    if (item.title === 'Istirahat Sejenak di Studio') {
      return pick(locale, {
        en: 'Nindya catches a brief breath during the intense model-making studio. No cards discarded, focus stays intact.',
        'en-slang': 'Nindya takes a quick breather in the studio crunch. Zero cards lost, focus locked.',
        zh: 'Nindya 在紧张的模型工作室间隙稍作喘息，未丢弃卡牌，专注力保持在线。',
        ja: '模型スタジオの合間にひと息ついた。カードを捨てずに集中力を維持。',
        'es-MX': 'Nindya toma un respiro breve en el taller. Sin cartas descartadas y enfoque intacto.',
      });
    }
    const rawRestName = item.title.replace(/^Istirahat:\s*/i, '').trim();
    const restObj = ALL_RESTS.find((r) => r.name === rawRestName);
    if (restObj) {
      return ctx.localizeRest(restObj, locale).description;
    }
    return item.description;
  }

  if (item.type === 'EVENT') {
    const rawEventTitle = item.title.replace(/^Event:\s*/i, '').trim();
    const rawChoice = item.description.replace(/^Pilihan:\s*"?|"?$/g, '').trim();
    const locEv = findLocalizedEvent(rawEventTitle, locale, ctx);
    let choiceText = rawChoice;
    if (locEv) {
      const origEv = ALL_EVENTS.find((e) => e.title === rawEventTitle);
      if (origEv) {
        if ((origEv.choiceA.label || origEv.choiceA.text) === rawChoice) {
          choiceText = locEv.choiceA.label || locEv.choiceA.text || rawChoice;
        } else if ((origEv.choiceB.label || origEv.choiceB.text) === rawChoice) {
          choiceText = locEv.choiceB.label || locEv.choiceB.text || rawChoice;
        }
      }
    }
    return pick(locale, {
      en: `Choice: "${choiceText}"`,
      'en-slang': `Picked: "${choiceText}"`,
      zh: `选择：「${choiceText}」`,
      ja: `選択：「${choiceText}」`,
      'es-MX': `Elección: "${choiceText}"`,
    });
  }

  if (item.type === 'TASK') {
    const earlyDesc = item.description.match(/tuntas\s+(\d+)\s+babak\s+lebih\s+cepat\s*\(\+(\d+)\s*Skor\s*Efisiensi\s*&\s*\+(\d+)\s*Pemahaman/i);
    if (earlyDesc) {
      const [, ph, pts, und] = earlyDesc;
      return pick(locale, {
        en: `All mandatory tasks completed ${ph} phases early (+${pts} Efficiency Score & +${und} Bonus Understanding).`,
        'en-slang': `Cleared all main quests ${ph} phases early (+${pts} Efficiency Score & +${und} Bonus Brain Juice).`,
        zh: `提前 ${ph} 个时段完成所有必修任务（+${pts} 效率分 & +${und} 额外理解度）。`,
        ja: `すべての必修課題を ${ph} フェーズ早く完了（+${pts} 効率スコア ＆ +${und} ボーナス理解度）。`,
        'es-MX': `Todas las tareas obligatorias completadas ${ph} fases antes (+${pts} Puntos de Eficiencia y +${und} Entendimiento extra).`,
      });
    }
    const closingDesc = item.description.match(/Membuka\s+(\d+)\s+tugas\s+pendalaman/i);
    if (closingDesc) {
      const count = closingDesc[1];
      return pick(locale, {
        en: `Unlocked ${count} zero-burden course study tasks and added Homecoming Break & Me Time to your study notes.`,
        'en-slang': `Unlocked ${count} zero-stress study quests and added Homecoming Break & Me Time to your deck.`,
        zh: `解锁 ${count} 项零压力课程深化任务，并将 Homecoming Break 与 Me Time 加入学习笔记。`,
        ja: `負担ゼロの科目深化課題 ${count} 件を開放し、Homecoming Break と Me Time をノートに追加。`,
        'es-MX': `Se abrieron ${count} tareas de repaso sin carga mental y se añadieron Homecoming Break y Me Time a tus notas.`,
      });
    }
    const optAccDesc = item.description.match(/Menerima tawaran tugas opsional kategori\s+([^.]+)\./i);
    if (optAccDesc) {
      const cat = optAccDesc[1].trim();
      return pick(locale, {
        en: `Accepted optional task offer in category ${cat}.`,
        'en-slang': `Picked up a ${cat} side quest.`,
        zh: `接取了 ${cat} 类别的可选任务。`,
        ja: `${cat} カテゴリの任意課題を受注しました。`,
        'es-MX': `Aceptaste una tarea opcional de categoría ${cat}.`,
      });
    }
    const optRejDesc = item.description.match(/Memilih untuk melewati tawaran tugas opsional kategori\s+([^.]+)\./i);
    if (optRejDesc) {
      const cat = optRejDesc[1].trim();
      return pick(locale, {
        en: `Chose to decline optional task offer in category ${cat}.`,
        'en-slang': `Passed on a ${cat} side quest offer.`,
        zh: `选择跳过 ${cat} 类别的可选任务。`,
        ja: `${cat} カテゴリの任意課題を見送りました。`,
        'es-MX': `Elegiste pasar la tarea opcional de categoría ${cat}.`,
      });
    }
    const compContDesc = item.description.match(/Memilih untuk melanjutkan perlombaan ke tingkat\s+([^.]+)\./i);
    if (compContDesc) {
      const tier = compContDesc[1].trim();
      return pick(locale, {
        en: `Chose to advance the competition to ${tier} tier.`,
        'en-slang': `Decided to push into the ${tier} bracket.`,
        zh: `选择继续晋级至 ${tier} 级别竞赛。`,
        ja: `${tier} ステージへの挑戦続行を選択。`,
        'es-MX': `Elegiste continuar la competencia hacia el nivel ${tier}.`,
      });
    }
    const compStopDesc = item.description.match(/Memilih untuk mencukupkan hasil perlombaan di tingkat\s+([^.]+)\./i);
    if (compStopDesc) {
      const tier = compStopDesc[1].trim();
      return pick(locale, {
        en: `Chose to stop and keep competition results at ${tier} tier.`,
        'en-slang': `Decided to cash out competition progress at ${tier} tier.`,
        zh: `选择在 ${tier} 级别见好就收并保留竞赛成果。`,
        ja: `${tier} ステージで大会挑戦を終了し成果を確定。`,
        'es-MX': `Elegiste detenerte y conservar los resultados en el nivel ${tier}.`,
      });
    }
    const courseMatch = item.description.match(/:\s*([^(]+)\(Skala:\s*([^)]+)\)/i);
    if (courseMatch) {
      const course = ctx.tCourse(courseMatch[1].trim(), locale);
      const scale = ctx.tScale(courseMatch[2].trim() as TaskScale, locale);
      return pick(locale, {
        en: `Official course assignment received: ${course} (Scale: ${scale})`,
        'en-slang': `New assignment dropped for ${course} (Size: ${scale})`,
        zh: `收到课程正式作业：${course}（规模：${scale}）`,
        ja: `公式課題を受領：${course}（規模：${scale}）`,
        'es-MX': `Nueva tarea recibida de ${course} (Escala: ${scale})`,
      });
    }
    // Karsa Finale Performance burst log description
    const karsaFinaleBurstDescMatch = item.description.match(
      /^Bar Performa meledakkan\s*\+(\d+)\s*Progres\s*&\s*\+(\d+)\s*Pemahaman ke seluruh tugas wajib!/i
    );
    if (karsaFinaleBurstDescMatch) {
      const [, bp, bu] = karsaFinaleBurstDescMatch;
      return pick(locale, {
        en: `Performance Bar exploded +${bp} Progress & +${bu} Understanding across every mandatory task!`,
        'en-slang': `Finale Hype Meter blasted +${bp} Grind & +${bu} Brain Juice into all required tasks!`,
        zh: `终幕能量条向所有必做任务爆发注入了 +${bp} 进度与 +${bu} 理解度！`,
        ja: `フィナーレ公演バーがすべての必須課題へ進捗 +${bp} ＆ 理解度 +${bu} を一斉解放！`,
        'es-MX': `¡La Barra de Finale detonó +${bp} Avance y +${bu} Entendimiento en todas tus tareas obligatorias!`,
      });
    }
    return item.description;
  }

  if (item.type === 'TURN_IN') {
    const optDoneDesc = item.description.match(/^Tugas opsional\s+(.+?)\s+berhasil diselesaikan\./i);
    if (optDoneDesc) {
      const name = optDoneDesc[1].trim();
      return pick(locale, {
        en: `Optional task "${name}" completed successfully.`,
        'en-slang': `Side quest "${name}" cleared!`,
        zh: `可选任务「${name}」已顺利完成。`,
        ja: `任意課題「${name}」を完了しました。`,
        'es-MX': `Tarea opcional "${name}" completada con éxito.`,
      });
    }
    const optCancelDesc = item.description.match(/^Tugas opsional\s+(.+?)\s+dihentikan tanpa penalti IPK\./i);
    if (optCancelDesc) {
      const name = optCancelDesc[1].trim();
      return pick(locale, {
        en: `Optional task "${name}" dropped without GPA penalty.`,
        'en-slang': `Side quest "${name}" dropped with zero GPA penalty.`,
        zh: `可选任务「${name}」已放弃（无绩点惩罚）。`,
        ja: `任意課題「${name}」を辞退（GPAペナルティなし）。`,
        'es-MX': `Tarea opcional "${name}" cancelada sin penalización al promedio.`,
      });
    }
    const clutchMatch = item.description.match(/\((\d+)%\s*progres\)/i);
    if (clutchMatch) {
      const pct = clutchMatch[1];
      return pick(locale, {
        en: `Submitted Thesis before 100% completion (${pct}% progress)`,
        'en-slang': `Sent Thesis early at ${pct}% progress`,
        zh: `在未满 100% 时提交毕业论文（当前进度 ${pct}%）`,
        ja: `100% 未満で卒業論文を提出（進捗 ${pct}%）`,
        'es-MX': `Tesis entregada antes del 100% (${pct}% de progreso)`,
      });
    }
    const targetName = item.title.replace(/^Kumpulkan(?:\s+Dini\s*\(Invalid\))?:\s*/i, '').trim();
    const locTask = findLocalizedTaskName(targetName, locale, ctx);
    return pick(locale, {
      en: `Assignment "${locTask}" submitted and graded.`,
      'en-slang': `Turned in "${locTask}" for grading.`,
      zh: `已提交任务「${locTask}」并结算成绩。`,
      ja: `課題「${locTask}」を提出しました。`,
      'es-MX': `Tarea "${locTask}" entregada para calificación.`,
    });
  }

  if (item.type === 'NIGHT') {
    const nextDayMatch = item.description.match(/Hari\s*(\d+)/i);
    const nextDay = nextDayMatch ? nextDayMatch[1] : '?';
    if (item.description.includes('Tidur cukup')) {
      return pick(locale, {
        en: `Slept well, Energy fully restored. Moving on to Day ${nextDay}!`,
        'en-slang': `Slept great, Stamina maxed out. On to Day ${nextDay}!`,
        zh: `睡眠充足，体力完全恢复。迈向第 ${nextDay} 天！`,
        ja: `十分な睡眠で体力が全快。${nextDay}日目へ！`,
        'es-MX': `Dormiste bien, Energía al máximo. ¡Rumbo al Día ${nextDay}!`,
      });
    }
    if (item.description.includes('Begadang tanpa tidur pulas')) {
      return pick(locale, {
        en: `Stayed up without proper rest; Energy only partially restored. Moving on to Day ${nextDay}!`,
        'en-slang': `No real sleep tonight, Stamina half-charged. On to Day ${nextDay}!`,
        zh: `熬夜未充分休息，体力仅部分恢复。迈向第 ${nextDay} 天！`,
        ja: `徹夜で十分な睡眠が取れず、体力は一部のみ回復。${nextDay}日目へ！`,
        'es-MX': `Te desvelaste sin dormir bien; Energía recuperada parcialmente. ¡Rumbo al Día ${nextDay}!`,
      });
    }
    if (item.description.includes('Terlambat bangun')) {
      return pick(locale, {
        en: 'Overslept due to Sleep Debt and missed Morning lecture.',
        'en-slang': 'Overslept from Sleep Debt and missed Morning class.',
        zh: '因睡眠债睡过头，错过了早间课程。',
        ja: '睡眠負債で寝坊し、朝の講義を欠席してしまった。',
        'es-MX': 'Te quedaste dormido por Deuda de Sueño y faltaste a la clase matutina.',
      });
    }
    return item.description;
  }

  if (item.type === 'CARD') {
    // Rasheed (CHR-10) AI Co-Pilot standby research
    const aiStandbyMatch = item.description.match(
      /^Slot AI sedang standby\. AI melakukan riset mandiri \(\+(\d+)\s+Pemahaman\s+(.+?)\)\.$/
    );
    if (aiStandbyMatch) {
      const uGain = aiStandbyMatch[1];
      const course = ctx.tCourse(aiStandbyMatch[2].trim(), locale);
      const uLabel = ctx.t('common.understanding', undefined, locale);
      return pick(locale, {
        en: `AI slot on standby. AI ran independent research (+${uGain} ${uLabel} in ${course}).`,
        'en-slang': `AI slot chilling on standby. Auto-researched (+${uGain} ${uLabel} for ${course}).`,
        zh: `AI 槽位待命中。AI 已自动进行自主研究（${course} +${uGain} ${uLabel}）。`,
        ja: `AIスロット待機中。AIが自律リサーチを実行（${course} ${uLabel}+${uGain}）。`,
        'es-MX': `Ranura IA en espera. La IA investigó por su cuenta (+${uGain} ${uLabel} en ${course}).`,
      });
    }

    // Rasheed (CHR-10) AI Co-Pilot crash
    const aiCrashMatch = item.description.match(
      /^Sistem AI mengalami malfungsi logika akibat drift \((\d+)%\)! Tugas "([^"]+)" terhenti\./
    );
    if (aiCrashMatch) {
      const drift = aiCrashMatch[1];
      const taskName = findLocalizedTaskName(aiCrashMatch[2], locale, ctx);
      return pick(locale, {
        en: `AI system suffered a logic malfunction due to drift (${drift}%)! "${taskName}" stalled. Solve the 4x4 Sudoku to repair the AI.`,
        'en-slang': `AI bricked from model drift (${drift}%)! "${taskName}" froze up. Clear the 4x4 Sudoku to reboot it.`,
        zh: `AI 因模型漂移（${drift}%）发生逻辑故障！任务“${taskName}”已暂停，请尽快完成 4x4 数独修复系统。`,
        ja: `ドリフト（${drift}%）によりAIが論理エラーを起こした！「${taskName}」が停止中。4x4数独を解いて修復しよう。`,
        'es-MX': `¡Fallo lógico de la IA por deriva (${drift}%)! "${taskName}" se detuvo. Resuelve el Sudoku 4x4 para repararla.`,
      });
    }

    // Rasheed (CHR-10) AI Co-Pilot autonomous progress + research
    const aiProgMatch = item.description.match(
      /^AI memproses "([^"]+)" \(\+(\d+)\s+Progres\)\.\s*Riset AI:\s*\+(\d+)\s+Pemahaman\s+([^.]+)\.(.*)$/
    );
    if (aiProgMatch) {
      const taskName = findLocalizedTaskName(aiProgMatch[1], locale, ctx);
      const pGain = aiProgMatch[2];
      const uGain = aiProgMatch[3];
      const course = ctx.tCourse(aiProgMatch[4].trim(), locale);
      const tail = aiProgMatch[5] ?? '';
      const pLabel = ctx.t('common.progress', undefined, locale);
      const uLabel = ctx.t('common.understanding', undefined, locale);
      const readyNote = tail.includes('Target 100%')
        ? pick(locale, {
            en: ' ✨ 100% target reached! Ready to submit.',
            'en-slang': ' ✨ 100% locked in! Ready to turn in.',
            zh: ' ✨ 已达 100% 目标，可立即提交！',
            ja: ' ✨ 目標100%達成！提出可能です。',
            'es-MX': ' ✨ ¡100% alcanzado! Lista para entregar.',
          })
        : '';
      const capNote = tail.includes('Batas AI 75%')
        ? pick(locale, {
            en: ' 🛑 AI 75% cap reached! Finish the remaining 25% manually in Main Desk (Slot 1).',
            'en-slang': ' 🛑 Hit AI 75% cap! Gotta grind the last 25% solo in Main Desk (Slot 1).',
            zh: ' 🛑 已达 AI 75% 上限！剩余 25% 需在主工作台（槽位1）手动完成。',
            ja: ' 🛑 AI上限75%に到達！残り25%はメイン机（スロット1）で手動対応が必要です。',
            'es-MX': ' 🛑 ¡Límite IA del 75% alcanzado! Termina el 25% restante manual en el Escritorio (Ranura 1).',
          })
        : '';
      return pick(locale, {
        en: `AI processed "${taskName}" (+${pGain} ${pLabel}). AI research: +${uGain} ${uLabel} in ${course}.${readyNote}${capNote}`,
        'en-slang': `AI cooked "${taskName}" (+${pGain} ${pLabel}). AI research: +${uGain} ${uLabel} for ${course}.${readyNote}${capNote}`,
        zh: `AI 推进了“${taskName}”（+${pGain} ${pLabel}）。AI 研究：${course} +${uGain} ${uLabel}。${readyNote}${capNote}`,
        ja: `AIが「${taskName}」を進行（${pLabel}+${pGain}）。AIリサーチ：${course} ${uLabel}+${uGain}。${readyNote}${capNote}`,
        'es-MX': `La IA avanzó "${taskName}" (+${pGain} ${pLabel}). Investigación IA: +${uGain} ${uLabel} en ${course}.${readyNote}${capNote}`,
      });
    }

    // Rasheed (CHR-10) AI Co-Pilot 75% cap reached
    const aiCapMatch = item.description.match(
      /^Tugas "([^"]+)" telah mencapai batas kemampuan AI \(75%\)\.\s*Riset AI:\s*\+(\d+)\s+Pemahaman\s+([^.]+)\./
    );
    if (aiCapMatch) {
      const taskName = findLocalizedTaskName(aiCapMatch[1], locale, ctx);
      const uGain = aiCapMatch[2];
      const course = ctx.tCourse(aiCapMatch[3].trim(), locale);
      const uLabel = ctx.t('common.understanding', undefined, locale);
      return pick(locale, {
        en: `"${taskName}" has reached the AI capability cap (75%). AI research: +${uGain} ${uLabel} in ${course}. Finish the last 25% manually in Main Desk.`,
        'en-slang': `"${taskName}" maxed out the AI cap (75%). AI research: +${uGain} ${uLabel} for ${course}. Finish the last 25% solo in Main Desk.`,
        zh: `“${taskName}”已达 AI 能力上限（75%）。AI 研究：${course} +${uGain} ${uLabel}。请在主工作台手动完成剩余 25%。`,
        ja: `「${taskName}」はAI上限（75%）に達しました。AIリサーチ：${course} ${uLabel}+${uGain}。残り25%はメイン机で手動完了してください。`,
        'es-MX': `"${taskName}" llegó al límite de la IA (75%). Investigación IA: +${uGain} ${uLabel} en ${course}. Completa el 25% manual en el Escritorio.`,
      });
    }

    // Rasheed (CHR-10) Sudoku 4x4 repair completed
    const aiRepairMatch = item.description.match(
      /^Sistem AI berhasil direparasi dan dikalibrasi!\s*Drift model berkurang dari\s*(\d+)%\s*menjadi\s*(\d+)%\./
    );
    if (aiRepairMatch) {
      const fromDrift = aiRepairMatch[1];
      const toDrift = aiRepairMatch[2];
      return pick(locale, {
        en: `AI system repaired and calibrated! Model drift dropped from ${fromDrift}% to ${toDrift}% (spent 2 phases repairing in lab).`,
        'en-slang': `AI system rebooted & calibrated! Drift dropped ${fromDrift}% → ${toDrift}% (2 phases spent in lab).`,
        zh: `AI 系统已修复并重新校准！模型漂移从 ${fromDrift}% 降至 ${toDrift}%（实验室修复耗时 2 阶段）。`,
        ja: `AIシステムを修復＆キャリブレーション完了！ドリフトが ${fromDrift}% から ${toDrift}% に低下（ラボで2フェーズ消費）。`,
        'es-MX': `¡IA reparada y calibrada! La deriva bajó de ${fromDrift}% a ${toDrift}% (2 fases en laboratorio).`,
      });
    }

    // Generic "Target: <TaskName> (+N Progres, +M Paham, ...)" or "Target: <TaskName> | ..."
    if (item.description.startsWith('Target:')) {
      const targetMatch = item.description.match(/^Target:\s*(.+?)\s*(\([+-]?\d+\s+Progres[^)]*\)|\|.*)?$/s);
      if (targetMatch) {
        const taskName = findLocalizedTaskName(targetMatch[1].trim(), locale, ctx);
        const rest = targetMatch[2] ? (targetMatch[2].startsWith('(') ? ` ${targetMatch[2]}` : targetMatch[2]) : '';
        const targetPrefix = pick(locale, {
          en: 'Target',
          'en-slang': 'Target',
          zh: '目标',
          ja: '対象課題',
          'es-MX': 'Objetivo',
        });
        const cleanRest = rest
          .replace(/\bProgres\b/gi, ctx.t('common.progress', undefined, locale))
          .replace(/\b(Pemahaman|Paham)\b/gi, ctx.t('common.understanding', undefined, locale))
          .replace(/\bEnergi\b/gi, ctx.t('common.energy', undefined, locale))
          .replace(/\bStres\b/gi, ctx.t('common.stress', undefined, locale));
        return `${targetPrefix}: ${taskName}${cleanRest}`;
      }
    }
    // Generic fallback cleanup for Indonesian stat words inside card log descriptions
    return item.description
      .replace(/\b(Pemahaman|Paham)\b/g, ctx.t('common.understanding', undefined, locale))
      .replace(/\bProgres\b/g, ctx.t('common.progress', undefined, locale))
      .replace(/\bEnergi\b/g, ctx.t('common.energy', undefined, locale))
      .replace(/\bStres\b/g, ctx.t('common.stress', undefined, locale));
  }

  return item.description;
}

const REST_EFFECT_TRANSLATIONS: Array<[string, Record<Exclude<ActionLogLocale, 'id'>, string>]> = [
  ['Istirahat di babak Sore', {
    en: 'Calm Noon: Afternoon rest reduces -3 Stress & restores +2 Joy! +4 Progress bonus active at Night.',
    'en-slang': 'Calm Noon: Afternoon chill cuts -3 Panic & gives +2 Vibe! +4 Progress bonus active at Night.',
    zh: '宁静午后：下午休息降低 -3 压力并恢复 +2 愉悦！夜晚阶段将触发 +4 进度加成。',
    ja: '穏やかな午後：夕方の休憩でストレス -3・メンタル +2 回復！夜フェーズに進捗 +4 ボーナス発動。',
    'es-MX': 'Tarde Tranquila: ¡Descansar en la tarde baja -3 Estrés y recupera +2 Ánimo! Bono de +4 Avance activo en la Noche.',
  }],
  ['Time Blocking:', {
    en: 'Time Blocking: Rest recovery efficiency reduced by 25% (75% normal)',
    'en-slang': 'Time Blocking: Rest recovery efficiency down 25% (75% normal)',
    zh: '时间块规划：休息恢复效率降低 25%（仅剩 75%）',
    ja: 'タイムブロッキング：休憩の回復効率が 25% 低下（通常の 75%）',
    'es-MX': 'Bloqueo de Tiempo: Eficiencia de descanso reducida 25% (75% normal)',
  }],
  ['Metode 1-3-5:', {
    en: '1-3-5 Method: Energy recovery doubled 2x (Buff consumed)',
    'en-slang': '1-3-5 Method: Energy recovery 2x boosted (Buff used)',
    zh: '1-3-5 法则：体力恢复翻倍 2x（增益已消耗）',
    ja: '1-3-5メソッド：体力回復が 2 倍に増加（バフ消費）',
    'es-MX': 'Método 1-3-5: Recuperación de Pilas duplicada x2 (Bono consumido)',
  }],
  ['Tidur Nyenyak:', {
    en: 'Deep Sleep: Recovery effects multiplied by 1.5x',
    'en-slang': 'Deep Sleep: Recovery boosted by 1.5x',
    zh: '深度睡眠：恢复效果提升至 1.5 倍',
    ja: '熟睡：回復効果が 1.5 倍に増加',
    'es-MX': 'Sueño Profundo: Efectos de recuperación multiplicados x1.5',
  }],
  ['Doomscrolling:', {
    en: 'Doomscrolling: Study Understanding effectiveness -20% for 2 phases',
    'en-slang': 'Doomscrolling: Brain Juice effectiveness -20% for 2 phases',
    zh: '无尽刷屏：未来 2 个阶段学习理解度效率 -20%',
    ja: 'ドゥームスクローリング：2 フェーズの間、学習の理解度効率 -20%',
    'es-MX': 'Doomscrolling: Efectividad de entendimiento al estudiar -20% por 2 fases',
  }],
  ['Nongkrong Kemaleman:', {
    en: 'Late Hangout: Next phase study Energy cost doubled 2x',
    'en-slang': 'Late Hangout: Next phase study stamina cost doubled 2x',
    zh: '深夜聚会：下阶段学习行动体力消耗翻倍 2x',
    ja: '夜更かし遊び：次フェーズの学習行動の体力消費が 2 倍',
    'es-MX': 'Salida Nocturna: Costo de Pilas al estudiar en la siguiente fase se duplica x2',
  }],
  ['Guilt Trip:', {
    en: 'Guilt Trip: Thinking about active assignments adds +1 extra Stress',
    'en-slang': 'Guilt Trip: Thinking about active tasks adds +1 extra Stress',
    zh: '负罪感：挂念进行中的任务额外增加 +1 压力',
    ja: '罪悪感：進行中の課題が気になり、ストレス +1 追加',
    'es-MX': 'Culpa: Pensar en tareas activas añade +1 Estrés extra',
  }],
  ['Binge Watch Maraton:', {
    en: 'Binge-Watch Marathon: Next phase study Energy cost +1⚡',
    'en-slang': 'Binge-Watch Marathon: Next phase study stamina cost +1⚡',
    zh: '追剧马拉松：下阶段学习行动体力消耗 +1⚡',
    ja: '一気見マラソン：次フェーズの学習行動の体力消費 +1⚡',
    'es-MX': 'Maratón de Series: Costo de Pilas al estudiar en la siguiente fase +1⚡',
  }],
  ['Food Coma:', {
    en: 'Food Coma: Heavy drowsiness lowers next phase study Progress efficiency -10%',
    'en-slang': 'Food Coma: Food coma cuts next phase study Progress by -10%',
    zh: '食困：严重困意使下阶段学习进度效率降低 -10%',
    ja: '食後の眠気：強い眠気で次フェーズの課題進捗効率 -10%',
    'es-MX': 'Mal del Puerco: El sueño pesado baja -10% la eficiencia de avance al estudiar',
  }],
  ['Prokrastinasi Produktif:', {
    en: 'Productive Procrastination: Energy completely drained tidying up the room',
    'en-slang': 'Productive Procrastination: Energy drained cleaning your room',
    zh: '伪勤奋拖延：打扫房间耗尽了全部体力',
    ja: '生産的先延ばし：部屋の片付けで体力をすべて使い切った',
    'es-MX': 'Procrastinación Productiva: Pilas agotadas limpiando el cuarto',
  }],
  ['Olahraga Ringan: Aliran darah segar', {
    en: 'Light Campus Jog: Fresh circulation boosts next phase study Progress by +10%',
    'en-slang': 'Light Campus Jog: Fresh blood flow buffs next phase study Grind by +10%',
    zh: '校园轻松慢跑：舒活筋骨使下阶段学习进度效率提升 +10%',
    ja: '学内ライトジョギング：血行促進により次フェーズの課題進捗効率 +10%',
    'es-MX': 'Trote Ligero por el Campus: Mejor circulación sube +10% tu Avance en la siguiente fase',
  }],
  ['Tidur Cukup: Terhindar', {
    en: 'Enough Sleep: Avoided All-Nighter penalty at Night',
    'en-slang': 'Enough Sleep: Dodged the All-Nighter penalty at Night',
    zh: '充足睡眠：成功避开夜晚熬夜惩罚',
    ja: '十分な睡眠：夜の徹夜ペナルティを回避',
    'es-MX': 'Sueño Suficiente: Evitaste la penalización por desvelo en la Noche',
  }],
  ['Tidur Pulas:', {
    en: 'Sound Sleep: Skips the next 1 phase',
    'en-slang': 'Knockout Sleep: Skips the next 1 phase',
    zh: '沉睡：跳过接下来的 1 个阶段',
    ja: '爆睡：次の 1 フェーズをスキップ',
    'es-MX': 'Sueño Pesado: Se salta la siguiente fase',
  }],
  ['Fokus Akademik Divan:', {
    en: "Divan's Academic Focus: Rest grants +2 Energy and +150% Understanding efficiency",
    'en-slang': "Divan's Grind Focus: Rest gives +2 Energy and +150% Brain Juice efficiency",
    zh: 'Divan 的学术专注：休息额外获得 +2 体力与 +150% 理解度效率',
    ja: 'ディヴァンの学業集中：休憩で体力 +2 と理解度効率 +150% 獲得',
    'es-MX': 'Enfoque Académico de Divan: Descansar da +2 Pilas y +150% de eficiencia de entendimiento',
  }],
  ['Rehat Nongkrong Raden:', {
    en: "Raden's Hangout Break: Bonus +7 Understanding & +2 social Joy",
    'en-slang': "Raden's Hangout Break: Bonus +7 Brain Juice & +2 social Vibe",
    zh: 'Raden 的聚会小憩：额外 +7 理解度与 +2 社交愉悦',
    ja: 'ラデンの息抜き交流：理解度 +7 と社交メンタル +2 ボーナス',
    'es-MX': 'Salida de Raden: Bono de +7 Entendimiento y +2 Ánimo social',
  }],
  ['Kelelahan Pagi Nirmala:', {
    en: "Nirmala's Morning Fatigue: Morning Energy recovery -50%",
    'en-slang': "Nirmala's Morning Slump: Morning Energy recovery -50%",
    zh: 'Nirmala 的晨间疲惫：早晨体力恢复 -50%',
    ja: 'ニルマラの朝の疲労：朝フェーズの体力回復 -50%',
    'es-MX': 'Fatiga Matutina de Nirmala: Recuperación de Pilas en la mañana -50%',
  }],
  ['Deep Architect Sheva: Nongkrong', {
    en: "Sheva's Deep Architect: Hanging out drains -1 Energy instead of recovering",
    'en-slang': "Sheva's Deep Architect: Hanging out drains -1 Energy instead of healing",
    zh: 'Sheva 深度架构师：外出聚会反而消耗 -1 体力而非恢复',
    ja: 'シェヴァの深層設計：遊びは回復ではなく体力を -1 消耗する',
    'es-MX': 'Arquitecto Profundo (Sheva): Salir con amigos gasta -1 Pila en vez de recuperar',
  }],
  ['Deep Architect Sheva: Tidur lelap', {
    en: "Sheva's Deep Architect: Oversleeping restores +3 Joy",
    'en-slang': "Sheva's Deep Architect: Oversleeping heals +3 Vibe",
    zh: 'Sheva 深度架构师：睡懒觉额外恢复 +3 愉悦',
    ja: 'シェヴァの深層設計：寝過ごしでメンタル +3 回復',
    'es-MX': 'Arquitecto Profundo (Sheva): Dormir de más recupera +3 Ánimo',
  }],
  ['Spaced Out Mahika:', {
    en: "Mahika's Spaced Out: Extreme biological fatigue prevents rest from recovering anything.",
    'en-slang': "Mahika's Spaced Out: Extreme burnout blocks all rest recovery.",
    zh: 'Mahika 放空状态：极端生理疲劳导致休息无法恢复任何数值。',
    ja: 'マヒカの意識混濁：極度の生理的疲労により、休憩で何も回復しない。',
    'es-MX': 'Desconexión de Mahika: La fatiga extrema impide que el descanso recupere algo.',
  }],
  ['Hydroxide Flocculation:', {
    en: 'Hydroxide Flocculation: Rest recovery 2x and -3 extra Stress',
    'en-slang': 'Hydroxide Flocculation: Rest recovery 2x and -3 extra Stress',
    zh: '氢氧化物絮凝：休息恢复翻倍 2x 且额外降低 -3 压力',
    ja: '水酸化物凝集：休憩回復 2 倍＆さらにストレス -3',
    'es-MX': 'Floculación de Hidróxido: Recuperación de descanso x2 y -3 Estrés extra',
  }],
  ['Organisasi Tuntas:', {
    en: 'Organization Completed: Joy +2, Stress -2',
    'en-slang': 'Org Quest Cleared: Vibe +2, Panic -2',
    zh: '社团任务完成：愉悦 +2，压力 -2',
    ja: 'サークル課題完了：メンタル +2、ストレス -2',
    'es-MX': 'Organización Completada: Ánimo +2, Estrés -2',
  }],
  ['Gagal/Mundur Lomba:', {
    en: 'Competition Dropped: +1 Stress for 2 cycles (8 phases), zero GPA penalty',
    'en-slang': 'Competition Dropped: +1 Panic for 2 cycles (8 phases), zero GPA hit',
    zh: '放弃竞赛：持续 2 天（8 回合）压力 +1，无绩点惩罚',
    ja: '大会辞退：2サイクル（8フェーズ）ストレス +1、GPAペナルティなし',
    'es-MX': 'Competencia Abandonada: +1 Estrés por 2 ciclos (8 fases), sin penalización al promedio',
  }],
  ['Tugas opsional dibatalkan tanpa penalti IPK', {
    en: 'Optional task dropped without GPA penalty',
    'en-slang': 'Side quest dropped with zero GPA penalty',
    zh: '已放弃可选任务（无绩点惩罚）',
    ja: '任意課題を辞退（GPAペナルティなし）',
    'es-MX': 'Tarea opcional cancelada sin penalización al promedio',
  }],
  ['Bebas Penalti Absen:', {
    en: 'No Absence Penalty: Skipped lectures are not counted as absences',
    'en-slang': 'Zero Absence Penalty: Skipped classes do not count as absences',
    zh: '免除缺勤惩罚：跳过期间的课程不计入缺勤',
    ja: '欠席ペナルティ免除：スキップ中の講義は欠席扱いになりません',
    'es-MX': 'Sin Penalización por Faltas: Las clases saltadas no cuentan como inasistencias',
  }],
  ['[Sloth]: Pemulihan Energi & Joy 2x lipat.', {
    en: '[Sloth]: Rest Energy & Joy recovery doubled (2x).',
    'en-slang': '[Sloth]: Chill Stamina & Vibe recovery doubled (2x).',
    zh: '【Sloth】：休息恢复的体力与愉悦翻倍（2x）。',
    ja: '【Sloth】：休憩による体力・メンタル回復量が2倍。',
    'es-MX': '[Sloth]: Recuperación de Pilas y Ánimo al descansar duplicada (2x).',
  }],
  ['[Pride]: Topeng Kesombongan memicu istirahat negatif.', {
    en: '[Pride]: Pride Mask forces a negative Rest outcome.',
    'en-slang': '[Pride]: Pride Mask tanks your Rest into a bad outcome.',
    zh: '【Pride】：傲慢面具强制将本次休息转为负面结果。',
    ja: '【Pride】：傲慢の仮面によりネガティブな休憩結果が発生。',
    'es-MX': '[Pride]: La Máscara Pride fuerza un descanso negativo.',
  }],
];

const MBTI_AFFINITY_TRANSLATIONS: Array<[string, Record<Exclude<ActionLogLocale, 'id'>, string>]> = [
  ['Afinitas Ekstrovert: -1 Stres', {
    en: 'Extravert Affinity: -1 Stress',
    'en-slang': 'Extrovert Boost: -1 Panic',
    zh: '外向共鸣：-1 压力',
    ja: '外向アフィニティ：ストレス -1',
    'es-MX': 'Afinidad Extrovertida: -1 Estrés',
  }],
  ['Afinitas Introvert: +1 Joy', {
    en: 'Introvert Affinity: +1 Joy',
    'en-slang': 'Introvert Boost: +1 Vibe',
    zh: '内向共鸣：+1 愉悦',
    ja: '内向アフィニティ：メンタル +1',
    'es-MX': 'Afinidad Introvertida: +1 Ánimo',
  }],
  ['Kepuasan Terjadwal: +1 Joy', {
    en: 'Scheduled Satisfaction: +1 Joy',
    'en-slang': 'Early-Bird Bliss: +1 Vibe',
    zh: '计划达成感：+1 愉悦',
    ja: '計画達成の満足感：メンタル +1',
    'es-MX': 'Satisfacción Planificada: +1 Ánimo',
  }],
  ['Lega Setelah Kepepet: -1 Stres', {
    en: 'Clutch Relief: -1 Stress',
    'en-slang': 'Deadline Clutch Relief: -1 Panic',
    zh: '极限冲刺释然：-1 压力',
    ja: '土壇場クリアの安堵：ストレス -1',
    'es-MX': 'Alivio al Límite: -1 Estrés',
  }],
];

export function formatActionLogEffectImpl(
  eff: string,
  locale: ActionLogLocale,
  ctx: I18nActionLogCtx
): string {
  if (locale === 'id') return eff;
  for (const [needle, table] of MBTI_AFFINITY_TRANSLATIONS) {
    if (eff.includes(needle)) return pick(locale, table);
  }
  for (const [needle, table] of REST_EFFECT_TRANSLATIONS) {
    if (eff.includes(needle)) return pick(locale, table);
  }
  const mudikEff = eff.match(/^Lompatan Mudik:\s*Langsung ke Hari\s*(\d+)\s*\(([^)]+)\)/i);
  if (mudikEff) {
    const [, day, ph] = mudikEff;
    const locPhase = ctx.t(`phases.${ph}`, undefined, locale);
    return pick(locale, {
      en: `Homecoming Jump: Advanced directly to Day ${day} (${locPhase})`,
      'en-slang': `Homecoming Skip: Jumped straight to Day ${day} (${locPhase})`,
      zh: `返乡跳跃：直接前往第 ${day} 天（${locPhase}）`,
      ja: `帰省スキップ：${day}日目（${locPhase}）へ直接移動`,
      'es-MX': `Salto a Casa: Avance directo al Día ${day} (${locPhase})`,
    });
  }
  const resEff = eff.match(/^Penelitian Tuntas:\s*\+(\d+)\s*Pemahaman\s*&\s*\+(\d+)\s*Progres\s*disebar\s*ke\s*(\d+)/i);
  if (resEff) {
    const [, u, p, cnt] = resEff;
    return pick(locale, {
      en: `Research Completed: +${u} Understanding & +${p} Progress distributed across ${cnt} active tasks`,
      'en-slang': `Research Cleared: +${u} Brain Juice & +${p} Progress splashed across ${cnt} active quests`,
      zh: `科研任务完成：+${u} 理解度与 +${p} 进度已分配至 ${cnt} 项必修任务`,
      ja: `研究完了：理解度 +${u} ＆ 進捗 +${p} を ${cnt} 件の必修課題へ配分`,
      'es-MX': `Investigación Completada: +${u} Entendimiento y +${p} Avance repartidos en ${cnt} tareas activas`,
    });
  }
  const resFallbackEff = eff.match(/^Penelitian Tuntas \(Fallback\):\s*\+(\d+)\s*Pemahaman pada\s*(.+)$/i);
  if (resFallbackEff) {
    const [, u, rawC] = resFallbackEff;
    const course = ctx.tCourse(rawC.trim(), locale);
    return pick(locale, {
      en: `Research Completed (Fallback): +${u} Understanding added to ${course}`,
      'en-slang': `Research Cleared (Fallback): +${u} Brain Juice added to ${course}`,
      zh: `科研完成（保底）：向 ${course} 补充 +${u} 理解度`,
      ja: `研究完了（代替報酬）：${course} の理解度 +${u}`,
      'es-MX': `Investigación Completada (Respaldo): +${u} Entendimiento en ${course}`,
    });
  }
  const compEff = eff.match(/^Perlombaan Tingkat\s+(.+?)\s+Tuntas:\s*Bonus IPK\s*\+([\d.]+)/i);
  if (compEff) {
    const [, tier, boost] = compEff;
    return pick(locale, {
      en: `${tier} Competition Cleared: GPA Bonus +${boost}`,
      'en-slang': `${tier} Bracket Cleared: GPA Boost +${boost}`,
      zh: `${tier} 竞赛晋级：绩点加成 +${boost}`,
      ja: `${tier} 大会突破：GPAボーナス +${boost}`,
      'es-MX': `Competencia ${tier} Superada: Bono de Promedio +${boost}`,
    });
  }

  if (eff.includes('Hadir terverifikasi') || eff.includes('Absensi kuliah aman')) {
    return pick(locale, {
      en: 'Attendance verified (No absence recorded)',
      'en-slang': 'Attendance verified (Class standing safe)',
      zh: '出勤已验证 (课程出勤记录安全)',
      ja: '出席確認完了 (講義出席記録良好)',
      'es-MX': 'Asistencia verificada (Expediente de asistencia seguro)',
    });
  }
  if (eff.includes('Diskon Ivy Lee: Hemat 1 Energi & +6 Progres')) {
    return pick(locale, {
      en: 'Ivy Lee Discount: -1 Energy cost & +6 Progress',
      'en-slang': 'Ivy Lee Perk: -1 Stamina cost & +6 Grind',
      zh: '艾维·利折扣：体力消耗 -1 且进度 +6',
      ja: 'アイビー・リー割引：体力消費 -1 & 進捗 +6',
      'es-MX': 'Descuento Ivy Lee: -1 Pilas y +6 Avance',
    });
  }
  if (eff.includes('Diskon Ivy Lee: Hemat 1 Energi')) {
    return pick(locale, {
      en: 'Ivy Lee Discount: Saved 1 Energy',
      'en-slang': 'Ivy Lee Perk: Saved 1 Stamina',
      zh: '艾维·利折扣：节省 1 体力',
      ja: 'アイビー・リー割引：体力 1 節約',
      'es-MX': 'Descuento Ivy Lee: 1 Pilas ahorrada',
    });
  }
  if (eff.includes('Diskon Ivy Lee')) {
    return pick(locale, {
      en: 'Ivy Lee Discount: Energy cost cut by 50%',
      'en-slang': 'Ivy Lee Perk: Stamina cost halved',
      zh: '艾维·利折扣：体力消耗减半',
      ja: 'アイビー・リー割引：体力消費 50% カット',
      'es-MX': 'Descuento Ivy Lee: Costo de Energía a la mitad',
    });
  }
  if (eff.includes('Proyek sampingan agak molor')) {
    return pick(locale, {
      en: 'Pragmatic Hustler: Side hustle ran late (-1 Joy)',
      'en-slang': 'Pragmatic Hustler: Side hustle dragged (-1 Vibe)',
      zh: '务实副业：副业小幅延误（-1 愉悦）',
      ja: '現実的な副業家：副業が長引いた（-1 メンタル）',
      'es-MX': 'Chamba pragmática: El proyecto se atrasó (-1 Ánimo)',
    });
  }
  if (eff.includes('Peringatan Absensi') || eff.includes('Bolos ke-')) {
    return pick(locale, {
      en: 'Attendance Warning: Absence recorded',
      'en-slang': 'Absence Warning: Skip count increased',
      zh: '缺勤警告：缺席次数累积中',
      ja: '出席警告：欠席回数が加算されました',
      'es-MX': 'Alerta de Asistencia: Falta acumulada',
    });
  }
  if (eff.includes('Bonus Celyn')) {
    return pick(locale, {
      en: "Celyn's Perk: +5 Extra Comprehension",
      'en-slang': "Celyn's Perk: +5 Extra Brain Juice",
      zh: 'Celyn 天赋加成：理解度额外 +5',
      ja: 'Celyn 特典：理解度 +5 追加',
      'es-MX': 'Ventaja de Celyn: +5 Comprensión extra',
    });
  }
  if (eff.includes('Darurat Medis: Mahika kolaps')) {
    return pick(locale, {
      en: 'Medical Emergency: Mahika collapsed (Code Blue), forced class absence',
      'en-slang': 'Medical Emergency: Code Blue collapse, forced skip',
      zh: '医疗急救：Mahika 崩溃（Code Blue），被迫旷课',
      ja: '緊急事態：Code Blue で倒れ、講義を強制欠席',
      'es-MX': 'Emergencia Médica: Colapso Code Blue, falta forzada',
    });
  }
  if (eff.includes('Tidur Cukup:')) {
    return pick(locale, {
      en: 'Adequate Sleep: Energy restored, Stress relieved',
      'en-slang': 'Good Sleep: Stamina topped off, Panic cooled down',
      zh: '充足睡眠：体力恢复，压力缓解',
      ja: '十分な睡眠：体力回復＆ストレス軽減',
      'es-MX': 'Sueño Suficiente: Energía restaurada y Estrés aliviado',
    });
  }
  if (eff.includes('Beasiswa Terdaftar:')) {
    return pick(locale, {
      en: 'Scholarship Applicant: Stress reduced -1 at day transition',
      'en-slang': 'Scholarship Pending: Panic drops -1 overnight',
      zh: '奖学金在审：日夜交替时压力减少 -1',
      ja: '奨学金申請中：日付変更時にストレス -1',
      'es-MX': 'Beca Registrada: Estrés reducido -1 en cambio de día',
    });
  }
  if (eff.includes('Perpanjangan Tenggat:')) {
    const n = eff.match(/\+(\d+)\s*Babak/)?.[1] ?? '4';
    return pick(locale, {
      en: `⏳ Deadline Extended: +${n} Phases`,
      'en-slang': `⏳ Deadline Extended: +${n} Phases`,
      zh: `⏳ 截止期延长：+${n} 阶段`,
      ja: `⏳ 締切延長：+${n} フェーズ`,
      'es-MX': `⏳ Prórroga de Plazo: +${n} Fases`,
    });
  }
  if (eff.includes('Penguasaan Matkul >= 50%')) {
    return pick(locale, {
      en: '📚 Course Mastery >= 50%: +3 Understanding & +1 Joy',
      'en-slang': '📚 Subject Juice >= 50%: +3 Brain Juice & +1 Vibe',
      zh: '📚 课程理解 >= 50%：+3 理解度与 +1 愉悦',
      ja: '📚 科目理解 >= 50%：理解度 +3 ＆ メンタル +1',
      'es-MX': '📚 Dominio >= 50%: +3 Entendimiento y +1 Ánimo',
    });
  }
  if (eff.includes('Adaptasi Sukses!')) {
    return pick(locale, {
      en: '🎲 Swift Adaptation Success! (+8 Mastery, +6 Progress, -2 Energy)',
      'en-slang': '🎲 Clutch Adaptation Win! (+8 Juice, +6 Progress, -2 Stamina)',
      zh: '🎲 快速适应成功！（+8 理解度，+6 进度，-2 体力）',
      ja: '🎲 迅速適応成功！（理解度 +8、進捗 +6、体力 -2）',
      'es-MX': '🎲 ¡Adaptación Exitosa! (+8 Entendimiento, +6 Avance, -2 Pilas)',
    });
  }
  if (eff.includes('Adaptasi Terhambat')) {
    return pick(locale, {
      en: '🎲 Adaptation Setback (-3 Mastery, -4 Progress, +3 Stress)',
      'en-slang': '🎲 Adaptation Scuffed (-3 Juice, -4 Progress, +3 Panic)',
      zh: '🎲 适应受挫（-3 理解度，-4 进度，+3 压力）',
      ja: '🎲 適応に苦戦（理解度 -3、進捗 -4、ストレス +3）',
      'es-MX': '🎲 Adaptación Complicada (-3 Entendimiento, -4 Avance, +3 Estrés)',
    });
  }
  if (eff.includes('Beban Mental Terkendali')) {
    return pick(locale, {
      en: 'Mental Burden Under Control: No overnight stress spike',
      'en-slang': 'Headache Under Control: No overnight panic spike',
      zh: '心理负荷可控：夜间未触发额外压力',
      ja: '頭脳負担は安定：夜間のストレス増加なし',
      'es-MX': 'Carga Mental Controlada: Sin subida nocturna de estrés',
    });
  }
  if (eff.includes('Beban Mental Berat') || eff.includes('Overload (')) {
    return pick(locale, {
      en: 'Heavy Mental Burden: Extra overnight Stress added',
      'en-slang': 'Heavy Headache: Extra overnight Panic added',
      zh: '沉重心理负荷：夜间触发额外压力',
      ja: '重い頭脳負担：夜間に追加ストレス発生',
      'es-MX': 'Carga Mental Pesada: Estrés nocturno adicional',
    });
  }
  if (eff.includes('Sleep Debt:')) {
    return pick(locale, {
      en: 'Sleep Debt: Stayed up 3 nights straight! Overslept and skipped Morning phase.',
      'en-slang': 'Sleep Debt: 3 all-nighters in a row! Overslept Morning phase.',
      zh: '睡眠债：连续熬夜 3 晚！睡过头跳过早晨阶段。',
      ja: '睡眠負債：3夜連続の徹夜で朝フェーズをスキップ！',
      'es-MX': 'Deuda de Sueño: ¡3 desveladas seguidas! Perdiste la fase de Mañana.',
    });
  }
  const fallacyEff = eff.match(/Kesesatan Logika menyusup ke Catatan:\s*(.+)$/i);
  if (fallacyEff) {
    const fName = fallacyEff[1].trim();
    return pick(locale, {
      en: `Logical Fallacy slipped into your Deck: ${fName}`,
      'en-slang': `Fallacy card snuck into Deck: ${fName}`,
      zh: `逻辑谬误混入牌库：${fName}`,
      ja: `誤謬カードがデッキに混入：${fName}`,
      'es-MX': `Falacia infiltrada en tu mazo: ${fName}`,
    });
  }
  const condEff = eff.match(/^\+\s*Kondisi:\s*(.+?)\s*\((\d+)\s*babak\)$/i);
  if (condEff) {
    const cName = condEff[1].trim();
    const turns = condEff[2];
    const phaseWord = ctx.t('common.phase', undefined, locale);
    return pick(locale, {
      en: `+ Condition: ${cName} (${turns} ${phaseWord})`,
      'en-slang': `+ Status: ${cName} (${turns} ${phaseWord})`,
      zh: `+ 状态：${cName}（${turns} ${phaseWord}）`,
      ja: `+ ステータス効果：${cName}（${turns} ${phaseWord}）`,
      'es-MX': `+ Condición: ${cName} (${turns} ${phaseWord})`,
    });
  }
  if (eff.includes('Task Freeze')) {
    return pick(locale, {
      en: 'Task Freeze: Joy recovery from Rest set to 75% (min +2) while Joy is low',
      'en-slang': 'Task Freeze: Vibes recovery from Rest nerfed to 75% (min +2)',
      zh: '任务僵局：愉悦较低时，休息恢复愉悦降至 75%（最少 +2）',
      ja: 'タスク・フリーズ：メンタル低迷時は休憩の回復が 75%（最低 +2）',
      'es-MX': 'Bloqueo de Tareas: Recuperación de Ánimo al 75% (mín. +2)',
    });
  }
  if (eff.includes('Straw Man:')) {
    return pick(locale, {
      en: '⚠️ Straw Man: All Understanding gains reduced to 0',
      'en-slang': '⚠️ Straw Man: Brain Juice gain zeroed out',
      zh: '⚠️ Straw Man：所有理解度获取降为 0',
      ja: '⚠️ Straw Man：すべての理解度獲得が 0 に減少',
      'es-MX': '⚠️ Straw Man: Toda Comprensión reducida a 0',
    });
  }
  if (eff.includes('Survivorship Bias:')) {
    return pick(locale, {
      en: '⚠️ Survivorship Bias: Task Progress gain cut by 50%',
      'en-slang': '⚠️ Survivorship Bias: Progress gain halved',
      zh: '⚠️ Survivorship Bias：任务进度获取减半',
      ja: '⚠️ Survivorship Bias：課題進捗の獲得が 50% 減少',
      'es-MX': '⚠️ Survivorship Bias: Progreso de tarea reducido 50%',
    });
  }
  if (eff.includes('Ad Hominem:')) {
    return pick(locale, {
      en: '⚠️ Ad Hominem: Stress gain increased by +2',
      'en-slang': '⚠️ Ad Hominem: Panic spike +2',
      zh: '⚠️ Ad Hominem：压力增加量 +2',
      ja: '⚠️ Ad Hominem：ストレス増加 +2',
      'es-MX': '⚠️ Ad Hominem: Subida de Estrés +2',
    });
  }
  if (eff.includes('Appeal to Authority:')) {
    return pick(locale, {
      en: '⚠️ Appeal to Authority: Card Energy cost increased by +2⚡',
      'en-slang': '⚠️ Appeal to Authority: Stamina cost +2⚡',
      zh: '⚠️ Appeal to Authority：卡牌体力消耗 +2⚡',
      ja: '⚠️ Appeal to Authority：カードの消費体力 +2⚡',
      'es-MX': '⚠️ Appeal to Authority: Costo de Energía +2⚡',
    });
  }
  if (eff.includes('False Dilemma:')) {
    return pick(locale, {
      en: '⚠️ False Dilemma: Joy dropped by -2',
      'en-slang': '⚠️ False Dilemma: Vibes tanked -2',
      zh: '⚠️ False Dilemma：愉悦下降 -2',
      ja: '⚠️ False Dilemma：メンタル -2 低下',
      'es-MX': '⚠️ False Dilemma: Alegría cayó -2',
    });
  }
  if (eff.includes('Tugas Rampung:')) {
    const tName = eff.replace(/^🎉\s*Tugas Rampung:\s*/i, '').replace(/\s*mencapai target 100%!$/i, '').trim();
    const locName = findLocalizedTaskName(tName, locale, ctx);
    return pick(locale, {
      en: `🎉 Assignment Ready: ${locName} reached 100%!`,
      'en-slang': `🎉 Task Ready: ${locName} hit 100%!`,
      zh: `🎉 任务完成：${locName} 已达 100%！`,
      ja: `🎉 課題達成：${locName} が 100% に到達！`,
      'es-MX': `🎉 Tarea Lista: ¡${locName} llegó al 100%!`,
    });
  }
  if (eff.includes('Adrenaline Rush:')) {
    return pick(locale, {
      en: 'Adrenaline Rush: 2x task progress at Night',
      'en-slang': 'Adrenaline Rush: 2x Night progress',
      zh: '肾上腺素飙升：夜晚阶段进度翻倍',
      ja: 'アドレナリン・ラッシュ：夜フェーズの進捗 2 倍',
      'es-MX': 'Subidón de Adrenalina: Progreso x2 en la Noche',
    });
  }
  if (eff.includes('Calm Noon:')) {
    return pick(locale, {
      en: 'Calm Noon: +4 bonus Progress to 2 random tasks at Night',
      'en-slang': 'Calm Noon: +4 Progress splash onto 2 random tasks at Night',
      zh: '宁静午后：夜晚阶段为 2 个随机任务 +4 进度',
      ja: '穏やかな午後：夜フェーズにランダムな課題 2 つへ進捗 +4',
      'es-MX': 'Tarde Tranquila: +4 Progreso a 2 tareas al azar en la Noche',
    });
  }
  if (eff.includes('Flow State:')) {
    return pick(locale, {
      en: 'Flow State: Stress increase negated',
      'en-slang': 'Flow State: Panic spike negated',
      zh: 'Flow State：压力上升已抵消',
      ja: 'フロー状態：ストレス上昇を無効化',
      'es-MX': 'Estado de Flujo: Subida de Estrés anulada',
    });
  }
  if (eff.includes('Pre-Mortem:')) {
    return pick(locale, {
      en: 'Pre-Mortem: Stress capped safely at 9',
      'en-slang': 'Pre-Mortem: Panic capped safely at 9',
      zh: 'Pre-Mortem：压力安全锁定在 9',
      ja: 'Pre-Mortem：ストレスを安全圏の 9 に抑制',
      'es-MX': 'Pre-Mortem: Estrés limitado de forma segura en 9',
    });
  }
  const diceMatch = eff.match(/^Dadu #(\d+):\s*(.+)$/i);
  if (diceMatch) {
    const [, num, rest] = diceMatch;
    return pick(locale, {
      en: `Dice #${num}: ${rest}`,
      'en-slang': `Roll #${num}: ${rest}`,
      zh: `骰子 #${num}：${rest}`,
      ja: `ダイス #${num}：${rest}`,
      'es-MX': `Dado #${num}: ${rest}`,
    });
  }

  if (eff.includes('Mindfulness: Efisiensi tugas Besar/Tugas Akhir -20%')) {
    return pick(locale, {
      en: '🧘 Mindfulness: Large/Thesis task progress -20%',
      'en-slang': '🧘 Mindfulness: Big/Thesis task progress -20%',
      zh: '🧘 正念：大型/毕业任务进度 -20%',
      ja: '🧘 マインドフルネス：大/卒論課題の進捗 -20%',
      'es-MX': '🧘 Mindfulness: Avance en tareas Grandes/Tesis -20%',
    });
  }
  if (eff.includes('Mindfulness: Stres berlebih')) {
    return pick(locale, {
      en: '🧘 Mindfulness: Excess stress (>+3) converted into Energy & Joy!',
      'en-slang': '🧘 Mindfulness: Excess panic (>+3) converted into Stamina & Vibe!',
      zh: '🧘 正念：超出 +3 的压力已转化为体力与愉悦！',
      ja: '🧘 マインドフルネス：+3 超過分のストレスを体力とメンタルに変換！',
      'es-MX': '🧘 Mindfulness: ¡Estrés excedente (>+3) convertido en Pilas y Ánimo!',
    });
  }
  if (eff.includes('Friendly Companion: Perolehan Pemahaman -30%') || eff.includes('Friendly Companion: Pemahaman kuliah -30%')) {
    return pick(locale, {
      en: '🤖 Friendly Companion: Understanding gain -30%',
      'en-slang': '🤖 Friendly Companion: Brain Juice gain -30%',
      zh: '🤖 友善伙伴：理解度获取 -30%',
      ja: '🤖 フレンドリー・コンパニオン：理解度獲得 -30%',
      'es-MX': '🤖 Compañero Amigable: Entendimiento obtenido -30%',
    });
  }
  if (eff.includes('Resilient Builder: Mengumpulkan tugas memulihkan +1 Energi')) {
    return pick(locale, {
      en: '⚡ Resilient Builder: Task turn-in restores +1 Energy',
      'en-slang': '⚡ Resilient Builder: Turn-in restores +1 Stamina',
      zh: '⚡ 坚韧建造者：提交任务恢复 +1 体力',
      ja: '⚡ レジリエント・ビルダー：課題提出で体力 +1 回復',
      'es-MX': '⚡ Constructora Resiliente: Entregar tarea recupera +1 Pilas',
    });
  }
  if (eff.includes('Resilient Builder: Meja < 2 tugas')) {
    return pick(locale, {
      en: '📐 Resilient Builder: < 2 desk tasks (+2 Energy Cost)',
      'en-slang': '📐 Resilient Builder: < 2 desk tasks (+2 Stamina Cost)',
      zh: '📐 坚韧建造者：桌面少于2项任务（+2 体力消耗）',
      ja: '📐 レジリエント・ビルダー：机の課題2未満（+2 体力コスト）',
      'es-MX': '📐 Constructora Resiliente: < 2 tareas en mesa (+2 Costo Pilas)',
    });
  }
  const easyCheckpointEff = eff.match(/Asistensi tahap\s+(\d+)%\s+selesai/i);
  if (easyCheckpointEff) {
    const pct = easyCheckpointEff[1];
    return pick(locale, {
      en: `📐 Resilient Builder: ${pct}% checkpoint reached (Auto-ACC next phase)`,
      'en-slang': `📐 Resilient Builder: ${pct}% checkpoint hit (Auto-ACC next phase)`,
      zh: `📐 坚韧建造者：${pct}% 节点达成（下阶段自动通过）`,
      ja: `📐 レジリエント・ビルダー：${pct}% チェックポイント到達（次フェーズ自動承認）`,
      'es-MX': `📐 Constructora Resiliente: Punto ${pct}% listo (Auto-ACC siguiente fase)`,
    });
  }
  const easyUncollectedEff = eff.match(/Resilient Builder:\s*\+(\d+)\s*Progres dari tugas aktif/i);
  if (easyUncollectedEff) {
    const amt = easyUncollectedEff[1];
    return pick(locale, {
      en: `📐 Resilient Builder: +${amt} Progress from uncollected active tasks`,
      'en-slang': `📐 Resilient Builder: +${amt} Progress from pending active tasks`,
      zh: `📐 坚韧建造者：未提交进行中任务提供 +${amt} 进度`,
      ja: `📐 レジリエント・ビルダー：未提出課題から +${amt} 進捗`,
      'es-MX': `📐 Constructora Resiliente: +${amt} Avance por tareas pendientes`,
    });
  }

  if (eff.includes('[Seruni Pasca-Konser]')) {
    return pick(locale, {
      en: '🎵 Post-Concert Fatigue: Rest Energy recovery capped at +1',
      'en-slang': '🎵 Post-Concert Drain: Rest Stamina heal capped at +1',
      zh: '🎵 演奏后疲惫：休息体力回复上限锁为 +1',
      ja: '🎵 演奏後の疲労：休憩体力回復の上限 +1',
      'es-MX': '🎵 Fatiga Post-Concierto: Energía al descansar topada en +1',
    });
  }
  if (eff.includes('Ledakan Partitur')) {
    return pick(locale, {
      en: '🎼 Score Explosion Unleashed! All 7 notes resonated simultaneously.',
      'en-slang': '🎼 Symphony Dropped! All 7 notes blasted at once.',
      zh: '🎼 乐谱爆发已触发！7 枚音符同时产生共鸣效果。',
      ja: '🎼 演奏バースト発動！7つの音符が同時に共鳴しました。',
      'es-MX': '🎼 ¡Explosión de Partitura detonada! Las 7 notas resonaron a la vez.',
    });
  }
  if (eff.includes('Dispensasi Kuliah Aktif') || eff.includes('Dispensasi Partitur 7/7')) {
    return pick(locale, {
      en: '🎼 Lecture Dispensation (7/7 Score): Free class (0 Energy, 0 Stress) & 7/7 score preserved!',
      'en-slang': '🎼 VIP Class Pass (7/7 Score): 0 Stamina, 0 Panic & 7/7 score kept ready!',
      zh: '🎼 免费演出公假（7/7 乐谱）：零消耗出勤且 7/7 乐谱依然就绪！',
      ja: '🎼 楽譜 7/7 特典：無料で講義出席＆7/7 楽譜そのまま温存！',
      'es-MX': '🎼 Dispensa 7/7: ¡Clase gratis (0 Pilas, 0 Estrés) y tu partitura sigue intacta!',
    });
  }
  const novaEffectMatch = eff.match(/Nada Baru\s*\((\w+)\):\s*\+1⚡\s*&\s*\+1 Joy/i);
  if (novaEffectMatch) {
    const note = novaEffectMatch[1];
    return pick(locale, {
      en: `🎵 New Unique Note (${note}): +1⚡ & +1 Joy (Score)`,
      'en-slang': `🎵 Fresh Unique Note (${note}): +1⚡ & +1 Vibe (Staff)`,
      zh: `🎵 首次奏响新音符 (${note})：+1⚡ & +1 愉悦（乐谱）`,
      ja: `🎵 楽譜初音符ボーナス (${note})：体力 +1 & やる気 +1`,
      'es-MX': `🎵 Nueva Nota Única (${note}): +1⚡ y +1 Ánimo (Partitura)`,
    });
  }
  if (eff.includes('Nada Hangus:')) {
    return pick(locale, {
      en: '🔥 Burned Notes: 4 score notes lost from skipping 7/7 performance',
      'en-slang': '🔥 Scorched Notes: 4 staff notes burned from skipping encore',
      zh: '🔥 音符烧毁：未演奏 7/7 导致 4 个音符损毁',
      ja: '🔥 音符焼損：7/7 演奏見送りにより 4 個焼失',
      'es-MX': '🔥 Notas Quemadas: Se perdieron 4 notas por saltar 7/7',
    });
  }
  const saraEffMatch = eff.match(/Pasif Sarasvati:\s*\+(\d+)\s*Stack\s*\(Total\s*(\d+)\s*Stack\)/i);
  if (saraEffMatch) {
    const [, add, tot] = saraEffMatch;
    return pick(locale, {
      en: `🪷 Sarasvati Passive: +${add} Stacks (Total ${tot} Stacks)`,
      'en-slang': `🪷 Sarasvati Passive: +${add} Stacks (Total ${tot} Stacks)`,
      zh: `🪷 萨拉斯瓦蒂天赋：+${add} 层（累计 ${tot} 层）`,
      ja: `🪷 サラスヴァティ強化：+${add} 層（計 ${tot} 層）`,
      'es-MX': `🪷 Pasiva Sarasvati: +${add} Cargas (Total ${tot})`,
    });
  }
  const not7AutoMatch = eff.match(/Not ke-7\s*\((\w+)\)/i);
  if (not7AutoMatch) {
    const note = not7AutoMatch[1];
    return pick(locale, {
      en: `🎵 7th Note (${note}) completed score — 7→1 Explosion triggered immediately!`,
      'en-slang': `🎵 7th Note (${note}) capped the staff — 7→1 Symphony blasted immediately!`,
      zh: `🎵 第 7 枚音符 (${note}) 填满乐谱 — 7→1 连环爆发立即触发！`,
      ja: `🎵 7音符目 (${note}) で楽譜完成 — 7→1 演奏バースト即時発動！`,
      'es-MX': `🎵 7.ª Nota (${note}) completó la partitura — ¡Explosión 7→1 instantánea!`,
    });
  }
  if (eff.includes('Pasca-Konser Lelah')) {
    return pick(locale, {
      en: '🎵 Post-Concert Fatigue (4 Phases): Hand -1 card & Rest Energy cap +1',
      'en-slang': '🎵 Post-Concert Drain (4 Phases): Hand -1 & Rest Energy cap +1',
      zh: '🎵 演奏后疲惫（4回合）：手牌 -1 张且休息回复体力上限 +1',
      ja: '🎵 演奏後の疲労（4フェーズ）：手札 -1＆休憩体力回復上限 +1',
      'es-MX': '🎵 Fatiga Post-Concierto (4 Fases): Mano -1 carta y descanso máx +1 Pilas',
    });
  }

  // Senja (CHR-14 Memoire) Action Log Effects
  if (eff.includes('Fight-Back Learned Helplessness')) {
    return pick(locale, {
      en: '⚡ Fight-Back Triggered: Next phase Energy drops to 0',
      'en-slang': '⚡ Rebelled Against Coercion: Next phase Stamina hits 0',
      zh: '⚡ 反抗无力感强制出牌：下回合精力降为 0',
      ja: '⚡ 学習性無力感への反発：次フェーズの体力が 0 に低下',
      'es-MX': '⚡ Contragolpe (Indefensión): Tus Pilas caen a 0 la próxima fase',
    });
  }
  if (eff.includes('Memori Negatif (Terkutuk 3×):') || eff.includes('Memori Negatif:')) {
    return pick(locale, {
      en: '🌑 Cursed Memory (3×): Card gained 3× multipliers then exhausted permanently',
      'en-slang': '🌑 Cursed Memory (3×): Card procced 3× then burned straight to Exhaust',
      zh: '🌑 诅咒记忆（3×）：压力 > 消耗，该牌触发 3 倍后已永久消耗',
      ja: '🌑 呪いの記憶（3×）：3倍効果発動後、即座に永久消耗',
      'es-MX': '🌑 Memoria Maldita (3×): Carta multiplicó x3 y se agotó al instante',
    });
  }
  if (eff.includes('Ruminasi Memori: Kartu yang dimainkan langsung Exhaust')) {
    return pick(locale, {
      en: '🎞️ Rumination: Played card sent permanently to Exhaust',
      'en-slang': '🎞️ Rumination Spiral: Played card burned to Exhaust',
      zh: '🎞️ 反刍期间：打出的卡牌直接永久消耗',
      ja: '🎞️ 反芻効果：使用カードが消耗札へ送られました',
      'es-MX': '🎞️ Rumiación: Carta jugada enviada a Agotadas permanentemente',
    });
  }
  const clEffMatch = eff.match(/Claustrum Ruminasi:\s*(\d+)\s*kartu di tangan langsung Exhaust(?:\s*\(([^)]+)\))?/i);
  if (clEffMatch) {
    const cnt = clEffMatch[1];
    const names = clEffMatch[2] ? ` (${clEffMatch[2]})` : '';
    return pick(locale, {
      en: `📦 Claustrum (Rumination): ${cnt} hand cards exhausted${names}`,
      'en-slang': `📦 Claustrum: ${cnt} hand cards burned to Exhaust${names}`,
      zh: `📦 幽闭空间（反刍）：手牌 ${cnt} 张直接消耗${names}`,
      ja: `📦 Claustrum（反芻）：手札 ${cnt} 枚が即座に消耗${names}`,
      'es-MX': `📦 Claustrum (Rumiación): ${cnt} cartas de la mano agotadas${names}`,
    });
  }
  if (eff.startsWith('Avoidant Ruminasi:')) {
    if (eff.includes('Tugas meja dikembalikan ke laci')) {
      const avEffLossMatch = eff.match(/-(\d+)\s*Progres/i);
      const lossAmt = avEffLossMatch?.[1] ?? '20';
      const targetPart = eff.includes('pada ') ? eff.split('pada ').slice(1).join('pada ').trim() : '';
      const suffix = targetPart ? ` (${targetPart})` : '';
      return pick(locale, {
        en: `🚪 Avoidant (Rumination): Desk unpinned, +2 Stress, & -${lossAmt} Progress${suffix}`,
        'en-slang': `🚪 Avoidant (Rumination): Desk wiped, +2 Panic, & -${lossAmt} Grind${suffix}`,
        zh: `🚪 回避（反刍）：桌面任务退回抽屉、+2 压力、-${lossAmt} 进度${suffix}`,
        ja: `🚪 Avoidant（反芻）：机上の課題解除・+2 ストレス・進捗 -${lossAmt}${suffix}`,
        'es-MX': `🚪 Avoidant (Rumiación): Tareas al cajón, +2 Estrés y -${lossAmt} Avance${suffix}`,
      });
    }
    const names = eff.replace(/^Avoidant Ruminasi:\s*Melepas\s*/i, '');
    return pick(locale, {
      en: `🚪 Avoidant (Rumination): Dropped tasks — ${names}`,
      'en-slang': `🚪 Avoidant (Rumination): Auto-dropped — ${names}`,
      zh: `🚪 回避（反刍）：自动放弃任务 — ${names}`,
      ja: `🚪 Avoidant（反芻）：課題を自動破棄 — ${names}`,
      'es-MX': `🚪 Avoidant (Rumiación): Tareas soltadas — ${names}`,
    });
  }
  if (eff.startsWith('Titled Ruminasi')) {
    return pick(locale, {
      en: eff.replace('Titled Ruminasi', '🏷️ Titled Scar'),
      'en-slang': eff.replace('Titled Ruminasi', '🏷️ Permanent Label'),
      zh: eff.replace('Titled Ruminasi', '🏷️ 永久称号烙印'),
      ja: eff.replace('Titled Ruminasi', '🏷️ 永続レッテル刻印'),
      'es-MX': eff.replace('Titled Ruminasi', '🏷️ Título Permanente'),
    });
  }
  if (eff.includes('Gelar Anak Jelek')) {
    return pick(locale, {
      en: '🏷️ Title Scar (Ugly Child): Rest Joy -1',
      'en-slang': '🏷️ Label Scar (Ugly Kid): Rest Vibe -1',
      zh: '🏷️ 称号烙印（丑孩子）：休息愉悦 -1',
      ja: '🏷️ 称号デバフ（醜い子）：休憩やる気 -1',
      'es-MX': '🏷️ Título (Niño Feo): Ánimo al descansar -1',
    });
  }
  if (eff.includes('Gelar Anak Kotor')) {
    return pick(locale, {
      en: '🏷️ Title Scar (Dirty Child): Rest Energy -1',
      'en-slang': '🏷️ Label Scar (Filthy Kid): Rest Stamina -1',
      zh: '🏷️ 称号烙印（脏孩子）：休息精力 -1',
      ja: '🏷️ 称号デバフ（汚れた子）：休憩体力 -1',
      'es-MX': '🏷️ Título (Niño Sucio): Pilas al descansar -1',
    });
  }
  const iceEffMatch = eff.match(/Iceberg:\s*Total\s*\+(\d+)\s*Flat Pemahaman & Progres\s*\((\d+)\s*kartu Exhaust\)/i);
  if (iceEffMatch) {
    const [, tot, cnt] = iceEffMatch;
    return pick(locale, {
      en: `🧊 Iceberg: +${tot} Flat Understanding & Progress (${cnt} Exhausted)`,
      'en-slang': `🧊 Iceberg: +${tot} Flat Brain Juice & Grind (${cnt} Burnt)`,
      zh: `🧊 冰山：+${tot} 固定理解与进度（共 ${cnt} 张消耗）`,
      ja: `🧊 氷山：固定 +${tot} 理解度＆進捗（消耗札 ${cnt} 枚）`,
      'es-MX': `🧊 Iceberg: +${tot} Fijo de Entendimiento y Avance (${cnt} Agotadas)`,
    });
  }

  // Karsa (CHR-15 Seven Deadly Sins & Finale) Action Log Effects
  const karsaMaskEffMatch = eff.match(/^Topeng\s+(\w+):\s*Mengenakan topeng dosa\s*\(\+1 Id\)/i);
  if (karsaMaskEffMatch) {
    const sin = karsaMaskEffMatch[1];
    return pick(locale, {
      en: `Mask ${sin}: Donned Deadly Sin mask (+1 Id)`,
      'en-slang': `Mask ${sin}: Slipped on Sin mask (+1 Id)`,
      zh: `${sin} 面具：戴上七宗罪面具（本我 +1）`,
      ja: `${sin} の仮面：大罪の仮面を装着（エス +1）`,
      'es-MX': `Máscara ${sin}: Máscara equipada (+1 Ello)`,
    });
  }
  const karsaGluttonyEffMatch = eff.match(/^Gluttony:\s*(\d+)\s*kartu dieksekusi serentak/i);
  if (karsaGluttonyEffMatch) {
    const cnt = karsaGluttonyEffMatch[1];
    return pick(locale, {
      en: `Gluttony: ${cnt} cards executed simultaneously; 2 companion cards safely returned to draw pile`,
      'en-slang': `Gluttony: ${cnt} cards fired together; 2 wingman cards shuffled safely back to draw pile`,
      zh: `Gluttony：同时触发 ${cnt} 张牌；其余 2 张安全返回抽牌堆`,
      ja: `Gluttony：${cnt} 枚のカードを同時発動；他2枚は安全に山札へ戻った`,
      'es-MX': `Gluttony: ${cnt} cartas activadas a la vez; 2 cartas compañeras volvieron seguras al mazo`,
    });
  }
  const karsaPrideSplashMatch = eff.match(/^Topeng Pride:\s*\+(\d+)\s*Progres memercik ke\s*(\d+)\s*tugas di laci/i);
  if (karsaPrideSplashMatch) {
    const [, amt, cnt] = karsaPrideSplashMatch;
    return pick(locale, {
      en: `Pride Mask: +${amt} Progress splashed to ${cnt} drawer task(s)`,
      'en-slang': `Pride Mask: +${amt} Grind splashed into ${cnt} drawer task(s)`,
      zh: `Pride 面具：向抽屉中的 ${cnt} 项任务溅射了 +${amt} 进度`,
      ja: `Pride の仮面：引き出しの課題 ${cnt} 件へ進捗 +${amt} が波及`,
      'es-MX': `Máscara Pride: +${amt} de Avance salpicó a ${cnt} tarea(s) del cajón`,
    });
  }
  if (eff.includes('Topeng Lust: Seluruh sisa Energi langsung terkuras ke 0')) {
    return pick(locale, {
      en: 'Lust Mask: All remaining Energy instantly drained to 0',
      'en-slang': 'Lust Mask: Remaining Stamina wiped straight to 0',
      zh: 'Lust 面具：剩余所有体力立即清零',
      ja: 'Lust の仮面：残存体力がすべて即座に 0 に消耗',
      'es-MX': 'Máscara Lust: Todas las Pilas restantes se agotaron a 0',
    });
  }
  const karsaGreedEffMatch = eff.match(/^Topeng Greed:\s*Energi terkunci tetap di\s*(\d+)/i);
  if (karsaGreedEffMatch) {
    const lockVal = karsaGreedEffMatch[1];
    return pick(locale, {
      en: `Greed Mask: Energy locked strictly at ${lockVal}`,
      'en-slang': `Greed Mask: Stamina welded strictly at ${lockVal}`,
      zh: `Greed 面具：体力值被严格锁定在 ${lockVal}`,
      ja: `Greed の仮面：体力が ${lockVal} に完全固定`,
      'es-MX': `Máscara Greed: Pilas bloqueadas exactamente en ${lockVal}`,
    });
  }
  const karsaBarEffMatch = eff.match(
    /^Bar Performa Finale:\s*Menampung\s*\+(\d+)\s*Progres\s*&\s*\+(\d+)\s*Pemahaman\s*\(Total:\s*(\d+)P\s*\/\s*(\d+)U\)/i
  );
  if (karsaBarEffMatch) {
    const [, gp, gu, tp, tu] = karsaBarEffMatch;
    return pick(locale, {
      en: `Finale Performance Bar: Charged +${gp} Progress & +${gu} Understanding (Total: ${tp}P / ${tu}U)`,
      'en-slang': `Finale Hype Meter: Banked +${gp} Grind & +${gu} Brain Juice (Total: ${tp}P / ${tu}U)`,
      zh: `终幕能量条：充能 +${gp} 进度 & +${gu} 理解度（累计：${tp}P / ${tu}U）`,
      ja: `フィナーレ公演バー：進捗 +${gp} ＆ 理解度 +${gu} を蓄積（合計：${tp}P / ${tu}U）`,
      'es-MX': `Barra de Finale: Cargó +${gp} Avance y +${gu} Entendimiento (Total: ${tp}P / ${tu}U)`,
    });
  }
  const karsaBurstTaskEffMatch = eff.match(
    /^🎭\s*(.+?):\s*\+(\d+)\s*Progres,\s*\+(\d+)\s*Pemahaman$/i
  );
  if (karsaBurstTaskEffMatch) {
    const [, rawTaskName, pGain, uGain] = karsaBurstTaskEffMatch;
    const locTask = findLocalizedTaskName(rawTaskName.trim(), locale, ctx);
    const pLabel = ctx.t('common.progress', undefined, locale);
    const uLabel = ctx.t('common.understanding', undefined, locale);
    return `🎭 ${locTask}: +${pGain} ${pLabel}, +${uGain} ${uLabel}`;
  }

  return eff
    .replace(/Pemahaman/g, ctx.t('common.understanding', undefined, locale))
    .replace(/Progres/g, ctx.t('common.progress', undefined, locale))
    .replace(/Energi/g, ctx.t('common.energy', undefined, locale))
    .replace(/Stres/g, ctx.t('common.stress', undefined, locale));
}
