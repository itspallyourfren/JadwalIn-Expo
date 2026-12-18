import type { LocaleId } from './locales/types';

export interface MbtiCampusInsight {
  mbti: string;
  energyAndFocus: string;
  procrastinationTrap: string;
  restAffinityDesc: string;
  turnInAffinityDesc: string;
}

type LocalizedInsight = Record<LocaleId, { energyAndFocus: string; procrastinationTrap: string }>;

const MBTI_INSIGHTS: Record<string, LocalizedInsight> = {
  ENFJ: {
    id: {
      energyAndFocus: 'Ekstrovert-Intuitif (EN): Mengisi ulang tenaga lewat obrolan teman dan melihat gambaran besar makna tugas sebelum mengeksekusinya.',
      procrastinationTrap: 'Perasa-Terstruktur (FJ): Terlalu memikirkan ekspektasi orang sekitar dan takut mengecewakan, hingga kelelahan saat harus belajar sendirian larut malam.',
    },
    en: {
      energyAndFocus: 'Extraverted-Intuitive (EN): Recharges through social warmth and grasps the big-picture purpose of coursework before diving into details.',
      procrastinationTrap: 'Feeling-Judging (FJ): Overcommits to maintaining harmony and meeting expectations, draining stamina when forced into late-night solo study.',
    },
    'en-slang': {
      energyAndFocus: 'Social-Big-Picture (EN): Refills battery by hanging with the squad and locking into the main vibe of the assignment first.',
      procrastinationTrap: 'People-Pleaser Planner (FJ): Overthinks letting folks down and burns out fast if stuck grinding solo at midnight.',
    },
    zh: {
      energyAndFocus: '外向直觉 (EN)：通过朋友交流恢复精力，习惯先看清任务的宏观意义再动手推进。',
      procrastinationTrap: '情感判断 (FJ)：过于在意他人期待与关系和谐，深夜独自苦读时容易陷入焦虑与精力透支。',
    },
    ja: {
      energyAndFocus: '外向・直観 (EN)：友人との交流で気力を回復し、課題の全体像や意義を掴んでから取り組むタイプです。',
      procrastinationTrap: '感情・判断 (FJ)：周囲の期待に応えようと抱え込みやすく、深夜の単独作業では急速に消耗しがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Extrovertido-Intuitivo (EN): Recarga pilas conviviendo con amigos y prefiere entender el propósito general antes de ejecutar.',
      procrastinationTrap: 'Sentimiento-Juicio (FJ): Se presiona por cumplir expectativas ajenas y se agota rápido al estudiar solo de noche.',
    },
  },
  INFP: {
    id: {
      energyAndFocus: 'Introvert-Intuitif (IN): Ide dan refleksi mendalam mengalir paling deras dalam suasana hening tanpa gangguan hiruk-pikuk pagi.',
      procrastinationTrap: 'Perasa-Spontan (FP): Sering menunggu "mood dan inspirasi yang pas" datang, sehingga tugas terasa berat dimulai saat jadwal pagi terasa kaku.',
    },
    en: {
      energyAndFocus: 'Introverted-Intuitive (IN): Deep ideas and creative reflection flow best in quiet solitude, away from rigid morning routines.',
      procrastinationTrap: 'Feeling-Perceiving (FP): Waits for the right emotional spark or inspiration, making early-morning tasks feel sluggish to start.',
    },
    'en-slang': {
      energyAndFocus: 'Quiet-Dreamer (IN): Brain juice flows peak in late-night silence when nobody is rushing the vibe.',
      procrastinationTrap: 'Vibe-Based Procrastinator (FP): Waits for the "right mood" to hit, making morning starts feel like dragging bricks.',
    },
    zh: {
      energyAndFocus: '内向直觉 (IN)：在安静独处的氛围中灵感最旺盛，习惯用内在想象力消化知识。',
      procrastinationTrap: '情感知觉 (FP)：常依赖情绪与灵感驱动，早晨缺乏状态时容易迟迟无法动笔。',
    },
    ja: {
      energyAndFocus: '内向・直観 (IN)：静かな一人の時間に深い思考とインスピレーションが冴え渡るタイプです。',
      procrastinationTrap: '感情・知覚 (FP)：気分やひらめきが乗るのを待ちがちで、朝の決められた作業では動き出しが鈍くなります。',
    },
    'es-MX': {
      energyAndFocus: 'Introvertido-Intuitivo (IN): Sus mejores ideas fluyen en silencio nocturno, lejos de rutinas rígidas de mañana.',
      procrastinationTrap: 'Sentimiento-Percepción (FP): Suele esperar a "estar de humor" o inspirado, retrasando el arranque temprano.',
    },
  },
  ISFP: {
    id: {
      energyAndFocus: 'Introvert-Praktis (IS): Belajar paling optimal lewat sentuhan karya nyata dan eksplorasi estetika secara mandiri.',
      procrastinationTrap: 'Perasa-Spontan (FP): Standar rasa pribadi yang tinggi membuat tugas ber-target besar terasa menekan jika belum terasa "sreg" di hati.',
    },
    en: {
      energyAndFocus: 'Introverted-Sensing (IS): Learns best through hands-on crafting and personal aesthetic refinement at an unhurried pace.',
      procrastinationTrap: 'Feeling-Perceiving (FP): Personal perfectionism and reluctance to submit "unfinished-feeling" work trigger stress on heavy targets.',
    },
    'en-slang': {
      energyAndFocus: 'Hands-On Aesthete (IS): Locks in by actually making things look clean and vibey on their own terms.',
      procrastinationTrap: 'Pickiness Trap (FP): Refuses to turn in anything that feels mid, getting stressed by chunky progress bars.',
    },
    zh: {
      energyAndFocus: '内向实感 (IS)：通过亲手打磨作品与直观体验来吸收知识，注重细节质感。',
      procrastinationTrap: '情感知觉 (FP)：对作品有个人执念，面对高进度目标时容易因反复雕琢而倍感压力。',
    },
    ja: {
      energyAndFocus: '内向・感覚 (IS)：自分の手で実際に形にしながら、細部の美意識を磨くことで力を発揮します。',
      procrastinationTrap: '感情・知覚 (FP)：納得いくまで仕上げたいこだわりが強く、大きな目標に直面するとストレスを抱えがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Introvertido-Sensorial (IS): Aprende mejor creando con sus manos y cuidando cada detalle estético a su ritmo.',
      procrastinationTrap: 'Sentimiento-Percepción (FP): Su perfeccionismo artístico rechaza entregar trabajos "a medias" y sufre con metas grandes.',
    },
  },
  ENTJ: {
    id: {
      energyAndFocus: 'Ekstrovert-Intuitif (EN): Cepat membaca peluang strategis dan sigap menyusun banyak opsi eksekusi sejak awal hari.',
      procrastinationTrap: 'Pemikir-Terstruktur (TJ): Terlalu memacu target dan mengabaikan sinyal lelah tubuh hingga stamina mendadak anjlok.',
    },
    en: {
      energyAndFocus: 'Extraverted-Intuitive (EN): Spots strategic leverage early and thrives on having multiple tactical options ready each morning.',
      procrastinationTrap: 'Thinking-Judging (TJ): Over-optimizes output and ignores physical fatigue signals until energy suddenly crashes.',
    },
    'en-slang': {
      energyAndFocus: 'Boss-Mode Strategist (EN): Maps out optimal plays first thing in the morning with maximum tactical options.',
      procrastinationTrap: 'Overwork Hustler (TJ): Grinds nonstop ignoring rest signals until stamina hits a brick wall.',
    },
    zh: {
      energyAndFocus: '外向直觉 (EN)：善于在清晨迅速规划多套策略方案，以结果为导向高效推进。',
      procrastinationTrap: '思考判断 (TJ)：过度追求高效率与连轴转，忽视身体疲惫信号直到精力突然崩溃。',
    },
    ja: {
      energyAndFocus: '外向・直観 (EN)：朝から複数の戦略オプションを素早く描き、目標達成へ効率よく突き進みます。',
      procrastinationTrap: '思考・判断 (TJ)：成果を急ぐあまり休息のサインを見落とし、翌朝に急激なガス欠を起こしがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Extrovertido-Intuitivo (EN): Detecta oportunidades tácticas desde temprano y domina planeando múltiples opciones.',
      procrastinationTrap: 'Pensamiento-Juicio (TJ): Se exige de más sin parar a descansar hasta que el cuerpo cobra factura.',
    },
  },
  ESFJ: {
    id: {
      energyAndFocus: 'Ekstrovert-Praktis (ES): Menyerap ilmu dengan hangat saat terhubung dengan konteks nyata dan refleksi bermakna.',
      procrastinationTrap: 'Perasa-Terstruktur (FJ): Sulit bergerak cepat jika dipaksa mengerjakan tugas secara mekanis tanpa memahami esensi materinya.',
    },
    en: {
      energyAndFocus: 'Extraverted-Sensing (ES): Absorbs material deeply through thoughtful reflection and grounded, people-centered context.',
      procrastinationTrap: 'Feeling-Judging (FJ): Loses momentum on mechanical, rote tasks that feel disconnected from real comprehension.',
    },
    'en-slang': {
      energyAndFocus: 'Warm Scholar (ES): Absorbs lessons even while chilling as long as the material actually makes sense.',
      procrastinationTrap: 'Meaning Seeker (FJ): Slows down hard when forced to brute-force tasks without understanding the why.',
    },
    zh: {
      energyAndFocus: '外向实感 (ES)：在温和的反思与贴近现实的语境中吸收知识，连休息时也能沉淀理解。',
      procrastinationTrap: '情感判断 (FJ)：若被迫在不理解原理的情况下机械赶工，推进效率会明显受阻。',
    },
    ja: {
      energyAndFocus: '外向・感覚 (ES)：現実的な文脈や穏やかな振り返りを通じて、知識をじっくり自分のものにします。',
      procrastinationTrap: '感情・判断 (FJ)：本質を理解しないまま機械的に作業を進めることが苦手で、手が止まりがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Extrovertido-Sensorial (ES): Asimila mejor conectando la teoría con el contexto real incluso al tomar un respiro.',
      procrastinationTrap: 'Sentimiento-Juicio (FJ): Se frena cuando lo obligan a avanzar mecánicamente sin entender el fondo.',
    },
  },
  INTJ: {
    id: {
      energyAndFocus: 'Introvert-Intuitif (IN): Membangun sistem fokus sunyi (deep work) untuk membedah masalah kompleks secara efisien.',
      procrastinationTrap: 'Pemikir-Terstruktur (TJ): Kebisingan sosial dan gangguan tak terencana langsung menguras baterai mentalnya dengan cepat.',
    },
    en: {
      energyAndFocus: 'Introverted-Intuitive (IN): Builds razor-sharp deep-work systems to solve complex problems with minimal wasted energy.',
      procrastinationTrap: 'Thinking-Judging (TJ): Crowded social noise and unplanned interruptions rapidly drain mental stamina.',
    },
    'en-slang': {
      energyAndFocus: 'Deep-Work Architect (IN): Locks into silent god-mode focus and clears complex tasks with zero wasted moves.',
      procrastinationTrap: 'Social Battery Drain (TJ): Loud campus crowds zap stamina instantly, ruining the whole flow.',
    },
    zh: {
      energyAndFocus: '内向直觉 (IN)：擅长构建安静的深度专注系统，以极低能耗精准拆解复杂难题。',
      procrastinationTrap: '思考判断 (TJ)：嘈杂的社交场合会迅速耗尽心理电量，打乱原本精密的节奏。',
    },
    ja: {
      energyAndFocus: '内向・直観 (IN)：静かな集中システムを構築し、複雑な課題を最小限のエネルギーで効率よく片付けます。',
      procrastinationTrap: '思考・判断 (TJ)：騒がしい環境や社交の場では気力が急速に削られ、本来のペースを失います。',
    },
    'es-MX': {
      energyAndFocus: 'Introvertido-Intuitivo (IN): Diseña sistemas de enfoque profundo en silencio para resolver retos complejos sin desperdicio.',
      procrastinationTrap: 'Pensamiento-Juicio (TJ): El ruido social agota su batería mental al instante y rompe su concentración.',
    },
  },
  INFJ: {
    id: {
      energyAndFocus: 'Introvert-Intuitif (IN): Peka membaca pola batin sendiri dan mampu mengolah tekanan emosional menjadi ketenangan reflektif.',
      procrastinationTrap: 'Perasa-Terstruktur (FJ): Memendam tekanan di dalam pikiran hingga menumpuk; rentan kelelahan mental mendadak jika batasnya terlampaui.',
    },
    en: {
      energyAndFocus: 'Introverted-Intuitive (IN): Reads internal emotional patterns keenly and transmutes pressure into reflective insight.',
      procrastinationTrap: 'Feeling-Judging (FJ): Internalizes stress quietly until subconscious overload triggers a sudden mental shutdown.',
    },
    'en-slang': {
      energyAndFocus: 'Mind-Reader Strategist (IN): Flips inner stress into fuel while keeping a calm poker face.',
      procrastinationTrap: 'Silent Overload (FJ): Bottles up pressure until the mental meter snaps out of nowhere.',
    },
    zh: {
      energyAndFocus: '内向直觉 (IN)：敏锐察觉内在情绪波动，能将心理压力转化为深层思考的动力。',
      procrastinationTrap: '情感判断 (FJ)：习惯独自消化重压，一旦超出心理承受阈值便可能突然陷入精神过载。',
    },
    ja: {
      energyAndFocus: '内向・直観 (IN)：自身の内面の揺らぎを敏感に捉え、プレッシャーを内省的なエネルギーへ変換します。',
      procrastinationTrap: '感情・判断 (FJ)：ストレスを内側に溜め込みやすく、限界を超えると突然メンタルがパンクしがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Introvertido-Intuitivo (IN): Lee sus propios patrones internos y transforma la presión en impulso reflexivo.',
      procrastinationTrap: 'Sentimiento-Juicio (FJ): Guarda la tensión en silencio hasta que la sobrecarga mental lo frena de golpe.',
    },
  },
  ISTP: {
    id: {
      energyAndFocus: 'Introvert-Praktis (IS): Tangkas, taktis, dan sangat presisi mengeksekusi langkah nyata saat situasi berubah genting.',
      procrastinationTrap: 'Pemikir-Spontan (TP): Terbiasa menunda emosi dan mengandalkan kecepatan darurat hingga mengabaikan batas kelelahan fisik.',
    },
    en: {
      energyAndFocus: 'Introverted-Sensing (IS): Cool-headed, tactical, and razor-sharp at executing practical fixes under tight deadlines.',
      procrastinationTrap: 'Thinking-Perceiving (TP): Pushes through fatigue on sheer crisis momentum until hitting a sudden critical limit.',
    },
    'en-slang': {
      energyAndFocus: 'Clutch Tactician (IS): Stays ice-cold and executes fast practical fixes right when deadlines get spicy.',
      procrastinationTrap: 'Crisis Burnout (TP): Ignores warning lights and relies on clutch speed until hitting redline.',
    },
    zh: {
      energyAndFocus: '内向实感 (IS)：冷静务实，面对紧迫截止日能以极高精准度迅速拆解并执行任务。',
      procrastinationTrap: '思考知觉 (TP)：习惯靠临场爆发力硬扛压力，容易忽视累积的疲惫直到触发危机。',
    },
    ja: {
      energyAndFocus: '内向・感覚 (IS)：冷静かつ実践的で、締切が迫るほど鋭い手際で次々と課題を処理します。',
      procrastinationTrap: '思考・知覚 (TP)：危機的な状況での瞬発力に頼りすぎて、疲労の限界に気づくのが遅れがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Introvertido-Sensorial (IS): Frío, táctico y veloz para resolver problemas prácticos cuando el reloj aprieta.',
      procrastinationTrap: 'Pensamiento-Percepción (TP): Confía demasiado en su velocidad bajo presión e ignora el desgaste hasta el límite.',
    },
  },
  ENTP: {
    id: {
      energyAndFocus: 'Ekstrovert-Intuitif (EN): Haus tantangan intelektual, gemar mencari celah kreatif, dan cepat menghubungkan argumen lintas teori.',
      procrastinationTrap: 'Pemikir-Spontan (TP): Cepat bosan dengan rutinitas lurus; tergoda mengambil jalan pintas berisiko demi sensasi adrenalin.',
    },
    en: {
      energyAndFocus: 'Extraverted-Intuitive (EN): Thrives on intellectual debate, creative loopholes, and rapid cross-topic synthesis.',
      procrastinationTrap: 'Thinking-Perceiving (TP): Bored by steady routine; tempted by high-risk gambles and last-minute thrills.',
    },
    'en-slang': {
      energyAndFocus: 'Chaos Debater (EN): Loves finding clever loopholes and connecting wild ideas on the fly.',
      procrastinationTrap: 'Risk Junkie (TP): Gets bored of normal grinding and gambles on high-stakes shortcuts.',
    },
    zh: {
      energyAndFocus: '外向直觉 (EN)：热衷思辨与破局思维，擅长快速捕捉漏洞与跨学科灵感。',
      procrastinationTrap: '思考知觉 (TP)：容易对按部就班感到厌倦，忍不住剑走偏锋去赌高风险捷径。',
    },
    ja: {
      energyAndFocus: '外向・直観 (EN)：知的な駆け引きや創造的な抜け道を見つけるのが得意で、発想の回転が速いタイプです。',
      procrastinationTrap: '思考・知覚 (TP)：地道なルーティンに飽きやすく、スリルを求めてハイリスクな賭けに出がちです。',
    },
    'es-MX': {
      energyAndFocus: 'Extrovertido-Intuitivo (EN): Disfruta los retos mentales, busca atajos ingeniosos y conecta ideas al instante.',
      procrastinationTrap: 'Pensamiento-Percepción (TP): Se aburre con la rutina y se tienta con apuestas arriesgadas de último minuto.',
    },
  },
  INTP: {
    id: {
      energyAndFocus: 'Introvert-Intuitif (IN): Gemar merancang sistem logika mandiri dan mengotomatiskan pola kerja yang berulang.',
      procrastinationTrap: 'Pemikir-Spontan (TP): Terlalu asyik menyempurnakan sistem atau teori di kepala hingga menunda sentuhan akhir manual.',
    },
    en: {
      energyAndFocus: 'Introverted-Intuitive (IN): Loves engineering independent logic systems and automating repetitive workloads.',
      procrastinationTrap: 'Thinking-Perceiving (TP): Gets absorbed in tweaking systems and theory while delaying final manual wrap-up.',
    },
    'en-slang': {
      energyAndFocus: 'System Tinkerer (IN): Builds clever bots and logic setups so they do not have to repeat boring steps.',
      procrastinationTrap: 'Over-Tinkering (TP): Spends ages optimizing the setup and puts off the final manual 25% polish.',
    },
    zh: {
      energyAndFocus: '内向直觉 (IN)：热衷搭建独立逻辑与自动化系统，用巧劲代替重复劳动。',
      procrastinationTrap: '思考知觉 (TP)：容易沉迷于调试模型与理论细节，反而拖延最后的手动收尾。',
    },
    ja: {
      energyAndFocus: '内向・直観 (IN)：独自の論理システムや自動化を設計し、反復作業をスマートに省力化します。',
      procrastinationTrap: '思考・知覚 (TP)：仕組みの最適化に没頭しすぎて、最後の手動仕上げを後回しにしがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Introvertido-Intuitivo (IN): Ama diseñar sistemas lógicos propios y automatizar tareas repetitivas.',
      procrastinationTrap: 'Pensamiento-Percepción (TP): Se clava optimizando su sistema y pospone el toque final manual.',
    },
  },
  ESTJ: {
    id: {
      energyAndFocus: 'Ekstrovert-Praktis (ES): Tegas, terstruktur, dan semakin solid performanya saat menghadapi daftar kerja yang jelas dan terukur.',
      procrastinationTrap: 'Pemikir-Terstruktur (TJ): Kaku terhadap standar dan tahapan persetujuan; mudah tertekan bila rencana meleset dari urutan.',
    },
    en: {
      energyAndFocus: 'Extraverted-Sensing (ES): Decisive, structured, and performs stronger when tackling clear, measurable deliverables.',
      procrastinationTrap: 'Thinking-Judging (TJ): Rigid about checklists and formal sign-offs; feels intense strain when milestones slip.',
    },
    'en-slang': {
      energyAndFocus: 'Checklist Commander (ES): Locks in harder when the desk is stacked with clear, structured goals.',
      procrastinationTrap: 'Standards Stress (TJ): Hates failing formal reviews and gets tense if plans go off-script.',
    },
    zh: {
      energyAndFocus: '外向实感 (ES)：果断且条理分明，面对明确可量化的任务清单时越战越勇。',
      procrastinationTrap: '思考判断 (TJ)：极度看重规范流程与节点审批，一旦计划被打乱或受阻便压力骤增。',
    },
    ja: {
      energyAndFocus: '外向・感覚 (ES)：決断力があり計画的で、明確なタスクが積み上がるほど堅実に力を発揮します。',
      procrastinationTrap: '思考・判断 (TJ)：規律やチェック工程へのこだわりが強く、予定が狂うと強いプレッシャーを感じます。',
    },
    'es-MX': {
      energyAndFocus: 'Extrovertido-Sensorial (ES): Decidido y estructurado; rinde mejor cuando tiene metas claras y medibles.',
      procrastinationTrap: 'Pensamiento-Juicio (TJ): Muy estricto con revisiones y orden; se tensiona si algo se sale del plan.',
    },
  },
  ENFP: {
    id: {
      energyAndFocus: 'Ekstrovert-Intuitif (EN): Penuh rasa ingin tahu dan antusias bereksperimen menggabungkan berbagai ide tak terduga.',
      procrastinationTrap: 'Perasa-Spontan (FP): Terpikat oleh kemungkinan baru yang seru hingga sering lupa memperhitungkan efek sampingnya.',
    },
    en: {
      energyAndFocus: 'Extraverted-Intuitive (EN): Driven by boundless curiosity and loves blending unexpected ideas into fresh experiments.',
      procrastinationTrap: 'Feeling-Perceiving (FP): Chases exciting new combinations while overlooking practical side effects.',
    },
    'en-slang': {
      energyAndFocus: 'Mad Experimenter (EN): Always hyped to mix wild combos and see what sparks fly.',
      procrastinationTrap: 'Shiny-Idea Syndrome (FP): Gets carried away testing cool combos and forgets the side effects.',
    },
    zh: {
      energyAndFocus: '外向直觉 (EN)：充满好奇心与热情，喜欢将天马行空的点子混搭成全新实验。',
      procrastinationTrap: '情感知觉 (FP)：容易被新鲜有趣的组合吸引，却忽略了背后的连锁副作用。',
    },
    ja: {
      energyAndFocus: '外向・直観 (EN)：好奇心旺盛で、思いがけないアイデアを掛け合わせて新しい実験を楽しみます。',
      procrastinationTrap: '感情・知覚 (FP)：ワクワクする組み合わせに夢中になるあまり、副作用への備えを忘れがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Extrovertido-Intuitivo (EN): Curioso y entusiasta, disfruta mezclar ideas inesperadas para crear algo nuevo.',
      procrastinationTrap: 'Sentimiento-Percepción (FP): Se emociona probando combinaciones nuevas y olvida medir los efectos secundarios.',
    },
  },
  ESFP: {
    id: {
      energyAndFocus: 'Ekstrovert-Praktis (ES): Spontan, ekspresif, dan menikmati ritme belajar yang terasa hidup seperti irama panggung.',
      procrastinationTrap: 'Perasa-Spontan (FP): Mudah terdistraksi suasana sekitar dan enggan mengerjakan bagian yang terasa membosankan.',
    },
    en: {
      energyAndFocus: 'Extraverted-Sensing (ES): Expressive, spontaneous, and thrives when studying feels lively and rhythmic.',
      procrastinationTrap: 'Feeling-Perceiving (FP): Easily pulled by mood and atmosphere, putting off dry, repetitive tasks.',
    },
    'en-slang': {
      energyAndFocus: 'Stage Performer (ES): Vibes with lively rhythm and treats every study session like a live set.',
      procrastinationTrap: 'Mood Hopper (FP): Bails on boring prep work the second something more fun pops up.',
    },
    zh: {
      energyAndFocus: '外向实感 (ES)：热情生动，喜欢把学习过程变成充满节奏感的舞台体验。',
      procrastinationTrap: '情感知觉 (FP)：容易被当下氛围吸引，对枯燥重复的准备工作缺乏耐心。',
    },
    ja: {
      energyAndFocus: '外向・感覚 (ES)：表現力豊かで、リズムやライブ感のある学習スタイルで本領を発揮します。',
      procrastinationTrap: '感情・知覚 (FP)：その場のノリに流されやすく、単調な下準備を後回しにしがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Extrovertido-Sensorial (ES): Espontáneo y expresivo; rinde mejor cuando el estudio tiene ritmo y vida.',
      procrastinationTrap: 'Sentimiento-Percepción (FP): Se distrae con el ambiente y pospone lo que siente aburrido.',
    },
  },
  ISFJ: {
    id: {
      energyAndFocus: 'Introvert-Praktis (IS): Teliti menjaga jejak detail dan mengandalkan pengalaman masa lalu sebagai pijakan aman.',
      procrastinationTrap: 'Perasa-Terstruktur (FJ): Terlalu memikirkan kesalahan lampau (ruminasi) hingga cemas berlebih saat tekanan meningkat.',
    },
    en: {
      energyAndFocus: 'Introverted-Sensing (IS): Attentive to detail and relies on preserved past experiences as a steady anchor.',
      procrastinationTrap: 'Feeling-Judging (FJ): Ruminates over past slips and feels intense anxiety when pressure builds.',
    },
    'en-slang': {
      energyAndFocus: 'Memory Keeper (IS): Tracks every detail carefully and leans on past wins to stay grounded.',
      procrastinationTrap: 'Overthinking Loop (FJ): Gets stuck replaying past mistakes whenever stress spikes.',
    },
    zh: {
      energyAndFocus: '内向实感 (IS)：注重细节记录，善于依靠过往经验作为稳妥的参照基准。',
      procrastinationTrap: '情感判断 (FJ)：压力升高时容易反复反刍过去的遗憾，陷入过度自责与焦虑。',
    },
    ja: {
      energyAndFocus: '内向・感覚 (IS)：細部への気配りが細かく、過去の経験や記録を確かな拠り所にして進みます。',
      procrastinationTrap: '感情・判断 (FJ)：プレッシャーが高まると過去の失敗を反芻し、不安を抱え込みがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Introvertido-Sensorial (IS): Cuidadoso con los detalles y se apoya en experiencias pasadas como ancla.',
      procrastinationTrap: 'Sentimiento-Juicio (FJ): Rumia errores pasados y se llena de ansiedad cuando sube la presión.',
    },
  },
  ESTP: {
    id: {
      energyAndFocus: 'Ekstrovert-Praktis (ES): Adaptif, berani ambil peran di lapangan, dan cepat membaca dinamika situasi nyata.',
      procrastinationTrap: 'Pemikir-Spontan (TP): Gemar mengejar sensasi ekstrem dan menguji batas aturan sampai lupa menjaga keseimbangan.',
    },
    en: {
      energyAndFocus: 'Extraverted-Sensing (ES): Bold, adaptable, and quick to read real-time dynamics in the heat of action.',
      procrastinationTrap: 'Thinking-Perceiving (TP): Chases extreme intensity and pushes boundaries at the cost of stability.',
    },
    'en-slang': {
      energyAndFocus: 'Method Daredevil (ES): Reads the room fast and dives head-first into high-intensity action.',
      procrastinationTrap: 'Adrenaline Chaser (TP): Pushes every limit for maximum drama and forgets basic balance.',
    },
    zh: {
      energyAndFocus: '外向实感 (ES)：胆大灵活，善于在临场变化中迅速捕捉局势并果断出手。',
      procrastinationTrap: '思考知觉 (TP)：迷恋极限拉扯与戏剧性挑战，容易忽视日常状态的平衡。',
    },
    ja: {
      energyAndFocus: '外向・感覚 (ES)：大胆で適応力が高く、現場の空気を瞬時に読んで行動に移せます。',
      procrastinationTrap: '思考・知覚 (TP)：極端なスリルや刺激を追い求めすぎて、安定感を犠牲にしがちです。',
    },
    'es-MX': {
      energyAndFocus: 'Extrovertido-Sensorial (ES): Audaz y adaptable; lee rápido la situación real y actúa al momento.',
      procrastinationTrap: 'Pensamiento-Percepción (TP): Persigue emociones extremas y rompe límites olvidando el equilibrio.',
    },
  },
};

export function getMbtiCampusInsight(mbti: string, locale: LocaleId = 'id'): MbtiCampusInsight | undefined {
  const clean = mbti.trim().toUpperCase();
  const entry = MBTI_INSIGHTS[clean];
  if (!entry) return undefined;
  const loc = entry[locale] ?? entry.en ?? entry.id;

  const isE = clean.startsWith('E');
  const isJ = clean.endsWith('J');

  const restAffinityDesc = isE
    ? (locale === 'id' ? 'Istirahat Sosial (Kantin/Kafe/Teman) saat Stres ≥ 5: bonus -1 Stres.' :
       locale === 'zh' ? '压力 ≥ 5 时选择社交休息：额外获得 -1 压力。' :
       locale === 'ja' ? 'ストレス5以上で社交系休憩を取ると：追加でストレス -1。' :
       locale === 'es-MX' ? 'Descanso social con Estrés ≥ 5: bono de -1 Estrés.' :
       locale === 'en-slang' ? 'Social Rest while Panic ≥ 5: bonus -1 Panic.' :
       'Social Rest when Stress ≥ 5: bonus -1 Stress.')
    : (locale === 'id' ? 'Istirahat Tenang/Mandiri saat Joy ≤ 5: bonus +1 Joy.' :
       locale === 'zh' ? '愉悦 ≤ 5 时选择安静独处休息：额外获得 +1 愉悦。' :
       locale === 'ja' ? 'メンタル5以下で一人の休憩を取ると：追加でメンタル +1。' :
       locale === 'es-MX' ? 'Descanso tranquilo con Ánimo ≤ 5: bono de +1 Ánimo.' :
       locale === 'en-slang' ? 'Chill Solo Rest while Vibe ≤ 5: bonus +1 Vibe.' :
       'Quiet Solo Rest when Joy ≤ 5: bonus +1 Joy.');

  const turnInAffinityDesc = isJ
    ? (locale === 'id' ? 'Kumpul Tugas 100% dengan sisa waktu ≥ 3 babak: bonus +1 Joy.' :
       locale === 'zh' ? '剩余 ≥ 3 时段且 100% 提交任务：额外获得 +1 愉悦。' :
       locale === 'ja' ? '残り3フェーズ以上で課題を100%提出すると：追加でメンタル +1。' :
       locale === 'es-MX' ? 'Entregar al 100% con ≥ 3 fases restantes: bono de +1 Ánimo.' :
       locale === 'en-slang' ? '100% Turn-in with ≥ 3 phases left: bonus +1 Vibe.' :
       '100% Task Turn-in with ≥ 3 phases left: bonus +1 Joy.')
    : (locale === 'id' ? 'Kumpul Tugas di sisa ≤ 1 babak atau Aturan 85%: bonus -1 Stres.' :
       locale === 'zh' ? '剩余 ≤ 1 时段或 85% 突击提交任务：额外获得 -1 压力。' :
       locale === 'ja' ? '残り1フェーズ以下または85%ルールで提出すると：追加でストレス -1。' :
       locale === 'es-MX' ? 'Entregar con ≤ 1 fase o Regla del 85%: bono de -1 Estrés.' :
       locale === 'en-slang' ? 'Clutch turn-in (≤ 1 phase left or 85% Rule): bonus -1 Panic.' :
       'Clutch Turn-in (≤ 1 phase left or 85% Rule): bonus -1 Stress.');

  return {
    mbti: clean,
    energyAndFocus: loc.energyAndFocus,
    procrastinationTrap: loc.procrastinationTrap,
    restAffinityDesc,
    turnInAffinityDesc,
  };
}
