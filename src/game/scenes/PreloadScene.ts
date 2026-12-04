import Phaser from 'phaser';
import { ALL_THEME_PIECE_TEXTURES } from '../assets/pieces';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload() {
    // Load all curated piece themes into Phaser texture manager via inline SVG Data URIs
    Object.entries(ALL_THEME_PIECE_TEXTURES).forEach(([key, dataUri]) => {
      if (!this.textures.exists(key)) {
        this.textures.addBase64(key, dataUri);
      }
    });
  }

  create() {
    this.scene.start('ChessboardScene');
  }
}
