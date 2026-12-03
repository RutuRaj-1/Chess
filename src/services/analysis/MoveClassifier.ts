// MoveClassifier — Phase 4 Module A2
// Perspective-consistent evaluation loss calculation, mate-score handling,
// configurable move quality heuristics, and critical moment filtering.

import { Color, Chess } from 'chess.js';
import {
  ClassificationThresholds,
  CriticalMoment,
  DEFAULT_CLASSIFICATION_THRESHOLDS,
  ImportedMoveRecord,
  MoveClassification,
  PerspectiveScore,
  PlyEvaluation,
} from '../../types/analysis';
import { EngineAnalysis } from '../../types/chess';

/**
 * Normalizes EngineAnalysis into a White-relative PerspectiveScore.
 */
export function toPerspectiveScore(analysis: EngineAnalysis): PerspectiveScore {
  return {
    scoreCp: analysis.scoreCp,
    scoreMate: analysis.scoreMate,
    winProbability: analysis.winProbability ?? 50,
  };
}

/**
 * Computes mover-relative signed score in bounded heuristic centipawn units ONLY
 * for non-mate comparisons or mate-vs-non-mate ordering, while explicitly preserving
 * `isMateSwing` so mate scores are never silently treated as ordinary centipawns.
 */
export function toMoverExpectationValue(score: PerspectiveScore, mover: Color): {
  cpNumeric: number;
  mateInForMover?: number;
} {
  const sign = mover === 'w' ? 1 : -1;

  if (score.scoreMate !== undefined) {
    const mateForMover = score.scoreMate * sign;
    // Large sentinel purely for relative ordering (+ winning mate, - losing mate)
    const cpNumeric = mateForMover > 0 ? 10000 - Math.min(99, mateForMover) * 20 : -10000 + Math.min(99, Math.abs(mateForMover)) * 20;
    return { cpNumeric, mateInForMover: mateForMover };
  }

  return { cpNumeric: (score.scoreCp ?? 0) * sign };
}

/**
 * Computes evaluation loss from the mover's perspective.
 * Evaluation scores passed in MUST be White-relative (matching UCIParser contract).
 */
export function computeMoverEvaluationLoss(
  evalBefore: PerspectiveScore,
  evalAfter: PerspectiveScore,
  mover: Color
): { cpLossMover: number; isMateSwing: boolean; missedMate: boolean; blunderedIntoMate: boolean } {
  const before = toMoverExpectationValue(evalBefore, mover);
  const after = toMoverExpectationValue(evalAfter, mover);

  const missedMate =
    before.mateInForMover !== undefined &&
    before.mateInForMover > 0 &&
    (after.mateInForMover === undefined || after.mateInForMover <= 0);

  const blunderedIntoMate =
    (before.mateInForMover === undefined || before.mateInForMover > 0) &&
    after.mateInForMover !== undefined &&
    after.mateInForMover < 0;

  const isMateSwing = missedMate || blunderedIntoMate;

  // Bounded heuristic loss in centipawns so accuracy/graph stays sensible while preserving isMateSwing
  const rawDiff = before.cpNumeric - after.cpNumeric;
  const boundedLoss = Math.max(0, Math.min(1500, Math.round(rawDiff)));

  return {
    cpLossMover: boundedLoss,
    isMateSwing,
    missedMate,
    blunderedIntoMate,
  };
}

/**
 * Heuristic move quality classification.
 * NOTE: Evaluation loss alone does not measure human thinking quality cleanly
 * (e.g., complex positions, practical time pressure, or mutually unclear tactics).
 */
export function classifyMove(
  playedUci: string,
  bestMoveUci: string,
  evalBefore: PerspectiveScore,
  evalAfter: PerspectiveScore,
  mover: Color,
  isForced: boolean,
  thresholds: ClassificationThresholds = DEFAULT_CLASSIFICATION_THRESHOLDS
): {
  classification: MoveClassification;
  cpLossMover: number;
  isMateSwing: boolean;
  missedMate: boolean;
  blunderedIntoMate: boolean;
} {
  if (isForced) {
    return {
      classification: 'forced',
      cpLossMover: 0,
      isMateSwing: false,
      missedMate: false,
      blunderedIntoMate: false,
    };
  }

  const lossInfo = computeMoverEvaluationLoss(evalBefore, evalAfter, mover);

  // Mate-specific classifications are handled separately from pure CP thresholds
  if (lossInfo.blunderedIntoMate) {
    return { classification: 'blunder', ...lossInfo };
  }
  if (lossInfo.missedMate) {
    // If mover dropped from winning mate to losing/drawish vs merely missing a faster mate while still crushing
    const stillWinning = (evalAfter.scoreCp ?? 0) * (mover === 'w' ? 1 : -1) >= 400 || (lossInfo.cpLossMover < 300);
    return {
      classification: stillWinning && lossInfo.cpLossMover < 250 ? 'mistake' : 'blunder',
      ...lossInfo,
    };
  }

  if (playedUci === bestMoveUci || lossInfo.cpLossMover <= 5) {
    return { classification: 'best', ...lossInfo };
  }
  if (lossInfo.cpLossMover <= thresholds.excellentMaxCpLoss) {
    return { classification: 'excellent', ...lossInfo };
  }
  if (lossInfo.cpLossMover <= thresholds.goodMaxCpLoss) {
    return { classification: 'good', ...lossInfo };
  }
  if (lossInfo.cpLossMover <= thresholds.inaccuracyMaxCpLoss) {
    return { classification: 'inaccuracy', ...lossInfo };
  }
  if (lossInfo.cpLossMover <= thresholds.mistakeMaxCpLoss) {
    return { classification: 'mistake', ...lossInfo };
  }
  return { classification: 'blunder', ...lossInfo };
}

/**
 * Filters plies into meaningful CriticalMoment records without surfacing every routine move.
 */
export function isCriticalPly(
  ply: PlyEvaluation,
  thresholds: ClassificationThresholds = DEFAULT_CLASSIFICATION_THRESHOLDS
): boolean {
  if (ply.isForced) return false;
  if (ply.isMateSwing) return true;
  if (ply.classification === 'blunder' || ply.classification === 'mistake') return true;
  if (ply.cpLossMover >= thresholds.criticalCpLossThreshold) return true;
  // Highlight rare opening inaccuracies that swing advantage early
  if (ply.ply <= 14 && ply.classification === 'inaccuracy' && ply.cpLossMover >= 85) return true;
  return false;
}

export function buildCriticalSummary(
  move: ImportedMoveRecord,
  plyEval: PlyEvaluation
): string {
  const sideLabel = move.color === 'w' ? 'White' : 'Black';
  if (plyEval.isMateSwing && plyEval.evalBefore.scoreMate !== undefined && Math.sign(plyEval.evalBefore.scoreMate) === (move.color === 'w' ? 1 : -1)) {
    return `${sideLabel} missed a forced checkmate continuation with ${move.san}. Engine recommends ${plyEval.bestMoveSan}.`;
  }
  if (plyEval.isMateSwing) {
    return `${sideLabel} walked into a mating net after ${move.san}; ${plyEval.bestMoveSan} kept the king safe.`;
  }
  const pawnsLost = (plyEval.cpLossMover / 100).toFixed(2);
  if (plyEval.ply <= 14) {
    return `Opening inflection point: ${move.san} conceded ~${pawnsLost} pawns of evaluation vs ${plyEval.bestMoveSan}.`;
  }
  try {
    const chess = new Chess(move.fenBefore);
    const totalPieces = chess.board().flat().filter(Boolean).length;
    if (totalPieces <= 10) {
      return `Endgame turning point: ${move.san} lost ~${pawnsLost} evaluation units; ${plyEval.bestMoveSan} was stronger.`;
    }
  } catch {
    // ignore
  }
  return `${sideLabel} played ${move.san} (${plyEval.classification}), losing ~${pawnsLost} evaluation units compared to ${plyEval.bestMoveSan}.`;
}
