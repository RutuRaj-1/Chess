import React from 'react';
import { useBoardOverlays } from '../../hooks/useBoardOverlays';
import { AttackMapPieceFilter, AttackMapSide } from '../../types/overlays';
import { Eye, Navigation, ShieldAlert, Layers, Crosshair } from 'lucide-react';

interface BoardOverlayControlsProps {
  className?: string;
  compact?: boolean;
}

export const BoardOverlayControls: React.FC<BoardOverlayControlsProps> = ({
  className = '',
  compact = false,
}) => {
  const { toggles, updateToggles, service } = useBoardOverlays();

  const pieceFilters: { id: AttackMapPieceFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'q', label: 'Q' },
    { id: 'r', label: 'R' },
    { id: 'b', label: 'B' },
    { id: 'n', label: 'N' },
    { id: 'p', label: 'P' },
    { id: 'k', label: 'K' },
  ];

  return (
    <div className={`rounded-xl bg-atlas-card border border-atlas-border p-3.5 space-y-3 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-serif font-bold text-atlas-ivory">
          <Eye className="w-3.5 h-3.5 text-teal-400" />
          <span>Visual Board Intelligence</span>
        </div>
        <button
          onClick={() => service.clearPositionOverlays()}
          className="text-[10px] font-mono text-gray-400 hover:text-atlas-gold transition"
        >
          Clear Overlays
        </button>
      </div>

      <div className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'} gap-2`}>
        <button
          onClick={() => updateToggles({ showBestMoveArrow: !toggles.showBestMoveArrow })}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition ${
            toggles.showBestMoveArrow
              ? 'bg-teal-500/15 border-teal-500/40 text-teal-300'
              : 'bg-atlas-panel border-atlas-border text-gray-400 hover:text-gray-200'
          }`}
        >
          <Navigation className="w-3 h-3" />
          <span>Best Arrow</span>
        </button>

        <button
          onClick={() => updateToggles({ showCandidateArrows: !toggles.showCandidateArrows })}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition ${
            toggles.showCandidateArrows
              ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300'
              : 'bg-atlas-panel border-atlas-border text-gray-400 hover:text-gray-200'
          }`}
        >
          <Layers className="w-3 h-3" />
          <span>Candidates</span>
        </button>

        <button
          onClick={() => updateToggles({ showLastMoveArrow: !toggles.showLastMoveArrow })}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition ${
            toggles.showLastMoveArrow
              ? 'bg-atlas-gold/15 border-atlas-gold/40 text-atlas-gold'
              : 'bg-atlas-panel border-atlas-border text-gray-400 hover:text-gray-200'
          }`}
        >
          <Navigation className="w-3 h-3" />
          <span>Last Move</span>
        </button>

        <button
          onClick={() => updateToggles({ showAttackMap: !toggles.showAttackMap })}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition ${
            toggles.showAttackMap
              ? 'bg-red-500/15 border-red-500/40 text-red-300'
              : 'bg-atlas-panel border-atlas-border text-gray-400 hover:text-gray-200'
          }`}
        >
          <Crosshair className="w-3 h-3" />
          <span>Attack Map</span>
        </button>
      </div>

      {toggles.showAttackMap && (
        <div className="pt-2 border-t border-atlas-border/60 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1">
            {(['both', 'w', 'b'] as AttackMapSide[]).map((side) => (
              <button
                key={side}
                onClick={() => updateToggles({ attackMapSide: side })}
                className={`px-2 py-0.5 rounded font-mono border ${
                  toggles.attackMapSide === side
                    ? 'bg-atlas-gold/20 border-atlas-gold/40 text-atlas-gold font-bold'
                    : 'bg-atlas-panel border-atlas-border text-gray-400'
                }`}
              >
                {side === 'both' ? 'Both' : side === 'w' ? 'White' : 'Black'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {pieceFilters.map((pf) => (
              <button
                key={pf.id}
                onClick={() => updateToggles({ attackMapPieceFilter: pf.id })}
                className={`px-1.5 py-0.5 rounded font-mono border ${
                  toggles.attackMapPieceFilter === pf.id
                    ? 'bg-red-500/20 border-red-500/40 text-red-300 font-bold'
                    : 'bg-atlas-panel border-atlas-border text-gray-400'
                }`}
              >
                {pf.label}
              </button>
            ))}
          </div>

          <div className="w-full text-[10px] text-gray-500 flex items-center gap-1.5">
            <ShieldAlert className="w-3 h-3 text-purple-400 shrink-0" />
            <span>Shows pseudo-legal square control (blue = White, red = Black, purple = contested). Legal moves respect pins & checks.</span>
          </div>
        </div>
      )}
    </div>
  );
};
