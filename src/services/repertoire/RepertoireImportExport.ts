import { Chess } from 'chess.js';
import {
  RepertoireBranch,
  RepertoireEntry,
  RepertoireLine,
  STANDARD_STARTING_FEN,
} from '../../types/repertoire';
import { RepertoireSchema } from './RepertoireSchema';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Strips top-level PGN comments `{...}` and parenthesized RAV variations `(...)`
 * while preserving the primary mainline tokens cleanly so chess.js & variation extraction work reliably.
 */
function extractCommentsAndVariations(
  moveText: string,
  startingFen: string
): {
  mainlineSan: string[];
  moveAnnotations: Record<number, string>;
  personalNotes?: string;
  branches: RepertoireBranch[];
} {
  // Parse move text while tracking top-level {comments} and (...) variation blocks
  const moveAnnotations: Record<number, string> = {};
  const branches: RepertoireBranch[] = [];
  const cleanTokens: string[] = [];

  let i = 0;
  let pendingBranchTexts: { atPly: number; raw: string }[] = [];
  let preMoveComment: string | undefined;

  while (i < moveText.length) {
    const ch = moveText[i];

    // Brace comment
    if (ch === '{') {
      const end = moveText.indexOf('}', i + 1);
      const text = (end === -1 ? moveText.slice(i + 1) : moveText.slice(i + 1, end)).trim();
      if (text) {
        if (cleanTokens.length === 0) {
          preMoveComment = text;
        } else {
          const prevIdx = cleanTokens.length - 1;
          moveAnnotations[prevIdx] = moveAnnotations[prevIdx]
            ? `${moveAnnotations[prevIdx]} | ${text}`
            : text;
        }
      }
      i = end === -1 ? moveText.length : end + 1;
      continue;
    }

    // Recursive Annotation Variation (RAV): `( ... )`
    if (ch === '(') {
      let depth = 1;
      let j = i + 1;
      while (j < moveText.length && depth > 0) {
        if (moveText[j] === '(') depth++;
        else if (moveText[j] === ')') depth--;
        j++;
      }
      const rawVar = moveText.slice(i + 1, j - 1).trim();
      if (rawVar) {
        // RAV branches off from the position BEFORE the last mainline move
        const branchAtPly = Math.max(0, cleanTokens.length - 1);
        pendingBranchTexts.push({ atPly: branchAtPly, raw: rawVar });
      }
      i = j;
      continue;
    }

    // Semicolon line comment
    if (ch === ';') {
      const end = moveText.indexOf('\n', i + 1);
      i = end === -1 ? moveText.length : end + 1;
      continue;
    }

    // Whitespace
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Read token
    let j = i;
    while (j < moveText.length && !/[\s{}();]/.test(moveText[j])) {
      j++;
    }
    const tok = moveText.slice(i, j).trim();
    i = j;

    // Skip move numbers (`1.`, `12...`), NAGs (`$1`), and results (`*`, `1-0`, `0-1`, `1/2-1/2`)
    if (
      !tok ||
      /^\d+\.+$/.test(tok) ||
      /^\$\d+$/.test(tok) ||
      tok === '*' ||
      tok === '1-0' ||
      tok === '0-1' ||
      tok === '1/2-1/2'
    ) {
      continue;
    }

    cleanTokens.push(tok);
  }

  // Validate mainline with chess.js — fail closed on any illegal token
  const seqCheck = RepertoireSchema.validateMoveSequence(cleanTokens, startingFen);
  if (!seqCheck.valid) {
    return {
      mainlineSan: [],
      moveAnnotations: {},
      personalNotes: preMoveComment,
      branches: [],
    };
  }
  const validMainline = seqCheck.normalizedMoves;

  // Validate extracted variations against their anchor position
  if (seqCheck.valid) {
    for (let bIdx = 0; bIdx < pendingBranchTexts.length; bIdx++) {
      const item = pendingBranchTexts[bIdx];
      const prefixChess = new Chess(startingFen);
      for (let p = 0; p < item.atPly; p++) {
        prefixChess.move(validMainline[p]);
      }
      const varParsed = extractCommentsAndVariations(item.raw, prefixChess.fen());
      if (varParsed.mainlineSan.length > 0) {
        const bCheck = RepertoireSchema.validateMoveSequence(varParsed.mainlineSan, prefixChess.fen());
        if (bCheck.valid) {
          branches.push({
            id: generateId('br'),
            name: `Variation at ply ${item.atPly + 1}`,
            branchAtPly: item.atPly,
            moves: bCheck.normalizedMoves,
            comment: varParsed.personalNotes,
            finalFen: bCheck.finalFen,
          });
        }
      }
    }
  }

  return {
    mainlineSan: validMainline,
    moveAnnotations,
    personalNotes: preMoveComment,
    branches,
  };
}

export class RepertoireImportExport {
  /**
   * Exports a repertoire as a valid multi-game PGN string including headers, move annotations, and variations.
   */
  public static exportPgn(repertoire: RepertoireEntry): string {
    return repertoire.lines
      .map((line) => {
        const headers: string[] = [
          `[Event "${line.name || repertoire.title}"]`,
          `[Site "The Chess Atlas"]`,
          `[Date "${repertoire.updatedAt.slice(0, 10)}"]`,
          `[White "${repertoire.color === 'w' ? 'Player' : 'Opponent'}"]`,
          `[Black "${repertoire.color === 'b' ? 'Player' : 'Opponent'}"]`,
          `[Result "*"]`,
        ];
        if (repertoire.openingFamily || line.openingFamily) {
          headers.push(`[Opening "${line.openingFamily || repertoire.openingFamily}"]`);
        }
        if (line.startingFen && line.startingFen !== STANDARD_STARTING_FEN) {
          headers.push(`[SetUp "1"]`);
          headers.push(`[FEN "${line.startingFen}"]`);
        }
        if (line.tags.length > 0) {
          headers.push(`[AtlasTags "${line.tags.join(', ')}"]`);
        }

        const bodyParts: string[] = [];
        if (line.personalNotes) {
          bodyParts.push(`{${line.personalNotes.replace(/[{}]/g, '')}}`);
        }

        const isBlackStart = line.startingFen.includes(' b ');
        for (let idx = 0; idx < line.moves.length; idx++) {
          const san = line.moves[idx];
          const fullMove = Math.floor(idx / 2) + 1;
          const isWhitePly = isBlackStart ? idx % 2 === 1 : idx % 2 === 0;
          if (isWhitePly) {
            bodyParts.push(`${fullMove}. ${san}`);
          } else if (idx === 0) {
            bodyParts.push(`${fullMove}... ${san}`);
          } else {
            bodyParts.push(san);
          }

          const note = line.moveAnnotations[idx];
          if (note) {
            bodyParts.push(`{${note.replace(/[{}]/g, '')}}`);
          }

          // Render any branches starting right after this ply is reached (branchAtPly === idx)
          const matchingBranches = (line.branches ?? []).filter((b) => b.branchAtPly === idx);
          for (const br of matchingBranches) {
            const varText = br.moves
              .map((m, bi) => {
                const absPly = idx + bi;
                const moveNo = Math.floor(absPly / 2) + 1;
                const wPly = isBlackStart ? absPly % 2 === 1 : absPly % 2 === 0;
                return wPly ? `${moveNo}. ${m}` : bi === 0 ? `${moveNo}... ${m}` : m;
              })
              .join(' ');
            const brComment = br.comment ? ` {${br.comment.replace(/[{}]/g, '')}}` : '';
            bodyParts.push(`(${varText}${brComment})`);
          }
        }

        bodyParts.push('*');
        return `${headers.join('\n')}\n\n${bodyParts.join(' ')}\n\n`;
      })
      .join('');
  }

  /**
   * Parses and validates multi-game PGN text into legal RepertoireLine objects.
   * Rejects malformed games or illegal moves gracefully.
   */
  public static parsePgnToLines(pgn: string): { lines: RepertoireLine[]; errors: string[] } {
    if (typeof pgn !== 'string' || !pgn.trim()) {
      return { lines: [], errors: ['Empty PGN input.'] };
    }

    const rawGames = pgn
      .trim()
      .split(/\n\s*\n(?=\s*\[)/)
      .filter((g) => g.trim().length > 0);

    const games = rawGames.length > 0 ? rawGames : [pgn.trim()];
    const lines: RepertoireLine[] = [];
    const errors: string[] = [];

    for (let gIdx = 0; gIdx < games.length; gIdx++) {
      const gameChunk = games[gIdx];
      const headers: Record<string, string> = {};
      const headerRegex = /^\s*\[([A-Za-z0-9_]+)\s+"([^"]*)"\]\s*$/gm;
      let match: RegExpExecArray | null;
      while ((match = headerRegex.exec(gameChunk)) !== null) {
        headers[match[1]] = match[2];
      }

      const moveSection = gameChunk.replace(/^\s*\[[^\]]*\]\s*$/gm, '').trim();
      if (!moveSection) {
        errors.push(`Game ${gIdx + 1}: no move text present.`);
        continue;
      }

      const startingFen =
        headers.FEN && RepertoireSchema.isValidFen(headers.FEN)
          ? headers.FEN
          : STANDARD_STARTING_FEN;

      const parsed = extractCommentsAndVariations(moveSection, startingFen);
      if (parsed.mainlineSan.length === 0) {
        errors.push(`Game ${gIdx + 1}: contained zero legal moves.`);
        continue;
      }

      const seqCheck = RepertoireSchema.validateMoveSequence(parsed.mainlineSan, startingFen);
      if (!seqCheck.valid) {
        errors.push(`Game ${gIdx + 1}: ${seqCheck.error}`);
        continue;
      }

      const tags = headers.AtlasTags
        ? headers.AtlasTags.split(',').map((t) => t.trim()).filter(Boolean)
        : ['pgn-import'];

      const lineName =
        headers.Event && headers.Event !== '?'
          ? headers.Event
          : headers.Opening && headers.Opening !== '?'
          ? headers.Opening
          : `Imported Line ${lines.length + 1}`;

      lines.push({
        id: generateId('line'),
        name: lineName,
        openingFamily: headers.Opening && headers.Opening !== '?' ? headers.Opening : undefined,
        startingFen,
        moves: seqCheck.normalizedMoves,
        branches: parsed.branches,
        moveAnnotations: parsed.moveAnnotations,
        personalNotes: parsed.personalNotes,
        finalFen: seqCheck.finalFen,
        tags,
      });
    }

    return { lines, errors };
  }

  public static exportJson(repertoires: RepertoireEntry[]): string {
    return JSON.stringify(
      {
        version: 2,
        exportedAt: new Date().toISOString(),
        source: 'The Chess Atlas Personal Repertoire Builder',
        repertoires,
      },
      null,
      2
    );
  }

  public static importJson(rawJson: string): { repertoires: RepertoireEntry[]; errors: string[] } {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      return { repertoires: [], errors: ['Invalid JSON syntax.'] };
    }

    // Accept either single RepertoireEntry or { repertoires: [...] } bundle
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      if (Array.isArray(obj.repertoires)) {
        const res = RepertoireSchema.validateStoragePayload(obj);
        return {
          repertoires: res.data?.repertoires ?? [],
          errors: res.errors,
        };
      }
      const single = RepertoireSchema.validateRepertoire(obj);
      return {
        repertoires: single.data ? [single.data] : [],
        errors: single.errors,
      };
    }

    return { repertoires: [], errors: ['Unsupported JSON repertoire structure.'] };
  }
}
