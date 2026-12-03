# ROADMAP.md — The Chess Atlas Evolution Strategy

## Phase 1: Foundation & Interactive Core (Completed)
- [x] Set up React 18, TypeScript, Vite, Tailwind CSS, and Phaser 3 container mount.
- [x] Dark luxury academy UI theme with Sanctum Dashboard and core learning views.
- [x] Shared `ChessController` backed by `chess.js` + interactive Italian Game lesson.

---

## Phase 2: Chess Intelligence, Opening Explorer & Interactive Training (Completed)
- [x] Dedicated Web Worker Stockfish integration, `UCIParser`, and live evaluation panel.
- [x] Multi-session isolation (`ChessSessionManager`) for Openings, Tactics, Lessons, Sandbox.
- [x] Opening Kingdom variation trees (Sicilian, French, Caro-Kann, Ruy Lopez, etc.) with move annotations.
- [x] Tactical Arena interactive multi-move solver with progressive 3-layer hints.
- [x] Phaser drag-and-drop, click-to-move, Pawn Promotion modal, Board orientation, and Web Audio synthesis.

---

## Phase 3: Engine Modernisation, AI Sparring, Endgame Mastery, Personal Repertoire & Board Intelligence (Completed)
- [x] **Module A — Stockfish Engine Modernisation**: Migrated from Stockfish 10.0.2 to locally hosted **Stockfish 19.0.1 Lite Single-Threaded WASM** (`nn-61e7af4bb97d.nnue`), runtime UCI option discovery, MultiPV parsing, `isready` cancellation barrier, GPLv3 license & attribution notices.
- [x] **Module B — AI Sparring Arena**: Full playable White/Black/Random games against dedicated Stockfish 19 instance across 6 calibrated presets (`Beginner — Cadet` to `Maximum — Grandmaster`), practice-mode turn-coordinated Undo, Hint, Restart, Resign, PGN export, and post-game Engine Analysis.
- [x] **Module C — Endgame Citadel Interactive Solver**: 8 engine-verified playable lessons across King & Pawn (Direct Opposition, Key Squares, Rule of the Square, Distant Opposition), Rook Endgames (Lucena Bridge, Philidor Defense), and Checkmate Training (K+Q vs K, K+R vs K) with branching validation, 5-level progressive hints, visual guides, and persistent accuracy/mastery tracking.
- [x] **Module D — Personal Repertoire Builder**: Layered Repository/Storage/Schema/ImportExport architecture supporting White & Black repertoires, custom lines & variation branches, Opening Kingdom variation import, PGN & validated JSON import/export, SM-2-inspired spaced repetition (`SpacedRepetitionService`), and isolated Phaser board recall training (`repertoire-training`).
- [x] **Module E — Visual Board Intelligence**: `BoardOverlayManager` integrated with `ChessboardScene` & `BoardOverlayService`, rendering Best Move + Candidate MultiPV arrows, Last Move & Variation arrows, Attack Map overlays (distinguished cleanly from legal moves under pins/checks), Strategic Annotations, and orientation/resize coordinate alignment.

---

## Phase 4: Personal Game Analysis, Strategy Chamber, Checkmate Vault, GM Archives & Performance (Completed)
- [x] **Game PGN Import & Automated Engine Pipeline**: Single/multi-game Chess.com & Lichess PGN parser preserving headers, comments, variations, and custom FENs; queued single-worker Stockfish 19 game reviewer (`Quick`, `Standard`, `Deep`); perspective-consistent eval loss & mate-swing classification; interactive SVG evaluation graph; critical moments & verified mistake-to-lesson puzzle drafts.
- [x] **Strategy Chamber**: 8 visual positional lessons spanning all 6 curriculum pillars (`Pawn Structures`, `Weak & Strong Squares`, `Files & Diagonals`, `Piece Activity`, `Positional Plans`, `Positional Evaluation`) with `BoardOverlayService` markers, candidate plan demos, and interactive exercises.
- [x] **Checkmate Vault**: 10 verified pattern & defence challenges (Back-Rank, Ladder, Smothered, Anastasia's, Arabian, Boden's, Epaulette, Hook, Double-Check Sacrifice, Counterattack Defence) with recognition quiz, 3-tier hints, and Chess.js checkmate verification.
- [x] **Grandmaster Archives**: 6 curated historical public-domain masterpieces (Morphy, Anderssen Immortal & Evergreen, Rubinstein Immortal, Botvinnik-Capablanca, Byrne-Fischer) with non-destructive replay, "Predict Next Move" mode, live Stockfish toggle, and explicit provenance/licence attribution.
- [x] **Performance Optimisation**: Route-level `React.lazy` splitting + dynamic on-demand `Phaser` loading reducing initial JS bundle from `1,949.36 kB` (`470.94 kB` gzip) down to `334.46 kB` (`101.34 kB` gzip).

---

## Phase 5: Cloud Persistence, Profiles & Offline PWA
- [ ] Optional cloud backend synchronization behind `IRepertoireRepository` and progression services.
- [ ] Player skill radar analytics across Openings, Tactics, Endgames, Strategy, and Sparring.
- [ ] Custom SVG piece themes, board materials, and offline Service Worker PWA packaging.
