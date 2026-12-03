// Strategy Chamber types — Phase 4 Module B

import { Color, Square } from 'chess.js';
import { OverlayArrow, SquareMarker, StrategicAnnotation } from './overlays';

export type StrategyCategory =
  | 'Pawn Structures'
  | 'Weak and Strong Squares'
  | 'Files and Diagonals'
  | 'Piece Activity'
  | 'Positional Plans'
  | 'Positional Evaluation';

export interface CandidateStrategicPlan {
  id: string;
  label: string;
  verdict: 'recommended' | 'reasonable' | 'inaccurate';
  reasoning: string;
  /** Optional demo sequence in SAN to play out on the board */
  demoMoves?: string[];
}

export interface StrategyExercise {
  prompt: string;
  /** All objectively strong/acceptable SAN moves for this strategic goal */
  acceptableMoves: string[];
  opponentResponse?: string;
  hint: string;
  successFeedback: string;
}

export interface StrategyLesson {
  id: string;
  name: string;
  category: StrategyCategory;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  startingFen: string;
  playerColor: Color;
  coreConcept: string;
  strategicObjective: string;
  importantSquares: Square[];
  relevantPieces: string[];
  candidatePlans: CandidateStrategicPlan[];
  visualAnnotations: {
    annotations: StrategicAnnotation[];
    arrows: OverlayArrow[];
    markers: SquareMarker[];
  };
  exercise: StrategyExercise;
  explanation: string;
  source: string;
  verificationStatus: 'verified' | 'draft';
}
