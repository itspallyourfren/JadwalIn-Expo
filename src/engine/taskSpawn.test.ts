import { describe, expect, it } from 'vitest'
import { getNextEligibleArrivalTask, selectRunTaskPool, updateTaskSpawns } from './taskSpawn'
import { createRng } from './rng'
import type { CharacterId } from '../data/types'

describe('taskSpawn engine v2.0', () => {
  const allCharacters: CharacterId[] = ['CHR-01', 'CHR-02', 'CHR-03', 'CHR-04', 'CHR-05', 'CHR-06']

  it('Anti-Double TA: exactly 1 Tugas Akhir in the run pool across 100 random seeds for all characters', () => {
    for (const charId of allCharacters) {
      for (let i = 0; i < 20; i++) {
        const rng = createRng(1000 + i * 37)
        const pool = selectRunTaskPool(charId, rng)
        const taList = pool.filter((t) => t.scale === 'Tugas Akhir')
        expect(taList.length).toBe(1)
        expect(taList[0].status).toBe('QUEUED')
      }
    }
  })

  it('TA Variant Verification: chosen TA matches valid target stats', () => {
    const validTargets = [
      { u: 100, p: 100 },
      { u: 110, p: 125 },
      { u: 110, p: 130 },
      { u: 115, p: 125 },
      { u: 115, p: 130 },
      { u: 120, p: 150 },
    ]

    for (const charId of allCharacters) {
      const rng = createRng(42)
      const pool = selectRunTaskPool(charId, rng)
      const ta = pool.find((t) => t.scale === 'Tugas Akhir')!
      expect(ta).toBeDefined()
      const matches = validTargets.some(
        (vt) => vt.u === ta.targetUnderstanding && vt.p === ta.targetProgress
      )
      expect(matches).toBe(true)
    }
  })

  it('Guaranteed Minimum Quota: every run contains >= 2 Kecil, >= 1 Sedang, >= 1 Besar, and exactly 1 TA across 50 seeds', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const rng = createRng(seed * 77)
      const charId = allCharacters[seed % allCharacters.length]
      const pool = selectRunTaskPool(charId, rng)

      const kecil = pool.filter((t) => t.scale === 'Kecil')
      const sedang = pool.filter((t) => t.scale === 'Sedang')
      const besar = pool.filter((t) => t.scale === 'Besar')
      const ta = pool.filter((t) => t.scale === 'Tugas Akhir')

      expect(kecil.length).toBeGreaterThanOrEqual(2)
      expect(sedang.length).toBeGreaterThanOrEqual(1)
      expect(besar.length).toBeGreaterThanOrEqual(1)
      expect(ta.length).toBe(1)

      // Starter active tasks: 1-2 tasks from Kecil/Sedang with minCycle <= 1
      const activeStarters = pool.filter((t) => t.status === 'ACTIVE')
      expect(activeStarters.length).toBeGreaterThanOrEqual(1)
      expect(activeStarters.length).toBeLessThanOrEqual(3)
      activeStarters.forEach((t) => {
        expect(['Kecil', 'Sedang']).toContain(t.scale)
        expect(t.spawnRange.minCycle).toBeLessThanOrEqual(1)
      })
    }
  })

  it('Freeze Window: getNextEligibleArrivalTask returns null on Cycle 14, 15, and 16', () => {
    const rng = createRng(999)
    const pool = selectRunTaskPool('CHR-01', rng)

    // Ensure there are queued tasks
    expect(pool.some((t) => t.status === 'QUEUED')).toBe(true)

    expect(getNextEligibleArrivalTask(pool, 'CHR-01', 14)).toBeNull()
    expect(getNextEligibleArrivalTask(pool, 'CHR-01', 15)).toBeNull()
    expect(getNextEligibleArrivalTask(pool, 'CHR-01', 16)).toBeNull()

    const frozen14 = updateTaskSpawns(pool, 'CHR-01', 14)
    expect(frozen14).toEqual(pool)
  })

  it('Deterministic TA Scheduling: TA arrives according to archetype minCycle', () => {
    // Early Planner: CHR-03 & CHR-04 -> Cycle 5
    const pool03 = selectRunTaskPool('CHR-03', createRng(101))
    const ta03 = pool03.find((t) => t.scale === 'Tugas Akhir')!
    expect(ta03.spawnRange.minCycle).toBe(5)
    expect(getNextEligibleArrivalTask(pool03, 'CHR-03', 4)).not.toEqual(ta03)
    const arrival03 = getNextEligibleArrivalTask(pool03, 'CHR-03', 5)
    expect(arrival03?.scale).toBe('Tugas Akhir')

    const pool04 = selectRunTaskPool('CHR-04', createRng(102))
    const ta04 = pool04.find((t) => t.scale === 'Tugas Akhir')!
    expect(ta04.spawnRange.minCycle).toBe(5)

    // Penyeimbang: CHR-01 & CHR-05 -> Cycle 8
    const pool01 = selectRunTaskPool('CHR-01', createRng(103))
    const ta01 = pool01.find((t) => t.scale === 'Tugas Akhir')!
    expect(ta01.spawnRange.minCycle).toBe(8)
    expect(getNextEligibleArrivalTask(pool01, 'CHR-01', 7)).not.toEqual(ta01)
    const arrival01 = getNextEligibleArrivalTask(pool01, 'CHR-01', 8)
    expect(arrival01?.scale).toBe('Tugas Akhir')

    const pool05 = selectRunTaskPool('CHR-05', createRng(104))
    const ta05 = pool05.find((t) => t.scale === 'Tugas Akhir')!
    expect(ta05.spawnRange.minCycle).toBe(8)

    // Deadline Fighter: CHR-02 & CHR-06 -> Cycle 9
    const pool02 = selectRunTaskPool('CHR-02', createRng(105))
    const ta02 = pool02.find((t) => t.scale === 'Tugas Akhir')!
    expect(ta02.spawnRange.minCycle).toBe(9)
    expect(getNextEligibleArrivalTask(pool02, 'CHR-02', 8)).not.toEqual(ta02)
    const arrival02 = getNextEligibleArrivalTask(pool02, 'CHR-02', 9)
    expect(arrival02?.scale).toBe('Tugas Akhir')

    const pool06 = selectRunTaskPool('CHR-06', createRng(106))
    const ta06 = pool06.find((t) => t.scale === 'Tugas Akhir')!
    expect(ta06.spawnRange.minCycle).toBe(9)
  })

  it('Deterministic Seeding: same seed produces identical task pool and order 100%', () => {
    const seed = 12345
    const poolA = selectRunTaskPool('CHR-01', createRng(seed))
    const poolB = selectRunTaskPool('CHR-01', createRng(seed))
    expect(poolA).toEqual(poolB)
  })

  it('TA Pacing Throttling: holds regular arrival task when TA is active and total active tasks >= 3', () => {
    const rng = createRng(101)
    const pool = selectRunTaskPool('CHR-03', rng)
    // Activate TA and 2 other tasks (total 3 active tasks)
    const modifiedPool = pool.map((t, idx) => {
      if (t.scale === 'Tugas Akhir') return { ...t, status: 'ACTIVE' as const }
      if (idx === 0 || idx === 1) return { ...t, status: 'ACTIVE' as const }
      return { ...t, status: 'QUEUED' as const }
    })

    const arrival = getNextEligibleArrivalTask(modifiedPool, 'CHR-03', 6)
    expect(arrival).toBeNull()
  })

  it('Canon Prerequisite Guarantee: Mahika CHR-08 pool strictly guarantees TSK-0824 and all its prerequisite tasks across 50 random seeds', () => {
    const expectedPrereqs = ['TSK-0812', 'TSK-0820', 'TSK-0822']
    for (let seed = 1; seed <= 50; seed++) {
      const rng = createRng(seed * 137)
      const pool = selectRunTaskPool('CHR-08', rng)

      const osce = pool.find((t) => t.id === 'TSK-0824')
      expect(osce).toBeDefined()
      expect(osce?.scale).toBe('Tugas Akhir')

      for (const reqId of expectedPrereqs) {
        const found = pool.find((t) => t.id === reqId)
        expect(found, `Seed ${seed} must contain prerequisite task ${reqId}`).toBeDefined()
      }
    }
  })

  it('Canon Prerequisite Priority: getNextEligibleArrivalTask prioritizes clinical prerequisite tasks over generic fillers', () => {
    const rng = createRng(42)
    const pool = selectRunTaskPool('CHR-08', rng)

    // At Cycle 7, eligible tasks should prioritize prerequisite tasks (TSK-0808, TSK-0812, or TSK-0820)
    const arrivalC7 = getNextEligibleArrivalTask(pool, 'CHR-08', 7)
    expect(arrivalC7).toBeDefined()
    expect(['TSK-0808', 'TSK-0812', 'TSK-0820']).toContain(arrivalC7?.id)

    // Prerequisite tasks are exempt from TA throttling so Mahika can unlock OSCE
    const taActivePool = pool.map((t) => {
      if (t.id === 'TSK-0824') return { ...t, status: 'ACTIVE' as const }
      if (t.id === 'TSK-0801' || t.id === 'TSK-0802') return { ...t, status: 'ACTIVE' as const }
      return { ...t, status: 'QUEUED' as const }
    })
    const arrivalWithTaActive = getNextEligibleArrivalTask(taActivePool, 'CHR-08', 8)
    expect(arrivalWithTaActive).toBeDefined()
    expect(['TSK-0808', 'TSK-0812', 'TSK-0820', 'TSK-0822']).toContain(arrivalWithTaActive?.id)
  })
})
