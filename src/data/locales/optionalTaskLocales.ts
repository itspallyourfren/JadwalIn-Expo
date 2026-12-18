// src/data/locales/optionalTaskLocales.ts - 6-Locale Dictionary for V2 Optional Tasks, Categories & Competition Tiers
import type { CompetitionTier, OptionalTaskCategory } from '../types'
import type { LocaleId } from './types'

export const OPTIONAL_CATEGORY_LOCALES: Record<OptionalTaskCategory, Record<LocaleId, string>> = {
  Organisasi: {
    id: 'Organisasi',
    en: 'Organization',
    'en-slang': 'Campus Org',
    zh: '学生组织',
    ja: 'サークル',
    'es-MX': 'Organización',
  },
  Penelitian: {
    id: 'Penelitian',
    en: 'Research',
    'en-slang': 'Research',
    zh: '科研项目',
    ja: '研究',
    'es-MX': 'Investigación',
  },
  Perlombaan: {
    id: 'Perlombaan',
    en: 'Competition',
    'en-slang': 'Competition',
    zh: '学术竞赛',
    ja: '大会',
    'es-MX': 'Competencia',
  },
}

export const COMPETITION_TIER_LOCALES: Record<CompetitionTier, Record<LocaleId, string>> = {
  Universitas: {
    id: 'Universitas',
    en: 'University',
    'en-slang': 'Campus',
    zh: '校级',
    ja: '学内',
    'es-MX': 'Universitario',
  },
  Kota: {
    id: 'Kota',
    en: 'City',
    'en-slang': 'City',
    zh: '市级',
    ja: '市区町村',
    'es-MX': 'Municipal',
  },
  Provinsi: {
    id: 'Provinsi',
    en: 'Provincial',
    'en-slang': 'Provincial',
    zh: '省级',
    ja: '都道府県',
    'es-MX': 'Estatal',
  },
  Nasional: {
    id: 'Nasional',
    en: 'National',
    'en-slang': 'National',
    zh: '国家级',
    ja: '全国',
    'es-MX': 'Nacional',
  },
  Internasional: {
    id: 'Internasional',
    en: 'International',
    'en-slang': 'International',
    zh: '国际级',
    ja: '国際',
    'es-MX': 'Internacional',
  },
}

export type OptionalTaskLocaleEntry = {
  id: string
  idName: string
  titles: Record<Exclude<LocaleId, 'id'>, string>
  descriptions: Record<Exclude<LocaleId, 'id'>, string>
}

export const OPTIONAL_TASK_LOCALES: readonly OptionalTaskLocaleEntry[] = [
  {
    id: 'OPT_ORG_01',
    idName: 'Buat Proposal Kegiatan Kampus',
    titles: {
      en: 'Draft Campus Event Proposal',
      'en-slang': 'Draft Campus Event Proposal',
      zh: '撰写校园活动策划书',
      ja: '学内イベント企画書の作成',
      'es-MX': 'Redactar Propuesta de Evento',
    },
    descriptions: {
      en: 'Draft the budget plan and event rundown for your student association work program.',
      'en-slang': 'Put together the budget and rundown for the student org event.',
      zh: '为学生会活动项目编制预算方案与流程安排。',
      ja: '学生団体のイベント計画に向けて予算案とタイムスケジュールをまとめる。',
      'es-MX': 'Elaborar el presupuesto y programa para el evento de la asociación estudiantil.',
    },
  },
  {
    id: 'OPT_ORG_02',
    idName: 'Hadir Rapat Koordinasi BEM',
    titles: {
      en: 'Attend Student Council Sync Meeting',
      'en-slang': 'Join Student Council Sync',
      zh: '出席学生会跨部门协调会',
      ja: '学生会連携ミーティング出席',
      'es-MX': 'Asistir a Junta de Coordinación',
    },
    descriptions: {
      en: 'Join the cross-division coordination meeting and tidy up committee role minutes.',
      'en-slang': 'Hop in the cross-team sync and clean up committee role notes.',
      zh: '参加跨部门协调会并整理委员会分工会议纪要。',
      ja: '部署間の連携会議に参加し、役割分担の議事録を整理する。',
      'es-MX': 'Participar en la reunión entre áreas y ordenar la minuta de tareas.',
    },
  },
  {
    id: 'OPT_ORG_03',
    idName: 'Jadi Panitia Seminar Fakultas',
    titles: {
      en: 'Faculty Seminar Committee Duty',
      'en-slang': 'Faculty Seminar Crew',
      zh: '担任院系研讨会筹备委员',
      ja: '学部セミナー運営スタッフ',
      'es-MX': 'Comité del Seminario de Facultad',
    },
    descriptions: {
      en: 'Prepare event equipment, attendee check-in lists, and speaker technical flow.',
      'en-slang': 'Set up seminar gear, check-in sheets, and speaker tech flow.',
      zh: '准备会场设备、签到表及主讲嘉宾的技术流程对接。',
      ja: '会場機材・参加者受付リスト・登壇者の進行段取りを準備する。',
      'es-MX': 'Preparar equipo del evento, lista de asistencia y flujo técnico de ponentes.',
    },
  },
  {
    id: 'OPT_ORG_04',
    idName: 'Susun LPJ Kepanitiaan',
    titles: {
      en: 'Compile Committee Final Report',
      'en-slang': 'Wrap Up Committee Report',
      zh: '整理活动结项报告与账目',
      ja: 'イベント実施報告書の作成',
      'es-MX': 'Armar Informe Final del Comité',
    },
    descriptions: {
      en: 'Summarize the event accountability report and archive division expense receipts.',
      'en-slang': 'Compile the post-event report and sort out all team receipts.',
      zh: '汇总活动结项报告并整理各部门报销票据档案。',
      ja: 'イベントの完了報告書と各部署の領収書データをまとめる。',
      'es-MX': 'Resumir el informe de resultados y archivar los comprobantes de gastos.',
    },
  },
  {
    id: 'OPT_RES_01',
    idName: 'Survei Lapangan Mahasiswa',
    titles: {
      en: 'Campus Field Survey',
      'en-slang': 'Campus Field Survey',
      zh: '大学生实地问卷调研',
      ja: '学内フィールドアンケート調査',
      'es-MX': 'Encuesta de Campo Estudiantil',
    },
    descriptions: {
      en: 'Distribute short questionnaires to campus respondents and validate completed entries.',
      'en-slang': 'Hand out quick campus surveys and check that responses are complete.',
      zh: '向校内受访者发放简短问卷并核验填写完整性。',
      ja: '学内の回答者にアンケートを配布し、記入漏れがないか確認する。',
      'es-MX': 'Aplicar cuestionarios breves en el campus y validar respuestas completas.',
    },
  },
  {
    id: 'OPT_RES_02',
    idName: 'Tabulasi Data Observasi',
    titles: {
      en: 'Tabulate Observation Data',
      'en-slang': 'Clean Up Observation Data',
      zh: '整理汇总田野观测数据',
      ja: '観察データの集計・表作成',
      'es-MX': 'Tabular Datos de Observación',
    },
    descriptions: {
      en: 'Process field observation notes into a clean data table ready for analysis.',
      'en-slang': 'Turn messy field notes into a clean table ready for analysis.',
      zh: '将实地观测记录整理为结构清晰、可用于分析的数据表。',
      ja: 'フィールド観察メモを分析しやすいきれいなデータ表にまとめる。',
      'es-MX': 'Convertir notas de campo en una tabla limpia lista para analizar.',
    },
  },
  {
    id: 'OPT_RES_03',
    idName: 'Asistensi Transkrip Wawancara',
    titles: {
      en: 'Interview Transcript Assistance',
      'en-slang': 'Transcribe Research Interviews',
      zh: '协助整理访谈逐字稿',
      ja: '研究インタビューの文字起こし補助',
      'es-MX': 'Transcripción de Entrevistas',
    },
    descriptions: {
      en: 'Transcribe lecturer research interview recordings and highlight key response themes.',
      'en-slang': 'Transcribe research interviews and tag the main talking points.',
      zh: '转录导师研究访谈录音并标注核心回答主题。',
      ja: '教員の研究インタビュー録音を文字起こしし、主要な回答テーマを整理する。',
      'es-MX': 'Transcribir entrevistas de investigación y marcar los temas principales.',
    },
  },
  {
    id: 'OPT_CMP_01',
    idName: 'Kompetisi Esai & Karya Ilmiah',
    titles: {
      en: 'Essay & Scientific Paper Competition',
      'en-slang': 'Essay & Paper Competition',
      zh: '学术论文与征文竞赛',
      ja: '論文・エッセイコンテスト',
      'es-MX': 'Concurso de Ensayo y Artículo',
    },
    descriptions: {
      en: 'Prepare an academic competition paper advancing from campus level up to international.',
      'en-slang': 'Write a competition paper and climb from campus to international tiers.',
      zh: '撰写从校级一路晋级至国际级的学术竞赛论文。',
      ja: '学内から国際大会まで段階的に挑戦する学術コンテスト論文を作成する。',
      'es-MX': 'Preparar un trabajo académico para competir desde nivel campus hasta internacional.',
    },
  },
  {
    id: 'OPT_CMP_02',
    idName: 'Olimpiade Studi Kasus Mahasiswa',
    titles: {
      en: 'Student Case Study Olympiad',
      'en-slang': 'Case Study Olympiad',
      zh: '大学生案例分析奥林匹克竞赛',
      ja: '学生ケーススタディ大会',
      'es-MX': 'Olimpiada de Casos de Estudio',
    },
    descriptions: {
      en: 'Develop cross-disciplinary case study solutions for inter-university competitions.',
      'en-slang': 'Build cross-disciplinary case solutions for inter-campus battles.',
      zh: '为校际竞赛准备跨学科案例分析解决方案。',
      ja: '大学対抗の学際的ケーススタディ競技に向けて解決策をまとめる。',
      'es-MX': 'Diseñar soluciones interdisciplinarias de casos para torneos interuniversitarios.',
    },
  },
] as const
