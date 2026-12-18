// src/data/annaCompanionData.ts - Square Mascot Assets & Contextual Dialogue Data
import type { GuidebookChapterId } from './locales/guidebookTypes';

export type AnnaCompanionPose = 'biasa' | 'celebrate' | 'hmm' | 'ngomong' | 'thumb';
export type AnnaBubbleTone = 'normal' | 'tip' | 'warning' | 'danger';

export const ANNA_SQUARE_SPRITES: Record<AnnaCompanionPose, string> = {
  biasa: '/assets/char/anna_square/anna biasa.png',
  celebrate: '/assets/char/anna_square/anna celebrate.png',
  hmm: '/assets/char/anna_square/anna hmm.png',
  ngomong: '/assets/char/anna_square/anna ngomong.png',
  thumb: '/assets/char/anna_square/anna thumb.png',
};

export interface AnnaSpeechEntry {
  id: string;
  category:
    | 'burnout'
    | 'apathy'
    | 'exhausted'
    | 'attendance'
    | 'lecture_reminder'
    | 'chapter_eve'
    | 'final_project'
    | 'character_tip'
    | 'potret_tip'
    | 'steady';
  pose: AnnaCompanionPose;
  tone?: AnnaBubbleTone;
  badgeText?: string;
  actionLabel?: string;
  targetChapter?: GuidebookChapterId;
  title: string;
  message: string;
}

/**
 * Tips karakter dalam game: Bahasa umum yang jelas, ramah, dan mudah dipahami oleh pemain awam
 */
export const ANNA_CHARACTER_TIPS: Record<string, { pose: AnnaCompanionPose; title: string; message: string }> = {
  'CHR-01': {
    pose: 'biasa',
    title: 'Tips untuk Raden',
    message: 'Sebagai Raden, kopi hitam dan kartu Pomodoro membantumu mencicil tugas sebelum stres menumpuk.',
  },
  'CHR-02': {
    pose: 'biasa',
    title: 'Tips untuk Nirmala',
    message: 'Nirmala punya ketelitian tinggi. Selesaikan tugas berurutan agar energimu tidak terpecah.',
  },
  'CHR-03': {
    pose: 'thumb',
    title: 'Tips untuk Celyn',
    message: 'Jadwal manggung Celyn padat! Jangan sampai Joy habis karena lupa rehat di sela-sela latihan.',
  },
  'CHR-04': {
    pose: 'ngomong',
    title: 'Tips untuk Fabian',
    message: 'Fokus bidikan kamera Fabian tajam. Manfaatkan kartu berbiaya ringan untuk menyelesaikan tugas cepat.',
  },
  'CHR-05': {
    pose: 'thumb',
    title: 'Tips untuk Divan',
    message: 'Adrenalin gaming Divan tinggi, tapi begadang berlebih bikin energi babak pagi jebol.',
  },
  'CHR-06': {
    pose: 'biasa',
    title: 'Tips untuk Sheva',
    message: 'Kalkulasi rumus Sheva presisi. Perhatikan target pemahaman matkul agar IPK tetap stabil di puncak.',
  },
  'CHR-07': {
    pose: 'thumb',
    title: 'Tips untuk Bhumi',
    message: 'Stamina Bhumi luar biasa kuat! Simpan cadangan tenaga untuk babak-babak praktikum lapangan.',
  },
  'CHR-08': {
    pose: 'ngomong',
    title: 'Tips untuk Mahika',
    message: 'Tuntutan kedokteran Mahika berat. Utamakan tugas darurat sebelum beban mental menekan pikiran.',
  },
  'CHR-09': {
    pose: 'hmm',
    title: 'Tips untuk Rendra',
    message: 'Intuisi kartu tarot Rendra misterius. Waspada saat malam tiba agar langkah belajarmu tidak meleset.',
  },
  'CHR-10': {
    pose: 'ngomong',
    title: 'Tips untuk Rasheed',
    message: 'Bantuan AI Rasheed sangat cepat, tapi jangan sampai model AI mengalami mogok di tengah babak.',
  },
  'CHR-11': {
    pose: 'biasa',
    title: 'Tips untuk Nindya',
    message: 'Desain arsitektur Nindya butuh fokus. Selesaikan draf tugas kecil agar skala terkunci terbuka rapi.',
  },
  'CHR-12': {
    pose: 'celebrate',
    title: 'Tips untuk Pia',
    message: 'Eksperimen sintesis reagen Pia seru banget! Racik ramuan di awal bab baru untuk bonus belajar optimal.',
  },
  'CHR-13': {
    pose: 'ngomong',
    title: 'Tips untuk Seruni',
    message: 'Rangkai 7 nada solmisasi di partitur agar meledak sekaligus! Perhatikan Stres agar jangan sampai Gugup Panggung.',
  },
  'CHR-14': {
    pose: 'hmm',
    title: 'Tips untuk Senja',
    message: 'Simpan kondisi prima lewat tombol Potret lebih awal sebelum krisis datang, dan kelola tugas meja agar Stres tidak melambung.',
  },
  'CHR-15': {
    pose: 'ngomong',
    title: 'Tips untuk Karsa',
    message: 'Perhatikan Topeng Dosa yang sedang aktif sebelum bertindak! Atur kapan menumpuk Id, Superego, dan kapan meredamnya dengan Ego.',
  },
};

/**
 * Lokalisasi tips in-game Anna: Bahasa umum dan jelas agar mudah dipahami di setiap bahasa
 */
export const ANNA_CHARACTER_TIPS_I18N: Record<string, Record<string, { title: string; message: string }>> = {
  'CHR-01': {
    en: { title: 'Tips for Raden', message: 'As Raden, black coffee and Pomodoro cards keep your tasks chipped away before stress accumulates.' },
    'en-slang': { title: 'Tips for Raden', message: 'As Raden, black coffee and Pomodoro cards keep your tasks chipped away before stress stacks up.' },
    zh: { title: '给拉登的建议', message: '作为拉登，黑咖啡与番茄钟卡牌能助你在压力堆积之前稳扎稳打分步推进任务。' },
    ja: { title: 'ラーデンへのヒント', message: 'ラーデンとして、ブラックコーヒーとポモドーロを活用し、ストレスが溜まる前に少しずつ課題を片付けましょう。' },
    'es-MX': { title: 'Consejo para Raden', message: 'Como Raden, el café negro y las cartas de Pomodoro te ayudan a avanzar antes de que el estrés se acumule.' },
  },
  'CHR-02': {
    en: { title: 'Tips for Nirmala', message: 'Nirmala has exceptional precision. Finish tasks sequentially so your energy does not scatter.' },
    'en-slang': { title: 'Tips for Nirmala', message: 'Nirmala has crazy precision. Knock out tasks in order so your energy stays locked in.' },
    zh: { title: '给尼尔玛拉的建议', message: '尼尔玛拉思维极度缜密。按部就班逐一完成任务，避免精力分散。' },
    ja: { title: 'ニルマラへのヒント', message: 'ニルマラは極めて緻密です。エネルギーが分散しないよう、課題を一つずつ順番に片付けましょう。' },
    'es-MX': { title: 'Consejo para Nirmala', message: 'Nirmala es muy meticulosa. Termina las tareas en orden para no dispersar tu energía.' },
  },
  'CHR-03': {
    en: { title: 'Tips for Celyn', message: 'Celyn has a packed gig schedule! Do not let Joy drop to zero by skipping breaks between rehearsals.' },
    'en-slang': { title: 'Tips for Celyn', message: "Celyn's gig schedule is packed! Don't let Joy hit zero by skipping breaks between rehearsals." },
    zh: { title: '给塞琳的建议', message: '塞琳的演出日程排得满满当当！排练间隙务必适度休息，别让心情彻底见底。' },
    ja: { title: 'セリンへのヒント', message: 'セリンのスケジュールは過密です！練習の合間に息抜きを忘れず、やる気を切らさないようにしましょう。' },
    'es-MX': { title: 'Consejo para Celyn', message: '¡La agenda de Celyn está llena! No dejes que el Ánimo caiga a cero olvidando descansar entre ensayos.' },
  },
  'CHR-04': {
    en: { title: 'Tips for Fabian', message: 'Fabian has a sharp lens focus. Leverage low-cost cards to clear tasks swiftly.' },
    'en-slang': { title: 'Tips for Fabian', message: "Fabian's lens focus is super sharp. Leverage low-cost cards to speedrun tasks." },
    zh: { title: '给法比安的建议', message: '法比安的镜头聚焦十分敏锐。善用低费用卡牌高效迅速地完成任务。' },
    ja: { title: 'ファビアンへのヒント', message: 'ファビアンの集中力は鋭利です。低コストのカードを活用して素早く課題を片付けましょう。' },
    'es-MX': { title: 'Consejo para Fabian', message: 'El enfoque de Fabian es muy certero. Aprovecha cartas de bajo costo para despejar tareas rápido.' },
  },
  'CHR-05': {
    en: { title: 'Tips for Divan', message: 'Divan has high gaming adrenaline, but excessive late-night gaming ruins morning energy.' },
    'en-slang': { title: 'Tips for Divan', message: 'Divan has wild gamer adrenaline, but excessive late-night grinding wrecks morning energy.' },
    zh: { title: '给迪万的建议', message: '迪万的游戏肾上腺素很高，但过度熬夜通宵会重创早晨的体能。' },
    ja: { title: 'ディヴァンへのヒント', message: 'ディヴァンのゲーム熱は高いですが、夜更かしのしすぎは翌朝のエネルギーを壊滅させます。' },
    'es-MX': { title: 'Consejo para Divan', message: 'La adrenalina gamer de Divan es alta, pero desvelarse demasiado arruinará tu energía por la mañana.' },
  },
  'CHR-06': {
    en: { title: 'Tips for Sheva', message: 'Sheva has precise formula calculations. Watch course Understanding goals to keep your GPA at the top.' },
    'en-slang': { title: 'Tips for Sheva', message: 'Sheva has laser-sharp calculations. Watch course Understanding goals to keep your GPA peak.' },
    zh: { title: '给谢瓦的建议', message: '谢瓦的公式推演极度精准。时刻关注课程理解度目标，以确保 GPA 稳居榜首。' },
    ja: { title: 'シェヴァへのヒント', message: 'シェヴァの計算は正確無比です。GPAをトップに保つため、各科目の理解度目標に目を配りましょう。' },
    'es-MX': { title: 'Consejo para Sheva', message: 'Los cálculos de Sheva son exactos. Cuida la Comprensión de las materias para mantener tu promedio en la cima.' },
  },
  'CHR-07': {
    en: { title: 'Tips for Bhumi', message: 'Bhumi has immense stamina! Save energy reserves for grueling fieldwork and lab phases.' },
    'en-slang': { title: 'Tips for Bhumi', message: 'Bhumi has insane stamina! Bank energy reserves for heavy fieldwork phases.' },
    zh: { title: '给布米的建议', message: '布米的耐力极其强韧！为野外田野调查与繁重的实验阶段储存好备用体力。' },
    ja: { title: 'ブミへのヒント', message: 'ブミの体力は驚異的です！過酷な野外実習や実験フェーズに備えて予備体力を温存しましょう。' },
    'es-MX': { title: 'Consejo para Bhumi', message: '¡La resistencia de Bhumi es increíble! Guarda reservas de energía para las prácticas de campo.' },
  },
  'CHR-08': {
    en: { title: 'Tips for Mahika', message: 'Mahika faces heavy medical demands. Prioritize urgent tasks before mental burden crushes your mind.' },
    'en-slang': { title: 'Tips for Mahika', message: 'Mahika faces brutal med school demands. Prioritize urgent tasks before mental burden crushes you.' },
    zh: { title: '给玛希卡的建议', message: '玛希卡的医学课业极为沉重。在心理负担压垮思绪之前，优先处理紧急任务。' },
    ja: { title: 'マヒカへのヒント', message: 'マヒカの医学部の課題は過酷です。精神的負担に押しつぶされる前に緊急課題を優先しましょう。' },
    'es-MX': { title: 'Consejo para Mahika', message: 'La exigencia médica de Mahika es pesada. Prioriza las tareas urgentes antes de que la carga mental te abrume.' },
  },
  'CHR-09': {
    en: { title: 'Tips for Rendra', message: 'Rendra has mysterious tarot intuition. Stay cautious when night falls so your study steps do not falter.' },
    'en-slang': { title: 'Tips for Rendra', message: "Rendra's tarot intuition is super mysterious. Stay alert at night so your grind doesn't slip." },
    zh: { title: '给伦德拉的建议', message: '伦德拉的塔罗直觉神秘莫测。夜幕降临时务必谨慎，以免学习步调出现差错。' },
    ja: { title: 'レンドラへのヒント', message: 'レンドラのタロットの直感は謎に満ちています。夜が訪れたら慎重に立ち回り、足元をすくわれないように。' },
    'es-MX': { title: 'Consejo para Rendra', message: 'La intuición del tarot de Rendra es un misterio. Ten cuidado al caer la noche para no dar pasos en falso.' },
  },
  'CHR-10': {
    en: { title: 'Tips for Rasheed', message: 'Rasheed has blazing fast AI assistance, but do not let your AI model stall mid-phase.' },
    'en-slang': { title: 'Tips for Rasheed', message: "Rasheed's AI co-pilot is blazing fast, but don't let your AI model crash mid-phase." },
    zh: { title: '给拉希德的建议', message: '拉希德的 AI 辅助迅疾如风，但千万不要让 AI 模型在阶段中途出现故障。' },
    ja: { title: 'ラシードへのヒント', message: 'ラシードのAIアシストは超高速ですが、フェーズの途中でAIモデルが停止しないよう注意を。' },
    'es-MX': { title: 'Consejo para Rasheed', message: 'La asistencia de IA de Rasheed es veloz, pero no dejes que el modelo de IA se detenga a mitad de fase.' },
  },
  'CHR-11': {
    en: { title: 'Tips for Nindya', message: 'Nindya requires deep architectural focus. Finish small draft tasks to neatly unlock scale locks.' },
    'en-slang': { title: 'Tips for Nindya', message: 'Nindya needs deep architecture focus. Clear small drafts to crack open scale locks.' },
    zh: { title: '给宁迪雅的建议', message: '宁迪雅的建筑设计需要高度专注。先完成小型草图任务，以利落解锁被限制的大型图纸。' },
    ja: { title: 'ニンディヤへのヒント', message: 'ニンディヤの建築設計には深い集中が必要です。小規模な下書き課題を片付けてスケールロックを解除しましょう。' },
    'es-MX': { title: 'Consejo para Nindya', message: 'El diseño arquitectónico de Nindya exige concentración. Termina borradores pequeños para desbloquear escalas.' },
  },
  'CHR-12': {
    en: { title: 'Tips for Pia', message: 'Pia has exhilarating reagent synthesis! Mix lab formulas at chapter starts for optimal study boosts.' },
    'en-slang': { title: 'Tips for Pia', message: "Pia's reagent synthesis is so wild! Brew formulas at chapter starts for maximum study buffs." },
    zh: { title: '给皮亚的建议', message: '皮亚的化学试剂合成趣味十足！在章节伊始调配实验配方，获取最理想的学习增益。' },
    ja: { title: 'ピアへのヒント', message: 'ピアの試薬合成実験は最高に刺激的！章の始まりに調合を行い、最適な勉強ボーナスを獲得しましょう。' },
    'es-MX': { title: 'Consejo para Pia', message: '¡La síntesis de reactivos de Pia es emocionante! Prepara fórmulas al inicio del capítulo para un impulso óptimo.' },
  },
  'CHR-13': {
    en: { title: 'Tips for Seruni', message: 'Stack 7 solfège notes on your score to trigger a massive burst! Keep Stress below 10 to avoid Stage Fright.' },
    'en-slang': { title: 'Tips for Seruni', message: 'Fill up the 7-note staff for a mega burst drop! Keep Panic away from 10 or Stage Freeze stops the music.' },
    zh: { title: '给瑟鲁妮的建议', message: '集齐 7 个唱名音符即可引爆乐谱大爆发！注意将压力压在 10 以下，避免触发舞台怯场。' },
    ja: { title: 'セルニへのヒント', message: '7つの音符を楽譜に集めて大爆発を起こそう！ストレス10の舞台あがり症には要注意。' },
    'es-MX': { title: 'Consejo para Seruni', message: '¡Llena la partitura de 7 notas para detonar una explosión musical! Cuida que el Estrés no toque 10.' },
  },
  'CHR-14': {
    en: { title: 'Tips for Senja', message: 'Snap golden moments early into your Album before crisis hits, and avoid overcrowding your study desk.' },
    'en-slang': { title: 'Tips for Senja', message: 'Snap good frames into your Album early before disaster hits, and do not cram too many quests on the desk.' },
    zh: { title: '给森贾的建议', message: '趁状态良好时尽早将黄金时刻拍入相册以备危机回溯，并尽量别在书桌放满 3 个任务。' },
    ja: { title: 'センジャへのヒント', message: '調子が良いうちに早めにアルバムへ撮影しておき、机に課題を詰め込みすぎないよう気をつけましょう。' },
    'es-MX': { title: 'Consejo para Senja', message: 'Fotografía tus mejores momentos temprano antes de la crisis y evita saturar el escritorio con 3 tareas.' },
  },
  'CHR-15': {
    en: { title: 'Tips for Karsa', message: 'Always check your active Sin Mask before acting! Balance Id masks, Superego clean cards, and Ego recovery for Finale Performance.' },
    'en-slang': { title: 'Tips for Karsa', message: 'Read your active Sin Mask carefully before committing! Balance Id masks, Superego plays, and Ego breaks to ace Finale Performance.' },
    zh: { title: '给卡尔萨的建议', message: '行动前先看清当前佩戴的七宗罪面具！平衡本我面具、超我常规牌与自我休整，迎接终章演出爆发。' },
    ja: { title: 'カルサへのヒント', message: '行動前に現在装着中の大罪マスクを要確認！イドの仮面・超自我・自我のバランスを整えてフィナーレに挑もう。' },
    'es-MX': { title: 'Consejo para Karsa', message: '¡Revisa tu Máscara activa antes de actuar! Equilibra Id, Superyó y Yo para dominar el Finale Performance.' },
  },
};
