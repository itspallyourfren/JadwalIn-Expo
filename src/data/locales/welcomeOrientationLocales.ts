// src/data/locales/welcomeOrientationLocales.ts - 6-Language Copy for First-Time Orientation Quiz
import type { LocaleId } from './types';
import type {
  ChallengeAnswer,
  DeckExperienceAnswer,
  PlayerGoalAnswer,
  StudyHabitAnswer,
} from '../../engine/welcomeOrientation';

export interface OrientationCopy {
  headerTag: string;
  headerTitle: string;
  annaGreeting: string;
  stepCounter: string;
  backBtn: string;
  skipBtn: string;
  q1Title: string;
  q1Options: { value: DeckExperienceAnswer; label: string; sub: string }[];
  q2Title: string;
  q2Options: { value: PlayerGoalAnswer; label: string; sub: string }[];
  q3Title: string;
  q3Options: { value: StudyHabitAnswer; label: string; sub: string }[];
  q4Title: string;
  q4Options: { value: ChallengeAnswer; label: string; sub: string }[];
  resultTitle: string;
  resultSub: string;
  tutorialRecLabel: string;
  charRecLabel: string;
  startInteractiveBtn: string;
  openGuidebookBtn: string;
  startWithCharBtn: string;
  chooseSelfBtn: string;
}

const ID_COPY: OrientationCopy = {
  headerTag: 'KENALAN DULU YUK!',
  headerTitle: 'Selamat Datang di Jadwal-In!',
  annaGreeting: 'Hai! Aku Anna. Jawab 4 pertanyaan singkat ini biar aku bisa nyiapin tutorial & mahasiswa pertama yang paling cocok buatmu!',
  stepCounter: 'Pertanyaan {{step}} dari 4',
  backBtn: 'Kembali',
  skipBtn: 'Lewati, Langsung Main',
  q1Title: '1. Pernah main game kartu strategi (deckbuilding)?',
  q1Options: [
    { value: 'new', label: 'Belum pernah / masih awam', sub: 'Baru pertama kali nyobain game kartu' },
    { value: 'casual', label: 'Pernah main sesekali', sub: 'Paham dasarnya, tapi bukan pemain berat' },
    { value: 'veteran', label: 'Sudah biasa main!', sub: 'Paham konsep draw, discard, dan kombo kartu' },
  ],
  q2Title: '2. Di sini kamu lagi nyari apa nih?',
  q2Options: [
    { value: 'game', label: 'Nyobain gamenya & nikmati cerita', sub: 'Fokus seru-seruan jadi mahasiswa dulu' },
    { value: 'learn', label: 'Belajar teknik manajemen waktu beneran', sub: 'Penasaran sama strategi anti-prokrastinasi' },
    { value: 'both', label: 'Dua-duanya — main sambil belajar!', sub: 'Cari hiburan sekaligus ilmu buat kuliah nyata' },
  ],
  q3Title: '3. Kalau lagi nugas, kamu tipe orang yang gimana?',
  q3Options: [
    { value: 'social', label: 'Nyicil santai & butuh teman ngobrol', sub: 'Semangat naik kalau suasana hati terjaga' },
    { value: 'night', label: 'Kalong — aktifnya pas malam sunyi', sub: 'Pagi suka ngantuk, malam baru fokus penuh' },
    { value: 'planner', label: 'Terencana & suka jadwal rapi', sub: 'Lebih tenang kalau semua tertata dari awal' },
    { value: 'analytical', label: 'Suka mendalami konsep & taktik', sub: 'Senang mikir strategi dan paham akar materi' },
  ],
  q4Title: '4. Suka tantangan yang kayak gimana?',
  q4Options: [
    { value: 'chill', label: 'Santai dulu buat kenalan', sub: 'Mau alur yang ramah dan mudah dipahami' },
    { value: 'balanced', label: 'Seimbang, ada tegangnya tapi adil', sub: 'Cukup menantang tanpa bikin pusing duluan' },
    { value: 'hardcore', label: 'Menantang & mekanik mendalam!', sub: 'Suka mikir keras dan aturan karakter unik' },
  ],
  resultTitle: 'Rekomendasi Anna Untukmu!',
  resultSub: 'Ini bekal awal yang paling pas buat semester pertamamu:',
  tutorialRecLabel: 'SARAN PERSIAPAN AWAL',
  charRecLabel: 'MAHASISWA YANG COCOK UNTUKMU',
  startInteractiveBtn: 'Mulai Simulasi Meja (1 Menit)',
  openGuidebookBtn: 'Baca Buku Panduan',
  startWithCharBtn: 'Mulai Semester Pakai {{name}}!',
  chooseSelfBtn: 'Pilih Karakter Sendiri / Nanti Saja',
};

const EN_COPY: OrientationCopy = {
  headerTag: 'QUICK ORIENTATION',
  headerTitle: 'Welcome to Jadwal-In!',
  annaGreeting: 'Hey! I’m Anna. Answer 4 quick questions so I can match you with the best tutorial and starter student!',
  stepCounter: 'Question {{step}} of 4',
  backBtn: 'Back',
  skipBtn: 'Skip & Play',
  q1Title: '1. Have you played deckbuilding card games before?',
  q1Options: [
    { value: 'new', label: 'Never / brand new', sub: 'First time trying a strategy card game' },
    { value: 'casual', label: 'A few times casually', sub: 'I know the basics, nothing too hardcore' },
    { value: 'veteran', label: 'Yes, I’m used to them!', sub: 'Comfortable with draw piles, combos, and deck cycling' },
  ],
  q2Title: '2. What brings you to Jadwal-In! today?',
  q2Options: [
    { value: 'game', label: 'Just enjoy the game & story', sub: 'Here to experience college life and chill' },
    { value: 'learn', label: 'Learn real time-management techniques', sub: 'Interested in practical anti-procrastination habits' },
    { value: 'both', label: 'Both — play and learn!', sub: 'Fun gameplay plus real-life study tips' },
  ],
  q3Title: '3. How do you usually handle assignments?',
  q3Options: [
    { value: 'social', label: 'Steady pace & social breaks', sub: 'I do best when my mood stays upbeat' },
    { value: 'night', label: 'Night owl — peak focus after dark', sub: 'Slow in the morning, unstoppable at night' },
    { value: 'planner', label: 'Structured & loves planning ahead', sub: 'I prefer staying organized from day one' },
    { value: 'analytical', label: 'Deep thinker & tactical', sub: 'I enjoy mastering concepts and clever plays' },
  ],
  q4Title: '4. What kind of challenge do you enjoy?',
  q4Options: [
    { value: 'chill', label: 'Relaxed to get started', sub: 'Friendly pace while learning the ropes' },
    { value: 'balanced', label: 'Balanced tension, fair stakes', sub: 'Engaging without feeling overwhelming' },
    { value: 'hardcore', label: 'Deep mechanics & high stakes!', sub: 'Bring on unique character rules and tough puzzles' },
  ],
  resultTitle: 'Anna’s Pick for You!',
  resultSub: 'Here is the best way to kick off your first semester:',
  tutorialRecLabel: 'RECOMMENDED WARM-UP',
  charRecLabel: 'BEST STARTER STUDENT FOR YOU',
  startInteractiveBtn: 'Start 1-Min Desk Simulation',
  openGuidebookBtn: 'Open Guidebook',
  startWithCharBtn: 'Start Semester as {{name}}!',
  chooseSelfBtn: 'Pick Character Myself / Skip',
};

const EN_SLANG_COPY: OrientationCopy = {
  ...EN_COPY,
  headerTag: 'VIBE CHECK',
  annaGreeting: 'Yo! I’m Anna. Drop 4 quick answers so I can pair you with the right warm-up and starter character!',
  skipBtn: 'Skip, Let Me Play',
  startWithCharBtn: 'Lock In {{name}} & Start!',
  chooseSelfBtn: 'Pick Myself / Later',
};

const ZH_COPY: OrientationCopy = {
  headerTag: '新生快速匹配',
  headerTitle: '欢迎来到 Jadwal-In!',
  annaGreeting: '你好呀，我是 Anna！回答4个简短的小问题，我来为你推荐最适合的入门引导与第一位角色吧！',
  stepCounter: '第 {{step}} / 4 题',
  backBtn: '上一题',
  skipBtn: '跳过，直接开始',
  q1Title: '1. 你之前玩过卡牌构筑（Deckbuilding）游戏吗？',
  q1Options: [
    { value: 'new', label: '没玩过 / 纯新手', sub: '第一次接触策略卡牌玩法' },
    { value: 'casual', label: '偶尔玩过一点', sub: '懂基本规则，但不是重度玩家' },
    { value: 'veteran', label: '经常玩，很熟悉！', sub: '熟悉抽牌、弃牌与卡牌连携机制' },
  ],
  q2Title: '2. 你这次来主要想体验什么呢？',
  q2Options: [
    { value: 'game', label: '体验游戏乐趣与校园剧情', sub: '想轻松感受大学生活故事' },
    { value: 'learn', label: '学习真实的时间管理技巧', sub: '想了解科学高效的防拖延方法' },
    { value: 'both', label: '两者都要——边玩边学！', sub: '享受游戏的同时收获实用学习法' },
  ],
  q3Title: '3. 平时赶作业时，你属于哪种类型？',
  q3Options: [
    { value: 'social', label: '稳步推进、喜欢社交放松', sub: '保持好心情效率才高' },
    { value: 'night', label: '夜猫子——深夜才进入状态', sub: '早上犯困，夜晚灵感爆发' },
    { value: 'planner', label: '讲究规划与秩序', sub: '喜欢提前安排好一切节奏' },
    { value: 'analytical', label: '注重理解与战术思考', sub: '喜欢吃透原理并精打细算' },
  ],
  q4Title: '4. 你喜欢什么样的挑战难度？',
  q4Options: [
    { value: 'chill', label: '轻松上手，先熟悉玩法', sub: '友好节奏，稳扎稳打' },
    { value: 'balanced', label: '适度紧张，公平有趣', sub: '有策略感但不会太烧脑' },
    { value: 'hardcore', label: '高难度与深度机制！', sub: '喜欢独特角色规则与极限操作' },
  ],
  resultTitle: 'Anna 为你量身推荐！',
  resultSub: '这是最适合你开启第一学期的搭档与引导：',
  tutorialRecLabel: '推荐上手方式',
  charRecLabel: '最契合你的大学生角色',
  startInteractiveBtn: '开始1分钟实操演练',
  openGuidebookBtn: '阅读图文指南',
  startWithCharBtn: '使用 {{name}} 开启学期！',
  chooseSelfBtn: '自己选角色 / 跳过',
};

const JA_COPY: OrientationCopy = {
  headerTag: 'かんたん診断',
  headerTitle: 'Jadwal-In! へようこそ！',
  annaGreeting: 'こんにちは、アンナです！4つの簡単な質問に答えて、あなたにぴったりのチュートリアルと最初の学生を見つけよう！',
  stepCounter: '質問 {{step}} / 4',
  backBtn: '戻る',
  skipBtn: 'スキップして遊ぶ',
  q1Title: '1. デッキ構築カードゲームで遊んだことはありますか？',
  q1Options: [
    { value: 'new', label: '初めて / ほとんど未経験', sub: '戦略カードゲームは今回が最初' },
    { value: 'casual', label: 'たまに遊んだことがある', sub: '基本はわかるけどライト層' },
    { value: 'veteran', label: 'よく遊んでいる！', sub: 'ドローやコンボの仕組みに慣れている' },
  ],
  q2Title: '2. ここで何を一番楽しみたいですか？',
  q2Options: [
    { value: 'game', label: 'ゲーム性とストーリーを楽しみたい', sub: 'まずは大学生活の物語を満喫' },
    { value: 'learn', label: '実践的な時間管理術を学びたい', sub: '先延ばし対策のテクニックに興味あり' },
    { value: 'both', label: '両方！遊びながら学びたい', sub: 'ゲームの楽しさと実用スキルを両立' },
  ],
  q3Title: '3. 課題に取り組むとき、あなたはどのタイプ？',
  q3Options: [
    { value: 'social', label: 'マイペース＆息抜き重視', sub: '気分を保ちながらコツコツ進める' },
    { value: 'night', label: '夜型タイプ（深夜に本領発揮）', sub: '朝は眠いけど夜は集中力マックス' },
    { value: 'planner', label: '計画派・スケジュール重視', sub: '最初から段取りよく進めたい' },
    { value: 'analytical', label: '本質理解・タクティカル派', sub: '仕組みを理解して戦略を練るのが好き' },
  ],
  q4Title: '4. どのくらいの難易度が好みですか？',
  q4Options: [
    { value: 'chill', label: 'まずは気楽に慣れたい', sub: '優しいペースでルールを覚えたい' },
    { value: 'balanced', label: 'ほどよい緊張感とバランス', sub: '理不尽すぎず手応えのある展開' },
    { value: 'hardcore', label: '歯ごたえのある奥深い挑戦！', sub: '固有ギミックや頭を使う戦略が好き' },
  ],
  resultTitle: 'アンナのおすすめはこちら！',
  resultSub: 'あなたの1学期目にぴったりの組み合わせです：',
  tutorialRecLabel: 'おすすめの準備ガイド',
  charRecLabel: 'あなたに合うおすすめ学生',
  startInteractiveBtn: '1分体験シミュレーションへ',
  openGuidebookBtn: 'ガイドブックを読む',
  startWithCharBtn: '{{name}} で学期を始める！',
  chooseSelfBtn: '自分で選ぶ / スキップ',
};

const ES_COPY: OrientationCopy = {
  headerTag: 'ORIENTACIÓN RÁPIDA',
  headerTitle: '¡Bienvenido a Jadwal-In!',
  annaGreeting: '¡Hola! Soy Anna. Responde 4 preguntas rápidas para recomendarte el mejor tutorial y estudiante para empezar.',
  stepCounter: 'Pregunta {{step}} de 4',
  backBtn: 'Atrás',
  skipBtn: 'Omitir e Ir a Jugar',
  q1Title: '1. ¿Has jugado juegos de cartas estratégicas (deckbuilding)?',
  q1Options: [
    { value: 'new', label: 'Nunca / soy principiante', sub: 'Es mi primera vez con cartas de estrategia' },
    { value: 'casual', label: 'De vez en cuando', sub: 'Conozco lo básico, nada muy intenso' },
    { value: 'veteran', label: '¡Sí, ya tengo experiencia!', sub: 'Domino mazos, combos y ciclos de cartas' },
  ],
  q2Title: '2. ¿Qué buscas principalmente aquí?',
  q2Options: [
    { value: 'game', label: 'Disfrutar el juego y la historia', sub: 'Quiero vivir la experiencia universitaria' },
    { value: 'learn', label: 'Aprender técnicas reales de estudio', sub: 'Me interesan los hábitos contra la procrastinación' },
    { value: 'both', label: '¡Ambos — jugar y aprender!', sub: 'Diversión con consejos útiles para la vida real' },
  ],
  q3Title: '3. ¿Cómo eres cuando haces tareas?',
  q3Options: [
    { value: 'social', label: 'Tranquilo y con pausas sociales', sub: 'Rindo mejor cuando mantengo buen ánimo' },
    { value: 'night', label: 'Nocturno — me activo de noche', sub: 'Me cuesta la mañana, pero de noche vuelo' },
    { value: 'planner', label: 'Organizado y previsor', sub: 'Prefiero planear todo desde el inicio' },
    { value: 'analytical', label: 'Analítico y táctico', sub: 'Me gusta entender el fondo y armar estrategias' },
  ],
  q4Title: '4. ¿Qué tipo de reto prefieres?',
  q4Options: [
    { value: 'chill', label: 'Relajado para conocer el juego', sub: 'Un ritmo amigable para empezar' },
    { value: 'balanced', label: 'Equilibrado y justo', sub: 'Emocionante sin ser abrumador' },
    { value: 'hardcore', label: '¡Retador y con mecánicas profundas!', sub: 'Me encantan las reglas únicas y exigentes' },
  ],
  resultTitle: '¡La Recomendación de Anna!',
  resultSub: 'Así es como te conviene arrancar tu primer semestre:',
  tutorialRecLabel: 'PREPARACIÓN SUGERIDA',
  charRecLabel: 'ESTUDIANTE IDEAL PARA TI',
  startInteractiveBtn: 'Iniciar Simulación (1 Min)',
  openGuidebookBtn: 'Abrir Guía de Estudio',
  startWithCharBtn: '¡Empezar con {{name}}!',
  chooseSelfBtn: 'Elegir por mi Cuenta / Omitir',
};

export const WELCOME_ORIENTATION_COPY: Record<LocaleId, OrientationCopy> = {
  id: ID_COPY,
  en: EN_COPY,
  'en-slang': EN_SLANG_COPY,
  zh: ZH_COPY,
  ja: JA_COPY,
  'es-MX': ES_COPY,
};
