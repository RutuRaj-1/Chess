import Phaser from 'phaser';
import { sessionManager, ChessController } from '../../services/ChessController';
import { ChessGameState, BoardOrientation } from '../../types/chess';
import { Square } from 'chess.js';
import { BoardOverlayManager } from '../overlays/BoardOverlayManager';
import { boardOverlayService } from '../../services/BoardOverlayService';
import { BOARD_THEMES, themeService } from '../../services/theme/ThemeService';
import { AppearancePreferences, BoardThemeDefinition } from '../../types/theme';
import { getPieceTextureKey } from '../assets/pieces';

export class ChessboardScene extends Phaser.Scene {
  private boardContainer!: Phaser.GameObjects.Container;
  private borderGfx!: Phaser.GameObjects.Graphics;
  private squareGraphics!: Phaser.GameObjects.Graphics;
  private highlightGraphics!: Phaser.GameObjects.Graphics;
  private overlayManager!: BoardOverlayManager;
  private coordTexts: Phaser.GameObjects.Text[] = [];
  private pieceSprites: Map<string, Phaser.GameObjects.Sprite> = new Map();
  private unsubscribeSession?: () => void;
  private unsubscribeController?: () => void;
  private unsubscribeOverlays?: () => void;
  private unsubscribeTheme?: () => void;
  private appearance: AppearancePreferences = themeService.getPreferences();
  private activeBoardTheme: BoardThemeDefinition = themeService.getBoardTheme();
  private activeController!: ChessController;
  private squareSize: number = 70;
  private boardOffset: { x: number; y: number } = { x: 30, y: 30 };
  private currentState?: ChessGameState;
  private isDraggingPiece: boolean = false;
  private draggedSquare: Square | null = null;
  private draggedSpriteOrigin: { x: number; y: number } | null = null;
  private lastAnimatedFen: string | null = null;

  constructor() {
    super({ key: 'ChessboardScene' });
  }

  create() {
    const { width, height } = this.scale;

    const minDim = Math.min(width, height);
    this.squareSize = Math.floor((minDim - 60) / 8);
    this.boardOffset = {
      x: Math.floor((width - this.squareSize * 8) / 2),
      y: Math.floor((height - this.squareSize * 8) / 2),
    };

    // Outer board decorative container
    this.boardContainer = this.add.container(this.boardOffset.x, this.boardOffset.y);

    // Board wood/stone background & border
    this.borderGfx = this.add.graphics();
    this.drawBoardBorder();

    // Graphics layers
    this.squareGraphics = this.add.graphics();
    this.highlightGraphics = this.add.graphics();
    this.boardContainer.add([this.squareGraphics, this.highlightGraphics]);

    // Visual Board Intelligence overlay manager
    this.overlayManager = new BoardOverlayManager(this, this.squareSize, this.boardOffset);

    this.drawBoardSquares();
    this.drawCoordinates('white');

    // Subscribe to Overlay Service
    this.unsubscribeOverlays = boardOverlayService.subscribe((snapshot) => {
      this.overlayManager.applySnapshot(snapshot);
    });

    // Subscribe to Board & Piece Themes dynamically
    this.unsubscribeTheme = themeService.subscribe((prefs) => {
      this.appearance = prefs;
      this.activeBoardTheme = BOARD_THEMES[prefs.boardTheme] ?? themeService.getBoardTheme();
      this.drawBoardBorder();
      this.drawBoardSquares();
      if (this.overlayManager) {
        this.overlayManager.setOverlayPalette(this.activeBoardTheme.overlayPalette);
      }
      if (this.currentState) {
        this.renderGameState(this.currentState);
      } else {
        this.drawCoordinates('white');
      }
    });

    // Subscribe to Active Chess Session dynamically
    this.unsubscribeSession = sessionManager.subscribeActive((controller) => {
      if (this.unsubscribeController) {
        this.unsubscribeController();
      }
      this.activeController = controller;
      this.unsubscribeController = controller.subscribe((state) => {
        this.currentState = state;
        this.renderGameState(state);
      });
    });

    this.events.once('shutdown', this.shutdown, this);
    this.events.once('destroy', this.shutdown, this);

    // Pointer event for click-to-move fallback
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDraggingPiece) {
        const square = this.getSquareFromPointer(pointer);
        if (square && this.activeController) {
          this.activeController.selectSquare(square);
        }
      }
    });

    // Drag-and-drop global listeners
    this.input.on('dragstart', (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Sprite) => {
      this.handleDragStart(gameObject);
    });

    this.input.on('drag', (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Sprite, dragX: number, dragY: number) => {
      this.handleDrag(gameObject, dragX, dragY);
    });

    this.input.on('dragend', (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Sprite) => {
      this.handleDragEnd(pointer, gameObject);
    });

    // Handle resize
    this.scale.on('resize', this.handleResize, this);
  }

  private isFlipped(): boolean {
    return this.currentState?.orientation === 'black';
  }

  private drawBoardBorder() {
    if (!this.borderGfx) return;
    this.borderGfx.clear();
    this.borderGfx.lineStyle(2, this.activeBoardTheme.outerBorderInt, 0.85);
    this.borderGfx.strokeRoundedRect(
      this.boardOffset.x - 4,
      this.boardOffset.y - 4,
      this.squareSize * 8 + 8,
      this.squareSize * 8 + 8,
      6
    );
    this.borderGfx.lineStyle(1, this.activeBoardTheme.innerAccentInt, 0.45);
    this.borderGfx.strokeRoundedRect(
      this.boardOffset.x - 8,
      this.boardOffset.y - 8,
      this.squareSize * 8 + 16,
      this.squareSize * 8 + 16,
      8
    );
  }

  private drawBoardSquares() {
    this.squareGraphics.clear();

    const lightColor = this.activeBoardTheme.lightSquareInt;
    const darkColor = this.activeBoardTheme.darkSquareInt;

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

  private drawCoordinates(orientation: BoardOrientation) {
    this.coordTexts.forEach((t) => t.destroy());
    this.coordTexts = [];
    if (!this.appearance.showCoordinates) return;

    const isBlack = orientation === 'black';
    const files = isBlack
      ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']
      : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = isBlack
      ? ['1', '2', '3', '4', '5', '6', '7', '8']
      : ['8', '7', '6', '5', '4', '3', '2', '1'];

    for (let i = 0; i < 8; i++) {
      // Files (bottom)
      const fileText = this.add.text(
        this.boardOffset.x + i * this.squareSize + this.squareSize / 2,
        this.boardOffset.y + 8 * this.squareSize + 6,
        files[i],
        {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '12px',
          color: this.activeBoardTheme.coordinateTextHex,
        }
      ).setOrigin(0.5, 0);
      this.coordTexts.push(fileText);

      // Ranks (left)
      const rankText = this.add.text(
        this.boardOffset.x - 12,
        this.boardOffset.y + i * this.squareSize + this.squareSize / 2,
        ranks[i],
        {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '12px',
          color: this.activeBoardTheme.coordinateTextHex,
        }
      ).setOrigin(1, 0.5);
      this.coordTexts.push(rankText);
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

    const isBlack = this.isFlipped();
    const files = isBlack
      ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']
      : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = isBlack
      ? ['1', '2', '3', '4', '5', '6', '7', '8']
      : ['8', '7', '6', '5', '4', '3', '2', '1'];

    return `${files[fileIdx]}${ranks[rankIdx]}` as Square;
  }

  private squareToCoords(square: Square): { x: number; y: number } {
    const fileChar = square[0];
    const rankChar = square[1];

    let fileIdx: number;
    let rankIdx: number;

    if (this.isFlipped()) {
      fileIdx = 'h'.charCodeAt(0) - fileChar.charCodeAt(0);
      rankIdx = parseInt(rankChar, 10) - 1;
    } else {
      fileIdx = fileChar.charCodeAt(0) - 'a'.charCodeAt(0);
      rankIdx = 8 - parseInt(rankChar, 10);
    }

    return {
      x: fileIdx * this.squareSize,
      y: rankIdx * this.squareSize,
    };
  }

  private handleDragStart(sprite: Phaser.GameObjects.Sprite) {
    const square = sprite.getData('square') as Square;
    if (!square || !this.activeController) return;

    const piece = this.activeController.getPieceAt(square);
    if (!piece || !this.activeController.canInteractWithPiece(piece.color)) return;

    this.isDraggingPiece = true;
    this.draggedSquare = square;
    this.draggedSpriteOrigin = { x: sprite.x, y: sprite.y };

    // Select square in controller to draw legal move dots
    this.activeController.selectSquare(square);

    // Bring sprite to front
    sprite.setDepth(100);
  }

  private handleDrag(sprite: Phaser.GameObjects.Sprite, dragX: number, dragY: number) {
    if (!this.isDraggingPiece) return;
    sprite.setPosition(dragX, dragY);
  }

  private handleDragEnd(pointer: Phaser.Input.Pointer, sprite: Phaser.GameObjects.Sprite) {
    if (!this.isDraggingPiece || !this.draggedSquare) return;

    const fromSquare = this.draggedSquare;
    const toSquare = this.getSquareFromPointer(pointer);

    this.isDraggingPiece = false;
    this.draggedSquare = null;
    sprite.setDepth(10);

    if (toSquare && toSquare !== fromSquare && this.activeController) {
      const moved = this.activeController.attemptMove(fromSquare, toSquare);
      if (!moved && this.draggedSpriteOrigin) {
        // Snap back to origin
        sprite.setPosition(this.draggedSpriteOrigin.x, this.draggedSpriteOrigin.y);
      }
    } else if (this.draggedSpriteOrigin) {
      sprite.setPosition(this.draggedSpriteOrigin.x, this.draggedSpriteOrigin.y);
    }
  }

  private renderGameState(state: ChessGameState) {
    this.highlightGraphics.clear();
    this.drawCoordinates(state.orientation || 'white');

    if (this.overlayManager) {
      this.overlayManager.setLayout(this.squareSize, this.boardOffset, state.orientation === 'black');
    }
    boardOverlayService.setPositionContext(state.fen, state.lastMove);

    // 1. Draw last move highlight
    if (state.lastMove && this.appearance.highlightLastMove) {
      const fromCoords = this.squareToCoords(state.lastMove.from);
      const toCoords = this.squareToCoords(state.lastMove.to);

      this.highlightGraphics.fillStyle(this.activeBoardTheme.selectionHighlightInt, 0.28);
      this.highlightGraphics.fillRect(fromCoords.x, fromCoords.y, this.squareSize, this.squareSize);
      this.highlightGraphics.fillRect(toCoords.x, toCoords.y, this.squareSize, this.squareSize);
    }

    // 2. Draw selected square highlight
    if (state.selectedSquare) {
      const coords = this.squareToCoords(state.selectedSquare);
      this.highlightGraphics.fillStyle(this.activeBoardTheme.selectionHighlightInt, 0.45);
      this.highlightGraphics.fillRect(coords.x, coords.y, this.squareSize, this.squareSize);
      this.highlightGraphics.lineStyle(2, this.activeBoardTheme.innerAccentInt, 0.9);
      this.highlightGraphics.strokeRect(coords.x + 1, coords.y + 1, this.squareSize - 2, this.squareSize - 2);

      // 3. Draw legal move indicators
      for (const dest of state.legalMovesForSelected) {
        const destCoords = this.squareToCoords(dest);
        const targetPiece = this.activeController?.getPieceAt(dest);

        if (targetPiece) {
          // Capture target: outer glowing red ring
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
    if (state.isCheck && this.activeController) {
      const board = this.activeController.getBoard();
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

    // 5. Update piece sprites
    this.updatePieces(state);
  }

  private updatePieces(state: ChessGameState) {
    if (!this.activeController) return;
    const board = this.activeController.getBoard();
    const activeSquares = new Set<string>();
    const shouldAnimateLastMove =
      state.lastMove !== null &&
      this.lastAnimatedFen !== state.fen &&
      !this.isDraggingPiece;

    // Transfer moved sprite from `from` to `to` so Phaser can tween it smoothly
    let animatedToSquare: string | null = null;
    if (shouldAnimateLastMove && state.lastMove) {
      const movingSprite = this.pieceSprites.get(state.lastMove.from);
      if (movingSprite) {
        const capturedSprite = this.pieceSprites.get(state.lastMove.to);
        if (capturedSprite && capturedSprite !== movingSprite) {
          capturedSprite.destroy();
        }
        this.pieceSprites.delete(state.lastMove.from);
        this.pieceSprites.set(state.lastMove.to, movingSprite);
        animatedToSquare = state.lastMove.to;
      }
    }
    this.lastAnimatedFen = state.fen;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const squareName = `${files[c]}${8 - r}` as Square;

        if (piece) {
          activeSquares.add(squareName);
          const baseCode = `${piece.color}${piece.type.toUpperCase()}`;
          const themedKey = getPieceTextureKey(this.appearance.pieceTheme, baseCode);
          const textureKey = this.textures.exists(themedKey) ? themedKey : baseCode;
          const targetCoords = this.squareToCoords(squareName);
          const posX = targetCoords.x + this.squareSize / 2;
          const posY = targetCoords.y + this.squareSize / 2;

          let sprite = this.pieceSprites.get(squareName);

          if (!sprite) {
            sprite = this.add.sprite(posX, posY, textureKey);
            sprite.setDisplaySize(this.squareSize * 0.85, this.squareSize * 0.85);
            sprite.setData('square', squareName);
            sprite.setInteractive({ draggable: true });
            sprite.setDepth(10);
            this.boardContainer.add(sprite);
            this.pieceSprites.set(squareName, sprite);
          } else {
            if (sprite.texture.key !== textureKey) {
              sprite.setTexture(textureKey);
            }
            if (!this.isDraggingPiece || this.draggedSquare !== squareName) {
              if (animatedToSquare === squareName) {
                this.tweens.killTweensOf(sprite);
                sprite.setDepth(25);
                this.tweens.add({
                  targets: sprite,
                  x: posX,
                  y: posY,
                  duration: 140,
                  ease: 'Cubic.easeOut',
                  onComplete: () => sprite?.setDepth(10),
                });
              } else {
                this.tweens.killTweensOf(sprite);
                sprite.setPosition(posX, posY);
              }
            }
            sprite.setData('square', squareName);
            sprite.setDisplaySize(this.squareSize * 0.85, this.squareSize * 0.85);
          }
        }
      }
    }

    // Remove sprites from squares that are now empty
    for (const [sq, sprite] of this.pieceSprites.entries()) {
      if (!activeSquares.has(sq)) {
        this.tweens.killTweensOf(sprite);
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
    this.drawBoardBorder();
    this.drawBoardSquares();
    if (this.overlayManager) {
      this.overlayManager.setLayout(this.squareSize, this.boardOffset, this.isFlipped());
    }
    if (this.currentState) {
      this.renderGameState(this.currentState);
    } else {
      this.drawCoordinates('white');
    }
  }

  shutdown() {
    if (this.unsubscribeSession) this.unsubscribeSession();
    if (this.unsubscribeController) this.unsubscribeController();
    if (this.unsubscribeOverlays) this.unsubscribeOverlays();
    if (this.unsubscribeTheme) this.unsubscribeTheme();
    this.unsubscribeSession = undefined;
    this.unsubscribeController = undefined;
    this.unsubscribeOverlays = undefined;
    this.unsubscribeTheme = undefined;
    if (this.overlayManager) {
      this.overlayManager.destroy();
    }
    this.scale.off('resize', this.handleResize, this);
  }

  destroy() {
    this.shutdown();
  }
}
