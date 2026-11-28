# The Chess Atlas ♟️🏛️

> An expandable, visual, gamified chess academy and interactive universe.

The Chess Atlas combines **React 18**, **Phaser 3**, **Chess.js**, **Stockfish**, and **Tailwind CSS** into a dark, cinematic chess-learning platform designed to teach chess from novice foundations through grandmaster theory.

---

## 🌟 Capabilities in Phase 2

- **Stockfish Engine Intelligence**:
  - Self-hosted Stockfish 10.0.2 running in a dedicated Web Worker via UCI protocol.
  - Real-time centipawn evaluation and mate score normalized consistently to White's perspective.
  - Interactive Evaluation Bar with calculated win probability percentage.
  - Automatic Principal Variation (PV) translation to Standard Algebraic Notation (SAN).
  - Stale analysis cancellation and generation ID tracking.
- **Multi-Session Chess Architecture**:
  - Independent sessions for Lessons, Openings, Tactics, and Sandbox via `ChessSessionManager`.
  - Switching between learning worlds never wipes or clobbers in-progress positions.
- **Interactive Opening Variation Explorer**:
  - Deep variation trees for **Sicilian Defence** (Najdorf, Dragon, Classical, Alapin), **French Defence** (Winawer, Advance, Classical, Tarrasch), **Caro-Kann Defence** (Classical, Advance, Panov), **Ruy Lopez** (Morphy, Berlin, Marshall), plus Italian Game, Queen's Gambit, London System, and King's Indian.
  - Clickable move chronology strip allowing one-click jumping to any ply.
  - Move annotations explaining *why* the move was played, threat profiles, and strategic plans.
  - Integrated Stockfish evaluation alongside opening positions.
- **Tactical Arena Interactive Solver**:
  - Playable drills on the Phaser board for **Fork**, **Pin**, **Skewer**, **Discovered Attack**, and **Back-Rank Mate**.
  - Multi-move validation with automated opponent counter-replies.
  - 3-Layer Progressive Hint System: Motif clue ➔ Vulnerable square clue ➔ Candidate move ➔ Full reveal.
- **Phaser Chessboard Drag-and-Drop & Promotion**:
  - Smooth piece drag-and-drop alongside traditional click-to-move.
  - Snap-back animation on illegal moves or cancellations.
  - Interactive Pawn Promotion Modal offering Queen, Rook, Bishop, or Knight.
  - Dynamic Board Orientation flipping (White vs Black perspective with coordinated rank/file labels).
- **Procedural Web Audio Layer**:
  - Synthesized via the Web Audio API with zero external audio assets (piece select, move, capture, check, castle, illegal, success, failure).
  - Sound mute toggle in Header with persistent preference.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Automated Tests
```bash
npm test
```
Runs 49 automated test suites validating UCI parsing, move legality, FEN alignment, multi-session state, and tactical puzzles.

### 3. Run Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:3000`.

### 4. Build for Production
```bash
npm run build
npm run preview
```

---

## 📂 Project Structure

```
├── public/
│   └── engine/              # Self-hosted Stockfish engine (JS, WASM, LICENSE)
├── src/
│   ├── components/
│   │   ├── dashboard/       # Progression, WorldsGrid, DailyChallenge
│   │   ├── endgames/        # Endgame Citadel view
│   │   ├── engine/          # EngineAnalysisPanel (eval bar, best move, PV)
│   │   ├── game/            # PhaserGameContainer (with Promotion Modal)
│   │   ├── layout/          # Header (with audio toggle), Sidebar, AppLayout
│   │   ├── lesson/          # Interactive Italian Game Masterclass
│   │   ├── openings/        # Interactive Opening Variation Tree Explorer
│   │   └── tactics/         # Playable Tactical Arena Solver
│   ├── content/             # Verified chess content, openings & multi-move puzzles
│   ├── game/
│   │   ├── assets/          # High-DPI Vector SVG piece textures
│   │   ├── scenes/          # BootScene, PreloadScene, ChessboardScene, AcademyScene
│   │   └── config.ts        # Phaser 3 Game configuration
│   ├── hooks/               # useChessState, useEngineAnalysis
│   ├── services/
│   │   ├── engine/          # StockfishService (Web Worker) & UCIParser
│   │   ├── AudioManager.ts  # Web Audio API procedural sound synthesizer
│   │   └── ChessController.ts # Multi-session state management
│   ├── types/               # TypeScript interfaces for Chess, Openings, Puzzles, Engine
│   ├── App.tsx              # Root view router
│   ├── main.tsx             # Entry point
│   └── index.css            # Tailwind directives & luxury styling
├── CHESS.md                 # Chess knowledge blueprint (28 sections)
├── ARCHITECTURE.md          # Technical architectural specification
├── ROADMAP.md               # Multi-phase development roadmap
└── CONTENT_GUIDELINES.md    # Content verification and schema guidelines
```
