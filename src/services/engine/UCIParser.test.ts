import { describe, it, expect } from 'vitest';
import { UCIParser } from './UCIParser';

describe('UCIParser', () => {
  it('parses uciok and readyok correctly', () => {
    expect(UCIParser.parseLine('uciok')).toEqual({ type: 'uciok', raw: 'uciok' });
    expect(UCIParser.parseLine('readyok')).toEqual({ type: 'readyok', raw: 'readyok' });
  });

  it('parses bestmove and ponder', () => {
    const res = UCIParser.parseLine('bestmove e2e4 ponder e7e5');
    expect(res.type).toBe('bestmove');
    expect(res.bestMoveUci).toBe('e2e4');
    expect(res.ponderUci).toBe('e7e5');
  });

  it('parses info lines with depth, score cp, and pv', () => {
    const line = 'info depth 12 seldepth 16 score cp 45 nodes 12000 nps 150000 time 80 pv e2e4 e7e5 g1f3 b8c6';
    const parsed = UCIParser.parseLine(line);
    expect(parsed.type).toBe('info');
    expect(parsed.depth).toBe(12);
    expect(parsed.seldepth).toBe(16);
    expect(parsed.scoreCp).toBe(45);
    expect(parsed.pvUci).toEqual(['e2e4', 'e7e5', 'g1f3', 'b8c6']);
  });

  it('converts evaluation perspective to White-relative score correctly', () => {
    // When White is to move, +45 cp remains +45 cp
    const whiteFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const parsed = UCIParser.parseLine('info depth 10 score cp 45 pv e2e4');
    const formattedWhite = UCIParser.formatAnalysis(parsed, whiteFen);
    expect(formattedWhite.scoreCp).toBe(45);

    // When Black is to move, +45 cp from engine means Black is ahead (+45 for Black).
    // Our White-relative convention must convert this to -45 cp!
    const blackFen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
    const formattedBlack = UCIParser.formatAnalysis(parsed, blackFen);
    expect(formattedBlack.scoreCp).toBe(-45);
  });

  it('parses mate scores correctly with perspective', () => {
    const whiteFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const parsed = UCIParser.parseLine('info depth 8 score mate 2 pv d1h5');
    const formatted = UCIParser.formatAnalysis(parsed, whiteFen);
    expect(formatted.scoreMate).toBe(2);
    expect(formatted.winProbability).toBe(99);
  });

  it('converts UCI PV moves into legal SAN notation', () => {
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const parsed = UCIParser.parseLine('info depth 10 score cp 20 pv e2e4 e7e5 g1f3 b8c6 f1c4');
    const formatted = UCIParser.formatAnalysis(parsed, startFen);
    expect(formatted.pvSan).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
    expect(formatted.bestMoveSan).toBe('e4');
  });
});
