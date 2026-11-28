import React from 'react';
import { MoveRecord } from '../../types/chess';

interface MoveHistoryListProps {
  history: MoveRecord[];
  currentMoveIndex?: number;
  onMoveClick?: (index: number) => void;
}

export const MoveHistoryList: React.FC<MoveHistoryListProps> = ({
  history,
  currentMoveIndex,
  onMoveClick,
}) => {
  // Group moves into pairs (White move, Black move)
  const pairedMoves: { moveNumber: number; white: MoveRecord; black?: MoveRecord; whiteIdx: number; blackIdx?: number }[] = [];

  for (let i = 0; i < history.length; i += 2) {
    pairedMoves.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: history[i],
      black: history[i + 1],
      whiteIdx: i,
      blackIdx: i + 1 < history.length ? i + 1 : undefined,
    });
  }

  return (
    <div className="bg-atlas-panel/90 border border-atlas-border rounded-xl p-3 h-48 overflow-y-auto">
      <div className="text-[11px] font-mono uppercase tracking-wider text-atlas-goldDim mb-2 px-1">
        Move Notation Record
      </div>
      {pairedMoves.length === 0 ? (
        <div className="text-xs text-gray-500 italic p-3 text-center">
          Awaiting opening moves...
        </div>
      ) : (
        <div className="space-y-1 font-mono text-xs">
          {pairedMoves.map((pair) => (
            <div key={pair.moveNumber} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-atlas-hover transition">
              <span className="text-gray-500 w-8">{pair.moveNumber}.</span>
              <button
                onClick={() => onMoveClick && onMoveClick(pair.whiteIdx)}
                className={`px-2 py-0.5 rounded text-left flex-1 ${
                  currentMoveIndex === pair.whiteIdx
                    ? 'bg-atlas-gold/20 text-atlas-gold font-bold'
                    : 'text-atlas-ivory hover:text-atlas-gold'
                }`}
              >
                {pair.white.san}
              </button>
              {pair.black ? (
                <button
                  onClick={() => onMoveClick && pair.blackIdx !== undefined && onMoveClick(pair.blackIdx)}
                  className={`px-2 py-0.5 rounded text-left flex-1 ${
                    currentMoveIndex === pair.blackIdx
                      ? 'bg-atlas-gold/20 text-atlas-gold font-bold'
                      : 'text-gray-300 hover:text-atlas-gold'
                  }`}
                >
                  {pair.black.san}
                </button>
              ) : (
                <span className="flex-1" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
