import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { ChessboardScene } from './scenes/ChessboardScene';
import { AcademyScene } from './scenes/AcademyScene';

export function createGameConfig(containerId: string): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent: containerId,
    backgroundColor: '#0b0d11',
    transparent: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 620,
      height: 620,
    },
    scene: [BootScene, PreloadScene, ChessboardScene, AcademyScene],
    physics: {
      default: 'arcade',
      arcade: {
        debug: false,
      },
    },
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: true,
    },
  };
}
