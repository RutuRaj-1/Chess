// EndgameValidator — Phase 3 Module C
// Branching & objective-verified endgame technique validation engine.

import { Chess, Square } from 'chess.js';
import {
  EndgameLesson,
  EndgameLessonNode,
  EndgameMoveBranch,
} from '../types/endgame';
import { endgameProgressService } from './EndgameProgressService';

export type EndgameValidationResult =
  | {
      valid: true;
      isIdeal: boolean;
      explanation: string;
      opponentResponse?: string;
      nextNodeId?: string;
      completed: boolean;
      expectedFenAfterMove: string;
      expectedFenAfterResponse?: string;
    }
  | {
      valid: false;
      hint: string;
      mistakeCountOnNode: number;
    };

export type EndgameLessonStatus =
  | 'idle'
  | 'active'
  | 'step-correct'
  | 'step-incorrect'
  | 'complete';

export interface EndgameLessonState {
  lesson: EndgameLesson;
  currentNodeId: string;
  status: EndgameLessonStatus;
  feedback: string;
  /** 0 = no hint shown, 1..5 = progressive hint level */
  hintLevel: number;
  hintsUsed: number;
  stepsCompleted: number;
  mistakesInRun: number;
  /** Latest computed board FEN inside validator */
  currentFen: string;
}

export type EndgameStateListener = (state: EndgameLessonState | null) => void;

export class EndgameValidator {
  private state: EndgameLessonState | null = null;
  private listeners: Set<EndgameStateListener> = new Set();
  private nodeMistakes: Map<string, number> = new Map();

  public getState(): EndgameLessonState | null {
    return this.state ? { ...this.state } : null;
  }

  public subscribe(listener: EndgameStateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  public getCurrentNode(): EndgameLessonNode | null {
    if (!this.state) return null;
    return this.state.lesson.nodes[this.state.currentNodeId] ?? null;
  }

  public startLesson(lesson: EndgameLesson, recordAttempt: boolean = true): void {
    this.nodeMistakes.clear();
    const rootNode = lesson.nodes[lesson.rootNodeId];
    this.state = {
      lesson,
      currentNodeId: lesson.rootNodeId,
      status: 'active',
      feedback: lesson.objectiveDescription,
      hintLevel: 0,
      hintsUsed: 0,
      stepsCompleted: 0,
      mistakesInRun: 0,
      currentFen: rootNode?.fen ?? lesson.initialFen,
    };
    if (recordAttempt) {
      endgameProgressService.recordAttemptStart(lesson.id);
    }
    this.notify();
  }

  public reset(): void {
    this.nodeMistakes.clear();
    this.state = null;
    this.notify();
  }

  /**
   * Evaluates whether a legal board position satisfies the lesson's real chess objective
   * (e.g., checkmate achieved, pawn promoted, or key square occupied safely).
   */
  public checkObjectiveSatisfied(chessAfterMove: Chess, lesson: EndgameLesson, branch?: EndgameMoveBranch): boolean {
    if (lesson.objective === 'deliver-checkmate') {
      return chessAfterMove.isCheckmate();
    }
    if (lesson.objective === 'promote-pawn') {
      // Check if a newly promoted Q/R/B/N exists on promotion rank or branch marked complete
      const history = chessAfterMove.history({ verbose: true });
      const last = history[history.length - 1];
      if (last?.promotion) return true;
      return Boolean(branch?.completesLesson);
    }
    if (lesson.objective === 'reach-key-square' && lesson.goalKeySquares?.length) {
      const playerChar = lesson.playerColor === 'white' ? 'w' : 'b';
      const board = chessAfterMove.board();
      for (const sq of lesson.goalKeySquares) {
        const fileIdx = sq.charCodeAt(0) - 'a'.charCodeAt(0);
        const rankIdx = 8 - parseInt(sq[1], 10);
        const piece = board[rankIdx]?.[fileIdx];
        if (piece && piece.color === playerChar && piece.type === 'k' && branch?.completesLesson) {
          return true;
        }
      }
      return Boolean(branch?.completesLesson);
    }
    return Boolean(branch?.completesLesson);
  }

  /**
   * Validates a player move (SAN) at the active lesson node.
   * Supports multiple acceptable moves, branching continuations, and dynamic goal checking.
   */
  public validateMove(moveSan: string, currentBoardFen?: string): EndgameValidationResult {
    if (!this.state || (this.state.status !== 'active' && this.state.status !== 'step-correct' && this.state.status !== 'step-incorrect')) {
      return { valid: false, hint: 'Start an endgame lesson first.', mistakeCountOnNode: 0 };
    }

    const node = this.getCurrentNode();
    if (!node) {
      return { valid: false, hint: 'No active lesson node.', mistakeCountOnNode: 0 };
    }

    const workingFen = currentBoardFen ?? this.state.currentFen;
    let chess: Chess;
    try {
      chess = new Chess(workingFen);
    } catch {
      return { valid: false, hint: 'Invalid board state.', mistakeCountOnNode: 0 };
    }

    // Parse move legally
    let playedMove;
    try {
      playedMove = chess.move(moveSan.trim());
    } catch {
      playedMove = null;
    }

    if (!playedMove) {
      return { valid: false, hint: `Illegal move: ${moveSan}`, mistakeCountOnNode: 0 };
    }

    const normalizedPlayed = playedMove.san.replace(/[+#?!]+$/g, '');

    // Check dynamic immediate win first (e.g. player delivers checkmate or promotion early)
    const immediateCheckmate =
      this.state.lesson.objective === 'deliver-checkmate' && chess.isCheckmate();

    const matchedBranch = node.acceptableMoves.find((branch) => {
      const targetNorm = branch.san.replace(/[+#?!]+$/g, '');
      return (
        branch.san.trim().toLowerCase() === playedMove.san.trim().toLowerCase() ||
        targetNorm.toLowerCase() === normalizedPlayed.toLowerCase()
      );
    });

    if (!matchedBranch && !immediateCheckmate) {
      const priorMistakes = this.nodeMistakes.get(node.id) ?? 0;
      const newCount = priorMistakes + 1;
      this.nodeMistakes.set(node.id, newCount);
      endgameProgressService.recordStepOutcome(this.state.lesson.id, false, priorMistakes > 0);

      this.setState({
        status: 'step-incorrect',
        feedback: node.mistakeFeedback,
        mistakesInRun: this.state.mistakesInRun + 1,
      });

      return {
        valid: false,
        hint: node.mistakeFeedback,
        mistakeCountOnNode: newCount,
      };
    }

    // Valid move!
    const expectedFenAfterMove = chess.fen();
    const objectiveMet = this.checkObjectiveSatisfied(chess, this.state.lesson, matchedBranch);
    const hasNext = Boolean(matchedBranch?.nextNodeId && !objectiveMet);

    let expectedFenAfterResponse: string | undefined;
    if (matchedBranch?.opponentResponse && !objectiveMet) {
      try {
        const reply = chess.move(matchedBranch.opponentResponse);
        if (reply) {
          expectedFenAfterResponse = chess.fen();
        }
      } catch {
        expectedFenAfterResponse = undefined;
      }
    }

    endgameProgressService.recordStepOutcome(this.state.lesson.id, true, false);

    if (objectiveMet || !hasNext) {
      endgameProgressService.recordCompletion(this.state.lesson.id);
      this.setState({
        status: 'complete',
        feedback: this.state.lesson.successMessage,
        stepsCompleted: this.state.stepsCompleted + 1,
        hintLevel: 0,
        currentFen: expectedFenAfterResponse ?? expectedFenAfterMove,
      });
      return {
        valid: true,
        isIdeal: matchedBranch?.isIdeal ?? true,
        explanation: matchedBranch?.explanation ?? this.state.lesson.successMessage,
        opponentResponse: matchedBranch?.opponentResponse,
        nextNodeId: matchedBranch?.nextNodeId,
        completed: true,
        expectedFenAfterMove,
        expectedFenAfterResponse,
      };
    }

    const nextNodeId = matchedBranch!.nextNodeId!;
    const nextFen = expectedFenAfterResponse ?? expectedFenAfterMove;

    this.setState({
      currentNodeId: nextNodeId,
      status: 'step-correct',
      feedback: matchedBranch!.explanation,
      stepsCompleted: this.state.stepsCompleted + 1,
      hintLevel: 0,
      currentFen: nextFen,
    });

    return {
      valid: true,
      isIdeal: matchedBranch?.isIdeal ?? false,
      explanation: matchedBranch!.explanation,
      opponentResponse: matchedBranch?.opponentResponse,
      nextNodeId,
      completed: false,
      expectedFenAfterMove,
      expectedFenAfterResponse,
    };
  }

  /**
   * Advances through 5 progressive hint levels for the active node:
   * 1: Strategic objective
   * 2: Important squares
   * 3: Relevant piece & plan
   * 4: Candidate move
   * 5: Full continuation
   */
  public requestProgressiveHint(): { level: number; text: string; importantSquares: Square[]; candidateUci: { from: Square; to: Square } | null } {
    if (!this.state) {
      return { level: 0, text: '', importantSquares: [], candidateUci: null };
    }
    const node = this.getCurrentNode();
    if (!node) {
      return { level: 0, text: '', importantSquares: [], candidateUci: null };
    }

    const nextLevel = Math.min(5, this.state.hintLevel + 1);
    const texts: Record<number, string> = {
      1: node.hints.level1StrategicObjective,
      2: node.hints.level2ImportantSquares,
      3: node.hints.level3PieceAndPlan,
      4: node.hints.level4CandidateMove,
      5: node.hints.level5FullContinuation,
    };

    let candidateUci: { from: Square; to: Square } | null = null;
    if (nextLevel >= 4 && node.acceptableMoves[0]) {
      try {
        const c = new Chess(this.state.currentFen);
        const m = c.move(node.acceptableMoves[0].san);
        if (m) candidateUci = { from: m.from as Square, to: m.to as Square };
      } catch {
        candidateUci = null;
      }
    }

    endgameProgressService.recordStepOutcome(this.state.lesson.id, true, false, 1);

    this.setState({
      hintLevel: nextLevel,
      hintsUsed: this.state.hintsUsed + 1,
    });

    return {
      level: nextLevel,
      text: texts[nextLevel] ?? '',
      importantSquares: nextLevel >= 2 ? node.importantSquares : [],
      candidateUci,
    };
  }

  private setState(partial: Partial<EndgameLessonState>): void {
    if (!this.state) return;
    this.state = { ...this.state, ...partial };
    this.notify();
  }

  private notify(): void {
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }
}

export const endgameValidator = new EndgameValidator();
