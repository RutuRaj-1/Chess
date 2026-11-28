import { describe, it, expect } from 'vitest';
import { VERIFIED_TACTICAL_PUZZLES } from './tactics';
import { Chess } from 'chess.js';

describe('Verified Tactical Puzzles Integrity', () => {
  it('contains at least 5 playable puzzles covering all core motifs', () => {
    expect(VERIFIED_TACTICAL_PUZZLES.length).toBeGreaterThanOrEqual(5);

    const motifs = new Set(VERIFIED_TACTICAL_PUZZLES.map((p) => p.motif));
    expect(motifs.has('Fork')).toBe(true);
    expect(motifs.has('Pin')).toBe(true);
    expect(motifs.has('Skewer')).toBe(true);
    expect(motifs.has('Discovered Attack')).toBe(true);
    expect(motifs.has('Back-Rank Tactic')).toBe(true);
  });

  for (const puzzle of VERIFIED_TACTICAL_PUZZLES) {
    it(`validates puzzle: ${puzzle.title} (${puzzle.motif})`, () => {
      const game = new Chess(puzzle.fen);
      expect(game.turn()).toBe(puzzle.turn);

      for (const step of puzzle.solution) {
        const playerMove = game.move(step.playerMove);
        expect(playerMove, `Player move ${step.playerMove} must be legal`).toBeTruthy();

        if (step.opponentResponse) {
          const botMove = game.move(step.opponentResponse);
          expect(botMove, `Opponent move ${step.opponentResponse} must be legal`).toBeTruthy();
        }
      }
    });
  }
});
