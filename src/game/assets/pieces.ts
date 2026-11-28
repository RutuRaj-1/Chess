// SVG vectors for standard luxury chess pieces
// Inlined as SVG Data URIs for instant, zero-latency, offline texture creation in Phaser & React

const createPieceSvg = (symbol: string, color: 'w' | 'b'): string => {
  const isWhite = color === 'w';
  const fill = isWhite ? '#F1EBE1' : '#181C26';
  const stroke = isWhite ? '#2A2E3B' : '#E2B857';
  const highlight = isWhite ? '#FFFFFF' : '#323A4D';

  let path = '';
  switch (symbol.toLowerCase()) {
    case 'p': // Pawn
      path = `
        <ellipse cx="25" cy="14" rx="7" ry="7" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M19 21 C19 28, 15 36, 14 39 L36 39 C35 36, 31 28, 31 21 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <rect x="12" y="39" width="26" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
    case 'r': // Rook
      path = `
        <path d="M14 14 L14 20 L18 20 L18 16 L22 16 L22 20 L28 20 L28 16 L32 16 L32 20 L36 20 L36 14 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M16 20 L18 38 L32 38 L34 20 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <rect x="13" y="38" width="24" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
    case 'n': // Knight
      path = `
        <path d="M16 41 C16 35, 14 29, 17 24 C19 21, 21 16, 22 12 C24 13, 26 12, 28 15 C30 18, 36 23, 35 29 C34 32, 31 34, 30 35 L33 41 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <circle cx="27" cy="20" r="1.5" fill="${stroke}"/>
        <rect x="13" y="40" width="24" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
    case 'b': // Bishop
      path = `
        <circle cx="25" cy="12" r="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
        <path d="M25 14 C19 19, 17 26, 19 32 C20 35, 17 38, 17 40 L33 40 C33 38, 30 35, 31 32 C33 26, 31 19, 25 14 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M22 20 L28 26 M28 20 L22 26" stroke="${stroke}" stroke-width="1.5"/>
        <rect x="14" y="40" width="22" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
    case 'q': // Queen
      path = `
        <circle cx="15" cy="17" r="2" fill="${stroke}"/>
        <circle cx="20" cy="13" r="2" fill="${stroke}"/>
        <circle cx="25" cy="11" r="2.5" fill="${stroke}"/>
        <circle cx="30" cy="13" r="2" fill="${stroke}"/>
        <circle cx="35" cy="17" r="2" fill="${stroke}"/>
        <path d="M15 20 L18 36 L32 36 L35 20 L30 27 L25 18 L20 27 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <rect x="14" y="37" width="22" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
    case 'k': // King
      path = `
        <path d="M25 8 L25 15 M21.5 11.5 L28.5 11.5" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M18 18 C15 24, 15 32, 16 37 L34 37 C35 32, 35 24, 32 18 C28 21, 22 21, 18 18 Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <circle cx="25" cy="26" r="3" fill="${highlight}" stroke="${stroke}" stroke-width="1.5"/>
        <rect x="13" y="38" width="24" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      `;
      break;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" width="100" height="100">
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#000000" flood-opacity="0.4"/>
    </filter>
    <g filter="url(#shadow)">
      ${path}
    </g>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const PIECE_TEXTURES: Record<string, string> = {
  wP: createPieceSvg('p', 'w'),
  wR: createPieceSvg('r', 'w'),
  wN: createPieceSvg('n', 'w'),
  wB: createPieceSvg('b', 'w'),
  wQ: createPieceSvg('q', 'w'),
  wK: createPieceSvg('k', 'w'),
  bP: createPieceSvg('p', 'b'),
  bR: createPieceSvg('r', 'b'),
  bN: createPieceSvg('n', 'b'),
  bB: createPieceSvg('b', 'b'),
  bQ: createPieceSvg('q', 'b'),
  bK: createPieceSvg('k', 'b'),
};
