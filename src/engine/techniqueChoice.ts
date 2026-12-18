// src/engine/techniqueChoice.ts - Modal Choice State Factory for Card V2
import type {
  ActiveRunState,
  TaskId,
  TechniqueChoiceState,
  TechniqueId,
} from '../data/types'
import type { LocaleId } from '../data/locales/types'
import { getActiveLocale } from './i18n'

export const createTechniqueChoiceState = (
  techniqueId: TechniqueId,
  run: ActiveRunState,
  targetTaskId: TaskId | null,
  handIndex?: number
): TechniqueChoiceState => {
  switch (techniqueId) {
    case 'TEK_47': // Practice Test
      return {
        techniqueId,
        handIndex,
        targetTaskId,
        title: 'Uji Mandiri (Practice Test)',
        prompt: 'Tentukan tingkat kesulitan simulasi ujian mandiri:',
        options: [
          {
            id: 'Mudah',
            label: 'Tingkat Mudah (Target 50% Pemahaman)',
            description: 'Simulasi dasar dengan tingkat keberhasilan tinggi (+8 Progres, +6 Pemahaman).',
            riskProfile: 'Aman',
          },
          {
            id: 'Sedang',
            label: 'Tingkat Sedang (Target 65% Pemahaman)',
            description: 'Ujian standar kurikulum (+14 Progres, +10 Pemahaman).',
            riskProfile: 'Seimbang',
          },
          {
            id: 'Sulit',
            label: 'Tingkat Sulit (Target 80% Pemahaman)',
            description: 'Tantangan mendalam (+20 Progres, +15 Pemahaman). Berisiko +2 Stres jika gagal.',
            riskProfile: 'Taruhan',
          },
        ],
      }
    case 'TEK_48': // Judgment of Learning
      return {
        techniqueId,
        handIndex,
        targetTaskId,
        title: 'Kalibrasi Metakognisi (Judgment of Learning)',
        prompt: 'Seberapa yakin kamu menguasai materi mata kuliah ini sekarang?',
        options: [
          {
            id: 'Belum',
            label: 'Belum Paham (< 30%)',
            description: 'Mengakui kelemahan awal secara objektif untuk pondasi belajar yang kokoh.',
            riskProfile: 'Aman',
          },
          {
            id: 'Ragu',
            label: 'Cukup Paham (30% – 59%)',
            description: 'Memahami gambaran besar namun masih perlu pembuktian lewat soal.',
            riskProfile: 'Seimbang',
          },
          {
            id: 'Yakin',
            label: 'Sangat Menguasai (≥ 60%)',
            description: 'Percaya diri siap menembus ujian. Berisiko Stres jika tebakan meleset (overconfident).',
            riskProfile: 'Taruhan',
          },
        ],
      }
    case 'TEK_49': // If-Then Plan
      return {
        techniqueId,
        handIndex,
        targetTaskId,
        title: 'Rencana Niat Belajar (If-Then Plan)',
        prompt: 'Pilih pemicu komitmen otomatis untuk 2 siklus ke depan:',
        options: [
          {
            id: 'study_after_lecture',
            label: 'Jika kuliah selesai, maka kerjakan tugas',
            description: 'Memanfaatkan momentum kelas untuk menggarap tugas di meja belajar.',
            riskProfile: 'Aman',
          },
          {
            id: 'pomodoro_morning',
            label: 'Jika pagi tiba, maka selesaikan 1 sesi Pomodoro',
            description: 'Membangun disiplin pagi hari sebelum distraksi bermunculan.',
            riskProfile: 'Aman',
          },
          {
            id: 'review_evening',
            label: 'Jika sore tiba, maka rapikan catatan materi',
            description: 'Mengkonsolidasikan pemahaman sebelum masuk ke malam hari.',
            riskProfile: 'Aman',
          },
        ],
      }
    case 'TEK_55': { // Desirable Difficulty
      const task = targetTaskId ? run.activeTasks.find((t) => t.id === targetTaskId) : run.activeTasks[0]
      const course = task?.course ?? 'Kognisi'
      return {
        techniqueId,
        handIndex,
        targetTaskId,
        title: 'Tantangan Terencana (Desirable Difficulty)',
        prompt: `Siap menghadapi konsep rumit pada mata kuliah ${course}?`,
        options: [
          {
            id: 'standard_difficulty',
            label: 'Hadapi Kesulitan Terencana',
            description: 'Melatih materi di batas kemampuan (+10 Pemahaman, Joy -3). Peluang menembus konsep sulit.',
            riskProfile: 'Taruhan',
          },
        ],
      }
    }
    case 'TEK_57': // Elaborative Interrogation
      return {
        techniqueId,
        handIndex,
        targetTaskId,
        title: 'Penyelidikan Kritis (Elaborative Interrogation)',
        prompt: 'Pilih sudut penyelidikan fakta yang ingin kamu eksplorasi:',
        options: [
          {
            id: 'why_true',
            label: 'Mengapa fakta atau prinsip ini benar?',
            description: 'Mencari hubungan kausal di balik teori (+10 Pemahaman).',
            riskProfile: 'Aman',
          },
          {
            id: 'why_difference',
            label: 'Bagaimana konsep ini membedakan mata kuliah lain?',
            description: 'Membandingkan konsep lintas mata kuliah (+11 Pemahaman jika berbeda matkul).',
            riskProfile: 'Seimbang',
          },
          {
            id: 'when_invalid',
            label: 'Dalam kondisi apa asumsi konsep ini gugur?',
            description: 'Menganalisis anomali dan batas teori (+14 Pemahaman, Stres +3).',
            riskProfile: 'Taruhan',
          },
        ],
      }
    default:
      return {
        techniqueId,
        handIndex,
        targetTaskId,
        title: 'Pilihan Tindakan Kartu',
        prompt: 'Pilih opsi yang ingin diterapkan:',
        options: [{ id: 'default', label: 'Lanjutkan', description: 'Lanjutkan dengan efek standar.', riskProfile: 'Aman' }],
      }
  }
}

interface ChoiceLocaleDef {
  title: string
  prompt: string
  options: Record<string, { label: string; description: string }>
}

const TECHNIQUE_CHOICE_LOCALES: Record<string, Record<string, ChoiceLocaleDef>> = {
  TEK_47: {
    en: {
      title: 'Practice Test',
      prompt: 'Choose the difficulty tier for your practice simulation:',
      options: {
        Mudah: {
          label: 'Easy Tier (Target 50% Comprehension)',
          description: 'Foundational practice with high pass rate (+8 Progress, +6 Comprehension).',
        },
        Sedang: {
          label: 'Medium Tier (Target 65% Comprehension)',
          description: 'Standard syllabus exam (+14 Progress, +10 Comprehension).',
        },
        Sulit: {
          label: 'Hard Tier (Target 80% Comprehension)',
          description: 'Deep challenge (+20 Progress, +15 Comprehension). Risk +2 Stress if failed.',
        },
      },
    },
    'en-slang': {
      title: 'Mock Exam Clutch',
      prompt: 'Pick your test difficulty, how hard you wanna push?:',
      options: {
        Mudah: {
          label: 'Cake Walk (Target 50% Theory)',
          description: 'Free win basic drill (+8 Progress, +6 Theory).',
        },
        Sedang: {
          label: 'Mid Diff (Target 65% Theory)',
          description: 'Standard syllabus exam (+14 Progress, +10 Theory).',
        },
        Sulit: {
          label: 'Demon Mode (Target 80% Theory)',
          description: 'Heavy challenge (+20 Progress, +15 Theory). Risk +2 Panic if you sell.',
        },
      },
    },
    zh: {
      title: '自我模拟测试 (Practice Test)',
      prompt: '选择自我模拟考试的难度等级：',
      options: {
        Mudah: {
          label: '入门难度 (目标 50% 理解度)',
          description: '高成功率的基础练习 (+8 进度, +6 理解度)。',
        },
        Sedang: {
          label: '标准难度 (目标 65% 理解度)',
          description: '标准教学大纲测试 (+14 进度, +10 理解度)。',
        },
        Sulit: {
          label: '困难难度 (目标 80% 理解度)',
          description: '深度攻坚测试 (+20 进度, +15 理解度)。若未达标产生 +2 压力。',
        },
      },
    },
    ja: {
      title: '模擬テスト (Practice Test)',
      prompt: '模擬試験の難易度を選択してください：',
      options: {
        Mudah: {
          label: '初級レベル (目標 50% 理解度)',
          description: '成功率の高い基礎問題演習 (+8 進行度, +6 理解度)。',
        },
        Sedang: {
          label: '中級レベル (目標 65% 理解度)',
          description: '標準的なカリキュラム試験 (+14 進行度, +10 理解度)。',
        },
        Sulit: {
          label: '上級レベル (目標 80% 理解度)',
          description: '高難度チャレンジ (+20 進行度, +15 理解度)。失敗時は +2 ストレスのリスク。',
        },
      },
    },
    'es-MX': {
      title: 'Prueba de Práctica',
      prompt: 'Elige la dificultad del simulacro de examen:',
      options: {
        Mudah: {
          label: 'Nivel Fácil (Meta 50% Comprensión)',
          description: 'Práctica básica con alta tasa de éxito (+8 Progreso, +6 Comprensión).',
        },
        Sedang: {
          label: 'Nivel Medio (Meta 65% Comprensión)',
          description: 'Examen estándar del plan de estudios (+14 Progreso, +10 Comprensión).',
        },
        Sulit: {
          label: 'Nivel Difícil (Meta 80% Comprensión)',
          description: 'Desafío profundo (+20 Progreso, +15 Comprensión). Riesgo +2 Estrés si fallas.',
        },
      },
    },
  },
  TEK_48: {
    en: {
      title: 'Metacognitive Calibration (Judgment of Learning)',
      prompt: 'How confident are you in your current subject mastery?',
      options: {
        Belum: {
          label: 'Not Yet Confident (< 30%)',
          description: 'Objectively acknowledging knowledge gaps builds a solid foundation.',
        },
        Ragu: {
          label: 'Moderately Grasping (30% – 59%)',
          description: 'Grasping big-picture concepts, but practice problems are still needed.',
        },
        Yakin: {
          label: 'Fully Mastered (≥ 60%)',
          description: 'High confidence. Risk stress penalty if calibration misses (overconfidence).',
        },
      },
    },
    'en-slang': {
      title: 'Vibe Check Your Brain',
      prompt: 'Real talk, how well do you actually know this class right now?',
      options: {
        Belum: {
          label: 'Clueless (< 30%)',
          description: 'Admitting you lost is step 1 to getting good.',
        },
        Ragu: {
          label: 'Kinda Getting It (30% – 59%)',
          description: 'Got the gist, still gotta test it on actual questions.',
        },
        Yakin: {
          label: 'Fully Locked In (≥ 60%)',
          description: 'Ego through the roof. Panic penalty if you choke.',
        },
      },
    },
    zh: {
      title: '元认知校准 (Judgment of Learning)',
      prompt: '你对当前这门课的知识点掌握程度有多大把握？',
      options: {
        Belum: {
          label: '尚未掌握 (< 30%)',
          description: '客观承认理解盲区，夯实后续学习根基。',
        },
        Ragu: {
          label: '基本理解 (30% – 59%)',
          description: '掌握核心脉络，但仍需实战解题检验。',
        },
        Yakin: {
          label: '融会贯通 (≥ 60%)',
          description: '自信应对考核。若判断失误产生额外压力。',
        },
      },
    },
    ja: {
      title: 'メタ認知キャリブレーション',
      prompt: 'この講義内容をどれくらいマスターしている自信がありますか？',
      options: {
        Belum: {
          label: 'まだ未習得 (< 30%)',
          description: '弱点を客観的に認め、確かな学習基盤を築きます。',
        },
        Ragu: {
          label: 'ある程度理解 (30% – 59%)',
          description: '全体像は掴んでいるが、問題演習による確認が必要。',
        },
        Yakin: {
          label: '完全に習得 (≥ 60%)',
          description: '自信に満ちた状態。過信により外れた場合はストレス増加のリスク。',
        },
      },
    },
    'es-MX': {
      title: 'Calibración Metacognitiva',
      prompt: '¿Qué tan seguro estás de dominar esta materia ahora mismo?',
      options: {
        Belum: {
          label: 'Aún No (< 30%)',
          description: 'Reconocer lagunas objetivamente sienta bases sólidas.',
        },
        Ragu: {
          label: 'Comprensión Moderada (30% – 59%)',
          description: 'Entiendes el panorama general, pero requieres práctica.',
        },
        Yakin: {
          label: 'Dominio Total (≥ 60%)',
          description: 'Confianza alta. Riesgo de estrés si te confías demasiado.',
        },
      },
    },
  },
  TEK_49: {
    en: {
      title: 'Implementation Intentions (If-Then Plan)',
      prompt: 'Select an automatic commitment trigger for the next 2 cycles:',
      options: {
        study_after_lecture: {
          label: 'If class ends, then work on assignments',
          description: 'Channeling lecture momentum straight into assignment execution.',
        },
        pomodoro_morning: {
          label: 'If morning arrives, then complete 1 Pomodoro session',
          description: 'Building morning focus discipline before daily distractions spawn.',
        },
        review_evening: {
          label: 'If evening arrives, then review & organize notes',
          description: 'Consolidating knowledge synthesis before entering the night phase.',
        },
      },
    },
    'en-slang': {
      title: 'If-Then Commitment Pact',
      prompt: 'Lock in an automated trigger habit for the next 2 days:',
      options: {
        study_after_lecture: {
          label: 'Class finishes -> jump straight on assignments',
          description: 'Riding class momentum straight to desk productivity.',
        },
        pomodoro_morning: {
          label: 'Morning rolls in -> knock out 1 clean Pomodoro',
          description: 'Securing early morning W before phone notifications ruin the day.',
        },
        review_evening: {
          label: 'Evening pulls up -> tidy up lecture notes',
          description: 'Locking down brain gains before midnight brain fog.',
        },
      },
    },
    zh: {
      title: '执行意向规划 (If-Then Plan)',
      prompt: '选择未来2个周期的自动化习惯触发契约：',
      options: {
        study_after_lecture: {
          label: '当下课钟声响起，立即着手写作业',
          description: '借助课堂热度无缝衔接完成作业。',
        },
        pomodoro_morning: {
          label: '当清晨到来，立即完成一轮番茄工作法',
          description: '在各类干扰出现前确立清晨专注自律。',
        },
        review_evening: {
          label: '当傍晚来临，整理复盘当日课堂笔记',
          description: '在入夜前彻底消化巩固白天所学知识。',
        },
      },
    },
    ja: {
      title: '実行意図プラン (If-Then)',
      prompt: '今後2日間の自動コミットメントトリガーを選択してください：',
      options: {
        study_after_lecture: {
          label: '講義が終わったら、すぐに課題に取り掛かる',
          description: '講義の熱量をそのまま課題の消化に活かします。',
        },
        pomodoro_morning: {
          label: '朝を迎えたら、ポモドーロ1回を即完了させる',
          description: '雑念が入る前の朝の時間を活用して規律を作ります。',
        },
        review_evening: {
          label: '夕方になったら、講義ノートを整理・復習する',
          description: '夜の時間帯に入る前に学習内容を整理定着させます。',
        },
      },
    },
    'es-MX': {
      title: 'Plan de Intención (Si-Entonces)',
      prompt: 'Elige un detonante de compromiso para los próximos 2 ciclos:',
      options: {
        study_after_lecture: {
          label: 'Si termina la clase, avanzo la tarea',
          description: 'Aprovechar el impulso de la clase para avanzar tareas.',
        },
        pomodoro_morning: {
          label: 'Si llega la mañana, hago 1 sesión Pomodoro',
          description: 'Fijar disciplina matutina antes de las distracciones.',
        },
        review_evening: {
          label: 'Si llega la tarde, ordeno mis apuntes',
          description: 'Consolidar el aprendizaje antes de la noche.',
        },
      },
    },
  },
  TEK_55: {
    en: {
      title: 'Desirable Difficulty',
      prompt: 'Ready to tackle complex theoretical concepts head-on?',
      options: {
        standard_difficulty: {
          label: 'Embrace Desirable Difficulty',
          description: 'Pushing material at the edge of ability (+10 Comprehension, Joy -3). Breakthrough chance.',
        },
      },
    },
    'en-slang': {
      title: 'Desirable Difficulty Challenge',
      prompt: 'Ready to sweat over heavy brain theoretical concepts?',
      options: {
        standard_difficulty: {
          label: 'Tackle Heavy Brain Challenge',
          description: 'Sweating at the edge of your brain (+10 Theory, -3 Vibes). Big breakthrough chance.',
        },
      },
    },
    zh: {
      title: '必要难度训练 (Desirable Difficulty)',
      prompt: '准备好正面攻坚复杂高难的理论概念了吗？',
      options: {
        standard_difficulty: {
          label: '直面必要难度挑战',
          description: '在能力边缘挑战复杂概念 (+10 理解度, Joy -3)。突破高难瓶颈。',
        },
      },
    },
    ja: {
      title: '望ましい困難 (Desirable Difficulty)',
      prompt: '難解な理論概念に正面から立ち向かう準備はできましたか？',
      options: {
        standard_difficulty: {
          label: '計画的な困難に立ち向かう',
          description: '限界に挑む問題演習 (+10 理解度, Joy -3)。ブレークスルーの好機。',
        },
      },
    },
    'es-MX': {
      title: 'Dificultad Deseable',
      prompt: '¿Listo para enfrentar conceptos teóricos complejos de frente?',
      options: {
        standard_difficulty: {
          label: 'Afrontar Dificultad Deseable',
          description: 'Entrenar al límite de tus capacidades (+10 Comprensión, Joy -3). Gran avance.',
        },
      },
    },
  },
  TEK_57: {
    en: {
      title: 'Elaborative Interrogation',
      prompt: 'Select an inquiry angle to interrogate the concept:',
      options: {
        why_true: {
          label: 'Why is this fact or principle true?',
          description: 'Uncovering the underlying causality behind the theory (+10 Comprehension).',
        },
        why_difference: {
          label: 'How does this concept contrast with other courses?',
          description: 'Comparing concepts across disciplines (+11 Comprehension if cross-course).',
        },
        when_invalid: {
          label: 'Under what conditions does this concept fail?',
          description: 'Analyzing theoretical anomalies & edge cases (+14 Comprehension, +3 Stress).',
        },
      },
    },
    'en-slang': {
      title: 'Deep Interrogation Mode',
      prompt: 'Choose how deep you wanna question this theory:',
      options: {
        why_true: {
          label: 'Why is this theorem actually true?',
          description: 'Finding the real reason behind the concept (+10 Theory).',
        },
        why_difference: {
          label: 'How does this compare against other classes?',
          description: 'Cross-class theory comparison (+11 Theory if across courses).',
        },
        when_invalid: {
          label: 'When does this theory completely break down?',
          description: 'Stress-testing the theory edge cases (+14 Theory, +3 Panic).',
        },
      },
    },
    zh: {
      title: '精细审问式探究 (Elaborative Interrogation)',
      prompt: '选择你想深入推导的概念质疑切入点：',
      options: {
        why_true: {
          label: '为什么这个原理或事实是成立的？',
          description: '探寻理论背后的深层因果关联 (+10 理解度)。',
        },
        why_difference: {
          label: '这个概念如何与其他课程知识点产生区分？',
          description: '跨学科对比知识边界 (+11 理解度)。',
        },
        when_invalid: {
          label: '在什么假设前提下该理论会被推翻失效？',
          description: '剖析反常边界与极端特例 (+14 理解度, +3 压力)。',
        },
      },
    },
    ja: {
      title: '精緻化質問法',
      prompt: '探究したい質問の切り口を選択してください：',
      options: {
        why_true: {
          label: 'なぜこの原理や事実は正しいのか？',
          description: '理論の背後にある因果関係を解明 (+10 理解度)。',
        },
        why_difference: {
          label: 'この概念は他の講義とどのように異なるか？',
          description: '分野を横断した概念比較 (+11 理解度)。',
        },
        when_invalid: {
          label: 'どのような条件下でこの前提は破綻するのか？',
          description: '理論の限界と例外を検証 (+14 理解度, +3 ストレス)。',
        },
      },
    },
    'es-MX': {
      title: 'Interrogación Elaborativa',
      prompt: 'Elige el ángulo de indagación crítica:',
      options: {
        why_true: {
          label: '¿Por qué este principio es verdadero?',
          description: 'Buscar la causa detrás de la teoría (+10 Comprensión).',
        },
        why_difference: {
          label: '¿Cómo contrasta este concepto con otras materias?',
          description: 'Comparar conceptos interdisciplinarios (+11 Comprensión).',
        },
        when_invalid: {
          label: '¿En qué condiciones falla este concepto?',
          description: 'Analizar anomalías y límites (+14 Comprensión, +3 Estrés).',
        },
      },
    },
  },
}

export function localizeTechniqueChoice(
  choice: TechniqueChoiceState,
  locale: LocaleId = getActiveLocale()
): TechniqueChoiceState {
  if (locale === 'id') return choice

  const def = TECHNIQUE_CHOICE_LOCALES[choice.techniqueId]?.[locale] ??
    TECHNIQUE_CHOICE_LOCALES[choice.techniqueId]?.en

  if (!def) return choice

  return {
    ...choice,
    title: def.title,
    prompt: def.prompt,
    options: choice.options.map((opt) => {
      const optDef = def.options[opt.id]
      if (!optDef) return opt
      return {
        ...opt,
        label: optDef.label,
        description: optDef.description,
      }
    }),
  }
}
