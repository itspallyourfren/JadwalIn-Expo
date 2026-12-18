// src/engine/i18n.test.ts - Vitest Unit Tests for Multi-Language Engine
import { describe, it, expect } from 'vitest';
import {
  t,
  tPhase,
  tScale,
  tTier,
  tRarity,
  tCourse,
  localizeRealWorldTechnique,
  localizeAchievement,
  formatActionLogTitle,
  formatActionLogDescription,
  tAchievementCategory,
  tAchievementSubCategory,
  registerDataOverlay,
  interpolate,
} from './i18n';
import type { LocaleId } from '../data/locales/types';

describe('Pure i18n Engine', () => {
  it('interpolates template variables correctly', () => {
    expect(interpolate('Hello {{name}}!', { name: 'Raden' })).toBe('Hello Raden!');
    expect(interpolate('Day {{cycle}} - Score {{score}}', { cycle: 3, score: 95 })).toBe('Day 3 - Score 95');
    expect(interpolate('No params here')).toBe('No params here');
  });

  it('translates common UI keys across all 6 locales', () => {
    const locales: LocaleId[] = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX'];
    for (const loc of locales) {
      const confirmText = t('common.confirm', undefined, loc);
      expect(confirmText).toBeTruthy();
      expect(confirmText).not.toBe('common.confirm');
    }

    expect(t('common.confirm', undefined, 'id')).toBe('Konfirmasi');
    expect(t('common.confirm', undefined, 'en')).toBe('Confirm');
    expect(t('common.confirm', undefined, 'en-slang')).toBe('Bet, Do It');
    expect(t('common.confirm', undefined, 'zh')).toBe('确认');
    expect(t('common.confirm', undefined, 'ja')).toBe('決定');
    expect(t('common.confirm', undefined, 'es-MX')).toBe('Sobres, Dale');
  });

  it('falls back properly when key is missing in target locale', () => {
    // en-slang missing key falls back to en or id
    expect(t('phases.Pagi', undefined, 'id')).toBe('Pagi');
    expect(t('phases.Pagi', undefined, 'en')).toBe('Morning');
    expect(t('phases.Pagi', undefined, 'en-slang')).toBe('Morning Grind');
    expect(t('phases.Pagi', undefined, 'zh')).toBe('清晨早八');
    expect(t('phases.Pagi', undefined, 'ja')).toBe('朝の一限');
    expect(t('phases.Pagi', undefined, 'es-MX')).toBe('Mañanita (Clase de 7)');
  });

  it('translates game phases, scales, tiers, and rarities', () => {
    expect(tPhase('Malam', 'en')).toBe('Night');
    expect(tScale('Tugas Akhir', 'en-slang')).toBe('Final Boss (Thesis)');
    expect(tTier('Paripurna', 'ja')).toBe('マスター');
    expect(tRarity('Sangat Rendah', 'zh')).toBe('极低');
  });

  it('localizes Rasheed AI Co-Pilot standby action log description cleanly', () => {
    const entry = {
      id: 'ai-turn-1',
      cycle: 16,
      phase: 'Siang' as const,
      type: 'CARD' as const,
      title: '🤖 AI Co-Pilot: Riset Latar Belakang',
      description: 'Slot AI sedang standby. AI melakukan riset mandiri (+6 Pemahaman Kegiatan Mahasiswa).',
    };
    const title = formatActionLogTitle(entry, 'en-slang');
    const desc = formatActionLogDescription(entry, 'en-slang');
    expect(title).toBe('🤖 AI Co-Pilot: Background Crawling');
    expect(desc).not.toContain('sedang standby');
    expect(desc).not.toContain('Kegiatan Mahasiswa');
    expect(desc).toContain('Brain Juice');
  });

  it('localizes Target: <TaskName> (+0 Progres, +0 Paham, +6⚡) card descriptions', () => {
    const entry = {
      id: 'card-1',
      cycle: 16,
      phase: 'Malam' as const,
      type: 'CARD' as const,
      title: 'Played: Biological Prime Time',
      description: 'Target: Skripsi: Deep Reinforcement Learning Robotika (+0 Progres, +0 Paham, +6⚡)',
    };
    const desc = formatActionLogDescription(entry, 'en-slang');
    expect(desc).not.toContain('Skripsi: Deep Reinforcement Learning Robotika');
    expect(desc).not.toContain('Progres');
    expect(desc).not.toContain('Paham');
    expect(desc).toContain('Grind Meter');
    expect(desc).toContain('Brain Juice');
  });

  it('translates courses via registered data overlays and keeps Indonesian as default', () => {
    expect(tCourse('Komunikasi Massa', 'id')).toBe('Komunikasi Massa');

    registerDataOverlay('en', {
      courses: {
        'Komunikasi Massa': 'Mass Communication',
      },
    });

    expect(tCourse('Komunikasi Massa', 'en')).toBe('Mass Communication');
    expect(tCourse('Metodologi Penelitian', 'en')).toBe('Research Methodology');
    expect(tCourse('Mata Kuliah Belum Terdaftar', 'en')).toBe('Mata Kuliah Belum Terdaftar'); // unmapped fallback
  });

  it('localizes real-world scientific techniques and categories across locales', () => {
    const rawTechnique = {
      id: 'TEK_01',
      name: 'Pomodoro Technique',
      category: 'Manajemen Waktu' as const,
      creator: 'Francesco Cirillo',
      originYear: '1987',
      sourceBookOrPaper: 'The Pomodoro Technique',
      realDefinition: 'Manajemen waktu interval berbasis timer fisik',
      cognitiveMechanism: 'Meredam time anxiety',
      practicalApplication: 'Memasang timer 25 menit',
      gameplayContext: 'Memberikan penambahan Poin Pemahaman',
    };

    // ID keeps original
    const idRes = localizeRealWorldTechnique(rawTechnique, 'id');
    expect(idRes.category).toBe('Manajemen Waktu');
    expect(idRes.realDefinition).toContain('Manajemen waktu interval');

    // EN translates definition and category
    const enRes = localizeRealWorldTechnique(rawTechnique, 'en');
    expect(enRes.category).toBe('Time Management');
    expect(enRes.realDefinition).toContain('physical timer');
    expect(enRes.cognitiveMechanism).toContain('time anxiety');

    // JA translates definition and category
    const jaRes = localizeRealWorldTechnique(rawTechnique, 'ja');
    expect(jaRes.category).toBe('時間管理');
    expect(jaRes.realDefinition).toContain('物理タイマー');
    expect(jaRes.cognitiveMechanism).toContain('前頭前野');

    // ZH translates definition and category
    const zhRes = localizeRealWorldTechnique(rawTechnique, 'zh');
    expect(zhRes.category).toBe('时间管理');
    expect(zhRes.realDefinition).toContain('番茄工作法');

    // ES-MX translates definition and category
    const esRes = localizeRealWorldTechnique(rawTechnique, 'es-MX');
    expect(esRes.category).toBe('Gestión del Tiempo');
    expect(esRes.realDefinition).toContain('temporizador físico');

    // FAL_05 (False Dilemma) creator localization
    const fal05Raw: RealWorldTechnique = {
      id: 'FAL_05',
      name: 'False Dilemma',
      category: 'Regulasi Diri & Psikologi',
      creator: 'Tradisi Logika Dikotomis & Aaron T. Beck',
      originYear: '1967',
      sourceBookOrPaper: 'Cognitive Therapy and the Emotional Disorders',
      realDefinition: 'Def',
      cognitiveMechanism: 'Mec',
      practicalApplication: 'App',
      gameplayContext: 'Ctx',
    };
    expect(localizeRealWorldTechnique(fal05Raw, 'id').creator).toBe('Tradisi Logika Dikotomis & Aaron T. Beck');
    expect(localizeRealWorldTechnique(fal05Raw, 'en').creator).toBe('Dichotomous Logic Tradition & Aaron T. Beck');
    expect(localizeRealWorldTechnique(fal05Raw, 'es-MX').creator).toBe('Tradición Lógica Dicotómica y Aaron T. Beck');
    expect(localizeRealWorldTechnique(fal05Raw, 'ja').creator).toBe('二分法論理の伝統＆アーロン・ベック');
    expect(localizeRealWorldTechnique(fal05Raw, 'zh').creator).toBe('二分逻辑传统与阿伦·贝克');

    // TEK_59 (Homecoming Break) creator localization
    const tek59Raw: RealWorldTechnique = {
      id: 'TEK_59',
      name: 'Homecoming Break',
      category: 'Kesehatan & Pemulihan',
      creator: 'Psikologi Pemulihan & Restorasi Sosial',
      originYear: '2011',
      sourceBookOrPaper: 'Paper',
      realDefinition: 'Def',
      cognitiveMechanism: 'Mec',
      practicalApplication: 'App',
      gameplayContext: 'Ctx',
    };
    expect(localizeRealWorldTechnique(tek59Raw, 'id').creator).toBe('Psikologi Pemulihan & Restorasi Sosial');
    expect(localizeRealWorldTechnique(tek59Raw, 'en').creator).toBe('Recovery Psychology & Social Restoration');
    expect(localizeRealWorldTechnique(tek59Raw, 'es-MX').creator).toBe('Psicología de Recuperación y Restauración Social');
  });

  it('localizes achievements and prevents rarities.Langka fallback', () => {
    // tRarity should cleanly fall back to tTier when given a CardTier value
    expect(tRarity('Langka' as any, 'ja')).toBe('レア');
    expect(tRarity('Langka' as any, 'en')).toBe('Rare');
    expect(tRarity('Langka' as any, 'zh')).toBe('进阶');
    expect(tRarity('Langka' as any, 'id')).toBe('Langka');

    const sampleAch = {
      id: 'ACH_026',
      name: 'Keseimbangan Hidup Semester',
      desc: 'Menuntaskan satu semester tanpa pernah terkena Burnout Total (Stres ≥ 10) atau Apatis (Joy = 0).',
      hint: 'Jaga suasana hati dan tingkat ketegangan pikiran tetap dalam rentang stabil sepanjang waktu.',
      category: 'Kesehatan Mental & Dinamika Kampus',
      sub_category: 'Keseimbangan Vitalitas',
    };

    // Japanese localization
    const jaAch = localizeAchievement(sampleAch, 'ja');
    expect(jaAch.name).toBe('セメスター・ライフバランス');
    expect(jaAch.desc).toContain('バーンアウト');
    expect(jaAch.hint).toContain('モチベーション');
    expect(jaAch.category).toBe('メンタルヘルス＆キャンパスライフ');
    expect(jaAch.sub_category).toBe('バイタリティ・バランス');

    // English localization
    const enAch = localizeAchievement(sampleAch, 'en');
    expect(enAch.name).toBe('Semester Life Balance');
    expect(enAch.desc).toContain('Total Burnout');
    expect(enAch.category).toBe('Mental Health & Campus Dynamics');
    expect(enAch.sub_category).toBe('Vitality Balance');

    // Chinese localization
    const zhAch = localizeAchievement(sampleAch, 'zh');
    expect(zhAch.name).toBe('学期身心平衡');
    expect(zhAch.desc).toContain('彻底崩溃');
    expect(zhAch.category).toBe('心理健康与校园动态');
    expect(zhAch.sub_category).toBe('活力身心平衡');

    // Spanish localization
    const esAch = localizeAchievement(sampleAch, 'es-MX');
    expect(esAch.name).toBe('Equilibrio de Vida Semestral');
    expect(esAch.desc).toContain('Burnout Total');
    expect(esAch.category).toBe('Salud Mental y Dinámica Universitaria');
    expect(esAch.sub_category).toBe('Balance de Vitalidad');

    // Test ACH_075 (Celyn's achievement from screenshot)
    const celynAch = {
      id: 'ACH_075',
      name: 'Sorak Semangat Celyn',
      desc: 'Mempertahankan nilai Joy minimal 8 selama 4 cycle berturut-turut bersama Celyn.',
      hint: 'Sebarkan aura positif Celyn untuk menjaga suasana hati selalu ceria.',
      category: 'Eksplorasi 12 Karakter & Mekanik Unik',
      sub_category: 'Feat Eksklusif',
    };
    const jaCelyn = localizeAchievement(celynAch, 'ja');
    expect(jaCelyn.name).toBe('セリンのチアスピリット');
    expect(jaCelyn.desc).toContain('ジョイ値8以上');
    expect(jaCelyn.category).toBe('12名の仲間たち＆固有ギミック');
    expect(jaCelyn.sub_category).toBe('固有偉業');
  });
});
