import { describe, it, expect } from 'vitest';
import { VERIFIED_OPENINGS } from './openings';
import { Chess } from 'chess.js';

describe('Verified Openings Content Integrity', () => {
  it('has at least 8 verified opening systems with expanded branches', () => {
    expect(VERIFIED_OPENINGS.length).toBeGreaterThanOrEqual(8);
  });

  for (const opening of VERIFIED_OPENINGS) {
    describe(`Opening: ${opening.name} (${opening.eco})`, () => {
      it('has a 100% legal mainline sequence', () => {
        const game = new Chess();
        for (const san of opening.mainline) {
          const move = game.move(san);
          expect(move, `Move ${san} must be legal in ${opening.name}`).toBeTruthy();
        }
      });

      for (const variation of opening.variations) {
        it(`has a 100% legal variation line: ${variation.name}`, () => {
          const game = new Chess();
          for (const san of variation.moves) {
            const move = game.move(san);
            expect(move, `Move ${san} must be legal in ${variation.name}`).toBeTruthy();
          }
          // Verify resulting FEN pieces match
          const computedFen = game.fen().split(' ')[0];
          const expectedFen = variation.fen.split(' ')[0];
          expect(computedFen).toBe(expectedFen);
        });
      }
    });
  }
});
