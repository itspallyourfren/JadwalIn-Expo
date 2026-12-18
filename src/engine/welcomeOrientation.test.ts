import { describe, it, expect } from 'vitest';
import { recommendOrientationResult } from './welcomeOrientation';

describe('recommendOrientationResult', () => {
  it('recommends interactive tutorial and Raden for brand-new social chill players', () => {
    const res = recommendOrientationResult(
      { deckExperience: 'new', goal: 'both', studyHabit: 'social', challenge: 'chill' },
      'id'
    );
    expect(res.recommendedTutorial).toBe('interactive');
    expect(res.recommendedCharacterId).toBe('CHR-01');
  });

  it('recommends guidebook when player goal is learning time-management techniques', () => {
    const res = recommendOrientationResult(
      { deckExperience: 'casual', goal: 'learn', studyHabit: 'planner', challenge: 'balanced' },
      'en'
    );
    expect(res.recommendedTutorial).toBe('guidebook');
    expect(res.recommendedCharacterId).toBe('CHR-04');
  });

  it('recommends night-owl Nirmala for night study habit in balanced mode', () => {
    const res = recommendOrientationResult(
      { deckExperience: 'casual', goal: 'game', studyHabit: 'night', challenge: 'balanced' },
      'id'
    );
    expect(res.recommendedCharacterId).toBe('CHR-02');
  });

  it('recommends Expert character for experienced players seeking hardcore challenge', () => {
    const res = recommendOrientationResult(
      { deckExperience: 'veteran', goal: 'game', studyHabit: 'analytical', challenge: 'hardcore' },
      'id'
    );
    expect(res.recommendedTutorial).toBe('ready');
    expect(res.recommendedCharacterId).toBe('CHR-12');
  });
});
