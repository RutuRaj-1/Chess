# The Chess Atlas ♟️🏛️

> An expandable, game-development-style visual chess academy and interactive universe.

The Chess Atlas combines **React 18**, **Phaser 3**, **Chess.js**, **Stockfish**, and **Tailwind CSS** into a dark, cinematic chess-learning platform designed to teach chess from novice foundations through grandmaster theory.

---

## 🌟 Key Features in Phase 1

- **Dual React + Phaser Architecture**: Phaser renders the responsive GPU-accelerated interactive chessboard and ambient game scenes; React handles the navigation, dashboards, and deep educational panels.
- **Authoritative Shared Chess Controller**: Single source of truth managing FEN, PGN, legal moves, captures, check/checkmate detection, and undo/reset actions with reactive pub/sub state subscriptions.
- **Luxury Dark Academy Visual System**: Designed with obsidian, slate, warm ivory, and muted gold accents.
- **Sanctum Dashboard**: Player progression gauge, XP meter, active learning path, daily trial card, and learning worlds grid.
- **The 8 Learning Worlds Architecture**:
  1. *The Opening Kingdom* (Playable & explored)
  2. *The Tactical Arena* (Playable & explored)
  3. *The Endgame Citadel* (Playable & explored)
  4. *The Strategy Chamber* (Phase 2)
  5. *The Checkmate Vault* (Phase 2)
  6. *The Grandmaster Archives* (Phase 2)
  7. *The Engine Laboratory* (Phase 2)
  8. *The Grandmaster Trials* (Phase 2)
- **Interactive Italian Game Masterclass**: Play moves on the board with real-time move validation, automated bot opponent counterplay, strategic principle cards, and tactical hints.
- **Opening Kingdom Repertoire Explorer**: 8 verified repertoires (Italian Game, Sicilian Defense, French Defense, Caro-Kann, Ruy Lopez, Queen's Gambit, London System, King's Indian) with variation trees and one-click board loading.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:3000` to enter the Academy.

### 3. Build for Production
```bash
npm run build
npm run preview
```

---

## 📂 Project Structure

```
├── src/
│   ├── components/
│   │   ├── dashboard/       # Progression, WorldsGrid, DailyChallenge
│   │   ├── endgames/        # Endgame Citadel view
│   │   ├── game/            # PhaserGameContainer (React-Phaser bridge)
│   │   ├── layout/          # Header, Sidebar, AppLayout
│   │   ├── lesson/          # Interactive Lesson stage & controls
│   │   ├── openings/        # Opening Kingdom variation explorer
│   │   └── tactics/         # Tactical Arena drill viewer
│   ├── content/             # Verified chess content & lessons
│   ├── game/
│   │   ├── assets/          # Vector SVG piece texture definitions
│   │   ├── scenes/          # BootScene, PreloadScene, ChessboardScene, AcademyScene
│   │   └── config.ts        # Phaser 3 Game configuration
│   ├── hooks/               # useChessState custom reactive hook
│   ├── services/            # ChessController (central shared state)
│   ├── types/               # TypeScript interfaces for Chess, Lessons, Openings
│   ├── App.tsx              # Root view router
│   ├── main.tsx             # Entry point
│   └── index.css            # Tailwind directives & luxury styling
├── CHESS.md                 # Chess knowledge blueprint
├── ARCHITECTURE.md          # System architecture specification
├── ROADMAP.md               # Multi-phase development roadmap
└── CONTENT_GUIDELINES.md    # Content verification and schema guidelines
```
