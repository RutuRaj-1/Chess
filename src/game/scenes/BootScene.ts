import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Basic boot assets if any
  }

  create() {
    this.scene.start('PreloadScene');
  }
}
