// src/engine/playStyle.test.ts
import { describe, it, expect } from 'vitest';
import { evaluatePlayStyle } from './playStyle';
import type { RunSummary, ActionLogEntry } from '../data/types';

describe('Play Style Profile Evaluator Engine', () => {
  const baseSummary: RunSummary = {
    runId: 'run-1',
    characterId: 'CHR-01',
    endingId: 'END_01',
    finalGpa: 3.8,
    finalScore: 1200,
    completedTasksCount: 4,
    date: '2026-11-11',
    actionHistory: [],
  };

  it('classifies high-rest runs as Penjaga Kesejahteraan (Wellness Guardian)', () => {
    const history: ActionLogEntry[] = [
      { id: '1', cycle: 1, phase: 'Pagi', type: 'REST', title: 'Tidur', description: '' },
      { id: '2', cycle: 1, phase: 'Siang', type: 'REST', title: 'Rehat', description: '' },
      { id: '3', cycle: 1, phase: 'Sore', type: 'CARD', title: 'Pomodoro', description: '' },
      { id: '4', cycle: 1, phase: 'Malam', type: 'CARD', title: 'Flashcard', description: '' },
    ];
    const profile = evaluatePlayStyle({ ...baseSummary, actionHistory: history });
    expect(profile.dominantCategory).toBe('REHAT');
    expect(profile.title).toContain('Penjaga Kesejahteraan');
  });

  it('classifies clutch submissions as Penunggang Adrenalin (The Clutch Deadliner)', () => {
    const history: ActionLogEntry[] = [
      { id: '1', cycle: 1, phase: 'Pagi', type: 'CARD', title: 'Pomodoro', description: '' },
      { id: '2', cycle: 1, phase: 'Siang', type: 'CARD', title: 'Deep Work', description: '' },
      { id: '3', cycle: 1, phase: 'Sore', type: 'TURN_IN', title: 'Kumpul Nekat (Aturan 85%)', description: '' },
    ];
    const profile = evaluatePlayStyle({ ...baseSummary, actionHistory: history });
    expect(profile.dominantCategory).toBe('DEADLINER');
    expect(profile.title).toContain('Penunggang Adrenalin');
  });

  it('classifies contemplative / understanding heavy play as Perancang Terstruktur', () => {
    const history: ActionLogEntry[] = [
      {
        id: '1',
        cycle: 1,
        phase: 'Pagi',
        type: 'CARD',
        title: 'Feynman',
        description: '',
        deltaUnderstanding: [{ courseName: 'Statistika', delta: 40 }],
      },
      {
        id: '2',
        cycle: 1,
        phase: 'Siang',
        type: 'CARD',
        title: 'Mnemonic',
        description: '',
        deltaUnderstanding: [{ courseName: 'Statistika', delta: 40 }],
      },
      {
        id: '3',
        cycle: 1,
        phase: 'Sore',
        type: 'CARD',
        title: 'Chunking',
        description: '',
        deltaProgress: [{ taskId: 'TSK-0101', delta: 10 }],
      },
    ];
    const profile = evaluatePlayStyle({
      ...baseSummary,
      avgCardDecisionMs: 7000,
      actionHistory: history,
    });
    expect(profile.dominantCategory).toBe('STRATEGIS');
    expect(profile.title).toContain('Perancang Terstruktur');
  });

  it('complies strictly with Rule 13: NO code IDs or the word Ending in playStyle output', () => {
    const codeIdRegex = /\b(TEK_\d+|FAL_\d+|CHR-\d+|END_\d+|TSK-\d+|ACH_\d+|IST_\d+|ACT_\d+|EVT_\d+)\b/i;
    const endingWordRegex = /\bending\b/i;

    const profile = evaluatePlayStyle(baseSummary);
    expect(profile.title).not.toMatch(codeIdRegex);
    expect(profile.description).not.toMatch(codeIdRegex);
    expect(profile.tagline).not.toMatch(codeIdRegex);
    expect(profile.title).not.toMatch(endingWordRegex);
    expect(profile.description).not.toMatch(endingWordRegex);
  });
});
