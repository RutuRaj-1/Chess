// Grandmaster Archives types — Phase 4 Module D

export interface GrandmasterAnnotation {
  /** 1-based ply index */
  ply: number;
  title: string;
  commentary: string;
  isCriticalPosition?: boolean;
  /** True if suitable for interactive "Guess the Master's Move" prompt */
  predictPrompt?: string;
}

export interface GrandmasterArchiveGame {
  id: string;
  title: string;
  white: string;
  black: string;
  event: string;
  date: string;
  result: string;
  opening: string;
  eco: string;
  /** Raw unmodified historical PGN score */
  pgn: string;
  /** Original Chess Atlas educational annotations (separated from raw game data) */
  curatedAnnotations: GrandmasterAnnotation[];
  strategicThemes: string[];
  tacticalThemes: string[];
  /** Explicit provenance and public-domain licensing metadata */
  sourceMetadata: {
    pgnSource: string;
    scoreLicense: string;
    commentaryAuthor: string;
    commentaryLicense: string;
  };
}
