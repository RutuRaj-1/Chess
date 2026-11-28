import Phaser from 'phaser';
import { PIECE_TEXTURES } from '../assets/pieces';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload() {
    // Load piece textures into Phaser texture manager using base64/data URIs
    Object.entries(PIECE_TEXTURES).forEach(([key, dataUri]) => {
      this.textures.addBase64(key, dataUri);
    });
  }

  create() {
    this.scene.start('ChessboardScene');
  }
}
