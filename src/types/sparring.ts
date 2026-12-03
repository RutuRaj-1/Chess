import { EngineStatus } from './chess';

export type SparringDifficulty =
  | 'beginner'
  | 'easy'
  | 'intermediate'
  | 'advanced'
  | 'expert'
  | 'maximum';

export type GameResultReason =
  | 'checkmate'
  | 'stalemate'
  | 'resignation'
  | 'threefold'
  | 'insufficient-material'
  | 'fifty-move';

export type GameResultWinner = 'player' | 'engine' | 'draw';

export interface GameResult {
  winner: GameResultWinner;
  reason: GameResultReason;
  pgn: string;
  finalFen: string;
  movesPlayed: number;
  playerColor: 'white' | 'black';
  difficulty: SparringDifficulty;
  completedAt: string;
}

export interface SparringDifficultyPreset {
  id: SparringDifficulty;
  label: string;
  shortTitle: string;
  /** UCI Skill Level 0-20 (used directly for tiers below Stockfish 19's UCI_Elo minimum of 1320) */
  skillLevel: number;
  /** Whether to enable Stockfish UCI_LimitStrength + UCI_Elo */
  limitStrength: boolean;
  /** Target UCI_Elo (must be within Stockfish 19's 1320-3190 supported range when limitStrength=true) */
  uciElo?: number;
  /** Default search move-time cap in ms */
  movetime: number;
  /** Default search depth cap */
  depth: number;
  description: string;
  /** Approximate strength display ONLY — not a calibrated human rating */
  approximateEloLabel: string;
  approximateStrength: string;
}

export const DIFFICULTY_PRESETS: SparringDifficultyPreset[] = [
  {
    id: 'beginner',
    label: 'Beginner — Cadet',
    shortTitle: 'Cadet',
    skillLevel: 1,
    limitStrength: false,
    movetime: 150,
    depth: 2,
    description: 'Gentle sparring partner calibrated via Skill Level 1 and shallow depth for foundational practice.',
    approximateEloLabel: '~800 approx.',
    approximateStrength: 'Approx. ~800 • Skill 1/20',
  },
  {
    id: 'easy',
    label: 'Easy — Apprentice',
    shortTitle: 'Apprentice',
    skillLevel: 4,
    limitStrength: false,
    movetime: 250,
    depth: 4,
    description: 'Plays coherent opening moves while still leaving occasional tactical chances.',
    approximateEloLabel: '~1000 approx.',
    approximateStrength: 'Approx. ~1000 • Skill 4/20',
  },
  {
    id: 'intermediate',
    label: 'Intermediate — Strategist',
    shortTitle: 'Strategist',
    skillLevel: 8,
    limitStrength: false,
    movetime: 450,
    depth: 7,
    description: 'Solid club-style play that punishes direct blunders and fights for the center.',
    approximateEloLabel: '~1200 approx.',
    approximateStrength: 'Approx. ~1200 • Skill 8/20',
  },
  {
    id: 'advanced',
    label: 'Advanced — Challenger',
    shortTitle: 'Challenger',
    skillLevel: 13,
    limitStrength: true,
    uciElo: 1500,
    movetime: 800,
    depth: 11,
    description: 'Uses UCI_LimitStrength (UCI_Elo 1500) for disciplined positional and tactical play.',
    approximateEloLabel: '~1500 approx.',
    approximateStrength: 'Approx. ~1500 • UCI_Elo 1500',
  },
  {
    id: 'expert',
    label: 'Expert — Master',
    shortTitle: 'Master',
    skillLevel: 17,
    limitStrength: true,
    uciElo: 1900,
    movetime: 1400,
    depth: 15,
    description: 'Uses UCI_LimitStrength (UCI_Elo 1900) for sharp calculation and resilient defense.',
    approximateEloLabel: '~1900 approx.',
    approximateStrength: 'Approx. ~1900 • UCI_Elo 1900',
  },
  {
    id: 'maximum',
    label: 'Maximum — Grandmaster',
    shortTitle: 'Grandmaster',
    skillLevel: 20,
    limitStrength: false,
    movetime: 2400,
    depth: 18,
    description: 'Full Stockfish 19 Lite NNUE strength (Skill Level 20, deep search).',
    approximateEloLabel: '2500+ approx.',
    approximateStrength: '2500+ approx. • Max NNUE',
  },
];

export interface SparringSettings {
  difficulty: SparringDifficulty;
  playerColor: 'white' | 'black' | 'random';
  practiceMode: boolean;
  customDepth?: number;
  customMovetimeMs?: number;
}

export interface SparringGameState {
  phase: 'idle' | 'active' | 'engine-thinking' | 'game-over';
  settings: SparringSettings;
  resolvedPlayerColor: 'white' | 'black';
  engineStatus: EngineStatus;
  result: GameResult | null;
  hintsUsed: number;
  lastHint: string | null;
  recentGames: GameResult[];
}
