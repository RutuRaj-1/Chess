import { Square, PieceSymbol, Color, Move } from 'chess.js';

export type PieceColor = 'w' | 'b';

export interface MoveRecord {
  san: string;
  from: Square;
  to: Square;
  piece: PieceSymbol;
  color: Color;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  fen: string;
  comment?: string;
}

export interface ChessGameState {
  fen: string;
  pgn: string;
  turn: Color;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  isGameOver: boolean;
  moveHistory: MoveRecord[];
  historySan: string[];
  lastMove: { from: Square; to: Square } | null;
  selectedSquare: Square | null;
  legalMovesForSelected: Square[];
  capturedWhite: PieceSymbol[];
  capturedBlack: PieceSymbol[];
  halfMoves: number;
  fullMoves: number;
}

export interface OpeningVariation {
  id: string;
  name: string;
  moves: string[]; // array of SAN strings e.g. ["e4", "e5", "Nf3", "Nc6", "Bc4"]
  fen: string;
  description: string;
}

export interface OpeningEntry {
  id: string;
  name: string;
  eco: string;
  family: string;
  startingFen: string;
  mainline: string[];
  variations: OpeningVariation[];
  concepts: string[];
  explanation: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  tags: string[];
  verificationStatus: 'verified' | 'provisional';
}

export interface LessonStep {
  stepNumber: number;
  expectedMove: string; // SAN e.g. "e4"
  from: Square;
  to: Square;
  fenAfter: string;
  title: string;
  explanation: string;
  conceptHighlight: string;
  botResponse?: {
    move: string;
    from: Square;
    to: Square;
    fenAfter: string;
    explanation: string;
  };
}

export interface LessonData {
  id: string;
  title: string;
  subtitle: string;
  category: 'Opening' | 'Tactics' | 'Strategy' | 'Endgame';
  difficulty: 'Beginner' | 'Intermediate' | 'Master';
  initialFen: string;
  steps: LessonStep[];
}
