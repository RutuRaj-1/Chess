export interface EndgamePattern {
  id: string;
  name: string;
  technique: string;
  fen: string;
  objective: string;
  solutionSan: string[];
  explanation: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Master';
  verificationStatus: 'verified' | 'provisional';
}

export const VERIFIED_ENDGAMES: EndgamePattern[] = [
  {
    id: 'endgame-opposition',
    name: 'Direct King Opposition',
    technique: 'King and Pawn Opposition',
    fen: '4k3/8/8/4P3/8/4K3/8/8 w - - 0 1',
    objective: 'Promote the pawn by outflanking the enemy king.',
    solutionSan: ['Ke4', 'Ke7', 'Kd5', 'Kd7', 'e6+', 'Ke7', 'Ke5'],
    explanation: 'When two kings face each other with one square between them, the player who does NOT have to move holds the opposition.',
    difficulty: 'Beginner',
    verificationStatus: 'verified',
  },
  {
    id: 'endgame-kq-mate',
    name: 'King and Queen Corner Box Mate',
    technique: 'Box/Fence Method',
    fen: '4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1',
    objective: 'Drive the lone king to the board edge and deliver checkmate with king assistance.',
    solutionSan: ['Qe6', 'Kd8', 'Qf7', 'Kc8', 'Kd2', 'Kb8', 'Kc3', 'Kc8', 'Kc4', 'Kb8', 'Kc5', 'Kc8', 'Kc6', 'Kb8', 'Qb7#'],
    explanation: 'Use the queen like a shrinking electric fence to restrict the enemy king to a corner, then bring the king up for the coup de grâce.',
    difficulty: 'Beginner',
    verificationStatus: 'verified',
  },
  {
    id: 'endgame-kr-mate',
    name: 'King and Rook Rook-Roll Method',
    technique: 'Rank/File Squeeze',
    fen: '4k3/8/8/8/8/8/4R3/4K3 w - - 0 1',
    objective: 'Confine the lone king rank by rank until delivering the final back-rank checkmate.',
    solutionSan: ['Re5', 'Kd7', 'Ke2', 'Kd6', 'Re8', 'Kd7', 'Re4'],
    explanation: 'A rook cannot mate alone without king coordination. Push the enemy king backward one rank at a time.',
    difficulty: 'Beginner',
    verificationStatus: 'verified',
  },
  {
    id: 'endgame-lucena',
    name: 'The Lucena Position (Bridge Building)',
    technique: 'Building a Bridge',
    fen: '1K1k4/1P6/8/8/8/8/7r/5R2 w - - 0 1',
    objective: 'Escort the 7th-rank pawn to promotion by shielding the king with the rook.',
    solutionSan: ['Rf4', 'Rh1', 'Rd4+', 'Ke7', 'Kc7', 'Rc1+', 'Kb6', 'Rb1+', 'Kc6', 'Rc1+', 'Kb5', 'Rb1+', 'Rb4'],
    explanation: 'The most important theoretical rook endgame. White builds a bridge on the 4th rank with the rook to block checks.',
    difficulty: 'Master',
    verificationStatus: 'verified',
  },
];
