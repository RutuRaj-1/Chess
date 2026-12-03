import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { STRATEGY_LESSONS } from './strategyLessons';
import { CHECKMATE_VAULT_PATTERNS } from './checkmateVault';
import { GRANDMASTER_ARCHIVE_GAMES } from './grandmasterGames';

describe('Phase 4 Module B: Strategy Chamber Content Integrity', () => {
  it('contains at least 6 strategic lessons covering all 6 curriculum categories', () => {
    expect(STRATEGY_LESSONS.length).toBeGreaterThanOrEqual(6);
    const categories = new Set(STRATEGY_LESSONS.map((l) => l.category));
    expect(categories.has('Pawn Structures')).toBe(true);
    expect(categories.has('Weak and Strong Squares')).toBe(true);
    expect(categories.has('Files and Diagonals')).toBe(true);
    expect(categories.has('Piece Activity')).toBe(true);
    expect(categories.has('Positional Plans')).toBe(true);
    expect(categories.has('Positional Evaluation')).toBe(true);
  });

  it('verifies every Strategy lesson FEN, acceptable exercise moves, and candidate plan demos via Chess.js', () => {
    for (const lesson of STRATEGY_LESSONS) {
      const base = new Chess(lesson.startingFen);
      expect(base.turn()).toBe(lesson.playerColor);

      for (const san of lesson.exercise.acceptableMoves) {
        const testBoard = new Chess(lesson.startingFen);
        const res = testBoard.move(san);
        expect(res, `Invalid acceptable move ${san} in ${lesson.id}`).not.toBeNull();
      }

      for (const plan of lesson.candidatePlans) {
        if (!plan.demoMoves) continue;
        const demoBoard = new Chess(lesson.startingFen);
        for (const dm of plan.demoMoves) {
          const r = demoBoard.move(dm);
          expect(r, `Invalid demo move ${dm} in ${lesson.id}/${plan.id}`).not.toBeNull();
        }
      }
    }
  });
});

describe('Phase 4 Module C: Checkmate Vault Pattern Verification', () => {
  it('contains at least 8 verified pattern exercises', () => {
    expect(CHECKMATE_VAULT_PATTERNS.length).toBeGreaterThanOrEqual(8);
  });

  it('verifies every Checkmate Vault FEN, step continuation, and final checkmate state via Chess.js', () => {
    for (const pattern of CHECKMATE_VAULT_PATTERNS) {
      const chess = new Chess(pattern.startingFen);
      expect(chess.turn()).toBe(pattern.sideToSolve);

      for (let i = 0; i < pattern.steps.length; i++) {
        const step = pattern.steps[i];
        const move = chess.move(step.acceptableMoves[0]);
        expect(move, `Illegal solution move ${step.acceptableMoves[0]} in ${pattern.id}`).not.toBeNull();

        if (i < pattern.steps.length - 1 && step.opponentResponse) {
          const rep = chess.move(step.opponentResponse);
          expect(rep, `Illegal opponent response ${step.opponentResponse} in ${pattern.id}`).not.toBeNull();
        }
      }

      expect(chess.isCheckmate(), `Expected checkmate at end of ${pattern.id}`).toBe(true);
    }
  });
});

describe('Phase 4 Module D: Grandmaster Archives Validation & Attribution', () => {
  it('contains at least 5 historical games with valid PGNs, critical plies, and explicit source/licence metadata', () => {
    expect(GRANDMASTER_ARCHIVE_GAMES.length).toBeGreaterThanOrEqual(5);

    for (const game of GRANDMASTER_ARCHIVE_GAMES) {
      const chess = new Chess();
      chess.loadPgn(game.pgn);
      const history = chess.history();
      expect(history.length).toBeGreaterThan(15);

      for (const note of game.curatedAnnotations) {
        expect(note.ply).toBeGreaterThanOrEqual(1);
        expect(note.ply).toBeLessThanOrEqual(history.length);
      }

      expect(game.sourceMetadata.pgnSource.length).toBeGreaterThan(5);
      expect(game.sourceMetadata.scoreLicense.toLowerCase()).toContain('public domain');
      expect(game.sourceMetadata.commentaryAuthor.length).toBeGreaterThan(3);
    }
  });
});
