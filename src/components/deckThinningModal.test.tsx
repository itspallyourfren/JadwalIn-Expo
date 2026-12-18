// game/src/components/deckThinningModal.test.tsx - Unit & Integration Tests for PG-06 Deck Thinning Modal & Exclusive Card Protection
import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { DeckThinningModal } from '../screens/DeckThinningModal';
import { useGameStore } from '../store/useGameStore';
import type { ActiveRunState } from '../data/types';

function cleanHtml(raw: string): string {
  return raw
    .replace(/<!-- -->/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'");
}

describe('PG-06: DeckThinningModal Exclusive Card Protection', () => {
  beforeEach(() => {
    useGameStore.getState().initRun('CHR-04', 42);
  });

  it('renders exclusive card with EKSKLUSIF badge and Eksklusif (Terkunci) label in grid album', () => {
    const run = useGameStore.getState().currentRun!;
    const html = cleanHtml(
      renderToString(React.createElement(DeckThinningModal, { isOpen: true, onClose: () => {}, run }))
    );

    // Header and Album exist
    expect(html).toContain('TRANSISI CHAPTER · RAPIKAN CATATAN BELAJAR');
    expect(html).toContain('HAPUS 1 METODE LAMA DARI CATATAN');

    // Total cards for Fabian starter deck = 8 (7 common + TEK_23)
    expect(html).toContain('Total Kartu Tersimpan:');
    expect(html).toContain('8');

    // Both normal and exclusive cards are displayed
    expect(html).toContain('Side Hustle');

    // Exclusive card has the EKSKLUSIF badge and locked action label
    expect(html).toContain('EKSKLUSIF');
    expect(html).toContain('Eksklusif (Terkunci)');

    // Normal card has the standard inspection label
    expect(html).toContain('Lihat Detail & Hapus');
  });

  it('renders exclusive cards for Rendra CHR-09 (TEK_38) with EKSKLUSIF badge and lock', () => {
    useGameStore.getState().initRun('CHR-09', 42);
    const rendraRun: ActiveRunState = useGameStore.getState().currentRun!;

    const html = cleanHtml(
      renderToString(React.createElement(DeckThinningModal, { isOpen: true, onClose: () => {}, run: rendraRun }))
    );

    expect(html).toContain('The Devil Himself');
    expect(html).toContain('EKSKLUSIF');
    expect(html).toContain('Eksklusif (Terkunci)');
  });

  it('renders exclusive cards for Bhumi CHR-07 (TEK_36) and Mahika CHR-08 (TEK_37) with EKSKLUSIF badge and lock', () => {
    useGameStore.getState().initRun('CHR-07', 42);
    const expertRun: ActiveRunState = {
      ...useGameStore.getState().currentRun!,
      deck: ['TEK_01', 'TEK_02', 'TEK_03', 'TEK_36', 'TEK_37'],
    };

    const html = cleanHtml(
      renderToString(React.createElement(DeckThinningModal, { isOpen: true, onClose: () => {}, run: expertRun }))
    );

    expect(html).toContain('Adapt');
    expect(html).toContain('Revival');
    expect(html).toContain('EKSKLUSIF');
  });

  it('does not render when isOpen is false', () => {
    const run = useGameStore.getState().currentRun!;
    const html = renderToString(React.createElement(DeckThinningModal, { isOpen: false, onClose: () => {}, run }));
    expect(html).toBe('');
  });
});
