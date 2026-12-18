// src/data/locales/expertConditionLocales.ts - Expert character dynamic condition locales
import type { LocaleId } from '../../engine/i18n';
import type { ConditionText } from './conditionLocales';

export function getExpertConditionText(
  key: string,
  locale: Exclude<LocaleId, 'id'>,
  p: Record<string, string | number>
): ConditionText | null {
  switch (key) {
    case 'mahika_triage_permanent': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Clinical Triage (Desk Instinct)',
          desc: 'ER instinct: Mahika tags desk tasks in 3 tiers (Stable +15%, Priority +30%, Emergency +45% Progress). Watch the triage sticky notes!',
        },
        'en-slang': {
          title: 'Clinical Triage',
          desc: 'ER instinct: Tags desk tasks into 3 tiers (Stable +15%, Priority +30%, Emergency +45% Progress). Check the sticky notes!',
        },
        zh: {
          title: '临床分诊（书桌直觉）',
          desc: '急诊直觉：Mahika 将书桌任务分为三级（稳定 +15%、优先 +30%、紧急 +45% 进度），留意任务上的便利贴标签！',
        },
        ja: {
          title: '臨床トリアージ（学習直感）',
          desc: '救命医の直感：机の課題を 3 段階で評価（安定 +15%、優先 +30%、緊急 +45% 進捗）。課題カードの付箋をチェック！',
        },
        'es-MX': {
          title: 'Triaje Clínico',
          desc: 'Instinto médico: Clasifica tareas en 3 niveles (Estable +15%, Prioridad +30%, Emergencia +45% Progreso).',
        },
      };
      return map[locale];
    }

    case 'mahika_veni_vidi_vici': {
      const pb = p.pBonus;
      const ub = p.uBonus;
      const cc = p.completedCount;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Veni Vidi Vici (+${pb}% Progress, +${ub}% Mastery)`,
          desc: `Every submitted task grants permanent motivation: +${pb}% Progress and +${ub}% Understanding on all actions (${cc} tasks completed).`,
        },
        'en-slang': {
          title: `Veni Vidi Vici (+${pb}% Prog, +${ub}% Juice)`,
          desc: `Every turned-in task snowballs: +${pb}% Progress & +${ub}% Brain Juice permanently (${cc} done).`,
        },
        zh: {
          title: `Veni Vidi Vici（+${pb}% 进度，+${ub}% 理解度）`,
          desc: `每完成提交一份任务，永久提升全行动 +${pb}% 进度与 +${ub}% 理解度（当前已完成 ${cc} 份）。`,
        },
        ja: {
          title: `Veni Vidi Vici（進捗 +${pb}%、理解度 +${ub}%）`,
          desc: `課題を提出するたび永久強化：全行動の進捗 +${pb}%、理解度 +${ub}%（現在 ${cc} 件完了）。`,
        },
        'es-MX': {
          title: `Veni Vidi Vici (+${pb}% Prog., +${ub}% Comp.)`,
          desc: `Cada tarea entregada da impulso permanente: +${pb}% Progreso y +${ub}% Comprensión (${cc} completadas).`,
        },
      };
      return map[locale];
    }

    case 'rendra_the_emperor': {
      const sp = p.emperorSplash;
      const tu = p.totalU;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `The Emperor (+${sp} Splash Progress)`,
          desc: `Big-picture mastery: Total course understanding (${tu} pts) splashes +${sp} bonus Progress evenly across all active tasks whenever Rendra studies (multiplied by Night Court verdicts!).`,
        },
        'en-slang': {
          title: `The Emperor (+${sp} Splash Prog)`,
          desc: `Big-brain aura: Total Brain Juice (${tu}) splashes +${sp} Progress across all active tasks every study move (boosted by Night Court!).`,
        },
        zh: {
          title: `皇帝（+${sp} 扩散进度）`,
          desc: `全局掌控：全科总理解度（${tu} 点）每次学习都会额外向所有进行中任务平均扩散 +${sp} 进度（受夜间法庭倍率加成！）。`,
        },
        ja: {
          title: `ジ・エンペラー（全体進捗 +${sp}）`,
          desc: `俯瞰的カリスマ：全科目の合計理解度（${tu}pt）に応じ、学習するたび進行中の全課題へ +${sp} の進捗が均等に波及する（夜の審判倍率も適用！）。`,
        },
        'es-MX': {
          title: `El Emperador (+${sp} Progreso Grupal)`,
          desc: `Visión total: Tu comprensión global (${tu} pts) reparte +${sp} Progreso a todas tus tareas activas cada vez que estudias.`,
        },
      };
      return map[locale];
    }

    case 'rendra_the_court': {
      const lbl = p.courtLabel;
      const mult = p.mult;
      const pct = p.blessingPct;
      const comp = p.comp;
      const hint = p.hint;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Night Court: ${lbl}`,
          desc: `Multiplier: ${mult} · Blessing Chance: ${pct}%\nDeck Composition: ${comp}\n💡 Hint: ${hint}`,
        },
        'en-slang': {
          title: `Night Court: ${lbl}`,
          desc: `Mult: ${mult} · Blessing Odds: ${pct}%\nHand Mix: ${comp}\n💡 Tip: ${hint}`,
        },
        zh: {
          title: `夜间审判：${lbl}`,
          desc: `效果倍率：${mult} · 祝福概率：${pct}%\n牌桌构成：${comp}\n💡 提示：${hint}`,
        },
        ja: {
          title: `夜の審判：${lbl}`,
          desc: `効果倍率：${mult} · 恩恵確率：${pct}%\nテーブル構成：${comp}\n💡 ヒント：${hint}`,
        },
        'es-MX': {
          title: `Corte Nocturna: ${lbl}`,
          desc: `Multiplicador: ${mult} · Prob. Bendición: ${pct}%\nMesa: ${comp}\n💡 Pista: ${hint}`,
        },
      };
      return map[locale];
    }

    case 'rendra_devil_stacks': {
      const ds = p.dStacks;
      const cc = p.courtChance;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Devil's Stake (${ds} Stacks)`,
          desc: `Night wager accumulation: Every regular study card adds +1 stack (+1.5% Night Court chance). Current Night Court chance: ${cc}%.`,
        },
        'en-slang': {
          title: `Devil's Stake (${ds} Stacks)`,
          desc: `Wager stacks: Every regular card adds +1 stack (+1.5% Night Court odds). Current odds: ${cc}%.`,
        },
        zh: {
          title: `恶魔赌注（${ds} 层）`,
          desc: `夜晚筹码累积：每打出 1 张常规学习卡 +1 层（+1.5% 触发夜间法庭概率）。当前触发概率：${cc}%。`,
        },
        ja: {
          title: `デビルズ・ステーク（${ds} スタック）`,
          desc: `夜の賭け金：通常学習カード 1 枚ごとに +1 スタック（夜の審判発生率 +1.5%）。現在の発生率：${cc}%。`,
        },
        'es-MX': {
          title: `Apuesta del Diablo (${ds} Cargas)`,
          desc: `Apuesta nocturna: Cada carta normal suma +1 carga (+1.5% prob. de Corte Nocturna). Prob. actual: ${cc}%.`,
        },
      };
      return map[locale];
    }

    case 'rendra_carpe_diem': {
      const cd = p.cdLeft;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Carpe Diem (${cd} Days)`,
          desc: 'Spectacular Night Court victory! Progress and Understanding gains are multiplied and Energy overflows.',
        },
        'en-slang': {
          title: `Carpe Diem (${cd} Days)`,
          desc: 'Huge Night Court win! Progress & Brain Juice are juiced and Stamina overflows!',
        },
        zh: {
          title: `及时行乐 Carpe Diem（${cd} 天）`,
          desc: '夜间法庭大胜！进度与理解度获取倍增，精力充沛！',
        },
        ja: {
          title: `カルペ・ディエム（${cd} 日間）`,
          desc: '夜の審判で大勝利！進捗と理解度の獲得量が倍増し、体力が溢れ出す！',
        },
        'es-MX': {
          title: `Carpe Diem (${cd} Días)`,
          desc: '¡Victoria épica en la Corte Nocturna! Progreso y Comprensión multiplicados y Energía desbordante.',
        },
      };
      return map[locale];
    }

    case 'rendra_judgement': {
      const jm = p.jmLeft;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Judgement (${jm} Days)`,
          desc: 'Night Court penalty after losing the wager: Energy is capped and extra Stress penalty applies.',
        },
        'en-slang': {
          title: `Judgement (${jm} Days)`,
          desc: 'Lost the Night Court bet: Stamina capped + extra Panic penalty.',
        },
        zh: {
          title: `审判惩罚 Judgement（${jm} 天）`,
          desc: '夜间法庭赌输惩罚：体力上限受限并附带额外压力惩罚。',
        },
        ja: {
          title: `ジャッジメント（${jm} 日間）`,
          desc: '夜の審判の敗北ペナルティ：体力上限が制限され、ストレス増加ペナルティを受ける。',
        },
        'es-MX': {
          title: `Juicio (${jm} Días)`,
          desc: 'Castigo por perder la apuesta nocturna: Energía limitada y penalización de Estrés.',
        },
      };
      return map[locale];
    }

    case 'rasheed_ai_pretraining': {
      const hasAi = Boolean(p.hasAiTask);
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'AI Cognitive Research (Passive)',
          desc: hasAi
            ? 'AI assistant actively researches & models (+8~20 Understanding per phase for the Slot 2 course).'
            : 'AI assistant crawls & researches autonomously (+5~15 Understanding per phase for a random course).',
        },
        'en-slang': {
          title: 'AI Auto-Research (Passive)',
          desc: hasAi
            ? 'AI bot is grinding research (+8~20 Brain Juice/phase for Slot 2 course).'
            : 'AI bot is crawling papers (+5~15 Brain Juice/phase for a random course).',
        },
        zh: {
          title: 'AI 认知预训练（固有被动）',
          desc: hasAi
            ? 'AI 助手正在积极建模研究（每阶段为 2 号槽位课程提供 +8~20 理解度）。'
            : 'AI 助手正在自主抓取文献（每阶段为随机课程提供 +5~15 理解度）。',
        },
        ja: {
          title: 'AI 認知リサーチ（固有パッシブ）',
          desc: hasAi
            ? 'AI アシスタントが研究・モデリング中（毎フェーズ スロット2の科目に理解度 +8〜20）。'
            : 'AI アシスタントが自律クロール研究中（毎フェーズ ランダム科目に理解度 +5〜15）。',
        },
        'es-MX': {
          title: 'Investigación Cognitiva IA (Pasiva)',
          desc: hasAi
            ? 'Tu asistente IA investiga y modela (+8~20 Comprensión por fase en la materia del Slot 2).'
            : 'Tu asistente IA investiga por su cuenta (+5~15 Comprensión por fase en una materia al azar).',
        },
      };
      return map[locale];
    }

    case 'rasheed_ai_copilot': {
      const isCrash = Boolean(p.isCrash);
      const hasAi = Boolean(p.hasAiTask);
      const drift = p.driftRiskPct;
      const eb = Number(p.extraBurden ?? 0);
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: isCrash
            ? 'AI Co-Pilot (CRASHED / ERROR)'
            : hasAi
            ? `AI Co-Pilot Active (${drift}% Drift${eb > 0 ? ` · +${eb} Burden` : ''})`
            : 'AI Co-Pilot (Standby)',
          desc: isCrash
            ? 'AI logic crashed! Open the 4x4 Sudoku terminal to repair model weights (takes 2 lab study phases).'
            : hasAi
            ? `Slot 2 task runs automatically via AI (+8~15 Progress/phase). Error risk: ${drift}%. Every 25% drift adds +1 Mental Burden (${eb > 0 ? `currently +${eb}` : 'none yet'}).`
            : 'Slot 2 empty. Assign an [AI] task to the Co-Pilot Slot for automatic progress each phase.',
        },
        'en-slang': {
          title: isCrash
            ? 'AI Co-Pilot (BRICKED)'
            : hasAi
            ? `AI Co-Pilot Live (${drift}% Drift${eb > 0 ? ` · +${eb} Load` : ''})`
            : 'AI Co-Pilot (Idle)',
          desc: isCrash
            ? 'AI crashed! Open the 4x4 Sudoku terminal to patch weights (costs 2 lab phases).'
            : hasAi
            ? `Slot 2 auto-grinds (+8~15 Prog/phase). Bug risk: ${drift}%. Every 25% drift adds +1 Headache (${eb > 0 ? `+${eb} now` : 'none'}).`
            : 'Slot 2 empty. Drop an [AI] task in to auto-grind every phase.',
        },
        zh: {
          title: isCrash
            ? 'AI 副驾驶（崩溃 / ERROR）'
            : hasAi
            ? `AI 副驾驶运行中（${drift}% 漂移${eb > 0 ? ` · +${eb} 负荷` : ''}）`
            : 'AI 副驾驶（待命）',
          desc: isCrash
            ? 'AI 发生逻辑崩溃！打开 4x4 数独终端修复模型权重（耗时 2 个实验室学习阶段）。'
            : hasAi
            ? `2 号槽位任务由 AI 自动推进（每阶段 +8~15 进度）。出错率：${drift}%。每 25% 漂移增加 +1 心理负荷（${eb > 0 ? `当前 +${eb}` : '暂无'}）。`
            : '2 号槽位为空。将带有 [AI] 标签的任务放入副驾驶槽位即可每阶段自动推进。',
        },
        ja: {
          title: isCrash
            ? 'AI Co-Pilot（クラッシュ / ERROR）'
            : hasAi
            ? `AI Co-Pilot 稼働中（ドリフト ${drift}%${eb > 0 ? ` · 負担 +${eb}` : ''}）`
            : 'AI Co-Pilot（待機中）',
          desc: isCrash
            ? 'AI が論理クラッシュ！4x4 数独ターミナルを開いてモデル重みを修復せよ（ラボ 2 フェーズ消費）。'
            : hasAi
            ? `スロット2の課題を AI が自動進行（毎フェーズ進捗 +8〜15）。エラー確率：${drift}%。25% ごとに頭脳負担 +1（${eb > 0 ? `現在 +${eb}` : 'なし'}）。`
            : 'スロット2が空です。[AI] タグ付き課題をセットすると毎フェーズ自動で進みます。',
        },
        'es-MX': {
          title: isCrash
            ? 'AI Co-Pilot (CAÍDO / ERROR)'
            : hasAi
            ? `AI Co-Pilot Activo (${drift}% Deriva${eb > 0 ? ` · +${eb} Carga` : ''})`
            : 'AI Co-Pilot (En Espera)',
          desc: isCrash
            ? '¡La IA falló! Abre la terminal Sudoku 4x4 para reparar los pesos (toma 2 fases de laboratorio).'
            : hasAi
            ? `La tarea del Slot 2 avanza sola (+8~15 Progreso/fase). Riesgo de error: ${drift}%. Cada 25% suma +1 Carga Mental (${eb > 0 ? `actual +${eb}` : 'ninguna'}).`
            : 'Slot 2 vacío. Asigna una tarea [AI] al Co-Piloto para avanzar automáticamente.',
        },
      };
      return map[locale];
    }

    case 'ai_issue_hallucination': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'AI Debuff: Model Hallucination',
          desc: 'Model weights distorted: Slot 2 task output risks anomalies (-2~4 Progress) and adds +1 blank Sudoku cell on debug.',
        },
        'en-slang': {
          title: 'AI Bug: Hallucination',
          desc: 'Weights cooked: Slot 2 risks -2~4 Progress glitches and adds +1 blank Sudoku cell.',
        },
        zh: {
          title: 'AI 异常：模型幻觉',
          desc: '模型权重失真：2 号槽位输出可能异常（-2~4 进度），并在调试时增加 +1 个数独空格。',
        },
        ja: {
          title: 'AI デバフ：モデル幻覚',
          desc: '重みが歪んでいる：スロット2の出力が異常を起こし（進捗 -2〜4）、デバッグ時の数独マスが +1 増える。',
        },
        'es-MX': {
          title: 'Fallo IA: Alucinación',
          desc: 'Pesos distorsionados: El Slot 2 arriesga anomalías (-2~4 Progreso) y suma +1 celda vacía al Sudoku.',
        },
      };
      return map[locale];
    }

    case 'ai_issue_api_error': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'AI Debuff: API Error Overload',
          desc: 'Cloud AI gateway timeout / rate limit: AI Co-Pilot stops processing (0 Progress) and adds +1 blank Sudoku cell on debug.',
        },
        'en-slang': {
          title: 'AI Bug: API Overload',
          desc: 'Cloud rate-limited: AI stalls at 0 Progress and adds +1 blank Sudoku cell.',
        },
        zh: {
          title: 'AI 异常：API 过载报错',
          desc: '云端 API 超时或限流：AI 副驾驶停止推进（0 进度），并在调试时增加 +1 个数独空格。',
        },
        ja: {
          title: 'AI デバフ：API 過負荷エラー',
          desc: 'クラウド API タイムアウト：AI が停止し（進捗 0）、デバッグ時の数独マスが +1 増える。',
        },
        'es-MX': {
          title: 'Fallo IA: Error de API',
          desc: 'Límite de API excedido: El Co-Piloto se detiene (0 Progreso) y suma +1 celda vacía al Sudoku.',
        },
      };
      return map[locale];
    }

    case 'ai_issue_low_perform': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'AI Debuff: Thermal Throttling',
          desc: 'Lab GPU overheating: Slot 2 AI task speed is cut by 50% and adds +1 blank Sudoku cell on debug.',
        },
        'en-slang': {
          title: 'AI Bug: Thermal Throttle',
          desc: 'Lab GPU melting: Slot 2 AI speed halved and adds +1 blank Sudoku cell.',
        },
        zh: {
          title: 'AI 异常：散热降频',
          desc: '实验室算力过热降频：2 号槽位 AI 推进速度减半，并在调试时增加 +1 个数独空格。',
        },
        ja: {
          title: 'AI デバフ：サーマルスロットリング',
          desc: 'ラボ GPU 発熱：スロット2の AI 処理速度が 50% 低下し、デバッグ時の数独マスが +1 増える。',
        },
        'es-MX': {
          title: 'Fallo IA: Sobrecalentamiento',
          desc: 'GPU caliente: La velocidad del Slot 2 baja un 50% y suma +1 celda vacía al Sudoku.',
        },
      };
      return map[locale];
    }

    case 'ai_issue_disconnect': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'AI Debuff: Socket Disconnect',
          desc: 'Lab server socket dropped: Continuous AI Understanding passive gives 0 and adds +2 blank Sudoku cells on debug.',
        },
        'en-slang': {
          title: 'AI Bug: Socket Dropped',
          desc: 'Server disconnected: Passive AI Brain Juice = 0 and adds +2 blank Sudoku cells.',
        },
        zh: {
          title: 'AI 异常：连接断开',
          desc: '实验室服务器断开：AI 持续理解度被动归零，并在调试时增加 +2 个数独空格。',
        },
        ja: {
          title: 'AI デバフ：ソケット切断',
          desc: 'ラボサーバーとの接続が切断：AI の継続理解度パッシブが 0 になり、数独マスが +2 増える。',
        },
        'es-MX': {
          title: 'Fallo IA: Desconexión',
          desc: 'Conexión perdida: La pasiva de Comprensión IA da 0 y suma +2 celdas vacías al Sudoku.',
        },
      };
      return map[locale];
    }

    case 'nindya_scale_lock': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Scale Lock (Foundation Studio)',
          desc: 'Strict advisor rule: You must finish and submit all 3 Small studio tasks before touching Medium, Large, or Thesis tasks.',
        },
        'en-slang': {
          title: 'Scale Lock (Studio Basics)',
          desc: 'Strict prof: Clear all 3 Quick Snack tasks first before Medium, Big, or Thesis tasks unlock.',
        },
        zh: {
          title: '尺度锁定（基础工作室）',
          desc: '导师严格要求：必须先完成并提交全部 3 个小型工作室任务，才能开始中型、大型或毕业设计。',
        },
        ja: {
          title: 'スケールロック（基礎スタジオ）',
          desc: '指導教員の厳命：小課題 3 つをすべて提出するまで、中課題・大課題・卒業制作には着手できない。',
        },
        'es-MX': {
          title: 'Bloqueo de Escala (Taller Base)',
          desc: 'Regla estricta: Debes completar y entregar las 3 tareas Pequeñas antes de tocar Medianas, Grandes o Tesis.',
        },
      };
      return map[locale];
    }

    case 'nindya_daya_dukung': {
      const bp = p.bonusPct;
      const mb = p.mentalBurden;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Architectural Grit (+${bp}% Progress)`,
          desc: `Architecture resilience: Higher Mental Burden accelerates project progress (Burden ${mb}/6 -> +${bp}% Bonus).`,
        },
        'en-slang': {
          title: `Studio Grit (+${bp}% Progress)`,
          desc: `Built different: More Headache boosts your Progress speed (Load ${mb}/6 -> +${bp}% Bonus).`,
        },
        zh: {
          title: `建筑抗压承载（+${bp}% 进度）`,
          desc: `建筑生韧性：桌面任务心理负荷越高，作品推进越快（当前负荷 ${mb}/6 -> 加成 +${bp}%）。`,
        },
        ja: {
          title: `建築耐久力（進捗 +${bp}%）`,
          desc: `建築学生の粘り強さ：机の課題による頭脳負担が高いほど進捗が加速（負担 ${mb}/6 -> ボーナス +${bp}%）。`,
        },
        'es-MX': {
          title: `Resistencia Arquitectónica (+${bp}% Prog.)`,
          desc: `Aguante de taller: Mayor Carga Mental acelera tu avance (Carga ${mb}/6 -> Bono +${bp}%).`,
        },
      };
      return map[locale];
    }

    case 'nindya_studio_charrette': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Studio Charrette (Immortal Focus)',
          desc: 'Model-making crunch active: Energy never drops (0 cost), Joy locked at 1, Stress locked at 9. Only 5 chosen cards can be played today.',
        },
        'en-slang': {
          title: 'Studio Charrette (Zero Cost)',
          desc: 'All-out model sprint: 0 Stamina cost, Vibes locked at 1, Panic locked at 9. Only 5 cards playable today.',
        },
        zh: {
          title: '通宵快题 Charrette（不朽专注）',
          desc: '建筑模型冲刺中：体力零消耗，愉悦锁定为 1，压力锁定为 9。今日仅可打出 5 张选定卡牌。',
        },
        ja: {
          title: 'スタジオ・シャレット（不滅の集中）',
          desc: '模型制作スプリント中：体力消費 0、メンタル 1 固定、ストレス 9 固定。今日プレイできるのは選んだ 5 枚のみ。',
        },
        'es-MX': {
          title: 'Repentina de Taller (Enfoque Inmortal)',
          desc: 'Entrega de maqueta activa: Energía no baja (costo 0), Alegría en 1, Estrés en 9. Solo 5 cartas hoy.',
        },
      };
      return map[locale];
    }

    case 'nindya_studio_hangover': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Studio Hangover (1 Full Cycle)',
          desc: 'Aftermath of studio marathon: Max Energy capped at 5, Max Joy capped at 5, and Min Stress floored at 5 all day.',
        },
        'en-slang': {
          title: 'Studio Hangover (1 Cycle)',
          desc: 'Post-crunch crash: Max Stamina 5, Max Vibes 5, Min Panic 5 all day.',
        },
        zh: {
          title: '快题宿醉（持续 1 天）',
          desc: '通宵赶图后遗症：全天体力上限降至 5、愉悦上限降至 5、压力下限升至 5。',
        },
        ja: {
          title: 'スタジオ・ハングオーバー（1 日間）',
          desc: '徹夜作業の反動：終日、最大体力 5、最大メンタル 5、最小ストレス 5 に制限される。',
        },
        'es-MX': {
          title: 'Resaca de Taller (1 Día)',
          desc: 'Secuela del desvelo: Energía máx. 5, Alegría máx. 5 y Estrés mín. 5 todo el día.',
        },
      };
      return map[locale];
    }

    case 'pia_reaction_katalis': {
      const rName = p.rName;
      const ch = p.chapter;
      const eff = p.pos;
      const isExt = Boolean(p.isExtinguished);
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: isExt ? `Chemical Catalyst: ${rName} [PAUSED]` : `Chemical Catalyst: ${rName} (Catalyst)`,
          desc: isExt
            ? '⚠️ Catalyst buffs paused while Stress >= 8; automatically recovers once Stress drops below 8.'
            : `Chapter ${ch} Catalyst Effect: ${eff}`,
        },
        'en-slang': {
          title: isExt ? `Catalyst: ${rName} [PAUSED]` : `Catalyst: ${rName}`,
          desc: isExt
            ? '⚠️ Catalyst paused while Panic >= 8 — pops right back once Panic drops below 8.'
            : `Act ${ch} Catalyst Buff: ${eff}`,
        },
        zh: {
          title: isExt ? `化学催化：${rName} [暂停中]` : `化学催化：${rName}（催化剂）`,
          desc: isExt
            ? '⚠️ 因压力 >= 8 增益暂时熄灭；压力降至 8 以下时自动恢复。'
            : `第 ${ch} 章催化效果：${eff}`,
        },
        ja: {
          title: isExt ? `化学触媒：${rName} [一時停止]` : `化学触媒：${rName}（触媒）`,
          desc: isExt
            ? '⚠️ ストレスが 8 以上の間は一時停止中。8 未満に下がると自動で再発動します。'
            : `チャプター ${ch} 触媒効果：${eff}`,
        },
        'es-MX': {
          title: isExt ? `Catalizador: ${rName} [EN PAUSA]` : `Catalizador: ${rName}`,
          desc: isExt
            ? '⚠️ Bonos en pausa mientras el Estrés >= 8; se recuperan automáticamente al bajar de 8.'
            : `Efecto Catalizador Cap. ${ch}: ${eff}`,
        },
      };
      return map[locale];
    }

    case 'pia_reaction_beban': {
      const rName = p.rName;
      const ch = p.chapter;
      const eff = p.neg;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Toxic Burden: ${rName} (Toxicity)`,
          desc: `Chapter ${ch} Side Effect: ${eff}`,
        },
        'en-slang': {
          title: `Toxic Load: ${rName}`,
          desc: `Act ${ch} Side Effect: ${eff}`,
        },
        zh: {
          title: `毒性负荷：${rName}（副作用）`,
          desc: `第 ${ch} 章副作用：${eff}`,
        },
        ja: {
          title: `毒性負荷：${rName}（副作用）`,
          desc: `チャプター ${ch} 副作用：${eff}`,
        },
        'es-MX': {
          title: `Carga Tóxica: ${rName}`,
          desc: `Efecto Secundario Cap. ${ch}: ${eff}`,
        },
      };
      return map[locale];
    }
    case 'bhumi_mindfulness': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Mindfulness (Stress Buffer)',
          desc: 'Stress spikes above +3 are capped at +3 and converted into Energy & Joy. Large/Thesis tasks -20% base progress, new tasks +1 Stress, positive Joy -1.',
        },
        'en-slang': {
          title: 'Mindfulness (Chill Buffer)',
          desc: 'Stress gains over +3 cap at +3 & turn into Stamina + Vibe. Big/Thesis tasks -20% prog, new tasks +1 Panic, positive Vibe -1.',
        },
        zh: {
          title: '正念（压力缓冲）',
          desc: '单次超过 +3 的压力增幅封顶于 +3 并转化为体力与愉悦。大型/毕业任务基础进度 -20%，新任务 +1 压力，正面愉悦 -1。',
        },
        ja: {
          title: 'マインドフルネス（ストレス緩衝）',
          desc: '+3 を超えるストレス増加を +3 に抑え、余剰を体力とメンタルへ変換。大/卒論課題の基礎進捗 -20%、新課題 +1 ストレス、ポジティブ回復 -1。',
        },
        'es-MX': {
          title: 'Mindfulness (Amortiguador)',
          desc: 'Subidas de estrés > +3 se topan en +3 y se convierten en Pilas y Ánimo. Tareas grandes/Tesis -20% avance, nueva tarea +1 Estrés, Ánimo positivo -1.',
        },
      };
      return map[locale];
    }

    case 'rasheed_friendly_companion': {
      const ap = p.aiProg ?? 1;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Friendly Companion (+${ap} Progress/Phase)`,
          desc: `AI companion adds +${ap} Progress every phase advance (scales with course understanding, no crashes). Understanding gain -30% & Mental Burden +1 per task.`,
        },
        'en-slang': {
          title: `Friendly Companion (+${ap} Prog/Phase)`,
          desc: `Chill AI bot ticks +${ap} Progress every phase (scales with Brain Juice, zero crashes). Brain Juice -30% & Mental Load +1 per task.`,
        },
        zh: {
          title: `友善伙伴（每阶段 +${ap} 进度）`,
          desc: `AI 助手每次推进自动增加 +${ap} 进度（随学科理解度提升，无崩溃风险）。理解度获取 -30%，每项任务精神负担 +1。`,
        },
        ja: {
          title: `フレンドリー・コンパニオン（毎フェーズ +${ap} 進捗）`,
          desc: 'フェーズ進行ごとにAIが自動で +' + ap + ' 進捗を補助（理解度で成長・クラッシュなし）。理解度獲得 -30%、課題ごとに精神負担 +1。',
        },
        'es-MX': {
          title: `Compañero Amigable (+${ap} Avance/Fase)`,
          desc: `El bot AI aporta +${ap} Avance cada cambio de fase (escala con entendimiento, sin fallos). Entendimiento -30% y Carga Mental +1 por tarea.`,
        },
      };
      return map[locale];
    }

    case 'nindya_resilient_builder': {
      const uc = p.uncollected ?? 0;
      const low = Number(p.isLowDesk ?? 0) === 1;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Resilient Builder (+${uc} Progress)`,
          desc: `+${uc} Progress from uncollected tasks & +1 Energy on turn-in. Desk < 2 tasks: +2 Energy card cost (${low ? 'ACTIVE NOW' : 'Safe'}). Auto-ACC checkpoints at 50%/75% (Thesis: 25%/50%/75%/90%).`,
        },
        'en-slang': {
          title: `Resilient Builder (+${uc} Prog)`,
          desc: `+${uc} Progress from pending tasks & +1 Stamina per turn-in. < 2 desk tasks: +2 Stamina cost (${low ? 'ACTIVE' : 'Safe'}). Auto-ACC checkpoints at 50%/75% (Thesis: 25%/50%/75%/90%).`,
        },
        zh: {
          title: `坚韧建造者（+${uc} 进度）`,
          desc: `未提交任务提供 +${uc} 额外进度，提交恢复 +1 体力。桌面少于2项任务时出牌 +2 体力（${low ? '当前生效' : '安全'}）。在 50%/75%（毕业 25%/50%/75%/90%）自动通过节点审核。`,
        },
        ja: {
          title: `レジリエント・ビルダー（進捗 +${uc}）`,
          desc: `未提出課題数に応じ進捗 +${uc}、提出で体力 +1。机の課題が2未満でコスト +2（${low ? '発動中' : '安全'}）。50%/75%（卒論 25%/50%/75%/90%）で自動承認チェックポイント。`,
        },
        'es-MX': {
          title: `Constructora Resiliente (+${uc} Avance)`,
          desc: `+${uc} Avance por tareas pendientes y +1 Pilas al entregar. Mesa < 2 tareas: +2 Pilas de costo (${low ? 'ACTIVO' : 'Seguro'}). Puntos de control auto-ACC en 50%/75% (Tesis: 25%/50%/75%/90%).`,
        },
      };
      return map[locale];
    }

    case 'seruni_magical_melody': {
      const c = Number(p.count ?? 0);
      const isSix = c === 6;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: isSix ? 'Score 6/7 — 1 More Note Triggers Explosion!' : `Magical Melody (${c}/7 Notes)`,
          desc: isSix
            ? '6/7 slots are filled! Playing 1 more card with a note immediately unleashes Score Explosion in a 7→1 cascade!'
            : `${c}/7 notes placed in your musical score. ~60% of hand cards carry a random note (Do–Si), each new unique note grants +1 Energy & +1 Joy, and the 7th note auto-triggers Score Explosion (7→1)!`,
        },
        'en-slang': {
          title: isSix ? 'Staff 6/7 — Next Note Drops the Symphony!' : `Magical Melody (${c}/7 Notes)`,
          desc: isSix
            ? '6/7 stacked! Drop 1 more card with a note to auto-fire the 7→1 Symphony Explosion on the spot!'
            : `${c}/7 notes stacked. ~60% of hand cards roll a Do–Si note, fresh unique notes award +1 Stamina & +1 Vibe, and note #7 auto-blasts the full 7→1 resonance cascade!`,
        },
        zh: {
          title: isSix ? '乐谱 6/7 — 再打 1 枚音符立即爆发！' : `Magical Melody (${c}/7 音符)`,
          desc: isSix
            ? '乐谱已达 6/7！再打出一张带音符的卡牌，即可当场按 7→1 顺序引爆全部音符！'
            : `当前乐谱已有 ${c}/7 音符。手牌约 60% 几率携带随机 Do–Si 音符，首次新音符送 +1 体力与 +1 愉悦，第 7 枚入谱即自动按 7→1 触发大爆发！`,
        },
        ja: {
          title: isSix ? '楽譜 6/7 — あと1音符で即バースト！' : `Magical Melody (${c}/7 音符)`,
          desc: isSix
            ? '6/7 到達！次に音符付きのカードをプレイすると、7→1 の順で演奏バーストが即時発動します！'
            : `現在 ${c}/7 音符を蓄積。手札の約60%がランダム音符（Do〜Si）を持ち、新規音種ごとに体力+1＆やる気+1。7音符目で 7→1 演奏バーストが自動発動！`,
        },
        'es-MX': {
          title: isSix ? 'Partitura 6/7 — ¡1 Nota Más Detona!' : `Magical Melody (${c}/7 Notas)`,
          desc: isSix
            ? '¡Ya tienes 6/7 notas! Juega 1 carta más con nota y detonará la Explosión Musical en cascada 7→1 al instante.'
            : `Llevas ${c}/7 notas en tu partitura. ~60% de tus cartas traen nota (Do–Si), cada nota nueva única da +1 Pilas y +1 Ánimo, y la 7.ª nota detona el 7→1 automáticamente.`,
        },
      };
      return map[locale];
    }

    case 'seruni_overcharge_joy': {
      const amt = p.amount ?? 0;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Joy Reserve (+${amt})`,
          desc: `Stage adrenaline buffer of +${amt} Joy absorbs incoming negative Joy penalties first before reducing your main Joy gauge.`,
        },
        'en-slang': {
          title: `Vibe Shield (+${amt})`,
          desc: `Encore Vibe buffer (+${amt}) tanks negative Vibe hits before touching your actual Vibe bar.`,
        },
        zh: {
          title: `备用愉悦护盾 (+${amt})`,
          desc: `舞台肾上腺素护盾（+${amt}），将优先抵消负面的愉悦扣除，保护主愉悦值不跌落。`,
        },
        ja: {
          title: `予備やる気シールド (+${amt})`,
          desc: `舞台アドレナリンによる +${amt} の予備やる気が、マイナス減少を先に肩代わりします。`,
        },
        'es-MX': {
          title: `Reserva de Ánimo (+${amt})`,
          desc: `Escudo de adrenalina escénica (+${amt}) que absorbe pérdidas futuras de Ánimo antes de tocar tu barra principal.`,
        },
      };
      return map[locale];
    }

    case 'seruni_post_concert_fatigue': {
      const turns = p.turns ?? 4;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Post-Concert Fatigue (${turns}p)`,
          desc: 'After a Score Explosion: hand size reduced by -1 card and positive Rest Energy recovery capped at +1.',
        },
        'en-slang': {
          title: `Post-Concert Drain (${turns}p)`,
          desc: 'Afterglow cooldown: hand draws -1 card and Rest Energy heal caps at +1 max.',
        },
        zh: {
          title: `演奏后疲惫 (${turns}回合)`,
          desc: '爆发后的舞台疲惫：手牌抽取 -1 张，且休息时的正面体力回复上限锁为 +1。',
        },
        ja: {
          title: `演奏後の疲労 (${turns}フェーズ)`,
          desc: 'バースト後の疲労状態：手札枚数 -1、休憩での体力回復が最大 +1 に制限されます。',
        },
        'es-MX': {
          title: `Fatiga Post-Concierto (${turns}f)`,
          desc: 'Cansancio escénico: -1 carta en mano y la recuperación de Energía al descansar se topa en +1.',
        },
      };
      return map[locale];
    }

    case 'seruni_gugup_panggung': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Stage Fright (Stress 10)',
          desc: 'Stress hit maximum 10: study cards stop adding musical notes to your score until Stress drops below 10.',
        },
        'en-slang': {
          title: 'Stage Freeze (Panic 10)',
          desc: 'Panic maxed at 10: no notes drop onto your staff until you cool Panic below 10.',
        },
        zh: {
          title: '舞台怯场（压力 10）',
          desc: '压力达到上限 10：学习卡暂时无法产生音符，需先将压力降至 10 以下恢复。',
        },
        ja: {
          title: '舞台あがり症（ストレス10）',
          desc: 'ストレス上限到達：10未満に下がるまでカードから音符が生まれなくなります。',
        },
        'es-MX': {
          title: 'Pánico Escénico (Estrés 10)',
          desc: 'El estrés llegó a 10: las cartas de estudio dejan de generar notas hasta bajar el estrés.',
        },
      };
      return map[locale];
    }

    case 'seruni_sarasvati': {
      const stacks = Number(p.stacks ?? 0);
      const pct = Number(p.pct ?? 100);
      const bonus = Number(p.bonus ?? 0);
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Sarasvati (${stacks} Stacks · ${pct}%)`,
          desc: `Permanent Sarasvati passive: +1 stack per note played & +3 bonus stacks per Score Explosion (10/cycle). Effectiveness scales inversely with Stress (0–3: 100%, 4–6: 75%, 7–9: 50%, 10: 25%). Current boost: +${bonus} Understanding & +${bonus} Progress per card.`,
        },
        'en-slang': {
          title: `Sarasvati (${stacks} Stacks · ${pct}%)`,
          desc: `Permanent Sarasvati buff: +1 stack per note & +3 bonus on Symphony Drop (10 per cycle). Scales down with Panic (0–3: 100%, 4–6: 75%, 7–9: 50%, 10: 25%). Live boost: +${bonus} Brain Juice & +${bonus} Grind per card.`,
        },
        zh: {
          title: `萨拉斯瓦蒂 (${stacks} 层 · ${pct}%)`,
          desc: `永久天赋「萨拉斯瓦蒂」：每演奏 1 个音符获 +1 层，触发乐谱爆发额外 +3 层（整轮共 10 层）。加成受压力影响（0–3：100%，4–6：75%，7–9：50%，10：25%）。当前每卡增益：+${bonus} 理解度与 +${bonus} 进度。`,
        },
        ja: {
          title: `サラスヴァティ (${stacks}層 · ${pct}%)`,
          desc: `永続パッシブ：音符ごとに +1層、演奏バーストごとに +3層（1周計10層）。効果率はストレスに依存（0–3：100%、4–6：75%、7–9：50%、10：25%）。現在の強化：カード毎 +${bonus} 理解度＆+${bonus} 進捗。`,
        },
        'es-MX': {
          title: `Sarasvati (${stacks} Cargas · ${pct}%)`,
          desc: `Pasiva permanente Sarasvati: +1 carga por nota y +3 al detonar partitura (10 por ciclo). Efectividad según Estrés (0–3: 100%, 4–6: 75%, 7–9: 50%, 10: 25%). Bono actual: +${bonus} Entendimiento y +${bonus} Avance por carta.`,
        },
      };
      return map[locale];
    }

    case 'senja_resilience': {
      const pct = Number(p.pct ?? 0);
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Resilience (+${pct}%)`,
          desc: `Memoire passive: +1% Progress (+0.5% Understanding) per phase cleared; revisiting past phases after Nostalgia adds +1.5%, +2%, etc. (max +80%). Current stack: +${pct}%.`,
        },
        'en-slang': {
          title: `Resilience (+${pct}%)`,
          desc: `Memoire passive: +1% Grind (+0.5% Brain Juice) each phase; looping old phases bumps +1.5%, +2%, etc. (cap +80%). Stacked now: +${pct}%.`,
        },
        zh: {
          title: `韧性记忆 (+${pct}%)`,
          desc: `追忆被动：每经过 1 回合获得 +1% 进度（+0.5% 理解度）；怀旧重访相同回合额外递增（+1.5%、+2% 等，上限 +80%）。当前累计：+${pct}%。`,
        },
        ja: {
          title: `レジリエンス (+${pct}%)`,
          desc: `追憶パッシブ：フェーズ経過ごとに進捗 +1%（理解度 +0.5%）。再訪時は +1.5%、+2%… と加算（上限 +80%）。現在値：+${pct}%。`,
        },
        'es-MX': {
          title: `Resiliencia (+${pct}%)`,
          desc: `Pasiva Memoire: +1% Avance (+0.5% Entendimiento) por fase; volver a fases pasadas suma +1.5%, +2%, etc. (máx. +80%). Acumulado: +${pct}%.`,
        },
      };
      return map[locale];
    }

    case 'senja_iceberg': {
      const flat = Number(p.flat ?? 0);
      const stacks = Number(p.stacks ?? 0);
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Iceberg (+${flat} Flat · ${stacks} Exhaust)`,
          desc: `Iceberg passive: Every card in your Exhaust Pile adds +2 FLAT Understanding & Progress per study card (immune to multipliers). Exhausted cards: ${stacks}.`,
        },
        'en-slang': {
          title: `Iceberg (+${flat} Flat · ${stacks} Burnt)`,
          desc: `Iceberg passive: Every burnt Exhaust card grants +2 FLAT Brain Juice & Grind per card (unmultiplied). Burnt stack: ${stacks}.`,
        },
        zh: {
          title: `冰山积淀 (+${flat} 固定 · ${stacks} 消耗)`,
          desc: `冰山被动：消耗堆中每有 1 张牌，每次学习固定额外提供 +2 理解度与进度（不受百分比倍率影响）。当前消耗：${stacks} 张。`,
        },
        ja: {
          title: `氷山パッシブ (+${flat} 固定 · ${stacks} 消耗)`,
          desc: `氷山の記憶：消耗札 1 枚につき勉強カードごとに固定 +2 理解度＆進捗（倍率の影響なし）。現在の消耗札：${stacks} 枚。`,
        },
        'es-MX': {
          title: `Iceberg (+${flat} Fijo · ${stacks} Agotadas)`,
          desc: `Pasiva Iceberg: Cada carta en Agotadas otorga +2 FIJOS de Entendimiento y Avance por jugada (sin multiplicadores). Cartas agotadas: ${stacks}.`,
        },
      };
      return map[locale];
    }

    case 'senja_rumination': {
      const turns = p.turns ?? 4;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Rumination (${turns} Phases)`,
          desc: `Post-Nostalgia (${turns} phases left): Hand size +2 (5 cards), played cards immediately go to Exhaust Pile, and 1 unique Negative Thought spawns every phase.`,
        },
        'en-slang': {
          title: `Rumination Spiral (${turns}p)`,
          desc: `Time-leap hangover (${turns} phases left): Draw 5 cards, every played card burns to Exhaust, and 1 unique Dark Thought drops guaranteed per phase.`,
        },
        zh: {
          title: `反刍期 (${turns} 回合)`,
          desc: `怀旧后遗症（剩余 ${turns} 回合）：手牌上限 +2（共 5 张），打出的技巧卡直接进入消耗堆，且每回合必出 1 张不重复的消极思绪牌。`,
        },
        ja: {
          title: `反芻フェーズ (${turns}回)`,
          desc: `ノスタルジア後の反芻（残り ${turns} 回）：手札 +2（5枚）、使用カードは即座に消耗札へ送られ、毎フェーズ固有のネガティブ思考カードが1枚出現します。`,
        },
        'es-MX': {
          title: `Rumiación (${turns} Fases)`,
          desc: `Secuela de Nostalgia (${turns} fases): +2 cartas en mano (5), toda carta jugada va directo a Agotadas y aparece 1 Pensamiento Negativo único por fase.`,
        },
      };
      return map[locale];
    }

    case 'senja_memori_tag': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Memory Tag Active',
          desc: 'All study cards bear Memory: all card effects triple (3×)! If Stress <= Energy Cost, Positive Memory; if Stress > Energy Cost, Cursed Memory (still 3× and goes straight to Exhaust).',
        },
        'en-slang': {
          title: 'Memory Tag Lit',
          desc: 'All study cards carry Memory: everything triples 3×! Panic <= Cost = clean Positive 3×; Panic > Cost = Cursed 3× + straight to Exhaust.',
        },
        zh: {
          title: '记忆标签激活',
          desc: '所有技巧卡附带「记忆」：全部效果一律 3 倍！压力 <= 消耗为正向 3×；压力 > 消耗为诅咒 3× 且打出后直接消耗。',
        },
        ja: {
          title: '「記憶」タグ発動中',
          desc: '全勉強カードに「記憶」付与：効果は一律3倍！ストレス <= 消費体力なら通常3倍、ストレス > 消費体力なら呪い3倍＋使用後即消耗。',
        },
        'es-MX': {
          title: 'Etiqueta Memoria Activa',
          desc: 'Tus cartas llevan Memoria: ¡todo efecto se triplica 3×! Estrés <= Costo = Memoria Positiva; Estrés > Costo = Maldición 3× + se agota al jugar.',
        },
      };
      return map[locale];
    }

    case 'senja_memorabilia_lock': {
      const turns = p.turns ?? 2;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Memorabilia: Hand Locked (${turns}p)`,
          desc: `Your current hand cards are locked and repeat unchanged for the next ${turns} phases.`,
        },
        'en-slang': {
          title: `Memorabilia: Hand Frozen (${turns}p)`,
          desc: `Stuck on replay: your exact hand loops unchanged for the next ${turns} phases.`,
        },
        zh: {
          title: `纪念物：手牌锁定 (${turns}回合)`,
          desc: `当前手牌组合被锁死，将在接下来的 ${turns} 回合内持续重复出现。`,
        },
        ja: {
          title: `メモラビリア：手札固定 (${turns}回)`,
          desc: `現在の手札の組み合わせが固定され、今後 ${turns} フェーズ同じ手札が戻り続けます。`,
        },
        'es-MX': {
          title: `Memorabilia: Mano Bloqueada (${turns}f)`,
          desc: `Tu mano actual queda congelada y volverá sin cambios durante las próximas ${turns} fases.`,
        },
      };
      return map[locale];
    }

    case 'senja_helplessness_lock': {
      const turns = p.turns ?? 2;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Learned Helplessness: Energy Locked at 3 (${turns}p)`,
          desc: `Energy stays capped and locked at 3 for the remaining ${turns} phases.`,
        },
        'en-slang': {
          title: `Helplessness: Stamina Stuck at 3 (${turns}p)`,
          desc: `Stamina is pinned at 3 for ${turns} more phases.`,
        },
        zh: {
          title: `习得性无助：精力锁定 3 (${turns}回合)`,
          desc: `受无力感影响，接下来的 ${turns} 回合内精力被强行锁定为 3。`,
        },
        ja: {
          title: `学習性無力感：体力 3 固定 (${turns}回)`,
          desc: `無力感により、残り ${turns} フェーズ間は体力が 3 に固定され続けます。`,
        },
        'es-MX': {
          title: `Indefensión: Pilas Fijas en 3 (${turns}f)`,
          desc: `Tu energía queda bloqueada en 3 durante las próximas ${turns} fases.`,
        },
      };
      return map[locale];
    }

    case 'senja_claustrum': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Claustrum: Hand Will Exhaust',
          desc: 'Claustrophobia (Rumination): After this turn’s action resolves, all remaining study cards in hand are sent directly to the Exhaust Pile.',
        },
        'en-slang': {
          title: 'Claustrum: Whole Hand Burns',
          desc: 'Claustrophobia Rumination: As soon as you act, every study card left in hand burns straight to Exhaust.',
        },
        zh: {
          title: '幽闭空间：手牌即将全部消耗',
          desc: '反刍触发：本回合行动结束后，手牌中所有剩余学习卡将直接进入消耗堆。',
        },
        ja: {
          title: '閉鎖空間：手札全消耗',
          desc: '閉所恐怖症（反芻）：このフェーズの行動終了後、手札の勉強カードがすべて消耗札へ送られます。',
        },
        'es-MX': {
          title: 'Claustrum: Mano Se Agotará',
          desc: 'Claustrofobia (Rumiación): Tras actuar este turno, todas las cartas de estudio en mano irán directo a Agotadas.',
        },
      };
      return map[locale];
    }

    case 'senja_avoidant_lock': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Avoidant: Zero Technique Cards',
          desc: 'You will draw 0 technique cards next phase and must take Quick Rest to recover.',
        },
        'en-slang': {
          title: 'Avoidant: Empty Hand',
          desc: 'Zero study cards dropping next phase—you have to Quick Rest.',
        },
        zh: {
          title: '回避防御：无技巧卡可抽',
          desc: '下回合将抽取 0 张学习技巧卡，只能选择小憩片刻恢复。',
        },
        ja: {
          title: '回避反応：手札 0 枚',
          desc: '次のフェーズは勉強カードを引けず、小休憩のみ選択可能です。',
        },
        'es-MX': {
          title: 'Evitación: Sin Cartas Técnicas',
          desc: 'Robarás 0 cartas de técnica en la siguiente fase y deberás tomar un Descanso Corto.',
        },
      };
      return map[locale];
    }

    case 'senja_claustrophobia_lock': {
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: 'Claustrophobia: Single Card Only',
          desc: 'Only 1 technique card will be drawn next phase (free from Fallacies or Negative Thoughts).',
        },
        'en-slang': {
          title: 'Claustrophobia: 1-Card Squeeze',
          desc: 'Only 1 study card drops next phase (no Fallacies or Dark Thoughts allowed).',
        },
        zh: {
          title: '幽闭恐惧：仅限 1 张技巧卡',
          desc: '下回合只能抽取 1 张学习卡（但免疫逻辑谬误与消极思绪侵入）。',
        },
        ja: {
          title: '閉所恐怖：手札 1 枚制限',
          desc: '次のフェーズは勉強カードを1枚しか引けません（思考カード・謬誤は出現しません）。',
        },
        'es-MX': {
          title: 'Claustrofobia: Solo 1 Carta Técnica',
          desc: 'Solo robarás 1 carta técnica en la siguiente fase (libre de falacias o pensamientos negativos).',
        },
      };
      return map[locale];
    }

    case 'senja_titled_flat': {
      const turns = p.turns ?? 2;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: `Titled: Special Effects Disabled (${turns}p)`,
          desc: `Study cards deal static base numbers only with all special effects disabled for ${turns} phases.`,
        },
        'en-slang': {
          title: `Titled: Vanilla Stats Only (${turns}p)`,
          desc: `Card special effects are shut off for ${turns} phases—base numbers only.`,
        },
        zh: {
          title: `贴标签：特殊效果失效 (${turns}回合)`,
          desc: `接下来 ${turns} 回合内，学习卡仅提供基础面板数值，所有额外特殊效果均不生效。`,
        },
        ja: {
          title: `レッテル：特殊効果無効 (${turns}回)`,
          desc: `残り ${turns} フェーズ、勉強カードの特殊効果がすべて無効化され基礎数値のみ適用されます。`,
        },
        'es-MX': {
          title: `Etiquetado: Sin Efectos Especiales (${turns}f)`,
          desc: `Las cartas solo aplican sus valores base sin efectos especiales por ${turns} fases.`,
        },
      };
      return map[locale];
    }

    case 'senja_title_anak_nakal':
    case 'senja_title_anak_jelek':
    case 'senja_title_anak_kotor':
    case 'senja_title_anak_tidak_berguna':
    case 'senja_title_anak_bodoh': {
      const titleTranslations: Record<string, Record<Exclude<LocaleId, 'id'>, ConditionText>> = {
        senja_title_anak_nakal: {
          en: { title: 'Title: Naughty Child', desc: 'Permanent Rumination scar: Understanding gained from any study card reduced by -3.' },
          'en-slang': { title: 'Title: Bad Kid', desc: 'Permanent scar: -3 Brain Juice on every card play.' },
          zh: { title: '称号：坏孩子', desc: '反刍永久烙印：任何学习技巧卡获得的理解度 -3。' },
          ja: { title: '称号：悪い子', desc: '反芻による永続デバフ：勉強カードの理解度獲得 -3。' },
          'es-MX': { title: 'Título: Niño Malo', desc: 'Marca permanente: -3 de Entendimiento en cualquier carta.' },
        },
        senja_title_anak_jelek: {
          en: { title: 'Title: Ugly Child', desc: 'Permanent Rumination scar: Rest Joy recovery reduced by -1.' },
          'en-slang': { title: 'Title: Ugly Kid', desc: 'Permanent scar: -1 Vibe every time you Rest.' },
          zh: { title: '称号：丑孩子', desc: '反刍永久烙印：每次休息时愉悦变化额外 -1。' },
          ja: { title: '称号：醜い子', desc: '反芻による永続デバフ：休憩時のメンタル回復が -1 減少。' },
          'es-MX': { title: 'Título: Niño Feo', desc: 'Marca permanente: -1 de Ánimo cada vez que descansas.' },
        },
        senja_title_anak_kotor: {
          en: { title: 'Title: Dirty Child', desc: 'Permanent Rumination scar: Rest Energy recovery reduced by -1.' },
          'en-slang': { title: 'Title: Filthy Kid', desc: 'Permanent scar: -1 Stamina every time you Rest.' },
          zh: { title: '称号：脏孩子', desc: '反刍永久烙印：每次休息时精力回复额外 -1。' },
          ja: { title: '称号：汚れた子', desc: '反芻による永続デバフ：休憩時の体力回復が -1 減少。' },
          'es-MX': { title: 'Título: Niño Sucio', desc: 'Marca permanente: -1 de Pilas cada vez que descansas.' },
        },
        senja_title_anak_tidak_berguna: {
          en: { title: 'Title: Useless Child', desc: 'Permanent Rumination scar: Progress gained from any study card reduced by -5.' },
          'en-slang': { title: 'Title: Worthless Kid', desc: 'Permanent scar: -5 Grind on every card play.' },
          zh: { title: '称号：没用的孩子', desc: '反刍永久烙印：任何学习技巧卡获得的任务进度 -5。' },
          ja: { title: '称号：役立たずの子', desc: '反芻による永続デバフ：勉強カードの進捗獲得 -5。' },
          'es-MX': { title: 'Título: Niño Inútil', desc: 'Marca permanente: -5 de Avance en cualquier carta.' },
        },
        senja_title_anak_bodoh: {
          en: { title: 'Title: Stupid Child', desc: 'Permanent Rumination scar: Base Mental Burden locked at a minimum of 6 for the rest of the semester.' },
          'en-slang': { title: 'Title: Dumb Kid', desc: 'Permanent scar: Baseline Mental Burden locked at >= 6 for the rest of the run.' },
          zh: { title: '称号：笨孩子', desc: '反刍永久烙印：基础心理负担永久锁定不低于 6 点直到学期结束。' },
          ja: { title: '称号：愚かな子', desc: '反芻による永続デバフ：学期終了まで基本メンタル負荷が最低 6 に固定。' },
          'es-MX': { title: 'Título: Niño Tonto', desc: 'Marca permanente: Carga Mental mínima bloqueada en 6 todo el semestre.' },
        },
      };
      return titleTranslations[key]?.[locale] ?? null;
    }

    case 'karsa_active_mask': {
      const sin = String(p.sin ?? 'Wrath');
      const isFinale = Number(p.finale ?? 0) > 0;
      const sinKey = sin.toLowerCase();
      const sinBuffs: Record<string, Record<Exclude<LocaleId, 'id'>, { pos: string; neg: string }>> = {
        wrath: {
          en: { pos: 'Task Progress 2× (+100%)', neg: 'Stress gain 2× & card Energy cost +2' },
          'en-slang': { pos: 'Grind Meter 2× (+100%)', neg: 'Panic gain 2× & Stamina cost +2' },
          zh: { pos: '任务进度翻倍（2×）', neg: '压力收益翻倍（2×）且体力消耗 +2' },
          ja: { pos: '課題進捗 2倍（+100%）', neg: 'ストレス増加 2倍＆体力コスト +2' },
          'es-MX': { pos: 'Avance de tarea 2× (+100%)', neg: 'Estrés 2× y costo de Pilas +2' },
        },
        pride: {
          en: { pos: '1 desk task: +20 Progress, +20 Understanding & 15% drawer splash', neg: 'No Redraw Ideas, negative Rest, & >1 desk task +3 Stress' },
          'en-slang': { pos: 'Solo task: +20 Grind, +20 Brain Juice & 15% drawer splash', neg: 'No Fresh Draws, bad Chill, & >1 desk task +3 Panic' },
          zh: { pos: '桌面单任务：+20 进度、+20 理解及 15% 溅射', neg: '禁止换牌、休息必负面、多任务 +3 压力' },
          ja: { pos: '机課題1件時：進捗+20・理解+20・引き出し15%波及', neg: '引き直し不可・休憩ネガティブ化・複数課題でストレス+3' },
          'es-MX': { pos: 'Con 1 tarea: +20 Avance, +20 Entendimiento y 15% al cajón', neg: 'Sin Cambiar Cartas, Descanso negativo y >1 tarea +3 Estrés' },
        },
        greed: {
          en: { pos: '6-card hand & Understanding gain 2×', neg: 'No Resting, no Redraw Ideas, Energy locked at 4' },
          'en-slang': { pos: '6-card hand & Brain Juice 2×', neg: 'No Chilling, no Fresh Draws, Stamina locked at 4' },
          zh: { pos: '6 张手牌且理解度收益翻倍（2×）', neg: '禁止休息与换牌，体力锁定在 4' },
          ja: { pos: '手札6枚＆理解度獲得 2倍', neg: '休憩・引き直し不可＆体力 4 固定' },
          'es-MX': { pos: 'Mano de 6 cartas y Entendimiento 2×', neg: 'Sin Descansar ni Cambiar Cartas; Pilas fijas en 4' },
        },
        sloth: {
          en: { pos: 'Card Energy cost 0 & Rest recovery 2×', neg: 'Task Progress reduced by -60%' },
          'en-slang': { pos: '0 Stamina cards & Chill recovery 2×', neg: 'Grind Meter chopped by -60%' },
          zh: { pos: '出牌 0 消耗且休息恢复翻倍（2×）', neg: '任务进度收益 -60%' },
          ja: { pos: 'カード体力0＆休憩回復 2倍', neg: '課題進捗の獲得量 -60%' },
          'es-MX': { pos: 'Cartas a 0 Pilas y Descanso 2×', neg: 'Avance reducido un -60%' },
        },
        gluttony: {
          en: { pos: '1 play triggers up to 3 cards simultaneously', neg: 'Worst Energy, Stress, and Joy across hand apply' },
          'en-slang': { pos: '1 play fires up to 3 cards at once', neg: 'Steepest Stamina/Panic & lowest Vibe apply' },
          zh: { pos: '打出 1 张牌可同时触发最多 3 张手牌', neg: '按手牌中最高消耗、最高压力与最低愉悦结算' },
          ja: { pos: '1枚で手札最大3枚を同時発動', neg: '手札内の最大コスト・最大ストレス・最低メンタルを適用' },
          'es-MX': { pos: '1 jugada activa hasta 3 cartas simultáneas', neg: 'Se aplica mayor costo de Pilas, Estrés y peor Ánimo' },
        },
        envy: {
          en: { pos: 'Progress 2× (0–25%) & +50% (26–50%)', neg: 'Drops to 0.5× (51–75%) and stops at 0 (>75%)' },
          'en-slang': { pos: 'Grind 2× (0–25%) & +50% (26–50%)', neg: 'Slumps to 0.5× (51–75%) & freezes at 0 (>75%)' },
          zh: { pos: '0–25% 进度 2×，26–50% 进度 +50%', neg: '51–75% 降至 0.5×，>75% 停止增长' },
          ja: { pos: '0–25%で進捗2倍、26–50%で+50%', neg: '51–75%で0.5倍、75%超で0停止' },
          'es-MX': { pos: 'Avance 2× (0–25%) y +50% (26–50%)', neg: 'Cae a 0.5× (51–75%) y frena en 0 (>75%)' },
        },
        lust: {
          en: { pos: '+15% Progress & +15% Understanding per Joy point', neg: 'Remaining Energy drains straight to 0 after play' },
          'en-slang': { pos: '+15% Grind & +15% Brain Juice per Vibe', neg: 'Drains remaining Stamina straight to 0 after play' },
          zh: { pos: '每点愉悦额外 +15% 进度与 +15% 理解度', neg: '出牌后剩余体力直接归零' },
          ja: { pos: 'メンタル1につき進捗+15%＆理解+15%', neg: 'プレイ後に残存体力が即座に 0 になる' },
          'es-MX': { pos: '+15% Avance y +15% Entendimiento por cada punto de Ánimo', neg: 'Todas las Pilas caen a 0 tras jugar una carta' },
        },
      };
      const localizedSin = sinBuffs[sinKey]?.[locale] ?? { pos: String(p.pos ?? ''), neg: String(p.neg ?? '') };
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: isFinale ? `Finale Mask: ${sin} (No Penalties)` : `Active Mask: ${sin}`,
          desc: isFinale
            ? `Power (+): ${localizedSin.pos}. All negative effects are disabled during Finale Performance.`
            : `Power (+): ${localizedSin.pos} · Drawback (-): ${localizedSin.neg}`,
        },
        'en-slang': {
          title: isFinale ? `Finale Mask: ${sin} (Penalty-Free)` : `Equipped Mask: ${sin}`,
          desc: isFinale
            ? `Buff (+): ${localizedSin.pos}. Downsides are muted during Finale Performance.`
            : `Buff (+): ${localizedSin.pos} · Catch (-): ${localizedSin.neg}`,
        },
        zh: {
          title: isFinale ? `终幕面具：${sin}（豁免惩罚）` : `当前面具：${sin}`,
          desc: isFinale
            ? `增益 (+)：${localizedSin.pos}。终幕演出期间已解除全部负面效果。`
            : `增益 (+)：${localizedSin.pos} · 代价 (-)：${localizedSin.neg}`,
        },
        ja: {
          title: isFinale ? `フィナーレ仮面：${sin}（ペナルティ無効）` : `装着中の仮面：${sin}`,
          desc: isFinale
            ? `恩恵 (+)：${localizedSin.pos}。フィナーレ公演中はすべてのデメリットが無効化されます。`
            : `恩恵 (+)：${localizedSin.pos} · 負荷 (-)：${localizedSin.neg}`,
        },
        'es-MX': {
          title: isFinale ? `Máscara Finale: ${sin} (Sin Castigos)` : `Máscara Activa: ${sin}`,
          desc: isFinale
            ? `Poder (+): ${localizedSin.pos}. Penalizaciones desactivadas durante Finale Performance.`
            : `Poder (+): ${localizedSin.pos} · Costo (-): ${localizedSin.neg}`,
        },
      };
      return map[locale];
    }

    case 'karsa_freud_fp': {
      const fp = p.fp ?? 0;
      const thr = p.threshold ?? 60;
      const id = p.id ?? 0;
      const sup = p.superego ?? 0;
      const ego = p.ego ?? 0;
      const prog = p.prog ?? 0;
      const und = p.und ?? 0;
      const isFinale = Number(p.finale ?? 0) > 0;
      const map: Record<Exclude<LocaleId, 'id'>, ConditionText> = {
        en: {
          title: isFinale
            ? `Final Performance (${prog}P / ${und}U)`
            : `Final Performance (${fp}/${thr} Stack)`,
          desc: isFinale
            ? `Running outside normal time. All Progress (${prog}) & Understanding (${und}) bank into the Performance Bar to burst randomly + Overcharge.`
            : `Id: ${id} · Superego: ${sup} · Ego: ${ego}. Total Final Performance Stacks = Id + Superego + Ego (${fp}/${thr} Stack).`,
        },
        'en-slang': {
          title: isFinale
            ? `Final Performance (${prog}P / ${und}U)`
            : `Final Performance (${fp}/${thr} Stack)`,
          desc: isFinale
            ? `Time paused for your solo act. Grind (${prog}) & Brain Juice (${und}) charge the Stage Bar to burst randomly + Overcharge.`
            : `Id: ${id} · Superego: ${sup} · Ego: ${ego}. Total Final Performance Stacks = Id + Superego + Ego (${fp}/${thr} Stack).`,
        },
        zh: {
          title: isFinale
            ? `Final Performance（${prog} 进度 / ${und} 理解）`
            : `Final Performance（${fp}/${thr} 层）`,
          desc: isFinale
            ? `正在常规时间之外演出。所有进度 (${prog}) 与理解度 (${und}) 将注入终幕能量条，并在落幕时随机引爆与过载。`
            : `本我: ${id} · 超我: ${sup} · 自我: ${ego}。Final Performance 总层数 = 本我 + 超我 + 自我 (${fp}/${thr} 层)。`,
        },
        ja: {
          title: isFinale
            ? `Final Performance（${prog}進捗 / ${und}理解）`
            : `Final Performance（${fp}/${thr} スタック）`,
          desc: isFinale
            ? `通常時間の外で上演中。獲得した進捗 (${prog}) と理解度 (${und}) はすべて公演バーに溜まり、終演後にランダム放出＆オーバーチャージされます。`
            : `エス: ${id} · 超自我: ${sup} · 自我: ${ego}。Final Performance 合計スタック = エス + 超自我 + 自我 (${fp}/${thr})。`,
        },
        'es-MX': {
          title: isFinale
            ? `Final Performance (${prog}A / ${und}E)`
            : `Final Performance (${fp}/${thr} Stack)`,
          desc: isFinale
            ? `Transcurre fuera del reloj. Todo Avance (${prog}) y Entendimiento (${und}) cargan la Barra para detonar al azar + Overcharge.`
            : `Ello: ${id} · Superyó: ${sup} · Yo: ${ego}. Total de Stacks Final Performance = Ello + Superyó + Yo (${fp}/${thr}).`,
        },
      };
      return map[locale];
    }

    default:
      return null;
  }
}
