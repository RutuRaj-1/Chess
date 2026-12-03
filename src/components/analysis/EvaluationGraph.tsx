// EvaluationGraph — Phase 4 Module A3
// Interactive SVG White-relative evaluation graph across game plies.
// Clicking any point navigates the review board to that ply.

import React from 'react';
import { PlyEvaluation } from '../../types/analysis';

interface EvaluationGraphProps {
  plies: PlyEvaluation[];
  currentPly: number; // 0 = start position, 1..N = ply index
  onSelectPly: (ply: number) => void;
}

function evalToY(scoreCp?: number, scoreMate?: number): number {
  // Returns normalized value in [-1, 1] where +1 is White crushing, -1 is Black crushing
  if (scoreMate !== undefined) {
    return scoreMate > 0 ? 1 : -1;
  }
  const cp = scoreCp ?? 0;
  // Smooth tanh curve clamping extremes cleanly at ~8 pawns
  return Math.tanh(cp / 400);
}

export const EvaluationGraph: React.FC<EvaluationGraphProps> = ({
  plies,
  currentPly,
  onSelectPly,
}) => {
  if (plies.length === 0) {
    return (
      <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 text-center text-xs text-gray-500">
        Run Stockfish Analysis on this game to generate the interactive White-relative evaluation curve.
      </div>
    );
  }

  const width = 920;
  const height = 140;
  const padX = 24;
  const padY = 16;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const midY = padY + innerH / 2;

  // Point 0 = initial eval before ply 1; points 1..N = evalAfter each ply
  const totalPoints = plies.length + 1;
  const points = [
    {
      ply: 0,
      x: padX,
      y: midY - evalToY(plies[0].evalBefore.scoreCp, plies[0].evalBefore.scoreMate) * (innerH / 2),
      classification: 'good' as PlyEvaluation['classification'],
      label: 'Start',
      evalLabel: '0.0',
    },
    ...plies.map((p, idx) => {
      const x = padX + ((idx + 1) / Math.max(1, totalPoints - 1)) * innerW;
      const norm = evalToY(p.evalAfter.scoreCp, p.evalAfter.scoreMate);
      const y = midY - norm * (innerH / 2);
      const evalLabel =
        p.evalAfter.scoreMate !== undefined
          ? `M${Math.abs(p.evalAfter.scoreMate)}${p.evalAfter.scoreMate > 0 ? '(W)' : '(B)'}`
          : `${(p.evalAfter.scoreCp ?? 0) >= 0 ? '+' : ''}${((p.evalAfter.scoreCp ?? 0) / 100).toFixed(1)}`;
      return {
        ply: p.ply,
        x,
        y,
        classification: p.classification,
        label: `${p.moveNumber}${p.sideToMove === 'w' ? '.' : '...'} ${p.playedSan}`,
        evalLabel,
      };
    }),
  ];

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${midY.toFixed(1)} L ${points[0].x.toFixed(1)} ${midY.toFixed(1)} Z`;

  const selectedPoint = points.find((pt) => pt.ply === currentPly) ?? points[0];

  const markerColor = (cls: PlyEvaluation['classification']): string | null => {
    if (cls === 'blunder') return '#ef4444';
    if (cls === 'mistake') return '#f97316';
    if (cls === 'inaccuracy') return '#eab308';
    return null;
  };

  return (
    <div data-testid="evaluation-graph" className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <div className="font-mono uppercase tracking-wider text-atlas-goldDim flex items-center gap-2">
          <span>White-Relative Evaluation Graph</span>
          <span className="text-[10px] text-gray-500 normal-case">
            (Click any point to inspect position)
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono">
          <span className="text-red-400">● Blunder</span>
          <span className="text-orange-400">● Mistake</span>
          <span className="text-amber-400">● Inaccuracy</span>
          <span className="text-atlas-gold font-bold">
            Ply {selectedPoint.ply}: {selectedPoint.label} ({selectedPoint.evalLabel})
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-36 select-none bg-atlas-bg/80 rounded-lg border border-atlas-border/60"
        >
          {/* Baseline 0.00 */}
          <line x1={padX} y1={midY} x2={width - padX} y2={midY} stroke="#3d4860" strokeDasharray="4 4" strokeWidth={1} />
          <text x={6} y={padY + 6} fill="#cbd5e1" fontSize="9" fontFamily="monospace">+W</text>
          <text x={6} y={midY + 3} fill="#94a3b8" fontSize="9" fontFamily="monospace">0</text>
          <text x={6} y={height - padY} fill="#64748b" fontSize="9" fontFamily="monospace">-B</text>

          {/* Shaded evaluation area */}
          <path d={areaPath} fill="#e2b857" fillOpacity={0.14} />

          {/* Evaluation line */}
          <path d={linePath} fill="none" stroke="#e2b857" strokeWidth={2} />

          {/* Vertical cursor for current ply */}
          <line
            x1={selectedPoint.x}
            y1={padY}
            x2={selectedPoint.x}
            y2={height - padY}
            stroke="#2dd4bf"
            strokeWidth={1.5}
            strokeDasharray="3 2"
          />

          {/* Critical moment markers + clickable hit points */}
          {points.map((pt) => {
            const critCol = markerColor(pt.classification);
            const isSelected = pt.ply === currentPly;
            return (
              <g
                key={pt.ply}
                className="cursor-pointer"
                onClick={() => onSelectPly(pt.ply)}
              >
                <circle cx={pt.x} cy={pt.y} r={8} fill="transparent" />
                {critCol && (
                  <circle cx={pt.x} cy={pt.y} r={4} fill={critCol} stroke="#0f141e" strokeWidth={1} />
                )}
                {isSelected && (
                  <circle cx={pt.x} cy={pt.y} r={5.5} fill="#2dd4bf" stroke="#0f141e" strokeWidth={1.5} />
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
