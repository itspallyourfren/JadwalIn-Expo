// src/engine/annaCompanion.ts - Pure Contextual Evaluator for Reactive Anna Companion
import jadwalJson from '../data/jadwal_kuliah.json';
import type { ActiveRunState, CharacterId, Phase } from '../data/types';
import type { LocaleId } from '../data/locales/types';
import {
  ANNA_CHARACTER_TIPS,
  ANNA_CHARACTER_TIPS_I18N,
  type AnnaSpeechEntry,
} from '../data/annaCompanionData';
import { tCourse, tPhase } from './i18n';

const NEXT_PHASE_MAP: Record<Phase, { nextPhase: Phase; cycleDelta: number }> = {
  Pagi: { nextPhase: 'Siang', cycleDelta: 0 },
  Siang: { nextPhase: 'Sore', cycleDelta: 0 },
  Sore: { nextPhase: 'Malam', cycleDelta: 0 },
  Malam: { nextPhase: 'Pagi', cycleDelta: 1 },
};

const findUpcomingLectureCourse = (
  characterId: CharacterId,
  cycle: number,
  phase: Phase
): { nextCycle: number; nextPhase: Phase; course: string } | null => {
  const { nextPhase, cycleDelta } = NEXT_PHASE_MAP[phase];
  const nextCycle = cycle + cycleDelta;
  if (nextCycle > 16) return null;
  const match = (
    jadwalJson as Array<{
      characterId: string;
      course: string;
      activeCycles: string;
      phase: string;
      sessionType: string;
    }>
  ).find(
    (j) =>
      j.characterId === characterId &&
      j.phase === nextPhase &&
      j.sessionType.includes('Playable') &&
      Boolean(j.activeCycles?.match(/\d+/g)?.includes(String(nextCycle)))
  );
  return match ? { nextCycle, nextPhase, course: match.course } : null;
};

const PHASE_ORDER: Record<Phase, number> = {
  Pagi: 0,
  Siang: 1,
  Sore: 2,
  Malam: 3,
};

/**
 * Menghitung selisih jarak babak absolut antara dua titik waktu run
 */
export const getBabakDifference = (
  c1: number,
  p1: Phase,
  c2: number,
  p2: Phase
): number => {
  const t1 = (c1 - 1) * 4 + PHASE_ORDER[p1];
  const t2 = (c2 - 1) * 4 + PHASE_ORDER[p2];
  return Math.abs(t2 - t1);
};

/**
 * Mengevaluasi apakah Anna harus berbicara secara otomatis di babak saat ini.
 * Mengembalikan objek pesan dan pose jika kondisi terpenuhi, atau null jika masih dalam cooldown / hening.
 * Bahasa in-game dijaga tetap umum, lugas, dan mudah dipahami oleh pemain.
 */
export const evaluateAnnaCompanionSpeech = (
  run: ActiveRunState,
  lastSpeechBabak: { cycle: number; phase: Phase } | null,
  alreadyTriggeredSet: Set<string> = new Set(),
  locale: string = 'id'
): AnnaSpeechEntry | null => {
  const { stats, absenceCount, activeTasks, cycle, phase, characterId } = run;

  const isEn = locale === 'en' || locale === 'en-slang';
  const isSlang = locale === 'en-slang';
  const isZh = locale === 'zh';
  const isJa = locale === 'ja';
  const isEs = locale === 'es-MX';

  // Jarak babak sejak Anna terakhir kali berbicara
  const babakDiff = lastSpeechBabak
    ? getBabakDifference(lastSpeechBabak.cycle, lastSpeechBabak.phase, cycle, phase)
    : 999;

  // 1. Kondisi Darurat Ekstrim (Bypass Cooldown Normal jika Stres >= 9 atau Joy = 0 streak >= 2)
  if (stats.stress >= 9) {
    const key = `burnout-severe-${cycle}`;
    if (!alreadyTriggeredSet.has(key)) {
      const streak = run.burnoutStreak ?? 0;
      const badgeText = isZh
        ? `🚨 过劳危险 · 压力 ${stats.stress}/10 (${streak}/3 回合)`
        : isJa
        ? `🚨 過労危険 · ストレス ${stats.stress}/10 (${streak}/3 ターン)`
        : isEs
        ? `🚨 PELIGRO BURNOUT · ESTRÉS ${stats.stress}/10 (${streak}/3)`
        : isEn
        ? `🚨 BURNOUT DANGER · STRESS ${stats.stress}/10 (${streak}/3)`
        : `🚨 BAHAYA BURNOUT · STRES ${stats.stress}/10 (${streak}/3 BABAK)`;
      return {
        id: key,
        category: 'burnout',
        pose: 'hmm',
        tone: 'danger',
        badgeText,
        actionLabel: isZh ? '紧急指南' : isJa ? '緊急対策' : isEs ? 'Ver Solución' : isEn ? 'Emergency Guide' : 'Solusi Darurat',
        targetChapter: 'vitals',
        title: isZh ? '压力极度过载！' : isJa ? '危機的ストレス過負荷！' : isEs ? '¡Sobrecarga Crítica de Estrés!' : isEn ? 'Critical Stress Overload!' : 'Beban Stres Kritis!',
        message: isZh ? '你的头脑快要爆炸了！千万别熬夜硬撑，赶快抽空休息一下以免彻底倒下。' : isJa ? '頭がパンクしそうです！徹夜は絶対に避け、倒れる前に少し息抜きをしてください。' : isEs ? '¡Tu cabeza está echando humo! No te desveles a la fuerza, descansa un poco antes de colapsar.' : isEn ? 'Your head is burning up! Do not pull an all-nighter, take a breather before you collapse.' : 'Kepalamu panas banget! Jangan nekat begadang, luangkan rehat sejenak biar nggak tumbang (Stres 10 3 babak = Kalah).',
      };
    }
  }

  if (stats.joy === 0 && (run.apathyStreak ?? 0) >= 2) {
    const key = `apathy-severe-${cycle}`;
    if (!alreadyTriggeredSet.has(key)) {
      const streak = run.apathyStreak ?? 0;
      return {
        id: key,
        category: 'apathy',
        pose: 'hmm',
        tone: 'danger',
        badgeText: isZh
          ? `🚨 厌学危险 · 兴致 0 (${streak}/4 回合)`
          : isJa
          ? `🚨 無気力危険 · やる気 0 (${streak}/4 ターン)`
          : isEs
          ? `🚨 PELIGRO APATÍA · ÁNIMO 0 (${streak}/4)`
          : isEn
          ? `🚨 APATHY DANGER · JOY 0 (${streak}/4)`
          : `🚨 BAHAYA APATIS · JOY 0 (${streak}/4 BABAK)`,
        actionLabel: isZh ? '查看败北条件' : isJa ? '敗北条件を確認' : isEs ? 'Ver Reglas' : isEn ? 'Check Defeat Rules' : 'Cek Syarat Kalah',
        targetChapter: 'vitals',
        title: isZh ? '兴致彻底归零警告！' : isJa ? 'やる気ゼロ危機！' : isEs ? '¡Ánimo en Cero Crítico!' : isEn ? 'Zero Joy Critical!' : 'Bahaya Apatis Kritis!',
        message: isZh ? '连续4回合兴致为0会直接厌学退学！快用提升兴致的休息或卡牌救场。' : isJa ? '4ターン連続でやる気が0になると退学になります！今すぐ回復カードや休憩を使いましょう。' : isEs ? '¡4 turnos seguidos con Ánimo en 0 causan derrota! Usa cartas o descansos que suban tu Ánimo.' : isEn ? 'Staying at 0 Joy for 4 turns triggers Apathy defeat! Recover Joy immediately.' : 'Awas! Jika Joy bertahan di 0 selama 4 babak berturut-turut, kamu akan tumbang karena Apatis. Segera pulihkan Joy!',
      };
    }
  }

  // Cooldown Normal: minimal jeda 3 babak agar tidak cerewet
  if (babakDiff < 3) {
    return null;
  }

  // 2. Presensi Kampus Goyah (Bolos = 1)
  if (absenceCount === 1) {
    const key = `absence-warn-${absenceCount}`;
    if (!alreadyTriggeredSet.has(key)) {
      return {
        id: key,
        category: 'attendance',
        pose: 'hmm',
        tone: 'danger',
        badgeText: isZh ? '🚨 旷课 1/2 次 · 再旷即退学' : isJa ? '🚨 欠席 1/2 回 · 次で退学' : isEs ? '🚨 FALTAS 1/2 · 1 MÁS = BAJA' : isEn ? '🚨 ABSENCE 1/2 · NEXT = EXPELLED' : '🚨 BOLOS 1/2 · 1X LAGI = DROP OUT',
        actionLabel: isZh ? '查看出勤规则' : isJa ? '出席ルール' : isEs ? 'Ver Asistencia' : isEn ? 'Attendance Rules' : 'Aturan Kuliah',
        targetChapter: 'lectures',
        title: isZh ? '考勤出勤预警' : isJa ? '出席日数が危険！' : isEs ? 'Asistencia en Peligro' : isEn ? 'Attendance Shaky' : 'Presensi Kuliah Goyah',
        message: isZh ? '你已经有了一次旷课警告。小心点，再旷一次课就会直接被学校退学开除！' : isJa ? 'すでに欠席が1回ついています。気をつけて、もう1回休むと退学処分になってしまいますよ！' : isEs ? 'Ya tienes 1 falta roja. ¡Cuidado, faltar a una clase más puede causar tu expulsión del campus!' : isEn ? 'You got 1 red absence warning. Be careful, skipping one more class will get you expelled!' : 'Kamu sudah dapat 1 tanda presensi merah. Hati-hati ya, bolos sekali lagi bisa langsung dikeluarkan dari kampus!',
      };
    }
  }

  // 3. Stres Tinggi (Ambang Stres >= 8)
  if (stats.stress >= 8) {
    const key = `stress-high-${cycle}`;
    if (!alreadyTriggeredSet.has(key)) {
      return {
        id: key,
        category: 'burnout',
        pose: 'hmm',
        tone: 'warning',
        badgeText: isZh ? '⚠️ 压力预警 · 8+/10' : isJa ? '⚠️ ストレス警戒 · 8+/10' : isEs ? '⚠️ ESTRÉS ALTO · 8+/10' : isEn ? '⚠️ VITALS WARNING · HIGH STRESS' : '⚠️ WASPADA VITALITAS · STRES TINGGI',
        actionLabel: isZh ? '查看生命体征' : isJa ? 'バイタル解説' : isEs ? 'Ver Signos Vitales' : isEn ? 'Check Vitals Guide' : 'Cek Syarat Kalah',
        targetChapter: 'vitals',
        title: isZh ? '压力接近临界！' : isJa ? 'ストレスが限界間近！' : isEs ? 'Estrés al Límite' : isEn ? 'Stress Nearing the Limit' : 'Stres Mendekati Batas',
        message: isZh ? '你的压力太高了。如果有舒缓心情的卡牌或休息时间，现在就用上吧。' : isJa ? 'ストレスが高まっています。心を落ち着けるカードや休息の時間があれば、今すぐ使いましょう。' : isEs ? 'Tu nivel de estrés es muy alto. Si tienes cartas para calmarte o tiempo de descanso, úsalos ahora.' : isEn ? 'Your stress is getting dangerously high. If you have calming cards or time to rest, use them now.' : 'Tingkat stresmu tinggi. Kalau ada kartu penenang pikiran atau waktu rehat, pakai sekarang yuk.',
      };
    }
  }

  // 4. Energi Kritis (<= 2)
  if (stats.energy <= 2) {
    const key = `energy-low-${cycle}`;
    if (!alreadyTriggeredSet.has(key)) {
      return {
        id: key,
        category: 'exhausted',
        pose: 'thumb',
        tone: 'warning',
        badgeText: isZh ? '⚠️ 体力告急' : isJa ? '⚠️ スタミナ不足' : isEs ? '⚠️ ENERGÍA BAJA' : isEn ? '⚠️ LOW ENERGY WARNING' : '⚠️ WASPADA ENERGI TIPIS',
        actionLabel: isZh ? '休息指南' : isJa ? '休憩ガイド' : isEs ? 'Guía de Descanso' : isEn ? 'Rest Guide' : 'Tips Istirahat',
        targetChapter: 'rest',
        title: isZh ? '精力即将耗尽' : isJa ? 'バッテリー残量わずか！' : isEs ? 'Batería Casi Vacía' : isEn ? 'Battery Almost Drained' : 'Tenaga Nyaris Habis!',
        message: isZh ? '你的体力所剩无几了。赶快休息一下，否则强力卡牌会因为能量不足而无法使用。' : isJa ? '体力がほとんど残っていません。エネルギー不足で強力なテクニックが使えなくなる前に、ひと休みしましょう。' : isEs ? 'Te queda muy poca energía. Tómate un descanso breve antes de que tus mejores cartas se bloqueen.' : isEn ? 'Your stamina is running low. Take a quick rest before your best technique cards lock due to lack of energy.' : 'Tenagamu tinggal sedikit. Ambil rehat sejenak sebelum kartu teknik bagusmu terkunci karena kekurangan energi.',
      };
    }
  }

  // 5. Joy Kritis (<= 2)
  if (stats.joy <= 2) {
    const key = `joy-low-${cycle}`;
    if (!alreadyTriggeredSet.has(key)) {
      return {
        id: key,
        category: 'apathy',
        pose: 'thumb',
        tone: 'warning',
        badgeText: isZh ? '⚠️ 兴致过低' : isJa ? '⚠️ やる気低下' : isEs ? '⚠️ ÁNIMO BAJO' : isEn ? '⚠️ LOW JOY WARNING' : '⚠️ WASPADA JOY RENDAH',
        actionLabel: isZh ? '查看生命体征' : isJa ? 'バイタル解説' : isEs ? 'Ver Signos Vitales' : isEn ? 'Check Vitals Guide' : 'Cek Syarat Kalah',
        targetChapter: 'vitals',
        title: isZh ? '士气持续低落' : isJa ? 'モチベーション低下中' : isEs ? 'Ánimo Apagado' : isEn ? 'Morale Fading' : 'Semangat Meredup',
        message: isZh ? '学业固然重要，但也别忘了适当放松娱乐。心情耗尽可是会导致彻底厌学罢工的！' : isJa ? '勉強も大切ですが、少しの息抜きも忘れずに。やる気がゼロになると勉強拒否に陥ってしまいます！' : isEs ? 'El estudio es importante, pero no olvides distraerte un poco. ¡Quedarte sin Ánimo te llevará a la huelga!' : isEn ? 'Studying is important, but do not forget small joys. Depleted Joy can cause an academic strike!' : 'Kuliah emang penting, tapi jangan lupa hiburan kecil. Joy yang habis bisa bikin kamu mogok belajar!',
      };
    }
  }

  // 5.5 First-Time Task 100% Ready Tip (Learn-by-Playing)
  const readyTask = activeTasks.find((t) => t.status === 'ACTIVE' && t.progress >= t.targetProgress);
  if (readyTask) {
    const key = 'first-ready-task-tip';
    if (!alreadyTriggeredSet.has(key)) {
      return {
        id: key,
        category: 'steady',
        pose: 'celebrate',
        tone: 'tip',
        badgeText: isZh ? '💡 校园贴士 · 任务已完成' : isJa ? '💡 キャンパスヒント · 課題完了' : isEs ? '💡 TIP · TAREA LISTA' : isEn ? '💡 CAMPUS TIP · TASK READY' : '💡 TIPS KAMPUS · TUGAS SIAP KUMPUL',
        actionLabel: isZh ? '任务指南' : isJa ? '課題ガイド' : isEs ? 'Guía de Tareas' : isEn ? 'Task Guide' : 'Buka Panduan Tugas',
        targetChapter: 'tasks',
        title: isZh ? '可以提交作业了！' : isJa ? '課題を提出できます！' : isEs ? '¡Tarea Lista para Entregar!' : isEn ? 'Assignment Ready to Turn In!' : 'Tugas Sudah 100%!',
        message: isZh ? '书桌上的任务进度已达100%！点击任务旁的“立即提交！”就能立刻卸下心理负担。' : isJa ? '机の課題が100%になりました！横の「今すぐ提出！」を押すとメンタル負担がすぐ軽くなります。' : isEs ? '¡Una tarea en tu escritorio llegó al 100%! Pícale a "¡Entregar Ahora!" para bajar tu Carga Mental.' : isEn ? 'An assignment on your desk hit 100%! Click "Turn In Now!" beside it to immediately lift Mental Burden.' : 'Tugas di mejamu sudah 100%! Klik "Kumpulkan Sekarang!" di samping kartu tugas agar Beban Pikiran langsung turun.',
      };
    }
  }

  // 6. Pengingat Akhir Chapter (Cycle 4, 8, 12 babak Malam)
  if ((cycle === 4 || cycle === 8 || cycle === 12) && phase === 'Malam') {
    const key = `chapter-eve-${cycle}`;
    if (!alreadyTriggeredSet.has(key)) {
      return {
        id: key,
        category: 'chapter_eve',
        pose: 'ngomong',
        tone: 'normal',
        title: isZh ? '章节收官之夜' : isJa ? '章の締めくくり' : isEs ? 'Cierre de Capítulo' : isEn ? 'Chapter Finale' : 'Penghujung Bab (Chapter)',
        message: isZh ? '今晚是本章的尾声！在明早迎来新课程与新作业之前，先整理好你的书桌吧。' : isJa ? '今夜は章の締めくくりフェーズです！明日の朝に新しい講義や課題が届く前に、机の上を整理しておきましょう。' : isEs ? '¡Esta noche cierra el capítulo! Ordena tu mesa de estudio antes de que lleguen nuevas clases y tareas mañana.' : isEn ? 'Tonight is the chapter finale! Tidy up your desk before new lectures and assignments arrive tomorrow morning.' : 'Babak malam ini penutup bab! Rapikan meja belajarmu sebelum sesi kuliah dan tugas baru tiba besok pagi.',
      };
    }
  }

  // 7. Pengingat Tugas Akhir (Saat TA pertama kali aktif)
  const finalProject = activeTasks.find(
    (t) => t.scale === 'Tugas Akhir' && t.status === 'ACTIVE'
  );
  if (finalProject && (finalProject.progress / Math.max(1, finalProject.targetProgress)) < 0.3) {
    const key = `ta-alert-${finalProject.id}`;
    if (!alreadyTriggeredSet.has(key)) {
      return {
        id: key,
        category: 'final_project',
        pose: 'ngomong',
        tone: 'tip',
        badgeText: isZh ? '💡 毕业课题提示' : isJa ? '💡 卒業課題ヒント' : isEs ? '💡 TIP · TESIS FINAL' : isEn ? '💡 FINAL PROJECT TIP' : '💡 TIPS KAMPUS · TUGAS AKHIR',
        actionLabel: isZh ? '查看 85% 法则' : isJa ? '85%ルールを見る' : isEs ? 'Ver Regla 85%' : isEn ? '85% Rule Guide' : 'Cek Aturan 85%',
        targetChapter: 'tasks',
        title: isZh ? '毕业设计降临！' : isJa ? '卒業課題が到着！' : isEs ? '¡Llegó la Tesis Final!' : isEn ? 'Final Project Arrived!' : 'Tugas Akhir Tiba!',
        message: isZh ? '毕业大作业已经送达书桌！切记有 85% 冲刺法则，循序渐进地积累专业知识吧。' : isJa ? '卒業課題が机に届きました！85%ルールを念頭に置き、少しずつ理解度を積み上げていきましょう。' : isEs ? '¡La Tesis ya está en tu mesa de estudio! Recuerda la Regla del 85%, avanza en la comprensión poco a poco.' : isEn ? 'The Final Project has hit your study desk! Remember the 85% Rule, build understanding steadily.' : 'Tugas Akhir sudah masuk meja belajar! Ingat ada Aturan 85%, cicil pemahaman materinya pelan-pelan.',
      };
    }
  }

  // 8. Tips Khusus Karakter (Di awal run Cycle 1 babak Pagi atau Siang)
  if (cycle === 1 && (phase === 'Pagi' || phase === 'Siang')) {
    const key = `char-tip-${characterId}`;
    if (!alreadyTriggeredSet.has(key) && ANNA_CHARACTER_TIPS[characterId]) {
      const tip = ANNA_CHARACTER_TIPS[characterId];
      const localizedTip = locale !== 'id' ? ANNA_CHARACTER_TIPS_I18N[characterId]?.[locale] : null;
      return {
        id: key,
        category: 'character_tip',
        pose: tip.pose,
        tone: 'tip',
        badgeText: isZh ? '💡 角色专属技巧' : isJa ? '💡 キャラ別ヒント' : isEs ? '💡 TIP DE PERSONAJE' : isEn ? '💡 CHARACTER STRATEGY' : '💡 TIPS KARAKTER',
        actionLabel: isZh ? '查看角色指南' : isJa ? 'キャラ解説へ' : isEs ? 'Ver Guía' : isEn ? 'Character Guide' : 'Buka Panduan Karakter',
        targetChapter: 'characters',
        title: localizedTip?.title ?? tip.title,
        message: localizedTip?.message ?? tip.message,
      };
    }
  }

  // 9. Saran Potret Kamera Analog untuk Senja saat Energi & Joy prima (di luar Ruminasi)
  if (
    characterId === 'CHR-14' &&
    (run.senjaRuminationTurnsLeft ?? 0) === 0 &&
    (run.senjaFilmRollsLeft ?? 0) > 0 &&
    (run.senjaAlbum?.length ?? 0) < 3 &&
    stats.energy >= 7 &&
    stats.joy >= 7 &&
    stats.stress <= 4
  ) {
    const key = `senja-potret-${cycle}`;
    if (!alreadyTriggeredSet.has(key)) {
      return {
        id: key,
        category: 'potret_tip',
        pose: 'celebrate',
        title: isZh
          ? '绝佳拍摄时机！'
          : isJa
          ? 'ベストショットの好機！'
          : isEs
          ? '¡Momento Ideal para Fotografiar!'
          : isSlang
          ? 'Prime Time for a Snap!'
          : isEn
          ? 'Golden Snapshot Opportunity!'
          : 'Momen Emas untuk Potret!',
        message: isZh
          ? '现在精力与心情都很充沛，压力也很低！趁这个状态按下拍摄键存进相册，之后遇到危机还能安心回溯。'
          : isJa
          ? '今の体力とやる気は絶好調で、ストレスも低めです！この状態を撮影してアルバムに残しておくと、後でピンチのときに安心ですよ。'
          : isEs
          ? 'Tu Energía y Ánimo están en su punto ideal y el estrés está bajo. ¡Aprovecha para fotografiar este momento y guardarlo en el Álbum!'
          : isSlang
          ? 'Your Stamina and Vibe are peaking right now with low Panic! Hit SNAP and save this golden frame into your Album while things look clean.'
          : isEn
          ? 'Your Energy and Joy are in great shape right now! Take a quick SNAP to save this golden moment into your Album for later.'
          : 'Energi dan Joy lagi bagus banget sekarang! Yuk ambil POTRET babak ini buat disimpan ke Album jaga-jaga kalau nanti butuh balik.',
      };
    }
  }

  // 10. Pengingat Jadwal Kuliah Babak Berikutnya saat Energi <= 4 (Wajib sisakan minimal 3 Energi)
  if (stats.energy <= 4 && !run.lectureActive && !run.endgamePhase?.isActive && !run.karsaIsInFinale) {
    const upcoming = findUpcomingLectureCourse(characterId, cycle, phase);
    if (upcoming) {
      const key = `lecture-rem-${upcoming.nextCycle}-${upcoming.nextPhase}`;
      if (!alreadyTriggeredSet.has(key)) {
        const loc = (locale as LocaleId) || 'id';
        const courseLabel = tCourse(upcoming.course, loc);
        const nextPhaseLabel = tPhase(upcoming.nextPhase, loc);
        const isEnergyShort = stats.energy < 3;
        return {
          id: key,
          category: 'lecture_reminder',
          pose: isEnergyShort ? 'hmm' : 'ngomong',
          tone: isEnergyShort ? 'warning' : 'tip',
          badgeText: isZh
            ? `📅 下回合上课 · 需 3 体力`
            : isJa
            ? `📅 次フェーズ講義 · 体力 3 必要`
            : isEs
            ? `📅 CLASE PRÓXIMA · REQUIERE 3 ENERGÍA`
            : isEn
            ? `📅 NEXT PHASE LECTURE · NEEDS 3 ENERGY`
            : `📅 KULIAH BABAK DEPAN · BUTUH 3 ENERGI`,
          actionLabel: isZh ? '查看出勤规则' : isJa ? '出席ルール' : isEs ? 'Ver Asistencia' : isEn ? 'Lecture Guide' : 'Aturan Kuliah',
          targetChapter: 'lectures',
          title: isZh
            ? '即将开始必修课程！'
            : isJa
            ? 'もうすぐ講義の時間です！'
            : isEs
            ? '¡Clase Obligatoria en Breve!'
            : isSlang
            ? 'Class Coming Up Next!'
            : isEn
            ? 'Upcoming Lecture Reminder!'
            : 'Pengingat Jadwal Kuliah!',
          message: isZh
            ? isEnergyShort
              ? `下个${nextPhaseLabel}时段有《${courseLabel}》必修课！你目前只有 ${stats.energy} 点体力，快先休息一下攒够至少 3 点体力去上课吧。`
              : `提醒一下，下个${nextPhaseLabel}时段有《${courseLabel}》课程！请务必留出至少 3 点体力，以免被迫旷课。`
            : isJa
            ? isEnergyShort
              ? `次の${nextPhaseLabel}フェーズに『${courseLabel}』の講義があります！今の体力は ${stats.energy} しかないので、欠席にならないよう今すぐ休憩して体力を 3 以上確保しましょう。`
              : `次の${nextPhaseLabel}フェーズは『${courseLabel}』の講義ですよ！欠席にならないよう、体力を最低 3 は残しておきましょうね。`
            : isEs
            ? isEnergyShort
              ? `¡En la siguiente fase (${nextPhaseLabel}) tienes clase de ${courseLabel}! Solo tienes ${stats.energy} de Energía; toma un Descanso ahorita para juntar al menos 3 de Energía y asistir.`
              : `¡Ojo! En la siguiente fase (${nextPhaseLabel}) toca clase de ${courseLabel}. Asegúrate de guardar al menos 3 de Energía para no faltar.`
            : isSlang
            ? isEnergyShort
              ? `Yo, ${courseLabel} class is next in ${nextPhaseLabel} and your Stamina is at ${stats.energy}! Hit Quick Rest right now so you have the 3 Stamina needed to show up.`
              : `Heads up! ${courseLabel} lecture is coming up next in ${nextPhaseLabel}. Keep at least 3 Stamina in the tank so you don't catch an absence!`
            : isEn
            ? isEnergyShort
              ? `You have ${courseLabel} lecture in the upcoming ${nextPhaseLabel} phase! Your Energy is only ${stats.energy} right now—take a Quick Rest so you have at least 3 Energy to attend.`
              : `Heads up! You have ${courseLabel} lecture in the upcoming ${nextPhaseLabel} phase. Make sure to keep at least 3 Energy ready so you do not miss class.`
            : isEnergyShort
            ? `Babak ${nextPhaseLabel} nanti ada kuliah ${courseLabel}! Energimu sekarang cuma ${stats.energy}, yuk ambil Istirahat Sejenak sekarang supaya cukup minimal 3 Energi untuk hadir kuliah.`
            : `Siap-siap ya, babak ${nextPhaseLabel} nanti ada jadwal kuliah ${courseLabel}! Pastikan kamu menyisakan minimal 3 Energi supaya tidak terpaksa bolos.`,
        };
      }
    }
  }

  return null;
};
