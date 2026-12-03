import { Chess, Color, PieceSymbol, Square } from 'chess.js';
import { AttackMapPieceFilter } from '../types/overlays';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export interface AttackMapResult {
  fen: string;
  whiteAttacked: Square[];
  blackAttacked: Square[];
  byPieceType: Record<PieceSymbol, { w: Square[]; b: Square[] }>;
  /** Squares occupied by pieces whose legal mobility is restricted relative to empty-board king safety (pinned pieces) */
  pinnedSquares: Square[];
  /** Fully legal destinations per origin square for side to move (accounts for pins and checks) */
  legalDestinationsBySquare: Record<string, Square[]>;
}

function toSquare(fileIdx: number, rankIdx: number): Square | null {
  if (fileIdx < 0 || fileIdx > 7 || rankIdx < 0 || rankIdx > 7) return null;
  return `${FILES[fileIdx]}${rankIdx + 1}` as Square;
}

function addRayAttacks(
  board: ReturnType<Chess['board']>,
  startFile: number,
  startRank: number,
  dirs: readonly [number, number][],
  out: Set<Square>
): void {
  for (const [df, dr] of dirs) {
    let f = startFile + df;
    let r = startRank + dr;
    while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
      const sq = toSquare(f, r);
      if (!sq) break;
      out.add(sq);
      // Board row 0 = rank 8 (rankIdx 7), so row = 7 - rankIdx
      if (board[7 - r][f] !== null) {
        break;
      }
      f += df;
      r += dr;
    }
  }
}

/**
 * Computes pseudo-legal square attacks (distinct from legal moves) for every piece on the board,
 * while also extracting true legal moves (handling pins and check constraints) via chess.js.
 */
export function computeAttackMap(
  fen: string,
  pieceFilter: AttackMapPieceFilter = 'all'
): AttackMapResult {
  const emptyResult: AttackMapResult = {
    fen,
    whiteAttacked: [],
    blackAttacked: [],
    byPieceType: {
      p: { w: [], b: [] },
      n: { w: [], b: [] },
      b: { w: [], b: [] },
      r: { w: [], b: [] },
      q: { w: [], b: [] },
      k: { w: [], b: [] },
    },
    pinnedSquares: [],
    legalDestinationsBySquare: {},
  };

  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return emptyResult;
  }

  const board = chess.board();
  const whiteAll = new Set<Square>();
  const blackAll = new Set<Square>();
  const byPieceSets: Record<PieceSymbol, { w: Set<Square>; b: Set<Square> }> = {
    p: { w: new Set(), b: new Set() },
    n: { w: new Set(), b: new Set() },
    b: { w: new Set(), b: new Set() },
    r: { w: new Set(), b: new Set() },
    q: { w: new Set(), b: new Set() },
    k: { w: new Set(), b: new Set() },
  };

  const knightDeltas: readonly [number, number][] = [
    [1, 2], [2, 1], [-1, 2], [-2, 1],
    [1, -2], [2, -1], [-1, -2], [-2, -1],
  ];
  const kingDeltas: readonly [number, number][] = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [-1, 1], [1, -1], [-1, -1],
  ];
  const rookDirs: readonly [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const bishopDirs: readonly [number, number][] = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
  const queenDirs: readonly [number, number][] = [...rookDirs, ...bishopDirs];

  for (let row = 0; row < 8; row++) {
    const rankIdx = 7 - row;
    for (let fileIdx = 0; fileIdx < 8; fileIdx++) {
      const piece = board[row][fileIdx];
      if (!piece) continue;

      const localTargets = new Set<Square>();

      switch (piece.type) {
        case 'p': {
          const dir = piece.color === 'w' ? 1 : -1;
          for (const df of [-1, 1]) {
            const sq = toSquare(fileIdx + df, rankIdx + dir);
            if (sq) localTargets.add(sq);
          }
          break;
        }
        case 'n': {
          for (const [df, dr] of knightDeltas) {
            const sq = toSquare(fileIdx + df, rankIdx + dr);
            if (sq) localTargets.add(sq);
          }
          break;
        }
        case 'b': {
          addRayAttacks(board, fileIdx, rankIdx, bishopDirs, localTargets);
          break;
        }
        case 'r': {
          addRayAttacks(board, fileIdx, rankIdx, rookDirs, localTargets);
          break;
        }
        case 'q': {
          addRayAttacks(board, fileIdx, rankIdx, queenDirs, localTargets);
          break;
        }
        case 'k': {
          for (const [df, dr] of kingDeltas) {
            const sq = toSquare(fileIdx + df, rankIdx + dr);
            if (sq) localTargets.add(sq);
          }
          break;
        }
      }

      const colorKey: Color = piece.color;
      for (const sq of localTargets) {
        byPieceSets[piece.type][colorKey].add(sq);
        if (pieceFilter === 'all' || pieceFilter === piece.type) {
          if (colorKey === 'w') whiteAll.add(sq);
          else blackAll.add(sq);
        }
      }
    }
  }

  // Compute legal destinations accurately (handles pins and check evasion)
  const legalMoves = chess.moves({ verbose: true });
  const legalBySq: Record<string, Square[]> = {};
  for (const m of legalMoves) {
    if (!legalBySq[m.from]) legalBySq[m.from] = [];
    legalBySq[m.from].push(m.to as Square);
  }

  // Detect absolute pins against the side-to-move's king
  const pinnedSquares: Square[] = [];
  const turn = chess.turn();
  let kingFile = -1;
  let kingRank = -1;
  for (let row = 0; row < 8; row++) {
    for (let fileIdx = 0; fileIdx < 8; fileIdx++) {
      const p = board[row][fileIdx];
      if (p && p.type === 'k' && p.color === turn) {
        kingFile = fileIdx;
        kingRank = 7 - row;
      }
    }
  }

  if (kingFile !== -1) {
    for (const [df, dr] of queenDirs) {
      const isOrtho = df === 0 || dr === 0;
      let f = kingFile + df;
      let r = kingRank + dr;
      let candidatePinned: Square | null = null;

      while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
        const piece = board[7 - r][f];
        if (piece) {
          if (piece.color === turn) {
            if (!candidatePinned) {
              candidatePinned = toSquare(f, r);
            } else {
              break; // Two friendly pieces shield the king
            }
          } else {
            const canPin = isOrtho
              ? piece.type === 'r' || piece.type === 'q'
              : piece.type === 'b' || piece.type === 'q';
            if (canPin && candidatePinned) {
              pinnedSquares.push(candidatePinned);
            }
            break;
          }
        }
        f += df;
        r += dr;
      }
    }
  }

  return {
    fen,
    whiteAttacked: Array.from(whiteAll),
    blackAttacked: Array.from(blackAll),
    byPieceType: {
      p: { w: Array.from(byPieceSets.p.w), b: Array.from(byPieceSets.p.b) },
      n: { w: Array.from(byPieceSets.n.w), b: Array.from(byPieceSets.n.b) },
      b: { w: Array.from(byPieceSets.b.w), b: Array.from(byPieceSets.b.b) },
      r: { w: Array.from(byPieceSets.r.w), b: Array.from(byPieceSets.r.b) },
      q: { w: Array.from(byPieceSets.q.w), b: Array.from(byPieceSets.q.b) },
      k: { w: Array.from(byPieceSets.k.w), b: Array.from(byPieceSets.k.b) },
    },
    pinnedSquares,
    legalDestinationsBySquare: legalBySq,
  };
}

export function uciMoveToSquares(uci?: string | null): { from: Square; to: Square } | null {
  if (!uci || uci === '(none)' || uci.length < 4) return null;
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  if (!/^[a-h][1-8]$/.test(from) || !/^[a-h][1-8]$/.test(to)) return null;
  return { from: from as Square, to: to as Square };
}
