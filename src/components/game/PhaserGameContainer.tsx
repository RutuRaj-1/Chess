import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { createGameConfig } from '../../game/config';
import { useChessState } from '../../hooks/useChessState';
import { sessionManager } from '../../services/ChessController';
import { PieceSymbol } from 'chess.js';
import { PIECE_TEXTURES } from '../../game/assets/pieces';
import { Crown } from 'lucide-react';

interface PhaserGameContainerProps {
  className?: string;
  onSceneReady?: (scene: Phaser.Scene) => void;
}

export const PhaserGameContainer: React.FC<PhaserGameContainerProps> = ({
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const gameState = useChessState();

  useEffect(() => {
    if (!containerRef.current) return;

    const containerId = 'phaser-chessboard-mount';
    containerRef.current.id = containerId;

    if (!gameRef.current) {
      const config = createGameConfig(containerId);
      gameRef.current = new Phaser.Game(config);
    }

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  const handleSelectPromotion = (piece: PieceSymbol) => {
    sessionManager.getActiveController().resolvePromotion(piece);
  };

  const handleCancelPromotion = () => {
    sessionManager.getActiveController().cancelPendingPromotion();
  };

  const isWhitePawn = gameState.pendingPromotion && gameState.pendingPromotion.to[1] === '8';
  const prefix = isWhitePawn ? 'w' : 'b';

  return (
    <div className={`relative flex items-center justify-center p-2 rounded-xl bg-atlas-card/60 border border-atlas-border/80 shadow-2xl backdrop-blur-sm ${className}`}>
      <div 
        ref={containerRef} 
        className="w-[620px] h-[620px] max-w-full max-h-[75vh] aspect-square overflow-hidden rounded-lg shadow-inner"
      />

      {/* Pawn Promotion Modal Overlay */}
      {gameState.pendingPromotion && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center z-50 rounded-xl animate-fadeIn p-4">
          <div className="p-6 rounded-2xl bg-atlas-card border border-atlas-gold/50 shadow-gold-glow max-w-sm w-full text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-atlas-gold">
              <Crown className="w-5 h-5" />
              <h3 className="font-serif text-lg font-bold">Pawn Promotion</h3>
            </div>
            <p className="text-xs text-gray-300">
              Your pawn has reached the 8th rank. Choose which piece to summon onto the board:
            </p>

            <div className="grid grid-cols-4 gap-3 pt-2">
              {[
                { type: 'q' as PieceSymbol, name: 'Queen', key: `${prefix}Q` },
                { type: 'r' as PieceSymbol, name: 'Rook', key: `${prefix}R` },
                { type: 'b' as PieceSymbol, name: 'Bishop', key: `${prefix}B` },
                { type: 'n' as PieceSymbol, name: 'Knight', key: `${prefix}N` },
              ].map((p) => (
                <button
                  key={p.type}
                  onClick={() => handleSelectPromotion(p.type)}
                  className="p-3 rounded-xl bg-atlas-panel border border-atlas-border hover:border-atlas-gold hover:bg-atlas-gold/15 transition-all group flex flex-col items-center gap-1.5 shadow-md active:scale-95"
                >
                  <img
                    src={PIECE_TEXTURES[p.key]}
                    alt={p.name}
                    className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
                  />
                  <span className="text-[11px] font-mono font-semibold text-atlas-ivory group-hover:text-atlas-gold">
                    {p.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="pt-2">
              <button
                onClick={handleCancelPromotion}
                className="text-xs text-gray-500 hover:text-gray-300 font-mono transition"
              >
                Cancel Move
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
