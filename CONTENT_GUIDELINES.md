# CONTENT_GUIDELINES.md — Chess Atlas Content Creation & Verification Standards

## 1. Quality Standards & Guiding Philosophy

All educational chess content within **The Chess Atlas** must be:
- **Structurally Accurate**: All move sequences must be fully legal under international FIDE rules and validated programmatically.
- **Strategically Illuminating**: Explanations must answer *why* a move is played, avoiding generic descriptions like "White moves the knight".
- **Concept-Oriented**: Focus on enduring principles (e.g., piece harmony, pawn levers, king safety, open files).
- **Gamified & Engaging**: Use compelling dark academy language that respects the intelligence of the student.

---

## 2. Content Schemas

### A. Opening Schema
```typescript
interface OpeningEntry {
  id: string;                     // Unique kebab-case ID (e.g. 'sicilian-najdorf')
  name: string;                   // Official opening title
  eco: string;                    // Official ECO code (e.g. 'B90')
  family: string;                 // e.g. 'Semi-Open Game (1.e4 c5)'
  startingFen: string;            // Standard FEN at the branch point
  mainline: string[];             // Array of SAN moves
  variations: OpeningVariation[]; // Sideliness & sub-branches
  concepts: string[];             // 3-5 core strategic principles
  explanation: string;            // Rich narrative background
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  tags: string[];                 // Searchable metadata tags
  verificationStatus: 'verified' | 'provisional';
}
```

### B. Tactical Puzzle Schema
```typescript
interface TacticalPattern {
  id: string;
  name: string;
  motif: 'Fork' | 'Pin' | 'Skewer' | 'Discovered Attack' | 'Overloaded Piece' | 'Back-Rank Tactic' | 'Deflection';
  fen: string;
  solutionSan: string[];          // Exact winning line (e.g. ['Bxf7+', 'Kxf7', 'Qh5+'])
  explanation: string;            // Tactical breakdown explaining the geometric flaw
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  hint: string;                   // Clue that guides without spoiling the move
  verificationStatus: 'verified';
}
```

### C. Endgame Technique Schema
```typescript
interface EndgamePattern {
  id: string;
  name: string;
  technique: string;              // e.g. 'Direct Opposition', 'Lucena Bridge', 'Third-Rank Defense'
  fen: string;
  objective: string;              // e.g. 'Promote pawn without allowing stalemate'
  solutionSan: string[];          // Precise winning/holding sequence
  explanation: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Master';
  verificationStatus: 'verified';
}
```

---

## 3. Move Verification Protocol

Never create chess moves by intuition alone without running them through the verification pipeline:
1. Load initial FEN into `Chess()` instance.
2. For each move in the sequence, execute `game.move(san)`.
3. Verify that each move returns a valid Move object and does not throw `Error: Invalid move`.
4. Ensure final position matches expected check, checkmate, promotion, or evaluation goal.
5. In puzzles, ensure there are no alternate winning moves of equal or superior value (cook-proof).

---

## 4. Tone & Voice Guidelines

- **Style**: Sophisticated, instructional, encouraging, and atmospheric.
- **Terminology**: Use precise chess terminology (tempo, fianchetto, en passant, prophylaxis, zugzwang, Zwischenzug, outpost, passed pawn).
- **Accessibility**: Provide clear contextual explanations so beginners learn the terminology naturally as they play.
