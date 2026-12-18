// src/engine/welcomeOrientation.ts - Pure Recommender for First-Time Student Orientation
import type { CharacterId } from '../data/types';
import type { LocaleId } from '../data/locales/types';

export type DeckExperienceAnswer = 'new' | 'casual' | 'veteran';
export type PlayerGoalAnswer = 'game' | 'learn' | 'both';
export type StudyHabitAnswer = 'social' | 'night' | 'planner' | 'analytical';
export type ChallengeAnswer = 'chill' | 'balanced' | 'hardcore';

export interface OrientationAnswers {
  deckExperience: DeckExperienceAnswer;
  goal: PlayerGoalAnswer;
  studyHabit: StudyHabitAnswer;
  challenge: ChallengeAnswer;
}

export type RecommendedTutorialMode = 'interactive' | 'guidebook' | 'ready';

export interface OrientationRecommendation {
  recommendedTutorial: RecommendedTutorialMode;
  tutorialReason: string;
  recommendedCharacterId: CharacterId;
  characterReason: string;
}

export function recommendOrientationResult(
  answers: OrientationAnswers,
  locale: LocaleId = 'id'
): OrientationRecommendation {
  const isEn = locale === 'en' || locale === 'en-slang';
  const isZh = locale === 'zh';
  const isJa = locale === 'ja';
  const isEs = locale === 'es-MX';

  // 1. Determine Tutorial Mode
  let recommendedTutorial: RecommendedTutorialMode = 'interactive';
  let tutorialReason = '';

  if (answers.deckExperience === 'new') {
    recommendedTutorial = 'interactive';
    tutorialReason = isZh
      ? '推荐先花1分钟体验实操演练，手把手带你熟悉出牌与提交作业的节奏。'
      : isJa
      ? 'まずは1分間の体験シミュレーションで、カードの使い方と課題提出の流れを掴むのがおすすめです。'
      : isEs
      ? 'Como es tu primera vez con cartas de estrategia, te recomiendo probar la simulación de 1 minuto para agarrar el ritmo.'
      : isEn
      ? 'Since deckbuilding is new to you, a quick 1-minute interactive desk tour will make everything click right away.'
      : 'Karena kamu masih baru di game kartu strategi, simulasi meja belajar 1 menit bakal bikin kamu langsung paham alurnya.';
  } else if (answers.goal === 'learn') {
    recommendedTutorial = 'guidebook';
    tutorialReason = isZh
      ? '你想深入了解时间管理技巧，图文指南把各类学习法与机制都整理得很清楚。'
      : isJa
      ? '時間管理テクニックをじっくり学びたいなら、各学習法をまとめたガイドブックがぴったりです。'
      : isEs
      ? 'Como vienes a aprender técnicas de estudio reales, la Guía te explica cada método y regla con claridad.'
      : isEn
      ? 'Since you are here to learn real study techniques, the Guidebook lays out every method and mechanic clearly.'
      : 'Karena kamu ingin belajar teknik manajemen waktu beneran, Buku Panduan merangkum semua metode dan aturannya dengan rapi.';
  } else if (answers.deckExperience === 'veteran' && answers.challenge !== 'chill') {
    recommendedTutorial = 'ready';
    tutorialReason = isZh
      ? '你是策略老手了！可以直接开启第一学期，随时按右边的「帮助 [H]」查看细节即可。'
      : isJa
      ? 'カードゲーム経験者ならそのまま始めても大丈夫！迷ったらいつでも「ヘルプ [H]」で見返せます。'
      : isEs
      ? '¡Ya tienes experiencia! Puedes lanzarte directo al semestre y abrir AYUDA [H] si necesitas repasar algún detalle.'
      : isEn
      ? 'You already know the ropes! Feel free to jump straight in and press HELP [H] anytime if needed.'
      : 'Kamu sudah terbiasa main kartu strategi! Langsung saja mulai semester pertamamu, atau intip simulasi singkat kalau penasaran.';
  } else {
    recommendedTutorial = 'interactive';
    tutorialReason = isZh
      ? '建议先用1分钟实操演练热身，边玩边学最轻松！'
      : isJa
      ? 'まずは1分間の体験モードで軽くウォーミングアップするのがおすすめです！'
      : isEs
      ? 'Un recorrido rápido de 1 minuto por el escritorio es la mejor forma de calentar antes de empezar.'
      : isEn
      ? 'A 1-minute interactive warm-up on the study desk is the quickest way to get comfortable.'
      : 'Pemanasan 1 menit lewat simulasi meja belajar adalah cara paling santai buat langsung nyambung sama mekaniknya.';
  }

  // 2. Determine Recommended Character
  let recommendedCharacterId: CharacterId = 'CHR-01';
  let characterReason = '';

  const isHardcoreVeteran = answers.challenge === 'hardcore' && answers.deckExperience !== 'new';

  if (isHardcoreVeteran) {
    if (answers.studyHabit === 'social') {
      recommendedCharacterId = 'CHR-13'; // Seruni
      characterReason = isZh
        ? 'Seruni 的七格音符连爆机制充满节奏感与挑战性，非常适合喜欢高上限操作的你。'
        : isJa
        ? 'Seruniの7音符譜面と連鎖バーストは、歯ごたえのあるコンボを楽しみたいあなたにぴったりです。'
        : isEs
        ? 'Seruni combina música y combos de 7 notas con mecánicas profundas para quienes buscan un reto táctico.'
        : isEn
        ? 'Seruni’s 7-note musical staff and cascade combos offer deep tactical rewards for thrill-seekers.'
        : 'Seruni punya mekanik partitur 7 nada yang penuh ritme dan kombo mendalam buat kamu yang suka tantangan.';
    } else if (answers.studyHabit === 'analytical') {
      recommendedCharacterId = 'CHR-12'; // Pia
      characterReason = isZh
        ? 'Pia 每章调配酸碱催化剂的高风险化学反应，非常契合喜欢深度策略计算的你。'
        : isJa
        ? 'Piaの試薬調合ラボは、緻密な計算とトレードオフを楽しむ上級者向けのキャラクターです。'
        : isEs
        ? 'Pia mezcla reactivos químicos con bonos y costos estratégicos ideales para mentes analíticas.'
        : isEn
        ? 'Pia’s chapter-wide chemical reagent synthesis rewards sharp analytical planning.'
        : 'Pia meracik reaksi kimia tiap bab dengan imbal balik strategis yang pas buat kamu yang suka mikir taktis.';
    } else {
      recommendedCharacterId = 'CHR-07'; // Bhumi
      characterReason = isZh
        ? 'Bhumi 能把压力转化为动力并储存超限体力，适合喜欢在高压下逆转局势的挑战者。'
        : isJa
        ? 'Bhumiはストレスを力に変え、限界を超えたスタミナを蓄えられる挑戦的なキャラクターです。'
        : isEs
        ? 'Bhumi convierte el estrés en impulso y guarda energía extra, ideal para quienes disfrutan retos intensos.'
        : isEn
        ? 'Bhumi turns high pressure into drive and over-cap Energy, great if you thrive under intense challenges.'
        : 'Bhumi bisa mengubah tekanan stres jadi dorongan energi cadangan, cocok buat kamu yang suka tantangan intens.';
    }
  } else {
    switch (answers.studyHabit) {
      case 'night':
        recommendedCharacterId = 'CHR-02'; // Nirmala
        characterReason = isZh
          ? '和你一样，Nirmala 在安静的夜晚灵感爆发（夜间效率 1.5×），非常适合夜猫子型学习者。'
          : isJa
          ? 'あなたと同じく夜型！Nirmalaは夜フェーズの効率が1.5倍になる夜行性タイプにぴったりのキャラです。'
          : isEs
          ? 'Igual que tú, Nirmala brilla en la tranquilidad de la noche con un bono de 1.5× en sus estudios nocturnos.'
          : isEn
          ? 'Just like you, Nirmala thrives in the quiet night with a 1.5× boost to nighttime progress.'
          : 'Sama seperti kamu, Nirmala paling produktif di malam sunyi dengan bonus 1,5× hasil belajar malam hari.';
        break;
      case 'planner':
        recommendedCharacterId = 'CHR-04'; // Fabian
        characterReason = isZh
          ? 'Fabian 擅长提前规划与抗压（早晨4张手牌且截止压力减免），但记得别忘了适时休息哦！'
          : isJa
          ? 'Fabianは計画的な朝型タイプ（朝手札4枚＆締切ストレス軽減）で、きっちり進めたい人に最適です。'
          : isEs
          ? 'Fabian es súper organizado: arranca las mañanas con 4 cartas y resiste mejor la presión de fechas límite.'
          : isEn
          ? 'Fabian is a sharp planner who draws 4 cards every morning and shrugs off deadline stress.'
          : 'Fabian jago perencanaan rapi (4 kartu di pagi hari & tahan stres deadline), pas buat gaya nugasmu yang terstruktur.';
        break;
      case 'analytical':
        recommendedCharacterId = 'CHR-05'; // Divan
        characterReason = isZh
          ? 'Divan 重视深度理解而非死记硬背，每次休息还能获得额外精力与理解度加成。'
          : isJa
          ? 'Divanは本質的な理解を大切にするタイプで、休憩するたびにエネルギーと理解度が伸びます。'
          : isEs
          ? 'Divan prioriza entender a fondo cada tema y gana comprensión extra incluso al descansar.'
          : isEn
          ? 'Divan values deep conceptual mastery and gains bonus Energy and Understanding every time he rests.'
          : 'Divan mengutamakan pemahaman konsep mendalam dan dapat bonus Energi + Pemahaman tiap kali istirahat.';
        break;
      case 'social':
      default:
        recommendedCharacterId = 'CHR-01'; // Raden
        characterReason = isZh
          ? 'Raden 性格开朗、上手轻松，通过社交休息就能快速恢复心情，是开启第一学期的最佳伙伴！'
          : isJa
          ? 'Radenは親しみやすくバランス抜群！息抜きでしっかり回復できる、最初の一歩に最適な学生です。'
          : isEs
          ? 'Raden es súper equilibrado y amigable: recupera Ánimo fácilmente al socializar, ideal para empezar.'
          : isEn
          ? 'Raden is well-rounded and easy to pick up—he recovers Joy easily during breaks, ideal for your first run!'
          : 'Raden paling seimbang dan ramah pemula—mudah memulihkan Joy lewat istirahat santai, pas untuk semester pertamamu!';
        break;
    }
  }

  return {
    recommendedTutorial,
    tutorialReason,
    recommendedCharacterId,
    characterReason,
  };
}
