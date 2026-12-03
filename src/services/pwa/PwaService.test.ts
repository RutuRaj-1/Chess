import { describe, it, expect } from 'vitest';
import { pwaService } from './PwaService';
import { sparringService } from '../SparringService';

describe('PwaService Lifecycle & Active-Game Safety', () => {
  it('exposes clean initial snapshot and prevents forced reload during active sparring', () => {
    const snap = pwaService.getState();
    expect(snap.engineTotalBytes).toBeGreaterThan(1_000_000);
    expect(typeof snap.isOnline).toBe('boolean');

    // Start an active sparring match
    sparringService.startGame({ difficulty: 'beginner', playerColor: 'white', practiceMode: true }, 'white');
    expect(pwaService.isGameOrAnalysisActive()).toBe(true);

    // Non-forced update application must defer during active match
    const reloaded = pwaService.applyPendingUpdate(false);
    expect(reloaded).toBe(false);
    expect(pwaService.getState().updateBlockedByActiveGame).toBe(true);

    sparringService.resetGame();
    expect(pwaService.isGameOrAnalysisActive()).toBe(false);
  });
});
