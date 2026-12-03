import React, { useState } from 'react';
import { useEngineAnalysis } from '../../hooks/useEngineAnalysis';
import { BoardOverlayControls } from './BoardOverlayControls';
import { Cpu, Play, Square as SquareIcon, Gauge, Sparkles, GitBranch } from 'lucide-react';

interface EngineAnalysisPanelProps {
  currentFen: string;
  className?: string;
  showOverlayControls?: boolean;
}

export const EngineAnalysisPanel: React.FC<EngineAnalysisPanelProps> = ({
  currentFen,
  className = '',
  showOverlayControls = true,
}) => {
  const { status, analysis, analyze, stop, targetDepth, metadata } = useEngineAnalysis(true);
  const [selectedDepth, setSelectedDepth] = useState<number>(targetDepth || 12);

  const isAnalyzing = status === 'analyzing';

  const handleToggle = () => {
    if (isAnalyzing) {
      stop();
    } else {
      analyze(currentFen, selectedDepth, 3);
    }
  };

  const formatEval = (scoreCp?: number, scoreMate?: number): string => {
    if (scoreMate !== undefined) {
      return `M${Math.abs(scoreMate)} ${scoreMate > 0 ? '(W)' : '(B)'}`;
    }
    if (scoreCp !== undefined) {
      const pawns = (scoreCp / 100).toFixed(1);
      return scoreCp > 0 ? `+${pawns}` : `${pawns}`;
    }
    return '0.0';
  };

  const evalScoreStr = analysis ? formatEval(analysis.scoreCp, analysis.scoreMate) : '0.0';
  const whiteBarPercent = analysis?.winProbability !== undefined ? analysis.winProbability : 50;
  const candidateLines = analysis?.candidateLines ?? [];

  return (
    <div className={`rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-4 shadow-xl ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-atlas-border/60">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-teal-500/15 text-teal-400 border border-teal-500/30">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <div className="font-serif text-sm font-bold text-atlas-ivory flex items-center gap-2">
              <span>{metadata?.name || 'Stockfish 19 Lite'}</span>
              <span
                data-testid="engine-status"
                className={`text-[9px] font-mono px-2 py-0.2 rounded-full uppercase ${
                  status === 'analyzing'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse'
                    : status === 'ready'
                    ? 'bg-atlas-gold/20 text-atlas-gold'
                    : status === 'error'
                    ? 'bg-red-500/20 text-red-400'
                    : 'bg-gray-800 text-gray-400'
                }`}
              >
                {status}
              </span>
            </div>
            <span className="text-[10px] text-gray-400 font-mono">
              SF {metadata?.version || '19.0.1'} • WASM Single • Depth {selectedDepth}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <select
            value={selectedDepth}
            onChange={(e) => {
              const d = parseInt(e.target.value, 10);
              setSelectedDepth(d);
              if (isAnalyzing) analyze(currentFen, d, 3);
            }}
            className="px-2 py-1 bg-atlas-panel border border-atlas-border rounded text-[11px] font-mono text-gray-300 focus:outline-none focus:border-atlas-gold"
          >
            <option value={8}>Depth 8</option>
            <option value={12}>Depth 12 (Balanced)</option>
            <option value={16}>Depth 16 (Deep)</option>
            <option value={20}>Depth 20 (Master)</option>
          </select>

          <button
            onClick={handleToggle}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              isAnalyzing
                ? 'bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30'
                : 'bg-teal-500/20 text-teal-300 border border-teal-500/40 hover:bg-teal-500/30'
            }`}
          >
            {isAnalyzing ? (
              <>
                <SquareIcon className="w-3.5 h-3.5 fill-current" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Analyse</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Visual Evaluation Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-center text-xs font-mono">
          <span className="text-gray-400 flex items-center gap-1">
            <Gauge className="w-3.5 h-3.5 text-atlas-gold" />
            <span>Eval: <strong className="text-atlas-ivory font-bold">{evalScoreStr}</strong></span>
          </span>
          <span className="text-gray-400 text-[11px]">
            White: {whiteBarPercent}% | Black: {100 - whiteBarPercent}%
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-gray-900 border border-atlas-border overflow-hidden flex">
          <div
            className="h-full bg-gradient-to-r from-amber-100 to-amber-200 transition-all duration-300"
            style={{ width: `${whiteBarPercent}%` }}
          />
          <div
            className="h-full bg-gradient-to-r from-gray-700 to-gray-900 transition-all duration-300"
            style={{ width: `${100 - whiteBarPercent}%` }}
          />
        </div>
      </div>

      {/* Engine Metrics & Best Move */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border/80">
          <div className="text-[10px] text-gray-400 font-mono uppercase">Top Engine Move</div>
          <div data-testid="engine-best-move" className="font-mono font-bold text-teal-300 text-sm mt-0.5">
            {analysis?.bestMoveSan || (isAnalyzing ? 'Calculating...' : '—')}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border/80">
          <div className="text-[10px] text-gray-400 font-mono uppercase">Search Depth</div>
          <div data-testid="engine-depth" className="font-mono font-bold text-atlas-gold text-sm mt-0.5">
            {analysis?.depth ? `${analysis.depth} ply` : isAnalyzing ? 'Starting...' : 'Idle'}
          </div>
        </div>
      </div>

      {/* Principal Variation (Candidate Lines) */}
      <div className="p-3 rounded-lg bg-atlas-panel/60 border border-atlas-border space-y-2">
        <div className="text-[10px] font-mono uppercase tracking-wider text-atlas-goldDim flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-atlas-gold" />
          <span>Principal Variation & Candidate Moves</span>
        </div>
        {analysis?.pvSan && analysis.pvSan.length > 0 ? (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              {analysis.pvSan.slice(0, 10).map((san, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded bg-atlas-bg border border-atlas-border/80 text-gray-200"
                >
                  {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}{san}
                </span>
              ))}
            </div>

            {candidateLines.length > 1 && (
              <div className="pt-2 border-t border-atlas-border/50 space-y-1">
                {candidateLines.slice(0, 3).map((line) => (
                  <div key={line.multipv} className="flex items-center justify-between text-[11px] font-mono">
                    <span className="flex items-center gap-1.5 truncate text-gray-300">
                      <GitBranch className="w-3 h-3 text-indigo-400 shrink-0" />
                      <span className={line.multipv === 1 ? 'text-teal-300 font-bold' : 'text-indigo-300'}>
                        #{line.multipv} {line.moveSan || line.moveUci}
                      </span>
                      <span className="text-gray-500 truncate">{line.pvSan.slice(1, 5).join(' ')}</span>
                    </span>
                    <span className="text-gray-400 ml-2 shrink-0">
                      {formatEval(line.scoreCp, line.scoreMate)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="text-xs text-gray-500 italic">
            {isAnalyzing ? 'Searching deep lines...' : 'Press "Analyse" to generate candidate lines.'}
          </div>
        )}
      </div>

      {showOverlayControls && <BoardOverlayControls compact />}
    </div>
  );
};
