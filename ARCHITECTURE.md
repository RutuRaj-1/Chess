# ARCHITECTURE.md — The Chess Atlas Architectural Specification

## 1. Architectural Overview

The Chess Atlas integrates high-performance visual game rendering with rich, accessible web UI components. The system combines **React 18**, **Phaser 3**, **Chess.js**, **Stockfish**, and a **Central Shared Chess Controller**.

```
+--------------------------------------------------------------------------+
|                                REACT ROOT                                |
|  +--------------------+  +--------------------------------------------+  |
|  |     Header UI      |  |  Sidebar: Navigation / World Selector      |  |
|  +--------------------+  +--------------------------------------------+  |
|                                                                          |
|  +--------------------------------------------------------------------+  |
|  |                           MAIN VIEW                                |  |
|  |  +-------------------------------+  +---------------------------+  |  |
|  |  |      PHASER CONTAINER         |  |   REACT CONTROL PANELS    |  |  |
|  |  |  +-------------------------+  |  |  - Step Explanations      |  |  |
|  |  |  |       Phaser 3          |  |  |  - Move History (SAN)     |  |  |
|  |  |  |  - BootScene            |  |  |  - Hints & Solution State |  |  |
|  |  |  |  - PreloadScene         |  |  |  - Board Controls (Reset) |  |  |
|  |  |  |  - ChessboardScene      |  |  +---------------------------+  |  |
|  |  |  |  - AcademyScene         |  |                                 |  |
|  |  |  +-------------------------+  |                                 |  |
|  |  +-------------------------------+                                 |  |
|  +--------------------------------------------------------------------+  |
+------------------------------------┬-------------------------------------+
                                     │
                                     ▼
                     +───────────────────────────────+
                     │    SHARED CHESS CONTROLLER    │
                     │  - Authoritative game state   │
                     │  - Event Emitter / Subscribe  │
                     │  - Move validation & history  │
                     +───────────────┬───────────────+
                                     │
                                     ▼
                     +───────────────────────────────+
                     │           CHESS.JS            │
                     │  - Legal move generation      │
                     │  - Check / Checkmate rules    │
                     │  - FEN / PGN serialization    │
                     +───────────────────────────────+
```

---

## 2. Responsibilities Partitioning

### React Responsibilities:
- **Application Routing & Navigation**: Top header, sidebar world navigation, dashboard views, search/filter inputs.
- **Educational Panels**: Rich markdown explanations, tactical hints, XP progress meters, achievements, user profile.
- **Move History & Chronology**: Scrollable, clickable algebraic notation table.
- **State Subscription**: Uses the `useChessState` hook to subscribe to controller updates without re-rendering Phaser unnecessarily.

### Phaser 3 Responsibilities:
- **Scene Lifecycle**: Managing GPU/Canvas rendering pipeline, display resolution, scaling, and scene transitions (`BootScene` -> `PreloadScene` -> `ChessboardScene` / `AcademyScene`).
- **Interactive Board Surface**: Square rendering, dynamic coordinate labels, file/rank highlights, pointer collision detection.
- **Visual Feedback**:
  - Subtle gold tint for last move `(from -> to)`.
  - Focused gold border for selected square.
  - Gold target dots for quiet legal destinations.
  - Red pulsing rings for capture targets.
  - Red emergency glow under checked King.
- **Piece Sprites & Transitions**: Instant or tweened movement of crisp SVG piece assets.

---

## 3. The Shared Chess Controller (`ChessController.ts`)

To avoid race conditions or dual-state divergences between the React DOM and the Phaser Canvas, all game-state mutations flow strictly through `chessController`:

- **Single Source of Truth**: Houses the underlying `Chess` instance.
- **Pub/Sub Mechanism**: Implements `subscribe(listener: (state: ChessGameState) => void)`. When any move is made (either via clicking squares in Phaser or clicking a move in React), all subscribers receive the updated immutable state snapshot.
- **Move Validation**:
  - `makeMove(from: Square, to: Square, promotion?: PieceSymbol): boolean`
  - `makeSanMove(san: string): boolean`
  - `selectSquare(square: Square | null): void`
  - `undo(): boolean`
  - `reset(): void`
  - `loadFen(fen: string): boolean`

---

## 4. Asset Pipeline & Texture Management

Rather than depending on external image hosts or heavy raster files, piece textures are generated via inlined, optimized SVG data URIs (`src/game/assets/pieces.ts`).
- Supports crisp high-DPI retina displays.
- Zero network latency or missing asset errors.
- Phaser loads textures during `PreloadScene` via `textures.addBase64()`.

---

## 5. Stockfish Engine Architecture (Future Roadmap)

In subsequent phases, the engine will run inside a dedicated **Web Worker**:
1. Main thread dispatches UCI commands (`position fen ...`, `go depth 18`) without blocking React rendering or Phaser 60fps animations.
2. Worker returns evaluation scores (`info score cp 45`, `mate -2`), candidate moves, and principal variation (PV).
3. React renders an evaluation bar and engine recommendation arrows.

---

## 6. Backend & Persistence (Future Roadmap)

- **Supabase**:
  - Auth: OAuth & email authentication.
  - PostgreSQL schema: Users, lesson_progress, tactical_ratings, completed_challenges.
  - Row Level Security (RLS) ensuring user privacy and data integrity.
