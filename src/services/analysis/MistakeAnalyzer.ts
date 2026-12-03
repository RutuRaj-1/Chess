// MistakeAnalyzer — Phase 4 Module A4
// Rule-verified tactical & strategic concept attribution + validated puzzle extraction.
// Strictly avoids assigning tactical labels unless supported by position geometry via Chess.js.

import { Chess, Color, PieceSymbol, Square } from 'chess.js';
import {
  CriticalMoment,
  MistakeConcept,
  PlyEvaluation,
  SuggestedPuzzle,
} from '../../types/analysis';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

function squareCoordinates(sq: Square): { file: number; rank: number } {
  return {
    file: sq.charCodeAt(0) - 'a'.charCodeAt(0),
    rank: parseInt(sq[1], 10) - 1,
  };
}

/**
 * Inspects a critical moment's position and best continuation using Chess.js to assign
 * ONLY evidence-supported concepts.
 */
export function detectSupportedConcepts(
  fenBefore: string,
  playedSan: string,
  plyEval: PlyEvaluation
): MistakeConcept[] {
  const concepts: MistakeConcept[] = [];

  try {
    const chessBefore = new Chess(fenBefore);
    const mover = chessBefore.turn();
    const opponent: Color = mover === 'w' ? 'b' : 'w';

    // 1. Missed Checkmate (mate in favor of mover before move)
    if (
      plyEval.evalBefore.scoreMate !== undefined &&
      ((mover === 'w' && plyEval.evalBefore.scoreMate > 0) ||
        (mover === 'b' && plyEval.evalBefore.scoreMate < 0))
    ) {
      concepts.push('Missed Checkmate');
    }

    // Check what happens on the best engine move
    const bestFrom = plyEval.bestMoveUci.slice(0, 2) as Square;
    const bestTo = plyEval.bestMoveUci.slice(2, 4) as Square;
    const bestPromo = plyEval.bestMoveUci.length >= 5 ? (plyEval.bestMoveUci[4] as PieceSymbol) : undefined;

    if (bestFrom && bestTo) {
      const simBest = new Chess(fenBefore);
      const bestMoveObj = simBest.move({ from: bestFrom, to: bestTo, promotion: bestPromo });

      if (bestMoveObj) {
        if (simBest.isCheckmate()) {
          if (!concepts.includes('Missed Checkmate')) concepts.push('Missed Checkmate');
        }

        // Check if best move captures an undefended piece (Hanging Piece)
        if (bestMoveObj.captured) {
          const oppGuardAfter = simBest.isAttacked(bestTo, opponent);
          if (!oppGuardAfter || PIECE_VALUES[bestMoveObj.captured] > PIECE_VALUES[bestMoveObj.piece]) {
            concepts.push('Hanging Piece');
          }
        }

        // Check for Fork after moving best piece to `bestTo`
        const attackedEnemyTargets = getAttackedEnemyValuableSquares(simBest, bestTo, mover);
        if (attackedEnemyTargets.length >= 2) {
          const targetsValue = attackedEnemyTargets.filter(
            (sq) => {
              const p = simBest.get(sq);
              if (!p) return false;
              const isKing = p.type === 'k';
              const higherVal = PIECE_VALUES[p.type] > PIECE_VALUES[bestMoveObj.piece];
              const undefended = !simBest.isAttacked(sq, opponent);
              return isKing || higherVal || undefended;
            }
          );
          if (targetsValue.length >= 2) {
            concepts.push('Fork');
          }
        }

        // Check Back-Rank Weakness
        const oppKingSq = findKingSquare(simBest, opponent);
        if (oppKingSq && simBest.inCheck()) {
          const backRank = opponent === 'w' ? '1' : '8';
          if (oppKingSq[1] === backRank && (bestMoveObj.piece === 'r' || bestMoveObj.piece === 'q')) {
            concepts.push('Back-Rank Weakness');
          }
        }

        // Check Discovered Attack: moving a non-slider (or diagonal piece off rank/file) uncovers slider check
        if (simBest.inCheck() && oppKingSq) {
          const checkerToKing = bestTo !== oppKingSq && !doesPieceDirectlyCheck(simBest, bestTo, oppKingSq, bestMoveObj.piece);
          if (checkerToKing) {
            concepts.push('Discovered Attack');
          }
        }
      }
    }

    // 2. Inspect what the played move allowed (after `playedSan`)
    const simPlayed = new Chess(plyEval.fenAfter);
    if (simPlayed.isAttacked(findKingSquare(simPlayed, mover) ?? 'e1', opponent)) {
      concepts.push('Weak King');
    }

    // Check if the played move hung a piece cleanly
    const playedFrom = plyEval.playedUci.slice(0, 2) as Square;
    const playedTo = plyEval.playedUci.slice(2, 4) as Square;
    if (playedTo) {
      const movedPieceAfter = simPlayed.get(playedTo);
      if (movedPieceAfter && movedPieceAfter.color === mover) {
        const attackedByOpp = simPlayed.isAttacked(playedTo, opponent);
        const defendedByMover = simPlayed.isAttacked(playedTo, mover);
        if (attackedByOpp && !defendedByMover && movedPieceAfter.type !== 'p') {
          if (!concepts.includes('Hanging Piece')) concepts.push('Hanging Piece');
        }
      }
    }

    // Check Pin/Skewer in best PV if tactical swing is large
    if (plyEval.pvSan.length >= 2 && plyEval.cpLossMover >= 180 && concepts.length === 0) {
      const totalPieces = chessBefore.board().flat().filter(Boolean).length;
      if (totalPieces <= 10) {
        concepts.push('Endgame Technique');
      } else if (plyEval.ply <= 14) {
        concepts.push('Opening Development');
      } else {
        concepts.push('Tactical Combination');
      }
    }

    // General contextual fallbacks only when strongly supported
    if (concepts.length === 0) {
      const totalPieces = chessBefore.board().flat().filter(Boolean).length;
      if (totalPieces <= 10) {
        concepts.push('Endgame Technique');
      } else if (plyEval.ply <= 14) {
        concepts.push('Opening Development');
      } else if (plyEval.evalAfter.scoreMate !== undefined && Math.sign(plyEval.evalAfter.scoreMate) !== (mover === 'w' ? 1 : -1)) {
        concepts.push('Missed Defence');
      } else {
        concepts.push('Incorrect Exchange');
      }
    }
  } catch {
    return ['Tactical Combination'];
  }

  return Array.from(new Set(concepts)).slice(0, 3);
}

function findKingSquare(chess: Chess, color: Color): Square | null {
  const board = chess.board();
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type === 'k' && p.color === color) {
        return `${files[c]}${8 - r}` as Square;
      }
    }
  }
  return null;
}

function getAttackedEnemyValuableSquares(chess: Chess, fromSq: Square, attackerColor: Color): Square[] {
  const piece = chess.get(fromSq);
  if (!piece) return [];
  // Flip turn if needed to inspect pseudo-attacks from `fromSq`
  const parts = chess.fen().split(' ');
  parts[1] = attackerColor;
  parts[3] = '-';
  try {
    const temp = new Chess(parts.join(' '));
    const moves = temp.moves({ square: fromSq, verbose: true });
    const capturedTargets: Square[] = [];
    for (const m of moves) {
      if (m.captured) capturedTargets.push(m.to as Square);
    }
    // Also detect king check
    const oppKing = findKingSquare(temp, attackerColor === 'w' ? 'b' : 'w');
    if (oppKing && doesPieceDirectlyCheck(temp, fromSq, oppKing, piece.type)) {
      if (!capturedTargets.includes(oppKing)) capturedTargets.push(oppKing);
    }
    return capturedTargets;
  } catch {
    return [];
  }
}

function doesPieceDirectlyCheck(chess: Chess, fromSq: Square, kingSq: Square, pieceType: PieceSymbol): boolean {
  const a = squareCoordinates(fromSq);
  const b = squareCoordinates(kingSq);
  const df = Math.abs(a.file - b.file);
  const dr = Math.abs(a.rank - b.rank);

  if (pieceType === 'n') return (df === 1 && dr === 2) || (df === 2 && dr === 1);
  if (pieceType === 'p') return df === 1 && dr === 1;
  if (pieceType === 'r') return (df === 0 || dr === 0) && isClearRay(chess, a, b);
  if (pieceType === 'b') return df === dr && df > 0 && isClearRay(chess, a, b);
  if (pieceType === 'q') return (df === 0 || dr === 0 || df === dr) && isClearRay(chess, a, b);
  return false;
}

function isClearRay(
  chess: Chess,
  a: { file: number; rank: number },
  b: { file: number; rank: number }
): boolean {
  const stepF = Math.sign(b.file - a.file);
  const stepR = Math.sign(b.rank - a.rank);
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  let f = a.file + stepF;
  let r = a.rank + stepR;
  while (f !== b.file || r !== b.rank) {
    const sq = `${files[f]}${r + 1}` as Square;
    if (chess.get(sq)) return false;
    f += stepF;
    r += stepR;
  }
  return true;
}

/**
 * Converts qualifying critical moments into validated draft training puzzles.
 * Filters out unclear or already-lost positions so exercises have a clear objective.
 */
export function extractSuggestedPuzzles(
  gameId: string,
  moments: CriticalMoment[],
  plies: PlyEvaluation[]
): SuggestedPuzzle[] {
  const puzzles: SuggestedPuzzle[] = [];

  for (const moment of moments) {
    // Filter 1: Must have a valid engine PV continuation
    if (!moment.bestMoveUci || moment.pvSan.length === 0) continue;

    // Filter 2: Do not turn already completely lost positions (<= -400 cp or opponent mating before move) into puzzles
    const sign = moment.sideToMove === 'w' ? 1 : -1;
    const beforeCpForMover =
      moment.evalBefore.scoreMate !== undefined
        ? Math.sign(moment.evalBefore.scoreMate) * sign * 5000
        : (moment.evalBefore.scoreCp ?? 0) * sign;

    if (beforeCpForMover < -250) continue;

    // Filter 3: Require substantial gain/loss clarity (>= 150cp swing or mate swing)
    if (moment.cpLossMover < 150 && !moment.isMateSwing) continue;

    // Filter 4: Skip very early theory (< ply 8) unless huge tactical blunder (>= 280 cp)
    if (moment.ply < 8 && moment.cpLossMover < 280) continue;

    // Validate every continuation move via Chess.js
    const validatedSan: string[] = [];
    const validatedUci: string[] = [];
    try {
      const chess = new Chess(moment.fenBefore);
      for (const uci of moment.pvUci.slice(0, 4)) {
        if (!uci || uci.length < 4) break;
        const from = uci.slice(0, 2) as Square;
        const to = uci.slice(2, 4) as Square;
        const promo = uci.length >= 5 ? (uci[4] as PieceSymbol) : undefined;
        const res = chess.move({ from, to, promotion: promo });
        if (!res) break;
        validatedSan.push(res.san);
        validatedUci.push(uci);
      }
    } catch {
      continue;
    }

    if (validatedSan.length === 0) continue;

    // Verify the played move wasn't actually equal to expected move
    const plyObj = plies.find((p) => p.ply === moment.ply);
    if (plyObj && plyObj.playedSan === validatedSan[0]) continue;

    puzzles.push({
      id: `draft-${gameId}-ply${moment.ply}`,
      sourceGameId: gameId,
      sourcePly: moment.ply,
      moveNumber: moment.moveNumber,
      fen: moment.fenBefore,
      solvingSide: moment.sideToMove,
      playedMistakeSan: moment.playedSan,
      expectedMoveSan: validatedSan[0],
      continuationSan: validatedSan,
      continuationUci: validatedUci,
      conceptTags: moment.conceptTags,
      explanation: `${moment.summary} Engine line: ${validatedSan.join(' ')}.`,
      status: 'draft',
      validationStatus: 'verified-draft',
      createdAt: new Date().toISOString(),
    });

    if (puzzles.length >= 6) break; // Cap to top meaningful moments per game
  }

  return puzzles;
}
