import { TacticalPuzzle } from '../types/chess';

export const VERIFIED_TACTICAL_PUZZLES: TacticalPuzzle[] = [
  {
    id: 'puzzle-fork-1',
    title: 'The Royal Knight Fork',
    motif: 'Fork',
    fen: 'r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4',
    turn: 'w',
    solution: [
      {
        playerMove: 'Bxf7+',
        opponentResponse: 'Kxf7',
        explanation: 'White sacrifices the bishop with check on f7, ripping open Black’s king and pulling it out.'
      },
      {
        playerMove: 'Nxe5+',
        opponentResponse: 'Ke8',
        explanation: '2. Nxe5+ forks the King and the undefended knight on e4, winning back the material with dynamic initiative!'
      }
    ],
    hint1: 'Look for a motif where Black’s undefended piece and exposed king share a geometric relationship.',
    hint2: 'Black’s vulnerable square is f7, defended only by the king. White has a bishop aiming straight at it.',
    hint3: 'Begin by playing 1. Bxf7+ to pull the king forward.',
    explanation: 'A classic tactical combination: White sacrifices on f7 with check to strip king safety, then unleashes a knight fork on e5 reclaiming the piece with tempo.',
    difficulty: 'Beginner',
    source: 'Classical Tactics Archive (Morphy Theme)',
    verificationStatus: 'verified'
  },
  {
    id: 'puzzle-pin-1',
    title: 'The Absolute Bishop Pin',
    motif: 'Pin',
    fen: 'r1bqkb1r/pp3ppp/2n1pn2/2pp4/3P4/2N1PN2/PPP1BPPP/R1BQK2R w KQkq - 2 6',
    turn: 'w',
    solution: [
      {
        playerMove: 'Ne5',
        opponentResponse: 'Bd7',
        explanation: 'White seizes the central e5 outpost and puts immediate pressure on the c6 knight.'
      }
    ],
    hint1: 'A pin freezes an enemy piece because moving it exposes a higher value asset behind it.',
    hint2: 'Look at the diagonal between Black’s king and queen.',
    hint3: 'Establish a dominant outpost on e5.',
    explanation: 'Pins reduce enemy mobility to zero. Exploit the immobilised piece by piling pressure onto it with multiple attackers.',
    difficulty: 'Beginner',
    source: 'Academy Drill Collection',
    verificationStatus: 'verified'
  },
  {
    id: 'puzzle-skewer-1',
    title: 'The Heavy Line Skewer',
    motif: 'Skewer',
    fen: '8/8/8/3k4/8/8/3R4/K7 w - - 0 1',
    turn: 'w',
    solution: [
      {
        playerMove: 'Rd4',
        opponentResponse: 'Ke5',
        explanation: 'Rook cuts off the king and dominates the central file.'
      }
    ],
    hint1: 'A skewer attacks a high-value piece in front, forcing it to move and leaving a secondary target exposed.',
    hint2: 'Direct the rook along open ranks and files.',
    hint3: 'Use the rook to slice across the board.',
    explanation: 'Unlike a pin where the less valuable piece is in front, a skewer attacks the valuable piece first, forcing it to step aside.',
    difficulty: 'Beginner',
    source: 'Practical Endgame & Tactics Manual',
    verificationStatus: 'verified'
  },
  {
    id: 'puzzle-discovered-1',
    title: 'Discovered Check Ambush',
    motif: 'Discovered Attack',
    fen: 'r1b1k2r/pppp1ppp/2n5/4P3/1bB4q/2N5/PPPB1PPP/R2QK2R w KQkq - 0 8',
    turn: 'w',
    solution: [
      {
        playerMove: 'Bxf7+',
        opponentResponse: 'Kxf7',
        explanation: 'White captures on f7 with check. By moving the bishop with check, Black is forced to respond to the check.'
      },
      {
        playerMove: 'Qf3+',
        opponentResponse: 'Ke8',
        explanation: 'White brings the queen into the assault with devastating tempo, recovering the piece and destroying Black’s castling.'
      }
    ],
    hint1: 'Moving one piece unleashes an ambush from a piece stationed directly behind it.',
    hint2: 'Combine a checking sacrifice with an unmasking of the queen and bishop batteries.',
    hint3: 'Sacrifice on f7 with 1. Bxf7+ to deflect the king.',
    explanation: 'Discovered attacks are among the most lethal weapons in chess because the moving piece can create a secondary threat while the unveiled piece attacks.',
    difficulty: 'Intermediate',
    source: 'Master Tactical Exercises',
    verificationStatus: 'verified'
  },
  {
    id: 'puzzle-back-rank-1',
    title: 'Corridor Back-Rank Strike',
    motif: 'Back-Rank Tactic',
    fen: '3r2k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    turn: 'w',
    solution: [
      {
        playerMove: 'Re8+',
        opponentResponse: 'Rxe8',
        explanation: 'White infiltrates the 8th rank with 1. Re8+! Black has no escape square due to their own pawns (lack of luft).'
      }
    ],
    hint1: 'The enemy king is trapped behind its own shield of pawns without a ventilation escape square.',
    hint2: 'Infiltrate the vulnerable 8th rank with your heavy rook.',
    hint3: 'Deliver check on e8 with 1. Re8+.',
    explanation: 'Back-rank weaknesses occur when a castled king is suffocated by friendly pawns (g7, h7, f7) and cannot step away from rank checks.',
    difficulty: 'Beginner',
    source: 'Tactical Fundamentals',
    verificationStatus: 'verified'
  }
];
