import { describe, it, expect, beforeEach } from 'vitest';
import { ChessController, sessionManager } from './ChessController';

describe('ChessController & SessionManager', () => {
  let controller: ChessController;

  beforeEach(() => {
    controller = new ChessController('test');
  });

  it('initializes to standard starting position', () => {
    const state = controller.getState();
    expect(state.turn).toBe('w');
    expect(state.isGameOver).toBe(false);
    expect(state.moveHistory).toHaveLength(0);
    expect(state.orientation).toBe('white');
  });

  it('executes legal moves and updates state', () => {
    const success = controller.makeMove('e2', 'e4');
    expect(success).toBe(true);

    const state = controller.getState();
    expect(state.turn).toBe('b');
    expect(state.moveHistory).toHaveLength(1);
    expect(state.moveHistory[0].san).toBe('e4');
  });

  it('rejects illegal moves', () => {
    const success = controller.makeMove('e2', 'e5'); // illegal pawn jump
    expect(success).toBe(false);

    const state = controller.getState();
    expect(state.turn).toBe('w');
    expect(state.moveHistory).toHaveLength(0);
  });

  it('handles undo correctly', () => {
    controller.makeMove('e2', 'e4');
    controller.makeMove('e7', 'e5');
    expect(controller.getState().moveHistory).toHaveLength(2);

    const undone = controller.undo(false);
    expect(undone).toBe(true);
    expect(controller.getState().moveHistory).toHaveLength(1);
    expect(controller.getState().turn).toBe('b');
  });

  it('supports board orientation toggle', () => {
    expect(controller.getOrientation()).toBe('white');
    controller.setOrientation('black');
    expect(controller.getOrientation()).toBe('black');
    expect(controller.getState().orientation).toBe('black');
  });

  it('triggers pendingPromotion when a pawn reaches the 8th rank', () => {
    // Setup position where White pawn on a7 is 1 step from promotion
    controller.loadFen('8/P7/8/8/8/8/8/4K2k w - - 0 1');
    const result = controller.attemptMove('a7', 'a8');
    expect(result).toBe(true);
    expect(controller.getPendingPromotion()).toEqual({ from: 'a7', to: 'a8' });

    // Resolve with Knight promotion
    const promoted = controller.resolvePromotion('n');
    expect(promoted).toBe(true);
    expect(controller.getPendingPromotion()).toBeNull();
    expect(controller.getState().moveHistory[0].san).toBe('a8=N');
  });

  it('manages independent multi-session state', () => {
    const s1 = sessionManager.getSession('s1');
    const s2 = sessionManager.getSession('s2');

    s1.makeSanMove('e4');
    s2.makeSanMove('d4');

    expect(s1.getState().moveHistory[0].san).toBe('e4');
    expect(s2.getState().moveHistory[0].san).toBe('d4');
  });
});
