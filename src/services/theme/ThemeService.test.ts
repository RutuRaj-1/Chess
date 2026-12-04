import { describe, it, expect, beforeEach } from 'vitest';
import { BOARD_THEMES, PIECE_THEMES, themeService } from './ThemeService';
import { getPieceTexturesForTheme } from '../../game/assets/pieces';
import { settingsService } from '../SettingsService';
import { BoardThemeId, PieceThemeId } from '../../types/theme';

describe('ThemeService & Piece/Board Customisation Schema', () => {
  beforeEach(() => {
    settingsService.deleteAllLocalData();
  });

  it('defines 6 board themes and 4 cohesive piece themes with valid overlay palettes', () => {
    const boardKeys = Object.keys(BOARD_THEMES) as BoardThemeId[];
    const pieceKeys = Object.keys(PIECE_THEMES) as PieceThemeId[];

    expect(boardKeys).toHaveLength(6);
    expect(pieceKeys).toHaveLength(4);

    for (const id of boardKeys) {
      const t = BOARD_THEMES[id];
      expect(t.lightSquareHex).not.toBe(t.darkSquareHex);
      expect(t.overlayPalette.bestArrowInt).toBeTypeOf('number');
    }

    for (const pid of pieceKeys) {
      const textures = getPieceTexturesForTheme(pid);
      expect(Object.keys(textures)).toHaveLength(12);
      for (const uri of Object.values(textures)) {
        expect(uri.startsWith('data:image/svg+xml;utf8,')).toBe(true);
      }
    }
  });

  it('persists board theme, piece theme, and coordinate toggles cleanly in SettingsService', () => {
    themeService.setBoardTheme('emerald-academy');
    themeService.setPieceTheme('royal-gold');
    themeService.setShowCoordinates(false);

    const prefs = themeService.getPreferences();
    expect(prefs.boardTheme).toBe('emerald-academy');
    expect(prefs.pieceTheme).toBe('royal-gold');
    expect(prefs.showCoordinates).toBe(false);

    // Resetting data restores default theme
    settingsService.deleteAllLocalData();
    expect(themeService.getPreferences().boardTheme).toBe('atlas-obsidian');
    expect(themeService.getPreferences().pieceTheme).toBe('atlas-classic');
  });
});
