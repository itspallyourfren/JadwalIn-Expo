import { describe, expect, it } from 'vitest'
import { createRng } from './rng'

describe('createRng (Mulberry32)', () => {
  it('generates deterministic numbers with same seed', () => {
    const rng1 = createRng(12345)
    const rng2 = createRng(12345)

    const seq1 = [rng1(), rng1(), rng1(), rng1(), rng1()]
    const seq2 = [rng2(), rng2(), rng2(), rng2(), rng2()]

    expect(seq1).toEqual(seq2)
  })

  it('produces different sequences for different seeds', () => {
    const rng1 = createRng(12345)
    const rng2 = createRng(54321)

    expect(rng1()).not.toEqual(rng2())
  })

  it('outputs numbers strictly in range [0, 1)', () => {
    const rng = createRng(99999)
    for (let i = 0; i < 1000; i++) {
      const val = rng()
      expect(val).toBeGreaterThanOrEqual(0)
      expect(val).toBeLessThan(1)
    }
  })
})
