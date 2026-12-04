// ReviewCentreView — Phase 6 Module A
// Unified spaced-repetition training hub connecting Openings, Tactics, Endgames,
// Strategy, Checkmates, and Personal Repertoire onto an isolated 'review' Phaser session.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lightbulb,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { sessionManager } from '../../services/ChessController';
import { useChessState } from '../../hooks/useChessState';
import { PhaserGameContainer } from '../game/PhaserGameContainer';
import { learningReviewService } from '../../services/review/LearningReviewService';
import { dailyStudyPlannerService } from '../../services/missions/DailyStudyPlannerService';
import { audioManager } from '../../services/AudioManager';
import {
  LearningReview,
  ReviewContentType,
  ReviewOutcome,
  ReviewQueueStatus,
} from '../../types/review';

const CATEGORY_TABS: { id: 'all' | ReviewContentType; label: string }[] = [
  { id: 'all', label: 'All Queues' },
  { id: 'tactic', label: 'Tactics' },
  { id: 'endgame', label: 'Endgames' },
  { id: 'strategy', label: 'Strategy' },
  { id: 'checkmate', label: 'Checkmates' },
  { id: 'opening', label: 'Openings' },
  { id: 'repertoire', label: 'Repertoire' },
];

const STATUS_FILTERS: { id: 'due' | 'overdue' | 'all' | ReviewQueueStatus; label: string }[] = [
  { id: 'due', label: 'Due Now' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'new', label: 'New' },
  { id: 'learning', label: 'Learning' },
  { id: 'review', label: 'Review' },
  { id: 'mastered', label: 'Mastered' },
  { id: 'all', label: 'Catalog' },
];

export const ReviewCentreView: React.FC = () => {
  const reviewController = sessionManager.getSession('review');
  const gameState = useChessState(reviewController);

  const [categoryFilter, setCategoryFilter] = useState<'all' | ReviewContentType>('all');
  const [statusFilter, setStatusFilter] = useState<'due' | 'overdue' | 'all' | ReviewQueueStatus>('due');
  const [reviews, setReviews] = useState<LearningReview[]>(() => learningReviewService.getAllReviews());
  const [activeIndex, setActiveIndex] = useState(0);
  const [hintShown, setHintShown] = useState(false);
  const [hadWrongMove, setHadWrongMove] = useState(false);
  const [roundDone, setRoundDone] = useState(false);
  const [completedReviewItem, setCompletedReviewItem] = useState<LearningReview | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const lastProcessedMoveCountRef = useRef(0);

  useEffect(() => {
    const unsub = learningReviewService.subscribe(setReviews);
    return () => unsub();
  }, []);

  const summary = useMemo(() => learningReviewService.getSummary(), [reviews]);
  const queue = useMemo(
    () => learningReviewService.getDueQueue(categoryFilter, statusFilter),
    [reviews, categoryFilter, statusFilter]
  );

  const activeItem: LearningReview | undefined =
    completedReviewItem ?? queue[Math.min(activeIndex, Math.max(0, queue.length - 1))];

  const loadItem = (item: LearningReview | undefined) => {
    sessionManager.setActiveSession('review');
    setHintShown(false);
    setHadWrongMove(false);
    setRoundDone(false);
    lastProcessedMoveCountRef.current = 0;

    if (!item) {
      reviewController.setInteractionLocked(true);
      reviewController.loadFen('8/8/8/8/8/8/8/8 w - - 0 1', false);
      setFeedback({ type: 'info', text: 'No items match this filter right now. Try switching category or status.' });
      return;
    }

    const chess = new Chess(item.fen);
    reviewController.setInteractionLocked(false);
    reviewController.setInteractiveColor(chess.turn());
    reviewController.setOrientation(item.orientation);
    reviewController.loadFen(item.fen, false);
    setFeedback({
      type: 'info',
      text: `${chess.turn() === 'w' ? 'White' : 'Black'} to move — recall the key idea from ${item.subtitle}.`,
    });
  };

  useEffect(() => {
    if (completedReviewItem) return;
    loadItem(activeItem);
  }, [activeItem?.id, completedReviewItem]);

  // Evaluate moves played on the Review Centre board
  useEffect(() => {
    if (!activeItem || roundDone) return;
    if (gameState.moveHistory.length <= lastProcessedMoveCountRef.current) return;

    lastProcessedMoveCountRef.current = gameState.moveHistory.length;
    const lastMove = gameState.moveHistory[gameState.moveHistory.length - 1];
    if (!lastMove) return;

    const normalizedSan = lastMove.san.replace(/[+#?!]/g, '').toLowerCase();
    const isCorrect = activeItem.acceptableSanList.some(
      (s) => s.replace(/[+#?!]/g, '').toLowerCase() === normalizedSan
    );

    if (isCorrect) {
      const outcome: ReviewOutcome = hintShown
        ? 'correct-hinted'
        : hadWrongMove
        ? 'partial'
        : 'correct-independent';

      const updated = learningReviewService.recordOutcome(
        activeItem.contentType,
        activeItem.contentId,
        outcome
      );

      dailyStudyPlannerService.recordStudyEvent({
        type: 'review-completed',
        itemId: activeItem.id,
        domain: activeItem.domain,
        outcome:
          outcome === 'correct-independent'
            ? 'independent'
            : outcome === 'correct-hinted'
            ? 'hinted'
            : 'partial',
      });

      audioManager.play('success');
      setRoundDone(true);
      setCompletedReviewItem(updated ?? activeItem);
      reviewController.setInteractionLocked(true);
      setFeedback({
        type: 'success',
        text: `Recall complete (${outcome.replace('-', ' ')})! Next review scheduled in ${
          updated?.intervalDays ?? 1
        } day${updated?.intervalDays === 1 ? '' : 's'}.`,
      });
    } else {
      setHadWrongMove(true);
      audioManager.play('failure');
      setFeedback({
        type: 'error',
        text: `${lastMove.san} is legal, but not the target continuation. Try again or request a hint.`,
      });
      setTimeout(() => {
        reviewController.undo(false);
        lastProcessedMoveCountRef.current = reviewController.getState().moveHistory.length;
      }, 450);
    }
  }, [gameState.fen, gameState.moveHistory.length, activeItem, roundDone, hintShown, hadWrongMove]);

  const handleMarkOutcomeManual = (outcome: ReviewOutcome) => {
    if (!activeItem) return;
    if (outcome !== 'abandoned' && !roundDone) {
      const updated = learningReviewService.recordOutcome(
        activeItem.contentType,
        activeItem.contentId,
        outcome
      );
      if (outcome !== 'incorrect') {
        dailyStudyPlannerService.recordStudyEvent({
          type: 'review-completed',
          itemId: activeItem.id,
          domain: activeItem.domain,
          outcome: 'incorrect',
        });
      }
      setRoundDone(true);
      setFeedback({
        type: outcome === 'incorrect' ? 'error' : 'info',
        text:
          outcome === 'incorrect'
            ? `Recorded lapse — reset interval to ${updated?.intervalDays ?? 1}d for prompt re-testing.`
            : 'Session paused safely.',
      });
    } else {
      learningReviewService.recordOutcome(activeItem.contentType, activeItem.contentId, 'abandoned');
    }

    if (queue.length > 1) {
      setActiveIndex((prev) => (prev + 1) % queue.length);
    }
  };

  const handleNext = () => {
    setCompletedReviewItem(null);
    if (queue.length === 0) return;
    setActiveIndex((prev) => (completedReviewItem ? prev % Math.max(1, queue.length) : (prev + 1) % queue.length));
  };

  return (
    <div data-testid="review-centre-view" className="p-5 max-w-7xl mx-auto space-y-4 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-atlas-gold mb-1">
            <Brain className="w-4 h-4" />
            <span>UNIFIED ADAPTIVE REVIEW CENTRE • SM-2 SPACED REPETITION</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">
            Daily Recall & Spaced Repetition
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Reinforce tactics, endgames, strategic plans, checkmate motifs, and openings just before you forget them.
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="px-3 py-2 rounded-xl bg-atlas-card border border-atlas-border">
            <div className="text-[10px] font-mono text-gray-400">DUE</div>
            <div data-testid="review-due-count" className="text-base font-bold text-atlas-gold font-mono">
              {summary.dueCount}
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-atlas-card border border-atlas-border">
            <div className="text-[10px] font-mono text-gray-400">OVERDUE</div>
            <div className="text-base font-bold text-rose-300 font-mono">{summary.overdueCount}</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-atlas-card border border-atlas-border">
            <div className="text-[10px] font-mono text-gray-400">LEARNING</div>
            <div className="text-base font-bold text-sky-300 font-mono">{summary.learningCount}</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-atlas-card border border-atlas-border">
            <div className="text-[10px] font-mono text-gray-400">MASTERED</div>
            <div className="text-base font-bold text-emerald-400 font-mono">{summary.masteredCount}</div>
          </div>
        </div>
      </div>

      {/* Category & Status Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              data-testid={`review-cat-${tab.id}`}
              onClick={() => {
                setCompletedReviewItem(null);
                setCategoryFilter(tab.id);
                setActiveIndex(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                categoryFilter === tab.id
                  ? 'bg-atlas-gold/20 border-atlas-gold/50 text-atlas-gold'
                  : 'bg-atlas-card border-atlas-border text-gray-400 hover:text-gray-200'
              }`}
            >
              {tab.label}
              {tab.id !== 'all' && summary.dueByType[tab.id] > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-atlas-bg text-[10px] font-mono">
                  {summary.dueByType[tab.id]}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st.id}
              data-testid={`review-status-${st.id}`}
              onClick={() => {
                setCompletedReviewItem(null);
                setStatusFilter(st.id);
                setActiveIndex(0);
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono border transition ${
                statusFilter === st.id
                  ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                  : 'bg-atlas-panel border-atlas-border text-gray-400 hover:text-gray-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Board & Scheduler Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 flex justify-center">
          <PhaserGameContainer />
        </div>

        <div className="xl:col-span-5 space-y-4">
          {activeItem ? (
            <div className="p-5 rounded-xl bg-atlas-card border border-atlas-border space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-atlas-gold/15 border border-atlas-gold/30 text-atlas-gold">
                    {activeItem.contentType} • {activeItem.status}
                  </span>
                  <h2 data-testid="review-active-title" className="font-serif text-lg font-bold text-atlas-ivory mt-2">
                    {activeItem.title}
                  </h2>
                  <p className="text-xs text-gray-400">{activeItem.subtitle}</p>
                </div>
                <div className="text-right text-[11px] font-mono text-gray-400">
                  <div>Ease {activeItem.easeFactor.toFixed(2)}</div>
                  <div>Interval {activeItem.intervalDays}d</div>
                </div>
              </div>

              {feedback && (
                <div
                  data-testid="review-feedback"
                  className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                    feedback.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                      : feedback.type === 'error'
                      ? 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                      : 'bg-atlas-panel border-atlas-border text-gray-300'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : feedback.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <Clock className="w-4 h-4 shrink-0 mt-0.5 text-atlas-gold" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              {hintShown && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{activeItem.hintText}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => setHintShown(true)}
                  disabled={hintShown || roundDone}
                  className="px-3 py-2 rounded-lg bg-atlas-panel border border-atlas-border text-xs font-medium text-amber-300 hover:border-amber-400/50 disabled:opacity-40 flex items-center gap-1.5"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  Show Hint
                </button>

                <button
                  onClick={() => {
                    setCompletedReviewItem(null);
                    loadItem(activeItem);
                  }}
                  className="px-3 py-2 rounded-lg bg-atlas-panel border border-atlas-border text-xs font-medium text-gray-300 hover:text-white flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Board
                </button>

                <button
                  data-testid="review-mark-lapse"
                  onClick={() => handleMarkOutcomeManual('incorrect')}
                  className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-300 hover:bg-rose-500/20 flex items-center gap-1.5"
                >
                  Needs Re-study
                </button>

                <button
                  data-testid="review-skip-abandon"
                  onClick={() => handleMarkOutcomeManual('abandoned')}
                  className="px-3 py-2 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-400 hover:text-gray-200 flex items-center gap-1.5"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Defer
                </button>

                {roundDone && (
                  <button
                    data-testid="review-next-btn"
                    onClick={handleNext}
                    className="ml-auto px-4 py-2 rounded-lg bg-atlas-gold text-atlas-bg text-xs font-bold hover:brightness-110 flex items-center gap-1.5"
                  >
                    Next Item
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Telemetry breakdown */}
              <div className="pt-3 border-t border-atlas-border/60 grid grid-cols-3 gap-2 text-[11px] font-mono text-gray-400">
                <div>Clean Solves: <strong className="text-emerald-300">{activeItem.independentSolves}</strong></div>
                <div>Hinted: <strong className="text-amber-300">{activeItem.hintedSolves}</strong></div>
                <div>Lapses: <strong className="text-rose-300">{activeItem.lapses}</strong></div>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-atlas-card border border-atlas-border text-center space-y-3">
              <Trophy className="w-10 h-10 text-atlas-gold mx-auto" />
              <h3 className="font-serif text-lg font-bold text-atlas-ivory">Queue Clear!</h3>
              <p className="text-xs text-gray-400">
                All matching scheduled reviews are complete. Switch to Catalog or train another Academy world.
              </p>
              <button
                onClick={() => setStatusFilter('all')}
                className="px-4 py-2 rounded-lg bg-atlas-gold/15 border border-atlas-gold/40 text-atlas-gold text-xs font-medium"
              >
                Browse Full Catalog ({summary.totalItems})
              </button>
            </div>
          )}

          {/* Queue Preview List */}
          <div className="p-4 rounded-xl bg-atlas-card border border-atlas-border space-y-2 max-h-64 overflow-y-auto">
            <div className="flex items-center justify-between text-xs font-mono text-gray-400 pb-1">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-atlas-gold" />
                Queue Items ({queue.length})
              </span>
            </div>
            {queue.slice(0, 10).map((item, idx) => (
              <button
                key={item.id}
                onClick={() => setActiveIndex(idx)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between transition ${
                  activeItem?.id === item.id
                    ? 'bg-atlas-gold/15 border-atlas-gold/50 text-atlas-ivory'
                    : 'bg-atlas-panel/60 border-atlas-border/60 text-gray-300 hover:border-atlas-border'
                }`}
              >
                <div className="truncate pr-2">
                  <div className="font-medium truncate">{item.title}</div>
                  <div className="text-[10px] font-mono text-gray-400">{item.contentType} • {item.status}</div>
                </div>
                <span className="text-[10px] font-mono text-atlas-gold shrink-0">{item.intervalDays}d</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
