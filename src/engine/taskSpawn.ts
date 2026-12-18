import { LIFESPAN_BABAK_BY_SCALE, SENJA_LIFESPAN_BONUS_BABAK } from '../data/constants'
import tugasJson from '../data/tugas_karakter.json'
import type { CharacterId, RawTaskData, TaskRunState, TaskScale } from '../data/types'
import { calcSemesterRemainingBabak, calcStageBoundDeadline } from './formula'
import { calcHardDeadlineRemainingBabak } from './seruniMechanics'


export const selectRunTaskPool = (
  characterId: CharacterId,
  rng: () => number
): TaskRunState[] => {
  const rawList = (tugasJson as RawTaskData[]).filter((t) => t.characterId === characterId)

  // 1. Closed Single-Draw Pool untuk Tugas Akhir (Anti-Double TA, kecuali karakter TA berantai CHR-13)
  const taCandidates = rawList.filter((t) => t.scale === 'Tugas Akhir')
  let chosenTas: RawTaskData[] = []
  if (characterId === 'CHR-13') {
    chosenTas = [...taCandidates].sort((a, b) => a.spawnRange.minCycle - b.spawnRange.minCycle)
  } else {
    const rTa = rng()
    let chosenTa: RawTaskData
    if (rTa < 0.65) {
      chosenTa = taCandidates.find((t) => t.probability === 'Pool TA (Pasti)') ?? taCandidates[0]
    } else if (rTa < 0.90) {
      chosenTa =
        taCandidates.find((t) => t.probability === 'Pool TA (Sedang)') ??
        taCandidates[1] ??
        taCandidates[0]
    } else {
      chosenTa =
        taCandidates.find((t) => t.probability === 'Pool TA (Kecil)') ??
        taCandidates[2] ??
        taCandidates[0]
    }
    if (chosenTa) chosenTas = [chosenTa]
  }

  // 2. Undi Tugas Reguler
  const regularTasks = rawList.filter((t) => t.scale !== 'Tugas Akhir')
  const chosenRegular: RawTaskData[] = []
  const unchosenRegular: RawTaskData[] = []

  for (const task of regularTasks) {
    if (task.probability === 'Pasti') {
      chosenRegular.push(task)
    } else if (task.probability === 'Sedang') {
      if (rng() < 0.55) {
        chosenRegular.push(task)
      } else {
        unchosenRegular.push(task)
      }
    } else if (task.probability === 'Kecil') {
      if (rng() < 0.30) {
        chosenRegular.push(task)
      } else {
        unchosenRegular.push(task)
      }
    } else {
      unchosenRegular.push(task)
    }
  }

  // 3. Garansi Tugas Prasyarat Canon (Story / Gating Chain)
  // Semua tugas yang dibutuhkan sebagai prasyarat oleh TA atau tugas terpilih lainnya WAJIB masuk pool!
  const requiredPrereqIds = new Set<string>()
  const collectPrereqs = (rawTask: RawTaskData) => {
    if (rawTask.prerequisiteTaskIds && rawTask.prerequisiteTaskIds.length > 0) {
      for (const pId of rawTask.prerequisiteTaskIds) {
        if (!requiredPrereqIds.has(pId)) {
          requiredPrereqIds.add(pId)
          const pTask = rawList.find((t) => t.id === pId)
          if (pTask) collectPrereqs(pTask)
        }
      }
    }
  }

  for (const ta of chosenTas) {
    collectPrereqs(ta)
  }
  for (const task of chosenRegular) {
    collectPrereqs(task)
  }

  for (const pId of requiredPrereqIds) {
    if (!chosenRegular.some((t) => t.id === pId) && !chosenTas.some((t) => t.id === pId)) {
      const pTask = rawList.find((t) => t.id === pId)
      if (pTask) {
        chosenRegular.push(pTask)
        const uIdx = unchosenRegular.findIndex((t) => t.id === pId)
        if (uIdx !== -1) unchosenRegular.splice(uIdx, 1)
      }
    }
  }

  // 4. Verifikasi Kuota Garansi Minimum (>= 2 Kecil, >= 1 Sedang, >= 1 Besar)
  const fillQuota = (scale: TaskScale, minRequired: number) => {
    let currentCount = chosenRegular.filter((t) => t.scale === scale).length
    if (currentCount >= minRequired) return

    // Ambil cadangan dari unchosen pada skala tersebut (prioritas Sedang lalu Kecil)
    const candidates = unchosenRegular
      .filter((t) => t.scale === scale)
      .sort((a, b) => (a.probability === 'Sedang' ? -1 : b.probability === 'Sedang' ? 1 : 0))

    for (const cand of candidates) {
      if (currentCount >= minRequired) break
      chosenRegular.push(cand)
      currentCount++
      const idx = unchosenRegular.indexOf(cand)
      if (idx !== -1) unchosenRegular.splice(idx, 1)
    }
  }

  fillQuota('Kecil', 2)
  fillQuota('Sedang', 1)
  fillQuota('Besar', 1)

  const capSeruniRegularTasks = (pool: RawTaskData[], maxRegular: number): RawTaskData[] => {
    if (pool.length <= maxRegular) return pool
    const chrono = [...pool].sort((a, b) => a.spawnRange.minCycle - b.spawnRange.minCycle)
    const picked: RawTaskData[] = []
    const pickedIds = new Set<string>()
    const add = (t: RawTaskData | undefined) => {
      if (t && !pickedIds.has(t.id) && picked.length < maxRegular) {
        picked.push(t)
        pickedIds.add(t.id)
      }
    }
    // 1. Starter task + scale balance (min 1 Kecil, 1 Sedang, 1 Besar)
    add(chrono[0])
    add(chrono.find((t) => t.scale === 'Besar' && !pickedIds.has(t.id)))
    add(chrono.find((t) => t.scale === 'Sedang' && !pickedIds.has(t.id)))
    // 2. Represent every course where possible
    const seenCourses = new Set(picked.map((t) => t.course))
    for (const t of chrono) {
      if (picked.length >= maxRegular) break
      if (!seenCourses.has(t.course)) {
        add(t)
        seenCourses.add(t.course)
      }
    }
    // 3. Fill remaining evenly across timeline
    const rest = chrono.filter((t) => !pickedIds.has(t.id))
    const need = maxRegular - picked.length
    if (need > 0 && rest.length > 0) {
      const step = rest.length / need
      for (let i = 0; i < need; i++) {
        add(rest[Math.min(rest.length - 1, Math.floor(i * step))])
      }
    }
    return picked.sort((a, b) => a.spawnRange.minCycle - b.spawnRange.minCycle)
  }

  const isEasyVariant = characterId === 'CHR-22' || characterId === 'CHR-23' || characterId === 'CHR-24'
  const cappedRegular =
    characterId === 'CHR-13'
      ? capSeruniRegularTasks(chosenRegular, 6)
      : isEasyVariant
      ? chosenRegular.slice(0, 6)
      : chosenRegular

  // 4. Inisialisasi Starter Active Tasks (Hanya tugas yang mulai di Cycle 1)
  const sortedCandidates = [...cappedRegular]
    .filter((t) => t.scale === 'Kecil' || t.scale === 'Sedang')
    .sort((a, b) => a.spawnRange.minCycle - b.spawnRange.minCycle)

  const maxStarters = characterId === 'CHR-13' ? 1 : characterId === 'CHR-14' ? 2 : 3
  const activeStarterIds = new Set<string>()
  for (const t of sortedCandidates) {
    if (t.spawnRange.minCycle <= 1 && activeStarterIds.size < maxStarters) {
      activeStarterIds.add(t.id)
    }
  }
  // Fallback pengaman: jika tidak ada tugas dengan minCycle <= 1, ambil 1 tugas paling awal
  if (activeStarterIds.size === 0 && sortedCandidates.length > 0) {
    activeStarterIds.add(sortedCandidates[0].id)
  }

  const activeStarters = cappedRegular.filter((t) => activeStarterIds.has(t.id))
  const queuedRegular = cappedRegular.filter((t) => !activeStarterIds.has(t.id))
  const allRunTasks = [...activeStarters, ...queuedRegular, ...chosenTas]

  return allRunTasks.map((t, idx) => {
    const isStarter = activeStarterIds.has(t.id)
    const baseLifespan = LIFESPAN_BABAK_BY_SCALE[t.scale] ?? 16
    const lifespan =
      characterId === 'CHR-14' && t.scale !== 'Tugas Akhir'
        ? baseLifespan + SENJA_LIFESPAN_BONUS_BABAK
        : baseLifespan

    let hardDeadlineCycle = t.hardDeadlineCycle
    let hardDeadlinePhase = t.hardDeadlinePhase
    let initialRemaining = lifespan
    let initialLifespan = lifespan

    if (characterId === 'CHR-14') {
      if (t.scale === 'Tugas Akhir') {
        hardDeadlineCycle = 16
        hardDeadlinePhase = 'Malam'
        initialRemaining = calcHardDeadlineRemainingBabak(1, 'Pagi', 16, 'Malam')
        initialLifespan = initialRemaining
      } else {
        const dl = calcStageBoundDeadline(
          Math.max(1, t.spawnRange.minCycle),
          'Pagi',
          lifespan,
          t.appearanceWindow?.endCycle ?? t.spawnRange.maxCycle,
          t.appearanceWindow?.endPhase ?? 'Malam',
          idx % 4
        )
        hardDeadlineCycle = dl.deadlineCycle
        hardDeadlinePhase = dl.deadlinePhase
        initialRemaining = calcHardDeadlineRemainingBabak(1, 'Pagi', hardDeadlineCycle, hardDeadlinePhase)
        initialLifespan = initialRemaining
      }
    }

    return {
      id: t.id,
      characterId,
      course: t.course,
      courseId: t.courseId ?? t.course,
      name: t.name,
      scale: t.scale,
      targetUnderstanding: t.targetUnderstanding,
      targetProgress: t.targetProgress,
      progress: 0,
      lifespanBabak: initialLifespan,
      remainingBabak: initialRemaining,
      status: isStarter ? 'ACTIVE' : 'QUEUED',
      hasAppeared: isStarter,
      appearedAtCycle: isStarter ? 1 : undefined,
      appearedAtPhase: isStarter ? 'Pagi' : undefined,
      spawnRange: t.spawnRange,
      appearanceWindow: t.appearanceWindow,
      probability: t.probability,
      prerequisiteTaskIds: t.prerequisiteTaskIds,
      isAiCompatible: t.isAiCompatible,
      hardDeadlineCycle,
      hardDeadlinePhase,
      requiresScoreExplosion: t.requiresScoreExplosion,
      isScoreExplosionMet: t.requiresScoreExplosion ? false : undefined,
      requiresFinalPerformance: Boolean(t.requiresFinalPerformance) || (t.characterId === 'CHR-15' && t.scale === 'Tugas Akhir'),
      isFinalPerformanceMet: (Boolean(t.requiresFinalPerformance) || (t.characterId === 'CHR-15' && t.scale === 'Tugas Akhir')) ? false : undefined,
    }
  })
}

export const updateTaskSpawns = (
  tasks: TaskRunState[],
  _characterId: CharacterId,
  cycle: number
): TaskRunState[] => {
  if (cycle >= 14) return tasks // Freeze Window: Cycle 14-16

  const isTaActive = tasks.some((t) => t.scale === 'Tugas Akhir' && t.status === 'ACTIVE')
  const totalActive = tasks.filter((t) => t.status === 'ACTIVE').length
  const shouldThrottle = (isTaActive && totalActive >= 3) || (_characterId === 'CHR-13' && cycle <= 2 && totalActive >= 2)

  let activeNonTa = tasks.filter((t) => t.status === 'ACTIVE' && t.scale !== 'Tugas Akhir').length

  const prerequisiteTargetIds = new Set<string>()
  for (const t of tasks) {
    if (t.prerequisiteTaskIds) {
      for (const pId of t.prerequisiteTaskIds) {
        prerequisiteTargetIds.add(pId)
      }
    }
  }

  return tasks.map((t) => {
    if (t.status !== 'QUEUED') return t

    // Spawn TA when its schedule arrives (dan prasyarat TA sebelumnya tuntas)
    if (t.scale === 'Tugas Akhir' && cycle >= t.spawnRange.minCycle) {
      const prereqsMet = !t.prerequisiteTaskIds?.some(
        (pId) => tasks.find((pt) => pt.id === pId)?.status !== 'COMPLETED'
      )
      if (!prereqsMet) return t
      const semBabak = t.hardDeadlineCycle
        ? calcHardDeadlineRemainingBabak(cycle, 'Pagi', t.hardDeadlineCycle, t.hardDeadlinePhase ?? 'Malam')
        : calcSemesterRemainingBabak(cycle, 'Pagi')
      return { ...t, status: 'ACTIVE', remainingBabak: semBabak, lifespanBabak: semBabak }
    }

    const isPrereq = prerequisiteTargetIds.has(t.id)
    if (shouldThrottle && !isPrereq) return t

    // Check spawn range (Tugas Pasti tidak boleh hangus sebelum freeze window)
    const isPasti = t.probability === 'Pasti'
    if (cycle >= t.spawnRange.minCycle && (isPasti || cycle <= t.spawnRange.maxCycle)) {
      const semBabak = calcSemesterRemainingBabak(cycle, 'Pagi')
      const stageRemaining = t.hardDeadlineCycle
        ? calcHardDeadlineRemainingBabak(cycle, 'Pagi', t.hardDeadlineCycle, t.hardDeadlinePhase ?? 'Malam')
        : Math.min(t.remainingBabak, semBabak)
      if (t.scale === 'Besar' && cycle >= 5 && activeNonTa < 4) {
        activeNonTa++
        return { ...t, status: 'ACTIVE', remainingBabak: stageRemaining, ...(t.hardDeadlineCycle ? { lifespanBabak: stageRemaining } : {}) }
      }
      if ((t.scale === 'Kecil' || t.scale === 'Sedang') && (isPrereq ? activeNonTa < 4 : activeNonTa < 3)) {
        activeNonTa++
        return { ...t, status: 'ACTIVE', remainingBabak: stageRemaining, ...(t.hardDeadlineCycle ? { lifespanBabak: stageRemaining } : {}) }
      }
    }

    return t
  })
}

export const getNextEligibleArrivalTask = (
  tasks: TaskRunState[],
  _characterId: CharacterId,
  cycle: number
): TaskRunState | null => {
  if (cycle >= 14) return null // Freeze Window: Cycle 14-16

  const activeNonTa = tasks.filter((t) => t.status === 'ACTIVE' && t.scale !== 'Tugas Akhir').length
  const semBabak = calcSemesterRemainingBabak(cycle, 'Pagi')

  // Cek Pemicu Tugas Akhir
  const targetTa = tasks.find((t) => {
    if (t.scale !== 'Tugas Akhir' || t.status !== 'QUEUED') return false
    if (cycle < t.spawnRange.minCycle) return false
    return !t.prerequisiteTaskIds?.some(
      (pId) => tasks.find((pt) => pt.id === pId)?.status !== 'COMPLETED'
    )
  })
  if (targetTa) {
    const taBabak = targetTa.hardDeadlineCycle
      ? calcHardDeadlineRemainingBabak(cycle, 'Pagi', targetTa.hardDeadlineCycle, targetTa.hardDeadlinePhase ?? 'Malam')
      : semBabak
    return { ...targetTa, remainingBabak: taBabak, lifespanBabak: taBabak }
  }

  const isTaActive = tasks.some((t) => t.scale === 'Tugas Akhir' && t.status === 'ACTIVE')
  const totalActive = tasks.filter((t) => t.status === 'ACTIVE').length

  // Kumpulkan semua task ID yang menjadi prasyarat untuk tugas lain
  const prerequisiteTargetIds = new Set<string>()
  for (const t of tasks) {
    if (t.prerequisiteTaskIds) {
      for (const pId of t.prerequisiteTaskIds) {
        prerequisiteTargetIds.add(pId)
      }
    }
  }
  const completedTaskIds = new Set(tasks.filter((t) => t.status === 'COMPLETED').map((t) => t.id))

  // Filter kandidat tugas reguler yang masuk jadwal spawn pada cycle ini
  const candidates = tasks.filter((t) => {
    if (t.status !== 'QUEUED' || t.scale === 'Tugas Akhir') return false
    const isPasti = t.probability === 'Pasti'
    if (cycle < t.spawnRange.minCycle) return false
    if (!isPasti && cycle > t.spawnRange.maxCycle) return false

    const isPrereq = prerequisiteTargetIds.has(t.id)

    // Jika TA aktif dan tugas sudah >= 3, tugas reguler biasa ditahan, KECUALI tugas prasyarat kunci!
    if (isTaActive && totalActive >= 3 && !isPrereq) {
      return false
    }

    if (t.scale === 'Besar') {
      if (cycle < 5) return false
      return activeNonTa < 4
    } else {
      return isPrereq ? activeNonTa < 4 : activeNonTa < 3
    }
  })

  if (candidates.length === 0) return null

  // Urutkan kandidat berdasarkan prioritas canon / alur cerita
  candidates.sort((a, b) => {
    const aIsPrereq = prerequisiteTargetIds.has(a.id)
    const bIsPrereq = prerequisiteTargetIds.has(b.id)

    // 1. Tugas kunci / prasyarat alur cerita selalu prioritas utama
    if (aIsPrereq && !bIsPrereq) return -1
    if (!aIsPrereq && bIsPrereq) return 1

    // 2. Jika sesama prasyarat, tugas yang prasyarat miliknya sendiri sudah selesai harus lebih dulu
    if (aIsPrereq && bIsPrereq) {
      const aOwnMet = !a.prerequisiteTaskIds?.some((id) => !completedTaskIds.has(id))
      const bOwnMet = !b.prerequisiteTaskIds?.some((id) => !completedTaskIds.has(id))
      if (aOwnMet && !bOwnMet) return -1
      if (!aOwnMet && bOwnMet) return 1
    }

    // 3. Tugas Pasti (garansi kurikulum canon) selalu diprioritaskan di atas tugas opsional filler
    const aIsPasti = a.probability === 'Pasti'
    const bIsPasti = b.probability === 'Pasti'
    if (aIsPasti && !bIsPasti) return -1
    if (!aIsPasti && bIsPasti) return 1

    // 4. Min cycle lebih awal lebih didahulukan
    if (a.spawnRange.minCycle !== b.spawnRange.minCycle) {
      return a.spawnRange.minCycle - b.spawnRange.minCycle
    }

    // 5. Di siklus lanjut (cycle >= 7), prioritaskan skala lebih besar (Besar > Sedang > Kecil)
    if (cycle >= 7) {
      const weight: Record<string, number> = { Besar: 1, Sedang: 2, Kecil: 3 }
      const aW = weight[a.scale] ?? 9
      const bW = weight[b.scale] ?? 9
      if (aW !== bW) return aW - bW
    }

    return 0
  })

  const chosen = candidates[0]
  const chosenRemaining = chosen.hardDeadlineCycle
    ? calcHardDeadlineRemainingBabak(cycle, 'Pagi', chosen.hardDeadlineCycle, chosen.hardDeadlinePhase ?? 'Malam')
    : Math.min(chosen.remainingBabak, semBabak)
  return { ...chosen, remainingBabak: chosenRemaining }
}
