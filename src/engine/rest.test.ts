import { describe, expect, it } from 'vitest'
import istirahatJson from '../data/istirahat.json'
import type { CharacterId, Phase, RestData, RestId } from '../data/types'
import { calcRestMbtiMultiplier, getRestWeight, rollRandomRest } from './rest'
import { createRng } from './rng'

const ALL_RESTS = istirahatJson as RestData[]

function rngForRest(targetId: RestId, phase: Phase, characterId?: CharacterId): () => number {
  const pool = ALL_RESTS.filter((r) => (r.id === 'IST_07' && phase !== 'Malam' ? false : true))
  const total = pool.reduce((sum, r) => sum + getRestWeight(r, phase, characterId), 0)
  let acc = 0
  for (const r of pool) {
    const w = getRestWeight(r, phase, characterId)
    if (r.id === targetId) {
      const mid = (acc + w * 0.5) / total
      return () => mid
    }
    acc += w
  }
  throw new Error(`Rest ${targetId} not in pool for phase ${phase}`)
}

describe('rest engine', () => {
  it('rolls random rest from istirahat pool deterministically', () => {
    const res1 = rollRandomRest('Pagi', createRng(10))
    const res2 = rollRandomRest('Pagi', createRng(10))
    expect(res1.rest.id).toBe(res2.rest.id)
  })

  it('has balanced 20-rest composition (7 Positif, 6 Netral, 7 Negatif)', () => {
    expect(ALL_RESTS).toHaveLength(20)
    expect(ALL_RESTS.filter((r) => r.valence === 'Positif')).toHaveLength(7)
    expect(ALL_RESTS.filter((r) => r.valence === 'Netral')).toHaveLength(6)
    expect(ALL_RESTS.filter((r) => r.valence === 'Negatif')).toHaveLength(7)
  })

  it('applies Siang bonus for IST_01 Power Nap', () => {
    const resSiang = rollRandomRest('Siang', rngForRest('IST_01', 'Siang'))
    expect(resSiang.rest.id).toBe('IST_01')
    expect(resSiang.deltaEnergy).toBe(5 + 3) // 8
    expect(resSiang.deltaStress).toBe(-3 - 2) // -5
    expect(resSiang.bonusNote).toContain('Bonus Siang')
  })

  it('applies Malam multiplier, +1 Joy bonus, and sleep flag for IST_02 Tidur Nyenyak', () => {
    const resMalam = rollRandomRest('Malam', rngForRest('IST_02', 'Malam'))
    expect(resMalam.rest.id).toBe('IST_02')
    expect(resMalam.tookSleepRest).toBe(true)
    expect(resMalam.deltaEnergy).toBe(15) // 10 * 1.5
    expect(resMalam.deltaJoy).toBe(5) // 4 + 1 Malam bonus
    expect(resMalam.deltaStress).toBe(-9) // -6 * 1.5
    expect(resMalam.bonusNote).toContain('Tidur Nyenyak Malam')
  })

  it('rolls IST_08 Membaca Novel Ringan and provides bonus note', () => {
    const res = rollRandomRest('Malam', rngForRest('IST_08', 'Malam'))
    expect(res.rest.id).toBe('IST_08')
    expect(res.rest.understanding).toBe(4)
    expect(res.deltaEnergy).toBe(4)
    expect(res.deltaJoy).toBe(5)
    expect(res.deltaStress).toBe(-4)
    expect(res.bonusNote).toContain('Membaca Novel Ringan')
  })

  it('rolls IST_09..IST_12 negative rests at any phase with dynamic rarity weight boost (IST_09 at Siang, IST_10 at Malam)', () => {
    expect(getRestWeight({ id: 'IST_09', rarity: 'Sedang' } as any, 'Pagi')).toBe(25)
    expect(getRestWeight({ id: 'IST_09', rarity: 'Sedang' } as any, 'Siang')).toBe(35) // Tinggi
    expect(getRestWeight({ id: 'IST_10', rarity: 'Sedang' } as any, 'Siang')).toBe(25)
    expect(getRestWeight({ id: 'IST_10', rarity: 'Sedang' } as any, 'Malam')).toBe(35) // Tinggi

    const res09 = rollRandomRest('Siang', rngForRest('IST_09', 'Siang'))
    expect(res09.rest.id).toBe('IST_09')
    expect(res09.deltaEnergy).toBe(0)
    expect(res09.deltaJoy).toBe(-3)
    expect(res09.deltaStress).toBe(4)

    const res10 = rollRandomRest('Pagi', rngForRest('IST_10', 'Pagi'))
    expect(res10.rest.id).toBe('IST_10')
    expect(res10.deltaEnergy).toBe(-2)
    expect(res10.deltaJoy).toBe(3)
    expect(res10.deltaStress).toBe(3)

    const res11 = rollRandomRest('Sore', rngForRest('IST_11', 'Sore'))
    expect(res11.rest.id).toBe('IST_11')
    expect(res11.deltaEnergy).toBe(2)
    expect(res11.deltaJoy).toBe(2)
    expect(res11.deltaStress).toBe(1)

    const res12 = rollRandomRest('Malam', rngForRest('IST_12', 'Malam'))
    expect(res12.rest.id).toBe('IST_12')
    expect(res12.deltaEnergy).toBe(-4)
    expect(res12.deltaJoy).toBe(3)
    expect(res12.deltaStress).toBe(2)
  })

  it('applies character rest traits for Raden, Nirmala, Divan, and Sheva', () => {
    const resRaden = rollRandomRest('Malam', rngForRest('IST_06', 'Malam', 'CHR-01'), 'CHR-01')
    expect(resRaden.deltaJoy).toBe(8) // 6 base + 2 Raden trait = 8
    expect(resRaden.bonusNote).toContain('[Raden]')

    const resNirmala = rollRandomRest('Pagi', rngForRest('IST_01', 'Pagi', 'CHR-02'), 'CHR-02')
    expect(resNirmala.deltaEnergy).toBe(2) // 5 base * 0.5 floor = 2
    expect(resNirmala.bonusNote).toContain('[Nirmala]')

    const resDivan = rollRandomRest('Pagi', rngForRest('IST_01', 'Pagi', 'CHR-05'), 'CHR-05')
    expect(resDivan.deltaEnergy).toBe(7) // 5 base + 2 Divan trait = 7
    expect(resDivan.bonusNote).toContain('[Divan]')

    const resShevaNongkrong = rollRandomRest('Malam', rngForRest('IST_06', 'Malam', 'CHR-06'), 'CHR-06')
    expect(resShevaNongkrong.deltaEnergy).toBe(-1) // Sheva nongkrong drains -1 energy
    expect(resShevaNongkrong.bonusNote).toContain('[Sheva]')

    const resShevaKebablasan = rollRandomRest('Pagi', rngForRest('IST_03', 'Pagi', 'CHR-06'), 'CHR-06')
    expect(resShevaKebablasan.deltaJoy).toBe(3) // Sheva kebablasan gives +3 joy
    expect(resShevaKebablasan.bonusNote).toContain('[Sheva]')
  })

  it('enforces emergency stress floor when currentStress >= 8', () => {
    const res = rollRandomRest('Pagi', rngForRest('IST_03', 'Pagi'), undefined, 9)
    expect(res.deltaStress).toBe(-2)
    expect(res.bonusNote).toContain('[Darurat Stres]')
  })

  it('doubles Nongkrong (IST_06, IST_07) appearance frequency for Raden (CHR-01)', () => {
    let radenHits = 0
    let otherHits = 0
    const rngA = createRng(999)
    const rngB = createRng(999)
    for (let i = 0; i < 400; i++) {
      const rA = rollRandomRest('Malam', rngA, 'CHR-01')
      const rB = rollRandomRest('Malam', rngB, 'CHR-02')
      if (rA.rest.id === 'IST_06' || rA.rest.id === 'IST_07') radenHits++
      if (rB.rest.id === 'IST_06' || rB.rest.id === 'IST_07') otherHits++
    }
    expect(radenHits).toBeGreaterThan(otherHits)
  })

  it('resolves new Positif (IST_13, IST_14) and Netral (IST_15..IST_20) rests with conditional bonuses', () => {
    const res13Pagi = rollRandomRest('Pagi', rngForRest('IST_13', 'Pagi'))
    expect(res13Pagi.rest.id).toBe('IST_13')
    expect(res13Pagi.rest.valence).toBe('Positif')
    expect(res13Pagi.deltaEnergy).toBe(6) // 4 + 2 Pagi/Sore bonus

    const res13Malam = rollRandomRest('Malam', rngForRest('IST_13', 'Malam'))
    expect(res13Malam.deltaEnergy).toBe(4)

    const res14HighStress = rollRandomRest('Siang', rngForRest('IST_14', 'Siang'), undefined, 6)
    expect(res14HighStress.rest.id).toBe('IST_14')
    expect(res14HighStress.rest.valence).toBe('Positif')
    expect(res14HighStress.deltaStress).toBe(-7) // -5 base - 2 Stres>=5 bonus
    expect(res14HighStress.rest.understanding).toBe(3)

    const res15Malam = rollRandomRest('Malam', rngForRest('IST_15', 'Malam'))
    expect(res15Malam.rest.id).toBe('IST_15')
    expect(res15Malam.rest.valence).toBe('Netral')
    expect(res15Malam.deltaStress).toBe(-2) // -1 base - 1 Pagi/Malam bonus

    const res16 = rollRandomRest('Siang', rngForRest('IST_16', 'Siang'))
    expect(res16.rest.id).toBe('IST_16')
    expect(res16.rest.valence).toBe('Netral')
    expect(res16.deltaEnergy).toBe(1)
    expect(res16.deltaStress).toBe(-2)

    const res17LowEnergy = rollRandomRest('Siang', rngForRest('IST_17', 'Siang'), undefined, 2, false, false, 0, null, false, 3, 5)
    expect(res17LowEnergy.rest.id).toBe('IST_17')
    expect(res17LowEnergy.deltaEnergy).toBe(3) // 2 + 1 Energy<4 bonus

    const res18LowJoy = rollRandomRest('Siang', rngForRest('IST_18', 'Siang'), undefined, 2, false, false, 0, null, false, 5, 3)
    expect(res18LowJoy.rest.id).toBe('IST_18')
    expect(res18LowJoy.deltaJoy).toBe(3) // 2 + 1 Joy<4 bonus

    const res19 = rollRandomRest('Sore', rngForRest('IST_19', 'Sore'))
    expect(res19.rest.id).toBe('IST_19')
    expect(res19.rest.valence).toBe('Netral')
    expect(res19.deltaEnergy).toBe(2)
    expect(res19.deltaJoy).toBe(2)

    const res20 = rollRandomRest('Pagi', rngForRest('IST_20', 'Pagi'))
    expect(res20.rest.id).toBe('IST_20')
    expect(res20.rest.valence).toBe('Netral')
    expect(res20.rest.understanding).toBe(2)
  })

  it('computes MBTI rest weight multiplier and boosts matching rests across Positif/Netral/Negatif while allowing non-matching rests', () => {
    const restTeh = ALL_RESTS.find((r) => r.id === 'IST_15')! // ['I', 'S', 'J']
    expect(calcRestMbtiMultiplier(restTeh, 'CHR-06')).toBe(1.55) // Sheva = INTJ (matches I, J -> 2)
    expect(calcRestMbtiMultiplier(restTeh, 'CHR-01')).toBe(1.25) // Raden = ENFJ (matches J -> 1)
    expect(calcRestMbtiMultiplier(restTeh, 'CHR-12')).toBe(1) // Pia = ENFP (matches 0)

    // Simulation: Sheva (INTJ) vs Raden (ENFJ) on Netral rests
    let shevaSoloNetral = 0 // IST_15 (I,S,J) + IST_16 (I,N,P) + IST_20 (N,T,J)
    let shevaSocialNetral = 0 // IST_18 (E,F) + IST_19 (E,F,P)
    const rngSheva = createRng(2026)
    for (let i = 0; i < 600; i++) {
      const r = rollRandomRest('Siang', rngSheva, 'CHR-06')
      if (r.rest.id === 'IST_15' || r.rest.id === 'IST_16' || r.rest.id === 'IST_20') shevaSoloNetral++
      if (r.rest.id === 'IST_18' || r.rest.id === 'IST_19') shevaSocialNetral++
    }
    expect(shevaSoloNetral).toBeGreaterThan(shevaSocialNetral)
    // Character can still roll rests outside its MBTI
    expect(shevaSocialNetral).toBeGreaterThan(0)
  })
})
