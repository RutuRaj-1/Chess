import { Chess, Square, Move, Color, PieceSymbol } from 'chess.js';
import { ChessGameState, MoveRecord } from '../types/chess';

export type ChessStateListener = (state: ChessGameState) => void;

class ChessController {
  private game: Chess;
  private listeners: Set<ChessStateListener> = new Set();
  private selectedSquare: Square | null = null;
  private moveHistory: MoveRecord[] = [];
  private historyStack: { fen: string; lastMove: { from: Square; to: Square } | null }[] = [];
  private redoStack: string[] = [];

  constructor() {
    this.game = new Chess();
    this.historyStack.push({ fen: this.game.fen(), lastMove: null });
  }

  public getState(): ChessGameState {
    const history = this.game.history({ verbose: true });
    
    // Compute captured pieces
    const capturedWhite: PieceSymbol[] = [];
    const capturedBlack: PieceSymbol[] = [];
    for (const m of history) {
      if (m.captured) {
        if (m.color === 'w') {
          // White captured a black piece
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
      isDraw: this.game.isDraw(),
      isGameOver: this.game.isGameOver(),
      moveHistory: this.moveHistory,
      historySan: this.game.history(),
      lastMove,
      selectedSquare: this.selectedSquare,
      legalMovesForSelected,
      capturedWhite,
      capturedBlack,
      halfMoves: this.game.moveNumber(),
      fullMoves: Math.floor((this.moveHistory.length / 2) + 1),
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
    if (this.selectedSquare === square) {
      this.selectedSquare = null;
    } else if (square) {
      const piece = this.game.get(square);
      if (piece && piece.color === this.game.turn()) {
        this.selectedSquare = square;
      } else if (this.selectedSquare) {
        // Try to move from previous selection to this square
        const moved = this.makeMove(this.selectedSquare, square);
        if (!moved) {
          this.selectedSquare = null;
        }
      } else {
        this.selectedSquare = null;
      }
    } else {
      this.selectedSquare = null;
    }
    this.notify();
  }

  public makeMove(from: Square, to: Square, promotion: PieceSymbol = 'q'): boolean {
    try {
      const move = this.game.move({
        from,
        to,
        promotion,
      });

      if (move) {
        this.selectedSquare = null;
        this.redoStack = [];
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
        this.notify();
        return true;
      }
    } catch {
      // Illegal move
    }
    return false;
  }

  public makeSanMove(san: string): boolean {
    try {
      const move = this.game.move(san);
      if (move) {
        this.selectedSquare = null;
        this.redoStack = [];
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
        this.notify();
        return true;
      }
    } catch {
      // Illegal move
    }
    return false;
  }

  public undo(): boolean {
    if (this.moveHistory.length === 0) return false;
    const undone = this.game.undo();
    if (undone) {
      this.selectedSquare = null;
      this.moveHistory.pop();
      this.historyStack.pop();
      this.notify();
      return true;
    }
    return false;
  }

  public reset(): void {
    this.game.reset();
    this.selectedSquare = null;
    this.moveHistory = [];
    this.historyStack = [{ fen: this.game.fen(), lastMove: null }];
    this.redoStack = [];
    this.notify();
  }

  public loadFen(fen: string): boolean {
    try {
      this.game.load(fen);
      this.selectedSquare = null;
      this.moveHistory = [];
      this.historyStack = [{ fen: this.game.fen(), lastMove: null }];
      this.redoStack = [];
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

// Global shared singleton for the application
export const chessController = new ChessController();
