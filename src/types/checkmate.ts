// Checkmate Vault types — Phase 4 Module C

import { Color } from 'chess.js';
import { StrategicAnnotation, SquareMarker } from './overlays';

export type CheckmateCategory =
  | 'Basic Patterns'
  | 'Recognisable Tactical Mates'
  | 'Attacking Patterns';

export type CheckmateExerciseMode =
  | 'find-mate'
  | 'multi-move-combo'
  | 'defend-mate';

export interface CheckmateStep {
  /** All acceptable winning/defensive moves in SAN for this ply (mainline first) */
  acceptableMoves: string[];
  /** Forced or principled opponent reply if not yet terminal */
  opponentResponse?: string;
  explanation: string;
}

export interface CheckmatePatternLesson {
  id: string;
  patternName: string;
  category: CheckmateCategory;
  mode: CheckmateExerciseMode;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  startingFen: string;
  sideToSolve: Color;
  /** Multi-step sequence ending in checkmate (or defensive survival if mode === 'defend-mate') */
  steps: CheckmateStep[];
  /** Multiple-choice recognition options (includes patternName) */
  recognitionChoices: string[];
  defensiveAlternativesNote: string;
  explanation: string;
  hints: [string, string, string];
  visualAnnotations?: {
    annotations?: StrategicAnnotation[];
    markers?: SquareMarker[];
  };
  verificationStatus: 'verified' | 'draft';
  source: string;
}
