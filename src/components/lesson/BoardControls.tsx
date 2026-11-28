import React from 'react';
import { RotateCcw, ChevronLeft, ChevronRight, HelpCircle, Check, AlertTriangle } from 'lucide-react';
import { ChessGameState } from '../../types/chess';

interface BoardControlsProps {
  gameState: ChessGameState;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
  onUndo: () => void;
}

export const BoardControls: React.FC<BoardControlsProps> = ({
  gameState,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onReset,
  onUndo,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-atlas-panel/90 border border-atlas-border">
      {/* Game status tags */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-atlas-bg border border-atlas-border text-xs font-mono">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              gameState.turn === 'w' ? 'bg-amber-100 shadow-sm' : 'bg-gray-800 border border-gray-600'
            }`}
          />
          <span className="text-gray-300">
            {gameState.turn === 'w' ? 'White to move' : 'Black to move'}
          </span>
        </div>

        {gameState.isCheck && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-mono font-semibold">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>CHECK</span>
          </div>
        )}

        {gameState.isCheckmate && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-mono font-semibold">
            <Check className="w-3.5 h-3.5" />
            <span>CHECKMATE</span>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2">
        <button
          onClick={onUndo}
          title="Takeback move"
          className="p-2 rounded-lg bg-atlas-bg border border-atlas-border text-gray-400 hover:text-atlas-ivory hover:bg-atlas-hover transition"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          onClick={onReset}
          title="Reset board to initial setup"
          className="px-3 py-1.5 rounded-lg bg-atlas-bg border border-atlas-border text-xs text-gray-300 hover:text-atlas-gold hover:border-atlas-gold/40 transition font-mono"
        >
          Reset
        </button>

        <div className="h-4 w-px bg-atlas-border" />

        <button
          disabled={!canPrev}
          onClick={onPrev}
          className={`p-2 rounded-lg border transition ${
            canPrev
              ? 'bg-atlas-bg border-atlas-border text-atlas-ivory hover:border-atlas-gold/40 hover:text-atlas-gold'
              : 'bg-atlas-bg/40 border-atlas-border/40 text-gray-600 cursor-not-allowed'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          disabled={!canNext}
          onClick={onNext}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
            canNext
              ? 'bg-atlas-gold text-atlas-bg border-atlas-gold hover:brightness-110 active:scale-95'
              : 'bg-atlas-bg/40 border-atlas-border/40 text-gray-600 cursor-not-allowed'
          }`}
        >
          <span>Next Step</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
