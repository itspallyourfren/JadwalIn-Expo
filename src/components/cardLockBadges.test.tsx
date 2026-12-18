// src/components/cardLockBadges.test.tsx - SSR and contract tests for CardLockBadges
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { CardLockBadges } from './CardLockBadges';

describe('CardLockBadges', () => {
  it('renders nothing when no cards are locked or deferred (permanent exhaust cards live in ConditionTray summary debuff)', () => {
    const html = renderToString(
      <CardLockBadges
        run={{
          cycle: 6,
          deferredReturnCards: [],
          longTermMemoryPile: [],
          exhaustPile: ['TEK_24'],
        }}
      />
    );
    expect(html).toBe('');
  });

  it('renders 1 chip per deferred/chapter locked card with duration number (cycles left) without permanent exhaust chips or internal IDs', () => {
    const html = renderToString(
      <CardLockBadges
        run={{
          cycle: 6,
          deferredReturnCards: [
            { techniqueId: 'TEK_06', returnAtCycle: 9, returnAtPhase: 'Pagi' },
            { techniqueId: 'TEK_54', returnAtCycle: 7, returnAtPhase: 'Pagi', echoStage: 2 },
          ],
          longTermMemoryPile: ['TEK_39'],
          exhaustPile: ['TEK_24'],
        }}
      />
    );
    expect(html).toContain('tutorial-card-lock-badges');
    expect(html).toContain('Rule of 85');
    expect(html).toContain('Spaced Echo');
    expect(html).toContain('Sleep Consolidation');
    expect(html).not.toContain('All-Nighter Cramming');
    // Durations: 3 (for cycle 6->9), 1 (for cycle 6->7); no permanent ✕ chip in top bar
    expect(html).toContain('>3<');
    expect(html).toContain('>1<');
    expect(html).not.toContain('>✕<');
    // Hukum #13: no raw internal code IDs in visible text/alt
    expect(html).not.toContain('TEK_06');
    expect(html).not.toContain('TEK_54');
    expect(html).not.toContain('TEK_39');
    expect(html).not.toContain('TEK_24');
  });
});
