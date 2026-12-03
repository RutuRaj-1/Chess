import { Square } from 'chess.js';
import {
  AttackMapPieceFilter,
  AttackMapSide,
  BoardOverlaySnapshot,
  OverlayArrow,
  OverlayToggleConfig,
  SquareMarker,
  StrategicAnnotation,
} from '../types/overlays';
import { CandidateLine, EngineAnalysis } from '../types/chess';
import { computeAttackMap, uciMoveToSquares } from '../utils/chessAttackMap';

export type OverlayListener = (snapshot: BoardOverlaySnapshot) => void;

const DEFAULT_TOGGLES: OverlayToggleConfig = {
  showLastMoveArrow: false,
  showBestMoveArrow: true,
  showCandidateArrows: true,
  showVariationArrow: true,
  showAttackMap: false,
  attackMapSide: 'both',
  attackMapPieceFilter: 'all',
  showAnnotations: true,
};

class BoardOverlayService {
  private listeners: Set<OverlayListener> = new Set();
  private toggles: OverlayToggleConfig = { ...DEFAULT_TOGGLES };
  private lastMoveArrow: OverlayArrow | null = null;
  private bestMoveArrow: OverlayArrow | null = null;
  private candidateArrows: OverlayArrow[] = [];
  private variationArrow: OverlayArrow | null = null;
  private squareMarkers: SquareMarker[] = [];
  private tacticalTargets: Square[] = [];
  private strategicAnnotations: StrategicAnnotation[] = [];
  private attackMapSquaresWhite: Square[] = [];
  private attackMapSquaresBlack: Square[] = [];
  private activeFen: string | null = null;

  public getSnapshot(): BoardOverlaySnapshot {
    return {
      toggles: { ...this.toggles },
      lastMoveArrow: this.toggles.showLastMoveArrow ? this.lastMoveArrow : null,
      bestMoveArrow: this.toggles.showBestMoveArrow ? this.bestMoveArrow : null,
      candidateArrows: this.toggles.showCandidateArrows ? [...this.candidateArrows] : [],
      variationArrow: this.toggles.showVariationArrow ? this.variationArrow : null,
      squareMarkers: [...this.squareMarkers],
      tacticalTargets: [...this.tacticalTargets],
      attackMapSquaresWhite: this.toggles.showAttackMap && (this.toggles.attackMapSide === 'w' || this.toggles.attackMapSide === 'both')
        ? [...this.attackMapSquaresWhite]
        : [],
      attackMapSquaresBlack: this.toggles.showAttackMap && (this.toggles.attackMapSide === 'b' || this.toggles.attackMapSide === 'both')
        ? [...this.attackMapSquaresBlack]
        : [],
      strategicAnnotations: this.toggles.showAnnotations ? [...this.strategicAnnotations] : [],
      activeFen: this.activeFen,
    };
  }

  public getToggles(): OverlayToggleConfig {
    return { ...this.toggles };
  }

  public subscribe(listener: OverlayListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public updateToggles(patch: Partial<OverlayToggleConfig>): void {
    this.toggles = { ...this.toggles, ...patch };
    if (this.activeFen && this.toggles.showAttackMap) {
      this.recomputeAttackMap(this.activeFen);
    }
    this.notify();
  }

  public setPositionContext(fen: string, lastMove?: { from: Square; to: Square } | null): void {
    const fenChanged = this.activeFen !== fen;
    this.activeFen = fen;
    this.lastMoveArrow = lastMove ? { from: lastMove.from, to: lastMove.to, kind: 'last-move' } : null;

    if (fenChanged) {
      this.bestMoveArrow = null;
      this.candidateArrows = [];
    }

    if (this.toggles.showAttackMap) {
      this.recomputeAttackMap(fen);
    } else {
      this.attackMapSquaresWhite = [];
      this.attackMapSquaresBlack = [];
    }

    this.notify();
  }

  private recomputeAttackMap(fen: string): void {
    const map = computeAttackMap(fen, this.toggles.attackMapPieceFilter);
    this.attackMapSquaresWhite = map.whiteAttacked;
    this.attackMapSquaresBlack = map.blackAttacked;
  }

  public setEngineAnalysis(analysis: EngineAnalysis | null, expectedFen?: string | null): void {
    if (!analysis || (expectedFen && this.activeFen && expectedFen !== this.activeFen)) {
      this.bestMoveArrow = null;
      this.candidateArrows = [];
      this.notify();
      return;
    }

    const bestSquares = uciMoveToSquares(analysis.bestMoveUci);
    this.bestMoveArrow = bestSquares
      ? { from: bestSquares.from, to: bestSquares.to, kind: 'best', label: analysis.bestMoveSan }
      : null;

    const candidates: CandidateLine[] = analysis.candidateLines ?? [];
    const altArrows: OverlayArrow[] = [];
    for (const c of candidates) {
      if (c.multipv <= 1 || altArrows.length >= 2) continue;
      const sq = uciMoveToSquares(c.moveUci);
      if (sq && (!bestSquares || sq.from !== bestSquares.from || sq.to !== bestSquares.to)) {
        altArrows.push({ from: sq.from, to: sq.to, kind: 'candidate', label: c.moveSan });
      }
    }
    this.candidateArrows = altArrows;
    this.notify();
  }

  public setVariationArrow(from: Square | null, to: Square | null, label?: string): void {
    this.variationArrow = from && to ? { from, to, kind: 'variation', label } : null;
    this.notify();
  }

  public setSquareMarkers(markers: SquareMarker[]): void {
    this.squareMarkers = markers;
    this.notify();
  }

  public setTacticalTargets(squares: Square[]): void {
    this.tacticalTargets = squares;
    this.notify();
  }

  public setStrategicAnnotations(annotations: StrategicAnnotation[]): void {
    this.strategicAnnotations = annotations;
    this.notify();
  }

  public setAttackMapMode(enabled: boolean, side?: AttackMapSide, pieceFilter?: AttackMapPieceFilter): void {
    this.toggles = {
      ...this.toggles,
      showAttackMap: enabled,
      attackMapSide: side ?? this.toggles.attackMapSide,
      attackMapPieceFilter: pieceFilter ?? this.toggles.attackMapPieceFilter,
    };
    if (enabled && this.activeFen) {
      this.recomputeAttackMap(this.activeFen);
    } else if (!enabled) {
      this.attackMapSquaresWhite = [];
      this.attackMapSquaresBlack = [];
    }
    this.notify();
  }

  public clearPositionOverlays(): void {
    this.bestMoveArrow = null;
    this.candidateArrows = [];
    this.variationArrow = null;
    this.squareMarkers = [];
    this.tacticalTargets = [];
    this.strategicAnnotations = [];
    this.notify();
  }

  public clearAll(): void {
    this.lastMoveArrow = null;
    this.bestMoveArrow = null;
    this.candidateArrows = [];
    this.variationArrow = null;
    this.squareMarkers = [];
    this.tacticalTargets = [];
    this.strategicAnnotations = [];
    this.attackMapSquaresWhite = [];
    this.attackMapSquaresBlack = [];
    this.notify();
  }
}

export const boardOverlayService = new BoardOverlayService();
