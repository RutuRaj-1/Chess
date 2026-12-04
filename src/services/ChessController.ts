import { Chess, Square, Move, Color, PieceSymbol } from 'chess.js';
import { ChessGameState, MoveRecord } from '../types/chess';
import { audioManager } from './AudioManager';

export type ChessStateListener = (state: ChessGameState) => void;
export type BoardOrientation = 'white' | 'black';

export interface PendingPromotion {
  from: Square;
  to: Square;
}

export class ChessController {
  public readonly id: string;
  private game: Chess;
  private listeners: Set<ChessStateListener> = new Set();
  private selectedSquare: Square | null = null;
  private moveHistory: MoveRecord[] = [];
  private historyStack: { fen: string; lastMove: { from: Square; to: Square } | null }[] = [];
  private orientation: BoardOrientation = 'white';
  private pendingPromotion: PendingPromotion | null = null;
  private interactiveColor: Color | null = null;
  private interactionLocked: boolean = false;

  constructor(id: string = 'default') {
    this.id = id;
    this.game = new Chess();
    this.historyStack.push({ fen: this.game.fen(), lastMove: null });
  }

  public getInteractiveColor(): Color | null {
    return this.interactiveColor;
  }

  public setInteractiveColor(color: Color | null): void {
    if (this.interactiveColor !== color) {
      this.interactiveColor = color;
      this.notify();
    }
  }

  public isInteractionLocked(): boolean {
    return this.interactionLocked;
  }

  public setInteractionLocked(locked: boolean): void {
    if (this.interactionLocked !== locked) {
      this.interactionLocked = locked;
      if (locked) {
        this.selectedSquare = null;
      }
      this.notify();
    }
  }

  public canInteractWithPiece(color: Color): boolean {
    if (this.interactionLocked || this.game.isGameOver()) return false;
    if (color !== this.game.turn()) return false;
    if (this.interactiveColor !== null && color !== this.interactiveColor) return false;
    return true;
  }

  public getOrientation(): BoardOrientation {
    return this.orientation;
  }

  public setOrientation(orientation: BoardOrientation): void {
    if (this.orientation !== orientation) {
      this.orientation = orientation;
      this.notify();
    }
  }

  public getPendingPromotion(): PendingPromotion | null {
    return this.pendingPromotion;
  }

  public cancelPendingPromotion(): void {
    this.pendingPromotion = null;
    this.notify();
  }

  public getState(): ChessGameState {
    const history = this.game.history({ verbose: true });
    
    // Compute captured pieces
    const capturedWhite: PieceSymbol[] = [];
    const capturedBlack: PieceSymbol[] = [];
    for (const m of history) {
      if (m.captured) {
        if (m.color === 'w') {
          capturedBlack.push(m.captured);
        } else {
          capturedWhite.push(m.captured);
        }
      }
    }

    const lastMoveVerbose = history[history.length - 1];
    const lastMove = lastMoveVerbose ? { from: lastMoveVerbose.from as Square, to: lastMoveVerbose.to as Square } : null;

    let legalMovesForSelected: Square[] = [];
    if (this.selectedSquare) {
      const moves = this.game.moves({ square: this.selectedSquare, verbose: true });
      legalMovesForSelected = moves.map(m => m.to as Square);
    }

    return {
      fen: this.game.fen(),
      pgn: this.game.pgn(),
      turn: this.game.turn(),
      isCheck: this.game.inCheck(),
      isCheckmate: this.game.isCheckmate(),
      isStalemate: this.game.isStalemate(),
      isThreefoldRepetition: this.game.isThreefoldRepetition(),
      isInsufficientMaterial: this.game.isInsufficientMaterial(),
      isDraw: this.game.isDraw(),
      isGameOver: this.game.isGameOver(),
      moveHistory: [...this.moveHistory],
      historySan: this.game.history(),
      lastMove,
      selectedSquare: this.selectedSquare,
      legalMovesForSelected,
      capturedWhite,
      capturedBlack,
      halfMoves: this.game.moveNumber(),
      fullMoves: Math.floor((this.moveHistory.length / 2) + 1),
      orientation: this.orientation,
      pendingPromotion: this.pendingPromotion,
      interactiveColor: this.interactiveColor,
      interactionLocked: this.interactionLocked,
    };
  }

  public subscribe(listener: ChessStateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const state = this.getState();
    this.listeners.forEach(fn => fn(state));
  }

  public selectSquare(square: Square | null): void {
    if (this.pendingPromotion || this.interactionLocked || this.game.isGameOver()) return;

    if (this.selectedSquare === square) {
      this.selectedSquare = null;
      this.notify();
    } else if (square) {
      const piece = this.game.get(square);
      if (piece && piece.color === this.game.turn() && (this.interactiveColor === null || piece.color === this.interactiveColor)) {
        this.selectedSquare = square;
        audioManager.play('select');
        this.notify();
      } else if (this.selectedSquare) {
        // Try to move from previous selection to this square
        const moved = this.attemptMove(this.selectedSquare, square);
        if (!moved) {
          this.selectedSquare = null;
          this.notify();
        }
      } else {
        this.selectedSquare = null;
        this.notify();
      }
    } else {
      this.selectedSquare = null;
      this.notify();
    }
  }

  /**
   * Attempts a move. Checks if pawn promotion is required.
   * If promotion is required and not specified, sets pendingPromotion state.
   */
  public attemptMove(from: Square, to: Square, promotionPiece?: PieceSymbol): boolean {
    const piece = this.game.get(from);
    if (!piece) {
      audioManager.play('illegal');
      return false;
    }

    // Check if this is a pawn reaching promotion rank
    const isPawn = piece.type === 'p';
    const isPromotionRank = (piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1');

    if (isPawn && isPromotionRank && !promotionPiece) {
      // Check if move to that square is actually legal
      const legalMoves = this.game.moves({ square: from, verbose: true });
      const canMoveTo = legalMoves.some(m => m.to === to);
      if (canMoveTo) {
        this.pendingPromotion = { from, to };
        this.selectedSquare = null;
        this.notify();
        return true;
      } else {
        audioManager.play('illegal');
        return false;
      }
    }

    return this.makeMove(from, to, promotionPiece || 'q');
  }

  public resolvePromotion(piece: PieceSymbol): boolean {
    if (!this.pendingPromotion) return false;
    const { from, to } = this.pendingPromotion;
    this.pendingPromotion = null;
    return this.makeMove(from, to, piece);
  }

  public makeMove(from: Square, to: Square, promotion: PieceSymbol = 'q', playSound: boolean = true): boolean {
    try {
      const piece = this.game.get(from);
      const isCastling = piece?.type === 'k' && Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) === 2;

      const move = this.game.move({
        from,
        to,
        promotion,
      });

      if (move) {
        this.selectedSquare = null;
        this.pendingPromotion = null;
        const record: MoveRecord = {
          san: move.san,
          from: move.from as Square,
          to: move.to as Square,
          piece: move.piece,
          color: move.color,
          captured: move.captured,
          promotion: move.promotion,
          fen: this.game.fen(),
        };
        this.moveHistory.push(record);
        this.historyStack.push({ fen: this.game.fen(), lastMove: { from, to } });

        if (playSound) {
          if (this.game.inCheck()) {
            audioManager.play('check');
          } else if (move.captured) {
            audioManager.play('capture');
          } else if (isCastling) {
            audioManager.play('castle');
          } else {
            audioManager.play('move');
          }
        }

        this.notify();
        return true;
      }
    } catch {
      // Illegal move
    }

    if (playSound) {
      audioManager.play('illegal');
    }
    return false;
  }

  public makeSanMove(san: string, playSound: boolean = true): boolean {
    try {
      const move = this.game.move(san);
      if (move) {
        this.selectedSquare = null;
        this.pendingPromotion = null;
        const record: MoveRecord = {
          san: move.san,
          from: move.from as Square,
          to: move.to as Square,
          piece: move.piece,
          color: move.color,
          captured: move.captured,
          promotion: move.promotion,
          fen: this.game.fen(),
        };
        this.moveHistory.push(record);
        this.historyStack.push({
          fen: this.game.fen(),
          lastMove: { from: move.from as Square, to: move.to as Square },
        });

        if (playSound) {
          if (this.game.inCheck()) {
            audioManager.play('check');
          } else if (move.captured) {
            audioManager.play('capture');
          } else {
            audioManager.play('move');
          }
        }

        this.notify();
        return true;
      }
    } catch {
      // Illegal move
    }
    return false;
  }

  public undo(playSound: boolean = true): boolean {
    if (this.moveHistory.length === 0) return false;
    const undone = this.game.undo();
    if (undone) {
      this.selectedSquare = null;
      this.pendingPromotion = null;
      this.moveHistory.pop();
      this.historyStack.pop();
      if (playSound) {
        audioManager.play('move');
      }
      this.notify();
      return true;
    }
    return false;
  }

  public reset(playSound: boolean = false): void {
    this.game.reset();
    this.selectedSquare = null;
    this.pendingPromotion = null;
    this.moveHistory = [];
    this.historyStack = [{ fen: this.game.fen(), lastMove: null }];
    if (playSound) {
      audioManager.play('select');
    }
    this.notify();
  }

  public loadFen(fen: string, playSound: boolean = false): boolean {
    try {
      this.game.load(fen);
      this.selectedSquare = null;
      this.pendingPromotion = null;
      this.moveHistory = [];
      this.historyStack = [{ fen: this.game.fen(), lastMove: null }];
      if (playSound) {
        audioManager.play('select');
      }
      this.notify();
      return true;
    } catch {
      // Invalid FEN
    }
    return false;
  }

  public getPieceAt(square: Square) {
    return this.game.get(square);
  }

  public getBoard() {
    return this.game.board();
  }

  public getLegalMovesForSquare(square: Square): Move[] {
    return this.game.moves({ square, verbose: true });
  }

  public isSquareAttacked(square: Square, color: Color): boolean {
    return this.game.isAttacked(square, color);
  }
}

/**
 * Multi-Session Manager:
 * Maintains independent controllers for each mode (lesson, opening, tactics, sandbox)
 * while routing active observer events.
 */
class ChessSessionManager {
  private sessions: Map<string, ChessController> = new Map();
  private activeId: string = 'sandbox';
  private activeListeners: Set<(controller: ChessController) => void> = new Set();

  constructor() {
    this.sessions.set('sandbox', new ChessController('sandbox'));
    this.sessions.set('lesson', new ChessController('lesson'));
    this.sessions.set('opening', new ChessController('opening'));
    this.sessions.set('tactics', new ChessController('tactics'));
    this.sessions.set('sparring', new ChessController('sparring'));
    this.sessions.set('endgame', new ChessController('endgame'));
    this.sessions.set('repertoire-training', new ChessController('repertoire-training'));
    this.sessions.set('game-analysis', new ChessController('game-analysis'));
    this.sessions.set('strategy', new ChessController('strategy'));
    this.sessions.set('checkmate', new ChessController('checkmate'));
    this.sessions.set('grandmaster', new ChessController('grandmaster'));
  }

  public getSession(id: string): ChessController {
    let controller = this.sessions.get(id);
    if (!controller) {
      controller = new ChessController(id);
      this.sessions.set(id, controller);
    }
    return controller;
  }

  public getActiveController(): ChessController {
    return this.getSession(this.activeId);
  }

  public getActiveId(): string {
    return this.activeId;
  }

  public setActiveSession(id: string): ChessController {
    if (this.activeId !== id) {
      this.activeId = id;
      const active = this.getSession(id);
      this.activeListeners.forEach(fn => fn(active));
    }
    return this.getActiveController();
  }

  public subscribeActive(listener: (controller: ChessController) => void): () => void {
    this.activeListeners.add(listener);
    listener(this.getActiveController());
    return () => this.activeListeners.delete(listener);
  }
}

export const sessionManager = new ChessSessionManager();

// Global backwards-compatible delegate pointing to active session
export const chessController = sessionManager.getActiveController();
