# ROADMAP.md — The Chess Atlas Evolution Strategy

## Phase 1: Foundation & Interactive Core (Current - Completed)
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

## Phase 2: Tactical Engine & Content Expansion
- [ ] Expand the Opening Kingdom with interactive move branching trees for Sicilian, French, Caro-Kann, Ruy Lopez, Queen's Gambit, London System, and King's Indian.
- [ ] Interactive Tactical Arena puzzle solver with move-by-move validation and timer.
- [ ] Interactive Endgame Citadel sparring engine with technique verification.
- [ ] Audio system: Board piece sound effects (move, capture, check, castle, victory fanfare) and ambient dark academy soundscapes.
- [ ] Drag-and-drop piece movement in Phaser scene (alongside click-to-move).

---

## Phase 3: Stockfish Engine Integration & Analysis
- [ ] Stockfish Web Worker integration using UCI protocol.
- [ ] Dynamic evaluation bar (centipawn advantage / mate in N).
- [ ] Best move suggestion arrows and threat visualization drawn directly onto the Phaser board.
- [ ] AI sparring bot with adjustable Elo levels (from 800 up to 2800+).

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
