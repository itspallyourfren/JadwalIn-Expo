// game/src/engine/expertTestHarness.ts
// Authoritative Specification Oracles and Verification Harness for CHR-07..12
import { createRng } from './rng'

export type ReagentType = 'H+' | 'OH-' | 'Cat'

export type AdaptGachaResult = {
  initialStress: number
  finalStress: number
  energyGained: number
  joyGained: number
  consciousBuff: boolean
  subconsciousBuff: boolean
  burdenAdded: number
}

export type TarotVariant =
  | 'The Fool'
  | 'The High Priestess'
  | 'Wheel of Fortune'
  | 'Justice'
  | 'The Hanged Man'
  | 'The Hermit'
  | 'Death'

export type ChemicalReactionResult = {
  name: string
  positiveEffect: string
  negativeEffect: string
  key: string
}

// ============================================================================
// CHR-07 Bhumi (Adaptive Mind & Overwhelmed)
// ============================================================================
export const rollAdaptGacha = (stress: number, rng: () => number): AdaptGachaResult => {
  if (stress <= 0) {
    throw new Error('Adapt card cannot be played with 0 Stress')
  }

  let finalStress = 0
  let energyGained = 0
  let joyGainedRaw = 0

  for (let i = 0; i < stress; i++) {
    const roll = rng()
    if (roll < 0.30) {
      finalStress += 1 // 30% tetap 1:1
    } else if (roll < 0.55) {
      energyGained += 1 // 25% 1:1 Energi
    } else if (roll < 0.75) {
      joyGainedRaw += 1 // 20% 1:1 Joy
    } else if (roll < 0.85) {
      energyGained += 2 // 10% 1:2 Energi
    } else if (roll < 0.90) {
      joyGainedRaw += 0.5 // 5% 2:1 Joy (0.5 per stress)
    } else if (roll < 0.95) {
      finalStress += 1 // 5% Stres Tertahan (Tetap 1:1)
    } else {
      energyGained += 6 // 5% Jackpot 1:6 Energi
    }
  }

  finalStress = Math.min(10, finalStress)
  const joyGained = Math.floor(joyGainedRaw)
  const consciousBuff = finalStress > 0 && finalStress < 3
  const subconsciousBuff = finalStress === 0
  const burdenAdded = 1 + Math.floor(rng() * 5) // 1 s.d. 5 stack

  return {
    initialStress: stress,
    finalStress,
    energyGained,
    joyGained,
    consciousBuff,
    subconsciousBuff,
    burdenAdded,
  }
}

export const calcEnergyReserveAddition = (
  currentEnergy: number,
  energyGained: number,
  currentReserve: number
): { energy: number; reserve: number } => {
  const total = currentEnergy + energyGained
  if (total > 10) {
    return { energy: 10, reserve: currentReserve + (total - 10) }
  }
  return { energy: total, reserve: currentReserve }
}

export const consumeEnergyWithReserve = (
  cost: number,
  energy: number,
  reserve: number
): { energy: number; reserve: number; success: boolean } => {
  const totalAvailable = energy + reserve
  if (totalAvailable < cost) {
    return { energy, reserve, success: false }
  }

  if (reserve >= cost) {
    return { energy, reserve: reserve - cost, success: true }
  }

  const remainderCost = cost - reserve
  return { energy: energy - remainderCost, reserve: 0, success: true }
}

export const checkOverwhelmedTrigger = (burdenStacks: number, rng: () => number): boolean => {
  const odds = burdenStacks * 0.0075 // +0.75% per stack
  return rng() < odds
}

// ============================================================================
// CHR-08 Mahika (Quick Learner, Triage, Code Blue, Revival)
// ============================================================================
export const calcTriageProgressBonus = (
  remainingBabak: number,
  totalLifespanBabak: number
): number => {
  if (totalLifespanBabak <= 0) return 0.15
  const ratio = remainingBabak / totalLifespanBabak
  if (ratio > 2 / 3) return 0.15 // Bagian 1: +15%
  if (ratio > 1 / 3) return 0.30 // Bagian 2: +30%
  return 0.45 // Bagian 3: +45%
}

export const calcVeniVidiViciBonus = (
  completedTasks: number
): { understandingBonus: number; progressBonus: number } => {
  return {
    understandingBonus: completedTasks * 0.03, // +3% per task
    progressBonus: completedTasks * 0.04, // +4% per task
  }
}

export const checkPrerequisitesMet = (
  prerequisiteIds: string[],
  completedTaskIds: string[]
): boolean => {
  return prerequisiteIds.every((req) => completedTaskIds.includes(req))
}

export const canMahikaClutchSubmit = (): boolean => false

export const calcMahikaRestRecovery = (
  baseEnergy: number,
  baseJoy: number,
  criticalStacks: number
): { energy: number; joy: number; isSpacedOut: boolean } => {
  if (criticalStacks <= 0) {
    return {
      energy: Math.round(baseEnergy * 1.5), // +50% bonus pemulihan Energi
      joy: baseJoy,
      isSpacedOut: false,
    }
  }

  if (criticalStacks >= 3) {
    return { energy: 0, joy: 0, isSpacedOut: true } // 100% Spaced Out
  }

  const penaltyRatio = criticalStacks * 0.33
  const energyRecovered = Math.max(0, Math.round(baseEnergy * (1 - penaltyRatio)))
  const joyRecovered = Math.max(0, Math.round(baseJoy * (1 - penaltyRatio)))
  return { energy: energyRecovered, joy: joyRecovered, isSpacedOut: false }
}

export const checkCodeBlueTrigger = (criticalStacks: number): boolean => {
  return criticalStacks >= 3
}

export const rollRevivalDraw = (rng: () => number): boolean => {
  return rng() < 0.33 // 33% kesempatan
}

export const executeRevival = (
  currentStress: number,
  currentJoy: number
): { newStress: number; newJoy: number; newEnergy: number; criticalStacks: number; exitCodeBlue: boolean } => {
  return {
    newStress: Math.max(0, currentStress - 6),
    newJoy: Math.max(0, currentJoy - 1),
    newEnergy: 0, // 1E dikurangi 1E biaya = 0
    criticalStacks: 0,
    exitCodeBlue: true,
  }
}

// ============================================================================
// CHR-09 Rendra (The Joker, Devil Himself, The Court, 200 Cap)
// ============================================================================
export const getCourseUnderstandingCap = (characterId: string): number => {
  return characterId === 'CHR-09' ? 200 : 120
}

export const checkTheJokerDisguise = (rng: () => number): boolean => {
  return rng() < 0.30 // 30% kesempatan di babak reguler
}

export const checkTheCourtTrigger = (
  devilStacks: number,
  cycle: number,
  phase: string,
  hasCarpeDiemOrJudgement: boolean,
  rng: () => number
): boolean => {
  if (cycle === 16 || phase !== 'Malam' || hasCarpeDiemOrJudgement) {
    return false
  }
  const odds = devilStacks * 0.015
  return rng() < odds
}

export const rollTarotVariant = (rng: () => number): TarotVariant => {
  const variants: TarotVariant[] = [
    'The Fool',
    'The High Priestess',
    'Wheel of Fortune',
    'Justice',
    'The Hanged Man',
    'The Hermit',
    'Death',
  ]
  const idx = Math.floor(rng() * variants.length)
  return variants[idx]
}

export const DEVIL_EFFECTS_SPEC = [
  // POSITIF (1-11)
  { id: 1, type: 'POSITIF', isCourtOnly: false, desc: '-3 Stres', delta: { stress: -3 } },
  { id: 2, type: 'POSITIF', isCourtOnly: false, desc: '+10 Pemahaman Acak', delta: { understanding: 10 } },
  { id: 3, type: 'POSITIF', isCourtOnly: false, desc: '+5 Pemahaman Acak', delta: { understanding: 5 } },
  { id: 4, type: 'POSITIF', isCourtOnly: false, desc: '+2 Joy', delta: { joy: 2 } },
  { id: 5, type: 'POSITIF', isCourtOnly: false, desc: '+3 Energi', delta: { energy: 3 } },
  { id: 6, type: 'POSITIF', isCourtOnly: false, desc: '+2 Energi', delta: { energy: 2 } },
  { id: 7, type: 'POSITIF', isCourtOnly: true, desc: '+15 Pemahaman Acak', delta: { understanding: 15 } },
  { id: 8, type: 'POSITIF', isCourtOnly: true, desc: '+2 Kuota Reroll', delta: { reroll: 2 } },
  { id: 9, type: 'POSITIF', isCourtOnly: true, desc: '-2 Beban Mental', delta: { burden: -2 } },
  { id: 10, type: 'POSITIF', isCourtOnly: true, desc: '+20 Pemahaman 2 Matkul', delta: { understanding: 40 } },
  { id: 11, type: 'POSITIF', isCourtOnly: true, desc: '+10 Pemahaman 4 Matkul', delta: { understanding: 40 } },
  // NETRAL (12-20)
  { id: 12, type: 'NETRAL', isCourtOnly: false, desc: '-10 Pemahaman, +2 Energi', delta: { understanding: -10, energy: 2 } },
  { id: 13, type: 'NETRAL', isCourtOnly: false, desc: '-5 Energi, +6 Joy', delta: { energy: -5, joy: 6 } },
  { id: 14, type: 'NETRAL', isCourtOnly: false, desc: '+5 Pemahaman 2 Matkul, -10 Pemahaman 1 Matkul', delta: { understanding: 0 } },
  { id: 15, type: 'NETRAL', isCourtOnly: false, desc: '+2 Energi, +2 Joy, +4 Stres', delta: { energy: 2, joy: 2, stress: 4 } },
  { id: 16, type: 'NETRAL', isCourtOnly: false, desc: '+4 Stres', delta: { stress: 4 } },
  { id: 17, type: 'NETRAL', isCourtOnly: true, desc: '+5 Energi, -5 Pemahaman', delta: { energy: 5, understanding: -5 } },
  { id: 18, type: 'NETRAL', isCourtOnly: true, desc: '+2 Stres, -2 Pemahaman, +3 Joy', delta: { stress: 2, understanding: -2, joy: 3 } },
  { id: 19, type: 'NETRAL', isCourtOnly: true, desc: '+12 Pemahaman 1 Matkul, -4 Pemahaman 3 Matkul', delta: { understanding: 0 } },
  { id: 20, type: 'NETRAL', isCourtOnly: true, desc: '+20 Pemahaman 2 Matkul, -20 Pemahaman 1 Matkul', delta: { understanding: 20 } },
  // NEGATIF (21-28)
  { id: 21, type: 'NEGATIF', isCourtOnly: false, desc: '-3 Joy', delta: { joy: -3 } },
  { id: 22, type: 'NEGATIF', isCourtOnly: false, desc: '+4 Stres', delta: { stress: 4 } },
  { id: 23, type: 'NEGATIF', isCourtOnly: false, desc: '-6 Energi', delta: { energy: -6 } },
  { id: 24, type: 'NEGATIF', isCourtOnly: false, desc: '-8 Pemahaman', delta: { understanding: -8 } },
  { id: 25, type: 'NEGATIF', isCourtOnly: false, desc: '-10 Pemahaman Matkul Pinned', delta: { understanding: -10 } },
  { id: 26, type: 'NEGATIF', isCourtOnly: true, desc: 'Reset 1 Matkul ke 0', delta: { resetMatkul: true } },
  { id: 27, type: 'NEGATIF', isCourtOnly: true, desc: '-10 Pemahaman 4 Matkul', delta: { understanding: -40 } },
  { id: 28, type: 'NEGATIF', isCourtOnly: true, desc: '-3 Pemahaman Seluruh Matkul Aktif', delta: { understanding: -12 } },
] as const

export const rollDevilEffect = (isCourt: boolean, rng: () => number) => {
  const eligible = DEVIL_EFFECTS_SPEC.filter((e) => isCourt || !e.isCourtOnly)
  const idx = Math.floor(rng() * eligible.length)
  return eligible[idx]
}

// ============================================================================
// CHR-10 Rasheed (Autonomous Sub-Agent AI & Sudoku 6x6)
// ============================================================================
export const validateRasheedSlotAssignment = (
  slot: 1 | 2,
  isAiTagged: boolean
): { allowed: boolean; reason?: string } => {
  if (slot === 1) return { allowed: true } // Manual accepts all
  if (slot === 2) {
    if (!isAiTagged) {
      return { allowed: false, reason: 'Slot 2 Autonomous AI hanya menerima tugas berlabel [AI]' }
    }
    return { allowed: true }
  }
  return { allowed: false, reason: 'Rasheed hanya memiliki 2 slot pengerjaan' }
}

export const calcAiAutonomousProgress = (rng: () => number): number => {
  return 8 + Math.floor(rng() * 8) // +8 s.d. +15 progres
}

export const calcAiSplashProgress = (parentTarget: number, rng: () => number): number => {
  const ratio = 0.10 + rng() * 0.05 // +10% s.d. +15%
  return Math.round(parentTarget * ratio)
}

export const isRasheedEventImmune = (eventId: string): boolean => {
  return eventId === 'EVT_01' || eventId === 'EVT_04'
}

export const evalAiDegradation = (
  currentDriftRisk: number,
  rng: () => number
): {
  newDriftRisk: number
  outcome: 'NORMAL' | 'HALLUCINATION' | 'OUT_OF_CONTEXT' | 'CATASTROPHIC_CRASH'
  progressDelta: number
  stressDelta: number
} => {
  const newDriftRisk = currentDriftRisk + 5
  const roll = rng()
  if (roll < 0.05) {
    return { newDriftRisk, outcome: 'CATASTROPHIC_CRASH', progressDelta: 0, stressDelta: 0 }
  }
  if (roll < 0.20) {
    return { newDriftRisk, outcome: 'HALLUCINATION', progressDelta: -10, stressDelta: 1 }
  }
  if (roll < 0.30) {
    return { newDriftRisk, outcome: 'OUT_OF_CONTEXT', progressDelta: 0, stressDelta: 0 }
  }
  return { newDriftRisk, outcome: 'NORMAL', progressDelta: 0, stressDelta: 0 }
}

export const generateSudoku6x6 = (rng: () => number): { puzzle: number[][]; solution: number[][] } => {
  // Solvable procedural 6x6 generator with 3x2 subgrids
  const baseSolution = [
    [1, 2, 3, 4, 5, 6],
    [4, 5, 6, 1, 2, 3],
    [2, 3, 1, 5, 6, 4],
    [5, 6, 4, 2, 3, 1],
    [3, 1, 2, 6, 4, 5],
    [6, 4, 5, 3, 1, 2],
  ]

  // Clone solution
  const solution = baseSolution.map((r) => [...r])
  const puzzle = solution.map((r) => [...r])

  // Randomly punch out cells (create puzzle)
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if (rng() < 0.45) {
        puzzle[r][c] = 0
      }
    }
  }

  return { puzzle, solution }
}

export const validateSudoku6x6 = (grid: number[][]): boolean => {
  if (grid.length !== 6) return false

  // Check rows
  for (let r = 0; r < 6; r++) {
    const row = grid[r]
    if (row.length !== 6) return false
    const seen = new Set<number>()
    for (const val of row) {
      if (val < 1 || val > 6 || seen.has(val)) return false
      seen.add(val)
    }
  }

  // Check columns
  for (let c = 0; c < 6; c++) {
    const seen = new Set<number>()
    for (let r = 0; r < 6; r++) {
      const val = grid[r][c]
      if (val < 1 || val > 6 || seen.has(val)) return false
      seen.add(val)
    }
  }

  // Check 3x2 subgrids (3 columns wide, 2 rows tall)
  for (let blockR = 0; blockR < 3; blockR++) {
    for (let blockC = 0; blockC < 2; blockC++) {
      const seen = new Set<number>()
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const val = grid[blockR * 2 + r][blockC * 3 + c]
          if (val < 1 || val > 6 || seen.has(val)) return false
          seen.add(val)
        }
      }
    }
  }

  return true
}

export const applyDebuggerHint = (
  puzzle: number[][],
  solution: number[][],
  hintsUsed: number
): { puzzle: number[][]; hintsUsed: number; success: boolean } => {
  if (hintsUsed >= 3) {
    return { puzzle, hintsUsed, success: false }
  }

  // Find empty cells
  const emptyCoords: [number, number][] = []
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if (puzzle[r][c] === 0) emptyCoords.push([r, c])
    }
  }

  if (emptyCoords.length === 0) {
    return { puzzle, hintsUsed, success: false }
  }

  const [targetR, targetC] = emptyCoords[0]
  const nextPuzzle = puzzle.map((r) => [...r])
  nextPuzzle[targetR][targetC] = solution[targetR][targetC]

  return { puzzle: nextPuzzle, hintsUsed: hintsUsed + 1, success: true }
}

// ============================================================================
// CHR-11 Nindya (Scale Lock, Prestressed Resilience, Lecturer Assistance)
// ============================================================================
export const checkScaleLockActive = (
  smallTasksStatus: { id: string; isCompleted: boolean }[]
): boolean => {
  // TSK-1101 s.d. TSK-1103
  return smallTasksStatus.some((t) => !t.isCompleted)
}

export const calcPrestressedResilience = (
  mentalBurden: number
): { progressMultiplier: number; costDiscount: number } => {
  if (mentalBurden >= 6) {
    return { progressMultiplier: 1.50, costDiscount: 1 } // +50% P, -1E
  }
  if (mentalBurden >= 4) {
    return { progressMultiplier: 1.25, costDiscount: 0 } // +25% P
  }
  return { progressMultiplier: 1.0, costDiscount: 0 }
}

export const checkDraftingFatigue = (stress: number, mentalBurden: number): boolean => {
  return stress >= 8 && mentalBurden >= 6
}

export const calcLecturerAssistanceOdds = (courseUnderstanding: number): number => {
  // min(95%, max(40%, 40% + 0.5 * Paham))
  const clampedU = Math.max(0, courseUnderstanding)
  return Math.min(0.95, 0.40 + 0.5 * (clampedU / 100))
}

export const rollLecturerAssistance = (
  courseUnderstanding: number,
  currentProgress: number,
  rng: () => number
): { acc: boolean; progressDelta: number; stressDelta: number } => {
  if (currentProgress < 70) {
    throw new Error('Asistensi dosen hanya dapat diajukan jika progres >= 70%')
  }
  const odds = calcLecturerAssistanceOdds(courseUnderstanding)
  const isAcc = rng() < odds
  if (isAcc) {
    return { acc: true, progressDelta: 0, stressDelta: 0 }
  }
  return { acc: false, progressDelta: -20, stressDelta: 2 } // -20% P, +2 S
}

export const isStudioCharretteCycle = (cycle: number): boolean => {
  return [4, 8, 12, 16].includes(cycle)
}

// ============================================================================
// CHR-12 Pia (10 Real Chemical Reactions — Invoker Trifecta)
// ============================================================================
export const REACTION_DEFINITIONS: Record<string, ChemicalReactionResult> = {
  'H+,H+,H+': {
    name: 'Piranha Solution',
    positiveEffect: '+50% Progres Pengerjaan pada seluruh kartu teknik belajar',
    negativeEffect: '+1 Stres setiap kali memainkan kartu teknik belajar',
    key: 'piranhaSolution',
  },
  'OH-,OH-,OH-': {
    name: 'Phosphate-Buffered Saline',
    positiveEffect: 'Stres tidak bisa melebihi angka 5; pemulihan istirahat +50%; +35% Pemahaman',
    negativeEffect: 'Progres dipotong -5%',
    key: 'phosphateBufferedSaline',
  },
  'Cat,Cat,Cat': {
    name: 'Ziegler-Natta Polymerization',
    positiveEffect: 'Selalu menarik 4 kartu di tangan tiap babak (Hand Size 4); +20% Progres & +35% Pemahaman; +1 Joy setiap Pagi',
    negativeEffect: 'Biaya kartu teknik pada babak Malam bertambah +1 Energi',
    key: 'zieglerNattaPolymerization',
  },
  'H+,H+,OH-': {
    name: 'Acidic Titration Curve',
    positiveEffect: '+35% Progres, +15% Pemahaman, dan diskon -1 Biaya Energi pada babak Pagi & Siang',
    negativeEffect: '-1 Joy setiap babak Malam',
    key: 'acidicTitrationCurve',
  },
  'Cat,H+,H+': {
    name: 'Fischer Esterification',
    positiveEffect: 'Surplus progres tugas tuntas menciprat +15% ke seluruh tugas di meja',
    negativeEffect: '+1 Stres saat efek splash terpicu (maks 1x per babak)',
    key: 'fischerEsterification',
  },
  'H+,OH-,OH-': {
    name: 'Alkaline Buffer Salt',
    positiveEffect: 'Biaya Energi kartu teknik tidak pernah melebihi 1 Energi (cap 1 E)',
    negativeEffect: 'Poin pemahaman maksimal tertahan dan dikunci di angka 70 per matkul selama Chapter aktif',
    key: 'alkalineBufferSalt',
  },
  'Cat,OH-,OH-': {
    name: 'Hydroxide Flocculation',
    positiveEffect: 'Aksi istirahat memulihkan stat 2x lipat (+100%) dan mereduksi -3 Stres',
    negativeEffect: 'Opsi kartu di tangan dibatasi hanya 2 kartu pada babak Pagi',
    key: 'hydroxideFlocculation',
  },
  'Cat,Cat,H+': {
    name: 'Grignard Reagent Synthesis',
    positiveEffect: 'Setiap tugas tuntas memberi +1 Cari Ide permanen & +20 Pemahaman; +15% Progres & +15% Pemahaman',
    negativeEffect: 'Jika ada deadline <= 4 babak, Joy dibatasi maksimal 4',
    key: 'grignardReagentSynthesis',
  },
  'Cat,Cat,OH-': {
    name: 'Fractional Crystallization',
    positiveEffect: 'Setiap Pemahaman naik, otomatis menambah +7 Progres gratis ke tugas terkait',
    negativeEffect: 'Tidak dapat memainkan kartu teknik pada babak Malam',
    key: 'fractionalCrystallization',
  },
  'Cat,H+,OH-': {
    name: "Le Chatelier's Dynamic Equilibrium",
    positiveEffect: '+15% Progres, +15% Pemahaman, dan +1 Cadangan Energi tiap Pagi',
    negativeEffect: 'Jika Stres menyentuh angka 8, seluruh buff padam sementara hingga Stres turun < 8',
    key: 'leChatelierEquilibrium',
  },
}

export const resolveChemicalReaction = (
  reagents: [ReagentType, ReagentType, ReagentType]
): ChemicalReactionResult => {
  const sortedKey = [...reagents].sort().join(',')
  const match = REACTION_DEFINITIONS[sortedKey]
  if (!match) {
    throw new Error(`Kombinasi reagen tidak valid: ${sortedKey}`)
  }
  return match
}

export const checkLeChatelierExtinction = (stress: number): boolean => {
  return stress >= 8
}

// ============================================================================
// Training Session Gating
// ============================================================================
export const checkTrainingSessionLock = (
  characterId: string,
  isTrainingActive: boolean
): { isLocked: boolean; reason?: string } => {
  const expertIds = ['CHR-07', 'CHR-08', 'CHR-09', 'CHR-10', 'CHR-11', 'CHR-12']
  if (isTrainingActive && expertIds.includes(characterId)) {
    return {
      isLocked: true,
      reason: 'Karakter Mahir (CHR-07 s.d. CHR-12) dikunci selama sesi pelatihan intervensi psikologis.',
    }
  }
  return { isLocked: false }
}

// ============================================================================
// Headless 16-Cycle Simulation Harness
// ============================================================================
export type SimulatedRunReport = {
  characterId: string
  seed: number
  cyclesCompleted: number
  isGraduated: boolean
  finalGpa: number
  totalProgress: number
  totalStressPeak: number
  overwhelmedTriggered: boolean
  codeBlueTriggered: boolean
  theCourtCount: number
  sudokuDebugCount: number
  charretteCount: number
  reactionsCrafted: number
}

export const simulateSemesterRun = (
  characterId: string,
  seed: number
): SimulatedRunReport => {
  const rng = createRng(seed)
  let energy = characterId === 'CHR-08' || characterId === 'CHR-12' ? 10 : 8
  let joy = 5
  let stress = 2
  let reserve = 0
  let burden = 0
  let critical = 0
  let devilStacks = 0
  let totalProgress = 0
  let totalStressPeak = 0
  let overwhelmedTriggered = false
  let codeBlueTriggered = false
  let theCourtCount = 0
  let sudokuDebugCount = 0
  let charretteCount = 0
  let reactionsCrafted = 0

  for (let cycle = 1; cycle <= 16; cycle++) {
    // Chapter transition check
    if ([1, 5, 9, 13].includes(cycle) && characterId === 'CHR-12') {
      reactionsCrafted++
    }

    if (characterId === 'CHR-11' && isStudioCharretteCycle(cycle)) {
      charretteCount++
    }

    // 4 Phases per cycle
    for (let phaseIdx = 0; phaseIdx < 4; phaseIdx++) {
      const phase = ['Pagi', 'Siang', 'Sore', 'Malam'][phaseIdx]

      // Bhumi Adapt chance (1x per cycle in Morning)
      if (characterId === 'CHR-07' && phase === 'Pagi' && stress > 0 && !overwhelmedTriggered) {
        const adapt = rollAdaptGacha(stress, rng)
        stress = adapt.finalStress
        const energyResult = calcEnergyReserveAddition(energy, adapt.energyGained, reserve)
        energy = energyResult.energy
        reserve = energyResult.reserve
        joy = Math.min(10, joy + adapt.joyGained)
        burden += adapt.burdenAdded

        if (checkOverwhelmedTrigger(burden, rng)) {
          overwhelmedTriggered = true
          burden = 0
          reserve = 0
        }
      }

      // Action resolution
      if (energy >= 2) {
        energy -= 2
        totalProgress += 10
        stress = Math.min(10, stress + 1)
      } else {
        // Rest
        energy = Math.min(10, energy + 4)
        stress = Math.max(0, stress - 2)
      }

      // Check critical stack for Mahika
      if (characterId === 'CHR-08' && stress === 10) {
        critical++
        if (checkCodeBlueTrigger(critical)) {
          codeBlueTriggered = true
        }
      }

      // Check The Court for Rendra in Malam
      if (characterId === 'CHR-09' && phase === 'Malam') {
        devilStacks++
        if (checkTheCourtTrigger(devilStacks, cycle, phase, false, rng)) {
          theCourtCount++
          devilStacks = 0
        }
      }

      totalStressPeak = Math.max(totalStressPeak, stress)
    }
  }

  const gpa = Math.min(4.0, Number((2.5 + (totalProgress / 640) * 1.5).toFixed(2)))

  return {
    characterId,
    seed,
    cyclesCompleted: 16,
    isGraduated: gpa >= 2.0,
    finalGpa: gpa,
    totalProgress,
    totalStressPeak,
    overwhelmedTriggered,
    codeBlueTriggered,
    theCourtCount,
    sudokuDebugCount,
    charretteCount,
    reactionsCrafted,
  }
}
