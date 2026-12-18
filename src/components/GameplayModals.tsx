// src/components/GameplayModals.tsx - Container for all Gameplay Overlay Modals
import React, { useState } from 'react'
import type { ActiveRunState, TaskId, TaskRunState } from '../data/types'
import { AcademicSidebar } from '../screens/AcademicSidebar'
import { CardDraftModal } from '../screens/CardDraftModal'
import { DeckThinningModal } from '../screens/DeckThinningModal'
import { PauseMenu } from '../screens/PauseMenu'
import { ActionLogModal } from './ActionLogModal'
import { DeckViewerModal, type TabType } from './DeckViewerModal'
import { PinReplaceModal } from './PinReplaceModal'
import { TaskArrivalModal } from './TaskArrivalModal'
import { TaskTargetSelectorModal } from './TaskTargetSelectorModal'
import { CampusEventModal } from '../screens/CampusEventModal'
import { RestOutcomeModal } from './RestOutcomeModal'
import { TaskReadyPopup } from './TaskReadyPopup'
import { TurnInModal } from './TurnInModal'
import { CriticalConditionNoticeModal } from './CriticalConditionNoticeModal'
import { LecturerAssistanceModal } from './LecturerAssistanceModal'
import { SudokuDebugModal } from './SudokuDebugModal'
import { PiaReagentModal } from './PiaReagentModal'
import { TechniqueChoiceModal } from './TechniqueChoiceModal'
import { OptionalTaskArrivalModal } from './OptionalTaskArrivalModal'
import { EndgameChoiceModal } from './EndgameChoiceModal'
import { KarsaFinaleModal } from './KarsaFinaleModal'
import { useGameStore } from '../store/useGameStore'

type GameplayModalsProps = {
  run: ActiveRunState
  isSidebarOpen: boolean
  onCloseSidebar: () => void
  onSelectTask: (id: TaskId) => void
  isPauseOpen: boolean
  onResumePause: () => void
  onQuit: () => void
  isDraftOpen: boolean
  onCloseDraft: () => void
  isThinningOpen: boolean
  onCloseThinning: () => void
  isDeckOpen: boolean
  deckInitialTab?: TabType
  onCloseDeck: () => void
  isLogOpen: boolean
  onCloseLog: () => void
  onTargetModalOpen?: boolean
  isTargetModalOpen: boolean
  onCloseTargetModal: () => void
  onAcceptArrivalTask: (pinToDesk?: boolean) => void
  canPinToDesk?: boolean
  onTurnInTask?: (task: TaskRunState) => void
  isTutorialMode?: boolean
  turnInTaskTarget?: TaskRunState | null
  onCloseTurnIn?: () => void
  onConfirmTurnIn?: (id: TaskId) => void
  onConfirmClutchTurnIn?: (id: TaskId) => void
  onSetInterludeMessage?: (msg: string | null) => void
}

export const GameplayModals: React.FC<GameplayModalsProps> = ({
  run,
  isSidebarOpen,
  onCloseSidebar,
  onSelectTask,
  isPauseOpen,
  onResumePause,
  onQuit,
  isDraftOpen,
  onCloseDraft,
  isThinningOpen,
  onCloseThinning,
  isDeckOpen,
  deckInitialTab,
  onCloseDeck,
  isLogOpen,
  onCloseLog,
  isTargetModalOpen,
  onCloseTargetModal,
  onAcceptArrivalTask,
  canPinToDesk = true,
  onTurnInTask,
  isTutorialMode = false,
  turnInTaskTarget = null,
  onCloseTurnIn,
  onConfirmTurnIn,
  onConfirmClutchTurnIn,
  onSetInterludeMessage,
}) => {
  const [dismissedReadyTaskIds, setDismissedReadyTaskIds] = useState<TaskId[]>([])
  const isCelyn = run.characterId === 'CHR-03'

  const readyTaskToNotify = run.activeTasks.find((t) => {
    if (t.status !== 'ACTIVE' || t.isCourseStudyTask) return false
    if (dismissedReadyTaskIds.includes(t.id)) return false
    const isProgReady = t.progress >= t.targetProgress
    const isUndReady = t.optionalCategory === 'Perlombaan' ? (t.optionalUnderstanding ?? 0) >= t.targetUnderstanding : true
    return isProgReady && isUndReady
  }) ?? null
  const isPiaLabActive = Boolean(run.characterId === 'CHR-12' && run.modalQueue?.includes('PIA_REAGENT'))
  const isKarsaFinaleOpen = Boolean(run.characterId === 'CHR-15' && run.modalQueue?.includes('KARSA_FINALE'))
  const isStoryTransitioning = Boolean(
    run.activeStoryId && run.gameState === 'STATE_CHAPTER_TRANSITION'
  )
  const isModalSuppressed = isPiaLabActive || isStoryTransitioning || Boolean(run.pendingEndgameChoice) || isKarsaFinaleOpen
  return (
    <>
      <KarsaFinaleModal
        isOpen={!isStoryTransitioning && isKarsaFinaleOpen}
        onSelectMask={(sin) => useGameStore.getState().selectKarsaFinaleMask(sin)}
      />
      <AcademicSidebar
        isOpen={isSidebarOpen}
        onClose={onCloseSidebar}
        onSelectTask={onSelectTask}
        selectedTaskId={run.selectedTaskId}
        run={run}
      />
      <TaskArrivalModal
        task={!isModalSuppressed ? (run.pendingTaskArrival ?? null) : null}
        onAccept={onAcceptArrivalTask}
        canPinToDesk={canPinToDesk}
      />
      <TaskTargetSelectorModal
        isOpen={isTargetModalOpen}
        activeTasks={run.activeTasks}
        selectedTaskId={run.selectedTaskId}
        onSelectTask={onSelectTask}
        onClose={onCloseTargetModal}
      />
      <DeckViewerModal
        isOpen={isDeckOpen}
        onClose={onCloseDeck}
        deck={run.deck}
        drawPile={run.drawPile}
        hand={run.hand}
        discardPile={run.discardPile}
        exhaustPile={run.exhaustPile}
        characterId={run.characterId}
        isSenjaRumination={(run.senjaRuminationTurnsLeft ?? 0) > 0}
        initialTab={deckInitialTab}
        allowRealWorldCatalog={true}
      />
      <ActionLogModal
        isOpen={isLogOpen}
        onClose={onCloseLog}
        actionHistory={run.actionHistory ?? []}
      />
      <PauseMenu isOpen={isPauseOpen} onResume={onResumePause} onQuit={onQuit} />
      <CardDraftModal isOpen={!isModalSuppressed && isDraftOpen} onClose={onCloseDraft} />
      <DeckThinningModal isOpen={!isModalSuppressed && isThinningOpen} onClose={onCloseThinning} run={run} />
      <PinReplaceModal
        isOpen={Boolean(run.pendingPinSwapTaskId)}
        newTaskId={run.pendingPinSwapTaskId ?? null}
        pinnedTaskIds={run.pinnedTaskIds ?? []}
        activeTasks={run.activeTasks}
        onSwapSlot={(slotIdx, newId) => useGameStore.getState().swapPinnedSlot(slotIdx, newId)}
        onCancel={() => useGameStore.getState().setPendingPinSwapTaskId(null)}
      />
      <CampusEventModal
        eventId={
          !isModalSuppressed &&
          !isDraftOpen &&
          !isThinningOpen &&
          !run.pendingTaskArrival &&
          !run.lectureActive
            ? run.pendingEventId
            : null
        }
        onClose={() =>
          useGameStore.setState((s) => ({
            currentRun: s.currentRun ? { ...s.currentRun, pendingEventId: null, gameState: 'STATE_ACTION_SELECT', decisionStartedAt: Date.now() } : null,
          }))
        }
        onSetInterludeMessage={onSetInterludeMessage}
      />
      <RestOutcomeModal
        result={!isModalSuppressed ? (run.lastRestResult ?? null) : null}
        onClose={() => useGameStore.getState().clearLastRestResult()}
      />
      <TaskReadyPopup
        task={!isModalSuppressed ? readyTaskToNotify : null}
        isCelyn={isCelyn}
        isTutorialMode={isTutorialMode}
        onClose={() => {
          if (readyTaskToNotify) {
            setDismissedReadyTaskIds((prev) =>
              prev.includes(readyTaskToNotify.id) ? prev : [...prev, readyTaskToNotify.id]
            );
          }
        }}
        onTurnIn={(task) => {
          setDismissedReadyTaskIds((prev) =>
            prev.includes(task.id) ? prev : [...prev, task.id]
          );
          onTurnInTask?.(task);
        }}
      />
      <TurnInModal
        task={turnInTaskTarget}
        currentUnderstanding={
          turnInTaskTarget
            ? turnInTaskTarget.optionalCategory === 'Perlombaan'
              ? (turnInTaskTarget.optionalUnderstanding ?? 0)
              : (run.courseUnderstanding[turnInTaskTarget.course] ?? 0)
            : 0
        }
        isOpen={!!turnInTaskTarget}
        isCelyn={isCelyn}
        isTutorialMode={isTutorialMode}
        onClose={onCloseTurnIn ?? (() => {})}
        onConfirm={onConfirmTurnIn ?? (() => {})}
        onConfirmClutch={onConfirmClutchTurnIn}
      />
      {/* Expert Modals (CHR-07 .. CHR-12) */}
      <CriticalConditionNoticeModal
        isOpen={!isStoryTransitioning && Boolean(run.modalQueue?.includes('CRITICAL_CONDITION_NOTICE'))}
        run={run}
        onClose={() => useGameStore.getState().dismissCriticalNotice()}
      />
      <LecturerAssistanceModal
        isOpen={!isStoryTransitioning && Boolean(run.modalQueue?.includes('LECTURER_ASSISTANCE'))}
        taskId={run.selectedTaskId}
        run={run}
        onClose={() => {
          useGameStore.setState((s) => ({
            currentRun: s.currentRun
              ? {
                  ...s.currentRun,
                  modalQueue: (s.currentRun.modalQueue ?? []).filter((m) => m !== 'LECTURER_ASSISTANCE'),
                }
              : null,
          }))
        }}
      />
      <SudokuDebugModal
        isOpen={!isStoryTransitioning && Boolean(run.isSudokuDebugOpen || run.modalQueue?.includes('SUDOKU_DEBUG'))}
        run={run}
        onClose={() => useGameStore.getState().resolveSudokuDebug(false)}
        onResolve={(solved) => useGameStore.getState().resolveSudokuDebug(solved)}
      />
      <PiaReagentModal
        isOpen={!isStoryTransitioning && Boolean(run.characterId === 'CHR-12' && run.modalQueue?.includes('PIA_REAGENT'))}
        run={run}
        onSynthesize={(reagents) => useGameStore.getState().synthesizePiaReaction(reagents)}
        onClose={() => {
          useGameStore.setState((s) => ({
            currentRun: s.currentRun
              ? {
                  ...s.currentRun,
                  modalQueue: (s.currentRun.modalQueue ?? []).filter((m) => m !== 'PIA_REAGENT'),
                }
              : null,
          }))
        }}
      />
      {!isStoryTransitioning && run.activeTechniqueChoice && run.modalQueue?.includes('TECHNIQUE_CHOICE') && (
        <TechniqueChoiceModal
          choice={run.activeTechniqueChoice}
          onSelect={(optId) => useGameStore.getState().resolveTechniqueChoice(optId)}
          onDismiss={() => useGameStore.getState().dismissTechniqueChoice()}
        />
      )}
      {!isModalSuppressed && !isDraftOpen && !isThinningOpen && !run.pendingTaskArrival && !run.pendingEventId && (
        <OptionalTaskArrivalModal
          offer={run.pendingOptionalTaskOffer ?? null}
          competitionContinue={run.pendingCompetitionContinue ?? null}
          onAcceptOffer={() => useGameStore.getState().acceptOptionalTask()}
          onRejectOffer={() => useGameStore.getState().rejectOptionalTask()}
          onResolveCompetitionContinue={(shouldContinue) =>
            useGameStore.getState().resolveCompetitionContinue(shouldContinue)
          }
        />
      )}
      <EndgameChoiceModal
        isOpen={!isStoryTransitioning && !isPiaLabActive && Boolean(run.pendingEndgameChoice)}
        cycle={run.cycle}
        phase={run.phase}
        onFinishEarly={() => useGameStore.getState().finishSemesterEarly()}
        onContinueClosing={() => useGameStore.getState().enterClosingPhase()}
      />
    </>
  )
}
