// Personal Repertoire Builder types — Phase 3 Module D

export type RepertoireColor = 'w' | 'b';
export type RepertoireDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export const STANDARD_STARTING_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export interface RepertoireMoveNode {
  san: string;
  from: string;
  to: string;
  comment?: string;
  children: RepertoireMoveNode[];
}

export interface RepertoireBranch {
  id: string;
  name: string;
  /** Zero-based ply index in parent mainline where this branch diverges */
  branchAtPly: number;
  /** Continuation moves in SAN starting at `branchAtPly` */
  moves: string[];
  comment?: string;
  finalFen: string;
}

export interface RepertoireLine {
  id: string;
  name: string;
  openingFamily?: string;
  startingFen: string;
  /** Array of SAN moves from startingFen */
  moves: string[];
  branches: RepertoireBranch[];
  /** Optional per-ply annotations keyed by 0-based move index */
  moveAnnotations: Record<number, string>;
  personalNotes?: string;
  comment?: string;
  /** FEN after all mainline moves applied */
  finalFen: string;
  tags: string[];
  difficulty?: RepertoireDifficulty;
  isPreferred?: boolean;
  sourceOpeningId?: string;
}

export interface ReviewSchedule {
  lineId: string;
  lastReviewedAt?: string;
  /** ISO date string of next scheduled review */
  nextReviewAt: string;
  attempts: number;
  successfulRecalls: number;
  repeatedMistakes: number;
  reviewCount: number;
  /** Accuracy percentage from 0.0 to 1.0 */
  successRate: number;
  /** Transparent SM-2-inspired ease multiplier (not clinically calibrated) */
  easeFactor: number;
  intervalDays: number;
}

export interface RepertoireEntry {
  id: string;
  title: string;
  color: RepertoireColor;
  openingFamily?: string;
  startingFen: string;
  description?: string;
  difficulty?: RepertoireDifficulty;
  tags: string[];
  lines: RepertoireLine[];
  createdAt: string;
  updatedAt: string;
}

export interface RepertoireStorageSchema {
  version: 2;
  repertoires: RepertoireEntry[];
  reviewSchedules: ReviewSchedule[];
}

export type TrainingMode = 'recall' | 'build' | 'review';

export interface TrainingSessionState {
  repertoireId: string;
  lineIndex: number;
  moveIndex: number;
  mode: TrainingMode;
  status: 'idle' | 'active' | 'correct' | 'incorrect' | 'complete';
  feedback: string;
  score: number;
  total: number;
}
