// src/engine/rng.ts - Mulberry32 Deterministic PRNG
export const createRng = (seed: number): (() => number) => {
  let s = (seed >>> 0) || 1
  return (): number => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
