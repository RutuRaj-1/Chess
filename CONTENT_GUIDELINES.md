# CONTENT_GUIDELINES.md — Chess Atlas Content Creation & Verification Standards

## 1. Quality Standards & Guiding Philosophy

All educational chess content within **The Chess Atlas** must be:
- **Structurally Accurate**: All starting FENs, move sequences, variations, and opponent replies must be 100% legal under FIDE rules and verified programmatically via `chess.js` in automated tests.
- **Engine-Verified**: Objective claims in tactical and endgame exercises must be checked against Stockfish 19 Lite WASM (`depth >= 12`).
- **Strategically Illuminating**: Explanations must clarify *why* a move works, its key squares, and what pitfalls it avoids.
- **Multi-Layered Guidance**: Both tactical drills and endgame lessons must offer progressive hint scaffolding before full reveal.

---

## 2. Content Schemas (Phase 3 Specifications)

### A. Opening Variation Schema
- `OpeningVariation` (`src/types/chess.ts`): Unique ID, name, ECO code, legal SAN `moves`, resulting `fen`, `description`, `annotations` (`MoveAnnotation` keyed by ply), and `difficulty`.

### B. Tactical Puzzle Schema
- `TacticalPuzzle` (`src/types/chess.ts`): Motif, legal starting `fen`, `turn`, multi-move `PuzzleStep[]` solution with `opponentResponse`, 3-tier hints, `source`, and `verificationStatus`.

### C. Endgame Lesson Schema (Phase 3 Module C)
Defined in `src/types/endgame.ts`:
```typescript
export interface EndgameLesson {
  id: string;
  title: string;
  subtitle: string;
  category: 'King & Pawn' | 'Rook Endgames' | 'Checkmate Training';
  technique: string;
  objective: 'promote-pawn' | 'deliver-checkmate' | 'reach-key-square' | 'hold-draw' | 'build-bridge' | 'opposition';
  objectiveDescription: string;
  requiredTechnique: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Master';
  initialFen: string;
  playerColor: 'white' | 'black';
  goalKeySquares?: Square[];
  rootNodeId: string;
  nodes: Record<string, EndgameLessonNode>;
  successMessage: string;
  conceptExplanation: string;
  verificationStatus: 'verified' | 'provisional';
  sources: string[];
}
```
- **Multiple Acceptable Solutions**: Each `EndgameLessonNode` defines `acceptableMoves: EndgameMoveBranch[]`. Branches specify `isIdeal`, move-specific `explanation`, branch-specific `opponentResponse`, and `nextNodeId` or `completesLesson` so alternate winning continuations never desync the board position.
- **5-Level Hints**: Every node specifies `level1StrategicObjective`, `level2ImportantSquares`, `level3PieceAndPlan`, `level4CandidateMove`, and `level5FullContinuation`.

### D. Personal Repertoire & PGN Rules (Phase 3 Module D)
Defined in `src/types/repertoire.ts` & enforced by `RepertoireSchema.ts`:
- `RepertoireEntry`: `id`, `title`, `color` (`'w' | 'b'`), `openingFamily`, validated `startingFen`, `lines: RepertoireLine[]`, timestamps.
- `RepertoireLine`: `name`, validated `moves`, `branches: RepertoireBranch[]` (with `branchAtPly` & validated continuation), `moveAnnotations`, `personalNotes`, `tags`, `isPreferred`, `finalFen`.
- **PGN Import Rules**: Multi-game PGN imports parse `[Tag "Value"]` headers, `{...}` brace comments into `moveAnnotations` / `personalNotes`, and `(...)` Recursive Annotation Variations into `branches`, rejecting any game with illegal SAN moves or malformed FEN.
- **JSON Import Rules**: Strict validation via `RepertoireSchema.validateStoragePayload()` or `validateRepertoire()`. Arbitrary JSON failing schema or move legality checks is rejected before touching `localStorage`.

### E. Visual Board Strategic Annotation Schema (Phase 3 Module E)
Defined in `src/types/overlays.ts`:
- `StrategicAnnotationKind`: `'weak_square' | 'strong_square' | 'outpost' | 'open_file' | 'pawn_break' | 'king_danger' | 'tactical_target' | 'defensive_resource'`.
- `StrategicAnnotation`: `{ square, kind, label?, description?, side? }` stored alongside educational content rather than relying solely on engine arrows as explanations.

---

## 3. Verification Protocol

All authored content and parsers must pass `npm test`:
1. **Move & Branch Legality**: Every opening variation, tactical step, and endgame node branch executes cleanly in `Chess(node.fen)` with exact `nextNodeId` FEN parity.
2. **Objective Completion Checks**: Checkmate lessons reach `chess.isCheckmate()`, promotion lessons execute legal promotion moves, and position goals are explicitly validated.
3. **Hostile Input Rejection**: PGN and JSON importers safely reject illegal moves (`Ke9#`) and malformed schemas without mutating stored data.
