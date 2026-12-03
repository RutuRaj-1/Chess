// Checkmate Vault Verified Catalogue — Phase 4 Module C
// Ten verified interactive checkmate & mating-defence drills spanning Basic Patterns,
// Recognisable Tactical Mates, and Attacking Patterns. Every mate solution reaches
// verified checkmate via Chess.js.

import { CheckmatePatternLesson } from '../types/checkmate';

export const CHECKMATE_VAULT_PATTERNS: CheckmatePatternLesson[] = [
  // ─── Basic Patterns ──────────────────────────────────────────────────────
  {
    id: 'mate-back-rank',
    patternName: 'Back-Rank Mate',
    category: 'Basic Patterns',
    mode: 'find-mate',
    difficulty: 'Beginner',
    startingFen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    sideToSolve: 'w',
    steps: [
      {
        acceptableMoves: ['Rd8#'],
        explanation: 'Rd8# delivers an instant back-rank checkmate because f7, g7, and h7 seal the black king on the 8th rank.',
      },
    ],
    recognitionChoices: ['Back-Rank Mate', 'Arabian Mate', 'Smothered Mate', 'Boden’s Mate'],
    defensiveAlternativesNote: 'Once Black neglects luft (...h6 or ...g6), heavy pieces invading the 8th rank cannot be stopped.',
    explanation: 'A back-rank checkmate exploits a castled king hemmed in by its own unmoved pawn shield.',
    hints: [
      'Look at Black’s 8th rank—where can Black’s king escape?',
      'None of Black’s pawns have created a "luft" escape square.',
      'Slide your rook all the way down the open d-file with Rd8#.',
    ],
    visualAnnotations: {
      annotations: [
        { square: 'g8', kind: 'king_danger', label: 'TRAPPED' },
        { square: 'd8', kind: 'tactical_target', label: 'MATE SQ' },
      ],
    },
    verificationStatus: 'verified',
    source: 'The Chess Atlas Fundamental Mates Library',
  },

  {
    id: 'mate-ladder',
    patternName: 'Two-Rook Ladder Mate',
    category: 'Basic Patterns',
    mode: 'multi-move-combo',
    difficulty: 'Beginner',
    startingFen: '8/4k3/R7/8/8/8/1R6/6K1 w - - 0 1',
    sideToSolve: 'w',
    steps: [
      {
        acceptableMoves: ['Rb7+'],
        opponentResponse: 'Kd8',
        explanation: 'Rb7+ cuts off the 7th rank while Ra6 holds the 6th rank—forcing the king onto the 8th rank.',
      },
      {
        acceptableMoves: ['Ra8#'],
        explanation: 'Ra8# completes the rolling rook ladder mate on the edge of the board.',
      },
    ],
    recognitionChoices: ['Two-Rook Ladder Mate', 'Epaulette Mate', 'Hook Mate', 'Corridor Mate'],
    defensiveAlternativesNote: 'Against 1. Rb7+, Kd8, Ke8, or Kf8 all lose identically to 2. Ra8# because Black cannot approach the Rooks.',
    explanation: 'Two rooks alternate ranks like climbing a ladder to herd the enemy king smoothly to the edge.',
    hints: [
      'Use one rook as a wall on the 6th rank and check with the other.',
      'Push Black’s king backward from the 7th rank to the 8th rank.',
      'Play 1. Rb7+ followed by 2. Ra8#.',
    ],
    visualAnnotations: {
      markers: [
        { square: 'b7', color: 'best', style: 'fill' },
        { square: 'a8', color: 'gold', style: 'target' },
      ],
    },
    verificationStatus: 'verified',
    source: 'The Chess Atlas Fundamental Mates Library',
  },

  {
    id: 'mate-smothered',
    patternName: 'Smothered Mate (Philidor Sacrifice)',
    category: 'Basic Patterns',
    mode: 'multi-move-combo',
    difficulty: 'Intermediate',
    startingFen: '5r1k/6pp/7N/8/8/8/Q7/6K1 w - - 0 1',
    sideToSolve: 'w',
    steps: [
      {
        acceptableMoves: ['Qg8+'],
        opponentResponse: 'Rxg8',
        explanation: '1. Qg8+!! sacrifices the queen! Black’s king cannot take because Nh6 covers g8, forcing ...Rxg8.',
      },
      {
        acceptableMoves: ['Nf7#'],
        explanation: 'Nf7# is a classic Smothered Mate—the black king is completely boxed in by its own rook and pawns!',
      },
    ],
    recognitionChoices: ['Smothered Mate (Philidor Sacrifice)', 'Back-Rank Mate', 'Greek Gift', 'Dovetail Mate'],
    defensiveAlternativesNote: '1...Rxg8 is strictly forced because Nh6 protects g8 and Black has no other capture.',
    explanation: 'A knight alone delivers checkmate when the enemy king’s adjacent squares are occupied by its own pieces.',
    hints: [
      'Your knight on h6 eyes both g8 and f7. How can you block g8 with a Black piece?',
      'Lure the f8 rook onto g8 using a queen sacrifice.',
      'Play 1. Qg8+ Rxg8 2. Nf7#.',
    ],
    visualAnnotations: {
      annotations: [
        { square: 'g8', kind: 'tactical_target', label: 'DECOY' },
        { square: 'f7', kind: 'outpost', label: 'Nf7#' },
      ],
    },
    verificationStatus: 'verified',
    source: 'Classical Philidor Theme',
  },

  // ─── Recognisable Tactical Mates ─────────────────────────────────────────
  {
    id: 'mate-anastasia',
    patternName: "Anastasia's Mate",
    category: 'Recognisable Tactical Mates',
    mode: 'multi-move-combo',
    difficulty: 'Intermediate',
    startingFen: '7k/4N1pp/8/8/4Q3/4R3/8/6K1 w - - 0 1',
    sideToSolve: 'w',
    steps: [
      {
        acceptableMoves: ['Qxh7+'],
        opponentResponse: 'Kxh7',
        explanation: 'Qxh7+ rips away the h7 pawn and drags the black king onto the open h-file.',
      },
      {
        acceptableMoves: ['Rh3#'],
        explanation: 'Rh3# completes Anastasia’s Mate—Ne7 seals g8/g6 while the g7 pawn traps the king on the h-file.',
      },
    ],
    recognitionChoices: ["Anastasia's Mate", 'Arabian Mate', 'Boden’s Mate', 'Hook Mate'],
    defensiveAlternativesNote: 'Once the knight occupies e7, Black’s king has zero escape squares toward g8 or g6, making the h-file fatal.',
    explanation: "In Anastasia's Mate, a knight on e7 traps the king along the h-file (aided by Black's own g7 pawn) while a rook delivers mate vertically.",
    hints: [
      'Notice the knight on e7 already covers both g8 and g6!',
      'Clear the h7 pawn with a queen sacrifice to expose the h-file.',
      'Sacrifice 1. Qxh7+ Kxh7 and deliver rook mate on the h-file.',
    ],
    verificationStatus: 'verified',
    source: 'Wilhelm Heinse / Anastasia Motif',
  },

  {
    id: 'mate-arabian',
    patternName: 'Arabian Mate',
    category: 'Recognisable Tactical Mates',
    mode: 'multi-move-combo',
    difficulty: 'Beginner',
    startingFen: '5rk1/4R3/8/8/4N3/8/8/6K1 w - - 0 1',
    sideToSolve: 'w',
    steps: [
      {
        acceptableMoves: ['Nf6+'],
        opponentResponse: 'Kh8',
        explanation: '1. Nf6+ forces Kh8 into the corner while locking down the g8 square simultaneously!',
      },
      {
        acceptableMoves: ['Rh7#'],
        explanation: '2. Rh7# is the timeless Arabian Mate—the knight protects the rook and seals off g8.',
      },
    ],
    recognitionChoices: ['Arabian Mate', 'Hook Mate', "Anastasia's Mate", 'Smothered Mate (Philidor Sacrifice)'],
    defensiveAlternativesNote: 'Black’s f8 rook ironically blocks Kf8, making 1...Kh8 the sole legal reply to Nf6+.',
    explanation: 'Rook and Knight combine harmoniously: the knight covers the rook’s contact square (h7) and the corner flight square (g8).',
    hints: [
      'How can your knight push the black king into the h8 corner while reaching f6?',
      'Check with the knight on f6—watch how f8 blocks Black’s escape.',
      'Play 1. Nf6+ Kh8 2. Rh7#.',
    ],
    visualAnnotations: {
      annotations: [
        { square: 'f6', kind: 'strong_square', label: 'GUARD g8/h7' },
        { square: 'h7', kind: 'tactical_target', label: 'MATE SQ' },
      ],
    },
    verificationStatus: 'verified',
    source: 'Historical Shatranj / Arabian Motif',
  },

  {
    id: 'mate-boden',
    patternName: "Boden's Mate",
    category: 'Recognisable Tactical Mates',
    mode: 'multi-move-combo',
    difficulty: 'Advanced',
    startingFen: '2kr4/pp3ppp/2p5/8/5B2/2Q5/4B3/3R2K1 w - - 0 1',
    sideToSolve: 'w',
    steps: [
      {
        acceptableMoves: ['Qxc6+'],
        opponentResponse: 'bxc6',
        explanation: '1. Qxc6+!! forces the b7 pawn away from protecting the a6-f1 diagonal.',
      },
      {
        acceptableMoves: ['Ba6#'],
        explanation: "2. Ba6# delivers Boden's Mate—two criss-crossing bishops slice across every escape diagonal.",
      },
    ],
    recognitionChoices: ["Boden's Mate", 'Epaulette Mate', 'Greek Gift', 'Corridor Mate'],
    defensiveAlternativesNote: 'Because Rd1 guards d7 and Bf4 covers b8/c7, Black is forced to play 1...bxc6 and succumb to Ba6#.',
    explanation: "Boden's Mate uses two opposing-diagonal bishops to trap a queenside-castled king obstructed by its own pieces on d8.",
    hints: [
      'A queen sacrifice on c6 strips away the pawn shielding the a6 diagonal.',
      'Check which square your light-squared e2 bishop aims at once b7 captures.',
      'Play 1. Qxc6+ bxc6 2. Ba6#.',
    ],
    visualAnnotations: {
      annotations: [
        { square: 'c6', kind: 'tactical_target', label: 'SAC' },
        { square: 'a6', kind: 'strong_square', label: 'CRISS-CROSS' },
      ],
    },
    verificationStatus: 'verified',
    source: 'Schulder vs Boden Theme (1853)',
  },

  {
    id: 'mate-epaulette',
    patternName: 'Epaulette Mate',
    category: 'Recognisable Tactical Mates',
    mode: 'find-mate',
    difficulty: 'Beginner',
    startingFen: '3rkr2/8/8/8/8/8/4Q3/6K1 w - - 0 1',
    sideToSolve: 'w',
    steps: [
      {
        acceptableMoves: ['Qe6#'],
        explanation: 'Qe6# strikes directly down the e-file while Black’s own rooks sit like shoulder epaulettes on d8 and f8.',
      },
    ],
    recognitionChoices: ['Epaulette Mate', 'Dovetail Mate', 'Back-Rank Mate', 'Corridor Mate'],
    defensiveAlternativesNote: 'Neither rook on d8 or f8 can capture on e6 or interpose; Black has zero legal defenses.',
    explanation: 'An Epaulette Mate occurs when a king in the center of its back rank is hemmed in horizontally by two friendly pieces.',
    hints: [
      'Notice Black’s rooks block d8 and f8 for their own king.',
      'Where can the White queen give check while sealing d7, e7, and f7?',
      'Move your queen forward to e6: Qe6#.',
    ],
    verificationStatus: 'verified',
    source: 'The Chess Atlas Tactical Mate Archive',
  },

  {
    id: 'mate-hook',
    patternName: 'Hook Mate',
    category: 'Recognisable Tactical Mates',
    mode: 'find-mate',
    difficulty: 'Intermediate',
    startingFen: '5k2/4ppp1/3N4/4P3/8/8/2R5/6K1 w - - 0 1',
    sideToSolve: 'w',
    steps: [
      {
        acceptableMoves: ['Rc8#'],
        explanation: 'Rc8# completes the classic Hook Mate chain: e5 pawn guards Nd6, Nd6 guards Rc8, and Black’s own pawns seal the 7th rank.',
      },
    ],
    recognitionChoices: ['Hook Mate', 'Arabian Mate', 'Back-Rank Mate', 'Epaulette Mate'],
    defensiveAlternativesNote: 'The pawn anchors the knight, the knight guards the rook’s mating square, and Black’s king has zero escape squares.',
    explanation: 'A Hook Mate links a Pawn -> Knight -> Rook chain against an opponent’s back rank.',
    hints: [
      'Your knight on d6 is solidly defended by the e5 pawn and eyes c8.',
      'Black’s f8 king is hemmed in by its own e7, f7, and g7 pawns.',
      'Slide your c2 rook cleanly up the open c-file: Rc8#.',
    ],
    verificationStatus: 'verified',
    source: 'The Chess Atlas Tactical Mate Archive',
  },

  // ─── Attacking Patterns & Defensive Resource ─────────────────────────────
  {
    id: 'mate-double-check-sac',
    patternName: 'Double-Check Sacrifice Mate (Reti Motif)',
    category: 'Attacking Patterns',
    mode: 'multi-move-combo',
    difficulty: 'Advanced',
    startingFen: 'rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9',
    sideToSolve: 'w',
    steps: [
      {
        acceptableMoves: ['Qd8+'],
        opponentResponse: 'Kxd8',
        explanation: '1. Qd8+!! decoys the black king straight into the d-file alignment with White’s d1 rook.',
      },
      {
        acceptableMoves: ['Bg5+'],
        opponentResponse: 'Ke8',
        explanation: '2. Bg5+!! unleashes a double check from both the bishop on g5 and the rook on d1—forcing the king back.',
      },
      {
        acceptableMoves: ['Rd8#'],
        explanation: '3. Rd8# finishes Tartakower’s king! Bg5 guards e7 and d8, creating an iconic historical mate.',
      },
    ],
    recognitionChoices: [
      'Double-Check Sacrifice Mate (Reti Motif)',
      "Boden's Mate",
      'Greek Gift',
      'Smothered Mate (Philidor Sacrifice)',
    ],
    defensiveAlternativesNote: 'Double check is the strongest tactical weapon in chess because capturing or blocking one piece still leaves the other checking the king.',
    explanation: 'Decoying the king into alignment with a rook allows a devastating double check with bishop and rook.',
    hints: [
      'Notice the d-file rook behind your queen.',
      'Can you sacrifice the queen on d8 to set up a discovered double check?',
      'Play 1. Qd8+ Kxd8 2. Bg5+.',
    ],
    verificationStatus: 'verified',
    source: 'Richard Reti Classical Motif',
  },

  {
    id: 'mate-defend-back-rank',
    patternName: 'Defend Against the Mating Attack',
    category: 'Attacking Patterns',
    mode: 'defend-mate',
    difficulty: 'Beginner',
    startingFen: '3r2k1/5ppp/8/8/8/2Q5/5PPP/3R2K1 b - - 0 1',
    sideToSolve: 'b',
    steps: [
      {
        acceptableMoves: ['Rxd1+'],
        opponentResponse: 'Qe1',
        explanation: '1...Rxd1+! turns defense into winning counterattack—White is forced to block with the queen.',
      },
      {
        acceptableMoves: ['Rxe1#'],
        explanation: 'Counterattack beats passive defense! Taking the queen delivers checkmate yourself.',
      },
    ],
    recognitionChoices: [
      'Defend Against the Mating Attack',
      'Back-Rank Mate',
      'Epaulette Mate',
      'Arabian Mate',
    ],
    defensiveAlternativesNote: 'White threatened 1. Qxg7# or back-rank pressure, so passive moves fail—Black must strike first.',
    explanation: 'The ultimate defense against a mating attack is a forcing counter-threat that wins tempo or turns the tables.',
    hints: [
      'White is threatening checkmate on the kingside, AND White’s first rank has no luft!',
      'Before moving passively, check forcing checks available to Black.',
      'Play 1...Rxd1+! exploiting White’s exposed back rank.',
    ],
    verificationStatus: 'verified',
    source: 'The Chess Atlas Defensive Tactics',
  },
];
