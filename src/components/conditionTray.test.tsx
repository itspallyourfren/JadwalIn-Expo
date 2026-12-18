import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { ConditionTray, resolveConditionMeta } from './ConditionTray';
import { getSystemConditionText } from '../data/locales/systemConditionLocales';
import { getDynamicConditionText } from '../data/locales/dynamicConditionLocales';
import { STATIC_CONDITION_LOCALES } from '../data/locales/conditionLocales';
import { useSettingsStore } from '../store/useSettingsStore';
import type { LocaleId } from '../engine/i18n';
import type { ActiveRunState, ConditionState } from '../data/types';

const ALL_LOCALES: LocaleId[] = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX'];

describe('ConditionTray Comprehensive Stat Conditions & Localization', () => {
  it('verifies the 6 V2 conditions are in resolveConditionMeta with correct types and icons', () => {
    const v2Keys = [
      { key: 'sleep_inertia', expectedType: 'DEBUFF' },
      { key: 'nsdr_alertness', expectedType: 'BUFF' },
      { key: 'exercise_snack_focus', expectedType: 'BUFF' },
      { key: 'tahu_celah', expectedType: 'BUFF' },
      { key: 'meja_bersih', expectedType: 'BUFF' },
      { key: 'jam_terbang', expectedType: 'BUFF' },
      { key: 'calm_noon_cooldown', expectedType: 'SPECIAL' },
    ];

    for (const { key, expectedType } of v2Keys) {
      const cond: ConditionState = {
        key,
        name: key,
        type: 'Buff',
        durationTurns: 1,
      };

      for (const loc of ALL_LOCALES) {
        const { meta } = resolveConditionMeta(cond, loc);
        expect(meta).toBeDefined();
        expect(meta.type).toBe(expectedType);
        expect(meta.title).toBeTruthy();
        expect(meta.desc).toBeTruthy();
        // Check no untranslated fallback like raw key
        expect(meta.title).not.toBe(key);
      }
    }
  });

  it('verifies STATIC_CONDITION_LOCALES has complete translations for all 6 V2 conditions across non-id locales', () => {
    const v2Keys = [
      'sleep_inertia',
      'nsdr_alertness',
      'exercise_snack_focus',
      'tahu_celah',
      'meja_bersih',
      'jam_terbang',
    ];

    const nonIdLocales: Exclude<LocaleId, 'id'>[] = ['en', 'en-slang', 'zh', 'ja', 'es-MX'];
    for (const loc of nonIdLocales) {
      for (const key of v2Keys) {
        const entry = STATIC_CONDITION_LOCALES[loc][key];
        expect(entry, `Missing ${key} in ${loc}`).toBeDefined();
        expect(entry.title.length).toBeGreaterThan(0);
        expect(entry.desc.length).toBeGreaterThan(0);
      }
    }
  });

  it('verifies all 27 system conditions have complete non-empty translations across all 6 locales', () => {
    const systemKeys = [
      'hazard_high_stress',
      'hazard_absence_warning',
      'hazard_sleep_debt_buildup',
      'clutch_submit_active',
      'closing_phase_active',
      'competition_ipk_bonus',
      'hand_fallacy_aura',
      'pending_hand_size_bonus',
      'pending_free_rerolls',
      'pending_reserved_category',
      'pending_reserved_study_card',
      'pending_focus_cap',
      'pending_sleep_consolidation',
      'pending_if_then_plan',
      'deferred_return_cards',
      'long_term_memory_pile',
      'taruhan_safety_net',
      'raden_night_fatigue',
      'raden_social_rest',
      'celyn_perfectionist',
      'fabian_morning_hustle',
      'fabian_no_rest_threat',
      'fabian_side_hustle',
      'divan_reflective_learner',
      'sheva_deep_architect',
      'bhumi_adapt_cooldown',
      'nindya_drafting_fatigue',
      'exhausted_cards_summary',
    ];

    for (const key of systemKeys) {
      for (const loc of ALL_LOCALES) {
        const res = getSystemConditionText(key, loc, {
          stress: 8,
          absenceCount: 1,
          nights: 2,
          bonus: 0.25,
          count: 2,
          category: 'Analitis',
          cap: 3,
          streak: 2,
        });
        expect(res, `Failed for key ${key} in locale ${loc}`).not.toBeNull();
        expect(res!.title.length, `Empty title for ${key} in ${loc}`).toBeGreaterThan(0);
        expect(res!.desc.length, `Empty desc for ${key} in ${loc}`).toBeGreaterThan(0);

        // Also check via getDynamicConditionText
        const dynRes = getDynamicConditionText(key, loc, {
          stress: 8,
          absenceCount: 1,
          nights: 2,
          bonus: 0.25,
          count: 2,
          category: 'Analitis',
          cap: 3,
          streak: 2,
        });
        expect(dynRes, `dynRes failed for ${key} in ${loc}`).not.toBeNull();
        expect(dynRes!.title).toBe(res!.title);
      }
    }
  });

  it('renders ConditionTray with active system hazards and pending queues in SSR without error', () => {
    const mockRun: Partial<ActiveRunState> = {
      phase: 'Malam',
      absenceCount: 1,
      sleepDebtNights: 2,
      isClutchSubmitted: true,
      competitionIpkBonus: 0.25,
      hand: ['FAL_01', 'TEK_01', 'TEK_02'],
      pendingHandMods: {
        handSizeBonus: 1,
        freeRerolls: 1,
        reservedCategory: ['Analitis'],
        reservedStudyCard: true,
        focusCap: 3,
        expiresInPhases: 1,
      },
      pendingEffects: [
        {
          id: 'eff-1',
          dueAtCycle: 2,
          dueAtPhase: 'Pagi',
          sourceTechniqueId: 'TEK_39',
          type: 'sleepConsolidation',
          createdAtCycle: 1,
          createdAtPhase: 'Malam',
        },
        {
          id: 'eff-2',
          dueAtCycle: 2,
          dueAtPhase: 'Malam',
          sourceTechniqueId: 'TEK_49',
          type: 'ifThenCheck',
          createdAtCycle: 1,
          createdAtPhase: 'Malam',
        },
      ],
      deferredReturnCards: [
        { techniqueId: 'TEK_05', returnAtCycle: 2, returnAtPhase: 'Pagi' },
      ],
      longTermMemoryPile: ['TEK_39'],
      exhaustPile: ['TEK_01', 'TEK_03', 'TEK_04'],
      riskFailStreak: 2,
    };

    for (const loc of ALL_LOCALES) {
      useSettingsStore.setState({ locale: loc });
      const html = renderToString(
        <ConditionTray
          conditions={[
            { key: 'sleep_inertia', name: 'Sleep Inertia', type: 'Debuff', durationTurns: 1 },
            { key: 'nsdr_alertness', name: 'Kewaspadaan NSDR', type: 'Buff', durationTurns: 1 },
          ]}
          characterId="CHR-01"
          mentalBurden={5}
          stress={8}
          burnoutStreak={0}
          joy={8}
          apathyStreak={0}
          run={mockRun as ActiveRunState}
        />
      );

      expect(html).toBeTruthy();
      expect(html).toContain('relative');
      expect(html).toContain('>3<');
    }
  });

  it('verifies Hukum #13 compliance: no raw internal codes exposed in player-facing titles or descriptions', () => {
    const systemKeys = [
      'hazard_high_stress',
      'hazard_absence_warning',
      'hazard_sleep_debt_buildup',
      'clutch_submit_active',
      'closing_phase_active',
      'competition_ipk_bonus',
      'hand_fallacy_aura',
      'pending_hand_size_bonus',
      'pending_free_rerolls',
      'pending_reserved_category',
      'pending_reserved_study_card',
      'pending_focus_cap',
      'pending_sleep_consolidation',
      'pending_if_then_plan',
      'deferred_return_cards',
      'long_term_memory_pile',
      'taruhan_safety_net',
      'raden_night_fatigue',
      'raden_social_rest',
      'celyn_perfectionist',
      'fabian_morning_hustle',
      'fabian_no_rest_threat',
      'fabian_side_hustle',
      'divan_reflective_learner',
      'sheva_deep_architect',
      'bhumi_adapt_cooldown',
      'nindya_drafting_fatigue',
      'exhausted_cards_summary',
    ];

    const forbiddenRegex = /\b(TEK_\d+|FAL_\d+|CHR-\d+|TSK-\d+|END_\d+|ACH_\d+)\b/i;

    for (const key of systemKeys) {
      for (const loc of ALL_LOCALES) {
        const text = getSystemConditionText(key, loc, {
          stress: 8,
          absenceCount: 1,
          nights: 2,
          bonus: 0.25,
          count: 2,
          category: 'Analitis',
          cap: 3,
          streak: 2,
        });

        expect(text!.title).not.toMatch(forbiddenRegex);
        expect(text!.desc).not.toMatch(forbiddenRegex);
      }
    }
  });

  it('localizes CHR-15 Karsa conditions (karsa_active_mask & karsa_freud_fp) across all 6 locales and SSR renders cleanly', () => {
    const karsaMaskParams = { sin: 'Wrath', pos: '+100%', neg: 'Stress 2x', finale: 0 };
    const karsaFpParams = { fp: 16, threshold: 60, id: 6, superego: 9, ego: 1, prog: 0, und: 0, finale: 0 };

    for (const loc of ALL_LOCALES) {
      if (loc !== 'id') {
        const mRes = getDynamicConditionText('karsa_active_mask', loc, karsaMaskParams);
        const fpRes = getDynamicConditionText('karsa_freud_fp', loc, karsaFpParams);
        expect(mRes?.title, `karsa_active_mask title missing in ${loc}`).toBeTruthy();
        expect(mRes?.desc, `karsa_active_mask desc missing in ${loc}`).toBeTruthy();
        expect(fpRes?.title, `karsa_freud_fp title missing in ${loc}`).toBeTruthy();
        expect(fpRes?.desc, `karsa_freud_fp desc missing in ${loc}`).toBeTruthy();
        expect(mRes!.title).not.toContain('Topeng Aktif');
        expect(fpRes!.title).toContain('Final Performance');
      }

      useSettingsStore.setState({ locale: loc });
      const html = renderToString(
        <ConditionTray
          conditions={[]}
          characterId="CHR-15"
          mentalBurden={3}
          stress={4}
          burnoutStreak={0}
          joy={7}
          apathyStreak={0}
          run={
            {
              characterId: 'CHR-15',
              phase: 'Siang',
              cycle: 4,
              karsaActiveMask: 'wrath',
              karsaIsInFinale: false,
              karsaIdStacks: 8,
              karsaSuperegoStacks: 9,
              karsaEgoStacks: 1,
            } as Partial<ActiveRunState> as ActiveRunState
          }
        />
      );
      expect(html).toBeTruthy();
      expect(html).toContain('18/60');
    }
  });
});
