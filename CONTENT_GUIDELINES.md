# CONTENT_GUIDELINES.md — Chess Atlas Content Creation & Verification Standards

## 1. Quality Standards & Guiding Philosophy

All educational chess content within **The Chess Atlas** must be:
- **Structurally Accurate**: All move sequences must be 100% legal under international FIDE rules and validated programmatically via `chess.js`.
- **Strategically Illuminating**: Explanations must answer *why* a move was played, its concrete threats, prospective plans, and common inaccuracies.
- **Concept-Oriented**: Connect moves to enduring strategic motifs (piece harmony, outposts, pawn levers, king safety, open files).
- **Multi-Layered Guidance**: Tactical puzzles must provide progressive hint scaffolding before revealing answers.

---

## 2. Content Schemas (Phase 2 Specifications)

### A. Opening Variation Schema
```typescript
export interface MoveAnnotation {
  moveSan: string;              // e.g. "a6"
  moveUci?: string;             // e.g. "a7a6"
  fenAfter: string;             // Legal FEN after the move
  title?: string;               // e.g. "5...a6 The Flexible Najdorf Shield"
  explanation: string;          // Deep narrative explaining the purpose
  threats?: string;             // Immediate tactical threats
  plans?: string;               // Strategic follow-up plans
  commonMistakes?: string;      // Traps and inaccuracies to avoid
}

export interface OpeningVariation {
  id: string;                   // Unique kebab-case ID (e.g. 'sicilian-najdorf')
  name: string;                 // Official variation name
  eco: string;                  // Official ECO code (e.g. 'B90')
  moves: string[];              // Sequential SAN moves from starting FEN
  fen: string;                  // Resulting position FEN
  description: string;          // Summary of the variation
  parentVariationId?: string;   // Reference to parent branch
  annotations?: Record<number, MoveAnnotation>; // Move index -> annotation
  tacticalIdeas?: string[];     // Key tactical motifs
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
}
```

### B. Tactical Puzzle Schema
```typescript
export interface PuzzleStep {
  playerMove: string;           // Expected player SAN (e.g. "Bxf7+")
  opponentResponse?: string;    // Programmed opponent reply SAN (e.g. "Kxf7")
  explanation: string;          // Step explanation
}

export interface TacticalPuzzle {
  id: string;                   // Unique ID (e.g. 'puzzle-fork-1')
  title: string;                // Instructive title (e.g. 'The Royal Knight Fork')
  motif: 'Fork' | 'Pin' | 'Skewer' | 'Discovered Attack' | 'Back-Rank Tactic' | 'Deflection' | 'Double Attack';
  fen: string;                  // Starting puzzle position
  turn: 'w' | 'b';              // Side to move and solve
  solution: PuzzleStep[];       // Multi-move solution sequence
  hint1: string;                // Layer 1: Motif clue
  hint2: string;                // Layer 2: Vulnerable piece or target square clue
  hint3: string;                // Layer 3: Candidate move clue
  explanation: string;          // Complete combination retrospective
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  source: string;               // Historical or master archive source
  verificationStatus: 'verified' | 'draft';
}
```

---

## 3. Verification Protocol

All content must pass automated unit testing (`npm test`):
1. **Move Legality**: Every move in `mainline`, `variation.moves`, and `puzzle.solution` must be parsed by `Chess()` without errors.
2. **FEN Alignment**: The computed final FEN of any variation must match the stored `variation.fen`.
3. **Turn Consistency**: The active color in the starting FEN must match `puzzle.turn`.
4. **Opponent Continuations**: Multi-step puzzles must have verified legal opponent responses for every intermediate ply.
