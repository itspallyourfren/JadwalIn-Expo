import { describe, expect, it, beforeEach } from 'vitest';
import { renderToString } from 'react-dom/server';
import { GameplayModals } from './GameplayModals';
import { useGameStore } from '../store/useGameStore';
import { t, localizeTask } from '../engine/i18n';

describe('StoryTransitionDeadlock regression', () => {
  beforeEach(() => {
    useGameStore.getState().initRun('CHR-03');
  });

  it('suppresses TaskArrivalModal and CampusEventModal while VN chapter transition is active', () => {
    const baseRun = useGameStore.getState().currentRun!;
    const arrivalTask = baseRun.activeTasks[0];

    const transitionRun = {
      ...baseRun,
      cycle: 5,
      phase: 'Pagi' as const,
      gameState: 'STATE_CHAPTER_TRANSITION' as const,
      activeStoryId: 'STR_CH1_03_PROD',
      pendingTaskArrival: arrivalTask,
      pendingEventId: 'EVT_01',
    };

    const html = renderToString(
      <GameplayModals
        run={transitionRun}
        isSidebarOpen={false}
        onCloseSidebar={() => {}}
        onSelectTask={() => {}}
        isPauseOpen={false}
        onResumePause={() => {}}
        onQuit={() => {}}
        isDraftOpen={false}
        onCloseDraft={() => {}}
        isThinningOpen={false}
        onCloseThinning={() => {}}
        isDeckOpen={false}
        onCloseDeck={() => {}}
        isLogOpen={false}
        onCloseLog={() => {}}
        isTargetModalOpen={false}
        onCloseTargetModal={() => {}}
        onAcceptArrivalTask={() => {}}
      />
    );

    const noticeTag = t('taskArrival.noticeTag', undefined, 'id');
    const taskTitleWord = localizeTask(arrivalTask, 'id').title.split(' ')[0];
    expect(html).not.toContain(noticeTag);
    expect(html).not.toContain(taskTitleWord);
  });

  it('renders TaskArrivalModal normally once activeStoryId is cleared after VN dismissal', () => {
    const baseRun = useGameStore.getState().currentRun!;
    const arrivalTask = baseRun.activeTasks[0];

    const gameplayRun = {
      ...baseRun,
      cycle: 5,
      phase: 'Pagi' as const,
      gameState: 'STATE_ACTION_SELECT' as const,
      activeStoryId: null,
      pendingTaskArrival: arrivalTask,
    };

    const html = renderToString(
      <GameplayModals
        run={gameplayRun}
        isSidebarOpen={false}
        onCloseSidebar={() => {}}
        onSelectTask={() => {}}
        isPauseOpen={false}
        onResumePause={() => {}}
        onQuit={() => {}}
        isDraftOpen={false}
        onCloseDraft={() => {}}
        isThinningOpen={false}
        onCloseThinning={() => {}}
        isDeckOpen={false}
        onCloseDeck={() => {}}
        isLogOpen={false}
        onCloseLog={() => {}}
        isTargetModalOpen={false}
        onCloseTargetModal={() => {}}
        onAcceptArrivalTask={() => {}}
      />
    );

    const noticeTag = t('taskArrival.noticeTag', undefined, 'id');
    const taskTitleWord = localizeTask(arrivalTask, 'id').title.split(' ')[0];
    expect(html).toContain(noticeTag);
    expect(html).toContain(taskTitleWord);
  });
});
