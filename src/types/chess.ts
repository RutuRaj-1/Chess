import { Square, PieceSymbol, Color, Move } from 'chess.js';

export type PieceColor = 'w' | 'b';
export type BoardOrientation = 'white' | 'black';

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
  isThreefoldRepetition?: boolean;
  isInsufficientMaterial?: boolean;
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
  orientation?: BoardOrientation;
  pendingPromotion?: { from: Square; to: Square } | null;
  interactiveColor?: Color | null;
  interactionLocked?: boolean;
}

export interface MoveAnnotation {
  moveSan: string;
  moveUci?: string;
  fenAfter: string;
  title?: string;
  explanation: string;
  threats?: string;
  plans?: string;
  commonMistakes?: string;
}

export interface OpeningVariation {
  id: string;
  name: string;
  eco: string;
  moves: string[]; // array of SAN strings e.g. ["e4", "e5", "Nf3", "Nc6", "Bc4"]
  fen: string;
  description: string;
  parentVariationId?: string;
  annotations?: Record<number, MoveAnnotation>;
  tacticalIdeas?: string[];
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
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

export interface PuzzleStep {
  playerMove: string; // SAN
  opponentResponse?: string; // SAN
  explanation: string;
}

export interface TacticalPuzzle {
  id: string;
  title: string;
  motif: 'Fork' | 'Pin' | 'Skewer' | 'Discovered Attack' | 'Back-Rank Tactic' | 'Deflection' | 'Double Attack';
  fen: string;
  turn: Color;
  solution: PuzzleStep[];
  hint1: string; // Motif clue
  hint2: string; // Target piece / square clue
  hint3: string; // Key move hint
  explanation: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  source: string;
  verificationStatus: 'verified' | 'draft';
}

// Engine Analysis Types
export type EngineStatus = 'unloaded' | 'loading' | 'ready' | 'analyzing' | 'error';

export interface CandidateLine {
  multipv: number;
  depth: number;
  scoreCp?: number;
  scoreMate?: number;
  winProbability?: number;
  moveUci: string;
  moveSan?: string;
  pvUci: string[];
  pvSan: string[];
}

export interface EngineMetadata {
  name: string;
  version: string;
  build: string;
  license: string;
  sourceUrl: string;
  workerPath: string;
  nnueNetwork: string;
  supportsLimitStrength: boolean;
  supportsMultiPv: boolean;
  eloRange: { min: number; max: number } | null;
  skillLevelRange: { min: number; max: number } | null;
  discoveredOptions: string[];
}

export interface EngineAnalysis {
  depth: number;
  seldepth?: number;
  scoreCp?: number; // Centipawns relative to White (+ White is winning, - Black is winning)
  scoreMate?: number; // Mate in N relative to White (+ White mates, - Black mates)
  winProbability?: number; // 0% to 100% for White
  bestMoveUci?: string;
  bestMoveSan?: string;
  pvUci: string[];
  pvSan: string[];
  candidateLines?: CandidateLine[];
  nodes?: number;
  nps?: number;
  timeMs?: number;
}
