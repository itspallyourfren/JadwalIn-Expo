// src/screens/AudioSettingsModal.test.tsx - Tests for Privacy & Credits Tabs in Settings Modal
import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { t, type LocaleId } from '../engine/i18n';
import { CreditsTabContent } from '../components/CreditsTabContent';
import { PrivacyLegalTabContent } from '../components/PrivacyLegalTabContent';

const ALL_LOCALES: LocaleId[] = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX'];

describe('AudioSettingsModal: Privacy & Credits Tabs', () => {
  it('has localized tab labels for Privacy and Credits across all 6 locales', () => {
    for (const loc of ALL_LOCALES) {
      const privacyTab = t('settingsModal.tabPrivacy', undefined, loc);
      const creditsTab = t('settingsModal.tabCredits', undefined, loc);

      expect(privacyTab).not.toBe('settingsModal.tabPrivacy');
      expect(privacyTab.trim().length).toBeGreaterThan(0);

      expect(creditsTab).not.toBe('settingsModal.tabCredits');
      expect(creditsTab.trim().length).toBeGreaterThan(0);
    }
  });

  it('renders CreditsTabContent with mandatory attribution entities', () => {
    const html = renderToString(<CreditsTabContent locale="id" />);

    // Verification of mandatory attribution entities
    expect(html).toContain('Jadwal-In! Team');
    expect(html).toContain('Antigravity · Gemini · Claude');
    expect(html).toContain('DOVA-SYNDROME');
    expect(html).toContain('uisfx');
    expect(html).toContain('Plus Jakarta Sans');
    expect(html).toContain('React');
  });

  it('renders PrivacyLegalTabContent with anti-lawsuit clauses and disclaimers', () => {
    const html = renderToString(
      <PrivacyLegalTabContent
        locale="id"
        anonymousUserId="USR-TEST-123"
        researchConsent="GRANTED"
        onResetAnonymousUserId={() => {}}
        onDeclineResearchConsent={() => {}}
        onOpenResearchModal={() => {}}
      />
    );

    // Verification of essential privacy and legal clauses
    expect(html).toContain('localStorage');
    expect(html).toContain('USR-TEST-123');
    expect(html).toContain('Pomodoro');
    expect(html).toContain('Francesco Cirillo');
  });
});
