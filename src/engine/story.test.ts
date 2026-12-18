// src/engine/story.test.ts - Unit tests for Visual Novel Story Resolver
import { describe, expect, it } from 'vitest'
import {
  getCharacterExpressionAsset,
  getNpcAsset,
  getPlayableCharacterIdFromName,
  NPC_ASSETS,
} from '../data/assetMap'
import type { CharacterId } from '../data/types'
import {
  determineMentalCondition,
  getStorySceneLines,
  resolveChapterTransitionStoryId,
  resolveEndingEpilogueStoryId,
  resolveEndingUniversalStoryId,
  resolvePrologueStoryId,
} from './story'

describe('Story Engine Tests', () => {
  const ALL_CHARS: CharacterId[] = ['CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06']
  const ALL_12_CHARS: CharacterId[] = [
    'CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06',
    'CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12'
  ]

  describe('getStorySceneLines', () => {
    it('returns sorted dialogue lines for a known scene', () => {
      const lines = getStorySceneLines('STR_PRO_01')
      expect(lines.length).toBeGreaterThan(0)
      for (let i = 0; i < lines.length - 1; i++) {
        expect(lines[i].Urutan_Dialog).toBeLessThanOrEqual(lines[i + 1].Urutan_Dialog)
      }
    })

    it('returns empty array for invalid scene ID', () => {
      const lines = getStorySceneLines('INVALID_NONEXISTENT_ID')
      expect(lines).toEqual([])
    })
  })

  describe('determineMentalCondition', () => {
    it('returns Kewalahan when stress is >= 8', () => {
      expect(determineMentalCondition({ energy: 5, joy: 5, stress: 8 }, 2)).toBe('Kewalahan')
      expect(determineMentalCondition({ energy: 8, joy: 8, stress: 10 }, 0)).toBe('Kewalahan')
    })

    it('returns Kewalahan when mental burden is >= 6 even if stress is moderate', () => {
      expect(determineMentalCondition({ energy: 6, joy: 6, stress: 5 }, 6)).toBe('Kewalahan')
    })

    it('returns Santai when joy >= 7 and stress <= 3', () => {
      expect(determineMentalCondition({ energy: 5, joy: 8, stress: 2 }, 3)).toBe('Santai')
    })

    it('returns Produktif when energy >= 7 and stress <= 5 without high joy', () => {
      expect(determineMentalCondition({ energy: 8, joy: 5, stress: 4 }, 2)).toBe('Produktif')
    })

    it('returns Stabil for balanced baseline stats', () => {
      expect(determineMentalCondition({ energy: 5, joy: 5, stress: 5 }, 2)).toBe('Stabil')
    })
  })

  describe('resolvePrologueStoryId', () => {
    it('resolves valid prologue scenes for all 6 characters', () => {
      for (const charId of ALL_CHARS) {
        const storyId = resolvePrologueStoryId(charId, () => 0)
        expect(storyId).toBeDefined()
        const lines = getStorySceneLines(storyId)
        expect(lines.length).toBeGreaterThan(0)
        expect(lines[0].Kategori).toBe('Prologue')
      }
    })

    it('resolves valid prologue scenes for all 6 expert characters (CHR-07 s.d. CHR-12)', () => {
      const expertChars: CharacterId[] = ['CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12']
      for (const charId of expertChars) {
        const storyId = resolvePrologueStoryId(charId, () => 0)
        expect(storyId).toBeDefined()
        const lines = getStorySceneLines(storyId)
        expect(lines.length).toBeGreaterThan(0)
        expect(lines[0].Kategori).toBe('Prologue')
        expect(lines[0].Character_Id).toBe(charId)
      }
    })
  })

  describe('resolveChapterTransitionStoryId', () => {
    it('resolves valid chapter transition scenes for chapters 1, 2, and 3', () => {
      for (const charId of ALL_CHARS) {
        for (const ch of [1, 2, 3]) {
          const sidKewal = resolveChapterTransitionStoryId(
            charId,
            ch,
            { energy: 2, joy: 2, stress: 9 },
            7,
            () => 0
          )
          expect(sidKewal).toBeDefined()
          const lines = getStorySceneLines(sidKewal)
          expect(lines.length).toBeGreaterThan(0)
          expect(lines[0].Kategori).toBe('Chapter_Transition')

          const sidSantai = resolveChapterTransitionStoryId(
            charId,
            ch,
            { energy: 8, joy: 8, stress: 1 },
            2,
            () => 0
          )
          expect(sidSantai).toBeDefined()
        }
      }
    })
  })

  describe('resolveEndingUniversalStoryId', () => {
    it('resolves correct universal ending scene for END_01 through END_10', () => {
      for (let i = 1; i <= 10; i++) {
        const endId = `END_${String(i).padStart(2, '0')}`
        const storyId = resolveEndingUniversalStoryId(endId)
        expect(storyId).toBeDefined()
        const lines = getStorySceneLines(storyId)
        expect(lines.length).toBeGreaterThan(0)
        expect(lines[0].Kategori).toBe('Ending_Universal')
        expect(lines[0].Kondisi_Pemicu).toBe(endId)
      }
    })
  })

  describe('resolveEndingEpilogueStoryId', () => {
    it('resolves unique character epilogue for ending combinations', () => {
      for (const charId of ALL_CHARS) {
        const storyId = resolveEndingEpilogueStoryId(charId, 'END_01')
        expect(storyId).toBeDefined()
        const lines = getStorySceneLines(storyId)
        expect(lines.length).toBeGreaterThan(0)
      }
    })

    it('resolves unique character epilogue for all 6 expert characters (CHR-07 s.d. CHR-12)', () => {
      const expertChars: CharacterId[] = ['CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12']
      for (const charId of expertChars) {
        const storyId = resolveEndingEpilogueStoryId(charId, 'END_01')
        expect(storyId).toBeDefined()
        const lines = getStorySceneLines(storyId)
        expect(lines.length).toBeGreaterThan(0)
        expect(lines[0].Character_Id).toBe(charId)
      }
    })
  })

  describe('Character expression asset resolver for all 12 characters', () => {
    it('resolves expression assets for all 12 characters and various expressions', () => {
      for (const charId of ALL_12_CHARS) {
        const assetBiasa = getCharacterExpressionAsset(charId, 'Biasa')
        expect(assetBiasa).toContain('/assets/char/expressions/')
        expect(assetBiasa).toContain('_biasa.webp')

        const assetFokus = getCharacterExpressionAsset(charId, 'Fokus')
        expect(assetFokus).toContain('/assets/char/expressions/')
        expect(assetFokus).toContain('_fokus.webp')
      }
    })

    it('resolves special expert expression assets (getir, tertekan, code_blue, sinis, bangga, malu)', () => {
      expect(getCharacterExpressionAsset('CHR-07', 'getir')).toContain('chr_07_bhumi_getir.webp')
      expect(getCharacterExpressionAsset('CHR-08', 'code_blue')).toContain('chr_08_mahika_code_blue.webp')
      expect(getCharacterExpressionAsset('CHR-09', 'sinis')).toContain('chr_09_rendra_sinis.webp')
      expect(getCharacterExpressionAsset('CHR-10', 'bangga')).toContain('chr_10_rasheed_bangga.webp')
      expect(getCharacterExpressionAsset('CHR-11', 'tertekan')).toContain('chr_11_nindya_tertekan.webp')
      expect(getCharacterExpressionAsset('CHR-12', 'malu')).toContain('chr_12_pia_malu.webp')
    })

    it('strictly maps expert characters (CHR-07 to CHR-12) to only their 5 canonical + 1 signature expression', () => {
      const expertSignatures: Record<CharacterId, string> = {
        'CHR-07': 'getir',
        'CHR-08': 'code_blue',
        'CHR-09': 'sinis',
        'CHR-10': 'bangga',
        'CHR-11': 'tertekan',
        'CHR-12': 'malu',
      }

      for (const [charId, sig] of Object.entries(expertSignatures) as [CharacterId, string][]) {
        const canonical = ['_biasa.webp', '_fokus.webp', '_lelah.webp', '_panik.webp', '_senang.webp', `_${sig}.webp`]
        const testExprs = ['hangat', 'bangga', 'cemas', 'marah', 'malu', 'sinis', 'code_blue', 'getir', 'tertekan']
        for (const expr of testExprs) {
          const asset = getCharacterExpressionAsset(charId, expr)
          const matchesCanonical = canonical.some((suffix) => asset.endsWith(suffix))
          expect(matchesCanonical).toBe(true)
        }
      }
    })

    it('strictly maps legacy characters (CHR-01 to CHR-06) to only their 5 canonical expressions', () => {
      const legacyChars: CharacterId[] = ['CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06']
      const canonical = ['_biasa.webp', '_fokus.webp', '_lelah.webp', '_panik.webp', '_senang.webp']

      for (const charId of legacyChars) {
        const testExprs = ['hangat', 'bangga', 'cemas', 'marah', 'malu', 'sinis', 'code_blue', 'getir', 'tertekan']
        for (const expr of testExprs) {
          const asset = getCharacterExpressionAsset(charId, expr)
          const matchesCanonical = canonical.some((suffix) => asset.endsWith(suffix))
          expect(matchesCanonical).toBe(true)
        }

        expect(getCharacterExpressionAsset(charId, 'hangat')).toContain('_senang.webp')
        expect(getCharacterExpressionAsset(charId, 'bangga')).toContain('_senang.webp')
        expect(getCharacterExpressionAsset(charId, 'cemas')).toContain('_panik.webp')
        expect(getCharacterExpressionAsset(charId, 'marah')).toContain('_fokus.webp')
        expect(getCharacterExpressionAsset(charId, 'malu')).toContain('_biasa.webp')
        expect(getCharacterExpressionAsset(charId, 'getir')).toContain('_lelah.webp')
      }
    })
  })

  describe('getNpcAsset speaker and context mapping', () => {
    it('maps fellow playable characters to their respective sprites', () => {
      expect(getNpcAsset('Raden')).toContain('sprite_chr_01_raden.webp')
      expect(getNpcAsset('Nirmala')).toContain('sprite_chr_02_nirmala.webp')
      expect(getNpcAsset('Fabian')).toContain('sprite_chr_04_fabian.webp')
      expect(getNpcAsset('Divan')).toContain('sprite_chr_05_divan.webp')
      expect(getNpcAsset('Sheva')).toContain('sprite_chr_06_sheva.webp')
    })
    it('maps Ibu, Ibu Raden, Mama, and female parent to mother silhouette (ibu)', () => {
      expect(getNpcAsset('Ibu')).toBe(NPC_ASSETS.ibu)
      expect(getNpcAsset('Ibu Raden')).toBe(NPC_ASSETS.ibu)
      expect(getNpcAsset('Mama')).toBe(NPC_ASSETS.ibu)
      expect(getNpcAsset('Bunda')).toBe(NPC_ASSETS.ibu)
      expect(getNpcAsset('Orang Tua', 'Terima kasih atas doa ibu.')).toBe(NPC_ASSETS.ibu)
    })

    it('maps Ayah, Ayah Raden, Bapak, and male parent to father silhouette (ayah)', () => {
      expect(getNpcAsset('Ayah')).toBe(NPC_ASSETS.ayah)
      expect(getNpcAsset('Ayah Raden')).toBe(NPC_ASSETS.ayah)
      expect(getNpcAsset('Bapak')).toBe(NPC_ASSETS.ayah)
      expect(getNpcAsset('Papa')).toBe(NPC_ASSETS.ayah)
      expect(getNpcAsset('Orang Tua')).toBe(NPC_ASSETS.ayah)
    })

    it('maps academic & older authority figures (Dekan, Rektor, Kaprodi, Staf, Manajer, Kurator, Komisi, Konselor) to older silhouettes', () => {
      expect(getNpcAsset('Dekan Fakultas')).toBe(NPC_ASSETS.dosenPria)
      expect(getNpcAsset('Rektor Universitas')).toBe(NPC_ASSETS.dosenPria)
      expect(getNpcAsset('Wakil Dekan Akademik')).toBe(NPC_ASSETS.dosenPria)
      expect(getNpcAsset('Kepala Program Studi')).toBe(NPC_ASSETS.dosenPria)
      expect(getNpcAsset('Staf Akademik')).toBe(NPC_ASSETS.dosenPria)
      expect(getNpcAsset('Staf Administrasi')).toBe(NPC_ASSETS.dosenPria)
      expect(getNpcAsset('Komisi Disiplin Kampus')).toBe(NPC_ASSETS.dosenPria)
      expect(getNpcAsset('Konselor Kampus')).toBe(NPC_ASSETS.dosenPria)
      expect(getNpcAsset('Dosen Wali')).toBe(NPC_ASSETS.dosenPria)
      expect(getNpcAsset('Manajer Kantor')).toBe(NPC_ASSETS.dosenPria)
      expect(getNpcAsset('Kurator Pameran')).toBe(NPC_ASSETS.dosenPria)
    })

    it('maps Dosen Pembimbing and Kepala Sekolah to dosenWanita when dialogue context addresses them as Ibu/Bu', () => {
      expect(getNpcAsset('Dosen Pembimbing', 'Terima kasih banyak, Bu. Bimbingan Ibu sangat membantu.')).toBe(
        NPC_ASSETS.dosenWanita
      )
      expect(getNpcAsset('Kepala Sekolah', 'Terima kasih banyak, Ibu. Saya siap mengajar.')).toBe(
        NPC_ASSETS.dosenWanita
      )
      expect(getNpcAsset('Dosen Pembimbing', 'Terima kasih, Pak. Akan saya revisi.')).toBe(
        NPC_ASSETS.dosenPria
      )
    })

    it('maps student peers accurately by gender', () => {
      expect(getNpcAsset('Sarah (Teman)')).toBe(NPC_ASSETS.mahasiswi)
      expect(getNpcAsset('Maya (Teman)')).toBe(NPC_ASSETS.mahasiswi)
      expect(getNpcAsset('Dimas (Teman)')).toBe(NPC_ASSETS.mahasiswa)
      expect(getNpcAsset('Rian (Teman)')).toBe(NPC_ASSETS.mahasiswa)
      expect(getNpcAsset('Budi (Teman)')).toBe(NPC_ASSETS.mahasiswa)
      expect(getNpcAsset('Teman Lab')).toBe(NPC_ASSETS.mahasiswa)
      expect(getNpcAsset('Rekan Kerja')).toBe(NPC_ASSETS.mahasiswa)
    })
  })

  describe('getPlayableCharacterIdFromName for interlocutor expression resolution', () => {
    it('accurately detects all 12 playable characters when appearing as conversational partners', () => {
      expect(getPlayableCharacterIdFromName('Raden')).toBe('CHR-01')
      expect(getPlayableCharacterIdFromName('Nirmala')).toBe('CHR-02')
      expect(getPlayableCharacterIdFromName('Celyn')).toBe('CHR-03')
      expect(getPlayableCharacterIdFromName('Fabian')).toBe('CHR-04')
      expect(getPlayableCharacterIdFromName('Divan')).toBe('CHR-05')
      expect(getPlayableCharacterIdFromName('Sheva')).toBe('CHR-06')
      expect(getPlayableCharacterIdFromName('Bhumi')).toBe('CHR-07')
      expect(getPlayableCharacterIdFromName('Mahika')).toBe('CHR-08')
      expect(getPlayableCharacterIdFromName('Rendra')).toBe('CHR-09')
      expect(getPlayableCharacterIdFromName('Rasheed')).toBe('CHR-10')
      expect(getPlayableCharacterIdFromName('Nindya')).toBe('CHR-11')
      expect(getPlayableCharacterIdFromName('Pia')).toBe('CHR-12')
    })

    it('returns null for parents, authority figures, and generic peer titles to prevent false matches', () => {
      expect(getPlayableCharacterIdFromName('Ibu Raden')).toBeNull()
      expect(getPlayableCharacterIdFromName('Ayah Fabian')).toBeNull()
      expect(getPlayableCharacterIdFromName('Mama Nirmala')).toBeNull()
      expect(getPlayableCharacterIdFromName('Bapak Fabian')).toBeNull()
      expect(getPlayableCharacterIdFromName('Dosen Pembimbing')).toBeNull()
      expect(getPlayableCharacterIdFromName('Dekan Fakultas')).toBeNull()
      expect(getPlayableCharacterIdFromName('Dokter Jaga')).toBeNull()
      expect(getPlayableCharacterIdFromName('Teman Studio')).toBeNull()
      expect(getPlayableCharacterIdFromName('Teman Lab')).toBeNull()
      expect(getPlayableCharacterIdFromName(undefined)).toBeNull()
    })
  })

  describe('Expert Characters (CHR-07..12) 240 Scenes & Replayability Matrix', () => {
    const EXPERT_CHARS: CharacterId[] = ['CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12']

    it('resolves exactly 2 prologue variants (A and B) for each expert character', () => {
      for (const charId of EXPERT_CHARS) {
        const charNum = charId.replace('CHR-', '')
        const sidA = resolvePrologueStoryId(charId, () => 0.0)
        const sidB = resolvePrologueStoryId(charId, () => 0.99)

        expect(sidA).toBe(`STR_PRO_${charNum}_A`)
        expect(sidB).toBe(`STR_PRO_${charNum}_B`)
        expect(getStorySceneLines(sidA).length).toBeGreaterThanOrEqual(3)
        expect(getStorySceneLines(sidB).length).toBeGreaterThanOrEqual(3)
      }
    })

    it('resolves 18 transition scenes (3 chapters x 3 conditions x 2 variants A/B) for each expert character', () => {
      const conditions: Array<{ name: 'Produktif' | 'Stabil' | 'Kewalahan'; stats: { energy: number; joy: number; stress: number }; burden: number }> = [
        { name: 'Produktif', stats: { energy: 8, joy: 5, stress: 3 }, burden: 2 },
        { name: 'Stabil', stats: { energy: 5, joy: 5, stress: 5 }, burden: 2 },
        { name: 'Kewalahan', stats: { energy: 2, joy: 2, stress: 9 }, burden: 7 },
      ]

      for (const charId of EXPERT_CHARS) {
        for (let ch = 1; ch <= 3; ch++) {
          for (const cond of conditions) {
            const sidA = resolveChapterTransitionStoryId(charId, ch, cond.stats, cond.burden, () => 0.0)
            const sidB = resolveChapterTransitionStoryId(charId, ch, cond.stats, cond.burden, () => 0.99)

            expect(sidA).not.toBe(sidB)
            expect(sidA.endsWith('_A')).toBe(true)
            expect(sidB.endsWith('_B')).toBe(true)

            const linesA = getStorySceneLines(sidA)
            const linesB = getStorySceneLines(sidB)
            expect(linesA.length).toBeGreaterThanOrEqual(2)
            expect(linesB.length).toBeGreaterThanOrEqual(2)
            expect(linesA[0].Character_Id).toBe(charId)
            expect(linesB[0].Character_Id).toBe(charId)
          }
        }
      }
    })

    it('resolves 20 epilogue scenes (10 endings x 2 variants A/B) for each expert character', () => {
      for (const charId of EXPERT_CHARS) {
        for (let i = 1; i <= 10; i++) {
          const endingId = `END_${String(i).padStart(2, '0')}`
          const sidA = resolveEndingEpilogueStoryId(charId, endingId, () => 0.0)
          const sidB = resolveEndingEpilogueStoryId(charId, endingId, () => 0.99)

          expect(sidA).not.toBe(sidB)
          expect(sidA.endsWith('_A')).toBe(true)
          expect(sidB.endsWith('_B')).toBe(true)

          const linesA = getStorySceneLines(sidA)
          const linesB = getStorySceneLines(sidB)
          expect(linesA.length).toBeGreaterThanOrEqual(2)
          expect(linesB.length).toBeGreaterThanOrEqual(2)
          expect(linesA[0].Character_Id).toBe(charId)
          expect(linesB[0].Character_Id).toBe(charId)
          expect(linesA[0].Kondisi_Pemicu).toBe(endingId)
          expect(linesB[0].Kondisi_Pemicu).toBe(endingId)
        }
      }
    })
  })
})
