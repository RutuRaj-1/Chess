import { describe, it, expect, beforeEach } from 'vitest';
import { PgnParser } from './PgnParser';
import { AnalysisJobService, EngineEvaluatorAdapter } from './AnalysisJobService';
import { classifyMove, computeMoverEvaluationLoss } from './MoveClassifier';
import { detectSupportedConcepts, extractSuggestedPuzzles } from './MistakeAnalyzer';
import { EngineAnalysis } from '../../types/chess';
import { ImportedGame } from '../../types/analysis';
import { Chess } from 'chess.js';

function makeImportedGame(pgn: string): ImportedGame {
  const parsed = PgnParser.parseSingleGame(pgn);
  if (!parsed.valid || !parsed.game) throw new Error('Invalid test PGN');
  return {
    ...parsed.game,
    id: 'test-game-1',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

describe('MoveClassifier & Evaluation Perspective', () => {
  it('computes evaluation loss accurately for both White and Black perspectives', () => {
    // White-relative eval dropped from +150 to -100 on White's move -> White lost 250 cp
    const whiteLoss = computeMoverEvaluationLoss(
      { scoreCp: 150, winProbability: 64 },
      { scoreCp: -100, winProbability: 40 },
      'w'
    );
    expect(whiteLoss.cpLossMover).toBe(250);

    // White-relative eval went from -180 (Black winning) to +120 (White winning) on Black's move -> Black lost 300 cp
    const blackLoss = computeMoverEvaluationLoss(
      { scoreCp: -180, winProbability: 34 },
      { scoreCp: 120, winProbability: 61 },
      'b'
    );
    expect(blackLoss.cpLossMover).toBe(300);
  });

  it('handles mate swings separately from normal centipawns and classifies forced moves cleanly', () => {
    const missedMate = classifyMove(
      'a2a3',
      'd1d8',
      { scoreMate: 2, winProbability: 99 },
      { scoreCp: -50, winProbability: 46 },
      'w',
      false
    );
    expect(missedMate.isMateSwing).toBe(true);
    expect(missedMate.classification).toBe('blunder');

    const forced = classifyMove(
      'g1h1',
      'g1h1',
      { scoreCp: -200, winProbability: 30 },
      { scoreCp: -210, winProbability: 29 },
      'w',
      true
    );
    expect(forced.classification).toBe('forced');
    expect(forced.cpLossMover).toBe(0);
  });
});

describe('AnalysisJobService Queue, Cache, Cancellation & Mistake Extraction', () => {
  let calls: number;
  beforeEach(() => {
    calls = 0;
  });

  it('evaluates game positions sequentially once per FEN, caches hits, and flags blunders', async () => {
    const game = makeImportedGame(`[White "A"]\n[Black "B"]\n[Result "*"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 g6 *`);

    const mockAdapter: EngineEvaluatorAdapter = {
      evaluatePositionAsync: async ({ fen }) => {
        calls++;
        // Penalize Black sharply after 3...g6 (c6 knight + g6 pawn -> rank 6 has "2n3p1")
        if (fen.includes('2n3p1')) {
          return {
            depth: 12,
            scoreMate: 1,
            winProbability: 99,
            bestMoveUci: 'h5e5',
            bestMoveSan: 'Qxe5+',
            pvUci: ['h5e5'],
            pvSan: ['Qxe5+'],
          };
        }
        return {
          depth: 12,
          scoreCp: 20,
          winProbability: 52,
          bestMoveUci: 'g8f6',
          bestMoveSan: 'Nf6',
          pvUci: ['g8f6', 'h5f3'],
          pvSan: ['Nf6', 'Qf3'],
        };
      },
      stop: () => {},
      getMetadata: () => ({ version: '19.0.1' }),
    };

    const jobService = new AnalysisJobService(mockAdapter);
    const res1 = await jobService.analyzeGame(game, 'quick', undefined, false);
    expect(res1).not.toBeNull();
    expect(res1?.plies).toHaveLength(6);
    expect(res1?.criticalMoments.length).toBeGreaterThanOrEqual(1);
    expect(calls).toBe(7); // start + 6 plies

    // Second run with same mode should hit cache completely
    const res2 = await jobService.analyzeGame(game, 'quick', undefined, false);
    expect(res2).not.toBeNull();
    expect(calls).toBe(7);
  });

  it('cancels active analysis cleanly without applying stale results', async () => {
    const game = makeImportedGame(`[White "A"]\n[Black "B"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 *`);

    let serviceRef: AnalysisJobService;
    const mockAdapter: EngineEvaluatorAdapter = {
      evaluatePositionAsync: async () => {
        await new Promise((r) => setTimeout(r, 25));
        if (calls++ === 1) {
          serviceRef.cancel();
        }
        return {
          depth: 8,
          scoreCp: 15,
          winProbability: 51,
          bestMoveUci: 'e2e4',
          bestMoveSan: 'e4',
          pvUci: ['e2e4'],
          pvSan: ['e4'],
        };
      },
      stop: () => {},
    };

    serviceRef = new AnalysisJobService(mockAdapter);
    const result = await serviceRef.analyzeGame(game, 'quick', undefined, false);
    expect(result).toBeNull();
    expect(serviceRef.getProgress().status).toBe('cancelled');
  });

  it('retries transient failure and extracts validated puzzle drafts only when continuation is legal', async () => {
    const game = makeImportedGame(`[White "A"]\n[Black "B"]\n[Result "*"]\n\n1. e4 e5 *`);
    let failOnce = true;
    const retryService = new AnalysisJobService({
      evaluatePositionAsync: async () => {
        if (failOnce) {
          failOnce = false;
          throw new Error('TRANSIENT_WORKER_GLITCH');
        }
        return {
          depth: 8,
          scoreCp: 10,
          winProbability: 51,
          bestMoveUci: 'e2e4',
          bestMoveSan: 'e4',
          pvUci: ['e2e4'],
          pvSan: ['e4'],
        };
      },
      stop: () => {},
    });
    const recovered = await retryService.analyzeGame(game, 'quick', undefined, false);
    expect(recovered).not.toBeNull();
    expect(failOnce).toBe(false);

    const chess = new Chess('r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4');
    const fenBefore = chess.fen();
    const played = chess.move('d3')!;
    const fenAfter = chess.fen();

    const plyEval = {
      ply: 9,
      moveNumber: 5,
      sideToMove: 'w' as const,
      playedSan: played.san,
      playedUci: `${played.from}${played.to}`,
      fenBefore,
      fenAfter,
      evalBefore: { scoreCp: 220, winProbability: 70 },
      evalAfter: { scoreCp: 10, winProbability: 51 },
      cpLossMover: 210,
      isMateSwing: false,
      bestMoveUci: 'c4f7',
      bestMoveSan: 'Bxf7+',
      pvUci: ['c4f7', 'e8f7', 'f3e5'],
      pvSan: ['Bxf7+', 'Kxf7', 'Nxe5+'],
      depth: 12,
      timeMs: 50,
      engineVersion: '19.0.1',
      mode: 'standard' as const,
      classification: 'mistake' as const,
      isForced: false,
    };

    const concepts = detectSupportedConcepts(fenBefore, played.san, plyEval);
    expect(concepts.length).toBeGreaterThanOrEqual(1);

    const puzzles = extractSuggestedPuzzles(
      'g-1',
      [
        {
          id: 'cm-1',
          gameId: 'g-1',
          ply: 9,
          moveNumber: 5,
          sideToMove: 'w',
          fenBefore,
          playedSan: 'd3',
          bestMoveSan: 'Bxf7+',
          bestMoveUci: 'c4f7',
          evalBefore: plyEval.evalBefore,
          evalAfter: plyEval.evalAfter,
          cpLossMover: 210,
          isMateSwing: false,
          pvSan: plyEval.pvSan,
          pvUci: plyEval.pvUci,
          classification: 'mistake',
          conceptTags: concepts,
          explanationStatus: 'auto-heuristic',
          summary: 'Missed Bxf7+ deflection sacrifice.',
        },
      ],
      [plyEval]
    );

    expect(puzzles).toHaveLength(1);
    expect(puzzles[0].expectedMoveSan).toBe('Bxf7+');
    expect(puzzles[0].validationStatus).toBe('verified-draft');
    expect(puzzles[0].status).toBe('draft');
  });
});
