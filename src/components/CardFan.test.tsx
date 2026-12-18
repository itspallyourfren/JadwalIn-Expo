// game/src/components/CardFan.test.tsx
// Component rendering and fan geometry verification for CardFan
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { CardFan } from './CardFan';
import type { TechniqueId } from '../data/types';

describe('CardFan Component', () => {
  const dummyHand: TechniqueId[] = ['TEK_01', 'TEK_02', 'TEK_03'];

  it('renders standard 3-card hand with proper card width and tutorial IDs', () => {
    const html = renderToString(
      React.createElement(CardFan, {
        hand: dummyHand,
        selectedCardId: null,
        currentEnergy: 10,
        currentPhase: 'Pagi',
        onPlayCard: () => {},
        onCancelCard: () => {},
      })
    );

    expect(html).toContain('tutorial-card-TEK_01');
    expect(html).toContain('tutorial-card-TEK_02');
    expect(html).toContain('tutorial-card-TEK_03');
    // Verify upscale cardWidth (330px with margin -165px)
    expect(html).toContain('margin-left:-165px');
    expect(html).toContain('width:330px');
  });

  it('renders played card with selection outline and cancel action button', () => {
    const html = renderToString(
      React.createElement(CardFan, {
        hand: dummyHand,
        selectedCardId: 'TEK_01',
        selectedCardIndex: 0,
        currentEnergy: 10,
        currentPhase: 'Pagi',
        onPlayCard: () => {},
        onCancelCard: () => {},
      })
    );

    expect(html).toContain('Batal Pilih Kartu');
    expect(html).toContain('ESC');
  });

  it('renders 2-card hand for CHR-02 Nirmala in Pagi phase with passive badge', () => {
    const html = renderToString(
      React.createElement(CardFan, {
        hand: ['TEK_01', 'TEK_02'],
        selectedCardId: null,
        currentEnergy: 10,
        currentPhase: 'Pagi',
        characterId: 'CHR-02',
        onPlayCard: () => {},
        onCancelCard: () => {},
      })
    );

    expect(html).toContain('Lesu Pagi: 2 Pilihan Kartu');
    expect(html).toContain('tutorial-card-TEK_01');
    expect(html).toContain('tutorial-card-TEK_02');
  });
});
