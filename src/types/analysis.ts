// Phase 4 Module A: Personal Game Analysis Laboratory Types

import { Square, Color, PieceSymbol } from 'chess.js';

export type GameSourceFormat = 'pgn' | 'chesscom' | 'lichess' | 'sparring';

export interface GameHeaders {
  Event?: string;
  Site?: string;
  Date?: string;
  Round?: string;
  White: string;
  Black: string;
  WhiteElo?: string;
  BlackElo?: string;
  Result: string;
  TimeControl?: string;
  ECO?: string;
  Opening?: string;
  FEN?: string;
  SetUp?: string;
  extraHeaders?: Record<string, string>;
}

export interface ImportedMoveRecord {
  ply: number; // 1-based ply index
  moveNumber: number; // 1-based full move number
  color: Color;
  san: string;
  from: Square;
  to: Square;
  uci: string;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  fenBefore: string;
  fenAfter: string;
  comment?: string;
  nags?: string[];
  variations?: string[][]; // SAN variation sequences attached to this move
}

export interface ImportedGame {
  id: string;
  title: string;
  sourceFormat: GameSourceFormat;
  originalPgn: string;
  headers: GameHeaders;
  startingFen: string;
  moves: ImportedMoveRecord[];
  result: string;
  totalPlies: number;
  importWarnings: string[];
  createdAt: string;
  updatedAt: string;
  tags: string[];
}

export interface ParsedPgnGameResult {
  valid: boolean;
  game?: Omit<ImportedGame, 'id' | 'createdAt' | 'updatedAt'>;
  errors: string[];
  warnings: string[];
  rawPgn: string;
  previewLabel: string;
}

export interface PgnImportBatchPreview {
  totalDetected: number;
  validGames: ParsedPgnGameResult[];
  invalidGames: ParsedPgnGameResult[];
}

// ─── Module A2: Automated Engine Analysis Pipeline ────────────────────────────

export type AnalysisMode = 'quick' | 'standard' | 'deep';

export interface AnalysisModeConfig {
  id: AnalysisMode;
  label: string;
  depth: number;
  movetimeMs: number;
  multiPv: number;
  description: string;
}

export const ANALYSIS_MODE_CONFIGS: Record<AnalysisMode, AnalysisModeConfig> = {
  quick: {
    id: 'quick',
    label: 'Quick Review',
    depth: 8,
    movetimeMs: 250,
    multiPv: 2,
    description: 'Lower search budget (~depth 8 / 250ms per ply) for rapid blunder scans.',
  },
  standard: {
    id: 'standard',
    label: 'Standard Review',
    depth: 12,
    movetimeMs: 650,
    multiPv: 3,
    description: 'Balanced search budget (~depth 12 / 650ms per ply) with 3 candidate lines.',
  },
  deep: {
    id: 'deep',
    label: 'Deep Laboratory',
    depth: 16,
    movetimeMs: 1400,
    multiPv: 3,
    description: 'Higher search budget (~depth 16 / 1400ms per ply) for detailed tactical lines.',
  },
};

export type MoveClassification =
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'
  | 'forced';

export interface ClassificationThresholds {
  /** Max mover-relative centipawn loss for "Best" when not literally top engine choice (or 0 for exact best) */
  excellentMaxCpLoss: number;
  goodMaxCpLoss: number;
  inaccuracyMaxCpLoss: number;
  mistakeMaxCpLoss: number;
  /** Critical moment minimum evaluation loss (mover perspective, cp) */
  criticalCpLossThreshold: number;
}

export const DEFAULT_CLASSIFICATION_THRESHOLDS: ClassificationThresholds = {
  excellentMaxCpLoss: 20,
  goodMaxCpLoss: 55,
  inaccuracyMaxCpLoss: 120,
  mistakeMaxCpLoss: 250,
  criticalCpLossThreshold: 110,
};

export interface PerspectiveScore {
  scoreCp?: number; // White-relative centipawns
  scoreMate?: number; // White-relative mate in N (+ White mates, - Black mates)
  winProbability: number; // White win % [1..99]
}

export interface PlyEvaluation {
  ply: number;
  moveNumber: number;
  sideToMove: Color;
  playedSan: string;
  playedUci: string;
  fenBefore: string;
  fenAfter: string;
  evalBefore: PerspectiveScore; // White-relative
  evalAfter: PerspectiveScore; // White-relative
  /** Positive loss from the mover's perspective (>= 0, heuristic bounded for mate swings) */
  cpLossMover: number;
  /** True if move missed a forced mate or walked into mate */
  isMateSwing: boolean;
  bestMoveUci: string;
  bestMoveSan: string;
  pvUci: string[];
  pvSan: string[];
  candidateLines?: {
    multipv: number;
    moveUci: string;
    moveSan?: string;
    scoreCp?: number;
    scoreMate?: number;
    pvSan: string[];
  }[];
  depth: number;
  timeMs: number;
  engineVersion: string;
  mode: AnalysisMode;
  classification: MoveClassification;
  isForced: boolean;
}

export type MistakeConcept =
  | 'Fork'
  | 'Pin'
  | 'Skewer'
  | 'Discovered Attack'
  | 'Back-Rank Weakness'
  | 'Hanging Piece'
  | 'Weak King'
  | 'Missed Defence'
  | 'Pawn Structure Weakness'
  | 'Poor King Activity'
  | 'Incorrect Exchange'
  | 'Endgame Technique'
  | 'Opening Development'
  | 'Tactical Combination'
  | 'Missed Checkmate';

export interface CriticalMoment {
  id: string;
  gameId: string;
  ply: number;
  moveNumber: number;
  sideToMove: Color;
  fenBefore: string;
  playedSan: string;
  bestMoveSan: string;
  bestMoveUci: string;
  evalBefore: PerspectiveScore;
  evalAfter: PerspectiveScore;
  cpLossMover: number;
  isMateSwing: boolean;
  pvSan: string[];
  pvUci: string[];
  classification: MoveClassification;
  conceptTags: MistakeConcept[];
  explanationStatus: 'auto-heuristic' | 'curated';
  summary: string;
}

export interface SuggestedPuzzle {
  id: string;
  sourceGameId: string;
  sourcePly: number;
  moveNumber: number;
  fen: string;
  solvingSide: Color;
  playedMistakeSan: string;
  expectedMoveSan: string;
  continuationSan: string[];
  continuationUci: string[];
  conceptTags: MistakeConcept[];
  explanation: string;
  status: 'draft' | 'saved' | 'practised' | 'dismissed';
  validationStatus: 'verified-draft';
  createdAt: string;
}

export interface GameAnalysisRecord {
  gameId: string;
  mode: AnalysisMode;
  engineVersion: string;
  thresholds: ClassificationThresholds;
  completedAt: string;
  plies: PlyEvaluation[];
  criticalMoments: CriticalMoment[];
  suggestedPuzzles: SuggestedPuzzle[];
  whiteSummary: {
    accuracyHeuristic: number;
    best: number;
    excellent: number;
    good: number;
    inaccuracy: number;
    mistake: number;
    blunder: number;
  };
  blackSummary: {
    accuracyHeuristic: number;
    best: number;
    excellent: number;
    good: number;
    inaccuracy: number;
    mistake: number;
    blunder: number;
  };
}

export interface AnalysisJobProgress {
  jobId: string;
  gameId: string;
  mode: AnalysisMode;
  status: 'idle' | 'initializing' | 'running' | 'completed' | 'cancelled' | 'error';
  currentPly: number;
  completedPlies: number;
  totalPlies: number;
  percent: number;
  error?: string;
}
