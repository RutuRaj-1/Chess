// PgnParser — Phase 4 Module A
// Parses single and multi-game PGN texts (Chess.com, Lichess, standard exports),
// preserving headers, comments, NAGs, recursive variations, and custom starting FENs.
// Validates every move sequentially via Chess.js without silently discarding unsupported data.

import { Chess, Square } from 'chess.js';
import {
  GameHeaders,
  GameSourceFormat,
  ImportedMoveRecord,
  ParsedPgnGameResult,
  PgnImportBatchPreview,
} from '../../types/analysis';

const RESULT_TOKENS = new Set(['1-0', '0-1', '1/2-1/2', '*']);

export class PgnParser {
  /**
   * Splits a PGN batch string containing one or more games into individual raw PGN strings.
   */
  public static splitMultiGamePgn(rawText: string): string[] {
    const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!normalized) return [];

    const lines = normalized.split('\n');
    const games: string[] = [];
    let currentLines: string[] = [];
    let seenMovesInCurrent = false;

    for (const line of lines) {
      const trimmed = line.trim();
      const isTagLine = /^\[[A-Za-z0-9_]+\s+"[^"]*"\]$/.test(trimmed);

      // Start of a new game when a header tag appears after move text
      if (isTagLine && seenMovesInCurrent && currentLines.length > 0) {
        const block = currentLines.join('\n').trim();
        if (block) games.push(block);
        currentLines = [line];
        seenMovesInCurrent = false;
        continue;
      }

      if (trimmed && !isTagLine && !trimmed.startsWith('%')) {
        seenMovesInCurrent = true;
      }
      currentLines.push(line);
    }

    const tail = currentLines.join('\n').trim();
    if (tail) games.push(tail);
    return games;
  }

  /**
   * Parses a batch PGN string and returns structured preview results (valid & invalid).
   */
  public static parseBatch(rawText: string): PgnImportBatchPreview {
    const rawGames = PgnParser.splitMultiGamePgn(rawText);
    const validGames: ParsedPgnGameResult[] = [];
    const invalidGames: ParsedPgnGameResult[] = [];

    for (const rawPgn of rawGames) {
      const parsed = PgnParser.parseSingleGame(rawPgn);
      if (parsed.valid) {
        validGames.push(parsed);
      } else {
        invalidGames.push(parsed);
      }
    }

    return {
      totalDetected: rawGames.length,
      validGames,
      invalidGames,
    };
  }

  /**
   * Parses and validates a single PGN game string.
   */
  public static parseSingleGame(rawPgn: string): ParsedPgnGameResult {
    const trimmed = rawPgn.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!trimmed) {
      return {
        valid: false,
        errors: ['PGN input is empty.'],
        warnings: [],
        rawPgn,
        previewLabel: 'Empty PGN',
      };
    }

    // 1. Extract Header Tags cleanly
    const extraHeaders: Record<string, string> = {};
    const tagMap: Record<string, string> = {};
    const headerRegex = /^\s*\[([A-Za-z0-9_]+)\s+"((?:\\.|[^"\\])*)"\]\s*$/gm;
    let bodyStartIdx = 0;
    let match: RegExpExecArray | null;

    while ((match = headerRegex.exec(trimmed)) !== null) {
      const key = match[1];
      const val = match[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
      tagMap[key] = val;
      bodyStartIdx = headerRegex.lastIndex;
    }

    const headers: GameHeaders = {
      Event: tagMap.Event,
      Site: tagMap.Site,
      Date: tagMap.Date,
      Round: tagMap.Round,
      White: tagMap.White || 'White',
      Black: tagMap.Black || 'Black',
      WhiteElo: tagMap.WhiteElo,
      BlackElo: tagMap.BlackElo,
      Result: tagMap.Result || '*',
      TimeControl: tagMap.TimeControl,
      ECO: tagMap.ECO,
      Opening: tagMap.Opening,
      FEN: tagMap.FEN,
      SetUp: tagMap.SetUp,
      extraHeaders: {},
    };

    const knownKeys = new Set([
      'Event', 'Site', 'Date', 'Round', 'White', 'Black',
      'WhiteElo', 'BlackElo', 'Result', 'TimeControl', 'ECO', 'Opening', 'FEN', 'SetUp',
    ]);
    for (const [k, v] of Object.entries(tagMap)) {
      if (!knownKeys.has(k)) {
        extraHeaders[k] = v;
      }
    }
    headers.extraHeaders = extraHeaders;

    const previewLabel = `${headers.White} vs ${headers.Black}${headers.ECO ? ` (${headers.ECO})` : ''}`;

    // Detect source platform metadata
    const siteLower = (headers.Site || '').toLowerCase();
    const sourceFormat: GameSourceFormat = siteLower.includes('chess.com')
      ? 'chesscom'
      : siteLower.includes('lichess')
      ? 'lichess'
      : 'pgn';

    // 2. Validate starting position (standard or custom FEN)
    let chess: Chess;
    const defaultStart = new Chess().fen();
    const startingFen = headers.FEN ? headers.FEN.trim() : defaultStart;

    try {
      chess = headers.FEN ? new Chess(startingFen) : new Chess();
    } catch {
      return {
        valid: false,
        errors: [`Invalid starting FEN in [FEN] header: "${startingFen}"`],
        warnings,
        rawPgn,
        previewLabel,
      };
    }

    if (headers.SetUp === '1' && !headers.FEN) {
      warnings.push('SetUp "1" tag present without [FEN]; defaulted to standard starting position.');
    }

    // Check leftover lines before move text for malformed unclosed headers
    const headerSection = trimmed.slice(0, bodyStartIdx);
    const bodyText = trimmed.slice(bodyStartIdx).trim();

    if (!bodyText && !headers.FEN) {
      return {
        valid: false,
        errors: ['No movetext or custom FEN found in PGN.'],
        warnings,
        rawPgn,
        previewLabel,
      };
    }

    // Detect malformed header lines inside movetext if someone forgot closing quotes
    if (/^\s*\[[^\]]*$/m.test(headerSection) || /^\s*\[[A-Za-z0-9_]+\s+"[^"]*$/m.test(bodyText)) {
      errors.push('Malformed PGN tag syntax (missing closing quote or bracket).');
      return { valid: false, errors, warnings, rawPgn, previewLabel };
    }

    // 3. Tokenize & walk mainline with comments, NAGs, and recursive variations
    const tokens = PgnParser.tokenizeMovetext(bodyText, warnings);
    const moves: ImportedMoveRecord[] = [];
    let parsedResult = headers.Result || '*';
    let incompleteFlag = false;

    let i = 0;
    while (i < tokens.length) {
      const tok = tokens[i];

      if (tok.kind === 'result') {
        parsedResult = tok.value;
        if (tok.value === '*') incompleteFlag = true;
        i++;
        continue;
      }

      if (tok.kind === 'comment') {
        // Attach orphan/trailing comment to last played move or record warning
        if (moves.length > 0) {
          const prev = moves[moves.length - 1];
          prev.comment = prev.comment ? `${prev.comment} | ${tok.value}` : tok.value;
        } else {
          warnings.push(`Pre-move comment preserved: "${tok.value.slice(0, 60)}"`);
        }
        i++;
        continue;
      }

      if (tok.kind === 'nag') {
        if (moves.length > 0) {
          const prev = moves[moves.length - 1];
          prev.nags = [...(prev.nags ?? []), tok.value];
        }
        i++;
        continue;
      }

      if (tok.kind === 'variation') {
        if (moves.length > 0) {
          const prev = moves[moves.length - 1];
          const parsedVar = PgnParser.extractVariationMoves(tok.value, prev.fenBefore);
          if (parsedVar.moves.length > 0) {
            prev.variations = [...(prev.variations ?? []), parsedVar.moves];
          }
          if (parsedVar.warning) warnings.push(parsedVar.warning);
        }
        i++;
        continue;
      }

      if (tok.kind === 'movenum') {
        i++;
        continue;
      }

      if (tok.kind === 'san') {
        const fenBefore = chess.fen();
        const moveNumBefore = chess.moveNumber();
        const cleanSan = tok.value.replace(/[?!]+$/g, '');

        try {
          const move = chess.move(cleanSan);
          if (!move) {
            errors.push(`Illegal or unrecognized move "${tok.value}" at move ${moveNumBefore}.`);
            break;
          }

          const record: ImportedMoveRecord = {
            ply: moves.length + 1,
            moveNumber: moveNumBefore,
            color: move.color,
            san: move.san,
            from: move.from as Square,
            to: move.to as Square,
            uci: `${move.from}${move.to}${move.promotion ?? ''}`,
            piece: move.piece,
            captured: move.captured,
            promotion: move.promotion,
            fenBefore,
            fenAfter: chess.fen(),
          };
          moves.push(record);
        } catch {
          errors.push(`Illegal or malformed SAN "${tok.value}" at move ${moveNumBefore} (FEN: ${fenBefore}).`);
          break;
        }
        i++;
        continue;
      }

      i++;
    }

    if (errors.length > 0) {
      return {
        valid: false,
        errors,
        warnings,
        rawPgn,
        previewLabel,
      };
    }

    if (moves.length === 0 && !headers.FEN) {
      return {
        valid: false,
        errors: ['PGN contained headers only with zero valid moves and no custom FEN position.'],
        warnings,
        rawPgn,
        previewLabel,
      };
    }

    if (incompleteFlag || parsedResult === '*') {
      warnings.push('Game has an unfinished or wildcard result (*); full played line preserved.');
    }

    if (!headers.Opening && headers.ECO) {
      headers.Opening = `ECO ${headers.ECO}`;
    }

    const title = `${headers.White} vs ${headers.Black}${headers.Date && headers.Date !== '????.??.??' ? ` (${headers.Date.slice(0, 4)})` : ''}`;

    const tags: string[] = [];
    if (headers.ECO) tags.push(headers.ECO);
    if (sourceFormat !== 'pgn') tags.push(sourceFormat);
    if (moves.some((m) => Boolean(m.comment))) tags.push('annotated');

    return {
      valid: true,
      errors: [],
      warnings,
      rawPgn,
      previewLabel,
      game: {
        title,
        sourceFormat,
        originalPgn: trimmed,
        headers: { ...headers, Result: parsedResult },
        startingFen,
        moves,
        result: parsedResult,
        totalPlies: moves.length,
        importWarnings: warnings,
        tags,
      },
    };
  }

  /**
   * Tokenizes PGN movetext into structured tokens while keeping brace comments and parenthesized variations intact.
   */
  private static tokenizeMovetext(
    text: string,
    warnings: string[]
  ): { kind: 'comment' | 'variation' | 'nag' | 'movenum' | 'result' | 'san'; value: string }[] {
    const tokens: { kind: 'comment' | 'variation' | 'nag' | 'movenum' | 'result' | 'san'; value: string }[] = [];
    let idx = 0;
    const len = text.length;

    while (idx < len) {
      const ch = text[idx];

      // Whitespace
      if (/\s/.test(ch)) {
        idx++;
        continue;
      }

      // Line comment ;...
      if (ch === ';') {
        const end = text.indexOf('\n', idx);
        const commentEnd = end === -1 ? len : end;
        const c = text.slice(idx + 1, commentEnd).trim();
        if (c) tokens.push({ kind: 'comment', value: c });
        idx = commentEnd + 1;
        continue;
      }

      // Brace comment {...}
      if (ch === '{') {
        const close = text.indexOf('}', idx + 1);
        if (close === -1) {
          warnings.push('Unclosed PGN comment brace "{"; preserved remaining comment text.');
          tokens.push({ kind: 'comment', value: text.slice(idx + 1).trim() });
          break;
        }
        const rawComment = text.slice(idx + 1, close).trim();
        if (rawComment) {
          tokens.push({ kind: 'comment', value: rawComment });
        }
        idx = close + 1;
        continue;
      }

      // Recursive variation (...)
      if (ch === '(') {
        let depth = 1;
        let scan = idx + 1;
        let inComment = false;
        while (scan < len && depth > 0) {
          if (text[scan] === '{') inComment = true;
          else if (text[scan] === '}') inComment = false;
          else if (!inComment && text[scan] === '(') depth++;
          else if (!inComment && text[scan] === ')') depth--;
          scan++;
        }
        if (depth !== 0) {
          warnings.push('Unclosed PGN variation parenthesis "(" encountered.');
          break;
        }
        const inner = text.slice(idx + 1, scan - 1).trim();
        if (inner) tokens.push({ kind: 'variation', value: inner });
        idx = scan;
        continue;
      }

      // Read non-whitespace word
      let end = idx;
      while (end < len && !/[\s{}();]/.test(text[end])) {
        end++;
      }
      const word = text.slice(idx, end);
      idx = end;

      if (!word) continue;
      if (RESULT_TOKENS.has(word)) {
        tokens.push({ kind: 'result', value: word });
      } else if (/^\$\d+$/.test(word)) {
        tokens.push({ kind: 'nag', value: word });
      } else if (/^\d+\.+$/.test(word)) {
        tokens.push({ kind: 'movenum', value: word });
      } else {
        // Handle glued move number like "1.e4" or "12...Nf6"
        const glued = word.match(/^\d+\.+(.+)$/);
        if (glued) {
          tokens.push({ kind: 'san', value: glued[1] });
        } else {
          tokens.push({ kind: 'san', value: word });
        }
      }
    }

    return tokens;
  }

  private static extractVariationMoves(
    variationText: string,
    fenAtBranchStart: string
  ): { moves: string[]; warning?: string } {
    const warnings: string[] = [];
    const tokens = PgnParser.tokenizeMovetext(variationText, warnings);
    const chess = new Chess(fenAtBranchStart);
    const sanList: string[] = [];

    for (const tok of tokens) {
      if (tok.kind !== 'san') continue;
      const clean = tok.value.replace(/[?!]+$/g, '');
      try {
        const res = chess.move(clean);
        if (!res) {
          return { moves: sanList, warning: `Variation contained invalid move "${tok.value}".` };
        }
        sanList.push(res.san);
      } catch {
        return { moves: sanList, warning: `Variation contained invalid move "${tok.value}".` };
      }
    }

    return { moves: sanList, warning: warnings[0] };
  }
}
