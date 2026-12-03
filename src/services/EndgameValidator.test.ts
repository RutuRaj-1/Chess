import { describe, it, expect, beforeEach } from 'vitest';
import { Chess } from 'chess.js';
import { ENDGAME_LESSONS } from '../content/endgameLessons';
import { EndgameValidator } from './EndgameValidator';
import { endgameProgressService } from './EndgameProgressService';

describe('Endgame Citadel Interactive Solver & Content Integrity (Module C)', () => {
  let validator: EndgameValidator;

  beforeEach(() => {
    endgameProgressService.resetAll();
    validator = new EndgameValidator();
  });

  it('verifies every lesson starting FEN, node FENs, acceptable moves, and transitions via chess.js', () => {
    expect(ENDGAME_LESSONS.length).toBeGreaterThanOrEqual(6);

    for (const lesson of ENDGAME_LESSONS) {
      const startChess = new Chess(lesson.initialFen);
      expect(startChess.fen()).toBeTruthy();

      const root = lesson.nodes[lesson.rootNodeId];
      expect(root).toBeDefined();
      expect(root.fen.split(' ').slice(0, 2)).toEqual(startChess.fen().split(' ').slice(0, 2));

      for (const [, node] of Object.entries(lesson.nodes)) {
        for (const branch of node.acceptableMoves) {
          const clone = new Chess(node.fen);
          const m = clone.move(branch.san);
          expect(m, `${lesson.id}/${node.id} move ${branch.san}`).not.toBeNull();

          if (branch.opponentResponse) {
            const reply = clone.move(branch.opponentResponse);
            expect(reply, `${lesson.id}/${node.id} reply ${branch.opponentResponse}`).not.toBeNull();
          }
          if (branch.nextNodeId) {
            const next = lesson.nodes[branch.nextNodeId];
            expect(next, `missing nextNodeId ${branch.nextNodeId}`).toBeDefined();
            expect(clone.fen().split(' ').slice(0, 2)).toEqual(next.fen.split(' ').slice(0, 2));
          }
        }
      }
    }
  });

  it('supports primary and alternative correct moves with branching continuations in Direct Opposition', () => {
    const opp = ENDGAME_LESSONS.find((l) => l.id === 'lesson-opposition')!;
    validator.startLesson(opp);

    // Step 1: Ke4 -> Ke7
    const r1 = validator.validateMove('Ke4');
    expect(r1.valid).toBe(true);
    if (r1.valid) expect(r1.opponentResponse).toBe('Ke7');

    // Wrong move rejected without advancing node
    const bad = validator.validateMove('e6+');
    expect(bad.valid).toBe(false);
    expect(validator.getState()?.currentNodeId).toBe('opp-1');

    // Step 2: Alternative outflanking move Kf5 (instead of ideal Kd5) -> opponent plays Kf7 -> opp-2-right
    const alt = validator.validateMove('Kf5');
    expect(alt.valid).toBe(true);
    if (alt.valid) {
      expect(alt.isIdeal).toBe(false);
      expect(alt.opponentResponse).toBe('Kf7');
      expect(alt.nextNodeId).toBe('opp-2-right');
    }

    const r3 = validator.validateMove('e6+');
    expect(r3.valid).toBe(true);

    const r4 = validator.validateMove('Ke5');
    expect(r4.valid).toBe(true);
    if (r4.valid) expect(r4.completed).toBe(true);
    expect(validator.getState()?.status).toBe('complete');
  });

  it('validates pawn promotion objective cleanly in Rule of the Square (including underpromotion to Rook)', () => {
    const sqLesson = ENDGAME_LESSONS.find((l) => l.id === 'lesson-rule-of-square')!;
    validator.startLesson(sqLesson);

    expect(validator.validateMove('a6').valid).toBe(true);
    expect(validator.validateMove('a7').valid).toBe(true);
    const promo = validator.validateMove('a8=R');
    expect(promo.valid).toBe(true);
    if (promo.valid) expect(promo.completed).toBe(true);
    expect(validator.getState()?.status).toBe('complete');
  });

  it('validates checkmate completion immediately when actual checkmate is delivered (K+Q vs K & K+R vs K)', () => {
    const kq = ENDGAME_LESSONS.find((l) => l.id === 'lesson-kq-mate')!;
    validator.startLesson(kq);
    expect(validator.validateMove('Qe7').valid).toBe(true);
    const mate = validator.validateMove('Qg7#');
    expect(mate.valid).toBe(true);
    if (mate.valid) expect(mate.completed).toBe(true);

    const kr = ENDGAME_LESSONS.find((l) => l.id === 'lesson-kr-mate')!;
    validator.startLesson(kr);
    expect(validator.validateMove('Rh2').valid).toBe(true);
    const mateR = validator.validateMove('Rh8#');
    expect(mateR.valid).toBe(true);
    if (mateR.valid) expect(mateR.completed).toBe(true);
  });

  it('tracks 5 progressive hint levels and resets cleanly', () => {
    const lucena = ENDGAME_LESSONS.find((l) => l.id === 'lesson-lucena')!;
    validator.startLesson(lucena);

    const h1 = validator.requestProgressiveHint();
    expect(h1.level).toBe(1);
    expect(h1.importantSquares).toEqual([]);

    const h2 = validator.requestProgressiveHint();
    expect(h2.level).toBe(2);
    expect(h2.importantSquares.length).toBeGreaterThan(0);

    const h3 = validator.requestProgressiveHint();
    expect(h3.level).toBe(3);

    const h4 = validator.requestProgressiveHint();
    expect(h4.level).toBe(4);
    expect(h4.candidateUci).toEqual({ from: 'f1', to: 'f4' });

    const h5 = validator.requestProgressiveHint();
    expect(h5.level).toBe(5);
    expect(h5.text).toContain('Rf4');

    validator.reset();
    expect(validator.getState()).toBeNull();
  });
});
