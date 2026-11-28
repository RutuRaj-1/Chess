# ARCHITECTURE.md — The Chess Atlas Architectural Specification

## 1. Architectural Overview

The Chess Atlas combines high-performance visual game rendering with rich, accessible web UI components. The platform is built on **React 18**, **Phaser 3**, **Chess.js**, a self-hosted **Stockfish Web Worker**, a procedural **Web Audio Manager**, and a **Multi-Session Chess State Architecture**.

```
+-----------------------------------------------------------------------------------+
|                                     REACT ROOT                                    |
|  +--------------------+  +-----------------------------------------------------+  |
|  |     Header UI      |  |  Sidebar: Navigation / World Selector / Sound Toggle|  |
|  +--------------------+  +-----------------------------------------------------+  |
|                                                                                   |
|  +-----------------------------------------------------------------------------+  |
|  |                           ACTIVE WORLD VIEW                                 |  |
|  |  +-------------------------------+  +------------------------------------+  |  |
|  |  |      PHASER CONTAINER         |  |       REACT EDUCATIONAL PANELS     |  |  |
|  |  |  +-------------------------+  |  |  - Opening Variation Tree          |  |  |
|  |  |  |       Phaser 3          |  |  |  - Tactical Puzzle Solver & Hints  |  |  |
|  |  |  |  - Drag-and-Drop        |  |  |  - Move Annotations & Threat Plans |  |  |
|  |  |  |  - Click-to-Move        |  |  |  - Move Chronology (SAN)           |  |  |
|  |  |  |  - Promotion Dialog     |  |  |  - Stockfish Engine Analysis Panel |  |  |
|  |  |  |  - Dynamic Orientation  |  |  +------------------------------------+  |  |
|  |  |  +-------------------------+  |                                          |  |
|  |  +-------------------------------+                                          |  |
|  +-----------------------------------------------------------------------------+  |
+------------------------------------┬----------------------------------------------+
                                     │
                                     ▼
                     +───────────────────────────────+
                     │     CHESS SESSION MANAGER     │
                     │  - 'lesson' session           │
                     │  - 'opening' session          │
                     │  - 'tactics' session          │
                     │  - 'sandbox' session          │
                     │  - Authoritative controllers  │
                     +───────────────┬───────────────+
                                     │
                 ┌───────────────────┴───────────────────┐
                 ▼                                       ▼
  +───────────────────────────────+       +───────────────────────────────+
  |           CHESS.JS            |       |       STOCKFISH SERVICE       |
  |  - Legal move generation      |       |  - Web Worker (/engine/...)   |
  |  - Check / Checkmate rules    |       |  - UCI Parser & Evaluation    |
  |  - FEN / PGN serialization    |       |  - White-relative perspective |
  |  - Turn & castling rights     |       |  - Generation ID cancellation |
  +───────────────────────────────+       +───────────────────────────────+
```

---

## 2. Multi-Session Chess State Architecture

In Phase 2, The Chess Atlas transitioned from a single global controller to an isolated **Multi-Session Architecture** via `ChessSessionManager` (`src/services/ChessController.ts`):
- **Session Isolation**: Opening exploration, tactical drills, masterclass lessons, and free-play sandbox each maintain their own `ChessController` instance.
- **Cross-World Preservation**: Navigating between the Opening Kingdom and Tactical Arena never clobbers active board states or variation trees.
- **Active Delegation**: The Phaser chessboard and shared hooks dynamically listen to `sessionManager.subscribeActive()`, syncing automatically with whichever realm the user is currently exploring.

---

## 3. Stockfish Engine Web Worker Integration

The engine analysis runs completely off the main thread inside a dedicated Web Worker to guarantee 60fps rendering in Phaser:
- **Local Engine Distribution**: Self-hosted Stockfish 10.0.2 / WebAssembly assets served directly from `public/engine/stockfish.js` and `public/engine/stockfish.wasm` under the GNU GPL v3 license. Zero runtime dependency on external CDNs.
- **UCI Protocol Lifecycle**:
  1. Spawns Web Worker and initiates handshake: `uci` ➔ `uciok` ➔ `isready` ➔ `readyok`.
  2. Submits position via `ucinewgame` followed by `position fen <fen>`.
  3. Commands search: `go depth <N>` (depths 8, 12, 16, 20).
  4. Parses real-time `info` packets containing depth, selective depth, score (centipawns or mate), nodes, nps, and principal variation (PV).
  5. Concludes on `bestmove <uci>` or explicit `stop`.
- **Perspective Normalization**: Stockfish UCI reports scores relative to the side to move. The `UCIParser` normalizes all scores to **White's perspective** (+ means White advantage, - means Black advantage) and computes win probability using the FIDE/Lichess logistic formula.
- **Race Condition & Stale Response Safety**: Each analysis request increments a `generationId`. Messages arriving from previous generation searches are discarded immediately.
- **PV to SAN Conversion**: The parser clones the active FEN inside a headless `Chess` instance and maps raw UCI tokens (`e2e4 e7e5`) into verified Standard Algebraic Notation (`1. e4 e5`).

---

## 4. Interactive Board Mechanics (Phaser 3)

### Drag-and-Drop & Click-to-Move
`ChessboardScene.ts` supports both desktop/touch drag-and-drop and traditional click-to-move:
- Dragging a piece brings its sprite to depth 100 and highlights valid destination squares (subtle gold dots for quiet moves, red rings for captures).
- Dropping on an illegal square or outside the board smoothly resets the piece to its origin without state corruption.
- Clicking without dragging acts as standard click-to-select.

### Pawn Promotion Modal
`PhaserGameContainer.tsx` intercepts pawn advances to the 8th rank via `attemptMove()`, presenting an interactive promotion dialog (Queen, Rook, Bishop, Knight) with high-DPI vector artwork. Auto-queen assumptions are eliminated.

### Board Orientation
Boards can be viewed from either White's or Black's perspective (`controller.setOrientation('black')`). Tactical puzzles automatically orient the board to the solver's side to move, recalculating square coordinates and sprite positions dynamically.

---

## 5. Procedural Web Audio System

`src/services/AudioManager.ts` implements a Web Audio API procedural sound synthesizer:
- **Zero Audio Assets**: Sounds are generated purely via AudioContext oscillators (sine, triangle, square, sawtooth), envelope shaping, and frequency ramps.
- **Latency & Reliability**: Instantaneous response with zero network requests or audio decoding errors.
- **Sound Events**:
  - `select`: 800Hz gentle tick.
  - `move`: tactile woody thud.
  - `capture`: sharp impact thud.
  - `castle`: double piece tap.
  - `check`: harmonic dual chime (587Hz / 880Hz).
  - `illegal`: low discordant warning buzz.
  - `success`: ascending major triad flourish (C-E-G-C).
  - `failure`: descending minor tone.
- **Mute Persistence**: Preferences persist in `localStorage` and toggle via the application Header.
