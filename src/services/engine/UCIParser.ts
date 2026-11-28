import { Chess } from 'chess.js';
import { EngineAnalysis } from '../../types/chess';

export interface RawUCIMessage {
  type: 'uciok' | 'readyok' | 'info' | 'bestmove' | 'other';
  raw: string;
  depth?: number;
  seldepth?: number;
  scoreCp?: number; // raw as reported by engine (side to move)
  scoreMate?: number; // raw as reported by engine (side to move)
  pvUci?: string[];
  bestMoveUci?: string;
  ponderUci?: string;
  nodes?: number;
  nps?: number;
  timeMs?: number;
}

export class UCIParser {
  /**
   * Parse a raw UCI line from Stockfish output
   */
  public static parseLine(line: string): RawUCIMessage {
    const trimmed = line.trim();

    if (trimmed === 'uciok') {
      return { type: 'uciok', raw: line };
    }
    if (trimmed === 'readyok') {
      return { type: 'readyok', raw: line };
    }
    if (trimmed.startsWith('bestmove')) {
      const parts = trimmed.split(/\s+/);
      const bestMoveUci = parts[1];
      const ponderIdx = parts.indexOf('ponder');
      const ponderUci = ponderIdx !== -1 && parts.length > ponderIdx + 1 ? parts[ponderIdx + 1] : undefined;
      return { type: 'bestmove', raw: line, bestMoveUci, ponderUci };
    }
    if (trimmed.startsWith('info')) {
      const parts = trimmed.split(/\s+/);
      const res: RawUCIMessage = { type: 'info', raw: line };

      for (let i = 1; i < parts.length; i++) {
        const token = parts[i];
        if (token === 'depth' && i + 1 < parts.length) {
          res.depth = parseInt(parts[++i], 10);
        } else if (token === 'seldepth' && i + 1 < parts.length) {
          res.seldepth = parseInt(parts[++i], 10);
        } else if (token === 'score' && i + 2 < parts.length) {
          const type = parts[++i];
          const val = parseInt(parts[++i], 10);
          if (type === 'cp') {
            res.scoreCp = val;
          } else if (type === 'mate') {
            res.scoreMate = val;
          }
        } else if (token === 'nodes' && i + 1 < parts.length) {
          res.nodes = parseInt(parts[++i], 10);
        } else if (token === 'nps' && i + 1 < parts.length) {
          res.nps = parseInt(parts[++i], 10);
        } else if (token === 'time' && i + 1 < parts.length) {
          res.timeMs = parseInt(parts[++i], 10);
        } else if (token === 'pv') {
          // All remaining tokens are PV moves in UCI notation
          res.pvUci = parts.slice(i + 1);
          break;
        }
      }
      return res;
    }

    return { type: 'other', raw: line };
  }

  /**
   * Converts raw UCI info to White-perspective evaluation and SAN moves
   */
  public static formatAnalysis(
    raw: RawUCIMessage,
    fen: string,
    existing?: EngineAnalysis
  ): EngineAnalysis {
    const isBlackToMove = fen.includes(' b ');
    const perspectiveMultiplier = isBlackToMove ? -1 : 1;

    let scoreCp = existing?.scoreCp;
    let scoreMate = existing?.scoreMate;

    if (raw.scoreCp !== undefined) {
      scoreCp = raw.scoreCp * perspectiveMultiplier;
      scoreMate = undefined; // clear mate if cp is reported
    } else if (raw.scoreMate !== undefined) {
      scoreMate = raw.scoreMate * perspectiveMultiplier;
      scoreCp = undefined;
    }

    // Win probability from White's perspective using standard Lichess/FIDE logistic formula
    let winProbability = 50;
    if (scoreCp !== undefined) {
      winProbability = Math.round(50 + 50 * (2 / (1 + Math.exp(-0.00368208 * scoreCp)) - 1));
      winProbability = Math.max(1, Math.min(99, winProbability));
    } else if (scoreMate !== undefined) {
      winProbability = scoreMate > 0 ? 99 : 1;
    }

    const pvUci = raw.pvUci || existing?.pvUci || [];
    let bestMoveUci = raw.bestMoveUci || (pvUci.length > 0 ? pvUci[0] : existing?.bestMoveUci);

    // Convert PV from UCI (e.g. e2e4) to SAN using cloned Chess instance
    let pvSan: string[] = [];
    let bestMoveSan: string | undefined = existing?.bestMoveSan;

    if (pvUci.length > 0) {
      try {
        const game = new Chess(fen);
        const sanList: string[] = [];
        for (const uciMove of pvUci) {
          const from = uciMove.slice(0, 2);
          const to = uciMove.slice(2, 4);
          const promotion = uciMove.length > 4 ? uciMove[4] : undefined;
          const res = game.move({ from, to, promotion });
          if (!res) break;
          sanList.push(res.san);
        }
        pvSan = sanList;
        if (sanList.length > 0) {
          bestMoveSan = sanList[0];
        }
      } catch {
        pvSan = pvUci;
      }
    }

    return {
      depth: raw.depth !== undefined ? raw.depth : existing?.depth || 0,
      seldepth: raw.seldepth !== undefined ? raw.seldepth : existing?.seldepth,
      scoreCp,
      scoreMate,
      winProbability,
      bestMoveUci,
      bestMoveSan,
      pvUci,
      pvSan: pvSan.length > 0 ? pvSan : existing?.pvSan || [],
      nodes: raw.nodes !== undefined ? raw.nodes : existing?.nodes,
      nps: raw.nps !== undefined ? raw.nps : existing?.nps,
      timeMs: raw.timeMs !== undefined ? raw.timeMs : existing?.timeMs,
    };
  }
}
