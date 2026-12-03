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
