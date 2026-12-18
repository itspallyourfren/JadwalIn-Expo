import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { ConditionTray } from './ConditionTray';
import { GameplayTopBar } from './GameplayTopBar';
import { KarsaFinaleModal } from './KarsaFinaleModal';
import { CardDetailTouchModal } from './CardDetailTouchModal';
import { CardInspectorPanel } from './CardInspectorPanel';
import { TechniqueCatalogView } from './TechniqueCatalogView';
import { RealWorldDetailModal } from './RealWorldDetailModal';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import { KARSA_FINALE_TABLETOP_BG } from '../data/assetMap';
import { KARSA_REAL_WORLD_ENTRIES, KARSA_SEVEN_SINS_CARDS } from '../data/karsaCards';
import teknikJson from '../data/teknik.json';
import { t, type LocaleId } from '../engine/i18n';
import type { ActiveRunState, TechniqueData } from '../data/types';

const ALL_LOCALES: LocaleId[] = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX'];

const baseKarsaRun = {
  characterId: 'CHR-15',
  cycle: 5,
  phase: 'Siang',
  stats: { energy: 7, joy: 7, stress: 5 },
  karsaActiveMask: 'wrath',
  karsaIdStacks: 6,
  karsaSuperegoStacks: 8,
  karsaEgoStacks: 1,
  karsaIsInFinale: false,
  karsaFinaleTurnsLeft: 0,
  karsaFinalePoolProgress: 0,
  karsaFinalePoolUnderstanding: 0,
  deck: ['TEK_01', 'TEK_02'],
  hand: ['TEK_01'],
  handKarsaMasks: ['wrath'],
  activeTasks: [],
  pinnedTaskIds: [],
  courseUnderstanding: {},
  conditions: [],
} as unknown as ActiveRunState;

describe('CHR-15 Karsa UI, Figma Mask Rendering, & Mobile/Locale Parity', () => {
  it('renders ConditionTray Status Bar with animal clear-bg mask icons, FP Counter (49), and Finale badge', () => {
    const htmlNormal = renderToString(
      <ConditionTray
        conditions={[]}
        characterId="CHR-15"
        mentalBurden={1}
        run={baseKarsaRun}
      />
    );
    expect(htmlNormal).toContain('/assets/cards/masks/mask_icon_wrath.webp');
    expect(htmlNormal).toMatch(/15(?:<!-- -->)?\/(?:<!-- -->)?60/);
    expect(htmlNormal).not.toMatch(/\bkarsa\./);

    const htmlFinale = renderToString(
      <ConditionTray
        conditions={[]}
        characterId="CHR-15"
        mentalBurden={1}
        run={{
          ...baseKarsaRun,
          karsaIsInFinale: true,
          karsaFinaleTurnsLeft: 3,
          karsaFinalePoolProgress: 42,
          karsaFinalePoolUnderstanding: 28,
        }}
      />
    );
    expect(htmlFinale).toContain('FINALE');
    expect(htmlFinale).toContain('/assets/cards/masks/mask_icon_wrath.webp');

    // Even when 5+ other conditions exist, Mask & FP Counter stay pinned in the main bar (never hidden in +N overflow)
    const htmlOverflow = renderToString(
      <ConditionTray
        conditions={[
          { key: 'theZone', remainingBabak: 2 },
          { key: 'adrenalineRush', remainingBabak: 1 },
          { key: 'calmNoon', remainingBabak: 1 },
          { key: 'sleepDebt', remainingBabak: 2 },
          { key: 'taskFreeze', remainingBabak: 2 },
        ]}
        characterId="CHR-15"
        mentalBurden={6}
        stress={8}
        run={baseKarsaRun}
      />
    );
    expect(htmlOverflow).toContain('/assets/cards/masks/mask_icon_wrath.webp');
    expect(htmlOverflow).toMatch(/15(?:<!-- -->)?\/(?:<!-- -->)?60/);

    // Verify all karsa.* UI strings resolve non-empty in all 6 locales
    for (const loc of ALL_LOCALES) {
      expect(t('karsa.trayTitle', undefined, loc)).not.toContain('karsa.');
      expect(t('karsa.finalePickModalTitle', undefined, loc)).not.toContain('karsa.');
      expect(t('karsa.finaleLockDocket', undefined, loc)).not.toContain('karsa.');
      expect(t('karsa.guideClickHint', undefined, loc)).not.toContain('karsa.');
    }
  });

  it('renders KarsaFinaleModal with all 7 deadly sins penalty-free choices and mobile scroll support', () => {
    const onSelect = vi.fn();
    const html = renderToString(<KarsaFinaleModal isOpen onSelectMask={onSelect} />);

    expect(html).toContain('Finale Performance');
    expect(html).toContain('max-h-[88vh]');
    expect(html).toContain('overflow-y-auto');
    for (const sin of ['wrath', 'pride', 'greed', 'sloth', 'gluttony', 'envy', 'lust']) {
      expect(html).toContain(`/assets/cards/masks/mask_icon_${sin}.webp`);
    }
  });

  it('renders gallery SIN_* cards with 7ds full animal mask art, while in-game masked technique cards keep technique art', () => {
    const sin01 = KARSA_SEVEN_SINS_CARDS.find((c) => c.id === 'SIN_01')!;
    const galleryHtml = renderToString(<FigmaCardView card={sin01} width={220} />);
    expect(galleryHtml).toContain('/assets/cards/templates/frame_karsa_wrath.webp');
    expect(galleryHtml).toContain('/assets/cards/illustrations/karsa_mask_wrath.webp');
    expect(galleryHtml).toContain('font-size:128px');
    expect(galleryHtml).toContain('color:#000000');
    expect(galleryHtml).toContain('drop-shadow(-9px 4px 0px rgba(0, 0, 0, 0.5))');
    expect(galleryHtml).toContain('-webkit-text-stroke:8px #FF6629');
    expect(galleryHtml).toContain('paint-order:stroke fill');

    const tek01 = (teknikJson as TechniqueData[]).find((tData) => tData.id === 'TEK_01')!;
    const inGameMaskedHtml = renderToString(
      <FigmaCardView card={tek01} width={220} karsaMaskOverride="wrath" />
    );
    expect(inGameMaskedHtml).toContain('/assets/cards/templates/frame_karsa_wrath.webp');
    expect(inGameMaskedHtml).toContain('/assets/cards/illustrations/tek (1).webp');
    expect(inGameMaskedHtml).not.toContain('karsa_mask_wrath.webp');
  });

  it('renders Karsa mask banners in CardInspectorPanel and CardDetailTouchModal with zero raw ID leaks', () => {
    const tek01 = (teknikJson as TechniqueData[]).find((tData) => tData.id === 'TEK_01')!;

    const inspectorHtml = renderToString(
      <CardInspectorPanel card={tek01} isLocked={false} karsaMask="lust" isKarsaFinale={false} />
    );
    expect(inspectorHtml).toContain('/assets/cards/masks/mask_icon_lust.webp');
    expect(inspectorHtml).toContain('Lust');
    expect(inspectorHtml).not.toMatch(/\b(CHR-15|SIN_0|TEK_01)\b/);

    const touchModalHtml = renderToString(
      <CardDetailTouchModal
        card={tek01}
        isOpen
        isPlayable
        characterId="CHR-15"
        karsaMask="pride"
        onPlaceOnTable={() => {}}
        onClose={() => {}}
      />
    );
    expect(touchModalHtml).toContain('/assets/cards/masks/mask_icon_pride.webp');
    expect(touchModalHtml).toContain('Pride');
    expect(touchModalHtml).toContain('overflow-y-auto');
  });

  it('keeps Vitality gauges visible and hides Mental Burden in GameplayTopBar during Final Performance', () => {
    const finaleTopBarHtml = renderToString(
      <GameplayTopBar
        run={{
          ...(baseKarsaRun as unknown as ActiveRunState),
          activeConditions: [],
          burnoutStreak: 0,
          apathyStreak: 0,
          karsaIsInFinale: true,
          karsaFinaleTurnsLeft: 5,
        }}
        targetTask={undefined}
        chapter={2}
        mentalBurden={3}
        isKarsaFinale
        onSelectTaskId={() => {}}
        onOpenSidebar={() => {}}
        onOpenPause={() => {}}
      />
    );
    expect(finaleTopBarHtml).toContain('id="tutorial-vitals"');
    expect(finaleTopBarHtml).toContain('id="tutorial-stat-energy"');
    expect(finaleTopBarHtml).toContain('id="tutorial-stat-joy"');
    expect(finaleTopBarHtml).toContain('id="tutorial-stat-stress"');
    expect(finaleTopBarHtml).not.toContain('id="tutorial-stat-burden"');
  });

  it('exposes all 7 Mask cards in TechniqueCatalogView and RealWorldDetailModal cleanly with zero raw IDs', () => {
    const catalogHtml = renderToString(<TechniqueCatalogView />);
    for (const sinCard of KARSA_SEVEN_SINS_CARDS) {
      expect(catalogHtml).toContain(sinCard.name);
    }
    expect(catalogHtml).not.toMatch(/\b(SIN_0\d|CHR-15)\b/);

    const rwHtml = renderToString(
      <RealWorldDetailModal
        isOpen
        technique={KARSA_REAL_WORLD_ENTRIES[0]}
        onClose={() => {}}
        onNext={() => {}}
        onPrev={() => {}}
        currentIndex={0}
        totalCount={1}
      />
    );
    expect(rwHtml).toContain('Mask of Wrath');
    expect(rwHtml).not.toContain('Peluang muncul meningkat');
    expect(rwHtml).not.toMatch(/\b(SIN_01|CHR-15)\b/);
    expect(KARSA_FINALE_TABLETOP_BG).toBe('/assets/bg/tabletop_karsa_finale.webp');
  });
});
