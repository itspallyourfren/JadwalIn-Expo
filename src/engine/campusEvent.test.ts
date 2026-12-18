// src/engine/campusEvent.test.ts - Unit tests for Campus Event Engine v2.0
import { describe, expect, it } from 'vitest'
import {
  applyEventRestModifiers,
  applyEventTechniqueModifiers,
  EVENT_CONDITION_DISPLAY,
  EVENT_CONDITION_MODIFIERS,
  getCampusEventData,
  getCampusEventFeedback,
  isChapterEligible,
  isPhaseEligible,
  parseSpecialStatus,
  resolveEventTargetTask,
  rollCampusEvent,
} from './campusEvent'
import { resolveConditionMeta } from '../components/ConditionTray'
import eventJson from '../data/event_kampus.json'
import type { CampusEventData, EventTargetScope, Phase, TaskRunState } from '../data/types'
import { useGameStore } from '../store/useGameStore'

describe('Campus Event Engine v2.0', () => {
  it('Uji Parsing Data: All 20 events have clean numeric values and valid types', () => {
    const events = eventJson as CampusEventData[]
    expect(events.length).toBe(20)

    const expectedScopes: EventTargetScope[] = [
      'Acak (Semua Tugas Aktif)',
      'Khusus Tugas Kecil',
      'Khusus Tugas Sedang',
      'Khusus Tugas Besar',
      'Khusus Tugas Kecil & Sedang',
      'Khusus Tugas Besar & Sedang',
      'Khusus Tugas Besar & Tugas Akhir',
      'Eksklusif Skripsi / TA',
      'Tidak Ada',
    ]

    events.forEach((evt) => {
      expect(evt.id).toMatch(/^EVT_\d{2}$/)
      expect(typeof evt.title).toBe('string')
      expect(typeof evt.narrative).toBe('string')
      expect(typeof evt.waktuPemicu).toBe('string')
      expect(typeof evt.chapter).toBe('string')

      for (const choice of [evt.choiceA, evt.choiceB]) {
        expect(typeof choice.label).toBe('string')
        expect(typeof choice.energy).toBe('number')
        expect(Number.isNaN(choice.energy)).toBe(false)
        expect(typeof choice.joy).toBe('number')
        expect(Number.isNaN(choice.joy)).toBe(false)
        expect(typeof choice.stress).toBe('number')
        expect(Number.isNaN(choice.stress)).toBe(false)
        expect(typeof choice.understanding).toBe('number')
        expect(Number.isNaN(choice.understanding)).toBe(false)
        expect(typeof choice.progress).toBe('number')
        expect(Number.isNaN(choice.progress)).toBe(false)

        expect(expectedScopes).toContain(choice.targetScope)
        expect(typeof choice.specialStatus).toBe('string')
      }
    })
  })

  it('Uji Peluang Chapter: Uses Mekanik_Game I37:K42 rates [0.05, 0.07, 0.09, 0.11]', () => {
    // Chapter 1 (Cycle 1-4): rate = 0.05
    // 0.04 < 0.05 -> roll succeeds
    const rngSuccessCh1 = () => 0.04
    expect(rollCampusEvent(1, 'Bebas' as Phase, rngSuccessCh1)).not.toBeNull()
    // 0.05 >= 0.05 -> roll fails
    const rngFailCh1 = () => 0.05
    expect(rollCampusEvent(1, 'Bebas' as Phase, rngFailCh1)).toBeNull()

    // Chapter 2 (Cycle 5-8): rate = 0.07
    // 0.06 < 0.07 -> succeeds
    const rngSuccessCh2 = () => 0.06
    expect(rollCampusEvent(5, 'Bebas' as Phase, rngSuccessCh2)).not.toBeNull()
    // 0.07 >= 0.07 -> fails
    const rngFailCh2 = () => 0.07
    expect(rollCampusEvent(5, 'Bebas' as Phase, rngFailCh2)).toBeNull()

    // Chapter 3 (Cycle 9-12): rate = 0.09
    // 0.08 < 0.09 -> succeeds
    const rngSuccessCh3 = () => 0.08
    expect(rollCampusEvent(9, 'Bebas' as Phase, rngSuccessCh3)).not.toBeNull()
    // 0.09 >= 0.09 -> fails
    const rngFailCh3 = () => 0.09
    expect(rollCampusEvent(9, 'Bebas' as Phase, rngFailCh3)).toBeNull()

    // Chapter 4 (Cycle 13-16): rate = 0.11
    // 0.10 < 0.11 -> succeeds
    const rngSuccessCh4 = () => 0.10
    expect(rollCampusEvent(13, 'Bebas' as Phase, rngSuccessCh4)).not.toBeNull()
    // 0.11 >= 0.11 -> fails
    const rngFailCh4 = () => 0.11
    expect(rollCampusEvent(13, 'Bebas' as Phase, rngFailCh4)).toBeNull()
  })

  it('Uji Filter Waktu Pemicu: isPhaseEligible matches appropriate phases', () => {
    expect(isPhaseEligible('Bebas', 'Pagi')).toBe(true)
    expect(isPhaseEligible('Bebas', 'Malam')).toBe(true)

    expect(isPhaseEligible('Malam', 'Malam')).toBe(true)
    expect(isPhaseEligible('Malam', 'Pagi')).toBe(false)
    expect(isPhaseEligible('Malam', 'Siang')).toBe(false)

    expect(isPhaseEligible('Siang / Sore', 'Siang')).toBe(true)
    expect(isPhaseEligible('Siang / Sore', 'Sore')).toBe(true)
    expect(isPhaseEligible('Siang / Sore', 'Pagi')).toBe(false)
    expect(isPhaseEligible('Siang / Sore', 'Malam')).toBe(false)

    expect(isPhaseEligible('Sore, Malam', 'Sore')).toBe(true)
    expect(isPhaseEligible('Sore, Malam', 'Malam')).toBe(true)
    expect(isPhaseEligible('Sore, Malam', 'Pagi')).toBe(false)

    expect(isPhaseEligible('Pagi, Malam', 'Pagi')).toBe(true)
    expect(isPhaseEligible('Pagi, Malam', 'Malam')).toBe(true)
    expect(isPhaseEligible('Pagi, Malam', 'Siang')).toBe(false)
  })

  it('Uji Filter Chapter: isChapterEligible matches chapter intervals', () => {
    // "Chapter 1 - 4"
    expect(isChapterEligible('Chapter 1 - 4', 1)).toBe(true)
    expect(isChapterEligible('Chapter 1 - 4', 4)).toBe(true)

    // "Chapter 2 - 3"
    expect(isChapterEligible('Chapter 2 - 3', 1)).toBe(false)
    expect(isChapterEligible('Chapter 2 - 3', 2)).toBe(true)
    expect(isChapterEligible('Chapter 2 - 3', 3)).toBe(true)
    expect(isChapterEligible('Chapter 2 - 3', 4)).toBe(false)

    // "Chapter 4"
    expect(isChapterEligible('Chapter 4', 1)).toBe(false)
    expect(isChapterEligible('Chapter 4', 2)).toBe(false)
    expect(isChapterEligible('Chapter 4', 3)).toBe(false)
    expect(isChapterEligible('Chapter 4', 4)).toBe(true)
  })

  it('rollCampusEvent filters eligible events by both chapter and phase', () => {
    // In Chapter 4 (Cycle 14), phase Malam, with rng forced to pass:
    let call = 0
    const mockRng = () => {
      call++
      return call === 1 ? 0.01 : 0.0 // pass chance, pick first eligible
    }
    const rolledId = rollCampusEvent(14, 'Malam', mockRng)
    expect(rolledId).toBeDefined()
    const evt = getCampusEventData(rolledId!)
    expect(evt).toBeDefined()
    expect(isChapterEligible(evt!.chapter, 4)).toBe(true)
    expect(isPhaseEligible(evt!.waktuPemicu, 'Malam')).toBe(true)
  })

  describe('resolveEventTargetTask', () => {
    const mockTasks: TaskRunState[] = [
      {
        id: 'TSK-0101',
        characterId: 'CHR-01',
        course: 'Matkul A',
        name: 'Tugas Kecil 1',
        scale: 'Kecil',
        targetUnderstanding: 20,
        targetProgress: 35,
        progress: 10,
        lifespanBabak: 12,
        remainingBabak: 12,
        status: 'ACTIVE',
        spawnRange: { minCycle: 1, maxCycle: 4 },
        probability: 'Pasti',
      },
      {
        id: 'TSK-0102',
        characterId: 'CHR-01',
        course: 'Matkul B',
        name: 'Tugas Sedang 1',
        scale: 'Sedang',
        targetUnderstanding: 35,
        targetProgress: 60,
        progress: 20,
        lifespanBabak: 16,
        remainingBabak: 16,
        status: 'ACTIVE',
        spawnRange: { minCycle: 3, maxCycle: 7 },
        probability: 'Pasti',
      },
      {
        id: 'TSK-0105',
        characterId: 'CHR-01',
        course: 'Matkul C',
        name: 'Tugas Besar 1',
        scale: 'Besar',
        targetUnderstanding: 70,
        targetProgress: 90,
        progress: 30,
        lifespanBabak: 24,
        remainingBabak: 24,
        status: 'ACTIVE',
        spawnRange: { minCycle: 5, maxCycle: 10 },
        probability: 'Pasti',
      },
      {
        id: 'TSK-0119',
        characterId: 'CHR-01',
        course: 'Matkul D',
        name: 'Tugas Akhir',
        scale: 'Tugas Akhir',
        targetUnderstanding: 100,
        targetProgress: 100,
        progress: 40,
        lifespanBabak: 64,
        remainingBabak: 64,
        status: 'ACTIVE',
        spawnRange: { minCycle: 8, maxCycle: 9 },
        probability: 'Pool TA (Pasti)',
      },
    ]

    it('returns null if scope is Tidak Ada or missing', () => {
      expect(resolveEventTargetTask(mockTasks, null, 'Tidak Ada')).toBeNull()
      expect(resolveEventTargetTask(mockTasks, null, undefined)).toBeNull()
    })

    it('targets scale specific tasks accurately', () => {
      expect(resolveEventTargetTask(mockTasks, null, 'Khusus Tugas Besar')?.scale).toBe('Besar')
      expect(resolveEventTargetTask(mockTasks, null, 'Khusus Tugas Sedang')?.scale).toBe('Sedang')
      expect(resolveEventTargetTask(mockTasks, null, 'Khusus Tugas Kecil')?.scale).toBe('Kecil')
      expect(resolveEventTargetTask(mockTasks, null, 'Eksklusif Skripsi / TA')?.scale).toBe('Tugas Akhir')
    })

    it('prefers selectedTaskId if matching scope', () => {
      expect(resolveEventTargetTask(mockTasks, 'TSK-0105', 'Khusus Tugas Besar')?.id).toBe('TSK-0105')
      expect(resolveEventTargetTask(mockTasks, 'TSK-0101', 'Khusus Tugas Besar')?.id).toBe('TSK-0105')
    })

    it('handles dual-scale scopes', () => {
      const besarSedang = resolveEventTargetTask(mockTasks, null, 'Khusus Tugas Besar & Sedang')
      expect(['Besar', 'Sedang']).toContain(besarSedang?.scale)

      const kecilSedang = resolveEventTargetTask(mockTasks, null, 'Khusus Tugas Kecil & Sedang')
      expect(['Kecil', 'Sedang']).toContain(kecilSedang?.scale)

      const besarTa = resolveEventTargetTask(mockTasks, null, 'Khusus Tugas Besar & Tugas Akhir')
      expect(['Besar', 'Tugas Akhir']).toContain(besarTa?.scale)
    })

    it('handles Acak (Semua Tugas Aktif)', () => {
      expect(resolveEventTargetTask(mockTasks, 'TSK-0102', 'Acak (Semua Tugas Aktif)')?.id).toBe('TSK-0102')
      expect(resolveEventTargetTask(mockTasks, null, 'Acak (Semua Tugas Aktif)')?.id).toBe('TSK-0101')
    })
  })

  describe('parseSpecialStatus', () => {
    it('returns null for empty or Tidak Ada', () => {
      expect(parseSpecialStatus('Tidak Ada')).toBeNull()
      expect(parseSpecialStatus(undefined)).toBeNull()
    })

    it('parses babak duration correctly', () => {
      const res = parseSpecialStatus('DEBUFF "Pemahaman Dangkal" (2 Babak): -2 Poin')
      expect(res).toEqual({
        key: 'evt_pemahaman_dangkal',
        name: 'Pemahaman Dangkal',
        durationTurns: 2,
      })
    })

    it('parses hari duration correctly (1 Hari = 4 Babak)', () => {
      const res = parseSpecialStatus('BUFF "Recharge Sosial" (1 Hari): Kenaikan stres berkurang')
      expect(res).toEqual({
        key: 'evt_recharge_sosial',
        name: 'Recharge Sosial',
        durationTurns: 4,
      })

      const res3 = parseSpecialStatus('BUFF "Referensi Lengkap" (3 Hari): Bonus pemahaman')
      expect(res3).toEqual({
        key: 'evt_referensi_lengkap',
        name: 'Referensi Lengkap',
        durationTurns: 12,
      })
    })

    it('parses Hingga Akhir Chapter dynamically based on currentCycle', () => {
      // Chapter 3, Cycle 10: cycleInChapter = ((10-1)%4)+1 = 2 -> remaining 3 cycles = 12 babak
      const res = parseSpecialStatus('BUFF "Pengalaman Industri" (Hingga Akhir Chapter): Wawasan', 10)
      expect(res?.key).toBe('evt_pengalaman_industri')
      expect(res?.durationTurns).toBe(12)
    })
  })

  describe('Active evt_* Condition Modifiers & Character Rebalances', () => {
    it('applyEventTechniqueModifiers applies active evt_* buffs and debuffs to card output', () => {
      const taTask: TaskRunState = {
        id: 'TSK-0105', characterId: 'CHR-01', course: 'Skripsi', name: 'TA',
        scale: 'Tugas Akhir', targetUnderstanding: 80, targetProgress: 100, progress: 20,
        lifespanBabak: 64, remainingBabak: 30, status: 'ACTIVE',
        spawnRange: { minCycle: 1, maxCycle: 16 }, probability: 'Pasti',
      }
      const mod = applyEventTechniqueModifiers(
        [
          { key: 'evt_referensi_lengkap', name: 'Referensi Lengkap', durationTurns: 4 },
          { key: 'evt_drama_kelompok', name: 'Drama Kelompok', durationTurns: 4 },
          { key: 'evt_fokus_kelulusan', name: 'Fokus Kelulusan', durationTurns: 4 },
        ],
        'Siang',
        taTask,
        { energy: 8, joy: 5, stress: 3 },
        { progressGain: 20, extraUnderstanding: 10, energyCost: -4, nextJoy: 5, nextStress: 5 }
      )
      // evt_referensi_lengkap: +2 und; evt_fokus_kelulusan: +3 prog on TA; evt_drama_kelompok: -1 joy & +1 energy refund
      expect(mod.extraUnderstanding).toBe(12)
      expect(mod.progressGain).toBe(23)
      expect(mod.energyCost).toBe(-3)
      expect(mod.nextJoy).toBe(4)
    })

    it('applyEventRestModifiers applies active evt_* buffs and debuffs to rest recovery', () => {
      const mod = applyEventRestModifiers(
        [
          { key: 'evt_masa_pemulihan', name: 'Masa Pemulihan', durationTurns: 4 },
          { key: 'evt_uang_saku_tebal', name: 'Uang Saku Tebal', durationTurns: 4 },
        ],
        { deltaJoy: 1, deltaStress: -1 }
      )
      // evt_masa_pemulihan: +2 restJoy, -2 restStress; evt_uang_saku_tebal: +2 restJoy
      expect(mod.deltaJoy).toBe(5)
      expect(mod.deltaStress).toBe(-3)
    })

    it('Fabian (CHR-04) draws 4 cards in Pagi and reduces night deadline stress by 30%', () => {
      useGameStore.getState().initRun('CHR-04', 2026)
      const runPagi = useGameStore.getState().currentRun!
      expect(runPagi.phase).toBe('Pagi')
      expect(runPagi.hand.length).toBe(4)

      // Advance from Malam with adrenalineRush active (deadline <= 4 babak) to verify -30% stress (+3 instead of +4)
      const task = runPagi.activeTasks[0]
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          phase: 'Malam',
          stats: { energy: 5, joy: 5, stress: 2 },
          activeConditions: [{ key: 'adrenalineRush', name: 'Adrenaline Rush', durationTurns: 1 }],
          activeTasks: s.currentRun.activeTasks.map((t) =>
            t.id === task.id ? { ...t, scale: 'Besar', progress: 10, targetProgress: 100, remainingBabak: 2 } : t
          ),
        } : null,
      }))
      useGameStore.getState().advancePhase()
      const afterNight = useGameStore.getState().currentRun!
      // Base stress 2 - 1 (burden <= 5) + 3 (Fabian 30% reduction on +4 adrenalineRush) = 4 (would be 5 without Fabian passive)
      expect(afterNight.stats.stress).toBe(4)
    })

    it('Time Blocking (buff_time_blocking) and evt_masa_pemulihan report modified joy in lastRestResult and actionHistory', () => {
      useGameStore.getState().initRun('CHR-05', 2026) // Divan gets +1 joy on rest
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          phase: 'Siang',
          stats: { energy: 2, joy: 3, stress: 6 },
          activeConditions: [
            { key: 'buff_time_blocking', name: 'Time Blocking (2 Babak)', durationTurns: 2 },
            { key: 'evt_masa_pemulihan', name: 'Masa Pemulihan', durationTurns: 4 },
          ],
        } : null,
      }))
      useGameStore.getState().executeQuickRest()
      const afterRest = useGameStore.getState().currentRun!
      expect(afterRest.phase).toBe('Sore')
      expect(afterRest.stats.energy).toBeGreaterThanOrEqual(3)
      expect(afterRest.lastRestResult?.joy).toBe(afterRest.stats.joy - 3)
      expect(afterRest.actionHistory[0].deltaStats?.joy).toBe(afterRest.stats.joy - 3)
    })

    it('handles TEK_33 in Sore with stacked evt_* conditions and applies Sore recovery', () => {
      useGameStore.getState().initRun('CHR-01', 2026)
      const task = useGameStore.getState().currentRun!.activeTasks[0]
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          phase: 'Sore',
          stats: { energy: 4, joy: 5, stress: 6 },
          courseUnderstanding: { [task.course]: 2 },
          activeConditions: [
            { key: 'evt_referensi_lengkap', name: 'Referensi Lengkap', durationTurns: 4 },
            { key: 'evt_fokus_tunggal', name: 'Fokus Tunggal', durationTurns: 4 },
            { key: 'evt_solo_carry', name: 'Solo Carry', durationTurns: 3 },
          ],
        } : null,
      }))
      useGameStore.getState().executePlayCard('TEK_33', task.id)
      const afterPlay = useGameStore.getState().currentRun!
      // Sore TEK_33 gives +6 energy, +2 joy, -4 stress, understanding preserved
      expect(afterPlay.courseUnderstanding[task.course]).toBe(2)
      expect(afterPlay.stats.energy).toBe(10)
      expect(afterPlay.stats.stress).toBe(2)
      expect(afterPlay.actionHistory[0].description).toContain('+6⚡')
    })

    it('applies TEK_06 +25 base progress when task < 85% and drops to 1 at >= 85% even under evt_masa_pemulihan', () => {
      useGameStore.getState().initRun('CHR-01', 2026)
      const task = useGameStore.getState().currentRun!.activeTasks[0]
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          phase: 'Malam',
          stats: { energy: 8, joy: 5, stress: 3 },
          activeConditions: [{ key: 'evt_masa_pemulihan', name: 'Masa Pemulihan', durationTurns: 4 }],
          activeTasks: s.currentRun.activeTasks.map((t) =>
            t.id === task.id ? { ...t, progress: 170, targetProgress: 200 } : t
          ),
        } : null,
      }))
      useGameStore.getState().executePlayCard('TEK_06', task.id)
      const updated = useGameStore.getState().currentRun!.activeTasks.find((t) => t.id === task.id)!
      expect(updated.progress).toBe(171)
      const cardLog = useGameStore.getState().currentRun!.actionHistory.find((e) => e.type === 'CARD')
      expect(cardLog?.deltaProgress?.[0].delta).toBe(1)
    })
  })

  describe('getCampusEventFeedback', () => {
    it('extracts non-zero flying badges for progress, understanding, energy, joy, and stress', () => {
      const choice = {
        label: 'Gas Prompt AI!',
        text: 'Gas Prompt AI!',
        energy: -1,
        joy: 0,
        stress: 1,
        understanding: -5,
        progress: 12,
        specialStatus: 'BUFF/DEBUFF "Shortcut Master" (2 Babak): Efek shortcut.',
      }
      const run = { cycle: 3, activeConditions: [] }

      const feedback = getCampusEventFeedback(choice, run)
      expect(feedback.activeEffectName).toBe('Shortcut Master')
      expect(feedback.interludeText).toContain('Pilihan "Gas Prompt AI!" diambil')
      expect(feedback.interludeText).toContain('Efek Shortcut Master telah aktif!')

      const texts = feedback.items.map((i) => i.text)
      expect(texts).toContain('+12 Progres')
      expect(texts).toContain('-5 Pemahaman')
      expect(texts).toContain('-1 Energi')
      expect(texts).toContain('+1 Stres')
      expect(texts).toContain('✨ Efek Shortcut Master Telah Aktif!')
      expect(texts.some((t) => t.includes('Joy'))).toBe(false) // joy is 0
    })

    it('handles flow state condition by preventing stress increase and noting active effect', () => {
      const choice = {
        label: 'Ketik Manual',
        text: 'Ketik Manual',
        energy: -3,
        joy: -1,
        stress: 2,
        understanding: 8,
        progress: 3,
        specialStatus: 'Tidak Ada',
      }
      const run = { cycle: 2, activeConditions: [{ key: 'buff_flow_state', name: 'Flow State', durationTurns: 2 }] }

      const feedback = getCampusEventFeedback(choice, run)
      const texts = feedback.items.map((i) => i.text)
      expect(texts).toContain('0 Stres (Flow State)')
      expect(texts).toContain('✨ Efek Flow State Telah Aktif!')
      expect(feedback.activeEffectName).toBe('Flow State')
    })

    it('handles woop condition by capping stress gain > 1 to 1', () => {
      const choice = {
        label: 'Bantai Sampe Subuh',
        text: 'Bantai Sampe Subuh',
        energy: -4,
        joy: -2,
        stress: 4,
        understanding: 2,
        progress: 14,
        specialStatus: 'BUFF "Adrenalin Lembur" (1 Hari): bonus.',
      }
      const run = { cycle: 4, activeConditions: [{ key: 'buff_woop', name: 'W.O.O.P.', durationTurns: 3 }] }

      const feedback = getCampusEventFeedback(choice, run)
      const texts = feedback.items.map((i) => i.text)
      expect(texts).toContain('+1 Stres (Tertahan WOOP)')
      expect(texts).toContain('✨ Efek Adrenalin Lembur Telah Aktif!')
      expect(feedback.activeEffectName).toBe('Adrenalin Lembur')
    })

    it('omits effect active badge when specialStatus is Tidak Ada or absent', () => {
      const choice = {
        label: 'Tidur Cepat',
        text: 'Tidur Cepat',
        energy: 4,
        joy: 2,
        stress: -3,
        understanding: 0,
        progress: 0,
        specialStatus: 'Tidak Ada',
      }
      const run = { cycle: 1, activeConditions: [] }

      const feedback = getCampusEventFeedback(choice, run)
      expect(feedback.activeEffectName).toBeNull()
      expect(feedback.items.map((i) => i.text)).toEqual(['+4 Energi', '+2 Joy', '-3 Stres'])
      expect(feedback.interludeText).toBe('⚡ Dilema Kampus: Pilihan "Tidur Cepat" diambil!')
    })
  })

  describe('resolveConditionMeta & EVENT_CONDITION_DISPLAY completeness', () => {
    it('maps every Campus Event specialStatus and EVENT_CONDITION_MODIFIERS key to a clear non-generic Indonesian description', () => {
      for (const evtKey of Object.keys(EVENT_CONDITION_MODIFIERS)) {
        expect(EVENT_CONDITION_DISPLAY[evtKey]).toBeDefined()
        const resolved = resolveConditionMeta({ key: evtKey, name: evtKey, durationTurns: 4 })
        expect(resolved.meta.desc).not.toBe('Efek aktif pada karakter.')
        expect(resolved.meta.desc.length).toBeGreaterThan(20)
      }

      const events = eventJson as CampusEventData[]
      for (const evt of events) {
        for (const choice of [evt.choiceA, evt.choiceB]) {
          const parsed = parseSpecialStatus(choice.specialStatus, 1)
          if (parsed) {
            expect(EVENT_CONDITION_DISPLAY[parsed.key]).toBeDefined()
            const resolved = resolveConditionMeta(parsed)
            expect(resolved.meta.desc).not.toBe('Efek aktif pada karakter.')
          }
        }
      }
    })

    it('resolves all card and rest condition keys (including dynamic Habit Stacking, Seinfeld Streak, and Leitner Box) with specific descriptions', () => {
      const habit = resolveConditionMeta({ key: 'habit_stacking_count', name: 'Habit Stacking x3', durationTurns: -1 })
      expect(habit.badgeCount).toBe(3)
      expect(habit.meta.title).toContain('x3')
      expect(habit.meta.desc).toContain('+12 Progres')
      expect(habit.meta.desc).toContain('+18 Progres')

      const seinfeld = resolveConditionMeta({ key: 'seinfeld_streak', name: 'Seinfeld Streak x2', durationTurns: 2 })
      expect(seinfeld.meta.title).toContain('x2')
      expect(seinfeld.meta.desc).toContain('+14 Progres')

      const leitner = resolveConditionMeta({ key: 'leitner_box_count', name: 'Leitner Kotak 2', durationTurns: -1 })
      expect(leitner.badgeCount).toBe(2)
      expect(leitner.meta.title).toContain('Kotak 2/3')
      expect(leitner.meta.desc).toContain('Kotak 3')

      const cardAndRestKeys = [
        'theZone',
        'adrenalineRush',
        'calmNoon',
        'buff_calm_noon',
        'chronicBurnout',
        'sleepDebt',
        'taskFreeze',
        'overCapMastery',
        'in_a_mood',
        'debuff_doomscrolling',
        'debuff_late_hangout',
        'debuff_binge_watch',
        'debuff_food_coma',
        'buff_conscious',
        'buff_subconscious',
        'buff_temptation_bundling',
        'buff_135_rule',
        'buff_time_blocking',
        'buff_woop',
        'buff_premortem',
        'buff_feynman',
        'buff_leitner',
        'buff_blurting',
        'buff_interleaving',
        'buff_mind_mapping',
        'buff_side_hustle',
        'buff_eisenhower',
        'buff_ivy_lee',
        'buff_flow_state',
        'buff_deep_sleep',
        'buff_novel_reading',
        'code_blue',
        'overwhelmed',
      ]
      for (const k of cardAndRestKeys) {
        const res = resolveConditionMeta({ key: k, name: k, durationTurns: 2 })
        expect(res.meta.desc).not.toBe('Efek aktif pada karakter.')
        expect(res.meta.desc.length).toBeGreaterThan(20)
      }
    })

    it('verifies EVT_04/09/12 rebalances and EVT_13..EVT_20 new mechanics (deadline extension, conditional mastery, seeded 50/50, and conditions)', () => {
      const e04 = getCampusEventData('EVT_04')!
      expect([e04.choiceB.energy, e04.choiceB.joy]).toEqual([-1, 0])
      const e09 = getCampusEventData('EVT_09')!
      expect([e09.choiceB.stress, e09.choiceB.joy, e09.choiceB.progress]).toEqual([2, -1, 8])
      const e12 = getCampusEventData('EVT_12')!
      expect([e12.choiceB.energy, e12.choiceB.progress, e12.choiceB.stress]).toEqual([-2, 8, 1])

      // evt_disegani grants +1 Understanding per card
      const diseganiMod = applyEventTechniqueModifiers(
        [{ key: 'evt_disegani', name: 'Disegani', durationTurns: 2 }],
        'Siang',
        undefined,
        { energy: 8, joy: 5, stress: 3 },
        { progressGain: 10, extraUnderstanding: 5, energyCost: -2, nextJoy: 5, nextStress: 3 }
      )
      expect(diseganiMod.extraUnderstanding).toBe(6)

      // EVT_17 conditional bonus >= 50 understanding vs < 50 understanding
      useGameStore.getState().initRun('CHR-01', 7017)
      const e17 = getCampusEventData('EVT_17')!
      const t17 = useGameStore.getState().currentRun!.activeTasks[0]
      useGameStore.setState((s) => ({
        currentRun: s.currentRun ? {
          ...s.currentRun,
          selectedTaskId: t17.id,
          courseUnderstanding: { ...s.currentRun.courseUnderstanding, [t17.course]: 50 },
        } : null,
      }))
      useGameStore.getState().resolveCampusEvent(e17.choiceA, e17.title)
      const afterE17 = useGameStore.getState().currentRun!
      expect(afterE17.courseUnderstanding[t17.course]).toBe(50 + 8 + 3)

      // EVT_18 Choice A extends target task remainingBabak by +4
      useGameStore.getState().initRun('CHR-01', 7018)
      const e18 = getCampusEventData('EVT_18')!
      const t18 = useGameStore.getState().currentRun!.activeTasks[0]
      const prevRem = t18.remainingBabak
      useGameStore.getState().resolveCampusEvent(e18.choiceA, e18.title)
      const afterE18 = useGameStore.getState().currentRun!
      const upd18 = afterE18.activeTasks.find((t) => t.id === t18.id)!
      expect(upd18.remainingBabak).toBe(prevRem + 4)
      expect(afterE18.pendingFloatingAlerts?.some((a) => a.text.includes('+4 Babak'))).toBe(true)

      // EVT_20 Choice A resolves deterministically via seeded RNG and updates TA / stats
      useGameStore.getState().initRun('CHR-01', 7020)
      const e20 = getCampusEventData('EVT_20')!
      useGameStore.getState().resolveCampusEvent(e20.choiceA, e20.title)
      const afterE20 = useGameStore.getState().currentRun!
      expect(afterE20.pendingFloatingAlerts?.some((a) => a.text.includes('Adaptasi'))).toBe(true)
    })
  })
})


