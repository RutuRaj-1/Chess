# The Chess Atlas ♟️🏛️

> An interactive, visual chess learning universe powered by React 18, Phaser 3, Chess.js, and Stockfish 19 WebAssembly.

---

## ✨ Implemented Capabilities (Phases 1 – 3)

### 1. AI Sparring Arena (`Stockfish 19.0.1 Lite WASM`)
- **Playable Computer Opponent**: Full White, Black, or Random color matches against a dedicated off-thread Stockfish 19 Lite single-threaded NNUE worker (`public/engine/stockfish-19-lite-single.js` + `.wasm`).
- **Six Difficulty Tiers**: *Beginner — Cadet* (~800 approx.), *Easy — Apprentice* (~1000 approx.), *Intermediate — Strategist* (~1200 approx.), *Advanced — Challenger* (`UCI_LimitStrength`, 1500), *Expert — Master* (`UCI_LimitStrength`, 1900), and *Maximum — Grandmaster* (2500+ approx. NNUE). *(Displayed ratings are approximate estimates rather than calibrated human tournament ratings.)*
- **Match Controls & Analysis**: Turn-coordinated Practice-Mode Undo, Restart, Flip Board, Hints, Resign, PGN export, custom depth/movetime limits, accurate checkmate/stalemate/draw detection, and one-click post-game Stockfish evaluation.

### 2. Interactive Endgame Citadel
- **Playable Technique Drills**: 8 verified lessons across **King & Pawn** (*Direct Opposition*, *Key Squares*, *Rule of the Square*, *Distant Opposition*), **Rook Endgames** (*Lucena Bridge*, *Philidor Defense*), and **Checkmate Training** (*King & Queen vs King*, *King & Rook vs King*).
- **Branching & Objective Validation**: Supports multiple acceptable moves, branch-specific opponent replies, and actual board goal checks (checkmate & promotion).
- **5-Level Progressive Hints & Guides**: Strategic Objective → Important Squares → Piece & Plan → Candidate Move → Full Continuation, complete with accuracy/mastery persistence.

### 3. Personal Repertoire Builder
- **White & Black Systems**: Create, rename, delete, filter, and search personal opening lines, variation branches, move annotations, and preferred lines.
- **Import & Export**: Pull verified lines directly from *Opening Kingdom*, export/import multi-game PGN (preserving `{comments}` and `(...)` variations), and backup/restore via schema-validated JSON.
- **Interactive Recall Training & Spaced Repetition**: Drill lines directly on an isolated Phaser chessboard session with automated opponent responses and SM-2-inspired recall scheduling (`SpacedRepetitionService`).

### 4. Visual Board Intelligence (`BoardOverlayManager`)
- **MultiPV Engine Arrows**: Displays Stockfish best move and up to 2 alternative candidate arrows, variation paths, and last-move vectors.
- **Pin-Aware Attack Maps**: Visualizes pseudo-legal piece control (`Q/R/B/N/P/K` or All, White/Black/Contested) while clearly distinguishing legal moves constrained by pins and checks.
- **Resilience**: Automatically realigns arrows, highlights, and tactical/strategic markers on board flips and canvas resizes.

### 5. Core Academy Worlds (Phases 1–2 Preserved)
- **Opening Kingdom** interactive variation explorer, **Tactical Arena** multi-move puzzle solver, **Italian Game Masterclass**, **Multi-Session Isolation** (`ChessSessionManager`), **Pawn Promotion Modal**, and procedural **Web Audio** synthesis.

---

## 🛠️ Engine Requirements & Licensing

- **Engine**: Stockfish 19 Lite Single-Threaded WASM (`stockfish@19.0.1`, NNUE `nn-61e7af4bb97d.nnue`).
- **Static Hosting**: Single-threaded build requires **no** special COOP/COEP cross-origin isolation HTTP headers.
- **License**: GNU General Public License v3.0 (GPLv3). Engine binaries and verbatim license/source notices are preserved in [`public/engine/LICENSE.txt`](public/engine/LICENSE.txt) and [`public/engine/NOTICE.md`](public/engine/NOTICE.md). Upstream source: <https://github.com/nmrugg/stockfish.js>.

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run automated unit & integration test suites
npm test

# 3. Start development server (http://localhost:3000)
npm run dev

# 4. Run TypeScript check & production build
npm run build
npm run preview
```
