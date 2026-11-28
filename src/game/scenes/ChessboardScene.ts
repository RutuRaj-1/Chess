import Phaser from 'phaser';
import { chessController } from '../../services/ChessController';
import { ChessGameState } from '../../types/chess';
import { Square } from 'chess.js';

export class ChessboardScene extends Phaser.Scene {
  private boardContainer!: Phaser.GameObjects.Container;
  private squareGraphics!: Phaser.GameObjects.Graphics;
  private highlightGraphics!: Phaser.GameObjects.Graphics;
  private pieceSprites: Map<string, Phaser.GameObjects.Sprite> = new Map();
  private unsubscribe?: () => void;
  private squareSize: number = 70;
  private boardOffset: { x: number; y: number } = { x: 30, y: 30 };
  private currentState?: ChessGameState;

  constructor() {
    super({ key: 'ChessboardScene' });
  }

  create() {
    const { width, height } = this.scale;

    // Calculate responsive square size based on canvas dimensions
    const minDim = Math.min(width, height);
    this.squareSize = Math.floor((minDim - 60) / 8);
    this.boardOffset = {
      x: Math.floor((width - this.squareSize * 8) / 2),
      y: Math.floor((height - this.squareSize * 8) / 2),
    };

    // Outer board decorative container
    this.boardContainer = this.add.container(this.boardOffset.x, this.boardOffset.y);

    // Board wood/stone background & border
    const borderGfx = this.add.graphics();
    borderGfx.lineStyle(2, 0x3d4860, 0.8);
    borderGfx.strokeRoundedRect(
      this.boardOffset.x - 4,
      this.boardOffset.y - 4,
      this.squareSize * 8 + 8,
      this.squareSize * 8 + 8,
      6
    );
    borderGfx.lineStyle(1, 0xe2b857, 0.4);
    borderGfx.strokeRoundedRect(
      this.boardOffset.x - 8,
      this.boardOffset.y - 8,
      this.squareSize * 8 + 16,
      this.squareSize * 8 + 16,
      8
    );

    // Graphics layers
    this.squareGraphics = this.add.graphics();
    this.highlightGraphics = this.add.graphics();
    this.boardContainer.add([this.squareGraphics, this.highlightGraphics]);

    this.drawBoardSquares();
    this.drawCoordinates();

    // Setup input handling
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.handlePointerDown(pointer);
    });

    // Subscribe to Shared Chess Controller
    this.unsubscribe = chessController.subscribe((state) => {
      this.currentState = state;
      this.renderGameState(state);
    });

    // Handle resize
    this.scale.on('resize', this.handleResize, this);
  }

  private drawBoardSquares() {
    this.squareGraphics.clear();

    const lightColor = 0xcac2b2; // warm alabaster/ivory
    const darkColor = 0x242a38;  // dark obsidian/slate

    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const isLight = (rank + file) % 2 === 0;
        const color = isLight ? lightColor : darkColor;

        this.squareGraphics.fillStyle(color, 1);
        this.squareGraphics.fillRect(
          file * this.squareSize,
          rank * this.squareSize,
          this.squareSize,
          this.squareSize
        );
      }
    }
  }

  private drawCoordinates() {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

    // Add file and rank markers around board
    for (let i = 0; i < 8; i++) {
      // Files (bottom)
      this.add.text(
        this.boardOffset.x + i * this.squareSize + this.squareSize / 2,
        this.boardOffset.y + 8 * this.squareSize + 6,
        files[i],
        {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '12px',
          color: '#a6863a',
        }
      ).setOrigin(0.5, 0);

      // Ranks (left)
      this.add.text(
        this.boardOffset.x - 12,
        this.boardOffset.y + i * this.squareSize + this.squareSize / 2,
        ranks[i],
        {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '12px',
          color: '#a6863a',
        }
      ).setOrigin(1, 0.5);
    }
  }

  private getSquareFromPointer(pointer: Phaser.Input.Pointer): Square | null {
    const relX = pointer.x - this.boardOffset.x;
    const relY = pointer.y - this.boardOffset.y;

    if (relX < 0 || relY < 0 || relX >= this.squareSize * 8 || relY >= this.squareSize * 8) {
      return null;
    }

    const fileIdx = Math.floor(relX / this.squareSize);
    const rankIdx = Math.floor(relY / this.squareSize);

    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

    const squareName = `${files[fileIdx]}${ranks[rankIdx]}` as Square;
    return squareName;
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer) {
    const square = this.getSquareFromPointer(pointer);
    chessController.selectSquare(square);
  }

  private renderGameState(state: ChessGameState) {
    this.highlightGraphics.clear();

    // 1. Draw last move highlight
    if (state.lastMove) {
      const fromCoords = this.squareToCoords(state.lastMove.from);
      const toCoords = this.squareToCoords(state.lastMove.to);

      this.highlightGraphics.fillStyle(0xe2b857, 0.28);
      this.highlightGraphics.fillRect(fromCoords.x, fromCoords.y, this.squareSize, this.squareSize);
      this.highlightGraphics.fillRect(toCoords.x, toCoords.y, this.squareSize, this.squareSize);
    }

    // 2. Draw selected square highlight
    if (state.selectedSquare) {
      const coords = this.squareToCoords(state.selectedSquare);
      this.highlightGraphics.fillStyle(0xe2b857, 0.5);
      this.highlightGraphics.fillRect(coords.x, coords.y, this.squareSize, this.squareSize);
      this.highlightGraphics.lineStyle(2, 0xffe484, 0.9);
      this.highlightGraphics.strokeRect(coords.x + 1, coords.y + 1, this.squareSize - 2, this.squareSize - 2);

      // 3. Draw legal move indicators
      for (const dest of state.legalMovesForSelected) {
        const destCoords = this.squareToCoords(dest);
        const targetPiece = chessController.getPieceAt(dest);

        if (targetPiece) {
          // Capture target: outer glowing ring
          this.highlightGraphics.lineStyle(3, 0xef4444, 0.85);
          this.highlightGraphics.strokeCircle(
            destCoords.x + this.squareSize / 2,
            destCoords.y + this.squareSize / 2,
            this.squareSize / 2 - 4
          );
        } else {
          // Empty square target: subtle centered gold dot
          this.highlightGraphics.fillStyle(0xe2b857, 0.65);
          this.highlightGraphics.fillCircle(
            destCoords.x + this.squareSize / 2,
            destCoords.y + this.squareSize / 2,
            this.squareSize * 0.16
          );
        }
      }
    }

    // 4. Highlight checked king
    if (state.isCheck) {
      const board = chessController.getBoard();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = board[r][c];
          if (piece && piece.type === 'k' && piece.color === state.turn) {
            const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
            const sq = `${files[c]}${8 - r}` as Square;
            const kCoords = this.squareToCoords(sq);
            this.highlightGraphics.fillStyle(0xef4444, 0.5);
            this.highlightGraphics.fillRect(kCoords.x, kCoords.y, this.squareSize, this.squareSize);
          }
        }
      }
    }

    // 5. Update pieces on board
    this.updatePieces(state);
  }

  private squareToCoords(square: Square): { x: number; y: number } {
    const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
    const rank = 8 - parseInt(square[1], 10);
    return {
      x: file * this.squareSize,
      y: rank * this.squareSize,
    };
  }

  private updatePieces(state: ChessGameState) {
    const board = chessController.getBoard();
    const activeSquares = new Set<string>();

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const squareName = `${files[c]}${8 - r}` as Square;

        if (piece) {
          activeSquares.add(squareName);
          const textureKey = `${piece.color}${piece.type.toUpperCase()}`;
          const targetCoords = this.squareToCoords(squareName);
          const posX = targetCoords.x + this.squareSize / 2;
          const posY = targetCoords.y + this.squareSize / 2;

          let sprite = this.pieceSprites.get(squareName);

          if (!sprite) {
            // Create piece sprite
            sprite = this.add.sprite(posX, posY, textureKey);
            sprite.setDisplaySize(this.squareSize * 0.85, this.squareSize * 0.85);
            this.boardContainer.add(sprite);
            this.pieceSprites.set(squareName, sprite);
          } else {
            if (sprite.texture.key !== textureKey) {
              sprite.setTexture(textureKey);
            }
            sprite.setPosition(posX, posY);
            sprite.setDisplaySize(this.squareSize * 0.85, this.squareSize * 0.85);
          }
        }
      }
    }

    // Remove sprites from squares that are now empty
    for (const [sq, sprite] of this.pieceSprites.entries()) {
      if (!activeSquares.has(sq)) {
        sprite.destroy();
        this.pieceSprites.delete(sq);
      }
    }
  }

  private handleResize() {
    const { width, height } = this.scale;
    const minDim = Math.min(width, height);
    this.squareSize = Math.floor((minDim - 60) / 8);
    this.boardOffset = {
      x: Math.floor((width - this.squareSize * 8) / 2),
      y: Math.floor((height - this.squareSize * 8) / 2),
    };

    this.boardContainer.setPosition(this.boardOffset.x, this.boardOffset.y);
    this.drawBoardSquares();
    if (this.currentState) {
      this.renderGameState(this.currentState);
    }
  }

  shutdown() {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    this.scale.off('resize', this.handleResize, this);
  }

  destroy() {
    this.shutdown();
  }
}
