// game/src/components/lectureSlot.test.tsx - Unit tests for LectureSlot character-dynamic understanding points
import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { LectureSlot } from './LectureSlot';
import { useGameStore } from '../store/useGameStore';

function cleanHtml(raw: string): string {
  return raw
    .replace(/<!-- -->/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'");
}

describe('LectureSlot Understanding Point Dynamic Display', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null });
  });

  it('renders +20 for standard character (Raden / CHR-01) without Celyn disclaimer', () => {
    useGameStore.getState().initRun('CHR-01', 42);
    const html = cleanHtml(
      renderToString(
        React.createElement(LectureSlot, {
          onAttend: () => {},
          onSkip: () => {},
          absenceCount: 0,
          courseName: 'Komunikasi Massa',
          phase: 'Pagi',
        })
      )
    );

    expect(html).toContain('+20 Poin Pemahaman pada mata kuliah ini.');
    expect(html).not.toContain('Celyn');
    expect(html).not.toContain('+25');
    expect(html).toContain('BOLOS KULIAH');
    expect(html).not.toContain('Titip Absen');
  });

  it('renders +25 for Celyn (CHR-03) without cluttering disclaimer in parentheses', () => {
    useGameStore.getState().initRun('CHR-03', 42);
    const html = cleanHtml(
      renderToString(
        React.createElement(LectureSlot, {
          onAttend: () => {},
          onSkip: () => {},
          absenceCount: 0,
          courseName: 'Desain Grafis',
          phase: 'Pagi',
          isCelyn: true,
        })
      )
    );

    expect(html).toContain('+25 Poin Pemahaman pada mata kuliah ini.');
    expect(html).not.toContain('(+25 untuk Celyn)');
  });
});
