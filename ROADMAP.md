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

## Phase 5: Reliability, Player Skill Intelligence, Cloud Sync & Offline PWA (Completed)
- [x] **Module A — Live Browser E2E Suite (Playwright)**: Dedicated Chromium E2E test suite verifying startup without eager Phaser, single-canvas lifecycle, real Stockfish 19 WASM HTTP 200 & UCI search, AI Sparring as White/Black + Undo/Restart, Game Analysis Lab PGN review & cancellation, Phaser click/drag/capture/illegal snap-back/flip, all realm transitions, and offline PWA mode.
- [x] **Module B — Unified Player Skill Radar**: 7-domain mastery index (`Openings`, `Tactics`, `Endgames`, `Strategy`, `Checkmates`, `Sparring`, `Game Analysis`) with sample confidence levels, trend delta, explainable recommendations, and `AcademyProgressService` tracking.
- [x] **Module C — Optional Cloud Synchronisation**: Opt-in local-first sync queue, Supabase Auth/Client adapter (`VITE_SUPABASE_*`), SQL migrations + strict `auth.uid()` RLS policies across 8 tables, and non-destructive `SyncConflictResolver`.
- [x] **Module D — Offline PWA**: `manifest.webmanifest`, `sw.js` 3-tier cache architecture, streaming opt-in Stockfish WASM offline download, active-game-safe update deferral, and Profile & Settings / Data Control view.

### Deferred Future Enhancements
- Exportable PDF / printable study workbooks and annotated puzzle PDFs.
- Community tournament arenas / friend challenges built cleanly atop opt-in Supabase accounts.

---

## Phase 6: The Mastery Experience — Adaptive Learning, Realtime Sync & Customisation (Completed)
- [x] **Module A — Unified Adaptive Spaced Repetition & Review Centre**: Unified `LearningReviewService` (SM-2-inspired configurable scheduler across Openings, Tactics, Endgames, Strategy, Checkmates, and Personal Repertoire), distinct outcome tracking (`correct-independent`, `correct-hinted`, `partial`, `incorrect`, `abandoned`), `SkillMetricsService` telemetry integration, and interactive `ReviewCentreView` bound to isolated `'review'` Phaser session.
- [x] **Module B — Daily Missions, DST-Safe Streaks & Real XP Header**: Adaptive `DailyStudyPlannerService` (`Quick`, `Standard`, `Deep Study` modes), idempotent XP progression bar/rank titles wired into `Header.tsx`, and DST-safe local-timezone `StudyStreakService` gated strictly to genuine learning events.
- [x] **Module C — Supabase Realtime & Staging Checks**: `RealtimeSyncManager` subscribing user-scoped (`user_id=eq.${userId}`) `postgres_changes` across all synced tables with echo suppression, conflict routing, reconnect catch-up, Phase 6 SQL Realtime migration (`supabase/migrations/20261204_phase6_realtime_and_mastery.sql`), and CI workflow `.github/workflows/supabase-staging-checks.yml`.
- [x] **Module D — Chess Visual Customisation**: `ThemeService` with 6 curated board themes, 4 cohesive inline SVG piece sets rendered dynamically in `PreloadScene`, `ChessboardScene`, `BoardOverlayManager`, and Pawn Promotion modals, plus live preview & persistence in Profile & Settings.
- [x] **Module E — Complete PWA Raster Icon Package**: Generated PNG app icons (`192x192`, `512x512`, `512x512` maskable, `32x32` favicon) wired in `manifest.webmanifest` and `index.html`.
- [x] **Module F — Promotion & Interaction Reliability E2E**: Browser E2E verification covering Q/R/B/N promotions in White & Black orientations, promotion cancel recovery, mid-play theme swaps, Review Centre execution, and HTTP 200 PNG icon delivery.
