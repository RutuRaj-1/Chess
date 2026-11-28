import { OpeningEntry } from '../types/chess';

export const VERIFIED_OPENINGS: OpeningEntry[] = [
  {
    id: 'sicilian-defense',
    name: 'Sicilian Defence',
    eco: 'B20-B99',
    family: 'Semi-Open Game (1.e4 c5)',
    startingFen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2',
    mainline: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3'],
    variations: [
      {
        id: 'sicilian-najdorf',
        name: 'Najdorf Variation (5...a6)',
        eco: 'B90',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
        fen: 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
        description: 'The sharpest weapon in chess. Popularized by Fischer and Kasparov to fight for the win with Black.',
        tacticalIdeas: ['Queenside minority expansion with ...b5', 'Counter-strike on the semi-open c-file', 'Dynamic knight sacrifice on d5 or e6'],
        difficulty: 'Advanced',
        annotations: {
          9: {
            moveSan: 'a6',
            fenAfter: 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
            title: '5...a6 The Flexible Najdorf Shield',
            explanation: 'Controls b5, preventing White knights and light-squared bishop from annoying checks, while preparing ...b5 queenside counterplay.',
            threats: 'White threatens Bg5, Be3, or f4 English/Classical attack.',
            plans: 'Black aims for ...e5 or ...e6, ...Nbd7, ...b5, and active play down the c-file.',
            commonMistakes: 'Prematurely playing ...b5 before completing kingside development can lead to rapid White tactical punctures.'
          }
        }
      },
      {
        id: 'sicilian-dragon',
        name: 'Dragon Variation (5...g6)',
        eco: 'B70',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6'],
        fen: 'rnbqkb1r/pp2pp1p/3p1np1/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
        description: 'Black fianchettos the dark-squared bishop, breathing fire down the long diagonal across the entire board.',
        tacticalIdeas: ['Exchange sacrifice ...Rxc3 on the c-file', 'Dark-square bishop dominance on h8-a1', 'Mutual opposite-side mating races'],
        difficulty: 'Advanced',
        annotations: {
          9: {
            moveSan: 'g6',
            fenAfter: 'rnbqkb1r/pp2pp1p/3p1np1/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
            title: '5...g6 The Dragon Fianchetto',
            explanation: 'Black prepares ...Bg7. The bishop on g7 provides immense pressure on White’s queenside and defends the castled king.',
            threats: 'White usually launches the Yugoslav Attack with Be3, f3, Qd2, and O-O-O followed by h4-h5.',
            plans: 'Black attacks down the open c-file with ...Rc8 and aims for the central d5 strike.'
          }
        }
      },
      {
        id: 'sicilian-classical',
        name: 'Classical Variation (5...Nc6)',
        eco: 'B56',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'Nc6'],
        fen: 'r1bqkb1r/pp2pppp/2np1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 2 6',
        description: 'Rapid natural piece development without early pawn commitments.',
        tacticalIdeas: ['Central pressure on d4', 'Richter-Rauzer attack navigation', 'Solid piece coordination'],
        difficulty: 'Intermediate'
      },
      {
        id: 'sicilian-alapin',
        name: 'Alapin Variation (2.c3)',
        eco: 'B22',
        moves: ['e4', 'c5', 'c3', 'd5', 'exd5', 'Qxd5', 'd4'],
        fen: 'rnb1kbnr/pp2pppp/8/2pq4/3P4/2P5/PP3PPP/RNBQKBNR b KQkq - 0 4',
        description: 'White avoids open Sicilian razor-sharp lines and builds a solid classical pawn center.',
        tacticalIdeas: ['Rapid d4 expansion', 'Isolated Queen Pawn (IQP) play', 'Calm positional maneuvering'],
        difficulty: 'Beginner'
      }
    ],
    concepts: [
      'Asymmetric dynamic tension from move 1',
      'Exchange of flank c-pawn for central d-pawn',
      'Counterplay along the semi-open c-file',
      'Opposite-side castling tactical slugfests'
    ],
    explanation: 'The Sicilian Defence is Black’s most aggressive and highest-scoring reply to 1.e4. Rather than mirroring White with 1...e5, Black stakes an asymmetrical claim.',
    difficulty: 'Intermediate',
    tags: ['Asymmetric', 'Sharp', 'Aggressive', '1.e4', 'High Theory'],
    verificationStatus: 'verified'
  },
  {
    id: 'french-defense',
    name: 'French Defence',
    eco: 'C00-C19',
    family: 'Semi-Open Game (1.e4 e6)',
    startingFen: 'rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    mainline: ['e4', 'e6', 'd4', 'd5'],
    variations: [
      {
        id: 'french-winawer',
        name: 'Winawer Variation (3...Bb4)',
        eco: 'C15',
        moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5', 'a3', 'Bxc3+', 'bxc3'],
        fen: 'rnbqk1nr/pp3ppp/4p3/2ppP3/3P4/P1P5/2P2PPP/R1BQKBNR b KQkq - 0 6',
        description: 'The pinnacle of French counter-attacking complexity. Black ruins White’s pawn structure in return for White’s bishop pair.',
        tacticalIdeas: ['Doubled c-pawns target', 'Dark-square blockade', 'Kingside queen raids with Qg4'],
        difficulty: 'Advanced',
        annotations: {
          5: {
            moveSan: 'Bb4',
            fenAfter: 'rnbqk1nr/ppp2ppp/4p3/3p4/1b1PP3/2N5/PPP2PPP/R1BQKBNR w KQkq - 2 4',
            title: '3...Bb4 Pinning the Knight',
            explanation: 'Black pins the c3 knight to White’s king, renewing the threat to win the undefended e4 pawn.',
            threats: 'Threatens ...dxe4 to win a pawn.',
            plans: 'Black prepares ...c5 to assault White’s center base.'
          }
        }
      },
      {
        id: 'french-advance',
        name: 'Advance Variation (3.e5)',
        eco: 'C02',
        moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6'],
        fen: 'r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R w KQkq - 2 6',
        description: 'White immediately closes the center with e5 and establishes a locked pawn chain.',
        tacticalIdeas: ['Targeting the d4 pawn base', 'Overloading the pawn chain', 'The "bad" French bishop liberation'],
        difficulty: 'Beginner'
      },
      {
        id: 'french-classical',
        name: 'Classical Variation (3...Nf6)',
        eco: 'C14',
        moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e5', 'Nfd7'],
        fen: 'rnbqk2r/pppnbppp/4p3/3pP1B1/3P4/2N5/PPP2PPP/R2QKBNR w KQkq - 2 6',
        description: 'Classical piece development leading to deep strategic maneuvering.',
        tacticalIdeas: ['Bishop trade on e7', 'Counter-break ...c5', 'King safety in closed structures'],
        difficulty: 'Intermediate'
      },
      {
        id: 'french-tarrasch',
        name: 'Tarrasch Variation (3.Nd2)',
        eco: 'C03',
        moves: ['e4', 'e6', 'd4', 'd5', 'Nd2', 'c5', 'exd5', 'exd5', 'Ngf3', 'Nc6'],
        fen: 'r1bqkbnr/pp3ppp/2n5/2pp4/3P4/5N2/PPPN1PPP/R1BQKB1R w KQkq - 2 6',
        description: 'Solid system championed by Karpov. Avoids the Winawer pin and keeps pawn structure fluid.',
        tacticalIdeas: ['Isolated Queen Pawn (IQP) structures', 'Rapid active piece placement', 'Central file dominance'],
        difficulty: 'Intermediate'
      }
    ],
    concepts: [
      'Locked pawn chains (e5 vs d5-e6)',
      'Assaulting the base of the chain at d4 with ...c5, ...Nc6, ...Qb6',
      'The problem and liberation of the c8 light-squared bishop',
      'Spatial advantage vs pawn structure solidity'
    ],
    explanation: 'A hyper-solid counter-attacking defense where Black allows White central space, only to relentlessly undermine and shatter it.',
    difficulty: 'Intermediate',
    tags: ['Solid', 'Counter-attacking', 'Pawn Chains', 'Positional'],
    verificationStatus: 'verified'
  },
  {
    id: 'caro-kann-defense',
    name: 'Caro-Kann Defence',
    eco: 'B10-B19',
    family: 'Semi-Open Game (1.e4 c6)',
    startingFen: 'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    mainline: ['e4', 'c6', 'd4', 'd5'],
    variations: [
      {
        id: 'caro-classical',
        name: 'Classical (Capablanca) Variation',
        eco: 'B18',
        moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6', 'Nf3', 'Nd7'],
        fen: 'r2qkbnr/pp1nppp1/2p3bp/8/3P3P/5NN1/PPP2PP1/R1BQKB1R w KQkq - 2 8',
        description: 'Capablanca’s fortress. Black activates the c8 bishop before erecting a granite pawn wall.',
        tacticalIdeas: ['H-pawn thrust h4-h5', 'Minor piece exchanges leading to superior endgame', 'Unshakable pawn integrity'],
        difficulty: 'Intermediate',
        annotations: {
          7: {
            moveSan: 'Bf5',
            fenAfter: 'rn1qkbnr/pp2pppp/2p5/5b2/3PN3/8/PPP2PPP/R1BQKBNR w KQkq - 1 5',
            title: '4...Bf5 The Bishop Liberation',
            explanation: 'The critical difference from the French Defence: Black develops the light-squared bishop outside the pawn chain before locking up with ...e6.',
            threats: 'Threatens the e4 knight.',
            plans: 'After Ng3 Bg6, Black plays ...e6 with total structural solidity.'
          }
        }
      },
      {
        id: 'caro-advance',
        name: 'Advance Variation (3.e5)',
        eco: 'B12',
        moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6', 'Be2', 'c5'],
        fen: 'rn1qkbnr/pp3ppp/4p3/2ppPb2/3P4/5N2/PPP1BPPP/RNBQK2R w KQkq - 0 6',
        description: 'White seizes space with e5, while Black immediately develops ...Bf5 and strikes at the d4 root.',
        tacticalIdeas: ['Short variation with Be2', 'Tal variation with h4-g4 pawn storms', 'Queenside breaks with ...c5'],
        difficulty: 'Intermediate'
      },
      {
        id: 'caro-panov',
        name: 'Panov-Botvinnik Attack (3.exd5 cxd5 4.c4)',
        eco: 'B13',
        moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'c4', 'Nf6', 'Nc3', 'e6'],
        fen: 'rnbqkb1r/pp3ppp/4pn2/3p4/2PP4/2N5/PP3PPP/R1BQKBNR w KQkq - 0 5',
        description: 'Aggressive pawn push by White transforming the game into an active isolated queen pawn struggle.',
        tacticalIdeas: ['Open c-file and e-file lines', 'Rapid kingside piece pressure', 'IQP dynamic versus static defense'],
        difficulty: 'Advanced'
      }
    ],
    concepts: [
      'Pawn structure integrity without blocking the c8 bishop',
      'Endgame superiority through harmonious pawn islands',
      'Patient prophylaxis and counter-punching'
    ],
    explanation: 'The fortress of chess champions. Anatoly Karpov used the Caro-Kann to neutralize world-class attackers throughout his career.',
    difficulty: 'Beginner',
    tags: ['Ultra-Solid', 'Fortress', 'Endgame Superiority', 'Positional'],
    verificationStatus: 'verified'
  },
  {
    id: 'ruy-lopez',
    name: 'Ruy Lopez (Spanish Opening)',
    eco: 'C60-C99',
    family: 'Open Game (1.e4 e5)',
    startingFen: 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
    mainline: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
    variations: [
      {
        id: 'ruy-morphy-closed',
        name: 'Morphy Defense — Closed Line (3...a6 4.Ba4 Nf6 5.O-O Be7)',
        eco: 'C84',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'],
        fen: 'r1bq1rk1/2p1bppp/p1np1n2/1p2p3/4P3/1BP2N2/PP1P1PPP/RNBQR1K1 w - - 2 9',
        description: 'The golden highway of classical chess. Uncompromising depth played in virtually every World Championship match.',
        tacticalIdeas: ['Breyer and Chigorin knight maneuvers', 'The d2-d4 central pawn lever', 'Spanish Bishop pressure on f7/a2-g8'],
        difficulty: 'Advanced',
        annotations: {
          4: {
            moveSan: 'Bb5',
            fenAfter: 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
            title: '3.Bb5 The Spanish Bishop',
            explanation: 'White puts indirect pressure on e5 by attacking the knight that protects it, while preparing immediate castling.',
            threats: 'Indirect threat against e5 after Bxc6.',
            plans: 'White plans O-O, Re1, c3, and d4 to dominate the center.'
          }
        }
      },
      {
        id: 'ruy-berlin',
        name: 'Berlin Defense (3...Nf6)',
        eco: 'C65',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6', 'Bxc6', 'dxc6', 'dxe5', 'Nf5', 'Qxd8+', 'Kxd8'],
        fen: 'r1bk1b1r/ppp2ppp/2p5/4Pn2/8/5N2/PPP2PPP/RNB2RK1 w - - 0 9',
        description: 'The famous "Berlin Wall". Kramnik famously used this drawing fortress to dethrone Kasparov in 2000.',
        tacticalIdeas: ['Queenless middlegame fortress', 'Bishop pair compensation for doubled pawns', 'Uncastled king activity in the endgame'],
        difficulty: 'Advanced'
      },
      {
        id: 'ruy-marshall',
        name: 'Marshall Attack (8...d5 Gambit)',
        eco: 'C89',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'c3', 'd5'],
        fen: 'r1bq1rk1/2p1bppp/p1n2n2/1p1pp3/4P3/1BP2N2/PP1P1PPP/RNBQR1K1 w - d6 0 9',
        description: 'Frank Marshall kept this pawn sacrifice secret for years before unleashing it on Capablanca. A lethal kingside offensive.',
        tacticalIdeas: ['Pawn sacrifice for ferocious attack', 'Long diagonal bishop pair crossfire', 'Deadly queen and rook mating net'],
        difficulty: 'Advanced'
      }
    ],
    concepts: [
      'Indirect attack on the defender of e5',
      'The preservation of the light-squared Spanish Bishop',
      'Central control with c3 and d4',
      'Deep positional maneuvering on both flanks'
    ],
    explanation: 'First documented in 1490 and named after Spanish priest Ruy López de Segura. The supreme school of chess strategy.',
    difficulty: 'Advanced',
    tags: ['Classical', 'Mastery', 'Deep Strategy', 'World Championship'],
    verificationStatus: 'verified'
  },
  {
    id: 'italian-game',
    name: 'Italian Game',
    eco: 'C50-C59',
    family: 'Open Game (1.e4 e5)',
    startingFen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    mainline: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'],
    variations: [
      {
        id: 'giuoco-piano',
        name: 'Giuoco Piano (Mainline)',
        eco: 'C50',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3'],
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQK2R b KQkq - 0 5',
        description: 'The "Quiet Game", aiming for harmonious piece coordination and classical central control.',
        difficulty: 'Beginner'
      },
      {
        id: 'evans-gambit',
        name: 'Evans Gambit (4.b4)',
        eco: 'C51',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3', 'Ba5', 'd4'],
        fen: 'r1bqk1nr/pppp1ppp/2n5/b3p3/2BPP3/2P2N2/P4PPP/RNBQK2R b KQkq d3 0 6',
        description: 'A romantic sacrifice of the b-pawn to seize total initiative in the center and open lines toward f7.',
        tacticalIdeas: ['Decoy sacrifice on b4', 'Exploitation of uncastled king', 'Dominant d4-e4 central pawn wedge'],
        difficulty: 'Intermediate'
      },
      {
        id: 'two-knights',
        name: 'Two Knights Defense (3...Nf6)',
        eco: 'C55',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5'],
        fen: 'r1bqkb1r/ppp2ppp/5n2/n2Pp1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 1 6',
        description: 'Black attacks e4 immediately. If White plays 4.Ng5, Black responds with the energetic pawn sacrifice 4...d5.',
        tacticalIdeas: ['The Fried Liver Attack with Nxf7', 'Trapping the bishop with ...Na5', 'Rapid lead in piece development'],
        difficulty: 'Intermediate'
      }
    ],
    concepts: [
      'Rapid kingside development and early castling',
      'Direct pressure on the f7 vulnerability',
      'Fight for the d4 central break',
      'Harmony between minor pieces without early queen exposure'
    ],
    explanation: 'One of the oldest recorded chess openings. White develops the bishop to c4, taking aim at Black’s softest square, f7, before Black has castled.',
    difficulty: 'Beginner',
    tags: ['Classical', 'Tactical', '1.e4', 'Open Game', 'Romantic'],
    verificationStatus: 'verified'
  },
  {
    id: 'queens-gambit',
    name: "Queen's Gambit",
    eco: 'D06-D69',
    family: 'Closed Game (1.d4 d5)',
    startingFen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2',
    mainline: ['d4', 'd5', 'c4'],
    variations: [
      {
        id: 'qgd',
        name: "Queen's Gambit Declined (QGD)",
        eco: 'D30',
        moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O'],
        fen: 'rnbq1rk1/ppp1bppp/4pn2/3p2B1/2PP4/2N1P3/PP3PPP/R2QKBNR w KQ - 1 6',
        description: 'Black solidly protects the central d5 outpost with the e6 pawn.',
        difficulty: 'Intermediate'
      },
      {
        id: 'qga',
        name: "Queen's Gambit Accepted (QGA)",
        eco: 'D20',
        moves: ['d4', 'd5', 'c4', 'dxc4', 'Nf3', 'Nf6', 'e3', 'e6', 'Bxc4'],
        fen: 'rnbqkb1r/ppp2ppp/4pn2/8/2BP4/4PN2/PP3PPP/RNBQK2R b KQkq - 0 5',
        description: 'Black accepts the wing pawn sacrifice but concedes central space to White.',
        difficulty: 'Intermediate'
      }
    ],
    concepts: [
      'Offering a flank pawn (c4) to dominate the two center files (d and e)',
      'Rapid development and queen-side space advantage',
      'The fight over the c-file and central control'
    ],
    explanation: 'One of White’s most prestigious and enduring openings. By offering c4, White challenges Black’s center immediately.',
    difficulty: 'Intermediate',
    tags: ['1.d4', 'Classical', 'World Championship', 'Positional'],
    verificationStatus: 'verified'
  },
  {
    id: 'london-system',
    name: 'London System',
    eco: 'D02',
    family: 'Queen Pawn Game (1.d4 d5)',
    startingFen: 'rnbqkbnr/ppp1pppp/8/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR b KQkq - 1 2',
    mainline: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'c5', 'c3'],
    variations: [
      {
        id: 'london-pyramid',
        name: 'Classical Pyramid Setup',
        eco: 'D02',
        moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nf3', 'c5', 'c3', 'Nc6', 'Nbd2'],
        fen: 'r1bqkb1r/pp3ppp/2n1pn2/2pp4/3P1B2/2P1PN2/PP1N1PPP/R2QKB1R b KQkq - 3 6',
        description: 'White locks in the unbreakable pawn triangle (c3-d4-e3) with the dark bishop outside the chain.',
        difficulty: 'Beginner'
      }
    ],
    concepts: [
      'Universal setup playable against almost any Black setup',
      'The dark-squared bishop develops to f4 before e3 is played',
      'Harmonious piece placement and king safety'
    ],
    explanation: 'A modern favorite for club players and grandmasters alike for its reliability, structural safety, and potent attacking plans.',
    difficulty: 'Beginner',
    tags: ['System', 'Universal', 'Solid', 'Easy-to-learn'],
    verificationStatus: 'verified'
  },
  {
    id: 'kings-indian-defense',
    name: "King's Indian Defence",
    eco: 'E60-E99',
    family: 'Indian Defences (1.d4 Nf6)',
    startingFen: 'rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 2',
    mainline: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6'],
    variations: [
      {
        id: 'kid-classical',
        name: 'Classical Variation',
        eco: 'E90',
        moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6', 'd5', 'Ne7'],
        fen: 'r1bq1rk1/ppp1npbp/3p1np1/3Pp3/2P1P3/2N2N2/PP2BPPP/R1BQ1RK1 w - - 3 9',
        description: 'The ultimate clash: White attacks on the queenside while Black throws everything at White’s king.',
        difficulty: 'Advanced'
      }
    ],
    concepts: [
      'Hypermodern philosophy: Black invites White to occupy the center to counter-attack it',
      'Fierce kingside pawn storms with ...f5',
      'Closed pawn structures leading to dramatic mating attacks'
    ],
    explanation: 'The fiery weapon of Garry Kasparov and Bobby Fischer. Black allows White massive central real estate, then launches a devastating kingside offensive.',
    difficulty: 'Advanced',
    tags: ['Hypermodern', 'Fierce Attack', 'Asymmetric', 'Sharp'],
    verificationStatus: 'verified'
  }
];
