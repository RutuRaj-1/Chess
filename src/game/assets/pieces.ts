// SVG vectors for Chess Atlas piece themes
// Inlined as SVG Data URIs for instant, zero-latency, offline texture creation in Phaser & React.

import { PIECE_THEMES } from '../../services/theme/ThemeService';
import { PieceThemeDefinition, PieceThemeId } from '../../types/theme';

const PIECE_CODES = ['wP', 'wR', 'wN', 'wB', 'wQ', 'wK', 'bP', 'bR', 'bN', 'bB', 'bQ', 'bK'] as const;

export const createThemedPieceSvg = (
  symbol: string,
  color: 'w' | 'b',
  theme: PieceThemeDefinition
): string => {
  const isWhite = color === 'w';
  const fill = isWhite ? theme.whiteFill : theme.blackFill;
  const stroke = isWhite ? theme.whiteStroke : theme.blackStroke;
  const highlight = isWhite ? theme.whiteHighlight : theme.blackHighlight;
  const variant = theme.styleVariant;

  const collarAccent =
    variant === 'staunton'
      ? `<line x1="15" y1="38" x2="35" y2="38" stroke="${stroke}" stroke-width="2"/>`
      : variant === 'royal'
      ? `<rect x="14" y="37" width="22" height="2" rx="1" fill="${highlight}"/>`
      : '';

  let path = '';
  switch (symbol.toLowerCase()) {
    case 'p': // Pawn
      path =
        variant === 'minimal'
          ? `
        <circle cx="25" cy="15" r="6.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M19 23 L31 23 L34 39 L16 39 Z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="13" y="39" width="24" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `
          : `
        <ellipse cx="25" cy="14" rx="7" ry="7" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M19 21 C19 28, 15 36, 14 39 L36 39 C35 36, 31 28, 31 21 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        ${collarAccent}
        <rect x="12" y="39" width="26" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
    case 'r': // Rook
      path =
        variant === 'minimal'
          ? `
        <rect x="15" y="13" width="20" height="7" rx="1" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <rect x="17" y="20" width="16" height="19" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <rect x="13" y="39" width="24" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `
          : `
        <path d="M14 14 L14 20 L18 20 L18 16 L22 16 L22 20 L28 20 L28 16 L32 16 L32 20 L36 20 L36 14 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M16 20 L18 38 L32 38 L34 20 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        ${collarAccent}
        <rect x="13" y="38" width="24" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
    case 'n': // Knight
      path = `
        <path d="M16 41 C16 35, 14 29, 17 24 C19 21, 21 16, 22 12 C24 13, 26 12, 28 15 C30 18, 36 23, 35 29 C34 32, 31 34, 30 35 L33 41 Z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="27" cy="20" r="1.5" fill="${stroke}"/>
        ${collarAccent}
        <rect x="13" y="40" width="24" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
    case 'b': // Bishop
      path =
        variant === 'minimal'
          ? `
        <circle cx="25" cy="11.5" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
        <path d="M25 14 L32 39 L18 39 Z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="25" cy="27" r="2.2" fill="${highlight}" stroke="${stroke}" stroke-width="1.2"/>
        <rect x="14" y="39" width="22" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `
          : `
        <circle cx="25" cy="12" r="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
        <path d="M25 14 C19 19, 17 26, 19 32 C20 35, 17 38, 17 40 L33 40 C33 38, 30 35, 31 32 C33 26, 31 19, 25 14 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M22 20 L28 26 M28 20 L22 26" stroke="${stroke}" stroke-width="1.5"/>
        ${collarAccent}
        <rect x="14" y="40" width="22" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
    case 'q': // Queen
      path = `
        <circle cx="15" cy="17" r="2" fill="${variant === 'royal' ? highlight : stroke}"/>
        <circle cx="20" cy="13" r="2" fill="${variant === 'royal' ? highlight : stroke}"/>
        <circle cx="25" cy="11" r="2.5" fill="${variant === 'royal' ? highlight : stroke}"/>
        <circle cx="30" cy="13" r="2" fill="${variant === 'royal' ? highlight : stroke}"/>
        <circle cx="35" cy="17" r="2" fill="${variant === 'royal' ? highlight : stroke}"/>
        <path d="M15 20 L18 36 L32 36 L35 20 L30 27 L25 18 L20 27 Z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        ${collarAccent}
        <rect x="14" y="37" width="22" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
    case 'k': // King
      path = `
        <path d="M25 8 L25 15 M21.5 11.5 L28.5 11.5" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M18 18 C15 24, 15 32, 16 37 L34 37 C35 32, 35 24, 32 18 C28 21, 22 21, 18 18 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <circle cx="25" cy="26" r="3" fill="${highlight}" stroke="${stroke}" stroke-width="1.5"/>
        ${collarAccent}
        <rect x="13" y="38" width="24" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
  }

  const dropShadow =
    variant === 'minimal'
      ? ''
      : `<defs><filter id="shadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="2" stdDeviation="1.4" flood-color="#000000" flood-opacity="0.38"/></filter></defs>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" width="100" height="100">${dropShadow}<g ${variant === 'minimal' ? '' : 'filter="url(#shadow)"'}>${path}</g></svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export function getPieceTextureKey(pieceThemeId: PieceThemeId, pieceCode: string): string {
  return `${pieceThemeId}:${pieceCode}`;
}

export function getPieceTexturesForTheme(pieceThemeId: PieceThemeId): Record<string, string> {
  const theme = PIECE_THEMES[pieceThemeId] ?? PIECE_THEMES['atlas-classic'];
  const result: Record<string, string> = {};
  for (const code of PIECE_CODES) {
    const color = code[0] as 'w' | 'b';
    const symbol = code[1];
    result[code] = createThemedPieceSvg(symbol, color, theme);
  }
  return result;
}

export const PIECE_TEXTURES: Record<string, string> = getPieceTexturesForTheme('atlas-classic');

export const ALL_THEME_PIECE_TEXTURES: Record<string, string> = (() => {
  const all: Record<string, string> = { ...PIECE_TEXTURES };
  for (const themeId of Object.keys(PIECE_THEMES) as PieceThemeId[]) {
    const map = getPieceTexturesForTheme(themeId);
    for (const [code, uri] of Object.entries(map)) {
      all[getPieceTextureKey(themeId, code)] = uri;
    }
  }
  return all;
})();
