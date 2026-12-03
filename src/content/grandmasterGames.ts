// Grandmaster Archives Curated Games — Phase 4 Module D
// Six historically verified public-domain classical masterpieces.
// Raw game scores carry explicit public-domain provenance; educational commentary is newly
// authored for The Chess Atlas and cleanly separated from original game data.

import { GrandmasterArchiveGame } from '../types/grandmaster';

export const GRANDMASTER_ARCHIVE_GAMES: GrandmasterArchiveGame[] = [
  {
    id: 'gm-morphy-opera-1858',
    title: 'The Paris Opera Game',
    white: 'Paul Morphy',
    black: 'Duke Karl / Count Isouard',
    event: 'Paris Opera Casual',
    date: '1858.??.??',
    result: '1-0',
    opening: "Philidor's Defence",
    eco: 'C41',
    pgn: `[Event "Paris Opera"]
[Site "Paris FRA"]
[Date "1858.??.??"]
[White "Paul Morphy"]
[Black "Duke Karl of Brunswick & Count Isouard"]
[Result "1-0"]
[ECO "C41"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`,
    curatedAnnotations: [
      {
        ply: 5,
        title: 'Rapid Central Development',
        commentary: 'Morphy recaptures cleanly while building an immediate lead in piece development against uncastled Black pieces.',
      },
      {
        ply: 19,
        title: 'The Knight Sacrifice on b5',
        isCriticalPosition: true,
        predictPrompt: 'How did Morphy punish Black’s neglect of development after 9...b5?',
        commentary: '10. Nxb5! rips open lines straight to Black’s uncastled king rather than retreating the bishop meekly.',
      },
      {
        ply: 23,
        title: 'Absolute Pin on d7',
        isCriticalPosition: true,
        commentary: '12. O-O-O puts a rook immediately onto the open d-file, locking down the d7 knight via pin.',
      },
      {
        ply: 25,
        title: 'Exchange Sacrifice to Bring the Last Rook',
        isCriticalPosition: true,
        predictPrompt: 'Every reserve enters! How did Morphy keep up the decisive pin on d7?',
        commentary: '13. Rxd7! trades off a pinned defender and prepares 14. Rd1, bringing White’s final inactive piece into the attack.',
      },
      {
        ply: 31,
        title: 'The Opera House Queen Sacrifice',
        isCriticalPosition: true,
        predictPrompt: 'Find Morphy’s immortal deflection sacrifice!',
        commentary: '16. Qb8+! decoys the d7 knight away from guarding d8, setting up 17. Rd8#.',
      },
    ],
    strategicThemes: ['Lead in Development', 'Pin Exploitation', 'Open d-file Domination'],
    tacticalThemes: ['Piece Sacrifice', 'Deflection', 'Back-Rank Mate'],
    sourceMetadata: {
      pgnSource: 'Historical public-domain tournament/casual record (1858 Paris)',
      scoreLicense: 'Public Domain (chess game moves are uncopyrightable historical facts)',
      commentaryAuthor: 'The Chess Atlas Educational Team',
      commentaryLicense: 'Original Chess Atlas content',
    },
  },

  {
    id: 'gm-anderssen-immortal-1851',
    title: 'The Immortal Game',
    white: 'Adolf Anderssen',
    black: 'Lionel Kieseritzky',
    event: 'London Informal Match',
    date: '1851.06.21',
    result: '1-0',
    opening: "King's Gambit Accepted: Bishop's Gambit",
    eco: 'C33',
    pgn: `[Event "London Casual"]
[Site "London ENG"]
[Date "1851.06.21"]
[White "Adolf Anderssen"]
[Black "Lionel Kieseritzky"]
[Result "1-0"]
[ECO "C33"]

1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7# 1-0`,
    curatedAnnotations: [
      {
        ply: 21,
        title: 'Ignoring the Bishop Sacrifice',
        isCriticalPosition: true,
        commentary: 'Anderssen leaves the b5 bishop en prise to seize total central and kingside piece activity.',
      },
      {
        ply: 35,
        title: 'Leaving Both Rooks Untended',
        isCriticalPosition: true,
        predictPrompt: 'How did Anderssen calmly continue the attack despite Black’s threats against a1 and g1?',
        commentary: '18. Bd6! cuts Black’s communication and prepares the mating net against d8/e7.',
      },
      {
        ply: 43,
        title: 'Decisive Queen Sacrifice',
        isCriticalPosition: true,
        predictPrompt: 'Black’s king is hemmed in at d8—find the crowning move!',
        commentary: '22. Qf6+! removes the defender of e7, finishing with 23. Be7# despite being down two rooks and a queen.',
      },
    ],
    strategicThemes: ['Piece Activity Over Material', 'Central Initiative'],
    tacticalThemes: ['Double Rook Sacrifice', 'Queen Sacrifice', 'Minor Piece Mating Net'],
    sourceMetadata: {
      pgnSource: 'Historical public-domain match record (London 1851)',
      scoreLicense: 'Public Domain (historical chess game score)',
      commentaryAuthor: 'The Chess Atlas Educational Team',
      commentaryLicense: 'Original Chess Atlas content',
    },
  },

  {
    id: 'gm-anderssen-evergreen-1852',
    title: 'The Evergreen Game',
    white: 'Adolf Anderssen',
    black: 'Jean Dufresne',
    event: 'Berlin Friendly Match',
    date: '1852.??.??',
    result: '1-0',
    opening: 'Evans Gambit',
    eco: 'C52',
    pgn: `[Event "Berlin Casual"]
[Site "Berlin GER"]
[Date "1852.??.??"]
[White "Adolf Anderssen"]
[Black "Jean Dufresne"]
[Result "1-0"]
[ECO "C52"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7 11. Ba3 b5 12. Qxb5 Rb8 13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5 16. Bxd3 Qh5 17. Nf6+ gxf6 18. exf6 Rg8 19. Rad1 Qxf3 20. Rxe7+ Nxe7 21. Qxd7+ Kxd7 22. Bf5+ Ke8 23. Bd7+ Kf8 24. Bxe7# 1-0`,
    curatedAnnotations: [
      {
        ply: 33,
        title: 'Shattering Black’s Kingside Shelter',
        isCriticalPosition: true,
        commentary: '17. Nf6+ pries open the g-file and cuts Black’s king from safe coordination.',
      },
      {
        ply: 37,
        title: 'The Subtle Quiet Waiting Pin: Rad1!',
        isCriticalPosition: true,
        predictPrompt: 'White ignores Black’s mate threat on g2! Which quiet developing move seals Black’s fate?',
        commentary: '19. Rad1! anticipates 19...Qxf3 by anchoring the d-file for the immortal double check sequence.',
      },
      {
        ply: 41,
        title: 'Queen Sacrifice to Unleash Double Check',
        isCriticalPosition: true,
        predictPrompt: 'After 20. Rxe7+ Nxe7, find the stunning queen sacrifice!',
        commentary: '21. Qxd7+!! forces the king to walk into 22. Bf5++ double check and 24. Bxe7#.',
      },
    ],
    strategicThemes: ['Gambit Compensation', 'Quiet Developing Prophylaxis'],
    tacticalThemes: ['Absolute Pin', 'Queen Sacrifice', 'Double Check'],
    sourceMetadata: {
      pgnSource: 'Historical public-domain record (Berlin 1852)',
      scoreLicense: 'Public Domain (historical chess game score)',
      commentaryAuthor: 'The Chess Atlas Educational Team',
      commentaryLicense: 'Original Chess Atlas content',
    },
  },

  {
    id: 'gm-rotlewi-rubinstein-1907',
    title: "Rubinstein's Immortal Game",
    white: 'Georg Rotlewi',
    black: 'Akiba Rubinstein',
    event: 'Lodz All-Russian Masters',
    date: '1907.??.??',
    result: '0-1',
    opening: 'Tarrasch Defense',
    eco: 'D32',
    pgn: `[Event "Lodz"]
[Site "Lodz POL"]
[Date "1907.??.??"]
[White "Georg Rotlewi"]
[Black "Akiba Rubinstein"]
[Result "0-1"]
[ECO "D32"]

1. d4 d5 2. Nf3 e6 3. e3 c5 4. c4 Nc6 5. Nc3 Nf6 6. dxc5 Bxc5 7. a3 a6 8. b4 Bd6 9. Bb2 O-O 10. Qd2 Qe7 11. Bd3 dxc4 12. Bxc4 b5 13. Bd3 Rd8 14. Qe2 Bb7 15. O-O Ne5 16. Nxe5 Bxe5 17. f4 Bc7 18. e4 Rac8 19. e5 Bb6+ 20. Kh1 Ng4 21. Be4 Qh4 22. g3 Rxc3 23. gxh4 Rd2 24. Qxd2 Bxe4+ 25. Qg2 Rh3 0-1`,
    curatedAnnotations: [
      {
        ply: 40,
        title: 'Battery & Knight Intrusion',
        commentary: '20...Ng4! ignores White’s attack on the knight because both the g-file and b6-g1 diagonal converge on White’s king.',
      },
      {
        ply: 44,
        title: 'Sacrificing the Queen & Rook Together',
        isCriticalPosition: true,
        predictPrompt: 'White plays 22. g3 hoping to kick Black’s queen. How did Rubinstein break through?!',
        commentary: '22...Rxc3! eliminates the defender of e4 and prepares to sacrifice the queen on h4!',
      },
      {
        ply: 46,
        title: 'The Deflection Blow on d2',
        isCriticalPosition: true,
        predictPrompt: 'White just captured the queen on h4. Find Rubinstein’s famous follow-up!',
        commentary: '23...Rd2!! attacks the White queen and e4 bishop simultaneously, creating an unstoppable mating battery on h2.',
      },
    ],
    strategicThemes: ['Piece Coordination', 'Bishop Pair Diagonal Domination'],
    tacticalThemes: ['Queen Sacrifice', 'Overloading', 'Cross-Pin Mating Net'],
    sourceMetadata: {
      pgnSource: 'Historical public-domain tournament game (Lodz 1907)',
      scoreLicense: 'Public Domain (historical chess game score)',
      commentaryAuthor: 'The Chess Atlas Educational Team',
      commentaryLicense: 'Original Chess Atlas content',
    },
  },

  {
    id: 'gm-botvinnik-capablanca-1938',
    title: 'Botvinnik vs Capablanca — Long-Term Strategy',
    white: 'Mikhail Botvinnik',
    black: 'José Raúl Capablanca',
    event: 'AVRO Tournament',
    date: '1938.11.22',
    result: '1-0',
    opening: 'Nimzo-Indian Defence',
    eco: 'E40',
    pgn: `[Event "AVRO"]
[Site "Rotterdam NED"]
[Date "1938.11.22"]
[White "Mikhail Botvinnik"]
[Black "Jose Raul Capablanca"]
[Result "1-0"]
[ECO "E40"]

1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 d5 5. a3 Bxc3+ 6. bxc3 c5 7. cxd5 exd5 8. Bd3 O-O 9. Ne2 b6 10. O-O Ba6 11. Bxa6 Nxa6 12. Bb2 Qd7 13. a4 Rfe8 14. Qd3 c4 15. Qc2 Nb8 16. Rae1 Nc6 17. Ng3 Na5 18. f3 Nb3 19. e4 Qxa4 20. e5 Nd7 21. Qf2 g6 22. f4 f5 23. exf6 Nxf6 24. f5 Rxe1 25. Rxe1 Re8 26. Re6 Rxe6 27. fxe6 Kg7 28. Qf4 Qe8 29. Qe5 Qe7 30. Ba3 Qxa3 31. Nh5+ gxh5 32. Qg5+ Kf8 33. Qxf6+ Kg8 34. e7 Qc1+ 35. Kf2 Qc2+ 36. Kg3 Qd3+ 37. Kh4 Qe4+ 38. Kxh5 Qe2+ 39. Kh4 Qe4+ 40. g4 Qe1+ 41. Kh5 1-0`,
    curatedAnnotations: [
      {
        ply: 37,
        title: 'Central Majority Breakthrough: e3-e4',
        isCriticalPosition: true,
        commentary: 'White willingly sacrifices the remote a4 pawn to build an overwhelming central pawn roller (e4-f4-e5).',
      },
      {
        ply: 59,
        title: 'Deflecting the Queen from e7',
        isCriticalPosition: true,
        predictPrompt: 'White wants the e6 pawn to advance to e7! Find Botvinnik’s iconic bishop sacrifice!',
        commentary: '30. Ba3! deflects Black’s queen off the blockade on e7; 30...Qxa3 drops to 31. Nh5+!',
      },
      {
        ply: 61,
        title: 'Knight Clearance for Perpetual Escape Check Prevention',
        isCriticalPosition: true,
        commentary: '31. Nh5+! opens the queen’s path to g5/f6 while Botvinnik had calculated precisely how White’s king escapes all checks up to h5.',
      },
    ],
    strategicThemes: ['Central Pawn Majority vs Wing Pawns', 'Blockade Breaking', 'King Safety Calculation'],
    tacticalThemes: ['Deflection Sacrifice', 'Clearance Sacrifice', 'Passed Pawn Promotion'],
    sourceMetadata: {
      pgnSource: 'Historical public-domain tournament archive (AVRO 1938)',
      scoreLicense: 'Public Domain (historical chess game score)',
      commentaryAuthor: 'The Chess Atlas Educational Team',
      commentaryLicense: 'Original Chess Atlas content',
    },
  },

  {
    id: 'gm-byrne-fischer-1956',
    title: 'The Game of the Century',
    white: 'Donald Byrne',
    black: 'Robert James Fischer',
    event: 'Rosenwald Memorial, New York',
    date: '1956.10.17',
    result: '0-1',
    opening: 'Grünfeld Defence',
    eco: 'D92',
    pgn: `[Event "Third Rosenwald Trophy"]
[Site "New York, NY USA"]
[Date "1956.10.17"]
[White "Donald Byrne"]
[Black "Robert James Fischer"]
[Result "0-1"]
[ECO "D92"]

1. Nf3 Nf6 2. c4 g6 3. Nc3 Bg7 4. d4 O-O 5. Bf4 d5 6. Qb3 dxc4 7. Qxc4 c6 8. e4 Nbd7 9. Rd1 Nb6 10. Qc5 Bg4 11. Bg5 Na4 12. Qa3 Nxc3 13. bxc3 Nxe4 14. Bxe7 Qb6 15. Bc4 Nxc3 16. Bc5 Rfe8+ 17. Kf1 Be6 18. Bxb6 Bxc4+ 19. Kg1 Ne2+ 20. Kf1 Nxd4+ 21. Kg1 Ne2+ 22. Kf1 Nc3+ 23. Kg1 axb6 24. Qb4 Ra4 25. Qxb6 Nxd1 26. h3 Rxa2 27. Kh2 Nxf2 28. Re1 Rxe1 29. Qd8+ Bf8 30. Nxe1 Bd5 31. Nf3 Ne4 32. Qb8 b5 33. h4 h5 34. Ne5 Kg7 35. Kg1 Bc5+ 36. Kf1 Ng3+ 37. Ke1 Bb4+ 38. Kd1 Bb3+ 39. Kc1 Ne2+ 40. Kb1 Nc3+ 41. Kc1 Rc2# 0-1`,
    curatedAnnotations: [
      {
        ply: 22,
        title: 'Refuting Premature Queen Wandering',
        commentary: '11...Na4! hits the b2/c3 complex while White’s king remains uncastled on e1.',
      },
      {
        ply: 34,
        title: '13-Year-Old Fischer’s Immortal Queen Sacrifice',
        isCriticalPosition: true,
        predictPrompt: 'White threatens Black’s rook on e8 and queen on b6. Find Black’s astounding tactical refutation!',
        commentary: '17...Be6!! ignores the queen on b6! After 18. Bxb6 Bxc4+, Black collects a massive windfall via windmill discovered checks!',
      },
      {
        ply: 38,
        title: 'The Knight-Bishop Windmill',
        commentary: 'Black harvests material cleanly before converting Rook + Two Bishops + Pawns against the Queen with surgical precision.',
      },
    ],
    strategicThemes: ['Punishing Uncastled King', 'Queen vs Three Pieces Coordination'],
    tacticalThemes: ['Queen Sacrifice', 'Windmill Discovered Check', 'Corner Mating Net'],
    sourceMetadata: {
      pgnSource: 'Historical public-domain tournament archive (Rosenwald 1956)',
      scoreLicense: 'Public Domain (historical chess game score)',
      commentaryAuthor: 'The Chess Atlas Educational Team',
      commentaryLicense: 'Original Chess Atlas content',
    },
  },
];
