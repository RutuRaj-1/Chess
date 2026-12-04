import React, { useState, useEffect, useRef } from 'react';
import { VERIFIED_TACTICAL_PUZZLES } from '../../content/tactics';
import { TacticalPuzzle, PuzzleStep } from '../../types/chess';
import { sessionManager } from '../../services/ChessController';
import { useChessState } from '../../hooks/useChessState';
import { PhaserGameContainer } from '../game/PhaserGameContainer';
import { audioManager } from '../../services/AudioManager';
import { academyProgressService } from '../../services/AcademyProgressService';
import { learningReviewService } from '../../services/review/LearningReviewService';
import { dailyStudyPlannerService } from '../../services/missions/DailyStudyPlannerService';
import { 
  Swords, 
  Lightbulb, 
  RotateCcw, 
  CheckCircle2, 
  ChevronRight, 
  AlertCircle, 
  Award,
  Sparkles,
  HelpCircle,
  Eye
} from 'lucide-react';

interface TacticsViewProps {
  onNavigateToBoard?: () => void;
}

export const TacticsView: React.FC<TacticsViewProps> = () => {
  const tacticsController = sessionManager.getSession('tactics');

  const [puzzleIndex, setPuzzleIndex] = useState<number>(0);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [hintLevel, setHintLevel] = useState<number>(0); // 0 = none, 1 = motif, 2 = target, 3 = move
  const [madeWrongMove, setMadeWrongMove] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [isSolved, setIsSolved] = useState<boolean>(false);
  const isBotThinkingRef = useRef<boolean>(false);

  const gameState = useChessState(tacticsController);
  const puzzle = VERIFIED_TACTICAL_PUZZLES[puzzleIndex];
  const currentStep: PuzzleStep | undefined = puzzle.solution[stepIndex];

  // Initialize and load puzzle
  useEffect(() => {
    sessionManager.setActiveSession('tactics');
    loadPuzzle(0);
  }, []);

  const loadPuzzle = (idx: number) => {
    sessionManager.setActiveSession('tactics');
    const p = VERIFIED_TACTICAL_PUZZLES[idx];
    setPuzzleIndex(idx);
    setStepIndex(0);
    setHintLevel(0);
    setMadeWrongMove(false);
    setIsSolved(false);
    setFeedback({ type: 'info', text: `${p.turn === 'w' ? 'White' : 'Black'} to move and win.` });

    tacticsController.setOrientation(p.turn === 'w' ? 'white' : 'black');
    tacticsController.loadFen(p.fen, false);
  };

  // Listen to user moves on the board
  useEffect(() => {
    if (isSolved || !currentStep || isBotThinkingRef.current) return;

    const history = gameState.moveHistory;
    if (history.length === 0) return;

    const lastMove = history[history.length - 1];

    // Check if move matches the solver's turn
    if (lastMove.color === puzzle.turn) {
      if (lastMove.san === currentStep.playerMove) {
        // Correct move!
        setFeedback({ type: 'success', text: `Correct! ${lastMove.san} is the winning move.` });

        if (currentStep.opponentResponse) {
          // Play opponent response after brief delay
          isBotThinkingRef.current = true;
          const timer = setTimeout(() => {
            if (currentStep.opponentResponse) {
              tacticsController.makeSanMove(currentStep.opponentResponse, true);
              isBotThinkingRef.current = false;

              if (stepIndex + 1 < puzzle.solution.length) {
                setStepIndex((prev) => prev + 1);
                setFeedback({ type: 'info', text: 'Opponent responded. Find the finishing blow!' });
              } else {
                completePuzzle();
              }
            }
          }, 650);
          return () => clearTimeout(timer);
        } else {
          // Single-move puzzle or last step completed
          if (stepIndex + 1 < puzzle.solution.length) {
            setStepIndex((prev) => prev + 1);
          } else {
            completePuzzle();
          }
        }
      } else {
        // Legal move, but incorrect solution
        setMadeWrongMove(true);
        audioManager.play('failure');
        setFeedback({
          type: 'error',
          text: `Played ${lastMove.san}. Legal, but not the winning tactical solution! Reverting.`
        });
        setTimeout(() => {
          tacticsController.undo(false);
        }, 500);
      }
    }
  }, [gameState.moveHistory, stepIndex, isSolved, currentStep]);

  const completePuzzle = () => {
    setIsSolved(true);
    audioManager.play('success');
    setFeedback({ type: 'success', text: 'Puzzle Solved! Masterful tactical calculation.' });
    academyProgressService.recordTacticsOutcome({
      puzzleId: puzzle.id,
      motif: puzzle.motif,
      difficulty: puzzle.difficulty,
      solved: true,
      firstTryClean: !madeWrongMove && hintLevel === 0,
      hintsUsed: hintLevel,
      attempts: 1,
    });
    const clean = !madeWrongMove && hintLevel === 0;
    learningReviewService.recordOutcome(
      'tactic',
      puzzle.id,
      clean ? 'correct-independent' : hintLevel > 0 ? 'correct-hinted' : 'partial'
    );
    dailyStudyPlannerService.recordStudyEvent({
      type: 'lesson-completed',
      lessonId: puzzle.id,
      domain: 'tactics',
      independent: clean,
    });
  };

  const handleRevealSolution = () => {
    // Replay full solution on board
    tacticsController.loadFen(puzzle.fen, false);
    puzzle.solution.forEach((step, i) => {
      setTimeout(() => {
        tacticsController.makeSanMove(step.playerMove, true);
        if (step.opponentResponse) {
          setTimeout(() => {
            tacticsController.makeSanMove(step.opponentResponse!, true);
          }, 350);
        }
      }, i * 750);
    });
    setIsSolved(true);
    setHintLevel(3);
  };

  const handleNextPuzzle = () => {
    const nextIdx = (puzzleIndex + 1) % VERIFIED_TACTICAL_PUZZLES.length;
    loadPuzzle(nextIdx);
  };

  const handleResetPuzzle = () => {
    loadPuzzle(puzzleIndex);
  };

  const handleProgressiveHint = () => {
    if (hintLevel < 3) {
      setHintLevel((prev) => prev + 1);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-red-400 mb-1">
            <Swords className="w-4 h-4" />
            <span>The Tactical Arena • Interactive Combat Drills</span>
          </div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-2xl font-bold text-atlas-ivory">{puzzle.title}</h1>
            <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/40 font-bold">
              Motif: {puzzle.motif}
            </span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-atlas-panel text-gray-300">
              {puzzle.difficulty}
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-1">{puzzle.source}</p>
        </div>

        {/* Puzzle Selector & Progress */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs font-mono text-atlas-gold font-bold">Drill {puzzleIndex + 1} of {VERIFIED_TACTICAL_PUZZLES.length}</div>
            <div className="text-[11px] text-gray-400">{puzzle.solution.length} move sequence</div>
          </div>
          <button
            onClick={handleNextPuzzle}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-atlas-gold text-atlas-bg text-xs font-bold hover:brightness-110 transition shadow-gold-glow"
          >
            <span>Next Drill</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Phaser Chessboard & Board Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-4 flex flex-col items-center">
          <PhaserGameContainer className="w-full" />

          {/* Feedback banner */}
          {feedback && (
            <div
              className={`w-full max-w-[620px] p-3 rounded-lg border text-xs flex items-center justify-between animate-fadeIn ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : feedback.type === 'error'
                  ? 'bg-red-500/15 border-red-500/40 text-red-300'
                  : 'bg-atlas-panel border-atlas-border text-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : feedback.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                ) : (
                  <Sparkles className="w-4 h-4 text-atlas-gold shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
              <button
                onClick={handleResetPuzzle}
                className="p-1 rounded hover:bg-atlas-card text-gray-400 hover:text-atlas-ivory"
                title="Reset puzzle"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Mission Objective, Progressive Hints & Explanations (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Solved celebration card */}
          {isSolved && (
            <div className="p-5 rounded-xl bg-gradient-to-br from-atlas-card via-atlas-panel to-atlas-card border border-atlas-gold/60 shadow-gold-glow space-y-3 animate-fadeIn">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-atlas-gold/20 text-atlas-gold border border-atlas-gold/40">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-serif text-base font-bold text-atlas-ivory">Drill Mastered!</h3>
                  <div className="text-xs font-mono text-emerald-400 font-semibold">+100 Tactical XP Earned</div>
                </div>
              </div>
              <p className="text-xs text-gray-300 leading-relaxed">{puzzle.explanation}</p>
              <div className="pt-1 flex gap-2">
                <button
                  onClick={handleNextPuzzle}
                  className="flex-1 py-2 rounded-lg bg-atlas-gold text-atlas-bg text-xs font-bold hover:brightness-110 transition"
                >
                  Continue to Next Puzzle
                </button>
                <button
                  onClick={handleResetPuzzle}
                  className="px-3 py-2 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-300 hover:text-atlas-ivory"
                >
                  Replay
                </button>
              </div>
            </div>
          )}

          {/* Tactical Mission Brief */}
          <div className="p-4 rounded-xl bg-atlas-card border border-atlas-border space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-atlas-border/60">
              <span className="font-serif text-sm font-bold text-atlas-ivory flex items-center gap-2">
                <Swords className="w-4 h-4 text-red-400" />
                <span>Tactical Objective</span>
              </span>
              <span className="font-mono text-xs text-atlas-gold">
                {puzzle.turn === 'w' ? 'White to Move' : 'Black to Move'}
              </span>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              Find the tactical combination that turns the game decisively in your favour. Calculate the full move sequence before executing.
            </p>
          </div>

          {/* Progressive Hint Drawer */}
          <div className="p-4 rounded-xl bg-atlas-card border border-atlas-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-serif text-sm font-bold text-atlas-ivory flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-atlas-gold" />
                <span>Tactical Guidance</span>
              </span>
              <span className="text-[11px] font-mono text-gray-400">
                Hint Level: {hintLevel} / 3
              </span>
            </div>

            {/* Hint Layers Display */}
            {hintLevel >= 1 && (
              <div className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-amber-200 animate-fadeIn">
                <strong className="text-atlas-gold block text-[11px]">Hint 1 (Motif):</strong>
                {puzzle.hint1}
              </div>
            )}

            {hintLevel >= 2 && (
              <div className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-teal-200 animate-fadeIn">
                <strong className="text-teal-400 block text-[11px]">Hint 2 (Target Square/Piece):</strong>
                {puzzle.hint2}
              </div>
            )}

            {hintLevel >= 3 && (
              <div className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-rose-200 animate-fadeIn">
                <strong className="text-rose-400 block text-[11px]">Hint 3 (Candidate Move):</strong>
                {puzzle.hint3}
              </div>
            )}

            {/* Hint Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                disabled={hintLevel >= 3 || isSolved}
                onClick={handleProgressiveHint}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border transition ${
                  hintLevel < 3 && !isSolved
                    ? 'bg-atlas-panel border-atlas-gold/40 text-atlas-gold hover:bg-atlas-gold/15'
                    : 'opacity-40 cursor-not-allowed border-atlas-border text-gray-500'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{hintLevel === 0 ? 'Request Hint' : `Next Hint (${hintLevel + 1}/3)`}</span>
              </button>

              <button
                disabled={isSolved}
                onClick={handleRevealSolution}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition ${
                  !isSolved
                    ? 'bg-atlas-panel border-atlas-border text-gray-400 hover:text-atlas-ivory hover:border-atlas-border/80'
                    : 'opacity-40 cursor-not-allowed border-atlas-border text-gray-600'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Reveal</span>
              </button>
            </div>
          </div>

          {/* Quick Drill Selector list */}
          <div className="p-4 rounded-xl bg-atlas-card border border-atlas-border space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim">
              All Tactical Drills
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {VERIFIED_TACTICAL_PUZZLES.map((pz, idx) => {
                const isActive = puzzleIndex === idx;
                return (
                  <button
                    key={pz.id}
                    onClick={() => loadPuzzle(idx)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs text-left transition border ${
                      isActive
                        ? 'bg-red-500/15 border-red-500/40 text-red-300 font-bold'
                        : 'bg-atlas-panel/50 border-atlas-border text-gray-300 hover:bg-atlas-panel'
                    }`}
                  >
                    <span>{pz.title}</span>
                    <span className="font-mono text-[10px] text-gray-400">{pz.motif}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
