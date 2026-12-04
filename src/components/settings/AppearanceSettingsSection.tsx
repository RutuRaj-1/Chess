// AppearanceSettingsSection — Phase 6 Module D
// Interactive visual customisation panel for Board Themes (6) & Piece Sets (4)
// with live chessboard mini-preview and instant global Phaser/React synchronisation.

import React, { useEffect, useState } from 'react';
import { Palette, Check, Eye } from 'lucide-react';
import {
  BOARD_THEMES,
  PIECE_THEMES,
  themeService,
} from '../../services/theme/ThemeService';
import { getPieceTexturesForTheme } from '../../game/assets/pieces';
import { AppearancePreferences, BoardThemeId, PieceThemeId } from '../../types/theme';

const SAMPLE_MINI_BOARD: (string | null)[][] = [
  ['bR', null, 'bB', 'bQ', 'bK', null, 'bN', 'bR'],
  ['bP', 'bP', null, null, 'bP', 'bP', 'bP', null],
  [null, null, 'bN', null, null, null, null, null],
  [null, null, 'wB', null, 'wP', null, null, null],
  [null, null, null, null, null, 'wN', null, null],
  ['wP', 'wP', 'wP', null, null, 'wP', 'wP', 'wP'],
  ['wR', 'wN', 'wB', 'wQ', 'wK', null, null, 'wR'],
];

export const AppearanceSettingsSection: React.FC = () => {
  const [prefs, setPrefs] = useState<AppearancePreferences>(() => themeService.getPreferences());

  useEffect(() => themeService.subscribe(setPrefs), []);

  const activeBoard = BOARD_THEMES[prefs.boardTheme];
  const activePieces = getPieceTexturesForTheme(prefs.pieceTheme);

  return (
    <div
      data-testid="appearance-settings-section"
      className="p-5 rounded-xl bg-atlas-card border border-atlas-border space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-atlas-gold font-semibold text-sm">
          <Palette className="w-4 h-4" />
          Chess Visual Customisation
        </div>
        <span className="text-[11px] font-mono text-gray-400">
          Updates Phaser boards, coordinates & promotion pieces live
        </span>
      </div>

      {/* Live Preview Mini-Board + Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-5 flex flex-col items-center">
          <div
            data-testid="theme-live-preview"
            data-board-theme={prefs.boardTheme}
            data-piece-theme={prefs.pieceTheme}
            className="p-2 rounded-xl border shadow-lg"
            style={{
              backgroundColor: '#121620',
              borderColor: activeBoard.coordinateTextHex,
            }}
          >
            <div className="grid grid-cols-8 w-56 h-48 rounded overflow-hidden">
              {SAMPLE_MINI_BOARD.map((row, rIdx) =>
                row.map((pieceCode, cIdx) => {
                  const isLight = (rIdx + cIdx) % 2 === 0;
                  const bg = isLight ? activeBoard.lightSquareHex : activeBoard.darkSquareHex;
                  return (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      style={{ backgroundColor: bg }}
                      className="flex items-center justify-center relative"
                    >
                      {pieceCode && (
                        <img
                          src={activePieces[pieceCode]}
                          alt={pieceCode}
                          className="w-6 h-6 object-contain pointer-events-none"
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>
            {prefs.showCoordinates && (
              <div
                className="flex justify-between px-2 pt-1 text-[9px] font-mono"
                style={{ color: activeBoard.coordinateTextHex }}
              >
                {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((f) => (
                  <span key={f}>{f}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-7 space-y-3">
          <div className="text-xs text-gray-300">
            Active Setup:{' '}
            <strong className="text-atlas-ivory">{activeBoard.name}</strong> board +{' '}
            <strong className="text-atlas-gold">{PIECE_THEMES[prefs.pieceTheme].name}</strong> pieces
          </div>

          <label className="flex items-center justify-between p-3 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-300 cursor-pointer">
            <span className="flex items-center gap-2">
              <Eye className="w-3.5 h-3.5 text-atlas-gold" />
              Show Board Coordinates (a–h / 1–8)
            </span>
            <input
              type="checkbox"
              checked={prefs.showCoordinates}
              onChange={(e) => themeService.setShowCoordinates(e.target.checked)}
              className="accent-atlas-gold"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-300 cursor-pointer">
            <span>Highlight Last Move Squares</span>
            <input
              type="checkbox"
              checked={prefs.highlightLastMove}
              onChange={(e) => themeService.setHighlightLastMove(e.target.checked)}
              className="accent-atlas-gold"
            />
          </label>
        </div>
      </div>

      {/* Board Themes Grid (6) */}
      <div className="space-y-2">
        <div className="text-xs font-mono uppercase tracking-wider text-gray-400">
          Board Themes (6)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
            const theme = BOARD_THEMES[id];
            const selected = prefs.boardTheme === id;
            return (
              <button
                key={id}
                data-testid={`board-theme-option-${id}`}
                onClick={() => themeService.setBoardTheme(id)}
                className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                  selected
                    ? 'bg-atlas-gold/15 border-atlas-gold text-atlas-ivory'
                    : 'bg-atlas-panel/70 border-atlas-border text-gray-300 hover:border-atlas-gold/40'
                }`}
              >
                <div className="grid grid-cols-2 w-8 h-8 rounded overflow-hidden shrink-0 border border-black/30">
                  <div style={{ backgroundColor: theme.lightSquareHex }} />
                  <div style={{ backgroundColor: theme.darkSquareHex }} />
                  <div style={{ backgroundColor: theme.darkSquareHex }} />
                  <div style={{ backgroundColor: theme.lightSquareHex }} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold flex items-center justify-between">
                    <span className="truncate">{theme.name}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-atlas-gold shrink-0" />}
                  </div>
                  <div className="text-[10px] text-gray-400 truncate">{theme.description}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Piece Themes Grid (4) */}
      <div className="space-y-2">
        <div className="text-xs font-mono uppercase tracking-wider text-gray-400">
          Piece Themes (4)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(Object.keys(PIECE_THEMES) as PieceThemeId[]).map((id) => {
            const theme = PIECE_THEMES[id];
            const selected = prefs.pieceTheme === id;
            const icons = getPieceTexturesForTheme(id);
            return (
              <button
                key={id}
                data-testid={`piece-theme-option-${id}`}
                onClick={() => themeService.setPieceTheme(id)}
                className={`p-3 rounded-xl border text-left transition space-y-2 ${
                  selected
                    ? 'bg-atlas-gold/15 border-atlas-gold text-atlas-ivory'
                    : 'bg-atlas-panel/70 border-atlas-border text-gray-300 hover:border-atlas-gold/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <img src={icons.wK} alt="White King" className="w-7 h-7 object-contain" />
                    <img src={icons.bN} alt="Black Knight" className="w-7 h-7 object-contain" />
                  </div>
                  {selected && <Check className="w-3.5 h-3.5 text-atlas-gold" />}
                </div>
                <div>
                  <div className="text-xs font-semibold">{theme.name}</div>
                  <div className="text-[10px] text-gray-400 line-clamp-2">{theme.description}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
