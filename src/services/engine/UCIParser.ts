import { Chess } from 'chess.js';
import { CandidateLine, EngineAnalysis } from '../../types/chess';

export interface UCIOptionSpec {
  name: string;
  optionType: string;
  defaultVal?: string;
  min?: number;
  max?: number;
}

export interface RawUCIMessage {
  type: 'uciok' | 'readyok' | 'info' | 'bestmove' | 'id' | 'option' | 'other';
  raw: string;
  depth?: number;
  seldepth?: number;
  multipv?: number;
  scoreCp?: number; // raw as reported by engine (side to move)
  scoreMate?: number; // raw as reported by engine (side to move)
  pvUci?: string[];
  bestMoveUci?: string;
  ponderUci?: string;
  nodes?: number;
  nps?: number;
  timeMs?: number;
  idField?: 'name' | 'author';
  idValue?: string;
  option?: UCIOptionSpec;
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
    if (trimmed.startsWith('id name ')) {
      return {
        type: 'id',
        raw: line,
        idField: 'name',
        idValue: trimmed.slice('id name '.length).trim(),
      };
    }
    if (trimmed.startsWith('id author ')) {
      return {
        type: 'id',
        raw: line,
        idField: 'author',
        idValue: trimmed.slice('id author '.length).trim(),
      };
    }
    if (trimmed.startsWith('option name ')) {
      const option = UCIParser.parseOptionLine(trimmed);
      if (option) {
        return { type: 'option', raw: line, option };
      }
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
        } else if (token === 'multipv' && i + 1 < parts.length) {
          res.multipv = parseInt(parts[++i], 10);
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

  private static parseOptionLine(trimmed: string): UCIOptionSpec | null {
    const typeIdx = trimmed.indexOf(' type ');
    if (typeIdx === -1) return null;
    const name = trimmed.slice('option name '.length, typeIdx).trim();
    const rest = trimmed.slice(typeIdx + ' type '.length).trim().split(/\s+/);
    const optionType = rest[0] || 'string';
    const spec: UCIOptionSpec = { name, optionType };

    for (let i = 1; i < rest.length; i++) {
      if (rest[i] === 'default' && i + 1 < rest.length) {
        spec.defaultVal = rest[++i];
      } else if (rest[i] === 'min' && i + 1 < rest.length) {
        const n = parseInt(rest[++i], 10);
        if (!Number.isNaN(n)) spec.min = n;
      } else if (rest[i] === 'max' && i + 1 < rest.length) {
        const n = parseInt(rest[++i], 10);
        if (!Number.isNaN(n)) spec.max = n;
      }
    }

    return spec;
  }

  public static uciListToSan(fen: string, pvUci: string[]): string[] {
    if (pvUci.length === 0) return [];
    try {
      const game = new Chess(fen);
      const sanList: string[] = [];
      for (const uciMove of pvUci) {
        if (!uciMove || uciMove === '(none)' || uciMove.length < 4) break;
        const from = uciMove.slice(0, 2);
        const to = uciMove.slice(2, 4);
        const promotion = uciMove.length > 4 ? uciMove[4] : undefined;
        const res = game.move({ from, to, promotion });
        if (!res) break;
        sanList.push(res.san);
      }
      return sanList;
    } catch {
      return pvUci;
    }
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
    const multipv = raw.multipv ?? 1;

    let rawScoreCp: number | undefined;
    let rawScoreMate: number | undefined;

    if (raw.scoreCp !== undefined) {
      rawScoreCp = raw.scoreCp * perspectiveMultiplier;
    } else if (raw.scoreMate !== undefined) {
      rawScoreMate = raw.scoreMate * perspectiveMultiplier;
    }

    const computeWinProb = (cp?: number, mate?: number): number => {
      if (cp !== undefined) {
        const wp = Math.round(50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1));
        return Math.max(1, Math.min(99, wp));
      }
      if (mate !== undefined) {
        return mate > 0 ? 99 : 1;
      }
      return 50;
    };

    const incomingPvUci = raw.pvUci ?? [];
    const incomingPvSan = incomingPvUci.length > 0 ? UCIParser.uciListToSan(fen, incomingPvUci) : [];

    // Maintain candidateLines for MultiPV >= 1 when PV moves are available
    const candidateLines: CandidateLine[] = existing?.candidateLines ? [...existing.candidateLines] : [];

    if (incomingPvUci.length > 0) {
      const entry: CandidateLine = {
        multipv,
        depth: raw.depth ?? existing?.depth ?? 0,
        scoreCp: rawScoreCp,
        scoreMate: rawScoreMate,
        winProbability: computeWinProb(rawScoreCp, rawScoreMate),
        moveUci: incomingPvUci[0],
        moveSan: incomingPvSan[0],
        pvUci: incomingPvUci,
        pvSan: incomingPvSan,
      };
      const existingIdx = candidateLines.findIndex((c) => c.multipv === multipv);
      if (existingIdx !== -1) {
        candidateLines[existingIdx] = entry;
      } else {
        candidateLines.push(entry);
      }
      candidateLines.sort((a, b) => a.multipv - b.multipv);
    }

    // Secondary MultiPV lines (multipv > 1) update candidateLines without overwriting the primary line evaluation
    if (multipv > 1 && existing) {
      return {
        ...existing,
        candidateLines,
      };
    }

    let scoreCp = existing?.scoreCp;
    let scoreMate = existing?.scoreMate;

    if (rawScoreCp !== undefined) {
      scoreCp = rawScoreCp;
      scoreMate = undefined; // clear mate if cp is reported
    } else if (rawScoreMate !== undefined) {
      scoreMate = rawScoreMate;
      scoreCp = undefined;
    }

    const winProbability =
      scoreCp !== undefined || scoreMate !== undefined
        ? computeWinProb(scoreCp, scoreMate)
        : existing?.winProbability ?? 50;

    const pvUci = raw.pvUci || existing?.pvUci || [];
    const bestMoveUci =
      raw.bestMoveUci && raw.bestMoveUci !== '(none)'
        ? raw.bestMoveUci
        : pvUci.length > 0
        ? pvUci[0]
        : existing?.bestMoveUci;

    let pvSan: string[] = [];
    let bestMoveSan: string | undefined = existing?.bestMoveSan;

    if (incomingPvSan.length > 0) {
      pvSan = incomingPvSan;
      bestMoveSan = incomingPvSan[0];
    } else if (raw.bestMoveUci && raw.bestMoveUci !== '(none)' && !bestMoveSan) {
      const converted = UCIParser.uciListToSan(fen, [raw.bestMoveUci]);
      if (converted.length > 0) bestMoveSan = converted[0];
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
      candidateLines: candidateLines.length > 0 ? candidateLines : existing?.candidateLines,
      nodes: raw.nodes !== undefined ? raw.nodes : existing?.nodes,
      nps: raw.nps !== undefined ? raw.nps : existing?.nps,
      timeMs: raw.timeMs !== undefined ? raw.timeMs : existing?.timeMs,
    };
  }
}
