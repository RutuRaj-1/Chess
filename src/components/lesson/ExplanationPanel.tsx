import React from 'react';
import { Sparkles, Lightbulb, CheckCircle, HelpCircle } from 'lucide-react';
import { LessonStep } from '../../types/chess';

interface ExplanationPanelProps {
  currentStep: LessonStep;
  totalSteps: number;
  isStepCompleted: boolean;
  showHint: boolean;
  onToggleHint: () => void;
}

export const ExplanationPanel: React.FC<ExplanationPanelProps> = ({
  currentStep,
  totalSteps,
  isStepCompleted,
  showHint,
  onToggleHint,
}) => {
  return (
    <div className="rounded-xl bg-atlas-card border border-atlas-border p-5 space-y-4">
      {/* Step Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-2.5 py-1 rounded bg-atlas-gold/15 text-atlas-gold font-bold">
            Step {currentStep.stepNumber} of {totalSteps}
          </span>
          <span className="text-xs text-gray-400 font-mono">White to Play</span>
        </div>
        {isStepCompleted && (
          <span className="flex items-center gap-1 text-xs text-emerald-400 font-medium">
            <CheckCircle className="w-3.5 h-3.5" /> Move Executed
          </span>
        )}
      </div>

      {/* Title */}
      <h3 className="font-serif text-lg font-bold text-atlas-ivory">
        {currentStep.title}
      </h3>

      {/* Strategic Explanation */}
      <p className="text-sm text-gray-300 leading-relaxed">
        {currentStep.explanation}
      </p>

      {/* Concept Highlight */}
      <div className="p-3.5 rounded-lg bg-atlas-panel border border-atlas-gold/25 flex items-start gap-3">
        <Sparkles className="w-4 h-4 text-atlas-gold shrink-0 mt-0.5" />
        <div>
          <div className="text-xs font-serif font-bold text-atlas-gold">Key Strategic Principle</div>
          <p className="text-xs text-gray-300 mt-0.5 leading-relaxed">
            {currentStep.conceptHighlight}
          </p>
        </div>
      </div>

      {/* Interactive Hint Section */}
      <div className="pt-2">
        <button
          onClick={onToggleHint}
          className="flex items-center gap-2 text-xs text-atlas-goldDim hover:text-atlas-gold transition font-mono"
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>{showHint ? 'Hide Tactical Hint' : 'Need Guidance? Reveal Hint'}</span>
        </button>

        {showHint && (
          <div className="mt-2.5 p-3 rounded-lg bg-atlas-bg border border-atlas-border text-xs text-atlas-ivory animate-fadeIn">
            <span className="text-atlas-gold font-semibold">Recommended Move: </span>
            Play <span className="font-mono font-bold text-atlas-gold">{currentStep.expectedMove}</span> from{' '}
            <span className="font-mono bg-atlas-panel px-1.5 py-0.5 rounded text-amber-300">{currentStep.from}</span> to{' '}
            <span className="font-mono bg-atlas-panel px-1.5 py-0.5 rounded text-amber-300">{currentStep.to}</span>.
          </div>
        )}
      </div>
    </div>
  );
};
