import React from 'react'
import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { AnimeCardView } from '../components/AnimeCardView'
import { CardDetailTouchModal } from '../components/CardDetailTouchModal'
import { CardFan } from '../components/CardFan'
import { CardInspectorPanel } from '../components/CardInspectorPanel'
import { ConditionTray } from '../components/ConditionTray'
import { DeckViewerModal } from '../components/DeckViewerModal'
import { SenjaAlbumModal } from '../components/SenjaAlbumModal'
import { getFallacyCard } from '../data/fallacyCards'
import { SenjaCameraTray } from '../components/SenjaCameraTray'
import teknikJson from '../data/teknik.json'
import {
  SENJA_BANNED_CARDS,
  SENJA_TA_TASK_ID,
  UNDERSTANDING_CAP_SENJA,
} from '../data/constants'
import {
  getSenjaNegativeThoughtSpecialEffect,
  SENJA_NEGATIVE_THOUGHT_CARDS,
  isSenjaNegativeThoughtCard,
} from '../data/senjaCards'
import type { TechniqueData, TechniqueId } from '../data/types'
import { canClutchSubmitTask } from '../engine/formula'
import { calcHandSize, resolvePhaseHand, resolveRerollHand } from '../engine/handPipeline'
import { t, type LocaleId } from '../engine/i18n'
import { createRng } from '../engine/rng'
import { isSenjaNostalgiaReady } from '../engine/senjaMechanics'
import {
  calcEffectiveCardEnergy,
  calcEffectiveCardStats,
  calculateTechniqueEffect,
} from '../engine/technique'
import { generateDraftOptions } from '../engine/deck'
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView'
import {
  applySenjaHandEffectsOnDraw,
  applySenjaPhaseAdvance,
} from './senjaActionsHelper'
import { useGameStore } from './useGameStore'

describe('Senja Store & UI Lifecycle (CHR-14 Memoire)', () => {
  beforeEach(() => {
    useGameStore.setState({ currentRun: null, isTutorialMode: false })
  })

  it('initializes CHR-14 with 25 regular + 1 TA (300 Und / 250 Prog in most-task course), repeat/revision tasks within same course, stage-bound deadlines, 5 Film Rolls, Memoire passives, 0 banned cards, and locked 85% Rule', () => {
    useGameStore.getState().initRun('CHR-14', 4242)
    const run = useGameStore.getState().currentRun!

    expect(run.characterId).toBe('CHR-14')
    expect(run.stats).toEqual({ energy: 4, joy: 4, stress: 7 })
    expect(run.senjaFilmRollsLeft).toBe(5)
    expect(run.senjaAlbum).toEqual([])
    const regularTasks = run.activeTasks.filter((tk) => tk.id !== SENJA_TA_TASK_ID)
    expect(regularTasks).toHaveLength(25)

    // Verify all same-base-title tasks belong strictly to the same course & TA is in highest-count course
    const courseCounts = new Map<string, number>()
    const titleCourseMap = new Map<string, Set<string>>()
    for (const tk of regularTasks) {
      courseCounts.set(tk.course, (courseCounts.get(tk.course) ?? 0) + 1)
      const baseTitle = tk.name.replace(/\s*\((Revisi|Improvisasi)\)$/i, '')
      if (!titleCourseMap.has(baseTitle)) titleCourseMap.set(baseTitle, new Set())
      titleCourseMap.get(baseTitle)!.add(tk.course)
    }
    for (const [, courses] of titleCourseMap.entries()) {
      expect(courses.size).toBe(1)
    }
    const maxRegularCount = Math.max(...Array.from(courseCounts.values()))

    // All Senja tasks have fixed stage-bound deadlines (hardDeadlineCycle + hardDeadlinePhase)
    for (const tk of run.activeTasks) {
      expect(tk.hardDeadlineCycle).toBeGreaterThanOrEqual(1)
      expect(tk.hardDeadlineCycle).toBeLessThanOrEqual(16)
      expect(['Pagi', 'Siang', 'Sore', 'Malam']).toContain(tk.hardDeadlinePhase)
    }

    const ta = run.activeTasks.find((tk) => tk.id === SENJA_TA_TASK_ID)!
    expect(ta).toBeDefined()
    expect(courseCounts.get(ta.course)).toBe(maxRegularCount)
    expect(ta.targetUnderstanding).toBe(UNDERSTANDING_CAP_SENJA)
    expect(UNDERSTANDING_CAP_SENJA).toBe(300)
    expect(ta.targetProgress).toBe(250)
    expect(ta.hardDeadlineCycle).toBe(16)
    expect(ta.hardDeadlinePhase).toBe('Malam')
    expect(canClutchSubmitTask({ characterId: 'CHR-14', cycle: 14 }, { ...ta, status: 'ACTIVE', progress: 240 })).toBe(false)

    // No banned cards in starter deck or draft pool
    for (const banned of SENJA_BANNED_CARDS) {
      expect(run.deck).not.toContain(banned)
    }
    const drafts = generateDraftOptions(run.deck, createRng(77), 3, 1, 'CHR-14')
    for (const opt of drafts) {
      expect(SENJA_BANNED_CARDS).not.toContain(opt.id)
    }
  })

  it('captures up to 3 Album snapshots via [POTRET] without advancing phase and burns film on 4th snap', () => {
    useGameStore.getState().initRun('CHR-14', 4242)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            cycle: 2,
            phase: 'Siang',
            stats: { energy: 8, joy: 6, stress: 2 },
            hand: ['TEK_01', 'TEK_03', 'TEK_04'],
          }
        : null,
    }))

    for (let i = 0; i < 3; i++) {
      useGameStore.getState().captureSenjaPhoto()
    }
    let after3 = useGameStore.getState().currentRun!
    expect(after3.senjaAlbum).toHaveLength(3)
    expect(after3.senjaFilmRollsLeft).toBe(2)
    expect(after3.cycle).toBe(2)
    expect(after3.phase).toBe('Siang')
    expect(after3.senjaLastCaptureFlashSeq).toBe(3)

    // 4th snap at 3/3 full album burns 1 roll without replacing existing photos
    useGameStore.getState().captureSenjaPhoto()
    const afterBurn = useGameStore.getState().currentRun!
    expect(afterBurn.senjaAlbum).toHaveLength(3)
    expect(afterBurn.senjaFilmRollsLeft).toBe(1)
    expect(afterBurn.senjaAlbum![0].stats.energy).toBe(8)
  })

  it('activates glowing [NOSTALGIA] at Stress 10 x2, rewinds snapshot while keeping tasks & understanding, triggers 4-turn Rumination, and triggers Burnout if ignored', () => {
    useGameStore.getState().initRun('CHR-14', 4242)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            cycle: 1,
            phase: 'Pagi',
            stats: { energy: 9, joy: 7, stress: 1 },
            hand: ['TEK_01', 'TEK_03', 'TEK_04'],
          }
        : null,
    }))
    useGameStore.getState().captureSenjaPhoto()
    const snapId = useGameStore.getState().currentRun!.senjaAlbum![0].id

    // Simulate holding Stress 10 across a phase advance (burnoutStreak 0 -> 1, HUD step 2/3) before END_07
    useGameStore.setState((s) => {
      if (!s.currentRun) return { currentRun: null }
      const firstActive = s.currentRun.activeTasks.find((tk) => tk.status === 'ACTIVE')!
      return {
        currentRun: {
          ...s.currentRun,
          gameState: 'STATE_ACTION_SELECT',
          cycle: 5,
          phase: 'Pagi',
          stats: { energy: 4, joy: 5, stress: 10 },
          burnoutStreak: 0,
          courseUnderstanding: {
            ...s.currentRun.courseUnderstanding,
            [firstActive.course]: 66,
          },
          activeTasks: s.currentRun.activeTasks.map((tk) =>
            tk.id === firstActive.id ? { ...tk, progress: 55 } : tk
          ),
        },
      }
    })
    expect(isSenjaNostalgiaReady(useGameStore.getState().currentRun)).toBe(false)
    useGameStore.getState().advancePhase(false, false, false)

    const readyRun = useGameStore.getState().currentRun!
    expect(readyRun.gameState).toBe('STATE_ACTION_SELECT')
    expect(readyRun.burnoutStreak).toBe(1)
    expect(isSenjaNostalgiaReady(readyRun)).toBe(true)

    // Perform Nostalgia Leap
    useGameStore.getState().triggerSenjaNostalgia(snapId)
    const leaped = useGameStore.getState().currentRun!
    expect(leaped.cycle).toBe(1)
    expect(leaped.phase).toBe('Pagi')
    expect(leaped.stats).toEqual({ energy: 9, joy: 7, stress: 1 })
    expect(leaped.hand).toEqual(['TEK_01', 'TEK_03', 'TEK_04'])
    expect(leaped.senjaAlbum).toHaveLength(0)
    expect(leaped.senjaRuminationTurnsLeft).toBe(4)
    expect(leaped.senjaNostalgiaCutsceneSeq).toBe(1)
    expect((leaped.senjaResilienceBonusPct ?? 0)).toBeGreaterThan(0)
    // Task progress and course understanding preserved
    const preservedTask = leaped.activeTasks.find((tk) => tk.progress === 55)
    expect(preservedTask).toBeDefined()
    expect(leaped.courseUnderstanding[preservedTask!.course]).toBe(66)

    // Separate scenario: ignoring ready Nostalgia at phase 3 triggers END_07 Burnout
    useGameStore.getState().initRun('CHR-14', 4242)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            cycle: 2,
            phase: 'Siang',
            stats: { energy: 5, joy: 5, stress: 10 },
            burnoutStreak: 2,
            senjaAlbum: readyRun.senjaAlbum,
          }
        : null,
    }))
    useGameStore.getState().advancePhase(false, false, false)
    const burnedOut = useGameStore.getState().currentRun!
    expect(burnedOut.gameState).toBe('STATE_GAME_OVER')
    expect(burnedOut.finalEndingId).toBe('END_07')
  })

  it('exhausts played cards during Rumination, boosts Iceberg (+2 FLAT), and preserves Negative Thought cards across Rerolls', () => {
    useGameStore.getState().initRun('CHR-14', 777)
    useGameStore.setState((s) => ({
      currentRun: s.currentRun
        ? {
            ...s.currentRun,
            phase: 'Pagi',
            stats: { energy: 8, joy: 6, stress: 2 },
            senjaRuminationTurnsLeft: 4,
            hand: ['TEK_01', 'TEK_03', 'TEK_04', 'NEG_01'] as TechniqueId[],
            rerollsLeft: 2,
          }
        : null,
    }))

    // Reroll preserves NEG_01
    const rerolled = resolveRerollHand(useGameStore.getState().currentRun!, createRng(99))
    expect(rerolled.run.hand).toContain('NEG_01')

    // Play TEK_01 during Rumination -> moves to exhaustPile & updates senjaIcebergStacks
    const runPrePlay = useGameStore.getState().currentRun!
    useGameStore.getState().executePlayCard('TEK_01', runPrePlay.selectedTaskId ?? undefined, 0)
    const afterPlay = useGameStore.getState().currentRun!
    expect(afterPlay.exhaustPile).toContain('TEK_01')
    expect(afterPlay.senjaIcebergStacks).toBeGreaterThanOrEqual(1)
  })

  it('resolves all 5 Negative Thought cards in Normal and Rumination modes + 4 stress vulnerabilities', () => {
    useGameStore.getState().initRun('CHR-14', 555)
    const base = useGameStore.getState().currentRun!
    const rng = createRng(123)

    // NEG_01 Normal: -3 Joy + locks hand 2 turns
    const neg01Norm = applySenjaHandEffectsOnDraw(
      { ...base, stats: { energy: 5, joy: 6, stress: 3 } },
      ['TEK_01', 'TEK_03', 'NEG_01'],
      'NEG_01',
      rng
    )
    expect(neg01Norm.stats.joy).toBe(3)
    expect(neg01Norm.senjaMemorabiliaLockedHand?.turnsLeft).toBe(2)

    // Memorabilia locked hand restores exact tech cards on resolvePhaseHand
    const drawnLocked = resolvePhaseHand(neg01Norm, false, createRng(12))
    expect(drawnLocked.run.hand).toEqual(['TEK_01', 'TEK_03'])
    expect(drawnLocked.run.senjaMemorabiliaLockedHand?.turnsLeft).toBe(1)

    // NEG_01 Rumination: Memori tag (3x if stress <= abs(cost), Exhaust if stress > abs(cost))
    const rumBase = { ...base, senjaRuminationTurnsLeft: 4 }
    const neg01Rum = applySenjaHandEffectsOnDraw(rumBase, ['TEK_01', 'TEK_03', 'NEG_01'], 'NEG_01', rng)
    expect(neg01Rum.senjaMemoryTaggedActive).toBe(true)

    // NEG_02 Normal vs Rumination
    const neg02Norm = applySenjaHandEffectsOnDraw(base, ['TEK_01', 'NEG_02'], 'NEG_02', rng)
    expect(neg02Norm.senjaNextTurnSingleTechOnly).toBe(true)
    expect(calcHandSize('CHR-14', 'Siang', neg02Norm)).toBe(1)
    const neg02Rum = applySenjaHandEffectsOnDraw(rumBase, ['TEK_01', 'NEG_02'], 'NEG_02', rng)
    expect(neg02Rum.senjaClaustrumActiveThisTurn).toBe(true)

    // NEG_03 Normal vs Rumination (Fight-Back Energy -> 0 next turn)
    const neg03Norm = applySenjaHandEffectsOnDraw(base, ['TEK_01', 'NEG_03'], 'NEG_03', rng)
    expect(neg03Norm.stats.energy).toBe(3)
    expect(neg03Norm.senjaHelplessnessLockTurns).toBe(2)

    const neg03RumPend = applySenjaHandEffectsOnDraw(rumBase, ['TEK_01', 'NEG_03'], 'NEG_03', rng)
    expect(neg03RumPend.senjaHelplessnessRuminationPending).toBe(true)
    const neg03Forced = applySenjaHandEffectsOnDraw(
      neg03RumPend,
      ['TEK_01', 'TEK_03', 'TEK_04'],
      null,
      createRng(456)
    )
    expect(neg03Forced.stats.energy).toBe(10)
    expect(neg03Forced.senjaHelplessnessForcedCardIdx).not.toBeNull()

    // NEG_04 Normal vs Rumination
    const neg04Norm = applySenjaHandEffectsOnDraw(base, ['TEK_01', 'NEG_04'], 'NEG_04', rng)
    expect(neg04Norm.senjaNextTurnNoTechCards).toBe(true)
    expect(calcHandSize('CHR-14', 'Sore', neg04Norm)).toBe(0)

    // NEG_05 Normal disables special card effects cleanly
    const neg05Norm = applySenjaHandEffectsOnDraw(base, ['TEK_01', 'NEG_05'], 'NEG_05', rng)
    expect(neg05Norm.senjaTitledFlatOnlyTurns).toBe(2)
    const tek01 = { id: 'TEK_01', name: 'Pomodoro', timeRequirement: 'Bebas', rarity: 'Tinggi', understanding: 6, progress: 6, energy: -1, joy: 0, stress: 1, description: '', specialEffect: '' } as const
    const statsNormal = calcEffectiveCardStats(tek01, base, base.selectedTaskId, false)
    const statsTitled = calcEffectiveCardStats(tek01, neg05Norm, neg05Norm.selectedTaskId, false)
    // Titled removes Pomodoro's +15% understanding special bonus
    expect(statsTitled.understanding).toBeLessThanOrEqual(statsNormal.understanding)

    // Verify High-Stress Immunity at Stress 9 vs regular Stress 0
    const lowStressStats = calcEffectiveCardStats(tek01, { ...base, stats: { energy: 5, joy: 5, stress: 0 } }, base.selectedTaskId, false)
    const highStressStats = calcEffectiveCardStats(tek01, { ...base, stats: { energy: 5, joy: 5, stress: 9 } }, base.selectedTaskId, false)
    expect(highStressStats.progress).toBe(lowStressStats.progress)
    // Stress reducer TEK_03 (-2) weakened to -1
    const tek03 = { id: 'TEK_03', name: 'Temptation Bundling', timeRequirement: 'Bebas', rarity: 'Sedang', understanding: 0, progress: 0, energy: -1, joy: 3, stress: -2, description: '', specialEffect: '' } as const
    const tek03Stats = calcEffectiveCardStats(tek03, { ...base, phase: 'Pagi', stats: { energy: 5, joy: 5, stress: 5 } }, base.selectedTaskId, false)
    expect(tek03Stats.stress).toBe(-1)
  })

  it('executes Rumination Memori 3x vs Exhaust, Claustrum hand exhaust, Helplessness Fight-Back, Avoidant 2-task drop, Titled permanent title, and start-of-phase stress rules through store actions', () => {
    // 1. Memori Positif 3x (stress <= absCost) vs Memori Negatif Exhaust (stress > absCost)
    useGameStore.getState().initRun('CHR-14', 101)
    let run = useGameStore.getState().currentRun!
    const tek01 = { id: 'TEK_01', name: 'Pomodoro', timeRequirement: 'Bebas', rarity: 'Tinggi', understanding: 6, progress: 6, energy: -2, joy: 0, stress: 1, description: '', specialEffect: '' } as const
    const memBase = {
      ...run,
      senjaRuminationTurnsLeft: 2,
      senjaMemoryTaggedActive: true,
      stats: { energy: 5, joy: 5, stress: 2 },
    }
    const mem3x = calcEffectiveCardStats(tek01, memBase, memBase.selectedTaskId, false)
    const cursed3x = calcEffectiveCardStats(
      tek01,
      { ...memBase, stats: { energy: 5, joy: 5, stress: 5 } },
      memBase.selectedTaskId,
      false
    )
    const noMem = calcEffectiveCardStats(tek01, { ...run, senjaMemoryTaggedActive: false, stats: { energy: 5, joy: 5, stress: 2 } }, run.selectedTaskId, false)
    expect(mem3x.progress).toBeGreaterThanOrEqual(noMem.progress * 2)
    expect(cursed3x.progress).toBe(mem3x.progress)
    expect(cursed3x.understanding).toBe(mem3x.understanding)

    // Resilience (+100% rate Progress, +50% rate Understanding) stacks additively with Memori 3x
    const resMemStats = calcEffectiveCardStats(
      tek01,
      { ...memBase, senjaResilienceBonusPct: 40 },
      memBase.selectedTaskId,
      false
    )
    const resOnlyStats = calcEffectiveCardStats(
      tek01,
      { ...run, senjaResilienceBonusPct: 40, senjaMemoryTaggedActive: false, stats: { energy: 5, joy: 5, stress: 2 } },
      run.selectedTaskId,
      false
    )
    expect(resOnlyStats.progress).toBeGreaterThan(noMem.progress)
    expect(resMemStats.progress).toBeLessThan(Math.round(noMem.progress * 3 * 1.4) + 1)

    // Non-TA tasks for CHR-14 scaled up to avoid 1-hit clears; TA stays 300U / 250P
    const nonTa = run.activeTasks.filter((t) => t.scale !== 'Tugas Akhir')
    expect(nonTa.every((t) => t.targetProgress >= 34)).toBe(true)
    const ta = run.activeTasks.find((t) => t.scale === 'Tugas Akhir')
    if (ta) {
      expect(ta.targetUnderstanding).toBe(300)
      expect(ta.targetProgress).toBe(250)
    }

    useGameStore.setState({
      currentRun: {
        ...run,
        phase: 'Pagi',
        senjaMemoryTaggedActive: true,
        senjaRuminationTurnsLeft: 2,
        stats: { energy: 5, joy: 5, stress: 5 }, // > 1 energy cost -> Memori Negatif Exhaust (strictly inside Rumination)
        hand: ['TEK_01', 'TEK_03'],
      },
    })
    useGameStore.getState().executePlayCard('TEK_01', run.selectedTaskId ?? undefined, 0)
    expect(useGameStore.getState().currentRun!.exhaustPile).toContain('TEK_01')

    // 2. Claustrum Rumination exhausts all hand cards (including Fallacies FAL_*) except NEG_*
    useGameStore.getState().initRun('CHR-14', 102)
    run = useGameStore.getState().currentRun!
    useGameStore.setState({
      currentRun: {
        ...run,
        phase: 'Pagi',
        senjaRuminationTurnsLeft: 3,
        senjaClaustrumActiveThisTurn: true,
        stats: { energy: 8, joy: 6, stress: 2 },
        hand: ['TEK_01', 'TEK_03', 'FAL_01', 'NEG_02'] as TechniqueId[],
      },
    })
    useGameStore.getState().executePlayCard('TEK_01', run.selectedTaskId ?? undefined, 0)
    const afterCl = useGameStore.getState().currentRun!
    expect(afterCl.exhaustPile).toContain('TEK_01')
    expect(afterCl.exhaustPile).toContain('TEK_03')
    expect(afterCl.exhaustPile).toContain('FAL_01')
    expect(afterCl.exhaustPile).not.toContain('NEG_02')

    // 3. Learned Helplessness Fight-Back -> playing non-forced card drops next turn Energy to 0
    useGameStore.getState().initRun('CHR-14', 103)
    run = useGameStore.getState().currentRun!
    useGameStore.setState({
      currentRun: {
        ...run,
        phase: 'Pagi',
        senjaRuminationTurnsLeft: 3,
        senjaHelplessnessForcedCardIdx: 1,
        stats: { energy: 10, joy: 6, stress: 2 },
        hand: ['TEK_01', 'TEK_03', 'NEG_03'] as TechniqueId[],
      },
    })
    // Play index 0 instead of forced index 1 -> Fight-Back drops Energy to 0 upon phase advance
    useGameStore.getState().executePlayCard('TEK_01', run.selectedTaskId ?? undefined, 0)
    expect(useGameStore.getState().currentRun!.stats.energy).toBe(0)

    // 4. Avoidant Rumination unpins desk, adds +2 Stress, and cuts -20 progress on up to 2 regular tasks WITHOUT dropping tasks or touching Tugas Akhir
    useGameStore.getState().initRun('CHR-14', 104)
    run = useGameStore.getState().currentRun!
    const withMoreActive = run.activeTasks.map((tk, idx) =>
      tk.scale === 'Tugas Akhir'
        ? { ...tk, status: 'ACTIVE' as const, progress: 50 }
        : idx < 4
        ? { ...tk, status: 'ACTIVE' as const, progress: 25 }
        : tk
    )
    const pinIds = withMoreActive.filter((tk) => tk.status === 'ACTIVE' && tk.scale !== 'Tugas Akhir').slice(0, 2).map((tk) => tk.id)
    useGameStore.setState({
      currentRun: {
        ...run,
        phase: 'Pagi',
        activeTasks: withMoreActive,
        pinnedTaskIds: pinIds,
        selectedTaskId: pinIds[0],
        senjaRuminationTurnsLeft: 3,
        hand: ['TEK_01', 'TEK_03', 'NEG_04'] as TechniqueId[],
        stats: { energy: 8, joy: 6, stress: 2 },
      },
    })
    useGameStore.getState().executePlayCard('TEK_01', pinIds[0], 0)
    const afterAv = useGameStore.getState().currentRun!
    const droppedCount = afterAv.activeTasks.filter((tk) => tk.status === 'DROPPED').length
    expect(droppedCount).toBe(0)
    expect(afterAv.pinnedTaskIds).toEqual([])
    expect(afterAv.selectedTaskId).toBeNull()
    expect(afterAv.stats.stress).toBeGreaterThanOrEqual(4) // TEK_01 +1 & Avoidant +2 (+ exhaust/etc.)
    const reducedCount = afterAv.activeTasks.filter((tk) => tk.id !== pinIds[0] && tk.scale !== 'Tugas Akhir' && tk.progress === 5).length
    expect(reducedCount).toBeGreaterThanOrEqual(1)
    const taAfterAv = afterAv.activeTasks.find((tk) => tk.scale === 'Tugas Akhir')
    if (taAfterAv) {
      expect(taAfterAv.progress).toBe(50)
    }

    // 5. Titled Rumination stamps 1 permanent title
    useGameStore.getState().initRun('CHR-14', 105)
    run = useGameStore.getState().currentRun!
    useGameStore.setState({
      currentRun: {
        ...run,
        phase: 'Pagi',
        senjaRuminationTurnsLeft: 3,
        hand: ['TEK_01', 'TEK_03', 'NEG_05'] as TechniqueId[],
        stats: { energy: 8, joy: 6, stress: 2 },
      },
    })
    useGameStore.getState().executePlayCard('TEK_01', run.selectedTaskId ?? undefined, 0)
    expect(useGameStore.getState().currentRun!.senjaPermanentTitles).toHaveLength(1)

    // 6. Start-of-phase stress passives: Sore -> Malam with Joy <= 4 & 3 tasks on desk adds +2 Stress
    useGameStore.getState().initRun('CHR-14', 106)
    run = useGameStore.getState().currentRun!
    const threeActive = run.activeTasks.map((tk, idx) =>
      idx < 3 ? { ...tk, status: 'ACTIVE' as const } : tk
    )
    useGameStore.setState({
      currentRun: {
        ...run,
        cycle: 1,
        phase: 'Sore',
        stats: { energy: 5, joy: 3, stress: 2 },
        activeTasks: threeActive,
        pinnedTaskIds: threeActive.slice(0, 3).map((tk) => tk.id),
      },
    })
    useGameStore.getState().advancePhase(false, false, false)
    expect(useGameStore.getState().currentRun!.stats.stress).toBeGreaterThanOrEqual(4)
  })

  it('renders SenjaCameraTray, SenjaAlbumModal, and FigmaCardView (NEG_01) cleanly in SSR with zero internal IDs & resolves all 6 locales', () => {
    useGameStore.getState().initRun('CHR-14', 2026)
    useGameStore.getState().captureSenjaPhoto()
    const run = useGameStore.getState().currentRun!

    const trayHtml = renderToString(
      React.createElement(SenjaCameraTray, {
        run,
        onCapturePhoto: () => {},
        onOpenAlbum: () => {},
        onOpenNostalgia: () => {},
      })
    )
    const normalizedTrayHtml = trayHtml.replace(/<!-- -->/g, '')
    expect(normalizedTrayHtml).toContain('4/5')
    expect(normalizedTrayHtml).toContain('1/3')
    expect(normalizedTrayHtml).toContain('senja-nostalgia-indicator')
    expect(trayHtml).not.toMatch(/\b(CHR-14|TEK_\d+|NEG_\d+)\b/)

    const chargingTrayHtml = renderToString(
      React.createElement(SenjaCameraTray, {
        run: { ...run, stats: { energy: 4, joy: 5, stress: 10 }, burnoutStreak: 0 },
        onCapturePhoto: () => {},
        onOpenAlbum: () => {},
        onOpenNostalgia: () => {},
      })
    ).replace(/<!-- -->/g, '')
    expect(chargingTrayHtml).toContain('data-nostalgia-state="CHARGING_STRESS"')
    expect(chargingTrayHtml).toContain('1/3')

    const readyTrayHtml = renderToString(
      React.createElement(SenjaCameraTray, {
        run: { ...run, stats: { energy: 4, joy: 5, stress: 10 }, burnoutStreak: 1 },
        onCapturePhoto: () => {},
        onOpenAlbum: () => {},
        onOpenNostalgia: () => {},
      })
    ).replace(/<!-- -->/g, '')
    expect(readyTrayHtml).toContain('data-nostalgia-state="READY_STREAK"')
    expect(readyTrayHtml).toContain('2/3')

    const criticalTrayHtml = renderToString(
      React.createElement(SenjaCameraTray, {
        run: { ...run, stats: { energy: 4, joy: 5, stress: 10 }, burnoutStreak: 2 },
        onCapturePhoto: () => {},
        onOpenAlbum: () => {},
        onOpenNostalgia: () => {},
      })
    ).replace(/<!-- -->/g, '')
    expect(criticalTrayHtml).toContain('data-nostalgia-state="READY_CRITICAL"')
    expect(criticalTrayHtml).toContain('3/3')

    const needPhotoTrayHtml = renderToString(
      React.createElement(SenjaCameraTray, {
        run: { ...run, stats: { energy: 4, joy: 5, stress: 10 }, burnoutStreak: 1, senjaAlbum: [] },
        onCapturePhoto: () => {},
        onOpenAlbum: () => {},
        onOpenNostalgia: () => {},
      })
    ).replace(/<!-- -->/g, '')
    expect(needPhotoTrayHtml).toContain('data-nostalgia-state="NEED_PHOTO"')
    expect(needPhotoTrayHtml).toContain('2/3')

    const albumHtml = renderToString(
      React.createElement(SenjaAlbumModal, {
        isOpen: true,
        mode: 'nostalgia',
        album: run.senjaAlbum ?? [],
        filmRollsLeft: run.senjaFilmRollsLeft ?? 4,
        onClose: () => {},
        onSelectNostalgiaPhoto: () => {},
      })
    )
    expect(albumHtml).not.toMatch(/\b(CHR-14|TEK_\d+|NEG_\d+)\b/)

    const neg01 = SENJA_NEGATIVE_THOUGHT_CARDS[0]
    expect(isSenjaNegativeThoughtCard(neg01.id)).toBe(true)
    const cardHtml = renderToString(
      React.createElement(FigmaCardView, {
        card: neg01,
        width: 246,
        isPlayable: false,
      })
    )
    expect(cardHtml).toContain('Memorabilia')
    expect(cardHtml).not.toMatch(/\bNEG_\d+\b/)

    const locales: LocaleId[] = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX']
    for (const loc of locales) {
      expect(t('senja.potretBtn', undefined, loc)).not.toBe('senja.potretBtn')
      expect(t('senja.nostalgiaBtn', undefined, loc)).not.toBe('senja.nostalgiaBtn')
      expect(t('senja.cutsceneTitle', { cycle: 2, phase: 'Pagi' }, loc)).not.toBe('senja.cutsceneTitle')
      expect(t('senja.titledActiveNotice', undefined, loc)).not.toBe('senja.titledActiveNotice')
      expect(t('senja.nostalgiaIndReadyCriticalStress', { step: 3 }, loc)).not.toBe('senja.nostalgiaIndReadyCriticalStress')
      expect(t('senja.nostalgiaIndReadyStress', { step: 2 }, loc)).not.toBe('senja.nostalgiaIndReadyStress')
      expect(t('senja.nostalgiaIndChargingStressWithPhoto', { step: 1 }, loc)).not.toBe('senja.nostalgiaIndChargingStressWithPhoto')
      expect(t('senja.nostalgiaIndNeedPhotoStress', { step: 2 }, loc)).not.toBe('senja.nostalgiaIndNeedPhotoStress')
      expect(t('senja.nostalgiaIndIdleHasPhoto', undefined, loc)).not.toBe('senja.nostalgiaIndIdleHasPhoto')
    }
  })

  it('shows contextual NEG_01..NEG_05 descriptions (Normal vs Rumination) in inspector & touch modal across all 6 locales', () => {
    const locales: LocaleId[] = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX']
    for (const card of SENJA_NEGATIVE_THOUGHT_CARDS) {
      for (const loc of locales) {
        const normalText = getSenjaNegativeThoughtSpecialEffect(card.id, false, loc)!
        const rumiText = getSenjaNegativeThoughtSpecialEffect(card.id, true, loc)!
        expect(normalText).toBeTruthy()
        expect(rumiText).toBeTruthy()
        expect(normalText).not.toBe(rumiText)
      }
    }

    const neg01 = SENJA_NEGATIVE_THOUGHT_CARDS[0]
    const normalInspectorHtml = renderToString(
      React.createElement(CardInspectorPanel, {
        card: neg01,
        isLocked: false,
        isSenjaRumination: false,
      })
    )
    expect(normalInspectorHtml).toContain('Efek Normal')
    expect(normalInspectorHtml).not.toContain('Penguatan Ruminasi')

    const rumiInspectorHtml = renderToString(
      React.createElement(CardInspectorPanel, {
        card: neg01,
        isLocked: false,
        isSenjaRumination: true,
      })
    )
    expect(rumiInspectorHtml).toContain('Penguatan Ruminasi')
    expect(rumiInspectorHtml).not.toContain('Efek Normal')

    const normalModalHtml = renderToString(
      React.createElement(CardDetailTouchModal, {
        card: neg01,
        isOpen: true,
        isPlayable: false,
        isSenjaRumination: false,
        onPlaceOnTable: () => {},
        onClose: () => {},
      })
    )
    expect(normalModalHtml).toContain('Efek Normal')
    expect(normalModalHtml).not.toContain('Penguatan Ruminasi')
  })

  it('disables all card special effects (TEK_07 Night 2x, TEK_14 Stress=9, TEK_31/32/33 Energy, TEK_47 modal) and shows Titled notice when senjaTitledFlatOnlyTurns > 0', () => {
    useGameStore.getState().initRun('CHR-14', 777)
    const allTeknik = teknikJson as unknown as TechniqueData[]
    const tek01 = allTeknik.find((c) => c.id === 'TEK_01')!
    const tek07 = allTeknik.find((c) => c.id === 'TEK_07')!
    const tek31 = allTeknik.find((c) => c.id === 'TEK_31')!
    const tek33 = allTeknik.find((c) => c.id === 'TEK_33')!

    const baseRun = useGameStore.getState().currentRun!
    const normalNightRun = {
      ...baseRun,
      phase: 'Malam' as const,
      stats: { energy: 8, joy: 5, stress: 2 },
      senjaTitledFlatOnlyTurns: 0,
    }
    const titledNightRun = {
      ...normalNightRun,
      senjaTitledFlatOnlyTurns: 2,
    }

    // TEK_07: Night 2x multiplier is muted under Titled
    const normalTek07Stats = calcEffectiveCardStats(tek07, normalNightRun, baseRun.selectedTaskId)
    const titledTek07Stats = calcEffectiveCardStats(tek07, titledNightRun, baseRun.selectedTaskId)
    expect(titledTek07Stats.progress).toBeLessThan(normalTek07Stats.progress)

    const normalTek07Calc = calculateTechniqueEffect(normalNightRun, 'TEK_07', baseRun.selectedTaskId, createRng(1))
    const titledTek07Calc = calculateTechniqueEffect(titledNightRun, 'TEK_07', baseRun.selectedTaskId, createRng(1))
    expect(titledTek07Calc.progressGain).toBeLessThan(normalTek07Calc.progressGain)

    // TEK_14: Stress=9 override is muted under Titled
    const normalTek14Calc = calculateTechniqueEffect(normalNightRun, 'TEK_14', baseRun.selectedTaskId, createRng(1))
    const titledTek14Calc = calculateTechniqueEffect(titledNightRun, 'TEK_14', baseRun.selectedTaskId, createRng(1))
    expect(normalTek14Calc.nextStress).toBe(9)
    expect(titledTek14Calc.nextStress).toBeLessThan(9)

    // TEK_31 isFree & TEK_33 energy override are muted under Titled
    expect(calcEffectiveCardEnergy(tek31, titledNightRun, baseRun.selectedTaskId, true)).toBe(tek31.energy)
    expect(calcEffectiveCardEnergy(tek33, titledNightRun, baseRun.selectedTaskId)).toBe(tek33.energy)

    // Inspector UI shows titledActiveNotice on technique cards while Titled is active
    const titledInspectorHtml = renderToString(
      React.createElement(CardInspectorPanel, {
        card: tek01,
        isLocked: false,
        isSenjaTitledActive: true,
      })
    )
    expect(titledInspectorHtml).toContain(t('senja.titledActiveNotice', undefined, 'id'))

    // Store executePlayCard('TEK_47') must skip TECHNIQUE_CHOICE modal when Titled is active
    useGameStore.setState({
      currentRun: {
        ...titledNightRun,
        hand: ['TEK_47', 'TEK_01', 'TEK_03'],
        drawPile: ['TEK_04', 'TEK_05'],
      },
    })
    useGameStore.getState().executePlayCard('TEK_47')
    const afterRun = useGameStore.getState().currentRun!
    expect(afterRun.activeModal).not.toBe('TECHNIQUE_CHOICE')
  })

  it('keeps Senja task deadlines strictly stage-bound across Nostalgia time travel in store', () => {
    useGameStore.getState().initRun('CHR-14', 4242)
    useGameStore.getState().captureSenjaPhoto()
    const initRun = useGameStore.getState().currentRun!
    const photoId = initRun.senjaAlbum![0].id
    const firstActiveTask = initRun.activeTasks.find((tk) => tk.status === 'ACTIVE' && tk.scale !== 'Tugas Akhir')!
    const day1Remaining = firstActiveTask.remainingBabak

    // Simulate jumping from Cycle 6 Sore back to Cycle 1 Pagi photo
    useGameStore.setState({
      currentRun: {
        ...initRun,
        cycle: 6,
        phase: 'Sore',
        burnoutStreak: 2,
        stats: { energy: 2, joy: 2, stress: 10 },
        activeTasks: initRun.activeTasks.map((tk) =>
          tk.id === firstActiveTask.id ? { ...tk, remainingBabak: 5 } : tk
        ),
      },
    })

    useGameStore.getState().triggerSenjaNostalgia(photoId)
    const jumped = useGameStore.getState().currentRun!
    expect(jumped.cycle).toBe(1)
    expect(jumped.phase).toBe('Pagi')
    const restoredTask = jumped.activeTasks.find((tk) => tk.id === firstActiveTask.id)!
    expect(restoredTask.remainingBabak).toBe(day1Remaining)
    expect(restoredTask.hardDeadlineCycle).toBe(firstActiveTask.hardDeadlineCycle)
    expect(restoredTask.hardDeadlinePhase).toBe(firstActiveTask.hardDeadlinePhase)
  })

  it('renders lightweight badge-only Rumination seals on Technique & Fallacy cards without heavy VFX, explains badges in inspector/touch modal, and keeps SenjaAlbumModal darkroom UI', () => {
    const allTeknik = teknikJson as unknown as TechniqueData[]
    const tek01 = allTeknik.find((c) => c.id === 'TEK_01')!
    const fal01 = getFallacyCard('FAL_01')!

    const posCardHtml = renderToString(
      React.createElement(AnimeCardView, {
        card: tek01,
        isPlayable: true,
        isPlayed: false,
        isHovered: false,
        characterId: 'CHR-14',
        senjaMemoryStatus: 'POSITIVE_3X',
        isSenjaClaustrum: true,
        isSenjaForcedCard: true,
        locale: 'id',
      })
    )
    // Heavy animated VFX overlays removed from technique cards for mobile/low-end performance
    expect(posCardHtml).not.toContain('gold-twinkle')
    expect(posCardHtml).not.toContain('senja-aperture-clamp')
    expect(posCardHtml).not.toContain('senja-gloom-backlight')
    // Sculpted badge seals stay visible
    expect(posCardHtml).toContain(t('senja.memoryPositiveBadge', undefined, 'id'))
    expect(posCardHtml).toContain(t('senja.claustrumBadge', undefined, 'id'))
    expect(posCardHtml).toContain(t('senja.forcedBadge', undefined, 'id'))
    expect(posCardHtml).not.toMatch(/\b(CHR-14|TEK_\d+|NEG_\d+)\b/)
    expect(posCardHtml).not.toContain('backdrop-blur')
    expect(posCardHtml).not.toContain('bg-gradient-')

    // Fallacy card also shows CLAUSTRUM badge during Rumination
    const falClaustrumHtml = renderToString(
      React.createElement(AnimeCardView, {
        card: fal01,
        isPlayable: false,
        isPlayed: false,
        isHovered: false,
        characterId: 'CHR-14',
        isSenjaClaustrum: true,
        locale: 'id',
      })
    )
    expect(falClaustrumHtml).toContain(t('senja.claustrumBadge', undefined, 'id'))

    // Inspector & Touch modal explain active Rumination badges across all 6 locales
    const inspectorHtml = renderToString(
      React.createElement(CardInspectorPanel, {
        card: tek01,
        isLocked: false,
        senjaMemoryStatus: 'POSITIVE_3X',
        isSenjaForcedCard: true,
        isSenjaClaustrum: true,
      })
    )
    const normSsr = (html: string) =>
      html.replace(/<!-- -->/g, '').replace(/&amp;/g, '&').replace(/&gt;/g, '>').replace(/&lt;/g, '<')
    const normalizedInspector = normSsr(inspectorHtml)
    expect(normalizedInspector).toContain(t('senja.badgeInfoTitle', undefined, 'id'))
    expect(normalizedInspector).toContain(t('senja.memoryPositiveInfo', undefined, 'id'))
    expect(normalizedInspector).toContain(t('senja.forcedCardInfo', undefined, 'id'))
    expect(normalizedInspector).toContain(t('senja.claustrumInfo', undefined, 'id'))

    const touchModalHtml = renderToString(
      React.createElement(CardDetailTouchModal, {
        card: tek01,
        isOpen: true,
        isPlayable: true,
        characterId: 'CHR-14',
        senjaMemoryStatus: 'NEGATIVE_EXHAUST',
        isSenjaClaustrum: true,
        onPlaceOnTable: () => {},
        onClose: () => {},
      })
    )
    const normalizedTouchModal = normSsr(touchModalHtml)
    expect(normalizedTouchModal).toContain(t('senja.badgeInfoTitle', undefined, 'id'))
    expect(normalizedTouchModal).toContain(t('senja.memoryExhaustInfo', undefined, 'id'))
    expect(normalizedTouchModal).toContain(t('senja.claustrumInfo', undefined, 'id'))

    useGameStore.getState().initRun('CHR-14', 4242)
    useGameStore.getState().captureSenjaPhoto()
    const run = useGameStore.getState().currentRun!

    const nostalgiaModalHtml = renderToString(
      React.createElement(SenjaAlbumModal, {
        isOpen: true,
        mode: 'nostalgia',
        album: run.senjaAlbum ?? [],
        filmRollsLeft: run.senjaFilmRollsLeft ?? 4,
        onClose: () => {},
        onSelectNostalgiaPhoto: () => {},
      })
    )
    expect(nostalgiaModalHtml.replace(/<!-- -->/g, '')).toContain('#01')
    expect(nostalgiaModalHtml).toContain('overflow-y-auto')
    expect(nostalgiaModalHtml).toContain('touch-manipulation')
    expect(nostalgiaModalHtml).not.toContain('backdrop-blur')
    expect(nostalgiaModalHtml).not.toContain('bg-gradient-')
    expect(nostalgiaModalHtml).not.toMatch(/\b(CHR-14|TEK_\d+|NEG_\d+)\b/)
  })

  it('strictly isolates Rumination effects from Normal phases and Normal debuffs from Rumination', () => {
    const tek01 = (teknikJson as unknown as TechniqueData[]).find((c) => c.id === 'TEK_01')!

    // 1. Rumination -> Normal isolation:
    // (a) NEG_03 rolling on final Rumination turn (turnsLeft === 1) must NOT queue WAJIB MAIN / Energy 10 into Normal phase
    useGameStore.getState().initRun('CHR-14', 701)
    let run = useGameStore.getState().currentRun!
    const lastRumRun = {
      ...run,
      senjaRuminationTurnsLeft: 1,
      stats: { energy: 5, joy: 5, stress: 3 },
    }
    const afterLastRumDraw = applySenjaHandEffectsOnDraw(
      lastRumRun,
      ['TEK_01', 'NEG_03'] as TechniqueId[],
      'NEG_03',
      createRng(701)
    )
    expect(afterLastRumDraw.senjaHelplessnessRuminationPending).toBe(false)

    // (b) Advancing out of final Rumination turn (1 -> 0) clears Rumination-only flags completely
    const advExit = applySenjaPhaseAdvance(
      {
        ...afterLastRumDraw,
        senjaMemoryTaggedActive: true,
        senjaHelplessnessRuminationPending: true,
        senjaHelplessnessForcedCardIdx: 0,
        senjaClaustrumActiveThisTurn: true,
        senjaFightBackPenaltyNextTurn: true,
      },
      1,
      'Siang',
      1,
      { energy: 5, joy: 5, stress: 3 },
      1
    )
    expect(advExit.ruminationTurnsLeft).toBe(0)
    expect(advExit.memoryTaggedActive).toBe(false)
    expect(advExit.helplessnessRuminationPending).toBe(false)
    expect(advExit.helplessnessForcedCardIdx).toBeNull()
    expect(advExit.claustrumActiveThisTurn).toBe(false)
    expect(advExit.fightBackPenaltyNextTurn).toBe(false)

    // (c) Stale Rumination flags in Normal phase (senjaRuminationTurnsLeft === 0) must have zero effect on stats, exhaust, CardFan, or ConditionTray
    const staleNormalRun = {
      ...run,
      senjaRuminationTurnsLeft: 0,
      senjaMemoryTaggedActive: true,
      senjaHelplessnessRuminationPending: true,
      senjaHelplessnessForcedCardIdx: 0,
      senjaClaustrumActiveThisTurn: true,
      stats: { energy: 5, joy: 5, stress: 4 },
      hand: ['TEK_01', 'TEK_03'] as TechniqueId[],
    }
    const cleanNormalStats = calcEffectiveCardStats(
      tek01,
      { ...staleNormalRun, senjaMemoryTaggedActive: false },
      staleNormalRun.selectedTaskId,
      false
    )
    const staleNormalStats = calcEffectiveCardStats(tek01, staleNormalRun, staleNormalRun.selectedTaskId, false)
    expect(staleNormalStats.progress).toBe(cleanNormalStats.progress)
    expect(staleNormalStats.understanding).toBe(cleanNormalStats.understanding)

    useGameStore.setState({ currentRun: staleNormalRun })
    useGameStore.getState().executePlayCard('TEK_01', staleNormalRun.selectedTaskId ?? undefined, 0)
    expect(useGameStore.getState().currentRun!.exhaustPile).not.toContain('TEK_01')

    const cleanedDraw = applySenjaHandEffectsOnDraw(
      staleNormalRun,
      ['TEK_01', 'TEK_03'] as TechniqueId[],
      null,
      createRng(702)
    )
    expect(cleanedDraw.senjaMemoryTaggedActive).toBe(false)
    expect(cleanedDraw.senjaHelplessnessRuminationPending).toBe(false)
    expect(cleanedDraw.senjaHelplessnessForcedCardIdx).toBeNull()
    expect(cleanedDraw.senjaClaustrumActiveThisTurn).toBe(false)

    // UI check in Normal mode: no Memori/Claustrum/Forced badges even with stale flags
    useGameStore.setState({ currentRun: staleNormalRun })
    const normalFanHtml = renderToString(
      React.createElement(CardFan, {
        hand: ['TEK_01'],
        selectedCardId: null,
        currentEnergy: 5,
        currentStress: 4,
        currentPhase: 'Pagi',
        characterId: 'CHR-14',
        onPlayCard: () => {},
        onCancelCard: () => {},
      })
    )
    expect(normalFanHtml).not.toContain(t('senja.memoryPositiveBadge', undefined, 'id'))
    expect(normalFanHtml).not.toContain(t('senja.memoryNegativeBadge', undefined, 'id'))
    expect(normalFanHtml).not.toContain(t('senja.claustrumBadge', undefined, 'id'))
    expect(normalFanHtml).not.toContain(t('senja.forcedBadge', undefined, 'id'))

    const normalTrayHtml = renderToString(
      React.createElement(ConditionTray, {
        conditions: [],
        characterId: 'CHR-14',
        mentalBurden: 2,
        stress: 4,
        run: staleNormalRun,
      })
    )
    expect(normalTrayHtml).not.toContain('Memori')
    expect(normalTrayHtml).not.toContain('Claustrum')

    // 2. Normal -> Rumination isolation:
    // (a) Jumping into Nostalgia resets Normal debuffs AND strips any NEG_* cards captured inside photo hand
    useGameStore.getState().initRun('CHR-14', 703)
    const capRun = useGameStore.getState().currentRun!
    useGameStore.setState({
      currentRun: {
        ...capRun,
        hand: ['TEK_01', 'NEG_02', 'TEK_03'] as TechniqueId[],
      },
    })
    useGameStore.getState().captureSenjaPhoto()
    const withPhoto = useGameStore.getState().currentRun!
    const photoId = withPhoto.senjaAlbum![0].id
    useGameStore.setState({
      currentRun: {
        ...withPhoto,
        senjaHelplessnessLockTurns: 2,
        senjaTitledFlatOnlyTurns: 2,
        senjaNextTurnSingleTechOnly: true,
        senjaNextTurnNoTechCards: true,
        senjaMemorabiliaLockedHand: { cards: ['TEK_01'], turnsLeft: 2 },
      },
    })
    useGameStore.getState().triggerSenjaNostalgia(photoId)
    const rumRun = useGameStore.getState().currentRun!
    expect(rumRun.senjaRuminationTurnsLeft).toBe(4)
    expect(rumRun.senjaHelplessnessLockTurns).toBe(0)
    expect(rumRun.senjaTitledFlatOnlyTurns).toBe(0)
    expect(rumRun.senjaNextTurnSingleTechOnly).toBe(false)
    expect(rumRun.senjaNextTurnNoTechCards).toBe(false)
    expect(rumRun.senjaMemorabiliaLockedHand).toBeNull()
    expect(rumRun.hand.some((id) => isSenjaNegativeThoughtCard(id))).toBe(false)

    // (b) Inside Rumination, stale Normal Titled/Single/NoTech locks must NOT apply
    const rumWithStaleNormal = {
      ...rumRun,
      senjaRuminationTurnsLeft: 3,
      senjaTitledFlatOnlyTurns: 2,
      senjaNextTurnSingleTechOnly: true,
      senjaNextTurnNoTechCards: true,
      senjaHelplessnessLockTurns: 2,
    }
    expect(calcHandSize('CHR-14', 'Siang', rumWithStaleNormal)).toBeGreaterThanOrEqual(3)
    const rumNormalBaseline = calcEffectiveCardStats(
      tek01,
      { ...rumRun, senjaRuminationTurnsLeft: 3, senjaTitledFlatOnlyTurns: 0 },
      rumRun.selectedTaskId,
      false
    )
    const rumStaleTitledStats = calcEffectiveCardStats(tek01, rumWithStaleNormal, rumRun.selectedTaskId, false)
    expect(rumStaleTitledStats.progress).toBe(rumNormalBaseline.progress)
    expect(calcEffectiveCardEnergy(tek01, rumWithStaleNormal)).toBe(
      calcEffectiveCardEnergy(tek01, { ...rumRun, senjaRuminationTurnsLeft: 3, senjaTitledFlatOnlyTurns: 0 })
    )

    const rumTrayHtml = renderToString(
      React.createElement(ConditionTray, {
        conditions: [],
        characterId: 'CHR-14',
        mentalBurden: 2,
        stress: rumWithStaleNormal.stats.stress,
        run: rumWithStaleNormal,
      })
    )
    expect(rumTrayHtml).not.toContain('Titled')
    expect(rumTrayHtml).not.toContain('Learned Helplessness')
    expect(rumTrayHtml).not.toContain('Avoidant')
    expect(rumTrayHtml).not.toContain('Claustrophobia')

    // (c) Same-turn reroll in Normal phase must NOT shrink hand from next-turn Avoidant/Claustrophobia queue
    useGameStore.getState().initRun('CHR-14', 704)
    const normalTurnRun = {
      ...useGameStore.getState().currentRun!,
      senjaRuminationTurnsLeft: 0,
      senjaNextTurnSingleTechOnly: true,
      senjaNextTurnNoTechCards: true,
      hand: ['TEK_01', 'TEK_03', 'NEG_04'] as TechniqueId[],
      drawPile: ['TEK_04', 'TEK_05', 'TEK_06', 'TEK_07'] as TechniqueId[],
      rerollsLeft: 2,
    }
    const rerolled = resolveRerollHand(normalTurnRun, createRng(704))
    expect(rerolled.run.hand).toContain('NEG_04')
    expect(rerolled.run.hand.filter((id) => !isSenjaNegativeThoughtCard(id)).length).toBe(3)
  })

  it('includes Negative Thought cards in Senja owned card list (DeckViewerModal), caps ConditionTray overflow with +N pill, and emits float pills for card entry/exit', () => {
    useGameStore.getState().initRun('CHR-14', 808)
    const run = useGameStore.getState().currentRun!

    // 1. Owned deck viewer includes NEG_01..NEG_05 when characterId === CHR-14
    const deckHtml = renderToString(
      React.createElement(DeckViewerModal, {
        isOpen: true,
        onClose: () => {},
        deck: run.deck,
        drawPile: run.drawPile,
        hand: run.hand,
        discardPile: run.discardPile,
        exhaustPile: run.exhaustPile,
        characterId: 'CHR-14',
        isSenjaRumination: false,
      })
    )
    expect(deckHtml).toContain('Memorabilia')
    expect(deckHtml).toContain('Claustrophobia')
    expect(deckHtml).toContain('Learned Helplessness')
    expect(deckHtml).toContain('Avoidant')
    expect(deckHtml).toContain('Titled')
    expect(deckHtml).toContain(t('senja.negThoughtBadge', undefined, 'id'))
    expect(deckHtml).not.toMatch(/\b(CHR-14|TEK_\d+|NEG_\d+)\b/)

    // 2. ConditionTray caps visible icons to 5 and summarizes extra conditions into a +N pill
    const crowdedRun = {
      ...run,
      senjaRuminationTurnsLeft: 3,
      senjaMemoryTaggedActive: true,
      senjaClaustrumActiveThisTurn: true,
      senjaPermanentTitles: ['anak_nakal', 'anak_jelek', 'anak_kotor'] as ('anak_nakal' | 'anak_jelek' | 'anak_kotor')[],
      exhaustPile: ['TEK_01', 'TEK_03'] as TechniqueId[],
      stats: { energy: 5, joy: 5, stress: 9 },
      absenceCount: 1,
      sleepDebtNights: 2,
    }
    const trayHtml = renderToString(
      React.createElement(ConditionTray, {
        conditions: [],
        characterId: 'CHR-14',
        mentalBurden: 4,
        stress: 9,
        burnoutStreak: 1,
        joy: 5,
        apathyStreak: 0,
        run: crowdedRun,
      })
    )
    expect(trayHtml).toMatch(/\+\d+/)

    // 3. Float pills emit when NEG_* enters hand, Rumination/Claustrum exhausts cards (incl. Fallacy), and Reroll swaps cards
    const drawWithNeg = applySenjaHandEffectsOnDraw(
      { ...run, senjaRuminationTurnsLeft: 3 },
      ['TEK_01', 'FAL_01', 'NEG_02'] as TechniqueId[],
      'NEG_02',
      createRng(808)
    )
    const drawTexts = (drawWithNeg.pendingFloatingAlerts ?? []).map((a) => a.text)
    expect(drawTexts.some((txt) => txt.includes('Pikiran Negatif Masuk: Claustrophobia'))).toBe(true)

    useGameStore.setState({
      currentRun: {
        ...drawWithNeg,
        pendingFloatingAlerts: [],
        hand: ['TEK_01', 'TEK_03', 'FAL_01', 'NEG_02'] as TechniqueId[],
        stats: { energy: 8, joy: 6, stress: 2 },
      },
    })
    useGameStore.getState().executePlayCard('TEK_01', run.selectedTaskId ?? undefined, 0)
    const afterPlayAlerts = (useGameStore.getState().currentRun!.pendingFloatingAlerts ?? []).map((a) => a.text)
    expect(afterPlayAlerts.some((txt) => txt.includes('Kartu Keluar (Exhaust)') && txt.includes('Pomodoro Technique'))).toBe(true)
    expect(afterPlayAlerts.some((txt) => txt.includes('Claustrum') && txt.includes('Exhaust'))).toBe(true)

    useGameStore.setState({
      currentRun: {
        ...useGameStore.getState().currentRun!,
        senjaRuminationTurnsLeft: 0,
        senjaHelplessnessForcedCardIdx: null,
        senjaMemorabiliaLockedHand: null,
        pendingFloatingAlerts: [],
        rerollsLeft: 2,
        hand: ['TEK_01', 'TEK_03', 'TEK_04'] as TechniqueId[],
        drawPile: ['TEK_05', 'TEK_07', 'TEK_08', 'TEK_09'] as TechniqueId[],
      },
    })
    useGameStore.getState().rerollHandAction()
    const rerollAlerts = (useGameStore.getState().currentRun!.pendingFloatingAlerts ?? []).map((a) => a.text)
    expect(rerollAlerts.some((txt) => txt.includes('Cari Ide Lain:') && txt.includes('Kartu Baru Ditarik'))).toBe(true)
  })
})
