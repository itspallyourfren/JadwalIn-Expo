// game/src/components/StoryDialoguePlayer.test.tsx
import { describe, it, expect, vi } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { StoryDialoguePlayer } from './StoryDialoguePlayer'
import {
  getStorySceneLines,
  resolveChapterTransitionStoryId,
  resolvePrologueStoryId,
  resolveEndingUniversalStoryId,
  resolveEndingEpilogueStoryId,
} from '../engine/story'

describe('StoryDialoguePlayer diagnostic & regressions', () => {
  it('checks lines for STR_CH1_10_STABIL_B', () => {
    const lines = getStorySceneLines('STR_CH1_10_STABIL_B')
    expect(lines.length).toBe(2)
    expect(lines[0].Teks_Dialog).toBe(
      'Di bengkel mekatronika yang mulai lengang, Rasheed mematikan lampu meja kerjanya satu per satu secara teratur.'
    )
    expect(lines[0].Nama_Pembicara).toBe('Narator')
    expect(lines[1].Nama_Pembicara).toBe('Rasheed')
  })

  it('verifies all 12 characters have valid chapter transition scenes with non-empty dialogue', () => {
    const chars = ['CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06', 'CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12'] as const
    for (const charId of chars) {
      for (const ch of [1, 2, 3]) {
        for (const mood of [
          { energy: 2, joy: 2, stress: 9, burden: 8 }, // Kewalahan
          { energy: 4, joy: 8, stress: 2, burden: 2 }, // Santai
          { energy: 8, joy: 4, stress: 2, burden: 2 }, // Produktif
          { energy: 5, joy: 5, stress: 5, burden: 3 }, // Stabil
        ]) {
          const storyId = resolveChapterTransitionStoryId(charId, ch, mood, mood.burden, () => 0.5)
          const lines = getStorySceneLines(storyId)
          expect(lines.length, `Expected lines for ${charId} ch${ch} (${storyId})`).toBeGreaterThan(0)
          expect(lines[0].Teks_Dialog.length).toBeGreaterThan(0)
        }
      }
    }
  })

  it('verifies all 12 characters have valid prologue scenes', () => {
    const chars = ['CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06', 'CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12'] as const
    for (const charId of chars) {
      const prolId = resolvePrologueStoryId(charId, () => 0.5)
      const lines = getStorySceneLines(prolId)
      expect(lines.length, `Expected prologue lines for ${charId} (${prolId})`).toBeGreaterThan(0)
      expect(lines[0].Teks_Dialog.length).toBeGreaterThan(0)
    }
  })

  it('verifies universal and epilogue endings resolve to valid scenes', () => {
    const endings = ['END_01', 'END_02', 'END_03', 'END_04', 'END_05', 'END_06', 'END_07', 'END_08', 'END_09', 'END_10'] as const
    for (const endId of endings) {
      const univId = resolveEndingUniversalStoryId(endId)
      const univLines = getStorySceneLines(univId)
      expect(univLines.length, `Expected univ ending lines for ${endId} (${univId})`).toBeGreaterThan(0)

      const epiId = resolveEndingEpilogueStoryId('CHR-10', endId, () => 0.5)
      const epiLines = getStorySceneLines(epiId)
      expect(epiLines.length, `Expected epilogue ending lines for CHR-10 ${endId} (${epiId})`).toBeGreaterThan(0)
    }
  })

  it('renders StoryDialoguePlayer via SSR without throwing', () => {
    const onComplete = vi.fn()
    const html = renderToString(
      <StoryDialoguePlayer
        storyId="STR_CH1_10_STABIL_B"
        characterId="CHR-10"
        onComplete={onComplete}
      />
    )
    expect(html).toContain('Narator')
    expect(html).toContain('Klik / Spasi untuk Lanjut')
  })

  it('uses fellow students/NPCs and Narrator (never Senja speaking or appearing on screen) across all CHR-14 defeat epilogues', () => {
    const defeatVariants = [
      'STR_END_07_EPI_CHR14_A',
      'STR_END_07_EPI_CHR14_B',
      'STR_END_08_EPI_CHR14_A',
      'STR_END_08_EPI_CHR14_B',
      'STR_END_09_EPI_CHR14_A',
      'STR_END_09_EPI_CHR14_B',
      'STR_END_10_EPI_CHR14_A',
      'STR_END_10_EPI_CHR14_B',
    ] as const

    for (const sid of defeatVariants) {
      const lines = getStorySceneLines(sid, 'id')
      expect(lines.length).toBeGreaterThanOrEqual(4)
      expect(lines.some((l) => l.Nama_Pembicara.trim().toLowerCase() === 'senja')).toBe(false)
      expect(lines.some((l) => l.Posisi_Sprite === 'Kiri' || l.Posisi_Sprite === 'Kanan')).toBe(true)
      expect(lines[lines.length - 1].Nama_Pembicara).toBe('Narator')

      const html = renderToString(
        <StoryDialoguePlayer
          storyId={sid}
          characterId="CHR-14"
          onComplete={vi.fn()}
        />
      )
      expect(html).not.toContain('chr_14_senja_')
    }

    const burnA = renderToString(
      <StoryDialoguePlayer
        storyId="STR_END_07_EPI_CHR14_A"
        characterId="CHR-14"
        onComplete={vi.fn()}
      />
    )
    expect(burnA).toContain('chr_04_fabian_')
    expect(burnA).toContain('npc_mahasiswi.webp')
  })
})
