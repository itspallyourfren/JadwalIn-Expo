// src/data/eventConditionTranslations.ts - Multi-language translations for campus event condition effects
import { EVENT_CONDITION_DISPLAY, type EventConditionDisplayInfo } from '../engine/campusEvent';

export const EVENT_CONDITION_TRANSLATIONS: Record<string, Partial<Record<string, { title: string; desc: string }>>> = {
  evt_shortcut_master: {
    en: {
      title: 'Shortcut Master',
      desc: 'AI Shortcut: Study cards save 1 Stamina, but Comprehension gains are reduced by -4 pts due to shallow mastery.',
    },
    'en-slang': {
      title: 'Prompt Hacker',
      desc: 'AI Copypasta: Study cards cost 1 less Stamina, but Brain Juice tanks by -4 pts because you barely read it.',
    },
    zh: {
      title: '捷径大师',
      desc: 'AI代笔捷径: 技巧卡减少1点精力消耗，但因缺乏深入理解，课程理解度获取减少 -4 点。',
    },
    ja: {
      title: 'ショートカット・マスター',
      desc: 'AIショートカット: 学習カードの消費エネルギーが1軽減されるが、理解が浅いため理解度獲得が -4 減少。',
    },
    'es-MX': {
      title: 'Maestro del Atajo',
      desc: 'Atajo con IA: Las cartas de estudio ahorran 1 Energía, pero la Comprensión obtenida baja -4 pts por falta de profundidad.',
    },
  },
  evt_pemahaman_dangkal: {
    en: {
      title: 'Shallow Grasp',
      desc: 'Superficial understanding: Comprehension gains from study cards are reduced by -2 pts.',
    },
    'en-slang': {
      title: 'Brain Fog Grasp',
      desc: 'Half-baked concepts: Brain Juice gains drop by -2 pts from all study cards.',
    },
    zh: {
      title: '浅层理解',
      desc: '概念尚未扎实: 所有学习技巧卡获得的理解度减少 -2 点。',
    },
    ja: {
      title: '浅い理解',
      desc: '概念の理解が不十分: 各学習カードから得られる理解度が -2 減少。',
    },
    'es-MX': {
      title: 'Comprensión Superficial',
      desc: 'Conceptos inmaduros: Los puntos de Comprensión de cada carta de estudio bajan -2 pts.',
    },
  },
  evt_fondasi_teori_kuat: {
    en: {
      title: 'Solid Theoretical Core',
      desc: 'Mastered fundamentals: Every study card granting comprehension awards an extra +2 Comprehension.',
    },
    'en-slang': {
      title: 'Cracked Theory Foundation',
      desc: 'Rock-solid fundamentals: Every card buffing knowledge grants an extra +2 Brain Juice.',
    },
    zh: {
      title: '扎实理论基础',
      desc: '基础扎实透彻: 每张增加理解度的学习技巧卡额外奖励 +2 理解度。',
    },
    ja: {
      title: '強固な理論基盤',
      desc: '基礎概念を完全習得: 理解度を伸ばす学習カードが追加で +2 理解度を付与。',
    },
    'es-MX': {
      title: 'Base Teórica Sólida',
      desc: 'Conceptos dominados: Cada carta que sume comprensión otorga +2 Puntos de Comprensión adicionales.',
    },
  },
  evt_adrenalin_lembur: {
    en: {
      title: 'All-Nighter Adrenaline',
      desc: 'Lingering crunch surge: Major Tasks gain +5 Progress, but drain an extra 1 Stamina from physical fatigue.',
    },
    'en-slang': {
      title: 'All-Nighter High',
      desc: 'Post-crunch hangover rush: Big Projects gain +5 Progress, but drain 1 extra Stamina from exhaustion.',
    },
    zh: {
      title: '通宵肾上腺素',
      desc: '熬夜冲刺余温: 攻克大型任务额外获得 +5 进度，但身体透支需额外消耗 1 点精力。',
    },
    ja: {
      title: '徹夜のアドレナリン',
      desc: '徹夜のブースト余熱: 大課題の進捗が +5 増加するが、疲労で消費エネルギーが 1 増加。',
    },
    'es-MX': {
      title: 'Adrenalina Nocturna',
      desc: 'Efecto de la desvelada: Las Tareas Grandes ganan +5 Progreso, pero consumen 1 Energía extra por fatiga.',
    },
  },
  evt_kebugaran_prima: {
    en: {
      title: 'Peak Freshness',
      desc: 'Restored body and clear mind from quality rest: Study cards save 1 Stamina and Stress increases are reduced by 1 pt.',
    },
    'en-slang': {
      title: 'Locked In & Rested',
      desc: 'Crisp morning vibes after proper sleep: Study cards save 1 Stamina and Panic spikes drop by 1 pt.',
    },
    zh: {
      title: '最佳状态',
      desc: '充足睡眠后神清气爽: 学习技巧卡减少 1 点精力消耗，且压力增长减少 1 点。',
    },
    ja: {
      title: '絶好調コンディション',
      desc: '十分な睡眠による回復: 学習カードの消費エネルギーが 1 軽減され、ストレス増加が 1 緩和。',
    },
    'es-MX': {
      title: 'Condición Óptima',
      desc: 'Cuerpo descansado y mente despejada: Las cartas ahorran 1 Energía y el Estrés sube 1 punto menos.',
    },
  },
  evt_apresiasi_dosen: {
    en: {
      title: "Professor's Commendation",
      desc: 'Earned course faculty trust: Every study card granting comprehension awards an extra +2 Comprehension.',
    },
    'en-slang': {
      title: "Prof's Golden Stamp",
      desc: "In the instructor's good graces: Every study card gives +2 extra Brain Juice.",
    },
    zh: {
      title: '导师赞许',
      desc: '深受授课教师赏识: 每张提升理解度的学习技巧卡额外赠予 +2 课程理解度。',
    },
    ja: {
      title: '教授の信頼',
      desc: '担当教授から高評価: 理解度を伸ばす学習カードが追加で +2 理解度を付与。',
    },
    'es-MX': {
      title: 'Reconocimiento del Profesor',
      desc: 'Confianza del catedrático: Cada carta de estudio suma +2 Puntos de Comprensión extra.',
    },
  },
  evt_fokus_tunggal: {
    en: {
      title: 'Singular Focus',
      desc: 'Zero distractions: Work on Major Tasks and Graduation Thesis gains +4 Progress per card.',
    },
    'en-slang': {
      title: 'Tunnel Vision Locked',
      desc: 'No side quests: Big Projects and Senior Thesis score +4 Progress per card.',
    },
    zh: {
      title: '单点专注',
      desc: '毫无杂念专注攻坚: 大型任务与毕业论文推进时每张卡额外获得 +4 进度。',
    },
    ja: {
      title: '一点集中',
      desc: '雑念ゼロの集中: 大課題および卒業論文を進める際、カードごとに進捗 +4 のボーナス。',
    },
    'es-MX': {
      title: 'Enfoque Singular',
      desc: 'Cero distracciones: El avance en Tareas Grandes y Tesis gana +4 Progreso por carta.',
    },
  },
  evt_referensi_lengkap: {
    en: {
      title: 'Complete References Stack',
      desc: 'Primary textbooks on desk: Every study card granting comprehension awards an extra +2 Comprehension.',
    },
    'en-slang': {
      title: 'Textbook Stash',
      desc: 'Stack of reference bibles on your desk: Gain +2 extra Brain Juice on all study cards.',
    },
    zh: {
      title: '参考典籍齐全',
      desc: '核心参考书在桌: 每张提升理解度的技巧卡额外奖励 +2 课程理解度。',
    },
    ja: {
      title: '万全の参考文献',
      desc: '主要な参考書を机に配備: 理解度を伸ばすカードが追加で +2 理解度を付与。',
    },
    'es-MX': {
      title: 'Referencias Completas',
      desc: 'Libros guía en el escritorio: Cada carta de estudio otorga +2 Puntos de Comprensión extra.',
    },
  },
  evt_dompet_aman_mindful: {
    en: {
      title: 'Mindful Wallet Security',
      desc: 'Budget stays secure: Every Quick Rest action grants an extra +1 Joy recovery.',
    },
    'en-slang': {
      title: 'Guilt-Free Wallet',
      desc: 'Monthly allowance safe: Every Chill Out break heals +1 extra Vibes.',
    },
    zh: {
      title: '财务稳当安闲',
      desc: '生活费开销平稳受控: 每次执行片刻休息时，额外恢复 +1 心情。',
    },
    ja: {
      title: '財布の安泰＆安心',
      desc: '出費が抑えられ安心: 小休止を取るたびにやる気回復が +1 追加。',
    },
    'es-MX': {
      title: 'Bolsillo Seguro y Tranquilo',
      desc: 'Gastos bajo control: Cada Descanso Breve recupera +1 Joy adicional.',
    },
  },
  evt_mood_booster: {
    en: {
      title: 'Social Hangout High',
      desc: 'Great spirits after group hangout: Every study card gives +1 Joy, but drains 1 extra Stamina from social energy burnout.',
    },
    'en-slang': {
      title: 'Post-Hangout Vibe Surge',
      desc: 'Riding the café high: Study cards give +1 Vibes, but cost 1 extra Stamina from socializing.',
    },
    zh: {
      title: '聚会好心情',
      desc: '欢聚归来精神愉悦: 每张学习技巧卡增加 +1 心情，但因社交消耗额外多耗 1 点精力。',
    },
    ja: {
      title: '気分爽快ブースター',
      desc: '友達と楽しくリフレッシュ: 各学習カードがやる気 +1 を付与するが、社交疲労で消費エネルギー +1。',
    },
    'es-MX': {
      title: 'Impulso de Ánimo',
      desc: 'Buen humor tras salir: Cada carta da +1 Joy, pero cuesta 1 Energía extra por cansancio social.',
    },
  },
  evt_konsentrasi_penuh: {
    en: {
      title: 'Deep Dorm Focus',
      desc: 'Quiet room sanctuary: Every study card granting comprehension awards an extra +2 Comprehension.',
    },
    'en-slang': {
      title: 'Dorm Hermit Mode',
      desc: 'Pure silence in your cave: Every study card grants +2 extra Brain Juice.',
    },
    zh: {
      title: '全神贯注',
      desc: '寝室环境清幽宁静: 每张增加理解度的学习技巧卡额外奖励 +2 理解度。',
    },
    ja: {
      title: '完全没頭',
      desc: '静まり返った部屋での集中: 理解度を伸ばす学習カードが追加で +2 理解度を付与。',
    },
    'es-MX': {
      title: 'Concentración Total',
      desc: 'Silencio absoluto en la habitación: Cada carta de estudio suma +2 Puntos de Comprensión.',
    },
  },
  evt_solo_carry: {
    en: {
      title: 'Solo Team Carry',
      desc: 'Carrying team project solo: Work on Major Tasks gains +3 Progress, but costs 1 extra Stamina per card.',
    },
    'en-slang': {
      title: '1v9 Team Carry',
      desc: 'Breaking your back carrying slackers: Big Projects get +3 Progress, but burn 1 extra Stamina per card.',
    },
    zh: {
      title: '独力扛包',
      desc: '独自扛起小组任务: 推进大型任务额外获得 +3 进度，但每张卡多消耗 1 点精力。',
    },
    ja: {
      title: 'ワンマンキャリー',
      desc: 'グループ課題を一人で背負う: 大課題の進捗が +3 増加するが、カードごとに消費エネルギー +1。',
    },
    'es-MX': {
      title: 'Cargar el Equipo Solo',
      desc: 'Haciendo el trabajo en equipo solo: Las Tareas Grandes ganan +3 Progreso, pero cuestan 1 Energía extra.',
    },
  },
  evt_integritas_kelompok: {
    en: {
      title: 'Fair Group Integrity',
      desc: 'Workload split fairly: Study cards requiring stamina cost 1 less Stamina.',
    },
    'en-slang': {
      title: 'Based Group Work',
      desc: 'Everyone pulled their weight: Study cards cost 1 less Stamina.',
    },
    zh: {
      title: '小组分工有序',
      desc: '责任分配清晰公道: 需要消耗精力的学习卡减少 1 点精力消耗。',
    },
    ja: {
      title: '健全なチーム分担',
      desc: '公平な役割分担が完了: エネルギーを消費する学習カードのコストが 1 軽減。',
    },
    'es-MX': {
      title: 'Integridad del Equipo',
      desc: 'División justa de tareas: Las cartas de estudio ahorran 1 Energía.',
    },
  },
  evt_drama_kelompok: {
    en: {
      title: 'Group Chat Drama',
      desc: 'Awkward team climate: Study cards save 1 Stamina, but reduce Joy by 1 pt upon play.',
    },
    'en-slang': {
      title: 'Group Chat Beef',
      desc: 'Passive-aggressive tension: Study cards save 1 Stamina, but drain 1 Vibes on play.',
    },
    zh: {
      title: '小组气氛尴尬',
      desc: '组内关系微妙压抑: 学习卡节省 1 点精力，但每次打出扣除 1 点心情。',
    },
    ja: {
      title: 'グループの不和',
      desc: '気まずいチームの空気: 学習カードの消費エネルギーが 1 軽減されるが、行動ごとにやる気 -1。',
    },
    'es-MX': {
      title: 'Drama en el Equipo',
      desc: 'Tensión en el grupo: Las cartas ahorran 1 Energía, pero restan 1 Joy por acción.',
    },
  },
  evt_recharge_sosial: {
    en: {
      title: 'Social Battery Recharge',
      desc: 'Mental refreshment from old friends: Stress gains reduced by 30%, but Morning Comprehension gains drop -2 pts.',
    },
    'en-slang': {
      title: 'Homie Reset',
      desc: 'Good vibes from old buddies: Panic spikes cut by 30%, but Morning Brain Juice drops -2 pts.',
    },
    zh: {
      title: '社交充能',
      desc: '与挚友重聚心情振奋: 压力增长减少 30%，但清晨时段理解度获取减少 -2 点。',
    },
    ja: {
      title: 'ソーシャルリチャージ',
      desc: '旧友との再会でリフレッシュ: ストレス増加が 30% 緩和されるが、朝の理解度獲得が -2 減少。',
    },
    'es-MX': {
      title: 'Recarga Social',
      desc: 'Mente despejada con amigos: El Estrés sube 30% menos, pero la Comprensión matutina baja -2 pts.',
    },
  },
  evt_fokus_ulet: {
    en: {
      title: 'Resilient Discipline',
      desc: 'Sticking to desk despite boredom: Comprehension gains increased by +2 pts, but Joy drops 1 pt while studying.',
    },
    'en-slang': {
      title: 'Grit Mode',
      desc: 'Embracing the boredom: Gain +2 extra Brain Juice, but lose 1 Vibes per study session.',
    },
    zh: {
      title: '坚毅攻坚',
      desc: '耐得住枯燥独自研读: 课程理解度获得 +2 增益，但学习时心情扣除 1 点。',
    },
    ja: {
      title: '不屈の粘り強さ',
      desc: '退屈を耐え抜く自習: 理解度獲得が +2 増加するが、学習時にやる気 -1。',
    },
    'es-MX': {
      title: 'Disciplina Tenaz',
      desc: 'Estudiando con paciencia: La Comprensión sube +2 pts, pero el Joy baja 1 punto.',
    },
  },
  evt_fomo_tongkrongan: {
    en: {
      title: 'Social FOMO',
      desc: 'Distracted by friend hangouts: Minor Tasks save 1 Stamina, but reduce Joy by 1 pt.',
    },
    'en-slang': {
      title: 'Hangout FOMO',
      desc: 'Thinking about the party: Quick Snacks save 1 Stamina, but lose 1 Vibes.',
    },
    zh: {
      title: '聚会错失恐惧',
      desc: '心绪飘向朋友们的聚会: 小型任务节省 1 点精力，但心情扣除 1 点。',
    },
    ja: {
      title: '集まりのFOMO',
      desc: '楽しそうな友達の声が気になる: 小課題の消費エネルギーが 1 軽減されるが、やる気 -1。',
    },
    'es-MX': {
      title: 'FOMO de la Salida',
      desc: 'Distraído por el plan con amigos: Tareas Pequeñas ahorran 1 Energía, pero pierden 1 Joy.',
    },
  },
  evt_teknisi_mandiri: {
    en: {
      title: 'Self-Reliant Techie',
      desc: 'Hardware problems solved solo: Every study card granting comprehension awards an extra +2 Comprehension.',
    },
    'en-slang': {
      title: 'DIY Technician',
      desc: 'Fixed your own PC: Study cards buffed with +2 extra Brain Juice.',
    },
    zh: {
      title: '硬件自修达人',
      desc: '自主排除技术故障: 每张提升理解度的学习技巧卡额外奖励 +2 课程理解度。',
    },
    ja: {
      title: '自作PCエンジニア魂',
      desc: '技術的トラブルを自力解決: 理解度を伸ばす学習カードが追加で +2 理解度を付与。',
    },
    'es-MX': {
      title: 'Técnico Autónomo',
      desc: 'Problemas técnicos resueltos solo: Cada carta otorga +2 Puntos de Comprensión extra.',
    },
  },
  evt_fasilitas_lab_kampus: {
    en: {
      title: 'Campus Lab Workstation',
      desc: 'Working on stable campus rigs: Medium and Major Tasks gain +2 Progress per card.',
    },
    'en-slang': {
      title: 'Campus Lab Rig',
      desc: 'Reliable desktop power: Medium and Big Tasks score +2 Progress per card.',
    },
    zh: {
      title: '校园机房工作站',
      desc: '使用高配稳定机房设备: 中型与大型任务每张卡推进额外增加 +2 进度。',
    },
    ja: {
      title: '学内PCラボ環境',
      desc: '安定した大学のラボPCで作業: 中課題および大課題を進める際、カードごとに進捗 +2。',
    },
    'es-MX': {
      title: 'Laboratorio del Campus',
      desc: 'Computadoras estables: Tareas Medianas y Grandes reciben +2 Progreso por carta.',
    },
  },
  evt_masa_pemulihan: {
    en: {
      title: 'Convalescent Recovery',
      desc: 'Healing up from illness: Quick Rest heals +2 Joy & soothes -2 Stress extra, but Night study cards only yield 50% returns.',
    },
    'en-slang': {
      title: 'Sick Bed Healing',
      desc: 'Bouncing back from flu: Chill Out heals +2 Vibes & melts -2 Panic, but Night study gives half progress.',
    },
    zh: {
      title: '休养恢复期',
      desc: '身体初愈休养生息: 片刻休息额外恢复 +2 心情与舒缓 -2 压力，但夜晚学习仅产生 50% 收益。',
    },
    ja: {
      title: '療養回復期',
      desc: '病み上がりの養生: 小休止がやる気 +2＆ストレス -2 を追加緩和するが、夜の学習効果が50%に半減。',
    },
    'es-MX': {
      title: 'Etapa de Convalecencia',
      desc: 'Recuperándote de enfermedad: Descanso Breve da +2 Joy y -2 Estrés extra, pero la Noche rinde al 50%.',
    },
  },
  evt_adrenalin_tempur: {
    en: {
      title: 'Fighting Fever Adrenaline',
      desc: 'Pushing through sickness: Comprehension gains increase by +2 pts, but every study action drains 1 extra Stamina.',
    },
    'en-slang': {
      title: 'Flu-Game Drive',
      desc: 'Pushing through the sniffles: Gain +2 extra Brain Juice, but actions drain 1 extra Stamina.',
    },
    zh: {
      title: '抱恙作战',
      desc: '带病坚持听课研修: 课程理解度获得 +2 增益，但每次学习行动额外消耗 1 点精力。',
    },
    ja: {
      title: '闘魂アドレナリン',
      desc: '体調不良をおして奮闘: 理解度獲得が +2 増加するが、各学習行動で消費エネルギー +1。',
    },
    'es-MX': {
      title: 'Adrenalina de Combate',
      desc: 'Forzando la marcha enfermo: Ganas +2 Puntos de Comprensión, pero cada acción cuesta 1 Energía extra.',
    },
  },
  evt_tubuh_ringkih: {
    en: {
      title: 'Fragile Constitution',
      desc: 'Physical stamina drained: Study actions cost 1 extra Stamina and Joy cannot increase temporarily.',
    },
    'en-slang': {
      title: 'Running on Empty',
      desc: 'Bedridden fatigue: Study actions cost 1 extra Stamina and Vibes are frozen from rising.',
    },
    zh: {
      title: '身体虚弱',
      desc: '体力严重透支: 学习行动多耗 1 点精力，且心情暂时无法提升。',
    },
    ja: {
      title: '体力低下・虚弱',
      desc: '体力が限界に到達: 学習行動の消費エネルギーが 1 増加し、やる気が一時的に上昇不能。',
    },
    'es-MX': {
      title: 'Físico Debilitado',
      desc: 'Cuerpo exhausto: Las acciones cuestan 1 Energía extra y el Joy queda congelado.',
    },
  },
  evt_uang_saku_tebal: {
    en: {
      title: 'Thick Pocket Funds',
      desc: 'Banked overtime cash: Every Quick Rest action yields an extra +2 Joy recovery.',
    },
    'en-slang': {
      title: 'Part-Time Bag Secured',
      desc: 'Fat paycheck in pocket: Every Chill Out break restores +2 extra Vibes.',
    },
    zh: {
      title: '薪酬充盈',
      desc: '打工加班斩获额外收入: 每次执行片刻休息额外恢复 +2 心情。',
    },
    ja: {
      title: '臨時バイト収入',
      desc: '残業バイトで懐が潤う: 小休止を取るたびにやる気回復が +2 追加。',
    },
    'es-MX': {
      title: 'Bolsillo Lleno',
      desc: 'Pago extra de turno doble: Cada Descanso Breve recupera +2 Joy extra.',
    },
  },
  evt_kompak_bareng_tim: {
    en: {
      title: 'Synchronized Teamwork',
      desc: 'Cohesive group harmony: Study cards played on Major Tasks cost 1 less Stamina.',
    },
    'en-slang': {
      title: 'Flawless Team Chemistry',
      desc: 'Squad on the exact same page: Study cards on Big Projects cost 1 less Stamina.',
    },
    zh: {
      title: '同心协力',
      desc: '团队协同顺畅高效: 推进大型任务的学习技巧卡减少 1 点精力消耗。',
    },
    ja: {
      title: '抜群のチームワーク',
      desc: '息の合ったグループ作業: 大課題を推進する学習カードの消費エネルギーが 1 軽減。',
    },
    'es-MX': {
      title: 'Equipo Sincronizado',
      desc: 'Armonía y orden: Las cartas jugadas en Tareas Grandes ahorran 1 Energía.',
    },
  },
  evt_data_cepat_saji: {
    en: {
      title: 'Fast-Track Survey Data',
      desc: 'Survey quotas hit fast via giveaways: Thesis gains +2 Progress, but causes +1 Stress due to noisy sample bias.',
    },
    'en-slang': {
      title: 'Giveaway Speedrun Data',
      desc: 'Raffle paid for rapid respondents: Thesis scores +2 Progress, but adds +1 Panic over messy bias.',
    },
    zh: {
      title: '抽奖速采数据',
      desc: '有奖问卷极速集齐样本: 毕业论文推进额外获得 +2 进度，但因样本偏差隐患增加 +1 压力。',
    },
    ja: {
      title: '懸賞スピード集計',
      desc: 'ギフト券で急速回答集め: 卒論進捗が +2 増加するが、データ偏りの懸念でストレス +1。',
    },
    'es-MX': {
      title: 'Datos Rápidos con Sorteo',
      desc: 'Muestra reunida con premios: La Tesis gana +2 Progreso, pero suma +1 Estrés por posible sesgo.',
    },
  },
  evt_riset_empiris_solid: {
    en: {
      title: 'Rigorous Empirical Data',
      desc: 'Robust fieldwork validation: Every study action on Graduation Thesis awards an extra +3 Comprehension.',
    },
    'en-slang': {
      title: 'Airtight Research Fieldwork',
      desc: 'Gold-standard interview data: Every study action on Senior Thesis yields +3 extra Brain Juice.',
    },
    zh: {
      title: '扎实验证数据',
      desc: '实地调研质量过硬: 毕业论文推进时的每次学习行动额外奖励 +3 课程理解度。',
    },
    ja: {
      title: '堅実な実証研究データ',
      desc: '確かな現場データと論拠: 卒論推進時の各学習行動が追加で +3 理解度を付与。',
    },
    'es-MX': {
      title: 'Investigación Empírica Sólida',
      desc: 'Datos de campo impecables: Cada acción en la Tesis otorga +3 Puntos de Comprensión extra.',
    },
  },
  evt_pengalaman_industri: {
    en: {
      title: 'Industry Apprenticeship',
      desc: 'Hardened corporate resilience: Stress gains drop by 1 pt, but study actions cost 1 extra Stamina (daily cap 9).',
    },
    'en-slang': {
      title: 'Corporate Internship Grind',
      desc: 'Seasoned in the workplace: Panic spikes drop by 1 pt, but actions burn 1 extra Stamina (max 9).',
    },
    zh: {
      title: '名企实战磨练',
      desc: '职场历练增强抗压: 学习时压力增长减少 1 点，但因兼顾实习每次行动多耗 1 点精力 (精力上限 9)。',
    },
    ja: {
      title: '業界インターン経験',
      desc: '実社会でのメンタル鍛錬: ストレス増加が 1 緩和されるが、実務両立で消費エネルギー +1 (上限9)。',
    },
    'es-MX': {
      title: 'Experiencia Profesional',
      desc: 'Temple corporativo: El Estrés sube 1 punto menos, pero las acciones cuestan 1 Energía extra (tope 9).',
    },
  },
  evt_fokus_kelulusan: {
    en: {
      title: 'On-Time Graduation Sprint',
      desc: 'Unwavering focus on diploma: Every study action on Graduation Thesis awards an extra +3 Progress.',
    },
    'en-slang': {
      title: 'Cap & Gown Locked In',
      desc: 'Eyes on graduation stage: Every study action on Senior Thesis grants an extra +3 Progress.',
    },
    zh: {
      title: '准时毕业冲刺',
      desc: '全心全意冲刺毕业: 毕业论文推进时的每次学习行动额外增加 +3 进度。',
    },
    ja: {
      title: '定時卒業ラストスパート',
      desc: '卒業に全神経を注ぐ: 卒論推進時の各学習行動が追加で +3 進捗を付与。',
    },
    'es-MX': {
      title: 'Graduación a Tiempo',
      desc: 'Enfoque en titularse: Cada acción en la Tesis otorga +3 Progreso adicional.',
    },
  },
  evt_beasiswa_terdaftar: {
    en: {
      title: 'Scholarship Applicant',
      desc: 'Scholarship relief keeps stress down: Every day transition automatically reduces Stress by -1 for 2 days.',
    },
    'en-slang': {
      title: 'Scholarship Pending',
      desc: 'Financial peace of mind: Overnight cycle shifts automatically drop Panic by -1 for 2 days.',
    },
    zh: {
      title: '奖学金在审',
      desc: '奖学金减轻财务顾虑: 连续 2 天每次日夜交替时，压力自动减少 -1 点。',
    },
    ja: {
      title: '奨学金申請中',
      desc: '給付への安心感: 2日間のあいだ、日付変更ごとにストレスが自動で -1 緩和されます。',
    },
    'es-MX': {
      title: 'Beca Registrada',
      desc: 'Alivio financiero: Cada cambio de día reduce automáticamente el Estrés en -1 durante 2 días.',
    },
  },
  evt_disegani: {
    en: {
      title: 'Commanding Respect',
      desc: 'Assertive leadership in your team: Every study card played for 2 phases grants an extra +1 Understanding.',
    },
    'en-slang': {
      title: 'Team Respect',
      desc: 'Took charge like a boss: Every study card over the next 2 phases scores +1 extra Brain Juice.',
    },
    zh: {
      title: '备受敬重',
      desc: '展现团队领导力: 未来 2 个阶段内，每次打出的学习行动额外获得 +1 理解度。',
    },
    ja: {
      title: '一目置かれる存在',
      desc: 'リーダーシップを発揮: 2フェーズの間、各学習カードで追加の理解度 +1 を獲得。',
    },
    'es-MX': {
      title: 'Respetado por el Equipo',
      desc: 'Liderazgo firme: Cada carta de estudio durante 2 fases suma +1 de Entendimiento extra.',
    },
  },
};

export function getEventConditionDisplay(
  key: string,
  locale: string = 'id'
): EventConditionDisplayInfo {
  const base = EVENT_CONDITION_DISPLAY[key] ?? {
    title: key,
    desc: key,
    type: 'SPECIAL' as const,
  };
  if (locale === 'id') return base;
  const loc = EVENT_CONDITION_TRANSLATIONS[key]?.[locale] ?? EVENT_CONDITION_TRANSLATIONS[key]?.en;
  if (!loc) return base;
  return {
    ...base,
    title: loc.title ?? base.title,
    desc: loc.desc ?? base.desc,
  };
}
