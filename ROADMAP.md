# ROADMAP.md — The Chess Atlas Evolution Strategy

## Phase 1: Foundation & Interactive Core (Completed)
- [x] Set up React 18, TypeScript, Vite, Tailwind CSS.
- [x] Integrate Phaser 3 game framework with responsive container mount.
- [x] Design dark, cinematic visual theme (charcoal, obsidian, gold accents, warm ivory).
- [x] Implement Shared `ChessController` backed by `chess.js`.
- [x] Implement modular Phaser scenes (`BootScene`, `PreloadScene`, `ChessboardScene`, `AcademyScene`).
- [x] Visual chessboard rendering with legal moves, captures, check indicators, and coordinates.
- [x] Build Sanctum Dashboard with progression banner, learning worlds, daily challenges, and chronicles.
- [x] Build Opening Kingdom variation explorer with verified repertoires.
- [x] Build Tactical Arena and Endgame Citadel module interfaces.
- [x] Build interactive Italian Game step-by-step playable lesson with automated bot opponent responses.
- [x] Comprehensive documentation suite (`CHESS.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `CONTENT_GUIDELINES.md`).

---

## Phase 2: Chess Intelligence, Opening Variation Explorer & Interactive Training (Current - Completed)
- [x] Self-hosted Stockfish WebAssembly/JS Web Worker integration with UCI protocol.
- [x] Robust UCI parser with White-relative evaluation normalization and PV-to-SAN conversion.
- [x] Visual Engine Analysis panel with dynamic evaluation bar, win probability, depth control, and candidate lines.
- [x] Stale analysis cancellation and generation ID tracking.
- [x] Multi-session chess state architecture (`ChessSessionManager`) isolating Openings, Tactics, Lessons, and Sandbox.
- [x] Interactive Opening Variation Explorer with clickable move trees, breadcrumbs, and deep move annotations.
- [x] Expanded opening systems: Sicilian Defence (4 lines), French Defence (4 lines), Caro-Kann Defence (3 lines), Ruy Lopez (3 lines).
- [x] Interactive Tactical Arena puzzle solver on the board with multi-move validation, opponent responses, and celebration.
- [x] 3-layer progressive hint system (Motif ➔ Target Square ➔ Candidate Move ➔ Reveal).
- [x] 5 verified tactical puzzles covering Fork, Pin, Skewer, Discovered Attack, and Back-Rank Mate.
- [x] Phaser chessboard Drag-and-Drop piece movement with snap-back on illegal moves.
- [x] Interactive Pawn Promotion Modal (Queen, Rook, Bishop, Knight).
- [x] Dynamic Board Orientation (White vs Black perspective with coordinated coordinate flips).
- [x] Procedural Web Audio API sound synthesizer (select, move, capture, check, castle, illegal, success, failure) with mute toggle.
- [x] Automated test suite with 49 verified unit tests (`npm test`).

---

## Phase 3: Engine Sparring, Endgame Citadel Solver & Repertoire Trainer (Next Phase)
- [ ] AI sparring bot with selectable Elo tiers (800 Cadet to 2500+ Grandmaster).
- [ ] Interactive Endgame Citadel solver with theoretical technique validation (Opposition, Lucena, Philidor).
- [ ] Personal Repertoire Builder: save customized opening lines and train against computer lines.
- [ ] Interactive Board Arrows & Threat Highlighting drawn via Phaser graphics.
- [ ] Game PGN import & automated blunder detection report.

---

## Phase 4: Strategy Chamber, Checkmate Vault & GM Archives
- [ ] Launch the Strategy Chamber (pawn structure visualizer, outpost highlighting, colored board overlays).
- [ ] Launch the Checkmate Vault (30+ iconic mating patterns with guided exercises).
- [ ] Launch the Grandmaster Archives (playable immortal games with interactive master commentary).

---

## Phase 5: Backend, Progression & Persistence
- [ ] Supabase integration (authentication, cloud save, database).
- [ ] User profile, skill radar chart (Tactics, Openings, Endgames, Strategy, Calculation).
- [ ] Achievement runes, unlockable piece sets and board themes.
- [ ] PWA support for desktop and mobile tablet offline play.
