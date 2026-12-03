import { PieceSymbol, Square } from 'chess.js';

export type OverlayArrowKind = 'best' | 'candidate' | 'variation' | 'last-move' | 'threat';

export type StrategicAnnotationKind =
  | 'weak_square'
  | 'strong_square'
  | 'outpost'
  | 'open_file'
  | 'pawn_break'
  | 'king_danger'
  | 'tactical_target'
  | 'defensive_resource';

export interface StrategicAnnotation {
  square: Square;
  kind: StrategicAnnotationKind;
  label?: string;
  description?: string;
  side?: 'w' | 'b';
}

export interface OverlayArrow {
  from: Square;
  to: Square;
  kind: OverlayArrowKind;
  label?: string;
}

export interface SquareMarker {
  square: Square;
  color: 'best' | 'candidate' | 'threat' | 'gold' | 'custom' | 'key';
  style?: 'fill' | 'ring' | 'target';
  label?: string;
}

export type AttackMapPieceFilter = 'all' | PieceSymbol;
export type AttackMapSide = 'w' | 'b' | 'both';

export interface OverlayToggleConfig {
  showLastMoveArrow: boolean;
  showBestMoveArrow: boolean;
  showCandidateArrows: boolean;
  showVariationArrow: boolean;
  showAttackMap: boolean;
  attackMapSide: AttackMapSide;
  attackMapPieceFilter: AttackMapPieceFilter;
  showAnnotations: boolean;
}

export interface BoardOverlaySnapshot {
  toggles: OverlayToggleConfig;
  lastMoveArrow: OverlayArrow | null;
  bestMoveArrow: OverlayArrow | null;
  candidateArrows: OverlayArrow[];
  variationArrow: OverlayArrow | null;
  squareMarkers: SquareMarker[];
  tacticalTargets: Square[];
  attackMapSquaresWhite: Square[];
  attackMapSquaresBlack: Square[];
  strategicAnnotations: StrategicAnnotation[];
  activeFen: string | null;
}
