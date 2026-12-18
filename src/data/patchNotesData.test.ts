import { describe, expect, it } from 'vitest';
import type { LocaleId } from './locales/types';
import { getWartaContent } from './patchNotesData';

const ALL_LOCALES: LocaleId[] = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX'];
const INTERNAL_CODE_REGEX = /\b(TEK_\d+|FAL_\d+|CHR-\d+|END_\d+|ACH_\d+|TSK-\d+)\b/;

describe('Warta (Developer Update Notes) Modular Multi-Language Completeness', () => {
  it('provides complete, non-empty modular pages (including mandatory latest, cards, app + systems) for all 6 locales', () => {
    for (const locale of ALL_LOCALES) {
      const content = getWartaContent(locale);

      expect(content.shell.title.trim().length).toBeGreaterThan(0);
      expect(content.shell.versionTag.trim().length).toBeGreaterThan(0);
      expect(content.shell.prevLabel.trim().length).toBeGreaterThan(0);
      expect(content.shell.nextLabel.trim().length).toBeGreaterThan(0);
      expect(content.shell.closeButton.trim().length).toBeGreaterThan(0);

      const tabIds = content.tabs.map((t) => t.id);
      expect(tabIds).toContain('latest');
      expect(tabIds).toContain('cards');
      expect(tabIds).toContain('app');
      expect(tabIds).toEqual(['latest', 'systems', 'cards', 'app']);

      for (const tab of content.tabs) {
        expect(tab.label.trim().length).toBeGreaterThan(0);
        expect(tab.sub.trim().length).toBeGreaterThan(0);
      }

      expect(content.latest.headline.trim().length).toBeGreaterThan(0);
      expect(content.latest.highlights).toHaveLength(3);
      expect(content.latest.details.length).toBeGreaterThanOrEqual(3);

      expect(content.systems.headline.trim().length).toBeGreaterThan(0);
      expect(content.systems.items.length).toBeGreaterThanOrEqual(8);

      expect(content.cards.notes.length).toBeGreaterThanOrEqual(16);
      expect(content.cards.notes.filter((n) => n.type === 'BUFF').length).toBeGreaterThanOrEqual(6);
      expect(content.cards.notes.filter((n) => n.type === 'ADJUST').length).toBeGreaterThanOrEqual(6);
      expect(content.cards.notes.filter((n) => n.type === 'REWORK').length).toBeGreaterThanOrEqual(3);
      for (const note of content.cards.notes) {
        expect(note.scope.trim().length).toBeGreaterThan(0);
        expect(note.after.trim().length).toBeGreaterThan(0);
        expect(note.reason.trim().length).toBeGreaterThan(0);
      }

      expect(content.app.features).toHaveLength(3);
      expect(content.app.ctaLabel.trim().length).toBeGreaterThan(0);
    }
  });

  it('never leaks internal system codes (TEK_nn, FAL_nn, CHR-nn, END_nn, ACH_nn) into player-facing text', () => {
    for (const locale of ALL_LOCALES) {
      const serialized = JSON.stringify(getWartaContent(locale));
      expect(serialized).not.toMatch(INTERNAL_CODE_REGEX);
    }
  });

  it('localizes shell, tabs, and all pages cleanly without Indonesian leakage in non-id locales', () => {
    const idContent = getWartaContent('id');
    for (const locale of ALL_LOCALES.filter((l) => l !== 'id')) {
      const content = getWartaContent(locale);
      expect(content.shell.closeButton).not.toBe(idContent.shell.closeButton);
      expect(content.shell.prevLabel).not.toBe(idContent.shell.prevLabel);
      expect(content.latest.headline).not.toBe(idContent.latest.headline);
      expect(content.systems.headline).not.toBe(idContent.systems.headline);
      expect(content.systems.items[0].desc).not.toBe(idContent.systems.items[0].desc);
      expect(content.cards.notes[0].reason).not.toBe(idContent.cards.notes[0].reason);
      expect(content.cards.notes[3].reason).not.toBe(idContent.cards.notes[3].reason);
      expect(content.cards.searchPlaceholder).not.toBe(idContent.cards.searchPlaceholder);
      expect(content.app.headline).not.toBe(idContent.app.headline);
      expect(content.app.ctaLabel).not.toBe(idContent.app.ctaLabel);
    }
  });
});
