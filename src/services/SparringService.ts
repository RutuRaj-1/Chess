// SparringService — Phase 3 Module B
// Manages a full playable game against Stockfish 19 with configurable difficulty,
// race-safe move coordination, practice-mode undo, and PGN export.

import { StockfishService, stockfishService as sharedAnalysisEngine } from './engine/StockfishService';
import { sessionManager, ChessController } from './ChessController';
import { boardOverlayService } from './BoardOverlayService';
import {
  SparringSettings,
  SparringGameState,
  GameResult,
  GameResultReason,
  DIFFICULTY_PRESETS,
} from '../types/sparring';
import { ChessGameState } from '../types/chess';
import { Color, PieceSymbol, Square } from 'chess.js';

export type SparringStateListener = (state: SparringGameState) => void;

export interface SparringEngineAdapter {
  init: () => void;
  stop: () => void;
  subscribe?: (fn: (s: { status: SparringGameState['engineStatus'] }) => void) => () => void;
  searchForBestMove: StockfishService['searchForBestMove'];
}

const SPARRING_HISTORY_KEY = 'chess_atlas_sparring_history_v1';

function loadRecentGames(): GameResult[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SPARRING_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecentGames(games: GameResult[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SPARRING_HISTORY_KEY, JSON.stringify(games.slice(0, 10)));
  } catch {
    // Ignore storage quota errors
  }
}

export class SparringService {
  private engine: SparringEngineAdapter;
  private listeners: Set<SparringStateListener> = new Set();
  private state: SparringGameState = {
    phase: 'idle',
    settings: { difficulty: 'beginner', playerColor: 'white', practiceMode: true },
    resolvedPlayerColor: 'white',
    engineStatus: 'unloaded',
    result: null,
    hintsUsed: 0,
    lastHint: null,
    recentGames: loadRecentGames(),
  };
  private controller: ChessController | null = null;
  private controllerUnsub: (() => void) | null = null;
  private engineStatusUnsub: (() => void) | null = null;
  private activeMatchId: number = 0;
  private lastProcessedPly: number = 0;
  private isApplyingEngineMove: boolean = false;

  constructor(engineAdapter?: SparringEngineAdapter) {
    // Dedicated engine instance — completely separate from the EngineAnalysisPanel singleton
    this.engine = engineAdapter ?? new StockfishService();
    if (this.engine.subscribe) {
      this.engineStatusUnsub = this.engine.subscribe((engState) => {
        if (this.state.engineStatus !== engState.status) {
          this.setState({ engineStatus: engState.status });
        }
      });
    }
  }

  public getState(): SparringGameState {
    return { ...this.state, recentGames: [...this.state.recentGames] };
  }

  public subscribe(listener: SparringStateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  /**
   * Start a new sparring game with an isolated 'sparring' ChessController session.
   */
  public startGame(settings: SparringSettings, forcedResolvedColor?: 'white' | 'black'): void {
    this.activeMatchId++;
    this.engine.stop();

    const resolvedPlayerColor: 'white' | 'black' =
      forcedResolvedColor ??
      (settings.playerColor === 'random'
        ? Math.random() < 0.5
          ? 'white'
          : 'black'
        : settings.playerColor);

    const playerChar: Color = resolvedPlayerColor === 'white' ? 'w' : 'b';

    this.controller = sessionManager.getSession('sparring');
    this.controller.reset();
    this.controller.setOrientation(resolvedPlayerColor);
    this.controller.setInteractiveColor(playerChar);
    this.controller.setInteractionLocked(resolvedPlayerColor === 'black');
    sessionManager.setActiveSession('sparring');

    this.lastProcessedPly = 0;
    this.isApplyingEngineMove = false;
    boardOverlayService.clearPositionOverlays();

    if (this.controllerUnsub) this.controllerUnsub();
    this.controllerUnsub = this.controller.subscribe((chessState) => {
      this.handleControllerStateChange(chessState);
    });

    this.setState({
      phase: 'active',
      settings: { ...settings },
      resolvedPlayerColor,
      result: null,
      hintsUsed: 0,
      lastHint: null,
    });

    // If player chose Black, engine plays the first move for White
    if (resolvedPlayerColor === 'black') {
      this.triggerEngineMove();
    }
  }

  /**
   * Restart the current matchup with the same configuration.
   */
  public restartGame(): void {
    this.startGame(this.state.settings, this.state.resolvedPlayerColor);
  }

  private handleControllerStateChange(chessState: ChessGameState): void {
    if (this.state.phase === 'idle' || this.state.phase === 'game-over') {
      return;
    }

    if (chessState.isGameOver) {
      this.handleGameOver(chessState);
      return;
    }

    const ply = chessState.moveHistory.length;
    if (ply <= this.lastProcessedPly) {
      return;
    }
    this.lastProcessedPly = ply;

    if (this.isApplyingEngineMove) {
      return;
    }

    const playerChar: Color = this.state.resolvedPlayerColor === 'white' ? 'w' : 'b';
    if (chessState.turn !== playerChar && this.state.phase === 'active') {
      this.triggerEngineMove();
    }
  }

  /**
   * Manually notifies that the player completed a move (optional hook if external callers need it).
   */
  public onPlayerMoved(): void {
    if (this.state.phase !== 'active' || !this.controller) return;
    const chessState = this.controller.getState();
    if (chessState.isGameOver) {
      this.handleGameOver(chessState);
      return;
    }
    const playerChar: Color = this.state.resolvedPlayerColor === 'white' ? 'w' : 'b';
    if (chessState.turn !== playerChar) {
      this.triggerEngineMove();
    }
  }

  public resign(): void {
    if (this.state.phase !== 'active' && this.state.phase !== 'engine-thinking') return;
    this.activeMatchId++;
    this.engine.stop();
    if (this.controller) {
      this.controller.setInteractionLocked(true);
    }

    const cs = this.controller?.getState();
    const result: GameResult = {
      winner: 'engine',
      reason: 'resignation',
      pgn: cs?.pgn ?? '',
      finalFen: cs?.fen ?? '',
      movesPlayed: cs?.moveHistory.length ?? 0,
      playerColor: this.state.resolvedPlayerColor,
      difficulty: this.state.settings.difficulty,
      completedAt: new Date().toISOString(),
    };

    this.recordCompletedGame(result);
    this.setState({
      phase: 'game-over',
      result,
    });
  }

  /**
   * Practice-mode Undo: restores the game to the player's turn safely.
   * Stops any in-flight engine search before rewinding state.
   */
  public undoLastMove(): boolean {
    if (!this.controller || !this.state.settings.practiceMode) return false;
    if (this.state.phase !== 'active' && this.state.phase !== 'engine-thinking') return false;

    const historyLen = this.controller.getState().moveHistory.length;
    if (historyLen === 0) return false;

    // If player is Black and only White's first move has been played, nothing player played to undo
    if (this.state.resolvedPlayerColor === 'black' && historyLen < 2 && this.state.phase === 'active') {
      return false;
    }

    // Cancel any active engine search cleanly
    this.activeMatchId++;
    this.engine.stop();

    const wasEngineThinking = this.state.phase === 'engine-thinking';
    let success = false;

    if (wasEngineThinking) {
      // Undo only the player's last move
      success = this.controller.undo(true);
    } else if (historyLen >= 2) {
      // Undo engine response + player move
      const u1 = this.controller.undo(false);
      const u2 = u1 ? this.controller.undo(true) : false;
      success = u1 && u2;
    }

    if (success) {
      this.lastProcessedPly = this.controller.getState().moveHistory.length;
      this.controller.setInteractionLocked(false);
      this.setState({ phase: 'active', lastHint: null });
    }
    return success;
  }

  /**
   * Computes a hint via the shared analysis engine without polluting the sparring opponent's state.
   */
  public getHint(): string {
    if (!this.controller || this.state.phase !== 'active') return '';
    const state = this.controller.getState();
    sharedAnalysisEngine.analyze(state.fen, 10, 1);

    const existingBest = sharedAnalysisEngine.getState().analysis;
    const hint = existingBest && sharedAnalysisEngine.getState().activeFen === state.fen && existingBest.bestMoveSan
      ? `Candidate idea: consider ${existingBest.bestMoveSan}. Check tactical loose pieces and king safety before committing.`
      : 'Analysis engine started — check the Evaluation & Best Move arrow (toggle "Best Arrow" if hidden).';

    this.setState({ hintsUsed: this.state.hintsUsed + 1, lastHint: hint });
    return hint;
  }

  public resetGame(): void {
    this.activeMatchId++;
    this.engine.stop();
    if (this.controllerUnsub) {
      this.controllerUnsub();
      this.controllerUnsub = null;
    }
    if (this.controller) {
      this.controller.setInteractiveColor(null);
      this.controller.setInteractionLocked(false);
      this.controller.reset();
    }
    this.controller = null;
    this.lastProcessedPly = 0;
    this.isApplyingEngineMove = false;
    boardOverlayService.clearPositionOverlays();

    this.setState({
      phase: 'idle',
      result: null,
      hintsUsed: 0,
      lastHint: null,
    });
  }

  /**
   * Exposes controller helper for programmatic moves in UI/tests.
   */
  public getController(): ChessController {
    return this.controller ?? sessionManager.getSession('sparring');
  }

  // ─── Private ──────────────────────────────────────────────────────────────

  private triggerEngineMove(): void {
    if (!this.controller) return;
    const chessState = this.controller.getState();
    if (chessState.isGameOver) {
      this.handleGameOver(chessState);
      return;
    }

    const expectedFen = chessState.fen;
    const capturedMatchId = this.activeMatchId;
    const preset =
      DIFFICULTY_PRESETS.find((p) => p.id === this.state.settings.difficulty) ?? DIFFICULTY_PRESETS[0];
    const depth = this.state.settings.customDepth ?? preset.depth;
    const movetime = this.state.settings.customMovetimeMs ?? preset.movetime;

    this.controller.setInteractionLocked(true);
    this.setState({ phase: 'engine-thinking' });

    this.engine.searchForBestMove({
      fen: expectedFen,
      depth,
      movetime,
      skillLevel: preset.skillLevel,
      limitStrength: preset.limitStrength,
      uciElo: preset.uciElo,
      onBestMove: (bestMoveUci) => {
        // Stale response guard: reject if game restarted, resigned, undone, or FEN changed
        if (
          capturedMatchId !== this.activeMatchId ||
          this.state.phase !== 'engine-thinking' ||
          !this.controller ||
          this.controller.getState().fen !== expectedFen
        ) {
          return;
        }

        if (!bestMoveUci) {
          const updated = this.controller.getState();
          if (updated.isGameOver) {
            this.handleGameOver(updated);
          } else {
            this.controller.setInteractionLocked(false);
            this.setState({ phase: 'active' });
          }
          return;
        }

        this.isApplyingEngineMove = true;
        const applied = this.applyUciMove(bestMoveUci);
        this.isApplyingEngineMove = false;

        if (!applied) {
          this.controller.setInteractionLocked(false);
          this.setState({ phase: 'active' });
          return;
        }

        const updatedState = this.controller.getState();
        this.lastProcessedPly = updatedState.moveHistory.length;

        if (updatedState.isGameOver) {
          this.handleGameOver(updatedState);
        } else {
          this.controller.setInteractionLocked(false);
          this.setState({ phase: 'active' });
        }
      },
    });
  }

  private applyUciMove(uci: string): boolean {
    if (!this.controller || uci.length < 4) return false;
    const from = uci.slice(0, 2) as Square;
    const to = uci.slice(2, 4) as Square;
    const promo = uci.length >= 5 ? (uci[4] as PieceSymbol) : 'q';
    return this.controller.makeMove(from, to, promo, true);
  }

  private handleGameOver(chessState: ChessGameState): void {
    if (this.state.phase === 'game-over') return;

    const playerChar: Color = this.state.resolvedPlayerColor === 'white' ? 'w' : 'b';
    let winner: GameResult['winner'];
    let reason: GameResultReason;

    if (chessState.isCheckmate) {
      // Side whose turn it currently is has no legal moves and is checkmated
      winner = chessState.turn === playerChar ? 'engine' : 'player';
      reason = 'checkmate';
    } else if (chessState.isStalemate) {
      winner = 'draw';
      reason = 'stalemate';
    } else if (chessState.isThreefoldRepetition) {
      winner = 'draw';
      reason = 'threefold';
    } else if (chessState.isInsufficientMaterial) {
      winner = 'draw';
      reason = 'insufficient-material';
    } else {
      winner = 'draw';
      reason = 'fifty-move';
    }

    this.activeMatchId++;
    this.engine.stop();
    if (this.controller) {
      this.controller.setInteractionLocked(true);
    }

    const result: GameResult = {
      winner,
      reason,
      pgn: chessState.pgn,
      finalFen: chessState.fen,
      movesPlayed: chessState.moveHistory.length,
      playerColor: this.state.resolvedPlayerColor,
      difficulty: this.state.settings.difficulty,
      completedAt: new Date().toISOString(),
    };

    this.recordCompletedGame(result);
    this.setState({
      phase: 'game-over',
      result,
    });
  }

  private recordCompletedGame(result: GameResult): void {
    const updated = [result, ...this.state.recentGames].slice(0, 10);
    saveRecentGames(updated);
    this.state = { ...this.state, recentGames: updated };
  }

  private setState(partial: Partial<SparringGameState>): void {
    this.state = { ...this.state, ...partial };
    this.notify();
  }

  private notify(): void {
    const state = this.getState();
    this.listeners.forEach((fn) => fn(state));
  }

  public dispose(): void {
    if (this.controllerUnsub) this.controllerUnsub();
    if (this.engineStatusUnsub) this.engineStatusUnsub();
    this.engine.stop();
  }
}

export const sparringService = new SparringService();
