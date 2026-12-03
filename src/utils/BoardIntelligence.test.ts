import { describe, it, expect, beforeEach } from 'vitest';
import { computeAttackMap } from '../utils/chessAttackMap';
import { boardOverlayService } from '../services/BoardOverlayService';
import { BoardOverlayManager } from '../game/overlays/BoardOverlayManager';
import { UCIParser } from '../services/engine/UCIParser';

describe('Visual Board Intelligence, Attack Maps & Overlay Geometry (Module E)', () => {
  beforeEach(() => {
    boardOverlayService.clearAll();
    boardOverlayService.updateToggles({
      showLastMoveArrow: true,
      showBestMoveArrow: true,
      showCandidateArrows: true,
      showVariationArrow: true,
      showAttackMap: true,
      attackMapSide: 'both',
      attackMapPieceFilter: 'all',
    });
  });

  it('parses Stockfish 19 MultiPV info lines while preserving rank-1 evaluation and alternative candidates', () => {
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const l1 = UCIParser.parseLine('info depth 10 multipv 1 score cp 28 pv e2e4 e7e5');
    const l2 = UCIParser.parseLine('info depth 10 multipv 2 score cp 22 pv d2d4 d7d5');

    let analysis = UCIParser.formatAnalysis(l1, startFen);
    analysis = UCIParser.formatAnalysis(l2, startFen, analysis);

    expect(analysis.bestMoveUci).toBe('e2e4');
    expect(analysis.bestMoveSan).toBe('e4');
    expect(analysis.scoreCp).toBe(28);
    expect(analysis.candidateLines).toHaveLength(2);
    expect(analysis.candidateLines?.[1].moveSan).toBe('d4');

    boardOverlayService.setPositionContext(startFen, { from: 'e2', to: 'e4' });
    boardOverlayService.setEngineAnalysis(analysis, startFen);
    const snap = boardOverlayService.getSnapshot();
    expect(snap.bestMoveArrow).toEqual({ from: 'e2', to: 'e4', kind: 'best', label: 'e4' });
    expect(snap.candidateArrows).toEqual([{ from: 'd2', to: 'd4', kind: 'candidate', label: 'd4' }]);
    expect(snap.lastMoveArrow).toEqual({ from: 'e2', to: 'e4', kind: 'last-move' });
  });

  it('clears previous position engine overlays when FEN changes across consecutive positions', () => {
    const fen1 = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const fen2 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';

    boardOverlayService.setPositionContext(fen1);
    boardOverlayService.setEngineAnalysis({
      depth: 10,
      bestMoveUci: 'e2e4',
      bestMoveSan: 'e4',
      pvUci: ['e2e4'],
      pvSan: ['e4'],
    }, fen1);

    expect(boardOverlayService.getSnapshot().bestMoveArrow).not.toBeNull();

    boardOverlayService.setPositionContext(fen2);
    expect(boardOverlayService.getSnapshot().bestMoveArrow).toBeNull();
    expect(boardOverlayService.getSnapshot().candidateArrows).toEqual([]);
  });

  it('distinguishes attack maps from legal moves under absolute pin constraints', () => {
    // White King e1, White Knight e2 pinned by Black Rook e8 along the e-file!
    const pinnedFen = '4r2k/8/8/8/8/8/4N3/4K3 w - - 0 1';
    const map = computeAttackMap(pinnedFen, 'all');

    // Pseudo-legal knight attack squares exist (c1, c3, d4, f4, g3, g1)
    expect(map.byPieceType.n.w).toContain('d4');
    expect(map.byPieceType.n.w).toContain('f4');

    // Pinned Knight on e2 is detected and has ZERO fully legal moves!
    expect(map.pinnedSquares).toContain('e2');
    expect(map.legalDestinationsBySquare['e2']).toBeUndefined();

    // Also Black Rook on e8 attacks squares down e-file until e2 (doesn't pass through e2 onto e1!)
    expect(map.byPieceType.r.b).toContain('e2');
    expect(map.byPieceType.r.b).not.toContain('e1');
  });

  it('keeps overlay square centers accurately aligned across White/Black flips and canvas resizes', () => {
    // Unflipped 80px squares, offset (20, 20)
    const a1White = BoardOverlayManager.computeSquareCenter('a1', 80, { x: 20, y: 20 }, false)!;
    const h8White = BoardOverlayManager.computeSquareCenter('h8', 80, { x: 20, y: 20 }, false)!;
    expect(a1White).toEqual({ cx: 20 + 40, cy: 20 + 7 * 80 + 40 });
    expect(h8White).toEqual({ cx: 20 + 7 * 80 + 40, cy: 20 + 40 });

    // Flipped (Black at bottom): a1 and h8 mirror symmetrically
    const a1Black = BoardOverlayManager.computeSquareCenter('a1', 80, { x: 20, y: 20 }, true)!;
    const h8Black = BoardOverlayManager.computeSquareCenter('h8', 80, { x: 20, y: 20 }, true)!;
    expect(a1Black).toEqual(h8White);
    expect(h8Black).toEqual(a1White);

    // Canvas resize (60px squares, offset (10, 10))
    const e4Resized = BoardOverlayManager.computeSquareCenter('e4', 60, { x: 10, y: 10 }, false)!;
    expect(e4Resized).toEqual({ cx: 10 + 4 * 60 + 30, cy: 10 + 4 * 60 + 30 });
  });
});
