// Strategy Chamber Curated Curriculum — Phase 4 Module B
// Eight verified positional & strategic lessons spanning all 6 curriculum pillars,
// visually taught using BoardOverlayService + interactive move exercises.

import { StrategyLesson } from '../types/strategy';

export const STRATEGY_LESSONS: StrategyLesson[] = [
  {
    id: 'strategy-iqp-break',
    name: "Isolated Queen's Pawn (IQP) & d4-d5 Break",
    category: 'Pawn Structures',
    difficulty: 'Intermediate',
    startingFen: 'r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2NB1N2/PP3PPP/R1BQ1RK1 w - - 0 11',
    playerColor: 'w',
    coreConcept:
      'An Isolated Queen’s Pawn on d4 lacks friendly c- and e-pawns to defend it, making it a long-term endgame target—yet in the middlegame it grants outposts on e5/c5 and explosive central breakthrough potential via d4-d5.',
    strategicObjective:
      'Time the dynamic d4-d5 pawn break while White’s pieces are actively coordinated behind the pawn, dissolving the weakness into central space or open lines.',
    importantSquares: ['d4', 'd5', 'e5', 'c5'],
    relevantPieces: ['Pawn on d4', 'Bishop on d3', 'Knights on f3 & c3'],
    candidatePlans: [
      {
        id: 'plan-d5-break',
        label: 'Play the central breakthrough 11. d5!',
        verdict: 'recommended',
        reasoning:
          'Dissolves the isolated pawn before Black blockades d5, opens the c1-h6 and d3-h7 diagonals, and activates White’s lead in development.',
        demoMoves: ['d5', 'exd5', 'Re1'],
      },
      {
        id: 'plan-b3-bishop',
        label: 'Develop quietly with 11. Bg5 or 11. Re1 to build pressure',
        verdict: 'reasonable',
        reasoning:
          'Sound developing alternatives that add piece pressure before executing d5, though Black gets a chance to play ...Nb4 or ...Be6.',
        demoMoves: ['Re1', 'Nb4', 'Bb1'],
      },
      {
        id: 'plan-trade-all',
        label: 'Seek massive piece trades toward an endgame',
        verdict: 'inaccurate',
        reasoning:
          'Simplification favors the defender against an IQP because the d4 pawn becomes easier to attack without dynamic middlegame threats.',
      },
    ],
    visualAnnotations: {
      annotations: [
        { square: 'd4', kind: 'weak_square', label: 'IQP' },
        { square: 'd5', kind: 'pawn_break', label: 'BREAK' },
        { square: 'e5', kind: 'outpost', label: 'OUTPOST' },
      ],
      arrows: [
        { from: 'd4', to: 'd5', kind: 'best', label: 'd5 Break' },
        { from: 'f3', to: 'e5', kind: 'candidate', label: 'Ne5' },
      ],
      markers: [
        { square: 'd5', color: 'gold', style: 'ring' },
      ],
    },
    exercise: {
      prompt: 'White to move. Execute the energetic central break (or strongly reinforce it) to seize the initiative.',
      acceptableMoves: ['d5', 'Re1', 'Bg5'],
      hint: 'Look at the pawn break annotated on the board—can you push your isolated pawn forward now?',
      successFeedback:
        'Strong positional timing! Pushing d5 (or piling pressure on e5/d5 first) keeps Black’s pieces cramped and prevents a static blockade.',
    },
    explanation:
      'With an IQP, avoid passive trades. Use the e5 outpost and open c/e files to launch attacks or liquidate the d-pawn via d4-d5 at a favorable moment.',
    source: 'The Chess Atlas Classical Strategy Curriculum',
    verificationStatus: 'verified',
  },

  {
    id: 'strategy-minority-attack',
    name: 'Carlsbad Structure & The Minority Attack',
    category: 'Positional Plans',
    difficulty: 'Intermediate',
    startingFen: 'r2q1rk1/pp1nbppp/2p1pn2/3p4/2PP4/2N1PN2/PP3PPP/R1BQ1RK1 w - - 0 9',
    playerColor: 'w',
    coreConcept:
      'In the Queen’s Gambit Carlsbad structure, White holds a 2-vs-3 queenside pawn minority (a2, b2 vs a7, b7, c6). Advancing the minority creates a permanent backward/weak pawn on c6 after b4-b5xc6.',
    strategicObjective:
      'Prepare and advance the queenside minority (b2-b4-b5) to undermine Black’s c6/d5 structure along the semi-open c-file.',
    importantSquares: ['b4', 'b5', 'c6', 'c5'],
    relevantPieces: ['Queenside pawns a2/b2', 'Rook on c1', 'Queen on c2'],
    candidatePlans: [
      {
        id: 'plan-minority-b4',
        label: 'Launch queenside expansion with cxd5 / b4 -> b5',
        verdict: 'recommended',
        reasoning:
          'Clarifying the center and marching the b-pawn to b5 forces either ...cxb5 (leaving an isolated d5 pawn) or leaves a weak c6 target.',
        demoMoves: ['cxd5', 'exd5', 'b4'],
      },
      {
        id: 'plan-rook-c1',
        label: 'Bring Rooks to b1/c1 before advancing pawns',
        verdict: 'reasonable',
        reasoning:
          'Supporting the minority advance from behind with Rb1/Rc1 and a3 prevents Black counterplay on the queenside.',
        demoMoves: ['Rb1', 'Re8', 'b4'],
      },
      {
        id: 'plan-f4-kingside',
        label: 'Push f4 on the kingside randomly',
        verdict: 'inaccurate',
        reasoning:
          'Weakens White’s e3/e4 dark squares while ignoring White’s clearest structural plan on the queenside.',
      },
    ],
    visualAnnotations: {
      annotations: [
        { square: 'c6', kind: 'weak_square', label: 'TARGET' },
        { square: 'b5', kind: 'pawn_break', label: 'MINORITY' },
      ],
      arrows: [
        { from: 'b2', to: 'b4', kind: 'best', label: 'b4' },
        { from: 'c4', to: 'd5', kind: 'candidate', label: 'cxd5' },
      ],
      markers: [
        { square: 'c6', color: 'threat', style: 'target' },
      ],
    },
    exercise: {
      prompt: 'White to move. Initiate the Carlsbad queenside plan (clarify the center or prepare b4).',
      acceptableMoves: ['cxd5', 'b4', 'Qc2', 'Rb1'],
      hint: 'Either exchange on d5 to fix Black’s central structure or prepare the queenside pawn advance.',
      successFeedback:
        'Excellent strategic plan! Fixing the d5 pawn or launching b4 begins the textbook Carlsbad minority attack targeting c6.',
    },
    explanation:
      'The Minority Attack is one of chess’s cleanest strategic recipes: march fewer pawns forward against more enemy pawns in order to manufacture long-term structural targets.',
    source: 'The Chess Atlas Classical Strategy Curriculum',
    verificationStatus: 'verified',
  },

  {
    id: 'strategy-outpost-d5',
    name: 'Dominant Knight Outpost & Weak Square Hole',
    category: 'Weak and Strong Squares',
    difficulty: 'Beginner',
    startingFen: 'r1bq1rk1/pp2bppp/2np4/4p3/4P3/2NPBN2/PPP1BPPP/R2Q1RK1 w - - 0 9',
    playerColor: 'w',
    coreConcept:
      'Because Black played ...d6 and ...e5, no Black pawn can ever chase an enemy piece off d5. Thus d5 is a permanent positional hole and a dream knight outpost.',
    strategicObjective:
      'Eliminate Black’s defenders of d5 and plant your knight securely on the d5 outpost where it radiates central pressure.',
    importantSquares: ['d5', 'f6', 'c3'],
    relevantPieces: ['Knight on c3', 'Dark-squared Bishop on e3', 'd5 hole'],
    candidatePlans: [
      {
        id: 'plan-nd5',
        label: 'Occupy the hole directly with 9. Nd5!',
        verdict: 'recommended',
        reasoning:
          'Plants the knight deep into Black’s camp on d5, challenging Black’s bishop on e7 and creating a protected central stronghold.',
        demoMoves: ['Nd5', 'Be6', 'Bg5'],
      },
      {
        id: 'plan-bg5',
        label: 'Pin or trade the f6 knight via Bg5 first',
        verdict: 'reasonable',
        reasoning:
          'Removing Black’s f6 knight weakens Black’s control of d5 even further before Nd5 lands.',
        demoMoves: ['Bg5', 'Be6', 'Nd5'],
      },
      {
        id: 'plan-d4-push',
        label: 'Trade away central tension passively with a3/h3',
        verdict: 'inaccurate',
        reasoning:
          'Gives Black time to arrange ...Be6 and ...d5, erasing the d5 hole completely.',
      },
    ],
    visualAnnotations: {
      annotations: [
        { square: 'd5', kind: 'outpost', label: 'OUTPOST' },
        { square: 'd6', kind: 'weak_square', label: 'BACKWARD' },
      ],
      arrows: [
        { from: 'c3', to: 'd5', kind: 'best', label: 'Nd5!' },
        { from: 'e3', to: 'g5', kind: 'candidate', label: 'Bg5' },
      ],
      markers: [
        { square: 'd5', color: 'key', style: 'ring' },
      ],
    },
    exercise: {
      prompt: 'White to move. Exploit Black’s weak d5 square immediately or increase pressure against its defenders.',
      acceptableMoves: ['Nd5', 'Bg5'],
      hint: 'Look at the unguarded central hole highlighted in green—which knight can leap there?',
      successFeedback:
        'Textbook outpost play! A knight anchored on d5 is worth nearly as much as a rook when no enemy pawn can evict it.',
    },
    explanation:
      'An outpost is a square on the 4th–6th rank protected by a pawn and immune from enemy pawn attacks. Always inspect which holes pawn advances (...e5, ...d6) leave behind.',
    source: 'The Chess Atlas Classical Strategy Curriculum',
    verificationStatus: 'verified',
  },

  {
    id: 'strategy-open-file',
    name: 'Open File Control & Seventh-Rank Infiltration',
    category: 'Files and Diagonals',
    difficulty: 'Beginner',
    startingFen: '2r2rk1/pp3ppp/2n1p3/3pP3/3P4/2N2N2/PP3PPP/2RR2K1 w - - 0 15',
    playerColor: 'w',
    coreConcept:
      'Rooks thrive on open files devoid of pawns. Here the c-file is contested, while White can challenge for control or infiltrate down open corridors.',
    strategicObjective:
      'Double rooks or seize the open c-file with tempo and prepare infiltration to c7.',
    importantSquares: ['c1', 'c5', 'c7', 'c8'],
    relevantPieces: ['Rooks on c1 & d1', 'Knight on c3'],
    candidatePlans: [
      {
        id: 'plan-nb5-c7',
        label: 'Activate Knight or double Rooks on c-file (Nb5 / Na4 / Rc2)',
        verdict: 'recommended',
        reasoning:
          'Stepping Nb5 eyes a7 and d6 while clearing the c-file; doubling rooks fights for absolute dominance of the c-file.',
        demoMoves: ['Nb5', 'a6', 'Nd6'],
      },
      {
        id: 'plan-rc2',
        label: 'Prepare to double rooks with Rc2 followed by Rdc1',
        verdict: 'reasonable',
        reasoning:
          'Classic battery formation along the open file before trading on c8.',
      },
      {
        id: 'plan-h4',
        label: 'Launch an unsupported flank pawn move like h4',
        verdict: 'inaccurate',
        reasoning:
          'Ignores the battle for the open c-file, allowing Black to take c7 or trade effortlessly.',
      },
    ],
    visualAnnotations: {
      annotations: [
        { square: 'c7', kind: 'strong_square', label: '7TH RANK' },
        { square: 'c5', kind: 'open_file', label: 'OPEN C' },
      ],
      arrows: [
        { from: 'c1', to: 'c7', kind: 'best', label: 'c-file' },
        { from: 'c3', to: 'b5', kind: 'candidate', label: 'Nb5' },
      ],
      markers: [
        { square: 'c7', color: 'custom', style: 'fill' },
      ],
    },
    exercise: {
      prompt: 'White to move. Deepen your control over the open c-file or invade key outposts.',
      acceptableMoves: ['Nb5', 'Na4', 'Rc2', 'Rd2'],
      hint: 'Improve your knight to unlock c-file pressure, or prepare to double rooks on the c-file.',
      successFeedback:
        'Strong strategic coordination! Preparing rook batteries or jumping into b5/d6 transforms open-file control into concrete pressure.',
    },
    explanation:
      'Whoever controls the sole open file dictates where heavy pieces enter the enemy camp—especially targeting the 7th rank (2nd rank for Black).',
    source: 'The Chess Atlas Classical Strategy Curriculum',
    verificationStatus: 'verified',
  },

  {
    id: 'strategy-good-bad-bishop',
    name: 'Good Bishop vs Bad Bishop Endgames',
    category: 'Piece Activity',
    difficulty: 'Intermediate',
    startingFen: '2b3k1/pp3ppp/2p1p3/3pP3/3P4/2P3P1/PP2BPPP/6K1 w - - 0 22',
    playerColor: 'w',
    coreConcept:
      'Black’s bishop on c8 is trapped behind its own light-squared pawns (c6, d5, e6). Meanwhile White’s bishop on e2 sits OUTSIDE its dark-squared central pawn chain (c3, d4, e5) with active scope.',
    strategicObjective:
      'Keep your good bishop active on the dark diagonals and deny Black’s bad bishop any chance to escape via ...b6/...Ba6 or ...c5.',
    importantSquares: ['a6', 'b5', 'c8', 'd3'],
    relevantPieces: ['White Good Bishop e2', 'Black Bad Bishop c8'],
    candidatePlans: [
      {
        id: 'plan-a4-prevent',
        label: 'Clamp queenside dark squares (Bd3 / f4 / Kf2 or b4 to stop ...c5)',
        verdict: 'recommended',
        reasoning:
          'Preventing Black from breaking with ...c5 ensures the c8 bishop remains entombed permanently.',
        demoMoves: ['b4', 'Kf8', 'Kf1'],
      },
      {
        id: 'plan-bd3-attack',
        label: 'Improve bishop diagonal with Bd3 & push kingside pawns',
        verdict: 'reasonable',
        reasoning:
          'Increases piece activity while keeping Black tied to defending f7/h7.',
      },
      {
        id: 'plan-c4-open',
        label: 'Play c4 to open the center immediately',
        verdict: 'inaccurate',
        reasoning:
          'Allows Black to exchange pawns and liberate the caged c8 bishop.',
      },
    ],
    visualAnnotations: {
      annotations: [
        { square: 'c8', kind: 'weak_square', label: 'BAD BISHOP' },
        { square: 'e2', kind: 'strong_square', label: 'GOOD BISHOP' },
      ],
      arrows: [
        { from: 'b2', to: 'b4', kind: 'best', label: 'Stop ...c5' },
        { from: 'e2', to: 'd3', kind: 'candidate', label: 'Bd3' },
      ],
      markers: [
        { square: 'c8', color: 'threat', style: 'ring' },
      ],
    },
    exercise: {
      prompt: 'White to move. Lock down Black’s bad bishop or step your good bishop & king forward.',
      acceptableMoves: ['b4', 'Bd3', 'Kf1', 'f4'],
      hint: 'Notice Black wants ...c5 or ...Ba6 to free the c8 bishop—prevent it or activate your pieces!',
      successFeedback:
        'Correct strategic instinct! Restraining ...c5 (with b4) or activating Kf1/Bd3 locks Black into passive defense.',
    },
    explanation:
      'A bishop blocked by its own pawns on the same color complex behaves like a tall pawn. Keep the position closed on that wing and play across the board.',
    source: 'The Chess Atlas Classical Strategy Curriculum',
    verificationStatus: 'verified',
  },

  {
    id: 'strategy-prophylaxis',
    name: 'Prophylaxis & Restricting Opponent Breaks',
    category: 'Positional Plans',
    difficulty: 'Advanced',
    startingFen: 'r1bqr1k1/pp3pbp/2np1np1/2p1p3/2P1P3/2NP1NP1/PP2PPBP/R1BQ1RK1 w - - 0 9',
    playerColor: 'w',
    coreConcept:
      'In closed structures, ask "What does my opponent want to play next?" before rushing your own plan. Here Black seeks kingside play via ...Nh5/...f5 or queenside ...a6/...b5.',
    strategicObjective:
      'Combine development with prophylaxis—restraining Black’s thematic ...f5 and ...b5 pawn breaks.',
    importantSquares: ['b5', 'd5', 'f5'],
    relevantPieces: ['Pawns a3 & h3', 'Bishop g2', 'Knights f3 & c3'],
    candidatePlans: [
      {
        id: 'plan-a3-rb1',
        label: 'Play 9. a3 (preparing Rb1 -> b4 while restraining ...b5) or h3',
        verdict: 'recommended',
        reasoning:
          'Preventing ...b5 / ...Nb4 and keeping options for Rb1 + b4 prepares queenside expansion cleanly.',
        demoMoves: ['a3', 'a6', 'Rb1'],
      },
      {
        id: 'plan-ne1',
        label: 'Play Ne1 / Nh4 to guard f4-f5 or open the g2 bishop diagonal',
        verdict: 'reasonable',
        reasoning:
          'Prophylactically blocks Black’s ...Nh5/...f5 setup while preparing f4.',
      },
      {
        id: 'plan-d4-premature',
        label: 'Advance d4 immediately without support',
        verdict: 'inaccurate',
        reasoning:
          'Overextends the center when Black is heavily aimed at d4 with ...c5, ...e5, and ...Nc6.',
      },
    ],
    visualAnnotations: {
      annotations: [
        { square: 'b5', kind: 'defensive_resource', label: 'RESTRAIN' },
        { square: 'f5', kind: 'defensive_resource', label: 'WATCH f5' },
      ],
      arrows: [
        { from: 'a2', to: 'a3', kind: 'best', label: 'a3' },
        { from: 'a1', to: 'b1', kind: 'candidate', label: 'Rb1' },
      ],
      markers: [
        { square: 'b5', color: 'gold', style: 'fill' },
      ],
    },
    exercise: {
      prompt: 'White to move. Choose a prophylactic move to neutralize Black’s breaks and prepare flank expansion.',
      acceptableMoves: ['a3', 'h3', 'Rb1', 'Ne1'],
      hint: 'Look at the queenside—which subtle pawn push prevents ...Nb4 and sets up b4?',
      successFeedback:
        'High-level prophylaxis! Subtle moves like a3 or Ne1 take the wind out of Black’s counterplay before launching your own expansion.',
    },
    explanation:
      'Prophylaxis (pioneered by Nimzowitsch and Petrosian) disables your opponent’s active plan before they can execute it.',
    source: 'The Chess Atlas Classical Strategy Curriculum',
    verificationStatus: 'verified',
  },

  {
    id: 'strategy-pawn-chains',
    name: 'Pawn Chains: Attack the Base',
    category: 'Pawn Structures',
    difficulty: 'Intermediate',
    startingFen: 'rnbq1rk1/pp2bppp/4pn2/2ppP3/3P4/2N2N2/PPP2PPP/R1BQKB1R w KQ - 0 7',
    playerColor: 'w',
    coreConcept:
      'In interlocked French-like chains (d4-e5 vs d5/c5-e6), Nimzowitsch taught: "Attack the base of the pawn chain!" Black attacks d4 with ...c5, while White supports d4 (c3) or strikes kingside.',
    strategicObjective:
      'Strengthen your d4 base with c3 (or exchange on c5 if tactical) to sustain your e5 wedge and kingside attacking space.',
    importantSquares: ['d4', 'e5', 'c3', 'c5'],
    relevantPieces: ['Pawns d4 & e5', 'Pawn c2'],
    candidatePlans: [
      {
        id: 'plan-c3-fortify',
        label: 'Fortify the base or challenge tension cleanly with Bd3 / dxc5',
        verdict: 'recommended',
        reasoning:
          'White has not played c3 yet—notice c3 isn’t needed after ...c5 unless d4 needs anchoring, or dxc5 captures space with active development like Bd3.',
        demoMoves: ['dxc5', 'Bxc5', 'Bd3'],
      },
      {
        id: 'plan-be3',
        label: 'Defend d4 actively with Be3',
        verdict: 'reasonable',
        reasoning:
          'Develops a piece while reinforcing the d4 base against ...cxd4 and ...Qb6.',
      },
      {
        id: 'plan-b4-blunder',
        label: 'Advance flanks prematurely without protecting d4',
        verdict: 'inaccurate',
        reasoning:
          'Once the base d4 collapses, the spearhead e5 pawn falls as well.',
      },
    ],
    visualAnnotations: {
      annotations: [
        { square: 'd4', kind: 'defensive_resource', label: 'BASE' },
        { square: 'e5', kind: 'strong_square', label: 'SPEARHEAD' },
      ],
      arrows: [
        { from: 'd4', to: 'c5', kind: 'best', label: 'dxc5' },
        { from: 'f1', to: 'd3', kind: 'candidate', label: 'Bd3' },
      ],
      markers: [
        { square: 'd4', color: 'custom', style: 'ring' },
      ],
    },
    exercise: {
      prompt: 'White to move. Protect the d4 chain base or liquidate tension favorably while keeping your e5 wedge.',
      acceptableMoves: ['dxc5', 'Bd3', 'Be3', 'Be2'],
      hint: 'With Nc3 already on c3 (blocking c2-c3), can White resolve c5 or rapidly develop the kingside bishop?',
      successFeedback:
        'Well judged! Without c3 available, dxc5 or Bd3/Be3 preserves harmonious piece coordination around the e5 wedge.',
    },
    explanation:
      'A pawn chain is only as strong as its base. When c3 isn’t possible (due to Nc3), relieve tension cleanly or support d4 with pieces.',
    source: 'The Chess Atlas Classical Strategy Curriculum',
    verificationStatus: 'verified',
  },

  {
    id: 'strategy-positional-evaluation',
    name: 'Evaluating Imbalances: King Safety & Initiative',
    category: 'Positional Evaluation',
    difficulty: 'Advanced',
    startingFen: 'r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1B3/PPPQBPPP/R3K2R w KQ - 0 10',
    playerColor: 'w',
    coreConcept:
      'Evaluating a position requires balancing 6 factors: Material, King Safety, Piece Activity, Pawn Structure, Space, and Initiative. Here material is equal, so look at King Safety & Space.',
    strategicObjective:
      'Consolidate king safety (O-O-O or O-O) and prepare to challenge Black’s fianchettoed dark-squared bishop via Bh6 and f3/h4.',
    importantSquares: ['h6', 'g7', 'd5', 'c1'],
    relevantPieces: ['Bishop e3', 'Queen d2', 'King e1'],
    candidatePlans: [
      {
        id: 'plan-ooo-attack',
        label: 'Castle Queenside (O-O-O) to connect rooks and launch Bh6 + h4',
        verdict: 'recommended',
        reasoning:
          'With d4/e4 space and Queen+Bishop aligned on the c1-h6 diagonal, O-O-O puts the king in shelter and immediately places Rooks on the open d-file.',
        demoMoves: ['O-O-O', 'Bd7', 'Bh6'],
      },
      {
        id: 'plan-f3-solid',
        label: 'Play 10. f3 or 10. O-O for solid central control',
        verdict: 'reasonable',
        reasoning:
          'Solid prophylactic strengthening of e4 before committing the king.',
      },
      {
        id: 'plan-b4-overreach',
        label: 'Push queenside pawns before castling',
        verdict: 'inaccurate',
        reasoning:
          'Leaves White’s king stranded in the center while weakening queenside castling shelter.',
      },
    ],
    visualAnnotations: {
      annotations: [
        { square: 'g7', kind: 'tactical_target', label: 'FIANCHETTO' },
        { square: 'h6', kind: 'strong_square', label: 'TRADE KEY' },
      ],
      arrows: [
        { from: 'e1', to: 'c1', kind: 'best', label: 'O-O-O' },
        { from: 'e3', to: 'h6', kind: 'candidate', label: 'Bh6' },
      ],
      markers: [
        { square: 'h6', color: 'gold', style: 'target' },
      ],
    },
    exercise: {
      prompt: 'White to move. Complete king safety and mobilize your central battery toward Black’s castled king.',
      acceptableMoves: ['O-O-O', 'O-O', 'f3', 'Bh6'],
      hint: 'Both kingside and queenside castling keep your king safe—which castling also activates the a1 rook toward d1?',
      successFeedback:
        'Strong evaluation! Connecting rooks via O-O-O (or stabilizing e4 with f3 / O-O) unites King Safety with central Initiative.',
    },
    explanation:
      'Strong players weigh Material alongside dynamic factors: an uncastled king cannot support flank attacks, whereas opposite-side castling unlocks sharp tactical races.',
    source: 'The Chess Atlas Classical Strategy Curriculum',
    verificationStatus: 'verified',
  },
];
