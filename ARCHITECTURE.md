# ARCHITECTURE.md — The Chess Atlas Architectural Specification

## 1. Architectural Overview

The Chess Atlas combines Phaser 3 interactive board rendering with modular TypeScript chess services, a modern locally hosted Stockfish 19 Lite WebAssembly engine, a procedural Web Audio Manager, and an isolated multi-session architecture built in React 18, Vite, and Tailwind CSS.

```
+-----------------------------------------------------------------------------------+
|                                     REACT ROOT                                    |
|  Header (Progression & Audio) | Sidebar (Dashboard, Sparring, Endgame, Rep, ...)  |
+-----------------------------------------┬-----------------------------------------+
                                          ▼
  +-----------------------------------+   +----------------------------------------+
  |       PHASER GAME CONTAINER       |   |       FEATURE REALMS & SERVICES        |
  |  +-----------------------------+  |   |  - SparringService (AI Opponent)       |
  |  |       ChessboardScene       |  |   |  - EndgameValidator & ProgressService  |
  |  |  - Tweened Piece Animation  |  |   |  - RepertoireService + Storage/PGN     |
  |  |  - Drag & Click-to-Move     |  |   |  - OpeningExplorerView                 |
  |  |  - BoardOverlayManager      |  |   |  - TacticsView & LessonView            |
  |  +--------------┬--------------+  |   |  - EngineAnalysisPanel (MultiPV)       |
  +-----------------|-----------------+   +--------------------┬-------------------+
                    │                                          │
                    ▼                                          ▼
  +-----------------------------------+   +----------------------------------------+
  |       CHESS SESSION MANAGER       |   |         STOCKFISH 19 WASM SERVICE      |
  |  - 'sparring' (vs AI Opponent)    |   |  - stockfish-19-lite-single.js/wasm    |
  |  - 'endgame' (Citadel Solver)     |   |  - MultiPV (1..3) + UCI_LimitStrength  |
  |  - 'repertoire-training'          |   |  - UCI_Elo (1320-3190) & Skill Level   |
  |  - 'opening' | 'tactics'          |   |  - isready/readyok Generation Sync     |
  |  - 'lesson'  | 'sandbox'          |   |  - Shared Analysis vs Dedicated Bot    |
  +-----------------------------------+   +----------------------------------------+
```

---

## 2. Stockfish 19 Engine Architecture (Module A)

- **Distribution**: Upgraded from `stockfish.js@10.0.2` to official `stockfish@19.0.1` Lite Single-Threaded WebAssembly (`public/engine/stockfish-19-lite-single.js` and `public/engine/stockfish-19-lite-single.wasm`, embedded NNUE `nn-61e7af4bb97d.nnue`, ~1.87 MB total).
- **Licensing & Origin**: Distributed under **GNU GPLv3** (`public/engine/LICENSE.txt` and `public/engine/NOTICE.md`, upstream `https://github.com/nmrugg/stockfish.js`).
- **Why Single-Threaded Lite**: Operates on standard static hosts inside a dedicated `Worker` without requiring `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` headers (`SharedArrayBuffer`).
- **Runtime Option Discovery & Sync Barrier**:
  - Parses `id name` and `option name` lines during the `uci` handshake to discover exact engine limits (`UCI_LimitStrength`, `UCI_Elo` [1320–3190], `Skill Level` [0–20], `MultiPV`).
  - Uses an `isready` / `readyok` synchronization barrier whenever interrupting an active search alongside monotonic `generationId` checks so delayed `bestmove` packets from cancelled positions can never apply to newer positions.
  - Supports **MultiPV** parsing (`UCIParser.formatAnalysis`), maintaining rank-1 evaluation cleanly alongside up to 3 candidate variations (`candidateLines`).

---

## 3. AI Sparring Session & Opponent Lifecycle (Module B)

- **Isolated Engine & Session**: `SparringService` (`src/services/SparringService.ts`) instantiates its own dedicated `StockfishService` instance separate from the UI `stockfishService` analysis singleton, bound to the isolated `'sparring'` session in `ChessSessionManager`.
- **Lifecycle**:
  1. `startGame(settings)` resets `'sparring'`, sets orientation and `interactiveColor` (`w` or `b`), and triggers Stockfish immediately if the player chooses Black.
  2. When the player makes a legal move via drag-and-drop or click-to-move, `ChessboardScene` rejects opponent-color drags via `canInteractWithPiece()`, and `SparringService` locks board interaction (`phase = 'engine-thinking'`) while Stockfish calculates.
  3. Incoming `bestmove` responses are verified against `activeMatchId`, active phase `'engine-thinking'`, exact expected FEN, and legal `chess.js` execution (`makeMove`).
  4. `ChessboardScene` tweens piece transitions smoothly (`140ms`) and unlocks player interaction on turn return.
- **Difficulty Calibration**: Six presets (`Beginner — Cadet`, `Easy — Apprentice`, `Intermediate — Strategist`, `Advanced — Challenger`, `Expert — Master`, `Maximum — Grandmaster`). Displayed ratings are explicitly marked approximate; tiers ≥1320 leverage `UCI_LimitStrength` + `UCI_Elo` while lower tiers use `Skill Level` and depth/movetime caps.
- **Turn-Coordinated Undo & Game Over**: Practice-mode Undo cancels active searches and rewinds both AI and player half-moves back to the player's turn. Completion detects checkmate winner accurately (`chessState.turn` holds the mated side), stalemate, repetition, insufficient material, 50-move rule, and resignation, persisting match history in `localStorage`.

---

## 4. Endgame Citadel Validation Architecture (Module C)

- **Position-Indexed Branching Engine**: `EndgameValidator` (`src/services/EndgameValidator.ts`) operates over verified node graphs (`EndgameLessonNode`), supporting multiple acceptable player continuations (`acceptableMoves`), branch-specific opponent replies, and dynamic objective verification (`checkObjectiveSatisfied()` for `deliver-checkmate`, `promote-pawn`, `reach-key-square`, `build-bridge`, `hold-draw`).
- **5-Level Progressive Hints**: Levels 1 (Strategic Objective) → 2 (Key Squares + board rings) → 3 (Piece & Plan) → 4 (Candidate Move + board arrow) → 5 (Full Continuation).
- **Progress Persistence**: `EndgameProgressService` tracks per-lesson attempts, accuracy, repeated mistakes, hints used, and mastery status (`unstarted`, `practicing`, `mastered`).

---

## 5. Personal Repertoire Builder Services (Module D)

Modular layered design inside `src/services/repertoire/`:
- `RepertoireSchema.ts`: Runtime validation for FENs, move legality via `chess.js`, branches, and JSON import bundles.
- `RepertoireStorage.ts`: Versioned `localStorage` persistence (`chess_atlas_repertoires_v2`) with automatic v1 migration.
- `RepertoireRepository.ts`: `IRepertoireRepository` interface + `LocalRepertoireRepository`, isolating storage so future backend sync can be swapped seamlessly.
- `RepertoireImportExport.ts`: Multi-game PGN import/export preserving headers, `{comments}`, and `(...)` RAV variation branches, alongside schema-validated JSON import/export.
- `SpacedRepetitionService.ts`: Transparent SM-2-inspired recall scheduler separated from CRUD persistence.
- **Session Isolation**: Interactive recall training executes on `'repertoire-training'` in `ChessSessionManager`, never mutating source repertoire lines.

---

## 6. Visual Board Intelligence & Overlay Manager (Module E)

- **Decoupled Overlay Layer**: `BoardOverlayManager` (`src/game/overlays/BoardOverlayManager.ts`) manages a dedicated Phaser depth-50 graphics & label layer inside `ChessboardScene`, driven reactively by `BoardOverlayService`.
- **Attack Maps vs Legal Moves**: `computeAttackMap` (`src/utils/chessAttackMap.ts`) calculates geometric ray/knight/pawn/king control separately from `chess.moves({ verbose: true })` legal destinations, explicitly identifying pinned pieces (`pinnedSquares`) and check evasions.
- **Coordinate Sync**: Every board flip (`setOrientation`) or canvas resize recomputes square geometry and invokes `overlayManager.setLayout()` and `redraw()`, preventing duplicate or misaligned graphics across consecutive positions.

---

## 7. Phase 4 Learning Architecture & Dynamic Code Splitting

### A. Game Import & Persistence Pipeline (`src/services/analysis/`)
- **`PgnParser.ts`**: Splits single or multi-game PGN batches (Chess.com, Lichess, standard PGNs), extracts full headers (`Event`, `Site`, `Date`, `Round`, `White`, `Black`, `WhiteElo`, `BlackElo`, `Result`, `TimeControl`, `ECO`, `Opening`, `FEN`, `SetUp`), validates every move via `chess.js`, preserves `{...}` comments, NAGs, and `(...)` variation branches, and produces per-game validation diagnostics without silently discarding unsupported tags.
- **`GameImportService.ts`**: Generates batch validation previews prior to saving and supports one-click post-sparring match import.
- **`GameRepository.ts`**: `IGameRepository` abstraction over versioned `localStorage` schemas (`chess_atlas_games_v1` and `chess_atlas_game_analyses_v1`), keeping original imported PGNs strictly separated from derived Stockfish analysis and draft puzzle annotations for cloud-sync compatibility.

### B. Automated Engine Analysis Pipeline & Evaluation Model
- **`AnalysisJobService.ts`**: Instantiates **one** dedicated `StockfishService` worker adapter per analysis job (avoiding per-position worker instantiation), queues game positions sequentially with progress tracking, retries transient worker errors once, caches evaluations by `fen::mode`, and protects against stale results via unique `jobId` + `generationId` checks.
- **Search Budget Modes**: `Quick` (depth 8 / 250ms), `Standard` (depth 12 / 650ms, MultiPV 3), and `Deep` (depth 16 / 1400ms, MultiPV 3).
- **Evaluation & Classification (`MoveClassifier.ts`)**: Preserves White-relative UCI evaluation scores inside `UCIParser` and `PlyEvaluation`, then converts evaluations to mover-relative scores before computing loss heuristics (`best`, `excellent`, `good`, `inaccuracy`, `mistake`, `blunder`, `forced`). Mate-score swings are tracked distinctly (`isMateSwing`) rather than disguised as ordinary centipawn differences.
- **Mistake-to-Lesson Extraction (`MistakeAnalyzer.ts`)**: Verifies board geometry via `chess.js` before attaching concept labels (`Fork`, `Hanging Piece`, `Back-Rank Weakness`, `Discovered Attack`, `Weak King`, `Missed Checkmate`, etc.) and validates candidate continuations into `verified-draft` training puzzles (`SuggestedPuzzle`).

### C. Curated Phase 4 Learning Realms & Session Isolation
- **Strategy Chamber** (`'strategy'` session): Structured curriculum spanning all 6 strategic categories with `BoardOverlayService` annotations, candidate plan comparison/demos, and move exercises.
- **Checkmate Vault** (`'checkmate'` session): Verified mating patterns & defensive counterattack drills validated end-to-end against `chess.isCheckmate()`.
- **Grandmaster Archives** (`'grandmaster'` session): Non-destructive historical replay preserving public-domain game scores separately from original Chess Atlas commentary and optional live Stockfish evaluation.

### D. Application Performance & Code Splitting
- All 10 heavy learning realms in `src/App.tsx` load lazily via `React.lazy` and `Suspense`, keeping the initial `DashboardView` shell independent of realm catalogs and board runtime.
- `PhaserGameContainer.tsx` dynamically imports both `phaser` and `src/game/config.ts` on mount with async cancellation guards (`cancelled` ref) to prevent duplicate `Phaser.Game` instances across fast route switches.

---

## 8. Phase 5 Ecosystem Architecture (Skill Radar, Cloud Sync, PWA & E2E)

### A. Unified Player Skill Intelligence (`src/services/skills/`)
- **`SkillMetricsService.ts`**: Computes explainable 0–100 educational mastery across all 7 domains (`Openings`, `Tactics`, `Endgames`, `Strategy`, `Checkmates`, `Sparring`, `Game Analysis`) directly from `AcademyProgressService`, `EndgameProgressService`, `StrategyProgressService`, `CheckmateProgressService`, `RepertoireService`, `SparringService`, and `GameRepository`. Applies sample stabilization (`confidence`: `insufficient` | `low` | `moderate` | `high`) so single lucky solves never report high confidence.
- **`RecommendationService.ts`**: Derives prioritized, data-backed training recommendations directly from recurring game-analysis `MistakeConcept` tags, overdue spaced-repetition lines, struggling endgame lessons, and evidenced weak domains.

### B. Optional Local-First Cloud Synchronisation (`src/services/cloud/`)
- **`SupabaseClient.ts` & `AuthService.ts`**: Dynamically imports `@supabase/supabase-js` strictly when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` exist; disables auth cleanly in local-only mode without bundling keys or breaking local persistence.
- **`SyncQueue.ts` & `CloudSyncService.ts`**: Enqueues mutations idempotently (`${entityType}:${entityId}`) in `localStorage` (`chess_atlas_sync_queue_v1`) strictly after explicit user opt-in (`cloudSyncOptIn`), syncing upon manual trigger or browser `online` restoration.
- **`SyncConflictResolver.ts`**: Detects concurrent local and remote modifications beyond `lastSyncedAt` and preserves both versions (`keep-local` | `keep-remote` | `keep-both`) via user decision.
- **SQL & RLS (`supabase/migrations/20261204_phase5_cloud_sync.sql`)**: Defines `profiles`, `user_settings`, `games`, `game_analyses`, `repertoires`, `repertoire_lines`, `learning_progress`, and `achievements` protected by `auth.uid() = user_id` Row-Level Security policies.

### C. Progressive Web App & Separated Caching (`public/sw.js`, `src/services/pwa/PwaService.ts`)
- **Three-Tier Cache Separation**: `chess-atlas-shell-v1` (HTML entry & manifest/icons), `chess-atlas-content-v1` (route JS/CSS learning chunks via `/offline-assets.json`), and `chess-atlas-engine-v1` (opt-in/on-demand Stockfish 19 WASM binary). Auth/Supabase API traffic bypasses the cache.
- **Safe Update Lifecycle**: Initial installs activate cleanly; later updates wait for explicit user install and block automatic reload while an active sparring match or batch game analysis is running.

### D. Browser E2E Strategy (`playwright.config.ts`, `e2e/*.spec.ts`)
- Runs Chromium against the production `npm run preview` server on `127.0.0.1:4173`, verifying real Stockfish 19 JS/WASM network requests and UCI handshakes, real AI Sparring as White and Black, PGN game review + evaluation graph, canvas click/drag/capture/illegal snap-back/flip, Pawn Promotion Q/R/B/N modal choices, Review Centre drills, theme persistence, PNG PWA icons, lazy Phaser single-canvas cleanup, and real offline Service Worker mode.

---

## 9. Phase 6 Mastery Architecture (Adaptive Review, Daily Missions, Realtime Sync & Customisation)

### A. Unified Adaptive Spaced Repetition (`src/services/review/LearningReviewService.ts`)
- Consolidates SM-2-inspired educational memory spacing across six curriculum categories (`opening`, `tactic`, `endgame`, `strategy`, `checkmate`, `repertoire`) under `chess_atlas_learning_reviews_v1`.
- Models outcome transitions deterministically (`correct-independent`, `correct-hinted`, `partial`, `incorrect`, `abandoned`) so assisted/partial solves advance conservatively, failures reset to `learning` (`lapseIntervalDays = 1`), and skipped/abandoned items remain due without inflating mastery.
- Exposed through the lazy-loaded **Review Centre** (`src/components/review/ReviewCentreView.tsx`) bound to an isolated `'review'` session in `ChessSessionManager`, feeding accuracy & due counts into `SkillMetricsService`.

### B. Daily Study Missions, DST-Safe Streaks & Idempotent XP (`src/services/missions/`)
- **`StudyStreakService.ts`**: Formats calendar dates in the user's local timezone via `Intl.DateTimeFormat('en-CA')` and computes whole-day diffs using UTC midnights (immune to DST 23h/25h transitions). Increments streaks strictly upon genuine learning completions (`review`, `lesson`, `analysis`, `sparring`, `repertoire`), never upon app open.
- **`DailyStudyPlannerService.ts`**: Supports `Quick` (2 missions), `Standard` (3 missions), and `Deep Study` (4 missions) workload modes prioritizing overdue reviews, extracted game mistakes, weak evidenced skill domains, and conceptual mastery. Tracks claimed mission/activity keys in an idempotent XP ledger wired to `Header.tsx`.

### C. Supabase Realtime Synchronisation & Staging CI (`src/services/cloud/RealtimeSyncManager.ts`)
- Establishes user-scoped (`user_id=eq.${userId}`) `postgres_changes` subscriptions over `games`, `game_analyses`, `repertoires`, `repertoire_lines`, `learning_progress`, `user_settings`, and `achievements` ONLY when cloud sync is configured, opted in, and authenticated.
- Suppresses echoed local writes, routes concurrent local+remote modifications through `SyncConflictResolver`, triggers catch-up sync upon reconnect transitions, and tears down channels cleanly on sign-out/opt-out.
- Defined SQL Realtime publication & constraint alignment migration in `supabase/migrations/20261204_phase6_realtime_and_mastery.sql`, gated staging integration test in `src/services/cloud/SupabaseStaging.integration.test.ts`, and scheduled GitHub Actions workflow `.github/workflows/supabase-staging-checks.yml`.

### D. Visual Customisation & Raster PWA Package (`src/services/theme/ThemeService.ts`, `public/icons/`)
- Supports 6 curated board themes (`atlas-obsidian`, `royal-walnut`, `ivory-marble`, `emerald-academy`, `midnight-blue`, `tournament-classic`) with calibrated `BoardOverlayManager` contrast palettes and 4 cohesive inline SVG piece sets (`atlas-classic`, `tournament-staunton`, `royal-gold`, `minimal-ivory`) registered in `PreloadScene` and rendered live in `ChessboardScene` & Pawn Promotion modals.
- Generates PNG PWA assets (`public/icons/favicon-32.png`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`) linked cleanly in `public/manifest.webmanifest` and `index.html`.
