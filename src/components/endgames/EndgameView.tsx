import React, { useState } from 'react';
import { VERIFIED_ENDGAMES, EndgamePattern } from '../../content/endgame';
import { sessionManager } from '../../services/ChessController';
import { Castle, Play, ChevronRight, ShieldCheck, Flag } from 'lucide-react';

interface EndgameViewProps {
  onNavigateToBoard: () => void;
}

export const EndgameView: React.FC<EndgameViewProps> = ({ onNavigateToBoard }) => {
  const [selectedEndgame, setSelectedEndgame] = useState<EndgamePattern>(VERIFIED_ENDGAMES[0]);

  const handleLoadEndgame = (endgame: EndgamePattern) => {
    const ctrl = sessionManager.getSession('sandbox');
    sessionManager.setActiveSession('sandbox');
    ctrl.loadFen(endgame.fen);
    onNavigateToBoard();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-400 mb-1">
            <Castle className="w-4 h-4" />
            <span>The Endgame Citadel • Precision Conversion & Fortress Logic</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">Endgame Technique Masterclasses</h1>
          <p className="text-xs text-gray-400 mt-1 max-w-2xl">
            Master the art of the endgame: the direct opposition, king escort, Lucena bridge, and fundamental mating nets.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Endgame List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-mono text-atlas-goldDim uppercase tracking-wider px-1">
            Theoretical Endings ({VERIFIED_ENDGAMES.length})
          </div>

          <div className="space-y-2.5">
            {VERIFIED_ENDGAMES.map((eg) => {
              const isSelected = selectedEndgame.id === eg.id;
              return (
                <div
                  key={eg.id}
                  onClick={() => setSelectedEndgame(eg)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-atlas-card border-blue-500/50 shadow-md ring-1 ring-blue-500/20'
                      : 'bg-atlas-panel/70 border-atlas-border hover:bg-atlas-card'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/15 text-blue-400 font-bold">
                      {eg.technique}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-atlas-panel text-gray-300">
                      {eg.difficulty}
                    </span>
                  </div>

                  <h3 className="font-serif text-base font-bold text-atlas-ivory mb-1">
                    {eg.name}
                  </h3>
                  <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
                    {eg.objective}
                  </p>

                  <div className="flex items-center justify-between pt-3 mt-2 border-t border-atlas-border/50 text-xs">
                    <span className="text-[11px] font-mono text-gray-500">
                      Target: {eg.solutionSan.length} moves
                    </span>
                    <span className="flex items-center gap-1 text-blue-400 font-semibold text-[11px]">
                      <span>Study Ending</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Endgame Details */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-blue-400 uppercase tracking-wider block mb-1">
                  Technique: {selectedEndgame.technique}
                </span>
                <h2 className="font-serif text-2xl font-bold text-atlas-ivory">
                  {selectedEndgame.name}
                </h2>
              </div>

              <button
                onClick={() => handleLoadEndgame(selectedEndgame)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white text-xs font-bold hover:brightness-110 active:scale-95 transition shadow-lg shadow-blue-900/30"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Load Position onto Board</span>
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-atlas-panel border border-atlas-border">
              <div className="text-xs font-serif font-bold text-blue-300 mb-1 flex items-center gap-2">
                <Flag className="w-4 h-4 text-blue-400" />
                <span>Core Objective</span>
              </div>
              <p className="text-xs text-gray-300">{selectedEndgame.objective}</p>
            </div>

            <p className="text-sm text-gray-300 leading-relaxed">
              {selectedEndgame.explanation}
            </p>

            <div className="p-4 rounded-lg bg-atlas-panel border border-atlas-border space-y-2">
              <div className="text-xs font-mono text-atlas-goldDim uppercase tracking-wider">
                FEN Setup
              </div>
              <code className="text-xs font-mono block bg-atlas-bg p-2.5 rounded border border-atlas-border/80 text-blue-200/90 break-all">
                {selectedEndgame.fen}
              </code>
            </div>

            {/* Solution steps */}
            <div className="p-4 rounded-lg bg-atlas-bg border border-atlas-border space-y-2">
              <div className="text-xs font-serif font-bold text-atlas-ivory flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                <span>Winning Line Technique</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {selectedEndgame.solutionSan.map((move, i) => (
                  <span
                    key={i}
                    className="font-mono text-xs px-2.5 py-1 rounded bg-atlas-panel border border-atlas-border text-blue-300 font-semibold"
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
