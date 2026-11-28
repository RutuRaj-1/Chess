import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { createGameConfig } from '../../game/config';

interface PhaserGameContainerProps {
  className?: string;
  onSceneReady?: (scene: Phaser.Scene) => void;
}

export const PhaserGameContainer: React.FC<PhaserGameContainerProps> = ({
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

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

  return (
    <div className={`relative flex items-center justify-center p-2 rounded-xl bg-atlas-card/60 border border-atlas-border/80 shadow-2xl backdrop-blur-sm ${className}`}>
      <div 
        ref={containerRef} 
        className="w-[620px] h-[620px] max-w-full max-h-[75vh] aspect-square overflow-hidden rounded-lg shadow-inner"
      />
    </div>
  );
};
