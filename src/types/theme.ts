// Chess Visual Customisation Schema & Types — Phase 6 Module D

export type BoardThemeId =
  | 'atlas-obsidian'
  | 'royal-walnut'
  | 'ivory-marble'
  | 'emerald-academy'
  | 'midnight-blue'
  | 'tournament-classic';

export type PieceThemeId =
  | 'atlas-classic'
  | 'tournament-staunton'
  | 'royal-gold'
  | 'minimal-ivory';

export interface BoardThemeDefinition {
  id: BoardThemeId;
  name: string;
  description: string;
  lightSquareHex: string;
  darkSquareHex: string;
  lightSquareInt: number;
  darkSquareInt: number;
  outerBorderInt: number;
  innerAccentInt: number;
  coordinateTextHex: string;
  selectionHighlightInt: number;
  checkHighlightInt: number;
  /** Theme-calibrated overlay palette preserving readability across light and dark boards */
  overlayPalette: {
    bestArrowInt: number;
    candidateArrowInt: number;
    variationArrowInt: number;
    lastMoveArrowInt: number;
    threatArrowInt: number;
    whiteAttackInt: number;
    keySquareInt: number;
  };
}

export interface PieceThemeDefinition {
  id: PieceThemeId;
  name: string;
  description: string;
  whiteFill: string;
  whiteStroke: string;
  whiteHighlight: string;
  blackFill: string;
  blackStroke: string;
  blackHighlight: string;
  styleVariant: 'atlas' | 'staunton' | 'royal' | 'minimal';
}

export interface AppearancePreferences {
  boardTheme: BoardThemeId;
  pieceTheme: PieceThemeId;
  showCoordinates: boolean;
  highlightLastMove: boolean;
}
