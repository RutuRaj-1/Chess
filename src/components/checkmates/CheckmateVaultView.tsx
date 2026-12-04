// CheckmateVaultView — Phase 4 Module C
// Interactive library of checkmate patterns supporting pattern recognition,
// multi-move tactical execution, mating defence, progressive hints, and solution reveal.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronRight,
  Crown,
  Eye,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Shield,
} from 'lucide-react';
import { CHECKMATE_VAULT_PATTERNS } from '../../content/checkmateVault';
import { CheckmateCategory, CheckmatePatternLesson } from '../../types/checkmate';
import { sessionManager } from '../../services/ChessController';
import { boardOverlayService } from '../../services/BoardOverlayService';
import { checkmateProgressService } from '../../services/CheckmateProgressService';
import { learningReviewService } from '../../services/review/LearningReviewService';
import { dailyStudyPlannerService } from '../../services/missions/DailyStudyPlannerService';
import { audioManager } from '../../services/AudioManager';
import { useChessState } from '../../hooks/useChessState';
import { PhaserGameContainer } from '../game/PhaserGameContainer';

const CATEGORIES: ('All' | CheckmateCategory)[] = [
  'All',
  'Basic Patterns',
  'Recognisable Tactical Mates',
  'Attacking Patterns',
];

export const CheckmateVaultView: React.FC = () => {
  const cmController = sessionManager.getSession('checkmate');
  const gameState = useChessState(cmController);

  const [categoryFilter, setCategoryFilter] = useState<'All' | CheckmateCategory>('All');
  const [selectedPattern, setSelectedPattern] = useState<CheckmatePatternLesson>(
    CHECKMATE_VAULT_PATTERNS[0]
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [isSolved, setIsSolved] = useState(false);
  const [recognizedQuiz, setRecognizedQuiz] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [progressMap, setProgressMap] = useState(() => checkmateProgressService.getAll());
  const isBotRespondingRef = useRef(false);

  const filteredPatterns = useMemo(
    () =>
      categoryFilter === 'All'
        ? CHECKMATE_VAULT_PATTERNS
        : CHECKMATE_VAULT_PATTERNS.filter((p) => p.category === categoryFilter),
    [categoryFilter]
  );

  useEffect(() => {
    const unsub = checkmateProgressService.subscribe(() => {
      setProgressMap(checkmateProgressService.getAll());
    });
    return () => {
      unsub();
      boardOverlayService.clearPositionOverlays();
    };
  }, []);

  const loadPattern = (pattern: CheckmatePatternLesson) => {
    setSelectedPattern(pattern);
    setStepIdx(0);
    setHintLevel(0);
    setIsSolved(false);
    setRecognizedQuiz(null);
    isBotRespondingRef.current = false;

    sessionManager.setActiveSession('checkmate');
    cmController.setInteractionLocked(false);
    cmController.setInteractiveColor(pattern.sideToSolve);
    cmController.setOrientation(pattern.sideToSolve === 'w' ? 'white' : 'black');
    cmController.loadFen(pattern.startingFen, false);

    boardOverlayService.clearPositionOverlays();
    if (pattern.visualAnnotations?.annotations) {
      boardOverlayService.setStrategicAnnotations(pattern.visualAnnotations.annotations);
    }
    if (pattern.visualAnnotations?.markers) {
      boardOverlayService.setSquareMarkers(pattern.visualAnnotations.markers);
    }

    setFeedback({
      type: 'info',
      text: `${pattern.sideToSolve === 'w' ? 'White' : 'Black'} to move (${
        pattern.mode === 'defend-mate' ? 'Defend / Counterattack!' : 'Deliver Checkmate!'
      })`,
    });
  };

  useEffect(() => {
    loadPattern(CHECKMATE_VAULT_PATTERNS[0]);
  }, []);

  const currentStep = selectedPattern.steps[stepIdx];

  // Evaluate moves made on the interactive 'checkmate' session
  useEffect(() => {
    if (isSolved || !currentStep || isBotRespondingRef.current) return;
    if (gameState.moveHistory.length === 0) return;

    const lastMove = gameState.moveHistory[gameState.moveHistory.length - 1];
    if (lastMove.color !== selectedPattern.sideToSolve) return;

    const isMatch = currentStep.acceptableMoves.some(
      (m) => m.toLowerCase() === lastMove.san.toLowerCase()
    );

    if (isMatch) {
      setFeedback({ type: 'success', text: currentStep.explanation });
      if (currentStep.opponentResponse && stepIdx + 1 < selectedPattern.steps.length) {
        isBotRespondingRef.current = true;
        const reply = currentStep.opponentResponse;
        const timer = setTimeout(() => {
          cmController.makeSanMove(reply, true);
          isBotRespondingRef.current = false;
          setStepIdx((i) => i + 1);
        }, 550);
        return () => clearTimeout(timer);
      } else {
        setIsSolved(true);
        cmController.setInteractionLocked(true);
        audioManager.play('success');
        checkmateProgressService.recordSolved(
          selectedPattern.id,
          recognizedQuiz === selectedPattern.patternName
        );
        learningReviewService.recordOutcome(
          'checkmate',
          selectedPattern.id,
          hintLevel === 0 ? 'correct-independent' : 'correct-hinted'
        );
        dailyStudyPlannerService.recordStudyEvent({
          type: 'lesson-completed',
          lessonId: selectedPattern.id,
          domain: 'checkmates',
          independent: hintLevel === 0,
        });
      }
    } else {
      audioManager.play('failure');
      setFeedback({
        type: 'error',
        text: `${lastMove.san} does not execute the mating/defensive sequence. Reverting move.`,
      });
      setTimeout(() => {
        cmController.undo(false);
      }, 450);
    }
  }, [gameState.moveHistory, currentStep, isSolved, selectedPattern]);

  const handleRevealSolution = () => {
    cmController.loadFen(selectedPattern.startingFen, false);
    let delay = 250;
    selectedPattern.steps.forEach((st) => {
      setTimeout(() => {
        cmController.makeSanMove(st.acceptableMoves[0], true);
      }, delay);
      delay += 600;
      if (st.opponentResponse) {
        const rep = st.opponentResponse;
        setTimeout(() => {
          cmController.makeSanMove(rep, true);
        }, delay);
        delay += 600;
      }
    });
    setIsSolved(true);
    setHintLevel(3);
    setFeedback({ type: 'info', text: selectedPattern.explanation });
  };

  const solvedCount = Object.values(progressMap).filter((p) => p.solved).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-teal-400 mb-1">
            <Crown className="w-4 h-4" />
            <span>THE CHECKMATE VAULT • VERIFIED MATING PATTERNS</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">
            Checkmate Pattern Mastery
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Recognise classic mating geometry, execute sacrifices, and defend against lethal threats.
          </p>
        </div>

        <div className="px-4 py-2 rounded-xl bg-atlas-card border border-atlas-border text-xs font-mono">
          Vault Progress: <strong className="text-teal-300">{solvedCount}</strong> /{' '}
          {CHECKMATE_VAULT_PATTERNS.length} Solved
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
              categoryFilter === cat
                ? 'bg-teal-500/20 border-teal-400/50 text-teal-300 font-bold'
                : 'bg-atlas-card border-atlas-border text-gray-300 hover:bg-atlas-hover'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left — Pattern Catalogue (3 cols) */}
        <div className="lg:col-span-3 space-y-2 max-h-[680px] overflow-y-auto pr-1">
          {filteredPatterns.map((p) => {
            const isSelected = p.id === selectedPattern.id;
            const solved = progressMap[p.id]?.solved;
            return (
              <button
                key={p.id}
                onClick={() => loadPattern(p)}
                className={`w-full text-left p-3.5 rounded-xl border transition ${
                  isSelected
                    ? 'bg-atlas-card border-teal-400/60 ring-1 ring-teal-500/30'
                    : 'bg-atlas-panel/70 border-atlas-border hover:bg-atlas-card'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className="text-teal-300">{p.difficulty}</span>
                  {solved ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Mastered
                    </span>
                  ) : p.mode === 'defend-mate' ? (
                    <span className="text-amber-300 flex items-center gap-1">
                      <Shield className="w-3 h-3" /> Defence
                    </span>
                  ) : null}
                </div>
                <div className="font-serif text-sm font-bold text-atlas-ivory">{p.patternName}</div>
                <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
                  <span>{p.steps.length} move seq</span>
                  <ChevronRight className="w-3.5 h-3.5 text-teal-400" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Center — Board + Feedback (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center space-y-3">
          <PhaserGameContainer className="w-full" />

          {feedback && (
            <div
              className={`w-full p-3.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : feedback.type === 'error'
                  ? 'bg-red-500/15 border-red-500/40 text-red-200'
                  : 'bg-atlas-panel border-atlas-border text-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : feedback.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                ) : (
                  <Crown className="w-4 h-4 text-teal-400 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
              <button
                onClick={() => loadPattern(selectedPattern)}
                className="p-1.5 rounded bg-atlas-card border border-atlas-border text-gray-300 hover:text-atlas-gold"
                title="Reset challenge"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right — Pattern Recognition Mode, Explanations & Hints (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {isSolved && (
            <div className="p-4 rounded-xl bg-gradient-to-br from-atlas-card to-atlas-panel border border-emerald-500/40 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-300 font-serif font-bold">
                <Award className="w-5 h-5" />
                <span>{selectedPattern.patternName} Completed!</span>
              </div>
              <p className="text-xs text-gray-300 leading-relaxed">{selectedPattern.explanation}</p>
              <p className="text-[11px] text-gray-400">
                <strong>Defensive Note:</strong> {selectedPattern.defensiveAlternativesNote}
              </p>
            </div>
          )}

          {/* Pattern Recognition Quiz Mode */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-atlas-goldDim">
              <HelpCircle className="w-3.5 h-3.5 text-teal-400" />
              <span>1. Recognise the Motif</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {selectedPattern.recognitionChoices.map((choice) => {
                const picked = recognizedQuiz === choice;
                const isCorrect = choice === selectedPattern.patternName;
                return (
                  <button
                    key={choice}
                    onClick={() => setRecognizedQuiz(choice)}
                    className={`p-2 rounded-lg border text-[11px] text-left transition ${
                      picked
                        ? isCorrect
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                          : 'bg-red-500/20 border-red-400 text-red-200'
                        : 'bg-atlas-panel border-atlas-border text-gray-300 hover:bg-atlas-hover'
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Progressive Hints & Reveal */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-serif text-sm font-bold text-atlas-ivory flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-atlas-gold" />
                <span>2. Guidance & Hints</span>
              </span>
              <span className="text-[11px] font-mono text-gray-400">{hintLevel} / 3</span>
            </div>

            {selectedPattern.hints.slice(0, hintLevel).map((h, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-amber-200">
                <strong className="text-atlas-gold">Hint {i + 1}: </strong>
                {h}
              </div>
            ))}

            <div className="flex gap-2">
              <button
                disabled={hintLevel >= 3 || isSolved}
                onClick={() => setHintLevel((l) => Math.min(3, l + 1))}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-atlas-panel border border-atlas-gold/40 text-xs font-semibold text-atlas-gold disabled:opacity-40"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{hintLevel === 0 ? 'Show Hint' : 'Next Hint'}</span>
              </button>
              <button
                disabled={isSolved}
                onClick={handleRevealSolution}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-300 hover:text-atlas-ivory disabled:opacity-40"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Reveal</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
