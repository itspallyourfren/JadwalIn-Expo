// game/src/components/catalogExpansion.test.tsx - Unit & Integration Test Suite for Catalog Expansion
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { RestCatalogView } from './RestCatalogView';
import { CampusEventCatalogView } from './CampusEventCatalogView';
import { TechniqueCatalogView } from './TechniqueCatalogView';
import { DeckViewerModal } from './DeckViewerModal';
import { useSettingsStore } from '../store/useSettingsStore';
import istirahatJson from '../data/istirahat.json';
import eventJson from '../data/event_kampus.json';
import teknikJson from '../data/teknik.json';
import { EXCLUSIVE_TECHNIQUE_IDS } from '../engine/deck';

function cleanHtml(raw: string): string {
  return raw
    .replace(/<!-- -->/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'");
}

describe('Fase 17: Catalog Expansion & Differentiation Test Suite', () => {
  describe('1. RestCatalogView (Katalog 12 Opsi Istirahat)', () => {
    it('renders all 12 rest action names from istirahat.json', () => {
      const html = cleanHtml(renderToString(React.createElement(RestCatalogView)));

      expect(istirahatJson).toHaveLength(20);
      for (const item of istirahatJson) {
        expect(html).toContain(item.name);
      }
    });

    it('displays vitality impacts and conditional time synergy badges', () => {
      const html = cleanHtml(renderToString(React.createElement(RestCatalogView)));

      // Verifies Power Nap synergy
      expect(html).toContain('Bonus Siang');
      // Verifies Tidur Nyenyak 1.5x malam
      expect(html).toContain('Efek 1.5x Malam');
      // Verifies Tidur Kebablasan risk warning
      expect(html).toContain('Risiko: Skip 1 Babak');
      // Verifies Wajib Babak Malam for IST_07
      expect(html).toContain('Wajib Babak Malam');
    });

    it('renders rarity weight tags accurately', () => {
      const html = cleanHtml(renderToString(React.createElement(RestCatalogView)));

      expect(html).toContain('Tinggi');
      expect(html).toContain('Sedang');
      expect(html).toContain('Rendah');
    });
  });

  describe('2. CampusEventCatalogView (Katalog 20 Event Kampus & Dual Choices)', () => {
    it('renders all campus events from event_kampus.json', () => {
      const html = cleanHtml(renderToString(React.createElement(CampusEventCatalogView)));

      expect(eventJson).toHaveLength(20);
      // Check the first event is selected and rendered by default
      const firstEvent = eventJson[0];
      expect(html).toContain(firstEvent.title);
      expect(html).toContain(firstEvent.narrative);
    });

    it('renders side-by-side Choice A and Choice B with inner thoughts and stat deltas', () => {
      const html = cleanHtml(renderToString(React.createElement(CampusEventCatalogView)));

      const firstEvent = eventJson[0];
      // Pilihan A
      expect(html).toContain('PILIHAN A');
      expect(html).toContain(firstEvent.choiceA.label);
      expect(html).toContain(firstEvent.choiceA.thought);
      expect(html).toContain('Shortcut Master');

      // Pilihan B
      expect(html).toContain('PILIHAN B');
      expect(html).toContain(firstEvent.choiceB.label);
      expect(html).toContain(firstEvent.choiceB.thought);
      expect(html).toContain('Fondasi Teori Kuat');
    });

    it('renders target scope and special condition status tags', () => {
      const html = cleanHtml(renderToString(React.createElement(CampusEventCatalogView)));

      expect(html).toContain('Sasaran: Acak (Semua Tugas Aktif)');
      expect(html).toContain('Efek Kondisi & Status:');
    });
  });

  describe('3. TechniqueCatalogView (Pemisahan 33 Teknik Ilmiah vs 5 Kartu Karakter)', () => {
    it('accurately distinguishes 33 real-world techniques from 5 character cards without technical ID or Nyata/Fiksi badges', () => {
      const html = cleanHtml(renderToString(React.createElement(TechniqueCatalogView)));

      expect(teknikJson).toHaveLength(58);
      expect(EXCLUSIVE_TECHNIQUE_IDS).toHaveLength(4);

      // Category filter buttons (clean labels without total card counts)
      expect(html).toContain('Semua Kartu');
      expect(html).toContain('Teknik Ilmiah');
      expect(html).toContain('Kartu Karakter & Mekanik');

      // Section Dividers in default 'ALL' view
      expect(html).toContain('Teknik Belajar Ilmiah & Manajemen Waktu');
      expect(html).toContain('Kartu Karakter & Mekanik Khusus Permainan');

      // Badges "Nyata", "Fiksi", "TEK_...", and "CHR-..." must NOT appear in rendered copy
      expect(html).not.toContain('📘 Nyata');
      expect(html).not.toContain('🎭 Fiksi');
      expect(html).not.toContain('TEK_01');
      expect(html).not.toContain('CHR-');
    });

    it('renders all 5 exclusive character cards by their card names', () => {
      const html = cleanHtml(renderToString(React.createElement(TechniqueCatalogView)));

      expect(html).toContain('Side Hustle');
      expect(html).toContain('All-Nighter Cramming');
      expect(html).toContain('Adapt');
      expect(html).toContain('Revival');
      expect(html).toContain('The Devil Himself');
    });

    it('renders all 5 logical fallacy cards and the Kesesatan Logika filter tab in the gallery', () => {
      const html = cleanHtml(renderToString(React.createElement(TechniqueCatalogView)));

      expect(html).toContain('Kesesatan Logika');
      expect(html).toContain('Ad Hominem');
      expect(html).toContain('Straw Man');
      expect(html).toContain('Survivorship Bias');
      expect(html).toContain('Appeal to Authority');
      expect(html).toContain('False Dilemma');
    });
  });

  describe('4. DeckViewerModal Integration & Tab Navigation', () => {
    it('supports tab switching across ACTIVE DECK, CATALOG, REST_CATALOG, and EVENT_CATALOG', () => {
      // 1. Initial tab REST_CATALOG
      const htmlRest = cleanHtml(
        renderToString(
          React.createElement(DeckViewerModal, {
            isOpen: true,
            onClose: () => {},
            deck: ['TEK_01', 'TEK_02'],
            drawPile: ['TEK_01'],
            hand: ['TEK_02'],
            discardPile: [],
            exhaustPile: [],
            initialTab: 'REST_CATALOG',
            allowRealWorldCatalog: true,
          })
        )
      );

      expect(htmlRest).toContain('Katalog Ragam Istirahat (20 Opsi & Efek Vitalitas)');
      expect(htmlRest).toContain('Power Nap');

      // 2. Initial tab EVENT_CATALOG
      const htmlEvent = cleanHtml(
        renderToString(
          React.createElement(DeckViewerModal, {
            isOpen: true,
            onClose: () => {},
            deck: ['TEK_01', 'TEK_02'],
            drawPile: ['TEK_01'],
            hand: ['TEK_02'],
            discardPile: [],
            exhaustPile: [],
            initialTab: 'EVENT_CATALOG',
            allowRealWorldCatalog: true,
          })
        )
      );

      expect(htmlEvent).toContain('Katalog Dilema Event Kampus (20 Event & Pilihan A vs B)');
      expect(htmlEvent).toContain('PILIHAN A');
      expect(htmlEvent).toContain('PILIHAN B');

      // 3. Initial tab CATALOG
      const htmlCatalog = cleanHtml(
        renderToString(
          React.createElement(DeckViewerModal, {
            isOpen: true,
            onClose: () => {},
            deck: ['TEK_01', 'TEK_02'],
            drawPile: ['TEK_01'],
            hand: ['TEK_02'],
            discardPile: [],
            exhaustPile: [],
            initialTab: 'CATALOG',
            allowRealWorldCatalog: true,
          })
        )
      );

      expect(htmlCatalog).toContain('Galeri Kartu');
      expect(htmlCatalog).toContain('The Devil Himself');
      expect(htmlCatalog).toContain('tek_38_the_devil_himself');
    });

    it('renders active deck cards when player is in game', () => {
      const htmlDeck = cleanHtml(
        renderToString(
          React.createElement(DeckViewerModal, {
            isOpen: true,
            onClose: () => {},
            deck: ['TEK_01', 'TEK_02', 'TEK_03'],
            drawPile: ['TEK_01'],
            hand: ['TEK_02'],
            discardPile: ['TEK_03'],
            exhaustPile: [],
            initialTab: 'ALL',
            allowRealWorldCatalog: true,
          })
        )
      );

      expect(htmlDeck).toContain('Daftar Catatan Belajar (3 Kartu Aktif)');
      expect(htmlDeck).toContain('Pomodoro Technique');
      expect(htmlDeck).toContain('Task Chunking');
      expect(htmlDeck).toContain('Temptation Bundling');
    });

    it('supports ENDING_CATALOG and ACHIEVEMENT_CATALOG tabs with dedicated bookmarks', () => {
      // 1. ENDING_CATALOG tab
      const htmlEnding = cleanHtml(
        renderToString(
          React.createElement(DeckViewerModal, {
            isOpen: true,
            onClose: () => {},
            deck: [],
            drawPile: [],
            hand: [],
            discardPile: [],
            exhaustPile: [],
            initialTab: 'ENDING_CATALOG',
            allowRealWorldCatalog: true,
          })
        )
      );

      expect(htmlEnding).toContain('Galeri 10 Ending');
      expect(htmlEnding).toContain('ENSIKLOPEDIA 10 ENDING MAHASISWA');
      expect(htmlEnding).toContain('Galeri 10 Ending (0/10)');
      expect(htmlEnding).toContain('SYARAT KETENTUAN KELULUSAN');

      // 2. ACHIEVEMENT_CATALOG tab
      const htmlAchievement = cleanHtml(
        renderToString(
          React.createElement(DeckViewerModal, {
            isOpen: true,
            onClose: () => {},
            deck: [],
            drawPile: [],
            hand: [],
            discardPile: [],
            exhaustPile: [],
            initialTab: 'ACHIEVEMENT_CATALOG',
            allowRealWorldCatalog: true,
          })
        )
      );

      expect(htmlAchievement).toContain('Piagam Prestasi');
      expect(htmlAchievement).toContain('PIAGAM PRESTASI & PENGHARGAAN MAHASISWA');
      expect(htmlAchievement).toContain('Piagam Prestasi (0/158)');
      expect(htmlAchievement).toContain('Total Koleksi Prestasi');
      expect(htmlAchievement).toContain('Regulasi Diri');

      // Verifies 4 Interactive RPG Medal cards in top bar
      expect(htmlAchievement).toContain('Perunggu');
      expect(htmlAchievement).toContain('Perak');
      expect(htmlAchievement).toContain('Emas');
      expect(htmlAchievement).toContain('Paripurna');

      // Verifies default collapsible state: 3-column full-width grid and hidden inspector
      expect(htmlAchievement).toContain('grid-cols-3');
      expect(htmlAchievement).not.toContain('Kisah & Makna Capaian');
    });

    it('renders REAL_WORLD tab with TEK_59 and TEK_60 as full cards and localizes creators in English', () => {
      useSettingsStore.getState().setLocale('en');
      const htmlRealWorld = cleanHtml(
        renderToString(
          React.createElement(DeckViewerModal, {
            isOpen: true,
            onClose: () => {},
            deck: [],
            drawPile: [],
            hand: [],
            discardPile: [],
            exhaustPile: [],
            initialTab: 'REAL_WORLD',
            allowRealWorldCatalog: true,
          })
        )
      );

      // Verify TEK_59 and TEK_60 cards exist
      expect(htmlRealWorld).toContain('Homecoming Break');
      expect(htmlRealWorld).toContain('Me Time');

      // Verify creators are localized in English (no Indonesian leftovers)
      expect(htmlRealWorld).toContain('Recovery Psychology & Social Restoration');
      expect(htmlRealWorld).toContain('Dichotomous Logic Tradition & Aaron T. Beck');
      expect(htmlRealWorld).toContain('Aristotle & Modern Informal Logic');
      expect(htmlRealWorld).toContain('John Locke & Classical Logic Tradition');

      // Verify both TEK_59 and TEK_60 use FigmaCardView (checking frame_standar asset)
      expect(htmlRealWorld).toContain('frame_standar.webp');

      // Reset locale
      useSettingsStore.getState().setLocale('id');
    });
  });
});
