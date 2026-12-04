// ThemeService — Phase 6 Module D
// Manages Board Themes (6 palettes), Piece Themes (4 SVG sets), contrast-aware overlay colors,
// and automatic local/cloud persistence via SettingsService.

import {
  AppearancePreferences,
  BoardThemeDefinition,
  BoardThemeId,
  PieceThemeDefinition,
  PieceThemeId,
} from '../../types/theme';
import { settingsService } from '../SettingsService';

export const BOARD_THEMES: Record<BoardThemeId, BoardThemeDefinition> = {
  'atlas-obsidian': {
    id: 'atlas-obsidian',
    name: 'Atlas Obsidian',
    description: 'Signature dark academy slate and warm alabaster with gilded borders.',
    lightSquareHex: '#CAC2B2',
    darkSquareHex: '#242A38',
    lightSquareInt: 0xcac2b2,
    darkSquareInt: 0x242a38,
    outerBorderInt: 0x3d4860,
    innerAccentInt: 0xe2b857,
    coordinateTextHex: '#a6863a',
    selectionHighlightInt: 0xe2b857,
    checkHighlightInt: 0xef4444,
    overlayPalette: {
      bestArrowInt: 0x2dd4bf,
      candidateArrowInt: 0x818cf8,
      variationArrowInt: 0xe2b857,
      lastMoveArrowInt: 0xe2b857,
      threatArrowInt: 0xef4444,
      whiteAttackInt: 0x60a5fa,
      keySquareInt: 0x34d399,
    },
  },
  'royal-walnut': {
    id: 'royal-walnut',
    name: 'Royal Walnut',
    description: 'Hand-rubbed European walnut dark squares paired with warm satin maple.',
    lightSquareHex: '#E5CFAF',
    darkSquareHex: '#6F472D',
    lightSquareInt: 0xe5cfaf,
    darkSquareInt: 0x6f472d,
    outerBorderInt: 0x4b2e1d,
    innerAccentInt: 0xd4a44a,
    coordinateTextHex: '#d4a44a',
    selectionHighlightInt: 0xf59e0b,
    checkHighlightInt: 0xdc2626,
    overlayPalette: {
      bestArrowInt: 0x0d9488,
      candidateArrowInt: 0x6366f1,
      variationArrowInt: 0xd97706,
      lastMoveArrowInt: 0xf59e0b,
      threatArrowInt: 0xef4444,
      whiteAttackInt: 0x3b82f6,
      keySquareInt: 0x10b981,
    },
  },
  'ivory-marble': {
    id: 'ivory-marble',
    name: 'Ivory Marble',
    description: 'Cool architectural stone tiles calibrated for soft study contrast.',
    lightSquareHex: '#EFECE6',
    darkSquareHex: '#7B848E',
    lightSquareInt: 0xefece6,
    darkSquareInt: 0x7b848e,
    outerBorderInt: 0x525b66,
    innerAccentInt: 0x14b8a6,
    coordinateTextHex: '#94a3b8',
    selectionHighlightInt: 0x0ea5e9,
    checkHighlightInt: 0xe11d48,
    overlayPalette: {
      bestArrowInt: 0x0f766e,
      candidateArrowInt: 0x4f46e5,
      variationArrowInt: 0xd97706,
      lastMoveArrowInt: 0x0284c7,
      threatArrowInt: 0xe11d48,
      whiteAttackInt: 0x2563eb,
      keySquareInt: 0x059669,
    },
  },
  'emerald-academy': {
    id: 'emerald-academy',
    name: 'Emerald Academy',
    description: 'Classic tournament felt-green squares balanced with soft linen ivory.',
    lightSquareHex: '#E8EBD8',
    darkSquareHex: '#35664C',
    lightSquareInt: 0xe8ebd8,
    darkSquareInt: 0x35664c,
    outerBorderInt: 0x234433,
    innerAccentInt: 0xe2b857,
    coordinateTextHex: '#86efac',
    selectionHighlightInt: 0xfacc15,
    checkHighlightInt: 0xef4444,
    overlayPalette: {
      bestArrowInt: 0x0ea5e9,
      candidateArrowInt: 0x818cf8,
      variationArrowInt: 0xeab308,
      lastMoveArrowInt: 0xfacc15,
      threatArrowInt: 0xf43f5e,
      whiteAttackInt: 0x38bdf8,
      keySquareInt: 0xa3e635,
    },
  },
  'midnight-blue': {
    id: 'midnight-blue',
    name: 'Midnight Blue',
    description: 'Deep sapphire slate squares for late-night tactical calculation.',
    lightSquareHex: '#C5D1DF',
    darkSquareHex: '#253953',
    lightSquareInt: 0xc5d1df,
    darkSquareInt: 0x253953,
    outerBorderInt: 0x1a283c,
    innerAccentInt: 0x38bdf8,
    coordinateTextHex: '#7dd3fc',
    selectionHighlightInt: 0x38bdf8,
    checkHighlightInt: 0xf43f5e,
    overlayPalette: {
      bestArrowInt: 0x2dd4bf,
      candidateArrowInt: 0xa78bfa,
      variationArrowInt: 0xfbbf24,
      lastMoveArrowInt: 0x38bdf8,
      threatArrowInt: 0xf43f5e,
      whiteAttackInt: 0x60a5fa,
      keySquareInt: 0x34d399,
    },
  },
  'tournament-classic': {
    id: 'tournament-classic',
    name: 'Tournament Classic',
    description: 'High-clarity championship buff & cedar palette engineered for zero ambiguity.',
    lightSquareHex: '#F0D9B5',
    darkSquareHex: '#B58863',
    lightSquareInt: 0xf0d9b5,
    darkSquareInt: 0xb58863,
    outerBorderInt: 0x6e4f37,
    innerAccentInt: 0xe2b857,
    coordinateTextHex: '#e2b857',
    selectionHighlightInt: 0x2563eb,
    checkHighlightInt: 0xdc2626,
    overlayPalette: {
      bestArrowInt: 0x0d9488,
      candidateArrowInt: 0x4338ca,
      variationArrowInt: 0xb45309,
      lastMoveArrowInt: 0x2563eb,
      threatArrowInt: 0xdc2626,
      whiteAttackInt: 0x1d4ed8,
      keySquareInt: 0x059669,
    },
  },
};

export const PIECE_THEMES: Record<PieceThemeId, PieceThemeDefinition> = {
  'atlas-classic': {
    id: 'atlas-classic',
    name: 'Atlas Classic',
    description: 'Sculpted alabaster & gilded obsidian signature pieces.',
    whiteFill: '#F1EBE1',
    whiteStroke: '#2A2E3B',
    whiteHighlight: '#FFFFFF',
    blackFill: '#181C26',
    blackStroke: '#E2B857',
    blackHighlight: '#323A4D',
    styleVariant: 'atlas',
  },
  'tournament-staunton': {
    id: 'tournament-staunton',
    name: 'Tournament Staunton',
    description: 'Crisp black-outlined classical boxwood and ebony Staunton styling.',
    whiteFill: '#FBF7EC',
    whiteStroke: '#1E1B18',
    whiteHighlight: '#EFE4CE',
    blackFill: '#23201E',
    blackStroke: '#F5EFE0',
    blackHighlight: '#47423D',
    styleVariant: 'staunton',
  },
  'royal-gold': {
    id: 'royal-gold',
    name: 'Royal Gold',
    description: 'Warm gilded ivory set paired with deep bronze-onyx crowns.',
    whiteFill: '#FFF4D6',
    whiteStroke: '#6B4C13',
    whiteHighlight: '#FDE68A',
    blackFill: '#261C12',
    blackStroke: '#F59E0B',
    blackHighlight: '#78572A',
    styleVariant: 'royal',
  },
  'minimal-ivory': {
    id: 'minimal-ivory',
    name: 'Minimal Ivory',
    description: 'Clean, modern low-glare geometric silhouettes for fast pattern scanning.',
    whiteFill: '#F8FAFC',
    whiteStroke: '#334155',
    whiteHighlight: '#E2E8F0',
    blackFill: '#1E293B',
    blackStroke: '#CBD5E1',
    blackHighlight: '#475569',
    styleVariant: 'minimal',
  },
};

export function normalizeBoardThemeId(raw: string | undefined): BoardThemeId {
  if (!raw) return 'atlas-obsidian';
  if (raw === 'classic-slate') return 'midnight-blue';
  if (raw in BOARD_THEMES) return raw as BoardThemeId;
  return 'atlas-obsidian';
}

export function normalizePieceThemeId(raw: string | undefined): PieceThemeId {
  if (raw && raw in PIECE_THEMES) return raw as PieceThemeId;
  return 'atlas-classic';
}

class ThemeService {
  public getPreferences(): AppearancePreferences {
    const s = settingsService.getSettings();
    return {
      boardTheme: normalizeBoardThemeId(s.boardTheme),
      pieceTheme: normalizePieceThemeId(s.pieceTheme),
      showCoordinates: s.showCoordinates !== false,
      highlightLastMove: s.highlightLastMove !== false,
    };
  }

  public getBoardTheme(): BoardThemeDefinition {
    return BOARD_THEMES[this.getPreferences().boardTheme];
  }

  public getPieceTheme(): PieceThemeDefinition {
    return PIECE_THEMES[this.getPreferences().pieceTheme];
  }

  public setBoardTheme(id: BoardThemeId): void {
    settingsService.updateSettings({ boardTheme: id });
  }

  public setPieceTheme(id: PieceThemeId): void {
    settingsService.updateSettings({ pieceTheme: id });
  }

  public setShowCoordinates(show: boolean): void {
    settingsService.updateSettings({ showCoordinates: show });
  }

  public setHighlightLastMove(highlight: boolean): void {
    settingsService.updateSettings({ highlightLastMove: highlight });
  }

  public subscribe(listener: (prefs: AppearancePreferences) => void): () => void {
    return settingsService.subscribe((s) => {
      listener({
        boardTheme: normalizeBoardThemeId(s.boardTheme),
        pieceTheme: normalizePieceThemeId(s.pieceTheme),
        showCoordinates: s.showCoordinates !== false,
        highlightLastMove: s.highlightLastMove !== false,
      });
    });
  }
}

export const themeService = new ThemeService();
