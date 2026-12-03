import React, { useState, useEffect, useRef } from 'react';
import { PhaserGameContainer } from '../game/PhaserGameContainer';
import { ExplanationPanel } from './ExplanationPanel';
import { MoveHistoryList } from './MoveHistoryList';
import { BoardControls } from './BoardControls';
import { ITALIAN_GAME_LESSON } from '../../content/lessons/italianGameLesson';
import { sessionManager } from '../../services/ChessController';
import { academyProgressService } from '../../services/AcademyProgressService';
import { useChessState } from '../../hooks/useChessState';
import { Award, Sparkles, BookOpen, CheckCircle2 } from 'lucide-react';

export const LessonView: React.FC = () => {
  const lessonController = sessionManager.getSession('lesson');
  const gameState = useChessState(lessonController);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const isBotThinkingRef = useRef<boolean>(false);

  const lesson = ITALIAN_GAME_LESSON;
  const currentStep = lesson.steps[stepIndex];

  // Initialize board with lesson initial FEN on mount
  useEffect(() => {
    sessionManager.setActiveSession('lesson');
    lessonController.setOrientation('white');
    lessonController.loadFen(lesson.initialFen);
    setStepIndex(0);
    setIsCompleted(false);
  }, []);

  // Listen to board move changes to verify user's move for current step
  useEffect(() => {
    if (isCompleted || !currentStep || isBotThinkingRef.current) return;

    const history = gameState.moveHistory;
    if (history.length === 0) return;

    const lastMove = history[history.length - 1];

    // Check if this move was made by White
    if (lastMove.color === 'w') {
      if (lastMove.san === currentStep.expectedMove) {
        setFeedback(`Excellent! ${lastMove.san} is played.`);
        setShowHint(false);

        // Check if there is a bot response for Black
        if (currentStep.botResponse) {
          isBotThinkingRef.current = true;
          const timer = setTimeout(() => {
            if (currentStep.botResponse) {
              lessonController.makeSanMove(currentStep.botResponse.move);
              isBotThinkingRef.current = false;
              if (stepIndex + 1 < lesson.steps.length) {
                setStepIndex((prev) => prev + 1);
                setFeedback(null);
              } else {
                setIsCompleted(true);
                academyProgressService.recordOpeningStudy('italian-game', 'lesson:italian-game', lesson.title, true);
              }
            }
          }, 700);
          return () => clearTimeout(timer);
        } else {
          // Final step
          if (stepIndex + 1 < lesson.steps.length) {
            setStepIndex((prev) => prev + 1);
          } else {
            setIsCompleted(true);
            academyProgressService.recordOpeningStudy('italian-game', 'lesson:italian-game', lesson.title, true);
          }
        }
      } else {
        // Move was legal, but not the expected lesson move
        setFeedback(`Played ${lastMove.san}. Good try! In this lesson line, we focus on ${currentStep.expectedMove}.`);
      }
    }
  }, [gameState.moveHistory, stepIndex, isCompleted, currentStep]);

  const handleReset = () => {
    lessonController.loadFen(lesson.initialFen);
    setStepIndex(0);
    setIsCompleted(false);
    setShowHint(false);
    setFeedback(null);
  };

  const handleUndo = () => {
    lessonController.undo();
    setFeedback(null);
  };

  const handlePrevStep = () => {
    if (stepIndex > 0) {
      setStepIndex((prev) => prev - 1);
      // Rewind board to that position
      lessonController.undo();
      if (currentStep.botResponse) {
        lessonController.undo();
      }
      setFeedback(null);
    }
  };

  const handleNextStep = () => {
    if (stepIndex + 1 < lesson.steps.length) {
      // Auto-play expected moves to advance
      lessonController.makeSanMove(currentStep.expectedMove);
      if (currentStep.botResponse) {
        lessonController.makeSanMove(currentStep.botResponse.move);
      }
      setStepIndex((prev) => prev + 1);
      setFeedback(null);
    } else {
      setIsCompleted(true);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Lesson Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-atlas-gold mb-1">
            <BookOpen className="w-4 h-4" />
            <span>Interactive Academy • {lesson.category} Masterclass</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">{lesson.title}</h1>
          <p className="text-xs text-gray-400 mt-1 max-w-2xl">{lesson.subtitle}</p>
        </div>

        {/* Progress pill */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[11px] font-mono text-atlas-gold font-semibold">Mastery Progress</div>
            <div className="text-xs text-gray-400">
              {Math.round(((stepIndex + (isCompleted ? 1 : 0)) / lesson.steps.length) * 100)}% Complete
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-atlas-gold/15 border border-atlas-gold/40 flex items-center justify-center text-atlas-gold">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Interactive Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Phaser Board + Controls */}
        <div className="lg:col-span-7 space-y-4 flex flex-col items-center">
          <PhaserGameContainer className="w-full" />
          <div className="w-full max-w-[620px]">
            <BoardControls
              gameState={gameState}
              canPrev={stepIndex > 0}
              canNext={stepIndex + 1 < lesson.steps.length && !isCompleted}
              onPrev={handlePrevStep}
              onNext={handleNextStep}
              onReset={handleReset}
              onUndo={handleUndo}
            />
          </div>

          {/* Feedback banner */}
          {feedback && (
            <div className="w-full max-w-[620px] p-3 rounded-lg bg-atlas-gold/10 border border-atlas-gold/30 text-xs text-atlas-gold flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
        </div>

        {/* Right: Explanation & Notation Chronicle */}
        <div className="lg:col-span-5 space-y-5">
          {isCompleted ? (
            <div className="rounded-xl bg-gradient-to-br from-atlas-card to-atlas-panel border border-atlas-gold/50 p-6 text-center space-y-4 shadow-gold-glow animate-fadeIn">
              <div className="w-14 h-14 mx-auto rounded-full bg-atlas-gold/20 border border-atlas-gold/50 flex items-center justify-center text-atlas-gold">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="font-serif text-xl font-bold text-atlas-ivory">
                Italian Game Mastered!
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed">
                You have successfully executed the foundational moves of the Italian Game, grasped the importance of the f7 square pressure, and secured classical king safety.
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-atlas-gold/15 border border-atlas-gold/30 text-atlas-gold text-xs font-mono font-bold">
                +250 XP Awarded
              </div>
              <div className="pt-2">
                <button
                  onClick={handleReset}
                  className="px-5 py-2.5 rounded-lg bg-atlas-gold text-atlas-bg text-xs font-semibold hover:brightness-110 transition"
                >
                  Replay Lesson
                </button>
              </div>
            </div>
          ) : (
            <ExplanationPanel
              currentStep={currentStep}
              totalSteps={lesson.steps.length}
              isStepCompleted={false}
              showHint={showHint}
              onToggleHint={() => setShowHint(!showHint)}
            />
          )}

          {/* Notation Record */}
          <MoveHistoryList
            history={gameState.moveHistory}
            currentMoveIndex={gameState.moveHistory.length - 1}
          />
        </div>
      </div>
    </div>
  );
};
