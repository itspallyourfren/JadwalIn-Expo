// src/data/locales/dynamicConditionLocales.ts - Dynamic parameterized conditions for ConditionTray
import type { LocaleId } from '../../engine/i18n';
import { getExpertConditionText } from './expertConditionLocales';
import { getSystemConditionText } from './systemConditionLocales';
import type { ConditionText } from './conditionLocales';

export function getDynamicConditionText(
  key: string,
  locale: LocaleId,
  p: Record<string, string | number> = {}
): ConditionText | null {
  const sysText = getSystemConditionText(key, locale, p);
  if (sysText) return sysText;

  if (locale === 'id') return null;

  switch (key) {
    case 'habit_stacking_count': {
      const c = p.count;
      const cur = p.currentBonus;
      const nxt = p.nextBonus;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Habit Stacking (Chain x${c})`,
          desc: `Small habits stacked consistently! Used Habit Stacking ${c}x (+${cur} last Progress). Next use gives +${nxt} Progress!`,
        },
        'en-slang': {
          title: `Habit Stacking (Chain x${c})`,
          desc: `Stacking wins! Played Habit Stacking ${c}x (+${cur} last Progress). Next drop hits +${nxt} Progress!`,
        },
        zh: {
          title: `习惯叠加（连续 x${c}）`,
          desc: `微小习惯持续积累！已使用 Habit Stacking ${c} 次（上次 +${cur} 进度），下次直接 +${nxt} 进度！`,
        },
        ja: {
          title: `習慣の積み重ね（連鎖 x${c}）`,
          desc: `小さな習慣を継続中！Habit Stacking を ${c} 回使用（前回 +${cur} 進捗）。次回は +${nxt} 進捗！`,
        },
        'es-MX': {
          title: `Habit Stacking (Cadena x${c})`,
          desc: `¡Hábitos apilados con constancia! Usado ${c} veces (+${cur} Progreso). ¡El siguiente da +${nxt} Progreso!`,
        },
      };
      return map[locale];
    }

    case 'seinfeld_streak': {
      const s = p.streak;
      const ns = p.nextStreak;
      const nb = p.nextBonus;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Seinfeld Consistency Chain (x${s})`,
          desc: `Don't break the chain! Seinfeld Strategy is guaranteed in your hand next phase. Consecutive use (x${ns}) grants +${nb} Progress!`,
        },
        'en-slang': {
          title: `Seinfeld Streak (x${s})`,
          desc: `Don't break the streak! Seinfeld Strategy is locked in for next phase. Hitting x${ns} gives +${nb} Progress!`,
        },
        zh: {
          title: `宋飞连续链（x${s}）`,
          desc: `别断掉连胜！下回合手牌必出 Seinfeld Strategy。连续打出（x${ns}）可获 +${nb} 进度！`,
        },
        ja: {
          title: `サインフェルド連続記録（x${s}）`,
          desc: `連続記録を止めるな！次のフェーズも手札に Seinfeld Strategy が確定出現。連続使用（x${ns}）で合計 +${nb} 進捗！`,
        },
        'es-MX': {
          title: `Racha Seinfeld (x${s})`,
          desc: `¡No rompas la cadena! Seinfeld Strategy saldrá seguro la próxima fase. Al llegar a x${ns} ganas +${nb} Progreso.`,
        },
      };
      return map[locale];
    }

    case 'leitner_box_count': {
      const box = p.box;
      const nextBox = p.nextBox;
      const isBox2 = Number(nextBox) === 2;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Leitner System (Box ${box}/3)`,
          desc: `Your flashcards reached Box ${box}/3. Playing Leitner System again promotes it to Box ${nextBox} (${isBox2 ? '+16 Understanding & +1 Joy' : '+21 Understanding, +2 Joy, -1 Stress'}).`,
        },
        'en-slang': {
          title: `Leitner System (Box ${box}/3)`,
          desc: `Deck is at Box ${box}/3. Next Leitner System levels it to Box ${nextBox} (${isBox2 ? '+16 Brain Juice & +1 Vibes' : '+21 Brain Juice, +2 Vibes, -1 Panic'}).`,
        },
        zh: {
          title: `莱特纳记忆箱（第 ${box}/3 格）`,
          desc: `笔记卡已升至第 ${box}/3 格。再次打出 Leitner System 将升至第 ${nextBox} 格（${isBox2 ? '+16 理解度与 +1 愉悦' : '+21 理解度、+2 愉悦、-1 压力'}）。`,
        },
        ja: {
          title: `ライトナー・システム（ボックス ${box}/3）`,
          desc: `ノートがレベル ${box}/3 に到達。もう一度 Leitner System を使うとボックス ${nextBox} へ昇格（${isBox2 ? '理解度 +16 & メンタル +1' : '理解度 +21、メンタル +2、ストレス -1'}）。`,
        },
        'es-MX': {
          title: `Sistema Leitner (Caja ${box}/3)`,
          desc: `Tus fichas subieron a la Caja ${box}/3. Usar Leitner System otra vez sube a Caja ${nextBox} (${isBox2 ? '+16 Comprensión y +1 Alegría' : '+21 Comprensión, +2 Alegría, -1 Estrés'}).`,
        },
      };
      return map[locale];
    }

    case 'interleaving_switch_count': {
      const sw = p.switches;
      const u = p.nextBonusUnd;
      const pr = p.nextBonusProg;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Interleaving Rotation (Switches x${sw})`,
          desc: `Switched courses ${sw}x while Interleaving is active! Next switch grants +${u} Understanding and +${pr} Progress!`,
        },
        'en-slang': {
          title: `Interleaving Rotation (x${sw})`,
          desc: `Swapped subjects ${sw}x! Next swap drops +${u} Brain Juice and +${pr} Progress!`,
        },
        zh: {
          title: `交错轮换（切换 x${sw}）`,
          desc: `已切换科目 ${sw} 次！下次切换科目可获 +${u} 理解度与 +${pr} 进度！`,
        },
        ja: {
          title: `インターリービング（切替 x${sw}）`,
          desc: `科目を ${sw} 回切り替えました！次の切替で理解度 +${u}、進捗 +${pr} ボーナス！`,
        },
        'es-MX': {
          title: `Rotación Interleaving (Cambios x${sw})`,
          desc: `¡Cambiaste de materia ${sw} veces! El próximo cambio da +${u} Comprensión y +${pr} Progreso.`,
        },
      };
      return map[locale];
    }

    case 'hazard_burnout': {
      const step = p.step;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Critical Stress [Phase ${step}/3]`,
          desc: `Severe mental strain at max stress for ${step} consecutive phases. Persisting for 3 phases causes immediate collapse and drop out!`,
        },
        'en-slang': {
          title: `Critical Panic [Phase ${step}/3]`,
          desc: `Max Panic for ${step} phases straight! Hit 3 phases and you crash out & drop out!`,
        },
        zh: {
          title: `极度高压 [阶段 ${step}/3]`,
          desc: `压力已连续 ${step} 个阶段达到上限！若持续满 3 个阶段，将直接崩溃退学。请立刻休息或降压！`,
        },
        ja: {
          title: `ストレス限界 [フェーズ ${step}/3]`,
          desc: `${step} フェーズ連続でストレスが最大です。3 フェーズ続くと燃え尽き症候群で中退してしまいます。今すぐ休憩やストレス解消を！`,
        },
        'es-MX': {
          title: `Estrés Crítico [Fase ${step}/3]`,
          desc: `Llevas ${step} fases seguidas con estrés máximo. ¡Si llegas a 3 fases colapsarás y reprobarás!`,
        },
      };
      return map[locale];
    }

    case 'hazard_apathy': {
      const step = p.step;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Apathy Hazard [Phase ${step}/4]`,
          desc: `Feeling empty and unmotivated for ${step} consecutive phases. Continuing for 4 phases results in dropping out from apathy!`,
        },
        'en-slang': {
          title: `Zero Vibes Hazard [Phase ${step}/4]`,
          desc: `Zero motivation for ${step} phases straight! 4 phases = instant apathy drop out!`,
        },
        zh: {
          title: `丧失动力 [阶段 ${step}/4]`,
          desc: `已连续 ${step} 个阶段愉悦归零！若持续满 4 个阶段，将因彻底倦怠而退学。请尽快放松恢复心情！`,
        },
        ja: {
          title: `無気力警告 [フェーズ ${step}/4]`,
          desc: `${step} フェーズ連続でメンタルが 0 です。4 フェーズ続くと意欲喪失で中退になります。早めに休憩や気分転換を！`,
        },
        'es-MX': {
          title: `Riesgo de Apatía [Fase ${step}/4]`,
          desc: `Llevas ${step} fases seguidas sin motivación. ¡Si llegas a 4 fases abandonarás el semestre!`,
        },
      };
      return map[locale];
    }

    case 'mental_burden': {
      const mb = p.mentalBurden;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Heavy Mental Burden',
          desc: `Active tasks accumulation (${mb}/6): Each point over 6 cuts Progress by -10% (max -40%) and raises Energy drain.`,
        },
        'en-slang': {
          title: 'Heavy Headache',
          desc: `Active task load (${mb}/6): Every point past 6 nerfs Progress by -10% (cap -40%) and spikes Stamina drain.`,
        },
        zh: {
          title: '沉重心理负荷',
          desc: `进行中任务积压（${mb}/6）：每超出 6 点 1 分将降低 10% 进度（上限 -40%）并增加体力消耗。`,
        },
        ja: {
          title: '重い頭脳負担',
          desc: `進行中課題の蓄積（${mb}/6）：6 を 1 超えるごとに進捗 -10%（最大 -40%）＆ 体力消費増加。`,
        },
        'es-MX': {
          title: 'Carga Mental Pesada',
          desc: `Acumulación de tareas (${mb}/6): Cada punto arriba de 6 recorta -10% Avance (máx. -40%) y sube el gasto de Pilas.`,
        },
      };
      return map[locale];
    }

    case 'nirmala_morning_sluggish': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Morning Sluggishness (Nocturnal Muse)',
          desc: 'Character Passive: In Morning, hand size is reduced by 1 (2 cards) and Rest Energy recovery is halved.',
        },
        'en-slang': {
          title: 'Morning Grogginess (Night Owl)',
          desc: 'Passive: Morning hand has 1 less card (2 cards) and Chill Out Stamina heal is cut by 50%.',
        },
        zh: {
          title: '晨间倦怠（夜行缪斯）',
          desc: '角色被动：早晨阶段手牌数 -1（仅 2 张），且休息恢复的体力减半。',
        },
        ja: {
          title: '朝の気だるさ（夜型ミューズ）',
          desc: 'キャラ固有：朝フェーズは手札が 1 枚減り（2枚）、休憩の体力回復も 50% 減少する。',
        },
        'es-MX': {
          title: 'Flojera Matutina (Musa Nocturna)',
          desc: 'Pasiva: En la Mañana robas 1 carta menos (solo 2) y recuperas 50% menos Energía al descansar.',
        },
      };
      return map[locale];
    }

    case 'night_surge': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Night Surge (Nirmala)',
          desc: 'Passive: Study card Progress and Understanding gains are multiplied by 1.5x (+50%) at Night.',
        },
        'en-slang': {
          title: 'Night Surge (Nirmala)',
          desc: 'Passive: Study Progress & Brain Juice hit 1.5x (+50%) at Night!',
        },
        zh: {
          title: '夜间爆发（Nirmala）',
          desc: '被动：夜晚阶段学习卡的进度与理解度获取提升至 1.5 倍（+50%）。',
        },
        ja: {
          title: 'ナイトサージ（Nirmala）',
          desc: 'パッシブ：夜フェーズ中、学習カードの進捗と理解度獲得が 1.5 倍（+50%）になる。',
        },
        'es-MX': {
          title: 'Impulso Nocturno (Nirmala)',
          desc: 'Pasiva: El Progreso y Comprensión al estudiar se multiplican x1.5 (+50%) en la Noche.',
        },
      };
      return map[locale];
    }

    case 'bhumi_overwhelmed': {
      const left = p.left;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Overwhelmed (${left} Days Left)`,
          desc: 'Adaptive system jammed. Adapt cards locked, Energy Reserve lost (0), Stress min 4, Energy max 4, Joy max 1, and -50% Progress & Understanding.',
        },
        'en-slang': {
          title: `Overwhelmed (${left} Days Left)`,
          desc: 'System bricked! Adapt cards locked, Reserve wiped (0), Panic min 4, Stamina max 4, Vibes max 1, -50% Progress & Brain Juice.',
        },
        zh: {
          title: `过载崩溃（剩余 ${left} 天）`,
          desc: '适应系统卡死：Adapt 卡锁定，储备能量清零，压力最低 4、体力上限 4、愉悦上限 1，进度与理解度 -50%。',
        },
        ja: {
          title: `過負荷状態（残り ${left} 日）`,
          desc: '適応システム停止：Adapt カードロック、予備エネルギー 0、ストレス下限 4、体力上限 4、メンタル上限 1、進捗・理解度 -50%。',
        },
        'es-MX': {
          title: `Saturado (${left} días restantes)`,
          desc: 'Sistema trabado: Cartas Adapt bloqueadas, Reserva en 0, Estrés mín. 4, Energía máx. 4, Alegría máx. 1, -50% Progreso y Comprensión.',
        },
      };
      return map[locale];
    }

    case 'bhumi_burden_stacks': {
      const bStacks = p.bStacks;
      const riskPct = p.riskPct;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Adaptation Burden (${bStacks} Stacks)`,
          desc: `Each Adapt card adds 1–5 burden stacks. Each stack adds +0.75% Overwhelmed risk at phase start (Current risk: ${riskPct}%).`,
        },
        'en-slang': {
          title: `Adapt Load (${bStacks} Stacks)`,
          desc: `Every Adapt move adds 1–5 load stacks (+0.75% Overwhelmed risk per stack each phase. Current: ${riskPct}%).`,
        },
        zh: {
          title: `适应负荷（${bStacks} 层）`,
          desc: `每次使用 Adapt 卡增加 1–5 层负荷，每层在回合初带来 +0.75% 过载风险（当前风险：${riskPct}%）。`,
        },
        ja: {
          title: `適応負荷（${bStacks} スタック）`,
          desc: `Adapt カード使用ごとに 1〜5 スタック増加。1 スタックにつきフェーズ開始時の過負荷リスク +0.75%（現在：${riskPct}%）。`,
        },
        'es-MX': {
          title: `Carga Adaptativa (${bStacks} Cargas)`,
          desc: `Cada carta Adapt suma 1–5 cargas (+0.75% riesgo de Saturación por carga. Riesgo actual: ${riskPct}%).`,
        },
      };
      return map[locale];
    }

    case 'bhumi_energy_reserve': {
      const res = p.reserve;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Energy Reserve (${res}⚡)`,
          desc: 'Stored adaptive energy. Automatically spent to cover Energy shortfalls when playing technique cards.',
        },
        'en-slang': {
          title: `Stamina Reserve (${res}⚡)`,
          desc: 'Banked adaptive juice. Auto-covers Stamina shortages when playing cards.',
        },
        zh: {
          title: `储备能量（${res}⚡）`,
          desc: '自适应转换储存的能量。打出学习卡体力不足时将自动抵扣。',
        },
        ja: {
          title: `予備エネルギー（${res}⚡）`,
          desc: '適応変換で蓄えたエネルギー。カード使用時に体力が足りない場合、自動的に補填される。',
        },
        'es-MX': {
          title: `Reserva de Energía (${res}⚡)`,
          desc: 'Energía adaptativa guardada. Se usa automáticamente para cubrir faltantes al jugar cartas.',
        },
      };
      return map[locale];
    }

    case 'mahika_code_blue': {
      const cb = p.cbPhases;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `CODE BLUE (${cb}/8 Phases to Collapse)`,
          desc: 'Clinical emergency active! Energy and Joy locked at 1, Stress +1 per phase. 33% chance to draw Revival. Reaching 8 phases without Revival causes burnout drop out!',
        },
        'en-slang': {
          title: `CODE BLUE (${cb}/8 to Crash)`,
          desc: 'Clinical emergency! Stamina & Vibes locked at 1, Panic +1/phase. 33% Revival draw rate. 8 phases without Revival = game over!',
        },
        zh: {
          title: `CODE BLUE（${cb}/8 阶段后崩溃）`,
          desc: '临床急救警报！体力与愉悦锁定为 1，每阶段压力 +1，抽到 Revival 概率 33%。若撑过 8 阶段未打出 Revival 将退学！',
        },
        ja: {
          title: `CODE BLUE（崩壊まで ${cb}/8 フェーズ）`,
          desc: '医療緊急事態！体力とメンタルが 1 に固定、毎フェーズストレス +1。Revival 出現率 33%。8 フェーズ以内に Revival を出せないと崩壊・中退になる！',
        },
        'es-MX': {
          title: `CODE BLUE (${cb}/8 Fases al Colapso)`,
          desc: '¡Emergencia clínica! Energía y Alegría en 1, Estrés +1/fase. 33% chance de robar Revival. ¡8 fases sin Revival = colapso!',
        },
      };
      return map[locale];
    }

    case 'mahika_critical_stacks': {
      const cs = p.cStacks;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Critical Threshold (${cs}/3 Max Stress)`,
          desc: `Stress hit 10 a total of ${cs}x. Reaching 3 triggers CODE BLUE! Rest recovery is reduced by 33% per stack.`,
        },
        'en-slang': {
          title: `Critical Threshold (${cs}/3 Max Panic)`,
          desc: `Hit max Panic ${cs}x. 3x triggers CODE BLUE! Rest heal drops 33% per stack.`,
        },
        zh: {
          title: `临界阈值（满压 ${cs}/3 次）`,
          desc: `压力累计达到上限 ${cs} 次。满 3 次将直接触发 CODE BLUE！每层使休息恢复降低 33%。`,
        },
        ja: {
          title: `臨界ライン（最大ストレス ${cs}/3）`,
          desc: `ストレスが上限(10)に ${cs} 回到達。3 回に達すると CODE BLUE が発動！1 スタックごとに休憩回復が 33% 減少。`,
        },
        'es-MX': {
          title: `Umbral Crítico (${cs}/3 Estrés Máx.)`,
          desc: `El estrés llegó al máximo ${cs} veces. ¡A las 3 se activa CODE BLUE! Curación al descansar -33% por carga.`,
        },
      };
      return map[locale];
    }

    case 'mahika_istirahat_prima': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Prime Rest (+50% Recovery)',
          desc: 'Clinical recovery: While not at critical threshold, Quick Rest restores 50% more Energy and relieves Stress more effectively.',
        },
        'en-slang': {
          title: 'Prime Rest (+50% Heal)',
          desc: 'Clean recovery: While off critical stacks, Chill Out heals +50% Stamina and clears more Panic.',
        },
        zh: {
          title: '优质恢复（+50% 恢复）',
          desc: '临床恢复：未处于临界状态时，快速休息多恢复 50% 体力并更有效缓解压力。',
        },
        ja: {
          title: '最良の休息（回復 +50%）',
          desc: '臨床リカバリー：臨界状態でない限り、小休止での体力回復が +50% 増加しストレスも効率よく下がる。',
        },
        'es-MX': {
          title: 'Descanso Óptimo (+50% Curación)',
          desc: 'Recuperación clínica: Mientras no estés en umbral crítico, Descanso Rápido cura +50% Energía y baja más Estrés.',
        },
      };
      return map[locale];
    }

    case 'fallback_condition': {
      const title = p.title;
      const hint = p.hint;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: String(title),
          desc: hint ? `Active character condition: ${hint}.` : `"${title}" is currently active and affecting your study.`,
        },
        'en-slang': {
          title: String(title),
          desc: hint ? `Active status: ${hint}.` : `"${title}" is active right now.`,
        },
        zh: {
          title: String(title),
          desc: hint ? `当前角色状态：${hint}。` : `「${title}」正在生效并影响你的学习。`,
        },
        ja: {
          title: String(title),
          desc: hint ? `発動中の状態：${hint}。` : `「${title}」が発動中で、学習に影響を与えています。`,
        },
        'es-MX': {
          title: String(title),
          desc: hint ? `Condición activa: ${hint}.` : `"${title}" está activo e influye en tu estudio.`,
        },
      };
      return map[locale];
    }

    default:
      return getExpertConditionText(key, locale, p);
  }
}
