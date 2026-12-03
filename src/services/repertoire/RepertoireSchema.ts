import { Chess } from 'chess.js';
import {
  RepertoireBranch,
  RepertoireEntry,
  RepertoireLine,
  RepertoireStorageSchema,
  ReviewSchedule,
  STANDARD_STARTING_FEN,
} from '../../types/repertoire';

export interface ValidationOutcome<T> {
  valid: boolean;
  data?: T;
  errors: string[];
}

export class RepertoireSchema {
  public static isValidFen(fen: string): boolean {
    if (typeof fen !== 'string' || !fen.trim()) return false;
    try {
      new Chess(fen.trim());
      return true;
    } catch {
      return false;
    }
  }

  public static validateMoveSequence(
    moves: string[],
    startingFen: string = STANDARD_STARTING_FEN
  ): { valid: boolean; finalFen: string; normalizedMoves: string[]; error?: string } {
    if (!Array.isArray(moves) || moves.length === 0) {
      return { valid: false, finalFen: startingFen, normalizedMoves: [], error: 'Move list cannot be empty.' };
    }
    let chess: Chess;
    try {
      chess = new Chess(startingFen);
    } catch {
      return { valid: false, finalFen: startingFen, normalizedMoves: [], error: 'Invalid starting FEN.' };
    }

    const normalizedMoves: string[] = [];
    for (let i = 0; i < moves.length; i++) {
      const token = moves[i];
      if (typeof token !== 'string' || !token.trim()) {
        return { valid: false, finalFen: chess.fen(), normalizedMoves, error: `Empty move at ply ${i + 1}.` };
      }
      try {
        const res = chess.move(token.trim());
        if (!res) {
          return { valid: false, finalFen: chess.fen(), normalizedMoves, error: `Illegal move '${token}' at ply ${i + 1}.` };
        }
        normalizedMoves.push(res.san);
      } catch {
        return { valid: false, finalFen: chess.fen(), normalizedMoves, error: `Illegal move '${token}' at ply ${i + 1}.` };
      }
    }

    return { valid: true, finalFen: chess.fen(), normalizedMoves };
  }

  public static validateLine(raw: unknown, defaultStartingFen: string = STANDARD_STARTING_FEN): ValidationOutcome<RepertoireLine> {
    const errors: string[] = [];
    if (!raw || typeof raw !== 'object') {
      return { valid: false, errors: ['Line entry must be an object.'] };
    }
    const obj = raw as Record<string, unknown>;
    const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : '';
    const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : '';
    const startingFen =
      typeof obj.startingFen === 'string' && RepertoireSchema.isValidFen(obj.startingFen)
        ? obj.startingFen.trim()
        : defaultStartingFen;

    if (!id) errors.push('Line is missing valid id.');
    if (!name) errors.push('Line is missing valid name.');
    if (!Array.isArray(obj.moves)) {
      errors.push('Line moves must be an array.');
      return { valid: false, errors };
    }

    const seqCheck = RepertoireSchema.validateMoveSequence(obj.moves as string[], startingFen);
    if (!seqCheck.valid) {
      errors.push(seqCheck.error || 'Invalid move sequence.');
      return { valid: false, errors };
    }

    // Validate branches if provided
    const branches: RepertoireBranch[] = [];
    if (Array.isArray(obj.branches)) {
      for (const b of obj.branches) {
        if (!b || typeof b !== 'object') continue;
        const bo = b as Record<string, unknown>;
        const branchAtPly = typeof bo.branchAtPly === 'number' ? bo.branchAtPly : -1;
        if (branchAtPly < 0 || branchAtPly > seqCheck.normalizedMoves.length) {
          errors.push(`Invalid branch ply ${branchAtPly} in line '${name}'.`);
          continue;
        }
        const prefixChess = new Chess(startingFen);
        for (let k = 0; k < branchAtPly; k++) {
          prefixChess.move(seqCheck.normalizedMoves[k]);
        }
        const branchCheck = RepertoireSchema.validateMoveSequence(
          Array.isArray(bo.moves) ? (bo.moves as string[]) : [],
          prefixChess.fen()
        );
        if (!branchCheck.valid) {
          errors.push(`Invalid branch moves in '${String(bo.name || 'branch')}': ${branchCheck.error}`);
          continue;
        }
        branches.push({
          id: typeof bo.id === 'string' && bo.id ? bo.id : `${id}-br-${branches.length + 1}`,
          name: typeof bo.name === 'string' && bo.name ? bo.name : `Variation ${branches.length + 1}`,
          branchAtPly,
          moves: branchCheck.normalizedMoves,
          comment: typeof bo.comment === 'string' ? bo.comment : undefined,
          finalFen: branchCheck.finalFen,
        });
      }
    }

    if (errors.length > 0) {
      return { valid: false, errors };
    }

    const moveAnnotations: Record<number, string> = {};
    if (obj.moveAnnotations && typeof obj.moveAnnotations === 'object') {
      for (const [k, v] of Object.entries(obj.moveAnnotations as Record<string, unknown>)) {
        const idx = Number(k);
        if (!Number.isNaN(idx) && typeof v === 'string') {
          moveAnnotations[idx] = v;
        }
      }
    }

    return {
      valid: true,
      errors: [],
      data: {
        id,
        name,
        openingFamily: typeof obj.openingFamily === 'string' ? obj.openingFamily : undefined,
        startingFen,
        moves: seqCheck.normalizedMoves,
        branches,
        moveAnnotations,
        personalNotes: typeof obj.personalNotes === 'string' ? obj.personalNotes : undefined,
        comment: typeof obj.comment === 'string' ? obj.comment : undefined,
        finalFen: seqCheck.finalFen,
        tags: Array.isArray(obj.tags) ? obj.tags.filter((t): t is string => typeof t === 'string') : [],
        difficulty:
          obj.difficulty === 'Beginner' || obj.difficulty === 'Intermediate' || obj.difficulty === 'Advanced'
            ? obj.difficulty
            : undefined,
        isPreferred: Boolean(obj.isPreferred),
        sourceOpeningId: typeof obj.sourceOpeningId === 'string' ? obj.sourceOpeningId : undefined,
      },
    };
  }

  public static validateRepertoire(raw: unknown): ValidationOutcome<RepertoireEntry> {
    if (!raw || typeof raw !== 'object') {
      return { valid: false, errors: ['Repertoire must be an object.'] };
    }
    const obj = raw as Record<string, unknown>;
    const errors: string[] = [];

    const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : '';
    const title = typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : '';
    const color = obj.color === 'w' || obj.color === 'b' ? obj.color : null;
    const startingFen =
      typeof obj.startingFen === 'string' && obj.startingFen.trim()
        ? obj.startingFen.trim()
        : STANDARD_STARTING_FEN;

    if (!id) errors.push('Missing repertoire id.');
    if (!title) errors.push('Missing repertoire title.');
    if (!color) errors.push("Repertoire color must be 'w' or 'b'.");
    if (!RepertoireSchema.isValidFen(startingFen)) errors.push('Invalid repertoire startingFen.');

    if (errors.length > 0 || !color) {
      return { valid: false, errors };
    }

    const lines: RepertoireLine[] = [];
    if (Array.isArray(obj.lines)) {
      for (const l of obj.lines) {
        const res = RepertoireSchema.validateLine(l, startingFen);
        if (!res.valid || !res.data) {
          errors.push(...res.errors);
        } else {
          lines.push(res.data);
        }
      }
    }

    if (errors.length > 0) {
      return { valid: false, errors };
    }

    const now = new Date().toISOString();
    return {
      valid: true,
      errors: [],
      data: {
        id,
        title,
        color,
        openingFamily: typeof obj.openingFamily === 'string' ? obj.openingFamily : undefined,
        startingFen,
        description: typeof obj.description === 'string' ? obj.description : undefined,
        difficulty:
          obj.difficulty === 'Beginner' || obj.difficulty === 'Intermediate' || obj.difficulty === 'Advanced'
            ? obj.difficulty
            : undefined,
        tags: Array.isArray(obj.tags) ? obj.tags.filter((t): t is string => typeof t === 'string') : [],
        lines,
        createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
        updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
      },
    };
  }

  public static validateStoragePayload(raw: unknown): ValidationOutcome<RepertoireStorageSchema> {
    if (!raw || typeof raw !== 'object') {
      return { valid: false, errors: ['Payload must be a JSON object.'] };
    }
    const obj = raw as Record<string, unknown>;
    if (!Array.isArray(obj.repertoires)) {
      return { valid: false, errors: ['Missing repertoires array.'] };
    }

    const validRepertoires: RepertoireEntry[] = [];
    const errors: string[] = [];

    for (const r of obj.repertoires) {
      const check = RepertoireSchema.validateRepertoire(r);
      if (!check.valid || !check.data) {
        errors.push(...check.errors);
      } else {
        validRepertoires.push(check.data);
      }
    }

    if (errors.length > 0) {
      return { valid: false, errors };
    }

    const schedules: ReviewSchedule[] = [];
    if (Array.isArray(obj.reviewSchedules)) {
      for (const s of obj.reviewSchedules) {
        if (!s || typeof s !== 'object') continue;
        const so = s as Record<string, unknown>;
        if (typeof so.lineId === 'string' && typeof so.nextReviewAt === 'string') {
          schedules.push({
            lineId: so.lineId,
            lastReviewedAt: typeof so.lastReviewedAt === 'string' ? so.lastReviewedAt : undefined,
            nextReviewAt: so.nextReviewAt,
            attempts: typeof so.attempts === 'number' ? so.attempts : typeof so.reviewCount === 'number' ? so.reviewCount : 0,
            successfulRecalls: typeof so.successfulRecalls === 'number' ? so.successfulRecalls : 0,
            repeatedMistakes: typeof so.repeatedMistakes === 'number' ? so.repeatedMistakes : 0,
            reviewCount: typeof so.reviewCount === 'number' ? so.reviewCount : 0,
            successRate: typeof so.successRate === 'number' ? so.successRate : 0.5,
            easeFactor: typeof so.easeFactor === 'number' ? so.easeFactor : 2.5,
            intervalDays: typeof so.intervalDays === 'number' ? so.intervalDays : 1,
          });
        }
      }
    }

    return {
      valid: true,
      errors: [],
      data: {
        version: 2,
        repertoires: validRepertoires,
        reviewSchedules: schedules,
      },
    };
  }
}
