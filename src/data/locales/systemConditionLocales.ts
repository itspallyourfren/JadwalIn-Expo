// src/data/locales/systemConditionLocales.ts - Complete 6-locale dictionary for System Hazards, Queue, Passives & Card V2 conditions
import type { LocaleId } from '../../engine/i18n';
import type { ConditionText } from './conditionLocales';

export function getSystemConditionText(
  key: string,
  locale: LocaleId,
  p: Record<string, string | number> = {}
): ConditionText | null {
  switch (key) {
    // --- System Hazards & Rules ---
    case 'hazard_high_stress': {
      const stress = p.stress ?? 8;
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: `Stres Tinggi [Ambang Bahaya ${stress}/10]`,
          desc: `Stres berada di level ${stress}/10: Efisiensi perolehan progres belajar berkurang -25% dan sangat rentan memicu Burnout jika menyentuh angka 10. Ambil Istirahat Sejenak untuk meredakan stres!`,
        },
        en: {
          title: `High Stress [Danger Zone ${stress}/10]`,
          desc: `Stress is at level ${stress}/10: Study progress efficiency drops by -25% and you are extremely vulnerable to Burnout if it hits 10. Take a Quick Rest to de-stress!`,
        },
        'en-slang': {
          title: `High Panic [Danger Zone ${stress}/10]`,
          desc: `Panic is at ${stress}/10: Study efficiency drops -25% and you are one bad move away from total Burnout. Chill out ASAP!`,
        },
        zh: {
          title: `高度压力 [危险临界 ${stress}/10]`,
          desc: `压力已达 ${stress}/10：学习进度效率降低 -25%，若升至 10 将极易触发彻底倦怠。请尽快小憩减压！`,
        },
        ja: {
          title: `高ストレス [危険ゾーン ${stress}/10]`,
          desc: `ストレスが ${stress}/10 に達しています：学習進捗効率が -25% 低下し、10 に達するとバーンアウト寸前になります。早めに小休止を取ってリフレッシュしましょう！`,
        },
        'es-MX': {
          title: `Estrés Alto [Zona de Peligro ${stress}/10]`,
          desc: `El estrés está en ${stress}/10: La eficiencia de estudio baja un -25% y estás a nada del Burnout si llega a 10. ¡Toma un Descanso Rápido!`,
        },
      };
      return map[locale];
    }

    case 'hazard_absence_warning': {
      const abs = p.absenceCount ?? 1;
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: `Batas Presensi Kritis [${abs}/1 Bolos]`,
          desc: `Kamu telah membolos kuliah sebanyak ${abs} kali (toleransi maksimal 1 kali). Jika membolos 1 kali lagi, kamu akan langsung Dikeluarkan dari Kampus (Drop Out)!`,
        },
        en: {
          title: `Critical Attendance [${abs}/1 Absences]`,
          desc: `You have skipped class ${abs} time (maximum 1 allowed). Skipping one more lecture will cause an immediate academic Drop Out!`,
        },
        'en-slang': {
          title: `Attendance Warning [${abs}/1 Skips]`,
          desc: `You skipped class ${abs}x (only 1 allowed). Skip one more class and you get instantly expelled!`,
        },
        zh: {
          title: `出勤预警 [缺课 ${abs}/1 次]`,
          desc: `你已旷课 ${abs} 次（最多容许 1 次）。若再次旷课，将直接被学校开除（退学）！`,
        },
        ja: {
          title: `出席停止警告 [欠席 ${abs}/1 回]`,
          desc: `講義を ${abs} 回欠席しています（許容上限は1回）。もう一度欠席すると即座に中退（除籍）になります！`,
        },
        'es-MX': {
          title: `Asistencia Crítica [${abs}/1 Faltas]`,
          desc: `Has faltado ${abs} vez a clase (máximo 1 permitida). ¡Si faltas una vez más serás dado de baja de inmediato!`,
        },
      };
      return map[locale];
    }

    case 'hazard_sleep_debt_buildup': {
      const nights = p.nights ?? 1;
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: `Begadang Beruntun [${nights}/3 Malam]`,
          desc: `Kamu sudah begadang ${nights} malam berturut-turut. Jika mencapai 3 malam tanpa tidur cukup, kamu akan mengalami Sleep Debt dan otomatis melewatkan 1 babak Pagi!`,
        },
        en: {
          title: `Consecutive All-Nighter [${nights}/3 Nights]`,
          desc: `You have stayed up late ${nights} nights in a row. Reaching 3 nights without adequate sleep triggers Sleep Debt and automatically skips a Morning phase!`,
        },
        'en-slang': {
          title: `All-Nighter Streak [${nights}/3 Nights]`,
          desc: `Pulled an all-nighter ${nights} nights straight. Hit 3 nights and you sleep through the entire Morning phase!`,
        },
        zh: {
          title: `连续熬夜 [${nights}/3 晚]`,
          desc: `你已连续熬夜 ${nights} 晚。若满 3 晚未能充足睡眠，将累积睡眠债并在次日自动睡过头跳过早晨！`,
        },
        ja: {
          title: `連続徹夜 [${nights}/3 泊]`,
          desc: `${nights} 夜連続で夜更かししています。十分な睡眠なしに 3 泊続くと睡眠負債となり、朝フェーズを自動的に寝過ごします！`,
        },
        'es-MX': {
          title: `Desvelos Consecutivos [${nights}/3 Noches]`,
          desc: `Llevas ${nights} noches seguidas desvelándote. ¡Si llegas a 3 noches sin descansar acumularás Deuda de Sueño y perderás la Mañana!`,
        },
      };
      return map[locale];
    }

    case 'clutch_submit_active': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Aturan 85% (Kumpul Nekat)',
          desc: 'Tugas Akhir dikumpulkan sebelum 100% menggunakan Aturan 85% Clutch. Kartu Clutch Submit disimpan dan akan kembali di awal semester berikutnya.',
        },
        en: {
          title: '85% Clutch Rule (Clutch Submit)',
          desc: 'Final project turned in at 85%+ progress. Saved progress is locked and will return at the start of the next semester.',
        },
        'en-slang': {
          title: '85% Clutch Rule (Clutch Send)',
          desc: 'Sent thesis at 85%+! Saved progress locks in for the semester wrap-up.',
        },
        zh: {
          title: '85% 冲刺法则 (Clutch Submit)',
          desc: '毕业设计在 85% 以上提前提交。Clutch Submit 卡牌已被封存，将在下学期初返还。',
        },
        ja: {
          title: '85%ルール（決死の提出）',
          desc: '卒業制作を進捗85%以上で提出済み。Clutch Submit カードは保管され、次学期開始時に返却されます。',
        },
        'es-MX': {
          title: 'Regla del 85% (Entrega Audaz)',
          desc: 'Proyecto final entregado al 85%+ de avance. La carta Clutch Submit se conserva y regresará el próximo semestre.',
        },
      };
      return map[locale];
    }

    case 'closing_phase_active': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Fase Penutup Semester (Santai & Penuh Pemahaman)',
          desc: 'Seluruh tugas wajib telah tuntas! Di fase penutup ini: Biaya energi kartu belajar dipotong 50%, pemahaman disesuaikan 70%, dan tidak ada efek istirahat negatif.',
        },
        en: {
          title: 'Closing Phase (Relaxed Mastery)',
          desc: 'All mandatory tasks completed! In this closing phase: Study card energy cost cut by 50%, understanding scaled to 70%, and negative rest effects are disabled.',
        },
        'en-slang': {
          title: 'Closing Phase (Victory Lap)',
          desc: 'All required assignments cleared! Cards cost 50% less Stamina, Brain Juice scales to 70%, and negative rest penalties are off.',
        },
        zh: {
          title: '学期收尾阶段 (充裕精通)',
          desc: '所有必修任务均已完成！在收尾阶段中：学习卡体力消耗减半，理解度折算 70%，且不会受到负面休息事件影响。',
        },
        ja: {
          title: '学期フィナーレ期間（余裕の深化）',
          desc: 'すべての必修課題が完了しました！この期間中は学習カードの消費体力が半減し、理解度は70%換算となり、休憩の悪影響も発生しません。',
        },
        'es-MX': {
          title: 'Fase de Cierre (Maestría Relajada)',
          desc: '¡Todas las tareas obligatorias terminadas! Las cartas de estudio gastan 50% menos Energía, la comprensión se ajusta al 70% y se anulan descansos negativos.',
        },
      };
      return map[locale];
    }

    case 'competition_ipk_bonus': {
      const bonus = p.bonus ?? 0.1;
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: `Bonus Prestasi Lomba (+${bonus} IPK)`,
          desc: `Prestasi membanggakan dari perlombaan akademik menyumbang bonus permanen +${bonus} poin pada kalkulasi IPK akhir semester!`,
        },
        en: {
          title: `Competition Merit Bonus (+${bonus} GPA)`,
          desc: `Outstanding achievement from academic competitions adds a permanent +${bonus} bonus to your final GPA calculation!`,
        },
        'en-slang': {
          title: `Tourney Trophy Bonus (+${bonus} GPA)`,
          desc: `Winning tourney matches locked in a permanent +${bonus} boost to your final GPA!`,
        },
        zh: {
          title: `学术竞赛加分 (+${bonus} 绩点)`,
          desc: `学术竞赛优异成绩将为你的最终学期绩点（GPA）提供永久性 +${bonus} 加分！`,
        },
        ja: {
          title: `学術大会特別加点 (+${bonus} GPA)`,
          desc: `大会での輝かしい成果により、最終成績算出時に永久的に +${bonus} の GPA ボーナスが付与されます！`,
        },
        'es-MX': {
          title: `Bono por Competencia (+${bonus} Promedio)`,
          desc: `¡Tus logros en competencias académicas suman un bono permanente de +${bonus} puntos a tu promedio final!`,
        },
      };
      return map[locale];
    }

    // --- Fallacy Aura in Hand ---
    case 'hand_fallacy_aura': {
      const names = p.names ?? 'Kesesatan Logika';
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Aura Kesesatan Logika di Tangan',
          desc: `Kartu fallacy (${names}) mengendap di tanganmu! Memainkan kartu belajar saat fallacy ada di tangan memicu penalti berat (stres naik, pemahaman nol, atau progres terpotong). Singkirkan atau rapikan catatan belajar!`,
        },
        en: {
          title: 'Logical Fallacy Hand Aura',
          desc: `Fallacy cards (${names}) are contaminating your hand! Playing study cards while fallacies linger triggers severe penalties (extra stress, 0 understanding, or halved progress). Discard or thin your notes!`,
        },
        'en-slang': {
          title: 'Fallacy Tilt Aura',
          desc: `Fallacies (${names}) clogging your hand! Playing cards while tilted hits you with brutal debuffs (extra panic, 0 brain juice, or 50% prog cut). Clean your deck ASAP!`,
        },
        zh: {
          title: '手牌谬误侵染',
          desc: `逻辑谬误卡（${names}）正滞留在你的手中！手牌存在谬误时打出学习卡将受到严厉惩罚（压力倍增、理解度归零或进度减半）。请尽快清理手牌！`,
        },
        ja: {
          title: '手札の誤謬オーラ',
          desc: `手札に誤謬カード（${names}）が混入しています！この状態のまま学習すると厳しいペナルティ（追加ストレス・理解度0・進捗半減）を受けます。早めに手札を整理しましょう！`,
        },
        'es-MX': {
          title: 'Aura de Falacias en Mano',
          desc: `¡Hay falacias (${names}) en tu mano! Jugar cartas de estudio con falacias activas desata penalizaciones severas (más estrés, 0 comprensión o mitad de avance). ¡Limpia tus notas!`,
        },
      };
      return map[locale];
    }

    // --- Card Hand Queue & Modifiers (pendingHandMods) ---
    case 'pending_hand_size_bonus': {
      const bonus = p.bonus ?? 1;
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: `Ekspansi Tangan Kartu (+${bonus} Kartu)`,
          desc: `Efek Exercise Snack: Tangan belajarmu di babak berikutnya mendapat tambahan +${bonus} kartu dari deck.`,
        },
        en: {
          title: `Expanded Hand Size (+${bonus} Card)`,
          desc: `Exercise Snack effect: Your next study hand draws +${bonus} extra card from the deck.`,
        },
        'en-slang': {
          title: `Hand Boost (+${bonus} Card)`,
          desc: `Exercise Snack buff: Next phase you pull +${bonus} extra card!`,
        },
        zh: {
          title: `手牌上限拓展 (+${bonus} 张)`,
          desc: `微运动点心效果：下一个阶段你的手牌将额外抽取 +${bonus} 张卡牌。`,
        },
        ja: {
          title: `手札枠拡張 (+${bonus} 枚)`,
          desc: `エクササイズ効果：次のフェーズでは山札から +${bonus} 枚多く手札を引きます。`,
        },
        'es-MX': {
          title: `Mano Expandida (+${bonus} Carta)`,
          desc: `Efecto de Pausa Activa: En tu próxima fase robarás +${bonus} carta adicional.`,
        },
      };
      return map[locale];
    }

    case 'pending_free_rerolls': {
      const freeRerolls = p.freeRerolls ?? 1;
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: `Cari Ide Lain Gratis (+${freeRerolls})`,
          desc: `Efek relaksasi & refleksi: Kamu mendapat ${freeRerolls} kuota Cari Ide Lain [R] gratis tanpa menguras jatah reguler di babak depan.`,
        },
        en: {
          title: `Free Hand Reroll (+${freeRerolls})`,
          desc: `Relaxation & reflection reward: You gain ${freeRerolls} free hand reroll(s) next phase without consuming your daily quota.`,
        },
        'en-slang': {
          title: `Free Reroll (+${freeRerolls})`,
          desc: `Fresh perspective: ${freeRerolls} free hand mulligan(s) waiting for you next phase!`,
        },
        zh: {
          title: `免费换牌重抽 (+${freeRerolls} 次)`,
          desc: `深度放松与反思奖励：下一个阶段你将获得 ${freeRerolls} 次免费重新抽牌（换牌）机会，不占用常规次数。`,
        },
        ja: {
          title: `手札引き直し無料 (+${freeRerolls} 回)`,
          desc: `リフレッシュ効果：次のフェーズで通常枠を消費せずに手札の引き直しが ${freeRerolls} 回可能になります。`,
        },
        'es-MX': {
          title: `Reintento de Mano Gratis (+${freeRerolls})`,
          desc: `Premio de relajación: La próxima fase tendrás ${freeRerolls} cambio(s) de mano gratis sin gastar tu cupo diario.`,
        },
      };
      return map[locale];
    }

    case 'pending_reserved_category': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Jaminan Kartu Bimbingan Dosen',
          desc: 'Efek konsultasi Office Hours: Menjamin penarikan kartu kategori Metode Belajar Kognitif / Metakognisi pada babak berikutnya.',
        },
        en: {
          title: 'Guaranteed Faculty Guidance Card',
          desc: 'Office Hours consultation effect: Guarantees drawing a Cognitive Study / Metacognition category card next phase.',
        },
        'en-slang': {
          title: 'Office Hours Insight Card',
          desc: 'Prof advice locked in: Guarantees a Cognitive / Metacognition method card next phase.',
        },
        zh: {
          title: '答疑时间认知卡定向保底',
          desc: '教授答疑咨询效果：下个阶段必定抽出一张认知学习法或元认知类别的卡牌。',
        },
        ja: {
          title: '教授面談・認知カード確定ドロー',
          desc: 'オフィスアワー効果：次のフェーズで認知学習法・メタ認知カテゴリのカードが確定で出現します。',
        },
        'es-MX': {
          title: 'Carta Garantizada de Asesoría',
          desc: 'Efecto de consulta docente: Garantiza robar una carta de Método Cognitivo / Metacognición en la próxima fase.',
        },
      };
      return map[locale];
    }

    case 'pending_reserved_study_card': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Jaminan Kartu Belajar (Catatan Cornell)',
          desc: 'Efek Cornell Notes: Format catatan terstruktur rapi menjamin kamu menarik 1 kartu belajar dari tumpukan buangan babak berikutnya.',
        },
        en: {
          title: 'Guaranteed Study Card Draw',
          desc: 'Cornell Notes effect: Clean structured notes guarantee retrieving 1 study card from the discard pile next phase.',
        },
        'en-slang': {
          title: 'Study Card Pull Guaranteed',
          desc: 'Cornell Notes ready: Guarantees recycling 1 study card from discard next phase.',
        },
        zh: {
          title: '康奈尔笔记·学习卡保底',
          desc: '康奈尔笔记效果：条理清晰的笔记结构确保你在下个阶段从弃牌堆中回收一张学习卡。',
        },
        ja: {
          title: 'コーネル式・学習カード回収確定',
          desc: 'コーネル式ノート効果：整理されたノートのおかげで、次のフェーズで捨て札から学習カードを1枚確定で手札に加えます。',
        },
        'es-MX': {
          title: 'Carta de Estudio Garantizada',
          desc: 'Efecto Notas Cornell: El formato estructurado garantiza recuperar 1 carta de estudio del descarte la próxima fase.',
        },
      };
      return map[locale];
    }

    case 'pending_focus_cap': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Fokus Tunggal Error Log (Efek ×1.5)',
          desc: 'Efek evaluasi Error Log: Babak berikutnya tanganmu dibatasi fokus pada 1 kartu (2 untuk Rendra) dengan pelipatgandaan efek Pemahaman ×1.5!',
        },
        en: {
          title: 'Single Focus Error Log (×1.5 Boost)',
          desc: 'Error Log analysis effect: Next phase hand is capped to 1 focused study card (2 for Rendra) with a massive ×1.5 Understanding multiplier!',
        },
        'en-slang': {
          title: 'Laser Focus Error Log (×1.5 Boost)',
          desc: 'Error Log payoff: Next phase hand locks to 1 card (2 for Rendra) with a 1.5x Brain Juice multiplier!',
        },
        zh: {
          title: '错题日志·单一聚焦点 (×1.5 强化)',
          desc: '错题分析效果：下个阶段手牌限制为聚焦 1 张卡牌（Rendra 为 2 张），但理解度效果将获得 ×1.5 倍爆发加成！',
        },
        ja: {
          title: '誤答ログ・一点集中（効果×1.5）',
          desc: 'エラー分析効果：次のフェーズでは手札が1枚（Rendraは2枚）に限定される代わり、理解度獲得量が1.5倍に跳ね上がります！',
        },
        'es-MX': {
          title: 'Enfoque Láser Registro de Errores (×1.5)',
          desc: 'Efecto de análisis de errores: La próxima fase tu mano se enfoca en 1 carta (2 para Rendra) con un multiplicador de Comprensión de ×1.5.',
        },
      };
      return map[locale];
    }

    // --- Pending Effects & Card Memory ---
    case 'pending_sleep_consolidation': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Konsolidasi Tidur Terjadwal',
          desc: 'Otak sedang mengendapkan materi pelajaran saat tidur nyenyak. Bonus pemahaman materi dari seluruh aksi belajar hari ini akan cair esok Pagi!',
        },
        en: {
          title: 'Scheduled Sleep Consolidation',
          desc: 'Memory is consolidating overnight. Bonus Understanding accumulated from today’s study sessions will pay out tomorrow Morning!',
        },
        'en-slang': {
          title: 'Overnight Memory Bake',
          desc: 'Brain is cooking overnight! Understanding gains from today will drop in your lap tomorrow morning.',
        },
        zh: {
          title: '睡眠记忆巩固进行中',
          desc: '大脑正在夜间沉淀知识点。今日累积的所有学习理解度加成将在明早结清发放！',
        },
        ja: {
          title: '睡眠記憶定着スケジュール',
          desc: '睡眠中に記憶の定着が進行中。本日の学習で蓄積した理解度ボーナスは明日の朝フェーズにまとめて付与されます！',
        },
        'es-MX': {
          title: 'Consolidación del Sueño Programada',
          desc: 'Tu memoria se consolida durante la noche. ¡Los bonos de Comprensión acumulados hoy se entregarán mañana por la Mañana!',
        },
      };
      return map[locale];
    }

    case 'pending_if_then_plan': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Komitmen If-Then Plan',
          desc: 'Janji komitmen belajar sedang berjalan. Tuntaskan tugas sebelum tenggat 2 siklus untuk meraih bonus +12 Progres dan -1 Stres!',
        },
        en: {
          title: 'If-Then Commitment Plan',
          desc: 'Implementation intention active. Fulfill the commitment within 2 cycles to trigger +12 bonus Progress and -1 Stress!',
        },
        'en-slang': {
          title: 'If-Then Contract',
          desc: 'Commitment locked in! Complete it within 2 cycles for a juicy +12 Progress and -1 Panic.',
        },
        zh: {
          title: '如果-那么 执行意图协议',
          desc: '学习承诺生效中。在 2 个周期内达成既定行动，即可立刻获取 +12 额外进度与 -1 压力缓解！',
        },
        ja: {
          title: '実行意图（If-Thenプラン）契約',
          desc: '学習の誓約が進行中。2サイクル以内に条件を達成すれば、進捗 +12 ボーナスとストレス -1 を獲得できます！',
        },
        'es-MX': {
          title: 'Plan de Compromiso Si-Entonces',
          desc: 'Intención de implementación activa. Cumple el compromiso en 2 ciclos para recibir +12 de Progreso y -1 de Estrés.',
        },
      };
      return map[locale];
    }

    case 'deferred_return_cards': {
      const names = p.names ?? 'Kartu Tertunda';
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: `Kartu Sedang Diproses (${names})`,
          desc: `Kartu (${names}) sedang dalam masa pematangan/pengulangan berjarak dan akan otomatis kembali ke tangan/deck pada waktu yang ditentukan.`,
        },
        en: {
          title: `Deferred Return Cards (${names})`,
          desc: `Cards (${names}) are in spaced incubation/cooldown and will automatically return to your hand/deck at the scheduled phase.`,
        },
        'en-slang': {
          title: `Cards on Cooldown (${names})`,
          desc: `Cards (${names}) baking in the background! Will cycle back into your deck at the right time.`,
        },
        zh: {
          title: `延期返还卡牌 (${names})`,
          desc: `卡牌（${names}）正处于间隔复习或休眠冷却期，将在指定阶段自动回归手牌或牌堆。`,
        },
        ja: {
          title: `一時保留カード (${names})`,
          desc: `カード（${names}）は間隔反復または保持期間に入っており、指定フェーズで自動的に手札または山札へ戻ります。`,
        },
        'es-MX': {
          title: `Cartas con Retorno Diferido (${names})`,
          desc: `Las cartas (${names}) están en incubación espaciada y regresarán automáticamente a tu mano o baraja en el momento programado.`,
        },
      };
      return map[locale];
    }

    case 'long_term_memory_pile': {
      const count = p.count ?? 1;
      const names = p.names ?? 'Sleep Consolidation';
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: `Memori Jangka Panjang (${count} Kartu)`,
          desc: `Kartu (${names}) telah tertanam kuat di memori jangka panjang dan akan kembali ke deck setelah transisi Bab/Chapter.`,
        },
        en: {
          title: `Long-Term Memory Pile (${count} Cards)`,
          desc: `Cards (${names}) are deeply stored in long-term memory and will return to your deck upon the next Chapter transition.`,
        },
        'en-slang': {
          title: `Long-Term Vault (${count} Cards)`,
          desc: `Cards (${names}) stored in your permanent memory vault until the next Chapter starts.`,
        },
        zh: {
          title: `长期记忆区 (${count} 张卡)`,
          desc: `卡牌（${names}）已深植于长期记忆中，将在跨入下一个章节（Chapter）时返还牌堆。`,
        },
        ja: {
          title: `長期記憶ゾーン (${count} 枚)`,
          desc: `カード（${names}）は長期記憶にしっかり定着しており、次のチャプター移行時に山札へ復帰します。`,
        },
        'es-MX': {
          title: `Memoria a Largo Plazo (${count} Cartas)`,
          desc: `Las cartas (${names}) están grabadas en tu memoria a largo plazo y volverán a tu baraja en el próximo Capítulo.`,
        },
      };
      return map[locale];
    }

    case 'taruhan_safety_net': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Jaring Pengaman Taruhan (Jaminan Sukses 100%)',
          desc: 'Dua kartu Taruhan (🔴) sebelumnya gagal beruntun: Jaring pengaman mental aktif! Kartu Taruhan berikutnya dijamin 100% BERHASIL!',
        },
        en: {
          title: 'Risk Safety Net (Guaranteed 100% Success)',
          desc: 'Two consecutive High-Risk (🔴) cards failed: Mental safety net engaged! Your next High-Risk card is guaranteed 100% SUCCESS!',
        },
        'en-slang': {
          title: 'Pity Safety Net (100% Hit Rate)',
          desc: 'Took 2 Ls on Gamble cards: Pity system activated! Your next Gamble card is a 100% GUARANTEED HIT!',
        },
        zh: {
          title: '高风险安全网 (100% 成功保底)',
          desc: '连续两次高风险（🔴）判定失败：保底机制触发！你打出的下一张高风险卡牌必定 100% 成功！',
        },
        ja: {
          title: 'ギャンブル安全網（次回100%成功保証）',
          desc: '高リスク（🔴）判定が2回連続で失敗：天井セーフティ発動！次に出す高リスクカードは100%成功が確定します！',
        },
        'es-MX': {
          title: 'Red de Seguridad (100% de Éxito Garantizado)',
          desc: 'Fallaste dos cartas de Riesgo (🔴) seguidas: ¡Red de seguridad activada! Tu próxima carta de Riesgo tiene 100% de ÉXITO GARANTIZADO.',
        },
      };
      return map[locale];
    }

    // --- Character Passives & Archetype States ---
    case 'raden_night_fatigue': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Kelelahan Malam (Raden)',
          desc: 'Pasif Karakter: Sebagai tipe morning person, kartu belajar di babak Malam menguras ekstra +1 Biaya Energi.',
        },
        en: {
          title: 'Night Fatigue (Raden)',
          desc: 'Character Passive: As a morning person, study cards played at Night cost +1 extra Energy.',
        },
        'en-slang': {
          title: 'Night Slump (Raden)',
          desc: 'Early bird passive: Studying at Night burns +1 extra Stamina.',
        },
        zh: {
          title: '夜间倦怠 (Raden)',
          desc: '角色被动：作为晨型人，在夜晚阶段打出学习卡额外消耗 +1 体力。',
        },
        ja: {
          title: '夜間疲労 (Raden)',
          desc: 'キャラ固有：朝型人間であるため、夜フェーズでの学習カードは体力を余分に +1 消費します。',
        },
        'es-MX': {
          title: 'Fatiga Nocturna (Raden)',
          desc: 'Pasiva: Al ser madrugador, estudiar en la Noche cuesta +1 Energía extra.',
        },
      };
      return map[locale];
    }

    case 'raden_social_rest': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Rehat Sosial (Raden)',
          desc: 'Pasif Karakter: Mengambil istirahat nongkrong bareng teman memberi bonus +7 Pemahaman dan +2 Joy.',
        },
        en: {
          title: 'Social Rest Boost (Raden)',
          desc: 'Character Passive: Hanging out with peers during rest grants +7 Understanding and +2 Joy.',
        },
        'en-slang': {
          title: 'Hangout Energy (Raden)',
          desc: 'Social butterfly passive: Hanging out on rest gives +7 Brain Juice and +2 Vibes.',
        },
        zh: {
          title: '社交充能 (Raden)',
          desc: '角色被动：与同伴一起小聚休息可额外获得 +7 理解度与 +2 愉悦。',
        },
        ja: {
          title: '社交リフレッシュ (Raden)',
          desc: 'キャラ固有：仲間との交流を伴う休息を取ると、理解度 +7 とメンタル +2 を獲得します。',
        },
        'es-MX': {
          title: 'Descanso Social (Raden)',
          desc: 'Pasiva: Salir con amigos durante el descanso otorga +7 de Comprensión y +2 de Alegría.',
        },
      };
      return map[locale];
    }

    case 'celyn_perfectionist': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Perfeksionis Akademik (Celyn)',
          desc: 'Pasif Karakter: Kartu dengan progres besar (>10) memicu +1 Stres dan pengerjaan Tugas Akhir berkurang -5%, namun pengali pemahaman materi sangat tinggi.',
        },
        en: {
          title: 'Academic Perfectionism (Celyn)',
          desc: 'Character Passive: Cards with large progress (>10) cause +1 Stress and thesis progress is cut by -5%, but baseline Understanding multipliers are superior.',
        },
        'en-slang': {
          title: 'Perfectionist Strain (Celyn)',
          desc: 'Big progress cards (>10) add +1 Panic and thesis progress takes -5%, but Brain Juice scaling is elite.',
        },
        zh: {
          title: '学术完美主义 (Celyn)',
          desc: '角色被动：高进度卡牌（>10）会触发 +1 压力且毕业设计进度折损 -5%，但基础理解度加成极高。',
        },
        ja: {
          title: '完璧主義の重圧 (Celyn)',
          desc: 'キャラ固有：進捗10超のカードはストレス +1 を生み卒論進捗が -5% されますが、高い理解度倍率を誇ります。',
        },
        'es-MX': {
          title: 'Perfeccionismo Académico (Celyn)',
          desc: 'Pasiva: Cartas con gran progreso (>10) dan +1 Estrés y la tesis avanza -5% más lento, pero la comprensión es superior.',
        },
      };
      return map[locale];
    }

    case 'fabian_morning_hustle': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Ritme Pagi Hustle (Fabian)',
          desc: 'Pasif Karakter: Di babak Pagi, tangan belajarmu bertambah +1 kartu (total 4 kartu) untuk menyusun strategi cepat.',
        },
        en: {
          title: 'Morning Hustle Rhythm (Fabian)',
          desc: 'Character Passive: In Morning phase, your hand size expands by +1 (total 4 cards) for agile planning.',
        },
        'en-slang': {
          title: 'Morning Grind (Fabian)',
          desc: 'Morning passive: Hand size is 4 cards instead of 3 for early hustle.',
        },
        zh: {
          title: '晨间快节奏 (Fabian)',
          desc: '角色被动：早晨阶段手牌增加 +1 张（共 4 张），便于快速铺开多元策略。',
        },
        ja: {
          title: 'モーニング・ハッスル (Fabian)',
          desc: 'キャラ固有：朝フェーズの手札が +1 枚（合計4枚）となり、素早い戦略展開が可能です。',
        },
        'es-MX': {
          title: 'Ritmo Matutino Hustle (Fabian)',
          desc: 'Pasiva: En la Mañana tu mano tiene +1 carta (4 en total) para planear tus jugadas.',
        },
      };
      return map[locale];
    }

    case 'fabian_no_rest_threat': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Ancaman Hustle Nonstop (Fabian)',
          desc: 'Peringatan: Kamu belum mengambil istirahat sama sekali hari ini! Jika dibiarkan hingga esok Pagi, tubuhmu akan lemas dan terkena penalti -2 Energi!',
        },
        en: {
          title: 'Nonstop Hustle Fatigue Threat (Fabian)',
          desc: 'Warning: You haven’t rested at all today! Continuing into tomorrow Morning without a break inflicts a -2 Energy penalty!',
        },
        'en-slang': {
          title: 'Burnout Warning (Fabian)',
          desc: 'No breaks taken today! Push through to tomorrow morning and you lose -2 Stamina instantly.',
        },
        zh: {
          title: '过度连轴转预警 (Fabian)',
          desc: '警告：你今天尚未进行任何休息！若直接撑到明早，将遭受 -2 体力开局惩罚！',
        },
        ja: {
          title: '過労ペナルティ警告 (Fabian)',
          desc: '警告：本日まだ一度も休憩していません！このまま朝を迎えると体力 -2 のペナルティを受けます！',
        },
        'es-MX': {
          title: 'Riesgo de Fatiga Extrema (Fabian)',
          desc: 'Aviso: ¡No has descansado nada hoy! Si pasas a la mañana sin descansar perderás -2 de Energía.',
        },
      };
      return map[locale];
    }

    case 'fabian_side_hustle': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Pragmatic Hustler (Fabian)',
          desc: 'Pasif Karakter: Pengurangan kenaikan stres 50% di malam hari. Setiap pemakaian Side Hustle berpeluang memicu jackpot joki tugas atau bonus energi/joy/pemahaman.',
        },
        en: {
          title: 'Pragmatic Hustler (Fabian)',
          desc: 'Character Passive: 50% stress increase reduction at night. Side Hustle cards can trigger assignment completions or vitality bonuses.',
        },
        'en-slang': {
          title: 'Pragmatic Hustler (Fabian)',
          desc: 'Night panic spikes halved! Side Hustle can hit assignment carry jackpots or juice drops.',
        },
        zh: {
          title: '务实博弈客 (Fabian)',
          desc: '角色被动：夜间压力涨幅减半。打出副业卡牌时可能触发代写秒过大奖或大量体能愉悦回馈。',
        },
        ja: {
          title: '現実主義ハスラー (Fabian)',
          desc: 'キャラ固有：夜間のストレス増加が50%軽減。Side Hustle 使用時に課題一発完了やリソース獲得のチャンス。',
        },
        'es-MX': {
          title: 'Estratega Pragmático (Fabian)',
          desc: 'Pasiva: Subidas de estrés reducidas al 50% en la noche. Las cartas Side Hustle pueden terminar tareas o dar recursos.',
        },
      };
      return map[locale];
    }

    case 'divan_reflective_learner': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Reflective Learner (Divan)',
          desc: 'Pasif Karakter: Teknik hafalan/mekanis tanpa pemahaman dipotong -15% progres, namun istirahat reflektif memberi bonus +2 Energi dan 2.5x efisiensi pemahaman.',
        },
        en: {
          title: 'Reflective Learner (Divan)',
          desc: 'Character Passive: Zero-understanding cards suffer -15% progress penalty, but reflective rest grants +2 Energy and 2.5x Understanding gain.',
        },
        'en-slang': {
          title: 'Deep Reflective Learner (Divan)',
          desc: 'Pure grind cards take -15% prog hit, but chill reflective rests give +2 Stamina and 2.5x Brain Juice.',
        },
        zh: {
          title: '反思型学者 (Divan)',
          desc: '角色被动：无理解度的机械卡牌进度削减 -15%，但反思性休息可带来 +2 体力与 2.5 倍理解度获取效率。',
        },
        ja: {
          title: '内省的学習者 (Divan)',
          desc: 'キャラ固有：理解度ゼロのカードは進捗 -15% ですが、内省的な休息で体力 +2 と 2.5 倍の理解度獲得を得られます。',
        },
        'es-MX': {
          title: 'Aprendiz Reflexivo (Divan)',
          desc: 'Pasiva: Cartas sin comprensión pierden -15% de progreso, pero descansar reflexivamente da +2 Energía y 2.5x Comprensión.',
        },
      };
      return map[locale];
    }

    case 'sheva_deep_architect': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Deep Architect (Sheva)',
          desc: 'Pasif Karakter: Bonus +10% progres pada Tugas Kecil, serta memperkuat The Zone (+30% Progres & hemat -2⚡ Energi). Rehat nongkrong menguras -1 Energi.',
        },
        en: {
          title: 'Deep Architect (Sheva)',
          desc: 'Character Passive: +10% progress on Small tasks, and amplifies The Zone (+30% Progress & -2⚡ discount). Social hangouts cost -1 Energy.',
        },
        'en-slang': {
          title: 'Deep Architect (Sheva)',
          desc: 'Small tasks get +10% progress, and The Zone goes supercharged (+30% Prog & -2⚡). Social hangout rests drain -1 Stamina.',
        },
        zh: {
          title: '沉浸架构师 (Sheva)',
          desc: '角色被动：小型任务获得 +10% 进度，且大幅强化 The Zone（+30% 进度与 -2⚡ 消耗）。社交聚会休息将反向消耗 -1 体力。',
        },
        ja: {
          title: 'ディープ・アーキテクト (Sheva)',
          desc: 'キャラ固有：小課題の進捗 +10%。ザ・ゾーン突入時に効果が激増（進捗 +30%＆体力消費 -2）。社交的な休息は逆に体力を 1 消耗します。',
        },
        'es-MX': {
          title: 'Arquitecto Profundo (Sheva)',
          desc: 'Pasiva: +10% de avance en tareas Pequeñas y potencia The Zone (+30% Progreso y -2⚡). Las salidas sociales gastan -1 Energía.',
        },
      };
      return map[locale];
    }

    case 'bhumi_adapt_cooldown': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Adaptasi Cooldown (Bhumi)',
          desc: 'Status Mekanik: Kartu Adapt sudah digunakan siklus ini. Mekanik konversi adaptif akan siap kembali esok pagi.',
        },
        en: {
          title: 'Adaptation Cooldown (Bhumi)',
          desc: 'Mechanic Status: Adapt card has been played this cycle. Adaptive conversion mechanics will be available again tomorrow morning.',
        },
        'en-slang': {
          title: 'Adapt Cooldown (Bhumi)',
          desc: 'Adapt move already used today. Conversion resets tomorrow morning.',
        },
        zh: {
          title: '适应机制冷却 (Bhumi)',
          desc: '机制状态：今日已使用过 Adapt 卡牌。自适应能量转化机制将于明晨重新就绪。',
        },
        ja: {
          title: '適応クールダウン (Bhumi)',
          desc: 'メカニクス状態：本日すでに Adapt を使用しました。適応変換は明朝再び使用可能になります。',
        },
        'es-MX': {
          title: 'Enfriamiento Adaptativo (Bhumi)',
          desc: 'Carta Adapt usada este ciclo. Las conversiones adaptativas estarán listas de nuevo mañana.',
        },
      };
      return map[locale];
    }

    case 'nindya_drafting_fatigue': {
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: 'Kelelahan Sketsa (Drafting Fatigue)',
          desc: 'Kondisi Menekan: Beban mental berat (>= 6) dan stres tinggi (>= 8) membuat tangan gambar lelah. Ukuran tangan dibatasi maksimal hanya 2 kartu!',
        },
        en: {
          title: 'Drafting Fatigue (Studio Burnout)',
          desc: 'Strained Condition: Heavy mental burden (>= 6) combined with high stress (>= 8) exhausts your drafting hand. Hand size is restricted to 2 cards!',
        },
        'en-slang': {
          title: 'Studio Fatigue',
          desc: 'Drafting fatigue: High headache and panic caps your hand to 2 cards maximum!',
        },
        zh: {
          title: '绘图过劳 (Drafting Fatigue)',
          desc: '高压窘境：心理负荷重（>= 6）且高压（>= 8）导致作图双手疲乏。手牌数量上限被强制缩减至 2 张！',
        },
        ja: {
          title: '製図疲労（ドラフティング・ファティーグ）',
          desc: '重圧状態：頭脳負担（6以上）と高ストレス（8以上）により製図の手が限界です。手札が最大2枚に厳しく制限されます！',
        },
        'es-MX': {
          title: 'Fatiga de Trazado (Nindya)',
          desc: 'Carga mental pesada (>= 6) y alto estrés (>= 8) agotan tus manos de dibujo. ¡Tu mano queda limitada a solo 2 cartas!',
        },
      };
      return map[locale];
    }

    case 'exhausted_cards_summary': {
      const count = p.count ?? 1;
      const map: Record<LocaleId, ConditionText> = {
        id: {
          title: `Catatan Hangus (${count} Kartu)`,
          desc: `Sebanyak ${count} kartu belajar telah ter-exhaust permanen dan keluar dari deck selama sisa semester ini. Buka menu Kartu di sisi kanan untuk melihat kartu apa saja yang hangus.`,
        },
        en: {
          title: `Exhausted Notes (${count} Cards)`,
          desc: `${count} study cards have been permanently exhausted and removed from your deck for the rest of the semester. Open the Cards menu on the right to inspect which cards are exhausted.`,
        },
        'en-slang': {
          title: `Burned Out Cards (${count})`,
          desc: `${count} cards got permanently burned out from your deck this semester. Pop open the Cards menu on the right to see exactly which ones are gone.`,
        },
        zh: {
          title: `已消耗卡牌（${count} 张）`,
          desc: `已有 ${count} 张学习牌在本学期剩余时间里永久消耗并移出牌库。请打开右侧“卡牌”菜单查看具体有哪些卡牌已被消耗。`,
        },
        ja: {
          title: `除外済みノート（${count} 枚）`,
          desc: `${count} 枚の学習カードが今学期中ずっと永久除外され、山札から外れています。右側のカードメニューから除外されたカードを確認できます。`,
        },
        'es-MX': {
          title: `Notas Agotadas (${count} Cartas)`,
          desc: `${count} cartas de estudio se agotaron permanentemente y salieron de tu mazo por el resto del semestre. Abre el menú de Cartas a la derecha para ver cuáles se agotaron.`,
        },
      };
      return map[locale];
    }

    default:
      return null;
  }
}
