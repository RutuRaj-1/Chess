import { describe, it, expect, beforeEach } from 'vitest';
import { SparringService, SparringEngineAdapter } from './SparringService';
import { sessionManager } from './ChessController';
import { DIFFICULTY_PRESETS, SparringSettings } from '../types/sparring';
import { SearchBestMoveRequest } from './engine/StockfishService';

class MockSparringEngine implements SparringEngineAdapter {
  public requests: SearchBestMoveRequest[] = [];
  public stoppedCount = 0;

  init(): void {}

  stop(): void {
    this.stoppedCount++;
  }

  searchForBestMove(request: SearchBestMoveRequest): number {
    this.requests.push(request);
    return this.requests.length;
  }

  emitLatestBestMove(uci: string | null): void {
    const latest = this.requests[this.requests.length - 1];
    latest?.onBestMove(uci);
  }

  emitRequestAt(index: number, uci: string | null): void {
    this.requests[index]?.onBestMove(uci);
  }
}

describe('SparringService & AI Opponent Lifecycle (Module B)', () => {
  let mockEngine: MockSparringEngine;
  let service: SparringService;

  beforeEach(() => {
    if (typeof localStorage !== 'undefined') localStorage.clear();
    mockEngine = new MockSparringEngine();
    service = new SparringService(mockEngine);
    sessionManager.getSession('tactics').reset();
    sessionManager.getSession('opening').reset();
  });

  const defaultSettings: SparringSettings = {
    difficulty: 'beginner',
    playerColor: 'white',
    practiceMode: true,
  };

  it('starts a new game as White and isolates sparring session from tactics/opening', () => {
    const tacticsCtrl = sessionManager.getSession('tactics');
    tacticsCtrl.makeSanMove('d4', false);

    service.startGame(defaultSettings);
    const state = service.getState();

    expect(state.phase).toBe('active');
    expect(state.resolvedPlayerColor).toBe('white');
    expect(mockEngine.requests).toHaveLength(0);
    expect(sessionManager.getActiveId()).toBe('sparring');
    expect(service.getController().getOrientation()).toBe('white');
    expect(tacticsCtrl.getState().historySan).toEqual(['d4']);
  });

  it('triggers Stockfish first move automatically when player chooses Black', () => {
    service.startGame({ difficulty: 'easy', playerColor: 'black', practiceMode: true });
    expect(service.getState().resolvedPlayerColor).toBe('black');
    expect(service.getState().phase).toBe('engine-thinking');
    expect(service.getController().getOrientation()).toBe('black');
    expect(mockEngine.requests).toHaveLength(1);

    mockEngine.emitLatestBestMove('e2e4');

    expect(service.getState().phase).toBe('active');
    expect(service.getController().getState().historySan).toEqual(['e4']);
    expect(service.getController().getState().turn).toBe('b');
  });

  it('executes player legal move, queries Stockfish, applies legal engine reply, and restores turn', () => {
    service.startGame({ difficulty: 'advanced', playerColor: 'white', practiceMode: true });

    const moved = service.getController().makeMove('e2', 'e4', 'q', false);
    expect(moved).toBe(true);
    expect(service.getState().phase).toBe('engine-thinking');
    expect(mockEngine.requests).toHaveLength(1);
    expect(mockEngine.requests[0].limitStrength).toBe(true);
    expect(mockEngine.requests[0].uciElo).toBe(1500);

    mockEngine.emitLatestBestMove('c7c5');

    expect(service.getState().phase).toBe('active');
    expect(service.getController().getState().historySan).toEqual(['e4', 'c5']);
    expect(service.getController().getState().turn).toBe('w');
  });

  it('provides all 6 calibrated difficulty presets without claiming unverified exact Elo', () => {
    expect(DIFFICULTY_PRESETS.map((p) => p.id)).toEqual([
      'beginner',
      'easy',
      'intermediate',
      'advanced',
      'expert',
      'maximum',
    ]);
    const adv = DIFFICULTY_PRESETS.find((p) => p.id === 'advanced')!;
    expect(adv.limitStrength).toBe(true);
    expect(adv.uciElo).toBeGreaterThanOrEqual(1320);
  });

  it('stops engine and ignores delayed stale engine responses from earlier positions', () => {
    service.startGame(defaultSettings);
    service.getController().makeMove('e2', 'e4', 'q', false);
    const firstFen = service.getController().getState().fen;
    expect(mockEngine.requests).toHaveLength(1);

    // Restart into a brand new match before first engine search returns
    service.restartGame();
    expect(mockEngine.stoppedCount).toBeGreaterThan(0);

    // Delayed response from previous match arrives late
    mockEngine.emitRequestAt(0, 'e7e5');

    expect(service.getController().getState().moveHistory).toHaveLength(0);
    expect(service.getController().getState().fen).not.toBe(firstFen);
    expect(service.getState().phase).toBe('active');
  });

  it('detects checkmate winner accurately when player checkmates Stockfish vs when Stockfish checkmates player', () => {
    // Player plays White and delivers Fool's Mate pattern setup (1-move mate)
    service.startGame(defaultSettings);
    const ctrl = service.getController();
    ctrl.loadFen('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR w KQkq - 0 1');
    // Actually load White-to-mate-in-1 (Scholar's mate final blow)
    ctrl.loadFen('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1');
    ctrl.makeSanMove('Qxf7#', false);

    const playerWins = service.getState();
    expect(playerWins.phase).toBe('game-over');
    expect(playerWins.result?.winner).toBe('player');
    expect(playerWins.result?.reason).toBe('checkmate');
    expect(ctrl.isInteractionLocked()).toBe(true);

    // Now test Stockfish checkmates Player (Player Black)
    service.startGame({ difficulty: 'expert', playerColor: 'black', practiceMode: true });
    mockEngine.emitLatestBestMove('e2e4');
    const ctrl2 = service.getController();
    ctrl2.loadFen('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1');
    ctrl2.makeSanMove('Qxf7#', false);

    const engineWins = service.getState();
    expect(engineWins.phase).toBe('game-over');
    expect(engineWins.result?.winner).toBe('engine');
    expect(engineWins.result?.reason).toBe('checkmate');
  });

  it('detects stalemate and draw conditions and blocks further moves', () => {
    service.startGame(defaultSettings);
    const ctrl = service.getController();
    // Stalemate in 1 move: White Queen to c7 traps Black King on a8
    ctrl.loadFen('k7/8/1K6/8/8/8/2Q5/8 w - - 0 1');
    ctrl.makeSanMove('Qc7', false);

    const state = service.getState();
    expect(state.phase).toBe('game-over');
    expect(state.result?.winner).toBe('draw');
    expect(state.result?.reason).toBe('stalemate');
    expect(ctrl.makeSanMove('Ka7', false)).toBe(false);
  });

  it('supports resignation and practice-mode undo coordinated across turns', () => {
    service.startGame(defaultSettings);
    const ctrl = service.getController();
    ctrl.makeMove('e2', 'e4', 'q', false);
    mockEngine.emitLatestBestMove('e7e5');
    expect(ctrl.getState().moveHistory).toHaveLength(2);

    const undone = service.undoLastMove();
    expect(undone).toBe(true);
    expect(ctrl.getState().moveHistory).toHaveLength(0);
    expect(ctrl.getState().turn).toBe('w');

    // Undo while engine is thinking cancels engine search cleanly
    ctrl.makeMove('d2', 'd4', 'q', false);
    expect(service.getState().phase).toBe('engine-thinking');
    const undoneThinking = service.undoLastMove();
    expect(undoneThinking).toBe(true);
    expect(service.getState().phase).toBe('active');
    expect(ctrl.getState().moveHistory).toHaveLength(0);

    // Resign
    service.resign();
    expect(service.getState().phase).toBe('game-over');
    expect(service.getState().result?.winner).toBe('engine');
    expect(service.getState().result?.reason).toBe('resignation');
    expect(service.undoLastMove()).toBe(false);
  });
});
