import React, { useState } from 'react';
import { VERIFIED_TACTICS, TacticalPattern } from '../../content/tactics';
import { chessController } from '../../services/ChessController';
import { Swords, Lightbulb, Play, CheckCircle2, ChevronRight, Target } from 'lucide-react';

interface TacticsViewProps {
  onNavigateToBoard: () => void;
}

export const TacticsView: React.FC<TacticsViewProps> = ({ onNavigateToBoard }) => {
  const [selectedTactic, setSelectedTactic] = useState<TacticalPattern>(VERIFIED_TACTICS[0]);
  const [showHint, setShowHint] = useState<boolean>(false);

  const handleLoadTactic = (tactic: TacticalPattern) => {
    chessController.loadFen(tactic.fen);
    onNavigateToBoard();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-red-400 mb-1">
            <Swords className="w-4 h-4" />
            <span>The Tactical Arena • Core Motifs & Combat Drills</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">Tactical Drill Vault</h1>
          <p className="text-xs text-gray-400 mt-1 max-w-2xl">
            Train pattern recognition: execute forks, pins, skewers, discovered attacks, and corridor checkmates.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tactics List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-mono text-atlas-goldDim uppercase tracking-wider px-1">
            Combat Motifs ({VERIFIED_TACTICS.length})
          </div>

          <div className="space-y-2.5">
            {VERIFIED_TACTICS.map((tactic) => {
              const isSelected = selectedTactic.id === tactic.id;
              return (
                <div
                  key={tactic.id}
                  onClick={() => {
                    setSelectedTactic(tactic);
                    setShowHint(false);
                  }}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-atlas-card border-red-500/50 shadow-md ring-1 ring-red-500/20'
                      : 'bg-atlas-panel/70 border-atlas-border hover:bg-atlas-card'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-red-500/15 text-red-400 font-bold">
                      {tactic.motif}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-atlas-panel text-gray-300">
                      {tactic.difficulty}
                    </span>
                  </div>

                  <h3 className="font-serif text-base font-bold text-atlas-ivory mb-1">
                    {tactic.name}
                  </h3>
                  <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
                    {tactic.explanation}
                  </p>

                  <div className="flex items-center justify-between pt-3 mt-2 border-t border-atlas-border/50 text-xs">
                    <span className="text-[11px] font-mono text-gray-500">
                      Solution: {tactic.solutionSan.length} moves
                    </span>
                    <span className="flex items-center gap-1 text-red-400 font-semibold text-[11px]">
                      <span>Inspect Drill</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Tactic Details */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-red-400 uppercase tracking-wider block mb-1">
                  Motif: {selectedTactic.motif}
                </span>
                <h2 className="font-serif text-2xl font-bold text-atlas-ivory">
                  {selectedTactic.name}
                </h2>
              </div>

              <button
                onClick={() => handleLoadTactic(selectedTactic)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 text-white text-xs font-bold hover:brightness-110 active:scale-95 transition shadow-lg shadow-red-900/30"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Load Position onto Board</span>
              </button>
            </div>

            <p className="text-sm text-gray-300 leading-relaxed">
              {selectedTactic.explanation}
            </p>

            <div className="p-4 rounded-lg bg-atlas-panel border border-atlas-border space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-mono text-atlas-goldDim uppercase tracking-wider">
                  FEN Position
                </div>
                <button
                  onClick={() => setShowHint(!showHint)}
                  className="flex items-center gap-1.5 text-xs text-atlas-gold hover:underline font-mono"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{showHint ? 'Hide Tactical Hint' : 'Show Tactical Hint'}</span>
                </button>
              </div>

              <code className="text-xs font-mono block bg-atlas-bg p-2.5 rounded border border-atlas-border/80 text-amber-200/90 break-all">
                {selectedTactic.fen}
              </code>

              {showHint && (
                <div className="p-3 rounded bg-atlas-bg border border-atlas-gold/30 text-xs text-atlas-ivory animate-fadeIn">
                  <span className="text-atlas-gold font-bold">Tactical Clue: </span>
                  {selectedTactic.hint}
                </div>
              )}
            </div>

            {/* Solution overview */}
            <div className="p-4 rounded-lg bg-atlas-bg border border-atlas-border space-y-2">
              <div className="text-xs font-serif font-bold text-atlas-ivory flex items-center gap-2">
                <Target className="w-4 h-4 text-red-400" />
                <span>Optimal Move Sequence</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {selectedTactic.solutionSan.map((move, i) => (
                  <span
                    key={i}
                    className="font-mono text-xs px-2.5 py-1 rounded bg-atlas-panel border border-atlas-border text-red-300 font-semibold"
                  >
                    {move}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
