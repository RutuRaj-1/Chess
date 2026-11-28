import Phaser from 'phaser';

export class AcademyScene extends Phaser.Scene {
  constructor() {
    super({ key: 'AcademyScene' });
  }

  create() {
    const { width, height } = this.scale;
    
    // Atmospheric dark academy particle glow
    const particles = this.add.particles(0, 0, undefined, {
      x: { min: 0, max: width },
      y: { min: 0, max: height },
      speed: { min: 5, max: 20 },
      angle: { min: 250, max: 290 },
      scale: { start: 1, end: 0 },
      alpha: { start: 0.3, end: 0 },
      lifespan: 3000,
      frequency: 200,
      tint: 0xe2b857,
    });

    this.add.text(width / 2, height / 2, 'THE CHESS ATLAS ACADEMY', {
      fontFamily: 'Cinzel',
      fontSize: '24px',
      color: '#e2b857',
    }).setOrigin(0.5);
  }
}
