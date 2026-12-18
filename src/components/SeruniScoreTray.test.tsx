import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import type { ActiveRunState, TaskRunState } from '../data/types';
import { getFallacyCard } from '../data/fallacyCards';
import { SeruniScoreTray } from './SeruniScoreTray';
import { SeruniCardNoteBadge } from './SeruniMusicNotesSvg';
import { PinnedTasksDocket } from './PinnedTasksDocket';
import { StatGauge } from './StatGauge';
import { ConditionTray } from './ConditionTray';

const makeMockRun = (overrides: Partial<ActiveRunState> = {}): ActiveRunState =>
  ({
    seed: 42,
    rngState: 42,
    gameState: 'STATE_ACTION_SELECT',
    characterId: 'CHR-13',
    cycle: 13,
    phase: 'Pagi',
    stats: { energy: 6, joy: 5, stress: 2 },
    activeTasks: [],
    pinnedTaskIds: [],
    courseUnderstanding: { 'Komposisi & Orkestrasi Modern': 260 },
    deck: ['TEK_01'],
    drawPile: [],
    hand: ['TEK_01'],
    discardPile: [],
    exhaustPile: [],
    rerollsLeft: 2,
    thinningUsed: false,
    absenceCount: 0,
    burnoutStreak: 0,
    apathyStreak: 0,
    activeConditions: [],
    selectedTaskId: null,
    lectureActive: false,
    pendingEventId: null,
    actionHistory: [],
    finalEndingId: null,
    finalGpa: 0,
    finalScore: 0,
    seruniScoreSlots: [
      { note: 'Do', isDiscordant: false },
      { note: 'Re', isDiscordant: false },
      { note: 'Mi', isDiscordant: true },
    ],
    seruniHandNotes: ['Sol'],
    seruniIsScoreReady: false,
    seruniOverchargeJoy: 4,
    seruniPostConcertFatigueTurns: 2,
    seruniSarasvatiStacks: 10,
    ...overrides,
  }) as unknown as ActiveRunState;

describe('Seruni UI Render Checks', () => {
  it('renders transparent 5-line treble staff in sharp editorial Plus Jakarta Sans without Sarasvati/Reserve pills, plus combo shadow boxes', () => {
    const html = renderToString(<SeruniScoreTray run={makeMockRun()} />);
    expect(html).toContain('Do');
    expect(html).toContain('Re');
    expect(html).toContain('♭✕');
    expect(html).toContain('Partitur Nada');
    expect(html).toContain('Info Nada');
    expect(html).not.toContain('font-serif');
    expect(html).not.toContain('Cadangan Joy');
    expect(html).not.toContain('Sarasvati');
    expect(html).toContain('Duo');
    expect(html).toContain('Tangga');
  });

  it('renders positive reserve overcharge as 20/10 with chromatic rainbow bar while keeping burden danger red', () => {
    const energyHtml = renderToString(<StatGauge label="ENERGI" value={10} reserve={10} max={10} type="energy" />);
    expect(energyHtml).toContain('>20<');
    expect(energyHtml).toContain('/10');
    expect(energyHtml).toContain('+10');
    expect(energyHtml).toContain('stat-chromatic-segment');
    expect(energyHtml).not.toContain('OVER');

    const joyHtml = renderToString(<StatGauge label="JOY" value={10} reserve={10} max={10} type="joy" />);
    expect(joyHtml).toContain('>20<');
    expect(joyHtml).toContain('stat-chromatic-segment');

    const burdenHtml = renderToString(<StatGauge label="BEBAN" value={7} max={6} type="burden" />);
    expect(burdenHtml).toContain('OVER');
    expect(burdenHtml).toContain('bg-rose-600');
    expect(burdenHtml).not.toContain('stat-chromatic-segment');
  });

  it('shows Sarasvati numeric stack badge directly on ConditionTray pill', () => {
    const mockRun = makeMockRun({ seruniSarasvatiStacks: 14 });
    const trayHtml = renderToString(
      <ConditionTray
        conditions={[]}
        characterId="CHR-13"
        mentalBurden={2}
        stress={2}
        burnoutStreak={0}
        joy={5}
        apathyStreak={0}
        run={mockRun}
      />
    );
    expect(trayHtml).toContain('>14<');
  });

  it('renders Conductor ready state and TA-2 Ledakan Partitur 3rd bar without crashing', () => {
    const ta2: TaskRunState = {
      id: 'TSK-1320',
      characterId: 'CHR-13',
      course: 'Komposisi & Orkestrasi Modern',
      name: 'Resital Penampilan Musik',
      scale: 'Tugas Akhir',
      targetUnderstanding: 250,
      targetProgress: 120,
      progress: 120,
      lifespanBabak: 16,
      remainingBabak: 12,
      status: 'ACTIVE',
      spawnRange: { minCycle: 13, maxCycle: 16 },
      probability: 'Pool TA (Pasti)',
      requiresScoreExplosion: true,
      isScoreExplosionMet: false,
    };
    const readyRun = makeMockRun({
      seruniIsScoreReady: true,
      activeTasks: [ta2],
      pinnedTaskIds: ['TSK-1320'],
      selectedTaskId: 'TSK-1320',
    });

    const trayHtml = renderToString(<SeruniScoreTray run={readyRun} />);
    expect(trayHtml).toContain('Partitur 7/7 Penuh');

    const badgeHtml = renderToString(<SeruniCardNoteBadge note="Sol" locale="id" />);
    expect(badgeHtml).toContain('Sol');
    expect(badgeHtml).not.toContain('rounded-full');

    const falCard = getFallacyCard('FAL_01');
    expect(falCard?.id).toBe('FAL_01');

    const docketHtml = renderToString(
      <PinnedTasksDocket
        run={readyRun}
        onSelectTaskId={() => {}}
        onOpenSidebar={() => {}}
      />
    );
    expect(docketHtml).toContain('Ledakan Partitur');
    expect(docketHtml).toContain('0/1');
    expect(docketHtml).not.toContain('SIAP KUMPUL'); // Blocked until 1/1 Ledakan Partitur met!
  });
});
