// EndgameSolverView — Phase 3 Module C
// Interactive playable endgame mastery trainer with branching validation,
// 5-level progressive hints, Phaser visual teaching overlays, and progress tracking.

import React, { useEffect, useRef, useState } from 'react';
import {
  Castle,
  Play,
  RotateCcw,
  Lightbulb,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Trophy,
  BookOpen,
  Eye,
  Cpu,
} from 'lucide-react';
import { ENDGAME_LESSONS } from '../../content/endgameLessons';
import { EndgameCategory, EndgameLesson, EndgameProgressEntry } from '../../types/endgame';
import { useEndgameLesson } from '../../hooks/useEndgameLesson';
import { useChessState } from '../../hooks/useChessState';
import { sessionManager } from '../../services/ChessController';
import { audioManager } from '../../services/AudioManager';
import { boardOverlayService } from '../../services/BoardOverlayService';
import { learningReviewService } from '../../services/review/LearningReviewService';
import { dailyStudyPlannerService } from '../../services/missions/DailyStudyPlannerService';
import { PhaserGameContainer } from '../game/PhaserGameContainer';
import { EngineAnalysisPanel } from '../engine/EngineAnalysisPanel';

interface EndgameSolverViewProps {
  onNavigateToBoard?: () => void;
}

const HINT_LEVEL_LABELS: Record<number, string> = {
  1: 'Level 1 · Strategic Objective',
  2: 'Level 2 · Key Squares',
  3: 'Level 3 · Piece & Plan',
  4: 'Level 4 · Candidate Move',
  5: 'Level 5 · Full Continuation',
};

const LessonCard: React.FC<{
  lesson: EndgameLesson;
  progress?: EndgameProgressEntry;
  isActive: boolean;
  onClick: () => void;
}> = ({ lesson, progress, isActive, onClick }) => {
  const mastered = progress?.masteryStatus === 'mastered';
  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-3.5 rounded-xl border transition-all ${
        isActive
          ? 'bg-atlas-card border-blue-500/50 ring-1 ring-blue-500/25 shadow-md'
          : 'bg-atlas-panel/70 border-atlas-border hover:bg-atlas-card'
      }`}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 font-bold">
          {lesson.category}
        </span>
        <div className="flex items-center gap-1.5">
          {mastered && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              Mastered
            </span>
          )}
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-atlas-panel border border-atlas-border text-gray-400">
            {lesson.difficulty}
          </span>
        </div>
      </div>

      <h3 className="font-serif text-sm font-bold text-atlas-ivory mb-0.5">{lesson.title}</h3>
      <p className="text-[11px] text-gray-400 line-clamp-1">{lesson.technique}</p>

      <div className="flex items-center justify-between pt-2 mt-2 border-t border-atlas-border/50 text-[11px]">
        <span className="font-mono text-gray-500">
          {progress && progress.attempts > 0
            ? `${progress.accuracyPercent}% acc · ${progress.completions} wins`
            : `${Object.keys(lesson.nodes).length} positions`}
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-blue-400" />
      </div>
    </button>
  );
};

export const EndgameSolverView: React.FC<EndgameSolverViewProps> = () => {
  const {
    lessonState,
    currentNode,
    progressMap,
    startLesson,
    validateMove,
    requestProgressiveHint,
  } = useEndgameLesson();

  const endgameController = sessionManager.getSession('endgame');
  const chessState = useChessState(endgameController);

  const [categoryFilter, setCategoryFilter] = useState<'All' | EndgameCategory>('All');
  const [selectedLesson, setSelectedLesson] = useState<EndgameLesson>(ENDGAME_LESSONS[0]);
  const [hintDisplay, setHintDisplay] = useState<{ level: number; text: string } | null>(null);
  const [lastFeedback, setLastFeedback] = useState<string>('');
  const [feedbackType, setFeedbackType] = useState<'correct' | 'incorrect' | 'info'>('info');
  const [showTeachingOverlays, setShowTeachingOverlays] = useState<boolean>(true);
  const [showEngineAssist, setShowEngineAssist] = useState<boolean>(false);

  const processedFenRef = useRef<string>(ENDGAME_LESSONS[0].initialFen);
  const isProgrammaticRef = useRef<boolean>(false);

  const configureBoardForLesson = (lesson: EndgameLesson, interactive: boolean) => {
    isProgrammaticRef.current = true;
    const playerChar = lesson.playerColor === 'white' ? 'w' : 'b';
    endgameController.loadFen(lesson.initialFen, false);
    endgameController.setOrientation(lesson.playerColor);
    endgameController.setInteractiveColor(playerChar);
    endgameController.setInteractionLocked(!interactive);
    sessionManager.setActiveSession('endgame');
    processedFenRef.current = endgameController.getState().fen;
    isProgrammaticRef.current = false;
  };

  // Mount: load initial lesson cleanly
  useEffect(() => {
    configureBoardForLesson(selectedLesson, true);
    startLesson(selectedLesson);
    setLastFeedback(selectedLesson.objectiveDescription);
    setFeedbackType('info');
    return () => {
      boardOverlayService.clearPositionOverlays();
    };
  }, []);

  // Push teaching overlays from current node whenever node or overlay toggle changes
  useEffect(() => {
    if (!showTeachingOverlays || !currentNode || !lessonState) {
      boardOverlayService.setSquareMarkers([]);
      boardOverlayService.setStrategicAnnotations([]);
      boardOverlayService.setVariationArrow(null, null);
      return;
    }

    boardOverlayService.setSquareMarkers(currentNode.teachingMarkers ?? []);
    boardOverlayService.setStrategicAnnotations(currentNode.teachingAnnotations ?? []);
    const arrow = currentNode.teachingArrows?.[0];
    boardOverlayService.setVariationArrow(arrow?.from ?? null, arrow?.to ?? null, arrow?.label);
  }, [currentNode, lessonState, showTeachingOverlays]);

  // Listen to player moves made on the Phaser chessboard
  useEffect(() => {
    const unsub = endgameController.subscribe((state) => {
      if (isProgrammaticRef.current) return;
      if (!lessonState || lessonState.status === 'complete' || lessonState.status === 'idle') return;
      if (state.historySan.length === 0) return;
      if (state.fen === processedFenRef.current) return;

      const playerChar = selectedLesson.playerColor === 'white' ? 'w' : 'b';
      // Player just made a move, so board turn transitioned away from playerChar (or mate/promo occurred)
      if (state.turn === playerChar && !state.isGameOver) return;

      const lastMoveSan = state.historySan[state.historySan.length - 1];
      if (!lastMoveSan) return;

      const prevFen = processedFenRef.current;
      const result = validateMove(lastMoveSan, prevFen);

      if (result.valid) {
        processedFenRef.current = result.expectedFenAfterMove;
        setFeedbackType('correct');
        setLastFeedback(result.explanation);
        setHintDisplay(null);

        if (result.completed) {
          audioManager.play('success');
          endgameController.setInteractionLocked(true);
          learningReviewService.recordOutcome(
            'endgame',
            selectedLesson.id,
            hintDisplay ? 'correct-hinted' : 'correct-independent'
          );
          dailyStudyPlannerService.recordStudyEvent({
            type: 'lesson-completed',
            lessonId: selectedLesson.id,
            domain: 'endgames',
            independent: !hintDisplay,
          });
          return;
        }

        if (result.opponentResponse) {
          endgameController.setInteractionLocked(true);
          const replySan = result.opponentResponse;
          setTimeout(() => {
            isProgrammaticRef.current = true;
            endgameController.makeSanMove(replySan, true);
            processedFenRef.current = endgameController.getState().fen;
            isProgrammaticRef.current = false;
            endgameController.setInteractionLocked(false);
          }, 480);
        }
      } else {
        audioManager.play('failure');
        setFeedbackType('incorrect');
        setLastFeedback(result.hint);

        setTimeout(() => {
          isProgrammaticRef.current = true;
          endgameController.undo(false);
          processedFenRef.current = endgameController.getState().fen;
          isProgrammaticRef.current = false;
        }, 380);
      }
    });

    return unsub;
  }, [lessonState, selectedLesson, validateMove, endgameController]);

  const handleSelectLesson = (lesson: EndgameLesson) => {
    setSelectedLesson(lesson);
    configureBoardForLesson(lesson, true);
    startLesson(lesson);
    setHintDisplay(null);
    setLastFeedback(lesson.objectiveDescription);
    setFeedbackType('info');
  };

  const handleReset = () => {
    configureBoardForLesson(selectedLesson, true);
    startLesson(selectedLesson);
    setHintDisplay(null);
    setLastFeedback(selectedLesson.objectiveDescription);
    setFeedbackType('info');
  };

  const handleShowHint = () => {
    const res = requestProgressiveHint();
    setHintDisplay({ level: res.level, text: res.text });

    if (res.importantSquares.length > 0 && showTeachingOverlays) {
      boardOverlayService.setSquareMarkers(
        res.importantSquares.map((sq) => ({ square: sq, color: 'gold', style: 'ring' }))
      );
    }
    if (res.candidateUci && showTeachingOverlays) {
      boardOverlayService.setVariationArrow(res.candidateUci.from, res.candidateUci.to, 'hint');
    }
  };

  const filteredLessons =
    categoryFilter === 'All'
      ? ENDGAME_LESSONS
      : ENDGAME_LESSONS.filter((l) => l.category === categoryFilter);

  const isComplete = lessonState?.status === 'complete';
  const currentProgress = progressMap[selectedLesson.id];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-400 mb-1">
            <Castle className="w-4 h-4" />
            <span>ENDGAME CITADEL • INTERACTIVE TECHNIQUE SOLVER</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">Endgame Mastery</h1>
          <p className="text-xs text-gray-400 mt-1">
            Execute theoretical King & Pawn, Rook, and Checkmate techniques directly on the board with branching validation.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {(['All', 'King & Pawn', 'Rook Endgames', 'Checkmate Training'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                categoryFilter === cat
                  ? 'bg-blue-500/20 border-blue-500/50 text-blue-300 font-semibold'
                  : 'bg-atlas-panel border-atlas-border text-gray-400 hover:text-atlas-ivory'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left — Lesson Collection (3 cols) */}
        <div className="lg:col-span-3 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
          <div className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim px-1">
            Drills ({filteredLessons.length})
          </div>
          {filteredLessons.map((lesson) => (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              progress={progressMap[lesson.id]}
              isActive={selectedLesson.id === lesson.id}
              onClick={() => handleSelectLesson(lesson)}
            />
          ))}
        </div>

        {/* Center — Phaser Chessboard + Live Feedback (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center space-y-3">
          <PhaserGameContainer className="w-full" />

          {(lastFeedback || isComplete) && (
            <div
              className={`w-full max-w-[620px] p-3.5 rounded-xl border flex items-start gap-3 text-xs leading-relaxed ${
                isComplete
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : feedbackType === 'correct'
                  ? 'bg-blue-500/15 border-blue-500/40 text-blue-200'
                  : feedbackType === 'incorrect'
                  ? 'bg-red-500/15 border-red-500/40 text-red-200'
                  : 'bg-atlas-panel border-atlas-border text-gray-300'
              }`}
            >
              {isComplete ? (
                <Trophy className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
              ) : feedbackType === 'correct' ? (
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-blue-400" />
              ) : feedbackType === 'incorrect' ? (
                <XCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
              ) : (
                <BookOpen className="w-4 h-4 mt-0.5 shrink-0 text-atlas-gold" />
              )}
              <span>{isComplete ? lessonState?.feedback : lastFeedback}</span>
            </div>
          )}

          {hintDisplay && (
            <div className="w-full max-w-[620px] p-3.5 bg-amber-500/10 border border-amber-500/35 rounded-xl text-xs text-amber-200 space-y-1">
              <div className="font-mono text-[10px] uppercase text-amber-400 font-bold flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{HINT_LEVEL_LABELS[hintDisplay.level] || `Hint ${hintDisplay.level}`}</span>
              </div>
              <p className="leading-relaxed">{hintDisplay.text}</p>
            </div>
          )}
        </div>

        {/* Right — Concept, Controls & Progress (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 font-bold">
                  {selectedLesson.technique}
                </span>
                <h2 className="font-serif text-lg font-bold text-atlas-ivory mt-1.5">
                  {selectedLesson.title}
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Play as <span className="capitalize text-atlas-ivory font-semibold">{selectedLesson.playerColor}</span>
                </p>
              </div>
            </div>

            <div className="p-3 bg-atlas-panel rounded-lg border border-atlas-border text-xs text-gray-300 leading-relaxed">
              {selectedLesson.conceptExplanation}
            </div>

            {/* Progress & Accuracy Stats */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-lg bg-atlas-panel border border-atlas-border">
                <div className="text-[10px] font-mono text-gray-500">Steps Done</div>
                <div className="font-mono font-bold text-atlas-ivory mt-0.5">
                  {lessonState?.stepsCompleted ?? 0}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-atlas-panel border border-atlas-border">
                <div className="text-[10px] font-mono text-gray-500">Accuracy</div>
                <div className="font-mono font-bold text-emerald-400 mt-0.5">
                  {currentProgress ? `${currentProgress.accuracyPercent}%` : '—'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-atlas-panel border border-atlas-border">
                <div className="text-[10px] font-mono text-gray-500">Hints</div>
                <div className="font-mono font-bold text-amber-400 mt-0.5">
                  {lessonState?.hintsUsed ?? 0} / 5
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
              {!isComplete ? (
                <button
                  onClick={handleShowHint}
                  disabled={(lessonState?.hintLevel ?? 0) >= 5}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition disabled:opacity-40"
                >
                  <Lightbulb className="w-4 h-4" />
                  <span>
                    {(lessonState?.hintLevel ?? 0) === 0
                      ? 'Request Progressive Hint (1/5)'
                      : `Next Hint Level (${Math.min(5, (lessonState?.hintLevel ?? 0) + 1)}/5)`}
                  </span>
                </button>
              ) : (
                <button
                  onClick={handleReset}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 text-white text-xs font-bold hover:brightness-110 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Replay Drill</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleReset}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-atlas-border text-xs font-medium text-gray-300 hover:bg-atlas-hover transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restart Drill</span>
                </button>

                <button
                  onClick={() => setShowTeachingOverlays((v) => !v)}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition ${
                    showTeachingOverlays
                      ? 'bg-teal-500/15 border-teal-500/40 text-teal-300'
                      : 'border-atlas-border text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Visual Guides</span>
                </button>
              </div>

              <button
                onClick={() => setShowEngineAssist((v) => !v)}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-atlas-border text-xs font-medium text-gray-400 hover:text-teal-300 hover:border-teal-500/40 transition"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>{showEngineAssist ? 'Hide' : 'Verify with'} Stockfish Analysis</span>
              </button>
            </div>

            <div className="text-[10px] text-gray-500 font-mono border-t border-atlas-border/60 pt-2">
              Sources: {selectedLesson.sources.join(' · ')}
            </div>
          </div>

          {showEngineAssist && <EngineAnalysisPanel currentFen={chessState.fen} />}
        </div>
      </div>
    </div>
  );
};
