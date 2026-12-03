import { Square } from 'chess.js';
import { OverlayArrow, SquareMarker, StrategicAnnotation } from './overlays';

export type EndgameCategory = 'King & Pawn' | 'Rook Endgames' | 'Checkmate Training';

export type EndgameObjective =
  | 'promote-pawn'
  | 'deliver-checkmate'
  | 'reach-key-square'
  | 'hold-draw'
  | 'build-bridge'
  | 'opposition';

export interface EndgameMoveBranch {
  /** Move in SAN notation (e.g. "Ke4") */
  san: string;
  /** Marks the primary recommended technique move */
  isIdeal?: boolean;
  /** Educational explanation displayed when this move is played */
  explanation: string;
  /** Opponent's practical response in SAN after this player move */
  opponentResponse?: string;
  /** Node ID to transition to after opponentResponse (omit if completesLesson=true) */
  nextNodeId?: string;
  /** Explicitly completes the lesson if the objective condition is satisfied */
  completesLesson?: boolean;
}

export interface EndgameLessonNode {
  id: string;
  /** Exact FEN before player's move at this node */
  fen: string;
  /** Progressive 5-level hints tailored to this position */
  hints: {
    level1StrategicObjective: string;
    level2ImportantSquares: string;
    level3PieceAndPlan: string;
    level4CandidateMove: string;
    level5FullContinuation: string;
  };
  /** Visual teaching metadata rendered on Phaser via BoardOverlayManager */
  importantSquares: Square[];
  teachingMarkers?: SquareMarker[];
  teachingArrows?: OverlayArrow[];
  teachingAnnotations?: StrategicAnnotation[];
  /** Multiple acceptable player continuations with branch-specific replies */
  acceptableMoves: EndgameMoveBranch[];
  /** Constructive feedback if player deviates from acceptable technique */
  mistakeFeedback: string;
}

export interface EndgameLesson {
  id: string;
  title: string;
  subtitle: string;
  category: EndgameCategory;
  technique: string;
  objective: EndgameObjective;
  objectiveDescription: string;
  requiredTechnique: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Master';
  /** Starting FEN */
  initialFen: string;
  /** Side controlled by learner */
  playerColor: 'white' | 'black';
  /** Optional target promotion or key square(s) used by goal validation */
  goalKeySquares?: Square[];
  rootNodeId: string;
  nodes: Record<string, EndgameLessonNode>;
  successMessage: string;
  conceptExplanation: string;
  verificationStatus: 'verified' | 'provisional';
  sources: string[];
}

export type EndgameMasteryStatus = 'unstarted' | 'practicing' | 'mastered';

export interface EndgameProgressEntry {
  lessonId: string;
  attempts: number;
  correctMoves: number;
  mistakes: number;
  repeatedMistakes: number;
  hintsUsed: number;
  completions: number;
  accuracyPercent: number;
  masteryStatus: EndgameMasteryStatus;
  lastPracticedAt: string;
}
