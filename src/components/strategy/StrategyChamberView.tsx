// StrategyChamberView — Phase 4 Module B
// Interactive visual positional & strategic learning world using BoardOverlayService + 'strategy' session.

import React, { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  ChevronRight,
  Eye,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { STRATEGY_LESSONS } from '../../content/strategyLessons';
import { StrategyCategory, StrategyLesson, CandidateStrategicPlan } from '../../types/strategy';
import { sessionManager } from '../../services/ChessController';
import { boardOverlayService } from '../../services/BoardOverlayService';
import { strategyProgressService } from '../../services/StrategyProgressService';
import { learningReviewService } from '../../services/review/LearningReviewService';
import { dailyStudyPlannerService } from '../../services/missions/DailyStudyPlannerService';
import { useChessState } from '../../hooks/useChessState';
import { PhaserGameContainer } from '../game/PhaserGameContainer';
import { BoardOverlayControls } from '../engine/BoardOverlayControls';

const CATEGORIES: ('All' | StrategyCategory)[] = [
  'All',
  'Pawn Structures',
  'Weak and Strong Squares',
  'Files and Diagonals',
  'Piece Activity',
  'Positional Plans',
  'Positional Evaluation',
];

export const StrategyChamberView: React.FC = () => {
  const strategyController = sessionManager.getSession('strategy');
  const gameState = useChessState(strategyController);

  const [categoryFilter, setCategoryFilter] = useState<'All' | StrategyCategory>('All');
  const [selectedLesson, setSelectedLesson] = useState<StrategyLesson>(STRATEGY_LESSONS[0]);
  const [selectedPlan, setSelectedPlan] = useState<CandidateStrategicPlan | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [exerciseStatus, setExerciseStatus] = useState<'active' | 'solved' | 'try-again'>('active');
  const [feedback, setFeedback] = useState<string>('');
  const [progressMap, setProgressMap] = useState(() => strategyProgressService.getAll());

  const filteredLessons = useMemo(
    () =>
      categoryFilter === 'All'
        ? STRATEGY_LESSONS
        : STRATEGY_LESSONS.filter((l) => l.category === categoryFilter),
    [categoryFilter]
  );

  // Sync progress subscription
  useEffect(() => {
    const unsub = strategyProgressService.subscribe(() => {
      setProgressMap(strategyProgressService.getAll());
    });
    return () => {
      unsub();
      boardOverlayService.clearPositionOverlays();
    };
  }, []);

  // Load selected lesson onto isolated 'strategy' session + apply visual annotations
  const loadLessonOnBoard = (lesson: StrategyLesson) => {
    sessionManager.setActiveSession('strategy');
    strategyController.setInteractionLocked(false);
    strategyController.setInteractiveColor(lesson.playerColor);
    strategyController.setOrientation(lesson.playerColor === 'w' ? 'white' : 'black');
    strategyController.loadFen(lesson.startingFen, false);

    boardOverlayService.clearPositionOverlays();
    boardOverlayService.setStrategicAnnotations(lesson.visualAnnotations.annotations);
    boardOverlayService.setSquareMarkers(lesson.visualAnnotations.markers);
    const best = lesson.visualAnnotations.arrows.find((a) => a.kind === 'best');
    const cand = lesson.visualAnnotations.arrows.filter((a) => a.kind !== 'best');
    boardOverlayService.setEngineAnalysis(
      {
        depth: 0,
        bestMoveUci: best ? `${best.from}${best.to}` : undefined,
        bestMoveSan: best?.label,
        pvUci: [],
        pvSan: [],
        candidateLines: cand.map((a, i) => ({
          multipv: i + 2,
          depth: 0,
          moveUci: `${a.from}${a.to}`,
          moveSan: a.label,
          pvUci: [`${a.from}${a.to}`],
          pvSan: [a.label ?? ''],
        })),
      },
      null
    );

    setExerciseStatus('active');
    setFeedback('');
    setShowHint(false);
    setSelectedPlan(null);
  };

  useEffect(() => {
    loadLessonOnBoard(selectedLesson);
  }, [selectedLesson]);

  // Evaluate user board move against lesson exercise goals
  useEffect(() => {
    if (exerciseStatus === 'solved') return;
    const history = gameState.moveHistory;
    if (history.length === 0) return;

    const lastMove = history[history.length - 1];
    if (lastMove.color !== selectedLesson.playerColor) return;

    const accepted = selectedLesson.exercise.acceptableMoves.some(
      (m) => m.toLowerCase() === lastMove.san.toLowerCase()
    );

    if (accepted) {
      setExerciseStatus('solved');
      setFeedback(selectedLesson.exercise.successFeedback);
      strategyController.setInteractionLocked(true);
      strategyProgressService.markAttempt(selectedLesson.id, true, selectedPlan?.id);
      learningReviewService.recordOutcome(
        'strategy',
        selectedLesson.id,
        showHint ? 'correct-hinted' : 'correct-independent'
      );
      dailyStudyPlannerService.recordStudyEvent({
        type: 'lesson-completed',
        lessonId: selectedLesson.id,
        domain: 'strategy',
        independent: !showHint,
      });
    } else {
      setExerciseStatus('try-again');
      setFeedback(
        `Played ${lastMove.san}. That move doesn’t target the key strategic objective here — resetting position so you can try another idea.`
      );
      strategyProgressService.markAttempt(selectedLesson.id, false, selectedPlan?.id);
      setTimeout(() => {
        strategyController.loadFen(selectedLesson.startingFen, false);
      }, 650);
    }
  }, [gameState.moveHistory, selectedLesson, exerciseStatus]);

  const handlePlayPlanDemo = (plan: CandidateStrategicPlan) => {
    setSelectedPlan(plan);
    if (!plan.demoMoves || plan.demoMoves.length === 0) return;
    strategyController.loadFen(selectedLesson.startingFen, false);
    plan.demoMoves.forEach((san, idx) => {
      setTimeout(() => {
        strategyController.makeSanMove(san, true);
      }, (idx + 1) * 500);
    });
  };

  const completedCount = Object.values(progressMap).filter((p) => p.completed).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-indigo-400 mb-1">
            <Brain className="w-4 h-4" />
            <span>THE STRATEGY CHAMBER • POSITIONAL MASTERY</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">
            Positional & Strategic Concepts
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Evaluate imbalances, spot weak squares and outposts, and execute masterplans visually.
          </p>
        </div>

        <div className="px-4 py-2 rounded-xl bg-atlas-card border border-atlas-border text-xs font-mono">
          Completed: <strong className="text-indigo-300">{completedCount}</strong> / {STRATEGY_LESSONS.length} Lessons
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
              categoryFilter === cat
                ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-300 font-bold'
                : 'bg-atlas-card border-atlas-border text-gray-300 hover:bg-atlas-hover'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left — Curriculum Selector (3 cols) */}
        <div className="lg:col-span-3 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
          {filteredLessons.map((lesson) => {
            const isSelected = lesson.id === selectedLesson.id;
            const done = progressMap[lesson.id]?.completed;
            return (
              <button
                key={lesson.id}
                onClick={() => setSelectedLesson(lesson)}
                className={`w-full text-left p-3.5 rounded-xl border transition ${
                  isSelected
                    ? 'bg-atlas-card border-indigo-400/60 ring-1 ring-indigo-500/30 shadow-md'
                    : 'bg-atlas-panel/70 border-atlas-border hover:bg-atlas-card'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className="text-indigo-300">{lesson.category}</span>
                  {done ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Done
                    </span>
                  ) : (
                    <span className="text-gray-500">{lesson.difficulty}</span>
                  )}
                </div>
                <div className="font-serif text-sm font-bold text-atlas-ivory mb-1">{lesson.name}</div>
                <div className="flex items-center justify-between text-[11px] text-gray-400">
                  <span>Key squares: {lesson.importantSquares.join(', ')}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Center — Visual Interactive Chessboard (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center space-y-3">
          <PhaserGameContainer className="w-full" />

          <div className="w-full flex items-center justify-between p-3 rounded-xl bg-atlas-card border border-atlas-border text-xs">
            <span className="text-gray-300 font-medium">{selectedLesson.exercise.prompt}</span>
            <button
              onClick={() => loadLessonOnBoard(selectedLesson)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-atlas-panel border border-atlas-border text-gray-300 hover:text-atlas-gold shrink-0 ml-2"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          {feedback && (
            <div
              className={`w-full p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                exerciseStatus === 'solved'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-200'
              }`}
            >
              {exerciseStatus === 'solved' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              <span>{feedback}</span>
            </div>
          )}

          {showHint && (
            <div className="w-full p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex gap-2">
              <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{selectedLesson.exercise.hint}</span>
            </div>
          )}
        </div>

        {/* Right — Core Concept, Candidate Plans & Visual Overlay Controls (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                {selectedLesson.category}
              </span>
              <span className="text-[10px] font-mono text-gray-500">
                {selectedLesson.verificationStatus}
              </span>
            </div>

            <h2 className="font-serif text-lg font-bold text-atlas-ivory">{selectedLesson.name}</h2>
            <p className="text-xs text-gray-300 leading-relaxed">{selectedLesson.coreConcept}</p>

            <div className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border text-xs">
              <div className="font-bold text-indigo-300 mb-0.5">Strategic Objective</div>
              <p className="text-gray-300">{selectedLesson.strategicObjective}</p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowHint((h) => !h)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-amber-500/30 text-xs font-semibold text-amber-300 hover:bg-amber-500/10 transition"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
              </button>
              <button
                onClick={() => loadLessonOnBoard(selectedLesson)}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-atlas-border text-xs text-gray-300 hover:bg-atlas-hover"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Refresh Overlays</span>
              </button>
            </div>
          </div>

          {/* Candidate Strategic Plans Comparator */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-2.5">
            <div className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-atlas-gold" />
              <span>Compare Candidate Plans</span>
            </div>

            <div className="space-y-2">
              {selectedLesson.candidatePlans.map((plan) => {
                const isChosen = selectedPlan?.id === plan.id;
                return (
                  <div
                    key={plan.id}
                    onClick={() => setSelectedPlan(plan)}
                    className={`p-3 rounded-lg border cursor-pointer transition text-xs space-y-1.5 ${
                      isChosen
                        ? 'bg-atlas-panel border-atlas-gold/50'
                        : 'bg-atlas-panel/50 border-atlas-border hover:bg-atlas-panel'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-atlas-ivory">{plan.label}</span>
                      {plan.demoMoves && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePlayPlanDemo(plan);
                          }}
                          className="px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 text-[10px] font-mono flex items-center gap-1 shrink-0"
                        >
                          <Play className="w-2.5 h-2.5 fill-current" /> Demo
                        </button>
                      )}
                    </div>
                    {isChosen && (
                      <div className="pt-1 border-t border-atlas-border/50 space-y-1">
                        <span
                          className={`inline-block text-[10px] font-mono uppercase font-bold ${
                            plan.verdict === 'recommended'
                              ? 'text-emerald-400'
                              : plan.verdict === 'reasonable'
                              ? 'text-sky-300'
                              : 'text-red-400'
                          }`}
                        >
                          {plan.verdict}
                        </span>
                        <p className="text-gray-300 leading-relaxed">{plan.reasoning}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <BoardOverlayControls compact />
        </div>
      </div>
    </div>
  );
};
