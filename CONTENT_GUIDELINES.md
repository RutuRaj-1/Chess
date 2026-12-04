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

---

## 4. Phase 4 Schemas & Licensing Integrity

### F. Game Analysis Records & Critical Moments (`src/types/analysis.ts`)
- **`ImportedGame`**: Preserves unmodified `originalPgn`, extracted `GameHeaders`, validated `startingFen`, move-by-move `ImportedMoveRecord[]`, and `importWarnings` separately from `GameAnalysisRecord`.
- **`PlyEvaluation` & `CriticalMoment`**: Stores White-relative scores (`evalBefore`, `evalAfter`), mover-relative centipawn loss heuristic (`cpLossMover`), `isMateSwing`, engine metadata (`engineVersion`, `mode`, `depth`, `timeMs`), heuristic `classification`, and evidence-supported `conceptTags`.
- **Mistake-to-Lesson Drafts (`SuggestedPuzzle`)**: Generated strictly from critical points that pass clarity filters (non-hopeless prior position, decisive tactical swing, verified `chess.js` continuation) and labeled `validationStatus: 'verified-draft'`.

### G. Strategy Chamber Schema (`src/types/strategy.ts`)
- Each `StrategyLesson` defines `category`, `startingFen`, `playerColor`, `coreConcept`, `strategicObjective`, `importantSquares`, `candidatePlans` (`recommended` | `reasonable` | `inaccurate` with optional legal `demoMoves`), `visualAnnotations` rendered through `BoardOverlayService`, and multi-move `exercise.acceptableMoves`.

### H. Checkmate Vault Schema (`src/types/checkmate.ts`)
- Each `CheckmatePatternLesson` specifies `category` (`Basic Patterns`, `Recognisable Tactical Mates`, `Attacking Patterns`), `mode` (`find-mate`, `multi-move-combo`, `defend-mate`), verified `startingFen`, `steps` with `opponentResponse`, recognition quiz choices, defensive notes, and 3-stage `hints`.
- All mating patterns must pass automated `chess.isCheckmate() === true` execution in `src/content/phase4Content.test.ts`.

### I. Grandmaster Archives & Copyright Integrity (`src/types/grandmaster.ts`)
- Raw historical PGN scores must record `pgnSource` and `scoreLicense` (public domain / appropriately licensed historical game moves).
- Newly authored educational commentary (`curatedAnnotations`) is stored separately with `commentaryAuthor` and `commentaryLicense`. Optional engine output is never presented as historical commentary.

---

## 5. Phase 5 Metrics, Privacy & Offline Content Standards

### J. Skill Metric Provenance & Confidence Rules (`src/types/skills.ts`)
- Mastery scores (`0–100`) are strictly educational indices aggregated from real local records (`SkillMetricsService.computeSnapshot()`), **never** presented as calibrated FIDE/USCF ratings.
- Confidence levels (`insufficient`, `low`, `moderate`, `high`) depend on actual attempt volume; domains with 0 attempts report `0` and `insufficient` evidence without fabricating baseline scores.
- Every item generated by `RecommendationService` must cite an explicit `evidenceSource` and factual `rationale`.

### K. User Data Control & Privacy Rules (`SettingsService.ts`, `CloudSyncService.ts`)
- Personal PGNs, game analyses, repertoires, and progress records stay strictly local by default (`cloudSyncOptIn: false`).
- Cloud sync requires explicit user opt-in and authentication, exports/deletes are user-initiated inside Profile & Settings, and no service-role keys or passwords may ever be committed or embedded in frontend code.

---

## 6. Phase 6 Review, Progression & Theme Integrity Rules

### L. Unified Spaced Repetition & Mission Integrity (`src/types/review.ts`, `src/types/missions.ts`)
- **Transparent Spacing Claim**: `LearningReviewService` implements a deterministic SM-2-inspired educational spacing heuristic (clearly distinct from clinical/psychometric memory guarantees).
- **Anti-Exploit XP & Streak Accounting**: Only verified study completions (independent/hinted recalls, solved lessons/puzzles, game analyses, sparring finishes) advance streaks or claim idempotent XP ledger entries (`${dateKey}:${activityId}`). Replays of already-claimed daily items cannot farm duplicate XP.

### M. Visual Theme Accessibility (`src/types/theme.ts`, `ThemeService.ts`)
- Every board theme must preserve visual clarity across squares, coordinates, and `BoardOverlayManager` engine arrows/attack highlights (`overlayPalette` calibration), and piece sets must load cleanly offline as inlined SVG data URIs without broken external URLs.

### L. Offline Asset Segregation
- Build-time `offline-assets.json` lists only app shell and lazy learning chunks so users can cache curriculum content offline without automatically pulling the 1.87 MB Stockfish binary until needed or explicitly requested.
