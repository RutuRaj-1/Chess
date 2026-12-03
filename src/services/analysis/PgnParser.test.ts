import { describe, it, expect, beforeEach } from 'vitest';
import { PgnParser } from './PgnParser';
import { GameImportService } from './GameImportService';
import { gameRepository } from './GameRepository';

describe('PgnParser & GameRepository', () => {
  beforeEach(() => {
    gameRepository.clearAllForTests();
  });

  it('parses a valid single game with comments, NAGs, variations, and Chess.com clocks', () => {
    const pgn = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.03.01"]
[White "PlayerA"]
[Black "PlayerB"]
[WhiteElo "1520"]
[BlackElo "1495"]
[Result "1-0"]
[ECO "C50"]

1. e4 { [%clk 0:05:00] Central space } e5 (1... c5 2. Nf3) 2. Nf3 $1 Nc6 3. Bc4 Bc5 1-0`;

    const res = PgnParser.parseSingleGame(pgn);
    expect(res.valid).toBe(true);
    expect(res.game?.sourceFormat).toBe('chesscom');
    expect(res.game?.headers.WhiteElo).toBe('1520');
    expect(res.game?.totalPlies).toBe(6);
    expect(res.game?.moves[0].comment).toContain('Central space');
    expect(res.game?.moves[1].variations?.[0]).toEqual(['c5', 'Nf3']);
    expect(res.game?.moves[2].nags).toContain('$1');
    expect(res.game?.originalPgn).toContain('1. e4');
  });

  it('splits and validates multiple games in a single PGN batch', () => {
    const batch = `[Event "Game 1"]
[White "W1"]
[Black "B1"]
[Result "1-0"]

1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0

[Event "Game 2"]
[White "W2"]
[Black "B2"]
[Result "*"]

1. d4 d5 2. c4 *`;

    const preview = PgnParser.parseBatch(batch);
    expect(preview.totalDetected).toBe(2);
    expect(preview.validGames).toHaveLength(2);
    expect(preview.invalidGames).toHaveLength(0);
    expect(preview.validGames[1].warnings.length).toBeGreaterThan(0); // incomplete * warning
  });

  it('rejects malformed SAN moves cleanly with diagnostic error', () => {
    const badPgn = `[White "A"]
[Black "B"]
[Result "*"]

1. e4 e5 2. Qxf8+ *`;

    const res = PgnParser.parseSingleGame(badPgn);
    expect(res.valid).toBe(false);
    expect(res.errors[0]).toContain('Qxf8+');
  });

  it('rejects invalid starting [FEN] headers', () => {
    const badFenPgn = `[FEN "not-a-valid-fen"]
[SetUp "1"]

1. e4 *`;

    const res = PgnParser.parseSingleGame(badFenPgn);
    expect(res.valid).toBe(false);
    expect(res.errors[0]).toContain('Invalid starting FEN');
  });

  it('supports custom valid [FEN] setups and preserves original PGN on export', () => {
    const customFenPgn = `[Event "Endgame Study"]
[White "Student"]
[Black "Bot"]
[FEN "4k3/8/8/4P3/8/4K3/8/8 w - - 0 1"]
[SetUp "1"]
[Result "*"]

1. Ke4 Ke7 *`;

    const { imported } = GameImportService.importPgnText(customFenPgn);
    expect(imported).toHaveLength(1);
    const exported = gameRepository.exportOriginalPgn(imported[0].id);
    expect(exported).toContain('4k3/8/8/4P3/8/4K3/8/8 w - - 0 1');
    expect(exported).toContain('1. Ke4 Ke7 *');
  });
});
