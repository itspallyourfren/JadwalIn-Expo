// src/engine/expoRun.test.ts — Deterministic simulation, balance, and asset integrity tests for Expo Version
import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect, beforeEach } from 'vitest'
import {
  EXPO_CHARACTER_IDS,
  EXPO_GALLERY_SLIDES,
  EXPO_MAX_CYCLES,
  EXPO_QR_ASSET_PATH,
  EXPO_SCRIPTS,
} from '../data/expoConfig'
import { getCharacterAsset } from '../data/assetMap'
import { resolveCardTemplateAndArt } from '../prototype/card_lab/figmaCardResolver'
import { getStorySceneLines } from './story'
import { UI_ID } from '../data/locales/ui_id'
import { UI_EN } from '../data/locales/ui_en'
import {
  createExpoRunState,
  drawFromExpoQueue,
  evaluateExpoResult,
  nextExpoRestId,
  rerollFromExpoQueue,
  shouldEndExpoRun,
} from './expoRun'
import { useGameStore } from '../store/useGameStore'

const publicDir = path.resolve(__dirname, '../../public')

describe('Expo Run Engine & Configuration', () => {
  beforeEach(() => {
    useGameStore.getState().quitToMainMenu()
  })

  it('initializes all 3 curated characters with 2 pinned tasks and unique IDs', () => {
    const allTaskIds = new Set<string>()
    for (const charId of EXPO_CHARACTER_IDS) {
      const run = createExpoRunState(charId)
      expect(run.isExpoMode).toBe(true)
      expect(run.characterId).toBe(charId)
      expect(run.activeTasks).toHaveLength(2)
      expect(run.pinnedTaskIds).toHaveLength(2)
      expect(run.activeTasks[0].scale).toBe('Kecil')
      expect(run.activeTasks[1].scale).toBe('Sedang')
      expect(run.hand).toHaveLength(3)
      for (const task of run.activeTasks) {
        expect(allTaskIds.has(task.id)).toBe(false)
        allTaskIds.add(task.id)
        expect(run.courseUnderstanding[task.course]).toBeGreaterThanOrEqual(0)
      }
      if (charId === 'CHR-07') {
        expect(run.energyReserve).toBe(0)
        expect(run.isOverwhelmed).toBe(false)
      }
    }
  })

  it('uses identical target numbers across all 3 characters with unique task names', () => {
    const raden = createExpoRunState('CHR-01').activeTasks
    const nirmala = createExpoRunState('CHR-02').activeTasks
    const bhumi = createExpoRunState('CHR-07').activeTasks

    for (let i = 0; i < 2; i += 1) {
      expect(nirmala[i].targetProgress).toBe(raden[i].targetProgress)
      expect(nirmala[i].targetUnderstanding).toBe(raden[i].targetUnderstanding)
      expect(bhumi[i].targetProgress).toBe(raden[i].targetProgress)
      expect(bhumi[i].targetUnderstanding).toBe(raden[i].targetUnderstanding)
      expect(new Set([raden[i].name, nirmala[i].name, bhumi[i].name]).size).toBe(3)
    }
  })

  it('draws, rerolls, and rests deterministically without shuffle', () => {
    for (const charId of EXPO_CHARACTER_IDS) {
      const d1 = drawFromExpoQueue(charId, 0, 3)
      const d2 = drawFromExpoQueue(charId, 0, 3)
      expect(d1).toEqual(d2)

      const r1 = rerollFromExpoQueue(charId, 0, 3)
      const r2 = rerollFromExpoQueue(charId, 0, 3)
      expect(r1).toEqual(r2)

      const rest1 = nextExpoRestId(charId, 0)
      const rest2 = nextExpoRestId(charId, 0)
      expect(rest1).toEqual(rest2)
    }
    // Raden's first rest must be Nongkrong (IST_06) to showcase Social Butterfly
    expect(nextExpoRestId('CHR-01', 0).restId).toBe('IST_06')
  })

  it('triggers 1 event after Day 1 Siang, 1 fallacy at Day 1 Malam, and ends cleanly after Day 2 Malam', () => {
    const store = useGameStore.getState()
    store.initRun('CHR-01')
    expect(useGameStore.getState().currentRun?.gameState).toBe('STATE_SEMESTER_INIT')
    expect(useGameStore.getState().currentRun?.activeStoryId).toBe('STR_PRO_01')
    store.dismissStoryAction()
    expect(useGameStore.getState().currentRun?.gameState).toBe('STATE_ACTION_SELECT')
    expect(useGameStore.getState().currentRun?.cycle).toBe(1)
    expect(useGameStore.getState().currentRun?.phase).toBe('Pagi')

    // Advance Pagi -> Siang
    useGameStore.getState().advancePhase(false, false, false)
    let run = useGameStore.getState().currentRun!
    expect(run.phase).toBe('Siang')
    expect(run.pendingEventId).toBeNull()

    // Advance Siang -> Sore (should schedule EVT_05)
    useGameStore.getState().advancePhase(false, false, false)
    run = useGameStore.getState().currentRun!
    expect(run.phase).toBe('Sore')
    expect(run.pendingEventId).toBe('EVT_05')

    // Clear event and advance Sore -> Malam (should inject FAL_03)
    useGameStore.setState({ currentRun: { ...run, pendingEventId: null, gameState: 'STATE_ACTION_SELECT' } })
    useGameStore.getState().advancePhase(false, false, false)
    run = useGameStore.getState().currentRun!
    expect(run.phase).toBe('Malam')
    expect(run.hand).toContain('FAL_03')
    expect(run.expoSeenFallacyId).toBe('FAL_03')

    // Advance through remaining phases (Day 2 Pagi -> Malam -> Ending 2 VN -> Complete)
    for (let i = 0; i < 5; i += 1) {
      useGameStore.getState().advancePhase(false, false, false)
    }
    run = useGameStore.getState().currentRun!
    expect(run.gameState).toBe('STATE_FINALE_CLIMAX')
    expect(run.activeStoryId).toBe('STR_END_02_UNIV')
    expect(run.finalEndingId).toBe('END_02')
    useGameStore.getState().dismissStoryAction()
    run = useGameStore.getState().currentRun!
    expect(run.gameState).toBe('STATE_RUN_COMPLETE')
    expect(run.cycle).toBe(EXPO_MAX_CYCLES)
    expect(shouldEndExpoRun({ ...run, cycle: 3 })).toBe(true)
  })

  it('offers 1 curated draft on turning in Task 1 and triggers Ending 2 VN on Task 2', () => {
    useGameStore.getState().initRun('CHR-02')
    useGameStore.getState().dismissStoryAction()
    const run = useGameStore.getState().currentRun!
    const t1 = run.activeTasks[0]
    const t2 = run.activeTasks[1]

    // Mark both tasks ready
    useGameStore.setState({
      currentRun: {
        ...run,
        activeTasks: run.activeTasks.map((t) => ({ ...t, progress: t.targetProgress })),
        courseUnderstanding: {
          [t1.course]: t1.targetUnderstanding,
          [t2.course]: t2.targetUnderstanding,
        },
      },
    })

    useGameStore.getState().turnInTask(t1.id)
    const afterT1 = useGameStore.getState().currentRun!
    expect(afterT1.expoDraftTriggered).toBe(true)
    expect(afterT1.expoPendingDraftOptions).toEqual(['TEK_15', 'TEK_06', 'TEK_10'])
    expect(afterT1.gameState).toBe('STATE_ACTION_SELECT')

    useGameStore.getState().turnInTask(t2.id)
    const afterT2 = useGameStore.getState().currentRun!
    expect(afterT2.gameState).toBe('STATE_FINALE_CLIMAX')
    expect(afterT2.activeStoryId).toBe('STR_END_02_UNIV')
    expect(afterT2.finalEndingId).toBe('END_02')
    useGameStore.getState().dismissStoryAction()
    const completed = useGameStore.getState().currentRun!
    expect(completed.gameState).toBe('STATE_RUN_COMPLETE')
    expect(completed.finalScore).toBeGreaterThanOrEqual(800)
  })

  it('evaluates 3 friendly booth predicates correctly', () => {
    const base = createExpoRunState('CHR-07')
    const mantap = evaluateExpoResult({
      ...base,
      stats: { energy: 7, joy: 6, stress: 3 },
      activeTasks: base.activeTasks.map((t) => ({ ...t, status: 'COMPLETED', progress: t.targetProgress })),
    })
    expect(mantap.predicate).toBe('mantap')

    const santai = evaluateExpoResult({
      ...base,
      stats: { energy: 3, joy: 2, stress: 9 },
      activeTasks: base.activeTasks.map((t) => ({ ...t, status: 'COMPLETED', progress: t.targetProgress })),
    })
    expect(santai.predicate).toBe('santai')

    const napas = evaluateExpoResult({
      ...base,
      stats: { energy: 2, joy: 1, stress: 9 },
      activeTasks: base.activeTasks.map((t) => ({ ...t, status: 'ACTIVE', progress: 0 })),
    })
    expect(napas.predicate).toBe('napas')
  })

  it('has all referenced Expo character, card, fallacy, QR, and gallery assets on disk', () => {
    const missing: string[] = []
    const checkAsset = (relUrl: string | undefined) => {
      if (!relUrl || !relUrl.startsWith('/assets/')) return
      const full = path.join(publicDir, relUrl.replace(/^\//, ''))
      if (!fs.existsSync(full)) missing.push(relUrl)
    }

    for (const charId of EXPO_CHARACTER_IDS) {
      const asset = getCharacterAsset(charId)
      checkAsset(asset.avatar)
      checkAsset(asset.sprite)
      checkAsset(asset.splash)
      checkAsset(asset.bg)

      const script = EXPO_SCRIPTS[charId]
      const cardIds = new Set([
        ...script.initialHand,
        ...script.drawQueue,
        ...script.rerollQueue,
        ...script.draftOptions,
        script.scheduledFallacyId,
      ])
      for (const cardId of cardIds) {
        const resolved = resolveCardTemplateAndArt(cardId)
        checkAsset(resolved.frameSrc)
        checkAsset(resolved.illustrationSrc)
      }
    }

    checkAsset(EXPO_QR_ASSET_PATH)
    checkAsset('/assets/ending/end_02.webp')
    expect(getStorySceneLines('STR_PRO_01', 'id').length).toBeGreaterThan(0)
    expect(getStorySceneLines('STR_PRO_02', 'id').length).toBeGreaterThan(0)
    expect(getStorySceneLines('STR_PRO_07_A', 'id').length).toBeGreaterThan(0)
    expect(getStorySceneLines('STR_END_02_UNIV', 'id').length).toBeGreaterThan(0)
    for (const slide of EXPO_GALLERY_SLIDES) {
      checkAsset(slide.image)
    }

    expect(missing).toEqual([])
  })

  it('resolves all static i18n keys used by Expo UI screens and PauseMenu in both id and en', () => {
    const getVal = (obj: Record<string, unknown>, keyPath: string): unknown =>
      keyPath.split('.').reduce<unknown>(
        (acc, part) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[part] : undefined),
        obj
      )

    const srcRoot = path.resolve(__dirname, '..')
    const uiFiles = [
      'screens/PauseMenu.tsx',
      'screens/ExpoHomeScreen.tsx',
      'screens/ExpoResultScreen.tsx',
      'components/AboutJadwalInModal.tsx',
      'components/ExpoSpotlightTour.tsx',
      'components/CrystalEdgeDock.tsx',
      'screens/CharacterSelectScreen.tsx',
      'screens/CharacterBriefingScreen.tsx',
    ]
    const missingKeys: string[] = []
    for (const rel of uiFiles) {
      const content = fs.readFileSync(path.join(srcRoot, rel), 'utf8')
      for (const match of content.matchAll(/t\(\s*'([a-zA-Z0-9_.]+)'/g)) {
        const key = match[1]
        if (typeof getVal(UI_ID as unknown as Record<string, unknown>, key) !== 'string') {
          missingKeys.push(`id:${key} (${rel})`)
        }
        if (typeof getVal(UI_EN as unknown as Record<string, unknown>, key) !== 'string') {
          missingKeys.push(`en:${key} (${rel})`)
        }
      }
    }
    expect(missingKeys).toEqual([])
  })
})
