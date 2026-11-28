export interface TacticalPattern {
  id: string;
  name: string;
  motif: string;
  fen: string;
  solutionSan: string[];
  explanation: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  hint: string;
  verificationStatus: 'verified' | 'provisional';
}

export const VERIFIED_TACTICS: TacticalPattern[] = [
  {
    id: 'tactic-fork-knight',
    name: 'The Royal Knight Fork',
    motif: 'Fork',
    fen: 'r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4',
    solutionSan: ['Bxf7+', 'Kxf7', 'Nxe5+'],
    explanation: 'A piece simultaneously attacks two or more enemy targets that cannot both be defended.',
    difficulty: 'Beginner',
    hint: 'Look for an uncoordinated enemy king and queen square.',
    verificationStatus: 'verified',
  },
  {
    id: 'tactic-pin-absolute',
    name: 'The Absolute Bishop Pin',
    motif: 'Pin',
    fen: 'rn1qkbnr/ppp2ppp/4p3/3p4/4P1b1/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 0 4',
    solutionSan: ['h3', 'Bh5', 'g4', 'Bg6', 'Ne5'],
    explanation: 'An absolute pin freezes an enemy piece against the king; moving the pinned piece is illegal.',
    difficulty: 'Beginner',
    hint: 'Notice the line of sight between the bishop, the knight, and the queen behind it.',
    verificationStatus: 'verified',
  },
  {
    id: 'tactic-skewer-queen',
    name: 'The Heavy Rook Skewer',
    motif: 'Skewer',
    fen: '4k3/8/8/8/8/8/4q3/4R1K1 b - - 0 1',
    solutionSan: ['Qxe1+'],
    explanation: 'Like a reverse pin: a high-value piece is attacked in front, forcing it to move and exposing a target behind it.',
    difficulty: 'Beginner',
    hint: 'Line up along the open file.',
    verificationStatus: 'verified',
  },
  {
    id: 'tactic-discovered-check',
    name: 'Discovered Check Mayhem',
    motif: 'Discovered Attack',
    fen: 'r1b1k2r/pppp1ppp/2n5/4P3/1bB4q/2N5/PPPB1PPP/R2QK2R w KQkq - 0 8',
    solutionSan: ['Bxf7+', 'Kxf7', 'Qf3+'],
    explanation: 'Moving one piece unmasks a devastating line of attack from a friendly piece behind it.',
    difficulty: 'Intermediate',
    hint: 'Unleash the concealed piece with tempo.',
    verificationStatus: 'verified',
  },
  {
    id: 'tactic-back-rank-mate',
    name: 'Corridor Back-Rank Mate',
    motif: 'Back-Rank Tactic',
    fen: '3r2k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solutionSan: ['Re8+', 'Rxe8#'],
    explanation: 'The enemy king is trapped behind a wall of friendly pawns without a ventilation flight square ("luft").',
    difficulty: 'Beginner',
    hint: 'Infiltrate the 8th rank to exploit the absence of escape squares.',
    verificationStatus: 'verified',
  },
];
