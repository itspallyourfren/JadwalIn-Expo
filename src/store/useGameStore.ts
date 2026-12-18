// src/store/useGameStore.ts - Ironman Run State Machine & Archive Store
import { create } from 'zustand'
import { APATHY_STREAK, HAND_SIZE, PHASES } from '../data/constants'
import type {
  ActiveModalType, ActiveRunState, CampusEventChoice, CharacterId, GameStoreState, KarsaSinId,
  Phase, RestId, RunCommitmentPlan, TaskId, TechniqueId, TrainingRunBackup, TrainingSessionState,
} from '../data/types'
import { resolvePhaseHand, resolveRerollHand } from '../engine/handPipeline'
import { EXPO_ENDING_STORY_ID, EXPO_MAX_CYCLES, EXPO_SCRIPTS, EXPO_TASKS_BY_CHARACTER, EXPO_TOTAL_PHASES } from '../data/expoConfig'
import {
  buildNextExpoArrivalTask,
  createExpoRunState,
  drawFromExpoQueue,
  evaluateExpoResult,
  getExpoDraftOptions,
  nextExpoRestId,
  rerollFromExpoQueue,
  resolveExpoCharacterId,
} from '../engine/expoRun'
import { resolveDelayedEffectsForPhase, resolveChapterTransitionEffects } from '../engine/cardEffects'
import { createTechniqueChoiceState } from '../engine/techniqueChoice'
import { calcSemesterRemainingBabak, calcMentalBurden, checkBurnoutTrigger, clampStat, getChapter } from '../engine/formula'
import { clampCourseUnderstanding, isRasheedEventImmune, rollDevilEffect } from '../engine/expertMechanics'
import { getTechniqueData } from '../engine/technique'
import { createRng } from '../engine/rng'
import { resolveChapterTransitionStoryId } from '../engine/story'
import { getNextEligibleArrivalTask } from '../engine/taskSpawn'
import { processMandatoryTaskRolls, rollOptionalTaskOffer } from '../engine/tasks'
import {
  applyAcceptArrivalTask, applyCampusEventChoice, applyDropTask, applyLectureAttendance,
  applyLockGroupCharacter, applyPinTask, applySaveRunCommitmentPlan, applySelectTask,
  applySubmitClutch, applySwapPinnedSlot, applyTurnInTask, applyUnlockGroupCharacter,
  applyUnpinTask, checkForcedLectureSkip, sanitizePinsAndSelected,
} from './gameActionsHelper'
import {
  applyAcceptOptionalTask,
  applyEnterClosingPhase,
  applyFinishSemesterEarly,
  applyHomecomingSkip,
  applyRejectOptionalTask,
  applyResolveCompetitionContinue,
  syncEndgameTrigger,
} from './taskV2ActionsHelper'
import { advanceNightTransition } from './gameNight'
import { rollCampusEvent } from '../engine/campusEvent'
import {
  applyRestToRun, applyTechniqueToRun, checkLectureScheduled,
  decrementConditionsCountdown, decrementTasksCountdown, evaluatePhaseConditions,
} from './gameTurn'
import { resolveFinalRunState } from './runResolution'
import { toggleArchivePin } from '../engine/mapsReflection'
import { isSeruniTa1MissedDeadline } from '../engine/seruniMechanics'
import { applySeruniPhaseAdvance } from './seruniActionsHelper'
import {
  applySenjaHandEffectsOnDraw,
  applySenjaNostalgiaLeap,
  applySenjaPhaseAdvance,
  applySenjaPhotoCapture,
} from './senjaActionsHelper'
import { applySelectKarsaFinaleMask, handleKarsaFinalePhaseAdvance, hasKarsaPlayableCard } from './karsaActionsHelper'
import { canKarsaRest, canKarsaReroll } from '../engine/karsaMechanics'
import { finishTutorialState, startTutorialState } from './gameTutorial'
import { useSettingsStore } from './useSettingsStore'
import type { ExpertActions } from './expertActionsHelper'
import * as expert from './expertActionsHelper'
import {
  trackCardPlayAchievements,
  trackChoiceAchievements,
  trackRestAchievements,
  trackTaskTurnInAchievements,
  triggerAchievementUnlock,
} from './achievementActionsHelper'

const isFastSkipEnabled = (): boolean => {
  try {
    return useSettingsStore.getState().isStoryEnabled === false
  } catch {
    return false
  }
}

export type GameActions = {
  initRun: (characterId: CharacterId, seed?: number) => void
  drawPhaseHand: () => void
  executePlayCard: (techniqueId: TechniqueId, targetTaskId?: TaskId, handIndex?: number) => void
  resolveTechniqueChoice: (choiceOptionId: string) => void
  dismissTechniqueChoice: () => void
  executeQuickRest: () => void
  clearLastRestResult: () => void
  clearPendingFloatingAlerts: () => void
  rerollHandAction: () => void
  handleLectureAction: (attended: boolean) => void
  resolveCampusEvent: (choice: CampusEventChoice, eventTitle: string) => void
  advancePhase: (tookSleepRest?: boolean, skipPhase?: boolean, didRest?: boolean, keepSeruniScore?: boolean) => void
  submitClutchFinalProject: () => void
  turnInTask: (taskId: TaskId) => void
  dropTask: (taskId: TaskId) => void
  setSelectedTaskId: (taskId: TaskId | null) => void
  acceptArrivalTask: () => void
  pinTask: (taskId: TaskId) => boolean
  unpinTask: (taskId: TaskId) => void
  swapPinnedSlot: (indexToReplace: number, newTaskId: TaskId) => void
  setPendingPinSwapTaskId: (taskId: TaskId | null) => void
  pushModal: (modal: ActiveModalType) => void
  popModal: () => void
  resolveFinalRun: () => void
  quitToMainMenu: () => void
  abandonCurrentRun: () => void
  clearArchive: () => void
  togglePinRun: (runId: string) => 'PINNED' | 'UNPINNED' | 'LIMIT_REACHED'
  startTutorialRun: () => void
  finishTutorialRun: () => void
  quitTutorialRun: () => void
  startStoryAction: (storyId: string) => void
  dismissStoryAction: () => void
  setActiveTrainingSession: (session: TrainingSessionState | null) => void
  lockGroupCharacter: (groupCode: string, characterId: CharacterId) => void
  unlockGroupCharacterByFacilitator: (groupCode: string) => void
  saveRunCommitmentPlan: (groupCode: string, plan: RunCommitmentPlan) => void
  restoreRun1Backup: (backup: TrainingRunBackup) => void
  dismissAchievementToast: () => void
  acceptOptionalTask: () => void
  rejectOptionalTask: () => void
  resolveCompetitionContinue: (shouldContinue: boolean) => void
  finishSemesterEarly: () => void
  enterClosingPhase: () => void
  captureSenjaPhoto: () => void
  triggerSenjaNostalgia: (photoId: string) => void
  selectKarsaFinaleMask: (sin: KarsaSinId) => void
} & ExpertActions

export const useGameStore = create<GameStoreState & GameActions>()(
  (set, get) => ({
      currentRun: null,
      archive: {
        unlockedEndings: [],
        completedRuns: [],
        unlockedAchievements: [],
        achievementUnlockDates: {},
        lifetimeTechniquesUsed: [],
        lifetimeUniqueRestsUsed: [],
        lifetimeUniqueFallaciesExperienced: [],
        consecutiveTierSStreak: 0,
        consecutiveZeroAbsenceStreak: 0,
        hasEarnedLegendaryStatus: false,
      },
      activeAchievementToast: null,
      dismissAchievementToast: () => set({ activeAchievementToast: null }),
      trainingArchive: {},
      groupCharacterLocks: {},
      activeTrainingSession: null,
      trainingSessionState: { isActive: false },
      isTutorialMode: false,
      backupRun: null,

      ...expert.createExpertActions(set, get),

      initRun: (characterId) => {
        const expoRun = createExpoRunState(characterId)
        set({ currentRun: expoRun, isTutorialMode: false })
      },

      drawPhaseHand: () => {
        const run = get().currentRun
        if (!run) return

        if (run.isExpoMode) {
          const need = Math.max(0, HAND_SIZE - run.hand.filter((id) => !id.startsWith('FAL_')).length)
          if (need <= 0) {
            set({ currentRun: { ...run, gameState: run.pendingEventId ? 'STATE_CAMPUS_EVENT' : 'STATE_ACTION_SELECT' } })
            return
          }
          const { drawn, nextCursor } = drawFromExpoQueue(run.characterId, run.expoDrawCursor ?? 0, need, run.hand)
          set({
            currentRun: {
              ...run,
              hand: [...run.hand, ...drawn],
              expoDrawCursor: nextCursor,
              gameState: run.pendingEventId ? 'STATE_CAMPUS_EVENT' : 'STATE_ACTION_SELECT',
              decisionStartedAt: Date.now(),
            },
          })
          return
        }

        const phaseIdx = PHASES.indexOf(run.phase)
        const rng = createRng(run.seed + run.cycle * 100 + phaseIdx * 19 + run.hand.length * 7 + run.discardPile.length)
        const phaseHandRes = resolvePhaseHand(run, get().isTutorialMode, rng)

        // Emit float alerts for cards entering/returning to hand/deck this draw
        const entryAlerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
        const prevDeferredIds = new Set((run.deferredReturnCards ?? []).map((d) => d.techniqueId))
        const nextDeferredIds = new Set((phaseHandRes.run.deferredReturnCards ?? []).map((d) => d.techniqueId))
        for (const returnedId of prevDeferredIds) {
          if (!nextDeferredIds.has(returnedId)) {
            const cName = getTechniqueData(returnedId)?.name ?? returnedId
            entryAlerts.push({ text: `âœ¨ Kartu Kembali ke Dek: ${cName}`, type: 'gain' })
          }
        }
        if (run.characterId === 'CHR-07' && phaseHandRes.run.hand.includes('TEK_36') && !run.hand.includes('TEK_36')) {
          entryAlerts.push({ text: 'ðŸŒ¿ Kartu Masuk Tangan: Adapt', type: 'info' })
        }

        const baseDrawRun =
          entryAlerts.length > 0
            ? {
                ...phaseHandRes.run,
                pendingFloatingAlerts: [...(phaseHandRes.run.pendingFloatingAlerts ?? []), ...entryAlerts],
              }
            : phaseHandRes.run

        const nextRunState =
          baseDrawRun.characterId === 'CHR-14'
            ? applySenjaHandEffectsOnDraw(
                baseDrawRun,
                baseDrawRun.hand,
                phaseHandRes.senjaDrawnNegativeThought ?? null,
                rng
              )
            : baseDrawRun

        let activeConditions = [...(nextRunState.activeConditions ?? [])]
        let nirmalaCycleTriggered = nextRunState.nirmalaInAMoodCycleTriggered
        if (nextRunState.characterId === 'CHR-02' && nirmalaCycleTriggered !== nextRunState.cycle && rng() < 0.15) {
          nirmalaCycleTriggered = nextRunState.cycle
          activeConditions = [
            ...activeConditions.filter((c) => c.key !== 'in_a_mood'),
            { key: 'in_a_mood', name: 'In A Mood (+15% Progres & Pemahaman)', durationTurns: 1 },
          ]
        }

        const isKarsaFinale = nextRunState.characterId === 'CHR-15' && Boolean(nextRunState.karsaIsInFinale)
        if (!isKarsaFinale) {
          const forcedLectureCheck = checkForcedLectureSkip(
            { ...nextRunState, activeConditions, nirmalaInAMoodCycleTriggered: nirmalaCycleTriggered },
            get().isTutorialMode
          )
          if (forcedLectureCheck.isForcedSkip) {
            set({ currentRun: forcedLectureCheck.nextRun })
            if (forcedLectureCheck.isGameOver) get().resolveFinalRun()
            else get().advancePhase()
            return
          }
        }

        const { isScheduled, course } = (get().isTutorialMode || isKarsaFinale)
          ? { isScheduled: false, course: undefined }
          : checkLectureScheduled(nextRunState.characterId, nextRunState.cycle, nextRunState.phase)

        const preparedRun: ActiveRunState = {
          ...nextRunState,
          activeConditions,
          malamRerollCount: phaseHandRes.malamRerollCount,
          devilDisguise: phaseHandRes.disguise,
          nirmalaInAMoodCycleTriggered: nirmalaCycleTriggered,
          lectureActive: isScheduled,
          scheduledLectureCourse: isScheduled ? (course ?? null) : null,
          decisionStartedAt: Date.now(),
          gameState:
            run.gameState === 'STATE_CHAPTER_TRANSITION' || run.gameState === 'STATE_SEMESTER_INIT'
              ? run.gameState
              : run.pendingEventId
              ? 'STATE_CAMPUS_EVENT'
              : run.endgamePhase?.isActive && run.endgamePhase.choiceMode === 'CONTINUE'
              ? 'STATE_CLOSING_PHASE'
              : 'STATE_ACTION_SELECT',
        }

        set({ currentRun: preparedRun })
      },

      executePlayCard: (techniqueId, targetTaskId, handIndex) => {
        const run = get().currentRun
        if (!run) return
        if (techniqueId === 'TEK_36') {
          get().activateAdapt()
          return
        }
        if (techniqueId === 'TEK_37') {
          get().activateRevival()
          return
        }
        if (techniqueId === 'TEK_38') {
          if (run.isTheCourt || (run.courtCards && run.courtCards.length > 0)) {
            get().resolveCourtChoice(handIndex ?? 0)
            return
          }

          const isDisguisedSlot = run.devilDisguise && (handIndex === undefined || handIndex === null || run.devilDisguise.slotIndex === handIndex)
          if (isDisguisedSlot && !run.devilDisguise?.isRealDevil && run.devilDisguise?.originalTechniqueId) {
            const originalId = run.devilDisguise.originalTechniqueId
            const originalTek = getTechniqueData(originalId)
            const { nextRun, skipNextPhase } = applyTechniqueToRun(
              run,
              originalId,
              targetTaskId ?? run.selectedTaskId,
              true,
              { skipDevilStack: true, handIndex: handIndex ?? undefined }
            )
            const dStats = {
              energy: nextRun.stats.energy - run.stats.energy,
              joy: nextRun.stats.joy - run.stats.joy,
              stress: nextRun.stats.stress - run.stats.stress,
            }
            const origName = originalTek?.name ?? originalId
            const origDesc = nextRun.actionHistory?.[0]?.description ?? ''
            const modifiedLog = {
              ...(nextRun.actionHistory?.[0] ?? {
                id: `log_devil_${Date.now()}`, cycle: run.cycle, phase: run.phase, type: 'CARD' as const, techniqueId: 'TEK_38' as const,
              }),
              title: `The Devil: Menyamar Sebagai ${origName}`,
              description: `ðŸŽ­ Penyamaran Terbongkar!\nKartu The Devil ternyata kartu '${origName}' (Bebas Biaya Energi).\n${origDesc}`,
            }
            const updatedHistory = nextRun.actionHistory && nextRun.actionHistory.length > 0
              ? [modifiedLog, ...nextRun.actionHistory.slice(1)]
              : [modifiedLog]

            set({
              currentRun: {
                ...nextRun,
                devilDisguise: null,
                lastDevilOutcome: {
                  isTheCourt: false,
                  isDisguised: true,
                  originalTechniqueId: originalId,
                  originalTechniqueName: origName,
                  multiplier: 1,
                  deltaStats: dStats,
                  deltaProgress: nextRun.actionHistory?.[0]?.deltaProgress?.[0]?.delta,
                  deltaUnderstanding: nextRun.actionHistory?.[0]?.deltaUnderstanding?.[0]?.delta,
                },
                actionHistory: updatedHistory,
              },
            })
            get().advancePhase(false, skipNextPhase)
            return
          }

          const rng = createRng(run.seed + run.cycle * 71 + run.stats.stress * 13)
          const effect = run.devilDisguise?.devilEffect ?? rollDevilEffect(false, rng)
          let nextStats = { ...run.stats }
          let nextUnderstanding = { ...run.courseUnderstanding }
          let nextRerolls = run.rerollsLeft ?? 0
          if (effect?.delta) {
            if (effect.delta.energy) nextStats.energy = clampStat(nextStats.energy + effect.delta.energy)
            if (effect.delta.joy) nextStats.joy = clampStat(nextStats.joy + effect.delta.joy)
            if (effect.delta.stress) nextStats.stress = clampStat(nextStats.stress + effect.delta.stress)
            if (effect.delta.reroll) nextRerolls += effect.delta.reroll
            if (effect.delta.understanding) {
              const targetCourse = run.activeTasks.find((t) => run.pinnedTaskIds?.includes(t.id))?.course ?? run.activeTasks[0]?.course ?? 'Hukum Pidana'
              const curU = nextUnderstanding[targetCourse] ?? 0
              nextUnderstanding[targetCourse] = clampCourseUnderstanding(curU + effect.delta.understanding, 'CHR-09')
            }
          }

          const nextHand = [...run.hand]
          if (handIndex !== undefined && handIndex !== null && handIndex >= 0 && handIndex < nextHand.length) {
            nextHand.splice(handIndex, 1)
          } else {
            const idx = nextHand.indexOf('TEK_38')
            if (idx >= 0) nextHand.splice(idx, 1)
          }

          const nextDiscard: TechniqueId[] = [...(run.discardPile ?? []), 'TEK_38']

          const targetCourse = run.activeTasks.find((t) => run.pinnedTaskIds?.includes(t.id))?.course ?? run.activeTasks[0]?.course ?? 'Hukum Pidana'
          const logEntry = {
            id: `log_devil_${Date.now()}`,
            cycle: run.cycle,
            phase: run.phase,
            type: 'CARD' as const,
            techniqueId: 'TEK_38' as const,
            title: 'The Devil Himself: Takdir Terbuka',
            description: `ðŸ˜ˆ Efek Devil: ${effect?.desc ?? 'Takdir Terbuka'}`,
            deltaStats: {
              energy: nextStats.energy - run.stats.energy,
              joy: nextStats.joy - run.stats.joy,
              stress: nextStats.stress - run.stats.stress,
            },
            deltaUnderstanding: effect?.delta?.understanding
              ? [{ course: targetCourse, delta: effect.delta.understanding, prevUnderstanding: run.courseUnderstanding[targetCourse] ?? 0, newUnderstanding: nextUnderstanding[targetCourse] }]
              : undefined,
          }

          set({
            currentRun: {
              ...run,
              stats: nextStats,
              courseUnderstanding: nextUnderstanding,
              rerollsLeft: nextRerolls,
              hand: nextHand,
              discardPile: nextDiscard,
              devilDisguise: null,
              lastDevilOutcome: {
                isTheCourt: false,
                isDisguised: false,
                devilDesc: effect?.desc ?? 'Takdir Terbuka',
                multiplier: 1,
                deltaStats: {
                  energy: nextStats.energy - run.stats.energy,
                  joy: nextStats.joy - run.stats.joy,
                  stress: nextStats.stress - run.stats.stress,
                },
                deltaUnderstanding: effect?.delta?.understanding,
              },
              actionHistory: [logEntry, ...(run.actionHistory ?? [])],
            },
          })
          get().advancePhase()
          return
        }
        const isSenjaTitledFlat =
          run.characterId === 'CHR-14' &&
          (run.senjaRuminationTurnsLeft ?? 0) === 0 &&
          (run.senjaTitledFlatOnlyTurns ?? 0) > 0
        if (!isSenjaTitledFlat && ['TEK_47', 'TEK_48', 'TEK_49', 'TEK_55', 'TEK_57'].includes(techniqueId)) {
          const choiceState = createTechniqueChoiceState(techniqueId, run, targetTaskId ?? run.selectedTaskId, handIndex)
          const currentQueue = run.modalQueue ?? []
          set({
            currentRun: {
              ...run,
              activeTechniqueChoice: choiceState,
              modalQueue: currentQueue.includes('TECHNIQUE_CHOICE')
                ? currentQueue
                : [...currentQueue, 'TECHNIQUE_CHOICE'],
            },
          })
          return
        }
        const { nextRun, skipNextPhase } = applyTechniqueToRun(run, techniqueId, targetTaskId ?? run.selectedTaskId, false, { handIndex: handIndex ?? undefined })
        const { nextRun: achievementRun, newlyUnlocked } = trackCardPlayAchievements(nextRun, techniqueId, get().archive)

        if (techniqueId === 'TEK_59') {
          const { nextRun: skippedRun, reachedFinale } = applyHomecomingSkip(achievementRun)
          set({ currentRun: skippedRun })
          if (newlyUnlocked.length > 0) {
            triggerAchievementUnlock(newlyUnlocked, get, set)
          }
          if (reachedFinale) {
            get().resolveFinalRun()
          } else {
            get().drawPhaseHand()
          }
          return
        }

        const syncedRun = syncEndgameTrigger(achievementRun)
        set({ currentRun: syncedRun })
        if (newlyUnlocked.length > 0) {
          triggerAchievementUnlock(newlyUnlocked, get, set)
        }
        if (syncedRun.pendingEndgameChoice) {
          return
        }
        get().advancePhase(false, skipNextPhase)
      },

      resolveTechniqueChoice: (choiceOptionId: string) => {
        const run = get().currentRun
        if (!run || !run.activeTechniqueChoice) return
        const choice = run.activeTechniqueChoice
        const { nextRun, skipNextPhase } = applyTechniqueToRun(
          run,
          choice.techniqueId,
          choice.targetTaskId,
          false,
          { handIndex: choice.handIndex, choiceOptionId }
        )
        const { nextRun: achievementRun, newlyUnlocked: cardUnlocked } = trackCardPlayAchievements(nextRun, choice.techniqueId, get().archive)
        const choiceUnlocked = trackChoiceAchievements(achievementRun, get().archive, {
          practiceTestHardSuccess: achievementRun.practiceTestHardSuccess,
          judgmentAccurate: (achievementRun.judgmentOfLearningAccurateCount ?? 0) > (run.judgmentOfLearningAccurateCount ?? 0),
          ifThenFulfilled: (achievementRun.ifThenPlanFulfilledCount ?? 0) > (run.ifThenPlanFulfilledCount ?? 0),
          freewritingClearedFreeze: achievementRun.freewritingBrokeTaskFreeze,
          selfCompassionUsed: achievementRun.selfCompassionUsedAfterStall,
          deliberateRaisedLowest: achievementRun.deliberatePracticeRaisedLowestCourse,
        })
        const allUnlocked = Array.from(new Set([...cardUnlocked, ...choiceUnlocked]))
        if (allUnlocked.length > 0) {
          triggerAchievementUnlock(allUnlocked, get, set)
        }
        const nextModalQueue = (achievementRun.modalQueue ?? []).filter((m) => m !== 'TECHNIQUE_CHOICE')

        const choiceLog = achievementRun.actionHistory?.[0]
        const choiceFloatingItems: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
        if (choiceLog) {
          choiceLog.deltaProgress?.forEach((p) => {
            choiceFloatingItems.push({ text: `+${p.delta} Progres`, type: 'progress' })
          })
          choiceLog.deltaUnderstanding?.forEach((u) => {
            choiceFloatingItems.push({ text: `${u.delta > 0 ? '+' : ''}${u.delta} Pemahaman`, type: 'gain' })
          })
          const ds = choiceLog.deltaStats
          if (ds?.energy && ds.energy !== 0) {
            choiceFloatingItems.push({ text: `${ds.energy > 0 ? '+' : ''}${ds.energy} Energi`, type: ds.energy > 0 ? 'gain' : 'loss' })
          }
          if (ds?.joy && ds.joy !== 0) {
            choiceFloatingItems.push({ text: `${ds.joy > 0 ? '+' : ''}${ds.joy} Joy`, type: ds.joy > 0 ? 'gain' : 'loss' })
          }
          if (ds?.stress && ds.stress !== 0) {
            choiceFloatingItems.push({ text: `${ds.stress > 0 ? '+' : ''}${ds.stress} Stres`, type: ds.stress < 0 ? 'gain' : 'stress' })
          }
          if (choiceLog.description?.includes('Tebakan metakognisi tepat') || choiceLog.description?.includes('Tebakan Akurat')) {
            choiceFloatingItems.push({ text: 'ðŸŽ¯ Tebakan Akurat (+1 Cari Ide Lain)', type: 'gain' })
          } else if (choiceLog.description?.includes('Terlalu percaya diri') || choiceLog.description?.includes('Terlalu Percaya Diri')) {
            choiceFloatingItems.push({ text: 'âš ï¸ Tebakan Meleset (Terlalu Percaya Diri)', type: 'loss' })
          } else if (choiceLog.description?.includes('Kalibrasi meleset')) {
            choiceFloatingItems.push({ text: 'âš ï¸ Kalibrasi Meleset', type: 'info' })
          } else if (choiceLog.description?.includes('Janji komitmen') || choiceLog.description?.includes('Komitmen Diikat')) {
            choiceFloatingItems.push({ text: 'ðŸ“ Janji Komitmen Diikat', type: 'info' })
          }
        }

        set({
          currentRun: {
            ...achievementRun,
            pendingFloatingAlerts: [
              ...(achievementRun.pendingFloatingAlerts ?? []),
              ...choiceFloatingItems,
            ],
            activeTechniqueChoice: null,
            modalQueue: nextModalQueue,
          },
        })
        get().advancePhase(false, skipNextPhase)
      },

      dismissTechniqueChoice: () => {
        const run = get().currentRun
        if (!run) return
        const nextModalQueue = (run.modalQueue ?? []).filter((m) => m !== 'TECHNIQUE_CHOICE')
        set({
          currentRun: {
            ...run,
            activeTechniqueChoice: null,
            modalQueue: nextModalQueue,
          },
        })
      },

      executeQuickRest: () => {
        const run = get().currentRun
        if (!run || run.isTheCourt || (run.courtCards && run.courtCards.length > 0)) return
        const restGuard = canKarsaRest(run, run.characterId === 'CHR-15' ? hasKarsaPlayableCard(run) : true)
        if (!restGuard.allowed) {
          set({
            currentRun: {
              ...run,
              pendingFloatingAlerts: [
                ...(run.pendingFloatingAlerts ?? []),
                { text: 'ðŸ”’ Topeng Greed melarang aksi Istirahat!', type: 'loss' },
              ],
            },
          })
          return
        }
        if (run.isExpoMode) {
          const { restId, nextCursor } = nextExpoRestId(run.characterId, run.expoRestCursor ?? 0)
          const { nextRun, tookSleepRest } = applyRestToRun(run, restId)
          set({ currentRun: { ...nextRun, expoRestCursor: nextCursor } })
          get().advancePhase(tookSleepRest, false, true)
          return
        }
        const { nextRun, tookSleepRest, skipNextPhase } = applyRestToRun(run)
        const restId = (nextRun.lastRestResult?.id ?? 'IST_01') as RestId
        const { nextRun: achievementRun, newlyUnlocked } = trackRestAchievements(nextRun, restId, get().archive)
        set({ currentRun: achievementRun })
        if (newlyUnlocked.length > 0) {
          triggerAchievementUnlock(newlyUnlocked, get, set)
        }
        get().advancePhase(tookSleepRest, skipNextPhase, true)
      },

      clearLastRestResult: () => {
        const run = get().currentRun
        if (run) set({ currentRun: { ...run, lastRestResult: null, decisionStartedAt: Date.now() } })
      },

      clearPendingFloatingAlerts: () => {
        const run = get().currentRun
        if (run) set({ currentRun: { ...run, pendingFloatingAlerts: [] } })
      },

      rerollHandAction: () => {
        const run = get().currentRun
        if (!run || run.isStudioCharrette || run.rerollsLeft <= 0 || run.isTheCourt || (run.courtCards && run.courtCards.length > 0)) return
        const rerollGuard = canKarsaReroll(run, run.characterId === 'CHR-15' ? hasKarsaPlayableCard(run) : true)
        if (!rerollGuard.allowed) {
          set({
            currentRun: {
              ...run,
              pendingFloatingAlerts: [
                ...(run.pendingFloatingAlerts ?? []),
                {
                  text:
                    rerollGuard.reason === 'pride'
                      ? 'ðŸ”’ Topeng Pride melarang Cari Ide Lain!'
                      : 'ðŸ”’ Topeng Greed melarang Cari Ide Lain!',
                  type: 'loss',
                },
              ],
            },
          })
          return
        }
        if (
          run.characterId === 'CHR-14' &&
          ((run.senjaHelplessnessForcedCardIdx !== null && run.senjaHelplessnessForcedCardIdx !== undefined) ||
            (run.senjaMemorabiliaLockedHand && run.senjaMemorabiliaLockedHand.turnsLeft > 0))
        ) {
          return
        }
        if (run.isExpoMode) {
          const keepFallacies = run.hand.filter((id) => id.startsWith('FAL_'))
          const count = Math.max(1, HAND_SIZE - keepFallacies.length)
          const { hand, nextCursor } = rerollFromExpoQueue(run.characterId, run.expoRerollCursor ?? 0, count)
          set({
            currentRun: {
              ...run,
              hand: [...keepFallacies, ...hand],
              expoRerollCursor: nextCursor,
              rerollsLeft: Math.max(0, run.rerollsLeft - 1),
              pendingFloatingAlerts: [
                ...(run.pendingFloatingAlerts ?? []),
                { text: `ðŸ”„ Cari Ide Lain: ${hand.length} Kartu Baru Ditarik`, type: 'info' },
              ],
            },
          })
          return
        }
        const rng = createRng(run.seed + run.cycle * 77 + run.rerollsLeft * 13)
        const rerollRes = resolveRerollHand(run, rng)
        const drawnCount = rerollRes.run.hand.filter((id) => !run.hand.includes(id)).length || rerollRes.run.hand.length
        set({
          currentRun: {
            ...rerollRes.run,
            devilDisguise: rerollRes.disguise,
            rerollsLeft: Math.max(0, run.rerollsLeft - 1),
            malamRerollCount: rerollRes.nextMalamRerollCount,
            pendingFloatingAlerts: [
              ...(rerollRes.run.pendingFloatingAlerts ?? []),
              { text: `ðŸ”„ Cari Ide Lain: ${drawnCount} Kartu Baru Ditarik`, type: 'info' },
            ],
          },
        })
      },

      captureSenjaPhoto: () => {
        const run = get().currentRun
        if (!run || run.characterId !== 'CHR-14') return
        set({ currentRun: applySenjaPhotoCapture(run) })
      },

      triggerSenjaNostalgia: (photoId) => {
        const run = get().currentRun
        if (!run || run.characterId !== 'CHR-14') return
        const leaped = applySenjaNostalgiaLeap(run, photoId)
        set({
          currentRun: {
            ...leaped,
            gameState: 'STATE_ACTION_SELECT',
            decisionStartedAt: Date.now(),
          },
        })
      },

      selectKarsaFinaleMask: (sin) => {
        const run = get().currentRun
        if (!run || run.characterId !== 'CHR-15') return
        set({ currentRun: applySelectKarsaFinaleMask(run, sin) })
      },

      resolveCampusEvent: (choice, eventTitle) => {
        const run = get().currentRun
        if (run) set({ currentRun: applyCampusEventChoice(run, choice, eventTitle) })
      },

      handleLectureAction: (attended) => {
        const run = get().currentRun
        if (!run) return
        const keepSeruniScore = attended && run.characterId === 'CHR-13' && Boolean(run.seruniIsScoreReady)
        const { nextRun, isGameOver } = applyLectureAttendance(run, attended)
        set({ currentRun: nextRun })
        if (isGameOver) get().resolveFinalRun()
        else if (attended) get().advancePhase(false, false, false, keepSeruniScore)
      },

      advancePhase: (tookSleepRest = false, skipPhase = false, didRest = false, keepSeruniScore = false) => {
        const run = get().currentRun
        if (!run) return
        if (run.isExpoMode) {
          const curIdx = PHASES.indexOf(run.phase)
          const targetIdx = curIdx + 1
          const isNightCrossed = targetIdx >= PHASES.length
          const targetPhase = PHASES[targetIdx % PHASES.length] as Phase
          const nextCycle = run.cycle + (isNightCrossed ? 1 : 0)

          const allDone =
            run.activeTasks.length >= EXPO_TASKS_BY_CHARACTER[resolveExpoCharacterId(run.characterId)].length &&
            run.activeTasks.every((t) => t.status === 'COMPLETED')
          if (allDone || nextCycle > EXPO_MAX_CYCLES) {
            const finishedRun: ActiveRunState = {
              ...run,
              cycle: Math.min(nextCycle, EXPO_MAX_CYCLES),
              phase: run.phase,
              gameState: 'STATE_FINALE_CLIMAX',
              activeStoryId: EXPO_ENDING_STORY_ID,
              finalEndingId: 'END_02',
            }
            const summary = evaluateExpoResult(finishedRun)
            set({ currentRun: { ...finishedRun, finalScore: summary.score, finalEndingId: 'END_02' } })
            return
          }

          const elapsedPhases = (nextCycle - 1) * PHASES.length + PHASES.indexOf(targetPhase)
          const remaining = Math.max(1, EXPO_TOTAL_PHASES - elapsedPhases)
          const updatedTasks = run.activeTasks.map((t) =>
            t.status === 'ACTIVE' ? { ...t, remainingBabak: remaining } : t
          )
          const nextConditions = evaluatePhaseConditions(
            run.stats,
            targetPhase,
            updatedTasks,
            decrementConditionsCountdown(run.activeConditions, 1),
            run.courseUnderstanding,
            run.characterId
          )
          const delayed = resolveDelayedEffectsForPhase({
            ...run,
            cycle: nextCycle,
            phase: targetPhase,
            activeTasks: updatedTasks,
            activeConditions: nextConditions,
            rerollsLeft: isNightCrossed ? 2 : run.rerollsLeft,
            adaptUsedThisCycle: isNightCrossed ? false : run.adaptUsedThisCycle,
            adaptOutcome: isNightCrossed ? null : run.adaptOutcome,
            lectureActive: false,
            scheduledLectureCourse: null,
            burnoutStreak: 0,
            apathyStreak: 0,
            sleepDebtNights: 0,
          })

          // Bersihkan kartu Logical Fallacy babak sebelumnya agar tidak menyumbat selamanya di demo 2 menit
          let nextHand = delayed.run.hand.filter((id) => !id.startsWith('FAL_'))
          // Buang sisa tangan lama saat pergantian babak agar terasa segar & selalu ditarik dari fixed queue
          nextHand = []
          let nextAlerts = [...(delayed.run.pendingFloatingAlerts ?? [])]
          let pendingEventId = run.pendingEventId
          let pendingTaskArrival = run.pendingTaskArrival ?? null
          let expoSpawnedTaskCount = run.expoSpawnedTaskCount ?? run.activeTasks.length
          let expoEventTriggered = run.expoEventTriggered
          let expoFallacyTriggered = run.expoFallacyTriggered
          let expoSeenFallacyId = run.expoSeenFallacyId ?? null

          const script = EXPO_SCRIPTS[resolveExpoCharacterId(run.characterId)]

          // 1x Event kampus ringan setelah Hari 1 Siang (masuk Sore)
          if (run.cycle === 1 && run.phase === 'Siang' && !expoEventTriggered) {
            pendingEventId = script.scheduledEventId
            expoEventTriggered = true
          }

          // Tugas 2 masuk otomatis di Hari 1 Sore jika belum masuk lewat selesainya Tugas 1
          if (nextCycle === 1 && targetPhase === 'Sore' && expoSpawnedTaskCount < 2 && !pendingTaskArrival) {
            const t2 = buildNextExpoArrivalTask({ ...delayed.run, cycle: nextCycle, phase: targetPhase })
            if (t2) {
              pendingTaskArrival = t2
              expoSpawnedTaskCount = 2
            }
          }

          // Tugas 3 masuk di awal Hari 2 Pagi
          if (isNightCrossed && nextCycle === 2 && expoSpawnedTaskCount < 3 && !pendingTaskArrival) {
            const nextTask = buildNextExpoArrivalTask({ ...delayed.run, cycle: nextCycle, phase: targetPhase })
            if (nextTask) {
              pendingTaskArrival = nextTask
              expoSpawnedTaskCount = Math.min(3, expoSpawnedTaskCount + 1)
            }
          }

          // 1Ã— Logical Fallacy masuk saat Hari 1 Malam
          if (nextCycle === 1 && targetPhase === 'Malam' && !expoFallacyTriggered) {
            nextHand = [script.scheduledFallacyId]
            expoFallacyTriggered = true
            expoSeenFallacyId = script.scheduledFallacyId
            nextAlerts = [
              ...nextAlerts,
              { text: 'âš ï¸ Pikiran menjebak menyusup ke tanganmu malam ini!', type: 'stress' },
            ]
          }

          // Pemulihan ringan saat berganti hari (tidur malam) agar pemain baru tidak kehabisan energi di Hari 2
          let nextStats = { ...delayed.run.stats }
          if (isNightCrossed) {
            nextStats = {
              energy: clampStat(Math.max(nextStats.energy + 3, 6)),
              joy: clampStat(nextStats.joy + 1),
              stress: clampStat(nextStats.stress - 1),
            }
          }

          set({
            currentRun: {
              ...delayed.run,
              stats: nextStats,
              hand: nextHand,
              pendingEventId,
              pendingTaskArrival,
              expoSpawnedTaskCount,
              expoEventTriggered,
              expoFallacyTriggered,
              expoSeenFallacyId,
              pendingFloatingAlerts: nextAlerts,
              gameState: pendingEventId ? 'STATE_CAMPUS_EVENT' : 'STATE_ACTION_SELECT',
              decisionStartedAt: Date.now(),
            },
          })
          get().drawPhaseHand()
          return
        }
        if (run.characterId === 'CHR-15' && run.karsaIsInFinale) {
          const curIdxFin = PHASES.indexOf(run.phase)
          const stepFin = skipPhase ? 2 : 1
          const targetIdxFin = curIdxFin + stepFin
          const targetPhaseFin = PHASES[targetIdxFin % PHASES.length] as Phase
          const updatedConditionsFin = evaluatePhaseConditions(
            run.stats,
            targetPhaseFin,
            run.activeTasks,
            decrementConditionsCountdown(run.activeConditions, stepFin),
            run.courseUnderstanding,
            run.characterId
          )
          const delayedFin = resolveDelayedEffectsForPhase({
            ...run,
            phase: targetPhaseFin,
            activeConditions: updatedConditionsFin,
          })
          const karsaFinaleRes = handleKarsaFinalePhaseAdvance({
            prevRun: run,
            baseRunWithStatsAndTasks: delayedFin.run,
            targetPhase: targetPhaseFin,
            step: stepFin,
            isNightCrossed: targetIdxFin >= PHASES.length,
            nextCycle: run.cycle + 1,
            chapterStoryId: null,
          })
          if (karsaFinaleRes) {
            set({
              currentRun: karsaFinaleRes.karsaIsInFinale
                ? karsaFinaleRes
                : syncEndgameTrigger(karsaFinaleRes),
            })
            get().drawPhaseHand()
            return
          }
        }
        const willTriggerSleepDebt = run.phase === 'Malam' && !tookSleepRest && !didRest && ((run.sleepDebtNights ?? 0) + 1 >= 3)
        const effectiveSkipPhase = skipPhase || willTriggerSleepDebt
        const curPhaseIdx = PHASES.indexOf(run.phase)
        const step = effectiveSkipPhase ? 2 : 1
        const targetIdx = curPhaseIdx + step
        const isNightCrossed = targetIdx >= PHASES.length
        const targetPhase = PHASES[targetIdx % PHASES.length] as Phase
        const cycleAdvance = Math.floor(targetIdx / PHASES.length)
        const nextCycle = run.cycle + cycleAdvance
        const semBabak = calcSemesterRemainingBabak(nextCycle, targetPhase)
        let updatedTasks = decrementTasksCountdown(run.activeTasks, step, semBabak, nextCycle, targetPhase)
        if (isSeruniTa1MissedDeadline(run.characterId, updatedTasks, nextCycle)) {
          set({
            currentRun: {
              ...run,
              cycle: nextCycle,
              phase: targetPhase,
              activeTasks: updatedTasks,
              gameState: 'STATE_GAME_OVER',
              finalEndingId: 'END_10',
              actionHistory: [
                {
                  id: `act-ta1-fail-${Date.now()}`,
                  cycle: run.cycle,
                  phase: run.phase,
                  type: 'TASK',
                  title: 'Gagal Resital Awal (Batas Hari 12)',
                  description: 'Tugas Akhir pertama belum tuntas sebelum Hari 12 Malam berakhir.',
                  specialEffects: ['Batas wajib Chapter 3 terlewati'],
                },
                ...(run.actionHistory ?? []),
              ],
            },
          })
          get().resolveFinalRun()
          return
        }

        const seruniBaseRun = applySeruniPhaseAdvance(run, step, targetPhase, keepSeruniScore)
        let updatedConditions = evaluatePhaseConditions(
          seruniBaseRun.stats, targetPhase, updatedTasks, decrementConditionsCountdown(run.activeConditions, step), run.courseUnderstanding, run.characterId
        )

        // Check newly expired optional Perlombaan tasks -> temporary Stres +1 for 2 cycles (8 phases)
        const newlyExpiredComp = updatedTasks.filter((t) => {
          if (!t.isOptionalTask || t.optionalCategory !== 'Perlombaan' || t.status !== 'EXPIRED') return false
          const prev = run.activeTasks.find((p) => p.id === t.id)
          return prev && prev.status === 'ACTIVE'
        })
        let compFailAlerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = []
        let nextStatsFromOptFail = seruniBaseRun.stats
        if (newlyExpiredComp.length > 0) {
          nextStatsFromOptFail = { ...nextStatsFromOptFail, stress: clampStat(nextStatsFromOptFail.stress + 1) }
          updatedConditions = [
            ...updatedConditions.filter((c) => c.key !== 'competition_fail_stress'),
            { key: 'competition_fail_stress', name: 'Tekanan Pasca-Lomba (+1 Stres selama 2 Siklus)', durationTurns: 8 },
          ]
          compFailAlerts.push({ text: 'âš ï¸ Lomba Kedaluwarsa: +1 Stres (2 Siklus)', type: 'stress' })
        }

        if (willTriggerSleepDebt) {
          const sleepDebtCond = { key: 'sleepDebt', name: 'Sleep Debt (Terlambat Bangun: Skip Pagi)', durationTurns: 1 }
          const idx = updatedConditions.findIndex((c) => c.key === 'sleepDebt')
          if (idx >= 0) updatedConditions[idx] = sleepDebtCond
          else updatedConditions.push(sleepDebtCond)
        }

        // V2 Mandatory Task Window Rolls (every phase; new tasks enter drawer/arrival modal, never auto-pin to desk)
        const rollRng = createRng(run.seed + nextCycle * 43 + PHASES.indexOf(targetPhase) * 11)
        const v2Alerts: Array<{ text: string; type: 'gain' | 'loss' | 'stress' | 'progress' | 'info' }> = [...compFailAlerts]
        const extraPinnedFromGuaranteed: TaskId[] = []
        let windowArrivalTask = null as typeof run.pendingTaskArrival

        if (!get().isTutorialMode && !run.endgamePhase?.isActive && nextCycle <= 16) {
          const { newlyAppeared, guaranteedIds } = processMandatoryTaskRolls(
            updatedTasks,
            nextCycle,
            targetPhase,
            rollRng
          )
          if (newlyAppeared.length > 0) {
            const appearedMap = new Map(newlyAppeared.map((t) => [t.id, t]))
            updatedTasks = updatedTasks.map((t) => appearedMap.get(t.id) ?? t)
            for (const t of newlyAppeared) {
              if (guaranteedIds.includes(t.id)) {
                v2Alerts.push({ text: `âš ï¸ ${t.name} harus segera dikerjakan!`, type: 'stress' })
              } else {
                v2Alerts.push({ text: `ðŸ“‹ Tugas Baru Masuk: ${t.name}`, type: 'info' })
              }
              if (!windowArrivalTask && !run.pendingTaskArrival) {
                windowArrivalTask = t
              }
            }
            if (run.characterId === 'CHR-22') {
              nextStatsFromOptFail = {
                ...nextStatsFromOptFail,
                stress: clampStat(nextStatsFromOptFail.stress + newlyAppeared.length),
              }
              v2Alerts.push({ text: `ðŸ§˜ Beban Tugas Baru: +${newlyAppeared.length} Stres`, type: 'stress' })
            }
          }
        }

        const arrivalTask =
          windowArrivalTask ??
          (isNightCrossed && nextCycle <= 13
            ? getNextEligibleArrivalTask(updatedTasks, run.characterId, nextCycle)
            : null)

        const eventRng = createRng(run.seed + nextCycle * 31 + PHASES.indexOf(targetPhase) * 7)
        let rolledEvent = !get().isTutorialMode && !run.pendingEventId && nextCycle <= 16 ? rollCampusEvent(nextCycle, targetPhase, eventRng) : null
        if (rolledEvent && run.characterId === 'CHR-10' && isRasheedEventImmune(rolledEvent)) {
          rolledEvent = null
        }

        // Universal Optional Task Roll (Organisasi / Penelitian / Perlombaan)
        const optRng = createRng(run.seed + nextCycle * 53 + PHASES.indexOf(targetPhase) * 17)
        const isClosingMode = Boolean(run.endgamePhase?.isActive && run.endgamePhase.choiceMode === 'CONTINUE')
        const hasActiveMandatoryTasks = updatedTasks.some(
          (t) => (t.status === 'ACTIVE' || t.status === 'QUEUED') && !t.isOptionalTask && !t.isCourseStudyTask
        )
        const offeredOpt =
          !rolledEvent &&
          !arrivalTask &&
          !run.pendingTaskArrival &&
          !run.pendingOptionalTaskOffer &&
          !run.pendingEndgameChoice
            ? rollOptionalTaskOffer(
                nextCycle,
                run.offeredOptionalDefinitionIds ?? [],
                run.activeOptionalTasks ?? [],
                get().isTutorialMode,
                isClosingMode,
                optRng,
                undefined,
                hasActiveMandatoryTasks
              )
            : null

        if (isNightCrossed) {
          const { nextRun, isGameOver, isClimax } = advanceNightTransition(
            { ...seruniBaseRun, stats: nextStatsFromOptFail }, updatedTasks, tookSleepRest || didRest, targetPhase, willTriggerSleepDebt
          )
          const expNight = expert.applyExpertNightTransition(run, nextRun, updatedConditions)
          const expNightTasks = expNight.tasks ?? nextRun.activeTasks
          const mergedPinInput = Array.from(new Set([...(nextRun.pinnedTaskIds ?? run.pinnedTaskIds ?? []), ...extraPinnedFromGuaranteed]))
          const { pinnedTaskIds: cleanedPins, selectedTaskId: cleanedSelected, aiSlotTaskId: cleanedAiSlot } = sanitizePinsAndSelected(
            expNightTasks, mergedPinInput, nextRun.selectedTaskId ?? run.selectedTaskId, nextRun.aiSlotTaskId ?? run.aiSlotTaskId, run.characterId
          )
          const isNewChapter = getChapter(nextRun.cycle) !== getChapter(run.cycle)
          let chapterStoryId: string | null = null
          let nextGameState = nextRun.gameState

          if (!isGameOver && !isClimax && isNewChapter && nextRun.cycle <= 16 && !isFastSkipEnabled()) {
            const rng = createRng(run.seed + nextRun.cycle * 71 + nextRun.stats.stress * 17 + nextRun.stats.joy * 13 + nextRun.stats.energy * 7)
            const burden = calcMentalBurden(expNightTasks, expNight.conditions, cleanedPins)
            chapterStoryId = resolveChapterTransitionStoryId(run.characterId, getChapter(run.cycle), expNight.stats ?? nextRun.stats, burden, rng)
            nextGameState = 'STATE_CHAPTER_TRANSITION'
          }

          let nextCarpeDiem = run.carpeDiemCyclesLeft ?? 0
          let nextCarpeDiemActiveCycle = run.carpeDiemActiveCycle
          if (nextCarpeDiem > 0) {
            if (run.carpeDiemActiveCycle === run.cycle) {
              nextCarpeDiem = Math.max(0, nextCarpeDiem - 1)
              nextCarpeDiemActiveCycle = undefined
            } else {
              nextCarpeDiemActiveCycle = nextRun.cycle
            }
          }

          let nextJudgement = run.judgementCyclesLeft ?? 0
          let nextJudgementActiveCycle = run.judgementActiveCycle
          if (nextJudgement > 0) {
            if (run.judgementActiveCycle === run.cycle) {
              nextJudgement = Math.max(0, nextJudgement - 1)
              nextJudgementActiveCycle = undefined
            } else {
              nextJudgementActiveCycle = nextRun.cycle
              nextRun.stats.energy = 0
            }
          }

          let v2NightState: ActiveRunState = {
            ...nextRun,
            pinnedTaskIds: cleanedPins,
            aiSlotTaskId: cleanedAiSlot,
            selectedTaskId: cleanedSelected,
            cycle: nextRun.cycle,
            activeTasks: expNightTasks,
            courseUnderstanding: expNight.courseUnderstanding ?? nextRun.courseUnderstanding,
            stats: expNight.stats ?? nextRun.stats,
            studyActionsToday: 0,
            longTermMemoryPile: nextRun.longTermMemoryPile ?? run.longTermMemoryPile,
            pendingEffects: nextRun.pendingEffects ?? run.pendingEffects,
            deferredReturnCards: nextRun.deferredReturnCards ?? run.deferredReturnCards,
            echoStages: nextRun.echoStages ?? run.echoStages,
          }
          if (isNewChapter) {
            v2NightState = resolveChapterTransitionEffects(v2NightState).run
          }
          const delayedNight = resolveDelayedEffectsForPhase(v2NightState)
          v2NightState = delayedNight.run

          const nextModalQueueNight = offeredOpt
            ? [...(expNight.modalQueue ?? []).filter((m) => m !== 'OPTIONAL_TASK_ARRIVAL'), 'OPTIONAL_TASK_ARRIVAL' as const]
            : expNight.modalQueue

          const finalNightCandidate: ActiveRunState = {
            ...v2NightState,
            aiDriftRisk: expNight.aiDriftRisk ?? nextRun.aiDriftRisk,
            isAiCatastrophicCrash: expNight.isAiCatastrophicCrash ?? nextRun.isAiCatastrophicCrash,
            isSudokuDebugOpen: (expNight.isAiCatastrophicCrash ?? nextRun.isAiCatastrophicCrash) || (nextModalQueueNight?.includes('SUDOKU_DEBUG') ?? false),
            actionHistory: expNight.aiLogEntry ? [expNight.aiLogEntry, ...(v2NightState.actionHistory ?? [])] : v2NightState.actionHistory,
            activeConditions: expNight.conditions,
            modalQueue: nextModalQueueNight,
            energyReserve: expNight.energyReserve,
            isOverwhelmed: expNight.overwhelmed,
            overwhelmedCyclesLeft: expNight.overwhelmedCyclesLeft,
            carpeDiemCyclesLeft: nextCarpeDiem,
            carpeDiemActiveCycle: nextCarpeDiemActiveCycle,
            judgementCyclesLeft: nextJudgement,
            judgementActiveCycle: nextJudgementActiveCycle,
            isStudioCharrette: expNight.isStudioCharrette,
            isStudioHangover: expNight.isStudioHangover,
            isLeChatelierExtinguished: expNight.isLeChatelierExtinguished ?? run.isLeChatelierExtinguished,
            pendingTaskArrival: arrivalTask ?? nextRun.pendingTaskArrival,
            pendingOptionalTaskOffer: offeredOpt ?? run.pendingOptionalTaskOffer,
            pendingEventId: rolledEvent ?? nextRun.pendingEventId,
            pendingFloatingAlerts: [
              ...(v2NightState.pendingFloatingAlerts ?? []),
              ...v2Alerts,
              ...(expNight.easyAiAlert ? [expNight.easyAiAlert] : []),
            ],
            gameState: nextGameState,
            activeStoryId: chapterStoryId,
          }

          const senjaNightAdv =
            run.characterId === 'CHR-14' && !isGameOver && !isClimax
              ? applySenjaPhaseAdvance(
                  run,
                  nextRun.cycle,
                  targetPhase,
                  step,
                  finalNightCandidate.stats,
                  cleanedPins.length
                )
              : null

          const finalNightCandidateWithSenja: ActiveRunState = senjaNightAdv
            ? {
                ...finalNightCandidate,
                stats: senjaNightAdv.stats,
                senjaVisitedPhases: senjaNightAdv.resilience.nextVisitedPhases,
                senjaResilienceBonusPct: senjaNightAdv.resilience.nextResilienceBonusPct,
                senjaRuminationTurnsLeft: senjaNightAdv.ruminationTurnsLeft,
                senjaHelplessnessLockTurns: senjaNightAdv.helplessnessLockTurns,
                senjaTitledFlatOnlyTurns: senjaNightAdv.titledFlatOnlyTurns,
                senjaMemoryTaggedActive: senjaNightAdv.memoryTaggedActive,
                senjaHelplessnessRuminationPending: senjaNightAdv.helplessnessRuminationPending,
                senjaHelplessnessForcedCardIdx: senjaNightAdv.helplessnessForcedCardIdx,
                senjaClaustrumActiveThisTurn: senjaNightAdv.claustrumActiveThisTurn,
                senjaFightBackPenaltyNextTurn: senjaNightAdv.fightBackPenaltyNextTurn,
                pendingFloatingAlerts: [
                  ...(finalNightCandidate.pendingFloatingAlerts ?? []),
                  ...senjaNightAdv.alerts,
                ],
              }
            : finalNightCandidate

          const karsaFinaleEnter =
            !isGameOver && !isClimax && run.characterId === 'CHR-15'
              ? handleKarsaFinalePhaseAdvance({
                  prevRun: run,
                  baseRunWithStatsAndTasks: finalNightCandidateWithSenja,
                  targetPhase,
                  step,
                  isNightCrossed: true,
                  nextCycle: nextRun.cycle,
                  chapterStoryId,
                })
              : null

          if (karsaFinaleEnter) {
            set({ currentRun: karsaFinaleEnter })
            get().drawPhaseHand()
            return
          }

          const finalNightWithKarsaLock =
            run.characterId === 'CHR-15' && finalNightCandidateWithSenja.karsaActiveMask === 'greed' && !finalNightCandidateWithSenja.karsaIsInFinale
              ? {
                  ...finalNightCandidateWithSenja,
                  stats: { ...finalNightCandidateWithSenja.stats, energy: 4 },
                }
              : finalNightCandidateWithSenja

          set({
            currentRun: (isGameOver || isClimax) ? finalNightWithKarsaLock : syncEndgameTrigger(finalNightWithKarsaLock),
          })
          if (isGameOver || isClimax) {
            get().resolveFinalRun()
            return
          }
        } else {
          const hasPremortem = updatedConditions?.some((c) => c.key === 'buff_premortem')
          const burnoutStreak = (run.stats.stress >= 10 && !hasPremortem) ? run.burnoutStreak + 1 : 0
          const apathyStreak = run.stats.joy === 0 ? run.apathyStreak + 1 : 0

          const expTurn = expert.applyExpertPhaseAdvance(
            { ...run, stats: nextStatsFromOptFail }, targetPhase, updatedTasks, nextStatsFromOptFail, run.modalQueue ?? [],
            run.aiDriftRisk ?? 0, run.isAiCatastrophicCrash ?? false,
            run.criticalStacks ?? 0, run.isCodeBlue ?? false,
            run.rerollsLeft, run.devilStacks ?? 0
          )
          const currentTasks = expTurn.tasks
          const currentStats = expTurn.stats
          const currentModalQueue = offeredOpt
            ? [...expTurn.modalQueue.filter((m) => m !== 'OPTIONAL_TASK_ARRIVAL'), 'OPTIONAL_TASK_ARRIVAL' as const]
            : expTurn.modalQueue
          const nextDriftRisk = expTurn.driftRisk
          const nextIsCrash = expTurn.isCrash
          const nextCriticalStacks = expTurn.criticalStacks
          const nextIsCodeBlue = expTurn.isCodeBlue
          const nextRerolls = expTurn.rerolls
          const nextDevilStacks = expTurn.devilStacks

          const mergedDayPins = Array.from(new Set([...(run.pinnedTaskIds ?? []), ...extraPinnedFromGuaranteed]))
          const { pinnedTaskIds: cleanedPins, selectedTaskId: cleanedSelected, aiSlotTaskId: cleanedAiSlot } = sanitizePinsAndSelected(
            currentTasks, mergedDayPins, run.selectedTaskId, run.aiSlotTaskId, run.characterId
          )

          // Code Blue relapse (8 babak / 2 cycle tanpa Revival) triggers Burnout Ending (END_07)
          if (expTurn.isCodeBlueBurnoutRelapse) {
            set({
              currentRun: {
                ...run, stats: currentStats, phase: targetPhase, activeTasks: currentTasks,
                pinnedTaskIds: cleanedPins, aiSlotTaskId: cleanedAiSlot, selectedTaskId: cleanedSelected, activeConditions: updatedConditions,
                burnoutStreak, codeBluePhasesCount: expTurn.codeBluePhasesCount,
                gameState: 'STATE_GAME_OVER', finalEndingId: 'END_07',
              },
            })
            get().resolveFinalRun()
            return
          }

          // Code Blue overrides burnout Game Over
          if (checkBurnoutTrigger(burnoutStreak, run.characterId, nextIsCodeBlue)) {
            set({
              currentRun: {
                ...run, stats: currentStats, phase: targetPhase, activeTasks: currentTasks,
                pinnedTaskIds: cleanedPins, aiSlotTaskId: cleanedAiSlot, selectedTaskId: cleanedSelected, activeConditions: updatedConditions,
                burnoutStreak, gameState: 'STATE_GAME_OVER', finalEndingId: 'END_07',
              },
            })
            get().resolveFinalRun()
            return
          }

          if (apathyStreak >= APATHY_STREAK) {
            set({
              currentRun: {
                ...run, stats: currentStats, phase: targetPhase, activeTasks: currentTasks,
                pinnedTaskIds: cleanedPins, aiSlotTaskId: cleanedAiSlot, selectedTaskId: cleanedSelected, activeConditions: updatedConditions,
                apathyStreak, gameState: 'STATE_GAME_OVER', finalEndingId: 'END_08',
              },
            })
            get().resolveFinalRun()
            return
          }

          const dayPreDelayed = {
            ...seruniBaseRun, stats: currentStats, phase: targetPhase, activeTasks: currentTasks,
            pinnedTaskIds: cleanedPins, aiSlotTaskId: cleanedAiSlot, selectedTaskId: cleanedSelected, activeConditions: updatedConditions,
            courseUnderstanding: expTurn.courseUnderstanding ?? run.courseUnderstanding,
          }
          const delayedDay = resolveDelayedEffectsForPhase(dayPreDelayed)
          const finalDayRun = delayedDay.run
          const senjaDayAdv =
            run.characterId === 'CHR-14'
              ? applySenjaPhaseAdvance(
                  run,
                  run.cycle,
                  targetPhase,
                  step,
                  finalDayRun.stats,
                  cleanedPins.length
                )
              : null

          const baseDayStats = senjaDayAdv ? senjaDayAdv.stats : finalDayRun.stats
          const finalDayStats =
            run.characterId === 'CHR-15' && run.karsaActiveMask === 'greed' && !run.karsaIsInFinale
              ? { ...baseDayStats, energy: 4 }
              : baseDayStats

          const dayCandidateRun: ActiveRunState = {
            ...finalDayRun,
            stats: finalDayStats,
            ...(senjaDayAdv
              ? {
                  senjaVisitedPhases: senjaDayAdv.resilience.nextVisitedPhases,
                  senjaResilienceBonusPct: senjaDayAdv.resilience.nextResilienceBonusPct,
                  senjaRuminationTurnsLeft: senjaDayAdv.ruminationTurnsLeft,
                  senjaHelplessnessLockTurns: senjaDayAdv.helplessnessLockTurns,
                  senjaTitledFlatOnlyTurns: senjaDayAdv.titledFlatOnlyTurns,
                  senjaFightBackPenaltyNextTurn: senjaDayAdv.fightBackPenaltyNextTurn,
                  senjaMemoryTaggedActive: senjaDayAdv.memoryTaggedActive,
                  senjaHelplessnessRuminationPending: senjaDayAdv.helplessnessRuminationPending,
                  senjaHelplessnessForcedCardIdx: senjaDayAdv.helplessnessForcedCardIdx,
                  senjaClaustrumActiveThisTurn: senjaDayAdv.claustrumActiveThisTurn,
                }
              : {}),
            actionHistory: expTurn.aiLogEntry ? [expTurn.aiLogEntry, ...(finalDayRun.actionHistory ?? [])] : finalDayRun.actionHistory,
            modalQueue: currentModalQueue, aiDriftRisk: nextDriftRisk, isAiCatastrophicCrash: nextIsCrash,
            isSudokuDebugOpen: nextIsCrash || (currentModalQueue?.includes('SUDOKU_DEBUG') ?? false),
            currentAiIssue: expTurn.currentAiIssue ?? run.currentAiIssue,
            criticalStacks: nextCriticalStacks, isCodeBlue: nextIsCodeBlue,
            codeBluePhasesCount: expTurn.codeBluePhasesCount ?? run.codeBluePhasesCount,
            rerollsLeft: nextRerolls,
            devilStacks: nextDevilStacks, burnoutStreak, apathyStreak,
            isOverwhelmed: expTurn.isOverwhelmed ?? run.isOverwhelmed,
            overwhelmedCyclesLeft: expTurn.overwhelmedCyclesLeft ?? run.overwhelmedCyclesLeft,
            burdenStacks: expTurn.burdenStacks ?? run.burdenStacks,
            energyReserve: expTurn.energyReserve ?? run.energyReserve,
            isTheCourt: expTurn.isTheCourt ?? run.isTheCourt,
            courtVariant: expTurn.courtVariant ?? run.courtVariant,
            courtCards: expTurn.courtCards ?? run.courtCards,
            isLeChatelierExtinguished: expTurn.isLeChatelierExtinguished ?? run.isLeChatelierExtinguished,
            isAiCalibratedPhase: false,
            pendingTaskArrival: arrivalTask ?? run.pendingTaskArrival,
            pendingOptionalTaskOffer: offeredOpt ?? run.pendingOptionalTaskOffer,
            pendingEventId: rolledEvent ?? run.pendingEventId,
            pendingFloatingAlerts: [
              ...(finalDayRun.pendingFloatingAlerts ?? []),
              ...v2Alerts,
              ...(expTurn.easyAiAlert ? [expTurn.easyAiAlert] : []),
              ...(senjaDayAdv ? senjaDayAdv.alerts : []),
            ],
          }

          const karsaDayFinaleEnter =
            run.characterId === 'CHR-15'
              ? handleKarsaFinalePhaseAdvance({
                  prevRun: run,
                  baseRunWithStatsAndTasks: dayCandidateRun,
                  targetPhase,
                  step,
                  isNightCrossed: false,
                  nextCycle: run.cycle,
                  chapterStoryId: null,
                })
              : null

          if (karsaDayFinaleEnter) {
            set({ currentRun: karsaDayFinaleEnter })
            get().drawPhaseHand()
            return
          }

          set({
            currentRun: syncEndgameTrigger(dayCandidateRun),
          })
        }
        get().drawPhaseHand()
      },

      setSelectedTaskId: (id) => {
        const run = get().currentRun
        if (run && (!id || expert.expertCanPinTask(run, id))) set({ currentRun: applySelectTask(run, id) })
      },

      acceptArrivalTask: () => {
        const run = get().currentRun
        if (run) set({ currentRun: applyAcceptArrivalTask(run) })
      },

      pinTask: (taskId) => {
        const run = get().currentRun
        if (!run || !expert.expertCanPinTask(run, taskId)) return false
        const { nextRun, pinned } = applyPinTask(run, taskId)
        set({ currentRun: nextRun })
        return pinned
      },

      unpinTask: (taskId) => {
        const run = get().currentRun
        if (run) set({ currentRun: applyUnpinTask(run, taskId) })
      },

      swapPinnedSlot: (indexToReplace, newTaskId) => {
        const run = get().currentRun
        if (run) set({ currentRun: applySwapPinnedSlot(run, indexToReplace, newTaskId) })
      },

      setPendingPinSwapTaskId: (taskId) => {
        const run = get().currentRun
        if (run) set({ currentRun: { ...run, pendingPinSwapTaskId: taskId } })
      },

      pushModal: (modal) => {
        const run = get().currentRun
        if (!run || modal === 'NONE') return
        const queue = run.modalQueue ?? []
        if (!queue.includes(modal)) set({ currentRun: { ...run, modalQueue: [...queue, modal] } })
      },

      popModal: () => {
        const run = get().currentRun
        if (run) set({ currentRun: { ...run, modalQueue: (run.modalQueue ?? []).slice(1) } })
      },

      submitClutchFinalProject: () => {
        const run = get().currentRun
        if (run && expert.expertCanClutchSubmit(run)) {
          const taTask = run.activeTasks.find((t) => t.scale === 'Tugas Akhir' && t.status === 'ACTIVE')
          const nextRun = applySubmitClutch(run)
          set({ currentRun: nextRun })
          if (taTask && nextRun.isClutchSubmitted) {
            const newlyUnlocked = trackTaskTurnInAchievements(nextRun, taTask.id, get().archive)
            if (newlyUnlocked.length > 0) {
              triggerAchievementUnlock(newlyUnlocked, get, set)
            }
          }
        }
      },

      turnInTask: (taskId) => {
        const run = get().currentRun
        if (run) {
          const nextRun = applyTurnInTask(run, taskId)
          if (run.isExpoMode) {
            const totalExpoTasks = EXPO_TASKS_BY_CHARACTER[resolveExpoCharacterId(nextRun.characterId)].length
            const completedCount = nextRun.activeTasks.filter((t) => t.status === 'COMPLETED').length
            if (completedCount >= totalExpoTasks) {
              const finished: ActiveRunState = {
                ...nextRun,
                gameState: 'STATE_FINALE_CLIMAX',
                activeStoryId: EXPO_ENDING_STORY_ID,
                finalEndingId: 'END_02',
                expoPendingDraftOptions: null,
              }
              const summary = evaluateExpoResult(finished)
              set({ currentRun: { ...finished, finalScore: summary.score, finalEndingId: 'END_02' } })
              return
            }
            if (completedCount === 1 && !nextRun.expoDraftTriggered) {
              set({
                currentRun: {
                  ...nextRun,
                  expoDraftTriggered: true,
                  expoPendingDraftOptions: getExpoDraftOptions(nextRun.characterId),
                  expoPendingTaskAfterDraft: (nextRun.expoSpawnedTaskCount ?? nextRun.activeTasks.length) < 2,
                },
              })
              return
            }
            set({ currentRun: nextRun })
            return
          }
          set({ currentRun: nextRun })
          const newlyUnlocked = trackTaskTurnInAchievements(nextRun, taskId, get().archive)
          if (newlyUnlocked.length > 0) {
            triggerAchievementUnlock(newlyUnlocked, get, set)
          }
        }
      },

      dropTask: (taskId) => {
        const run = get().currentRun
        if (run) set({ currentRun: applyDropTask(run, taskId) })
      },

      resolveFinalRun: () => {
        const nextState = resolveFinalRunState(get())
        if (nextState) set(nextState)
      },

      togglePinRun: (runId) => {
        const stateTree = get()
        const res = toggleArchivePin(stateTree.archive?.completedRuns ?? [], runId)
        if (res.status !== 'LIMIT_REACHED') {
          set({ archive: { ...stateTree.archive, completedRuns: res.runs } })
        }
        return res.status
      },

      setActiveTrainingSession: (session) =>
        set({ activeTrainingSession: session, trainingSessionState: { isActive: Boolean(session) } }),

      lockGroupCharacter: (groupCode, characterId) =>
        set((s) => ({ groupCharacterLocks: applyLockGroupCharacter(s.groupCharacterLocks, groupCode, characterId) })),

      unlockGroupCharacterByFacilitator: (groupCode) =>
        set((s) => applyUnlockGroupCharacter(s.groupCharacterLocks, s.trainingArchive, groupCode)),

      saveRunCommitmentPlan: (groupCode, plan) => {
        const stateTree = get()
        const res = applySaveRunCommitmentPlan(stateTree.trainingArchive, stateTree.archive.completedRuns, groupCode, plan)
        set({ trainingArchive: res.trainingArchive, archive: { ...stateTree.archive, completedRuns: res.completedRuns } })
      },

      restoreRun1Backup: (backup) => {
        const stateTree = get()
        set({
          trainingArchive: { ...(stateTree.trainingArchive ?? {}), [backup.groupCode]: backup },
          groupCharacterLocks: { ...(stateTree.groupCharacterLocks ?? {}), [backup.groupCode]: backup.characterId },
        })
      },

      startStoryAction: (storyId: string) => {
        const run = get().currentRun
        if (run) set({ currentRun: { ...run, activeStoryId: storyId, gameState: 'STATE_CHAPTER_TRANSITION' } })
      },

      dismissStoryAction: () => {
        const run = get().currentRun
        if (!run) return
        if (run.isExpoMode && run.gameState === 'STATE_FINALE_CLIMAX') {
          set({
            currentRun: {
              ...run,
              activeStoryId: null,
              gameState: 'STATE_RUN_COMPLETE',
              finalEndingId: 'END_02',
            },
          })
          return
        }
        set({
          currentRun: {
            ...run, activeStoryId: null,
            gameState: run.pendingEventId ? 'STATE_CAMPUS_EVENT' : 'STATE_ACTION_SELECT',
            decisionStartedAt: Date.now(),
          },
        })
      },

      quitToMainMenu: () => {
        set({ currentRun: null, backupRun: null, isTutorialMode: false })
      },

      abandonCurrentRun: () => set({ currentRun: null }),
      clearArchive: () =>
        set({
          archive: { unlockedEndings: [], completedRuns: [] },
          trainingArchive: {},
          groupCharacterLocks: {},
        }),
      startTutorialRun: () => set(startTutorialState(get())),
      finishTutorialRun: () => set(finishTutorialState(get())),
      quitTutorialRun: () => set(finishTutorialState(get())),

      acceptOptionalTask: () => {
        const run = get().currentRun
        if (run) set({ currentRun: applyAcceptOptionalTask(run) })
      },
      rejectOptionalTask: () => {
        const run = get().currentRun
        if (run) set({ currentRun: applyRejectOptionalTask(run) })
      },
      resolveCompetitionContinue: (shouldContinue) => {
        const run = get().currentRun
        if (run) set({ currentRun: applyResolveCompetitionContinue(run, shouldContinue) })
      },
      finishSemesterEarly: () => {
        const run = get().currentRun
        if (!run) return
        set({ currentRun: applyFinishSemesterEarly(run) })
        get().resolveFinalRun()
      },
      enterClosingPhase: () => {
        const run = get().currentRun
        if (!run) return
        set({ currentRun: applyEnterClosingPhase(run) })
        get().drawPhaseHand()
      },
    })
)
