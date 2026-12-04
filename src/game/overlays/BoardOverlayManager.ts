// BoardOverlayManager — Phase 3 (Visual Board Intelligence)
// Renders last-move, best-move, candidate & variation arrows, attack maps, tactical targets,
// square highlights, and strategic annotations on a dedicated Phaser Graphics layer.

import Phaser from 'phaser';
import {
  BoardOverlaySnapshot,
  OverlayArrow,
  OverlayArrowKind,
  SquareMarker,
  StrategicAnnotation,
  StrategicAnnotationKind,
} from '../../types/overlays';
import { BoardThemeDefinition } from '../../types/theme';

export type OverlayColor = 'best' | 'candidate' | 'threat' | 'gold' | 'custom' | 'key';

const COLOR_MAP: Record<OverlayColor, number> = {
  best: 0x2dd4bf,      // teal/cyan — best engine move
  candidate: 0x818cf8, // soft indigo — alternative candidates
  threat: 0xef4444,    // crimson — threats / black attacks / king danger
  gold: 0xe2b857,      // atlas-gold — variation / key theme
  custom: 0x60a5fa,    // sky blue — white attacks / defensive guard
  key: 0x34d399,       // emerald — key squares / safe squares
};

const ARROW_STYLES: Record<OverlayArrowKind, { color: number; alpha: number; widthFactor: number; headFactor: number }> = {
  best: { color: 0x2dd4bf, alpha: 0.88, widthFactor: 0.16, headFactor: 0.36 },
  candidate: { color: 0x818cf8, alpha: 0.58, widthFactor: 0.12, headFactor: 0.30 },
  variation: { color: 0xe2b857, alpha: 0.82, widthFactor: 0.14, headFactor: 0.33 },
  'last-move': { color: 0xe2b857, alpha: 0.45, widthFactor: 0.09, headFactor: 0.24 },
  threat: { color: 0xef4444, alpha: 0.78, widthFactor: 0.14, headFactor: 0.32 },
};

const ANNOTATION_STYLE: Record<StrategicAnnotationKind, { color: number; tag: string; textColor: string }> = {
  weak_square: { color: 0xf97316, tag: 'WEAK', textColor: '#ffedd5' },
  strong_square: { color: 0x2dd4bf, tag: 'STRONG', textColor: '#ccfbf1' },
  outpost: { color: 0x34d399, tag: 'OUTPOST', textColor: '#d1fae5' },
  open_file: { color: 0x60a5fa, tag: 'OPEN', textColor: '#dbeafe' },
  pawn_break: { color: 0xeab308, tag: 'BREAK', textColor: '#fef9c3' },
  king_danger: { color: 0xef4444, tag: 'DANGER', textColor: '#fee2e2' },
  tactical_target: { color: 0xf43f5e, tag: 'TARGET', textColor: '#ffe4e6' },
  defensive_resource: { color: 0x818cf8, tag: 'GUARD', textColor: '#e0e7ff' },
};

export interface OverlayRenderState {
  arrows: OverlayArrow[];
  markers: SquareMarker[];
  tacticalTargets: string[];
  attackMapWhite: string[];
  attackMapBlack: string[];
  strategicAnnotations: StrategicAnnotation[];
}

export class BoardOverlayManager {
  private scene: Phaser.Scene;
  private graphics: Phaser.GameObjects.Graphics;
  private labelTexts: Phaser.GameObjects.Text[] = [];
  private squareSize: number;
  private boardOffset: { x: number; y: number };
  private isFlipped: boolean = false;
  private overlayPalette?: BoardThemeDefinition['overlayPalette'];
  private state: OverlayRenderState = {
    arrows: [],
    markers: [],
    tacticalTargets: [],
    attackMapWhite: [],
    attackMapBlack: [],
    strategicAnnotations: [],
  };

  constructor(
    scene: Phaser.Scene,
    squareSize: number,
    boardOffset: { x: number; y: number }
  ) {
    this.scene = scene;
    this.squareSize = squareSize;
    this.boardOffset = boardOffset;
    this.graphics = scene.add.graphics();
    this.graphics.setDepth(50); // Above base square highlights (10), below dragged pieces (100)
  }

  public setLayout(squareSize: number, boardOffset: { x: number; y: number }, isFlipped: boolean): void {
    const changed =
      this.squareSize !== squareSize ||
      this.boardOffset.x !== boardOffset.x ||
      this.boardOffset.y !== boardOffset.y ||
      this.isFlipped !== isFlipped;
    this.squareSize = squareSize;
    this.boardOffset = boardOffset;
    this.isFlipped = isFlipped;
    if (changed) {
      this.redraw();
    }
  }

  public setFlipped(isFlipped: boolean): void {
    if (this.isFlipped !== isFlipped) {
      this.isFlipped = isFlipped;
      this.redraw();
    }
  }

  public setOverlayPalette(palette: BoardThemeDefinition['overlayPalette']): void {
    this.overlayPalette = palette;
    this.redraw();
  }

  private getColor(color: OverlayColor): number {
    if (!this.overlayPalette) return COLOR_MAP[color];
    switch (color) {
      case 'best':
        return this.overlayPalette.bestArrowInt;
      case 'candidate':
        return this.overlayPalette.candidateArrowInt;
      case 'threat':
        return this.overlayPalette.threatArrowInt;
      case 'gold':
        return this.overlayPalette.variationArrowInt;
      case 'custom':
        return this.overlayPalette.whiteAttackInt;
      case 'key':
        return this.overlayPalette.keySquareInt;
    }
  }

  private getArrowColor(kind: OverlayArrowKind): number {
    if (!this.overlayPalette) return ARROW_STYLES[kind].color;
    switch (kind) {
      case 'best':
        return this.overlayPalette.bestArrowInt;
      case 'candidate':
        return this.overlayPalette.candidateArrowInt;
      case 'variation':
        return this.overlayPalette.variationArrowInt;
      case 'last-move':
        return this.overlayPalette.lastMoveArrowInt;
      case 'threat':
        return this.overlayPalette.threatArrowInt;
    }
  }

  public applySnapshot(snapshot: BoardOverlaySnapshot): void {
    const arrows: OverlayArrow[] = [];
    if (snapshot.lastMoveArrow) arrows.push(snapshot.lastMoveArrow);
    for (const c of snapshot.candidateArrows) arrows.push(c);
    if (snapshot.variationArrow) arrows.push(snapshot.variationArrow);
    if (snapshot.bestMoveArrow) arrows.push(snapshot.bestMoveArrow);

    this.state = {
      arrows,
      markers: snapshot.squareMarkers,
      tacticalTargets: snapshot.tacticalTargets,
      attackMapWhite: snapshot.attackMapSquaresWhite,
      attackMapBlack: snapshot.attackMapSquaresBlack,
      strategicAnnotations: snapshot.strategicAnnotations,
    };
    this.redraw();
  }

  public drawArrow(from: string, to: string, color: OverlayColor = 'best'): void {
    const kind: OverlayArrowKind =
      color === 'candidate' ? 'candidate' : color === 'threat' ? 'threat' : color === 'gold' ? 'variation' : 'best';
    this.state.arrows = this.state.arrows.filter((a) => !(a.from === from && a.to === to && a.kind === kind));
    this.state.arrows.push({ from: from as OverlayArrow['from'], to: to as OverlayArrow['to'], kind });
    this.redraw();
  }

  public drawSquareHighlight(square: string, color: OverlayColor = 'best'): void {
    this.state.markers = this.state.markers.filter((m) => m.square !== square);
    this.state.markers.push({ square: square as SquareMarker['square'], color, style: 'fill' });
    this.redraw();
  }

  public clearAll(): void {
    this.state = {
      arrows: [],
      markers: [],
      tacticalTargets: [],
      attackMapWhite: [],
      attackMapBlack: [],
      strategicAnnotations: [],
    };
    this.graphics.clear();
    this.clearLabels();
  }

  // ─── Pure coordinate geometry (exported logic usable in unit tests) ─────────

  public static computeSquareCenter(
    sq: string,
    squareSize: number,
    boardOffset: { x: number; y: number },
    isFlipped: boolean
  ): { cx: number; cy: number } | null {
    if (!sq || sq.length < 2) return null;
    const file = sq[0];
    const rank = sq[1];
    if (file < 'a' || file > 'h' || rank < '1' || rank > '8') return null;

    const fileIdx = isFlipped
      ? 'h'.charCodeAt(0) - file.charCodeAt(0)
      : file.charCodeAt(0) - 'a'.charCodeAt(0);
    const rankIdx = isFlipped
      ? parseInt(rank, 10) - 1
      : 8 - parseInt(rank, 10);

    return {
      cx: boardOffset.x + fileIdx * squareSize + squareSize / 2,
      cy: boardOffset.y + rankIdx * squareSize + squareSize / 2,
    };
  }

  private squareToPixel(sq: string): { cx: number; cy: number } | null {
    return BoardOverlayManager.computeSquareCenter(sq, this.squareSize, this.boardOffset, this.isFlipped);
  }

  private clearLabels(): void {
    this.labelTexts.forEach((t) => t.destroy());
    this.labelTexts = [];
  }

  private redraw(): void {
    this.graphics.clear();
    this.clearLabels();

    // 1. Attack map overlays (soft hatched/diagonal corner tint, distinct from legal move dots)
    this.renderAttackMaps();

    // 2. Square highlights / markers
    for (const marker of this.state.markers) {
      this.renderSquareMarker(marker);
    }

    // 3. Strategic annotations (labeled square overlays)
    for (const ann of this.state.strategicAnnotations) {
      this.renderStrategicAnnotation(ann);
    }

    // 4. Tactical target markers (corner reticle brackets)
    for (const sq of this.state.tacticalTargets) {
      this.renderTacticalTarget(sq);
    }

    // 5. Arrows rendered last so they float cleanly above square shading
    for (const arrow of this.state.arrows) {
      this.renderArrow(arrow);
    }
  }

  private renderAttackMaps(): void {
    const whiteSet = new Set(this.state.attackMapWhite);
    const blackSet = new Set(this.state.attackMapBlack);
    const allSquares = new Set([...whiteSet, ...blackSet]);
    const half = this.squareSize / 2;

    for (const sq of allSquares) {
      const center = this.squareToPixel(sq);
      if (!center) continue;
      const byWhite = whiteSet.has(sq);
      const byBlack = blackSet.has(sq);
      const x = center.cx - half;
      const y = center.cy - half;

      if (byWhite && byBlack) {
        // Contested square: amber-purple split border
        this.graphics.fillStyle(0xa855f7, 0.16);
        this.graphics.fillRect(x + 2, y + 2, this.squareSize - 4, this.squareSize - 4);
        this.graphics.lineStyle(1.5, 0xc084fc, 0.55);
        this.graphics.strokeRect(x + 2, y + 2, this.squareSize - 4, this.squareSize - 4);
      } else if (byWhite) {
        const c = this.getColor('custom');
        this.graphics.fillStyle(c, 0.14);
        this.graphics.fillRect(x + 2, y + 2, this.squareSize - 4, this.squareSize - 4);
        this.graphics.lineStyle(1, c, 0.45);
        this.graphics.strokeRect(x + 2, y + 2, this.squareSize - 4, this.squareSize - 4);
      } else if (byBlack) {
        const c = this.getColor('threat');
        this.graphics.fillStyle(c, 0.16);
        this.graphics.fillRect(x + 2, y + 2, this.squareSize - 4, this.squareSize - 4);
        this.graphics.lineStyle(1, c, 0.45);
        this.graphics.strokeRect(x + 2, y + 2, this.squareSize - 4, this.squareSize - 4);
      }
    }
  }

  private renderSquareMarker(marker: SquareMarker): void {
    const center = this.squareToPixel(marker.square);
    if (!center) return;
    const col = this.getColor(marker.color);
    const half = this.squareSize / 2;

    if (marker.style === 'ring') {
      this.graphics.lineStyle(3, col, 0.85);
      this.graphics.strokeCircle(center.cx, center.cy, half - 5);
    } else if (marker.style === 'target') {
      this.renderTacticalTarget(marker.square, col);
    } else {
      this.graphics.fillStyle(col, 0.28);
      this.graphics.fillRect(center.cx - half + 1, center.cy - half + 1, this.squareSize - 2, this.squareSize - 2);
      this.graphics.lineStyle(2, col, 0.7);
      this.graphics.strokeRect(center.cx - half + 1, center.cy - half + 1, this.squareSize - 2, this.squareSize - 2);
    }
  }

  private renderTacticalTarget(square: string, color: number = this.getColor('threat')): void {
    const center = this.squareToPixel(square);
    if (!center) return;
    const half = this.squareSize / 2 - 4;
    const arm = Math.max(8, this.squareSize * 0.22);

    this.graphics.lineStyle(2.5, color, 0.9);
    // Top-left corner bracket
    this.graphics.beginPath();
    this.graphics.moveTo(center.cx - half, center.cy - half + arm);
    this.graphics.lineTo(center.cx - half, center.cy - half);
    this.graphics.lineTo(center.cx - half + arm, center.cy - half);
    // Top-right corner bracket
    this.graphics.moveTo(center.cx + half - arm, center.cy - half);
    this.graphics.lineTo(center.cx + half, center.cy - half);
    this.graphics.lineTo(center.cx + half, center.cy - half + arm);
    // Bottom-right corner bracket
    this.graphics.moveTo(center.cx + half, center.cy + half - arm);
    this.graphics.lineTo(center.cx + half, center.cy + half);
    this.graphics.lineTo(center.cx + half - arm, center.cy + half);
    // Bottom-left corner bracket
    this.graphics.moveTo(center.cx - half + arm, center.cy + half);
    this.graphics.lineTo(center.cx - half, center.cy + half);
    this.graphics.lineTo(center.cx - half, center.cy + half - arm);
    this.graphics.strokePath();
  }

  private renderStrategicAnnotation(ann: StrategicAnnotation): void {
    const center = this.squareToPixel(ann.square);
    if (!center) return;
    const style = ANNOTATION_STYLE[ann.kind];
    const half = this.squareSize / 2;
    const x = center.cx - half;
    const y = center.cy - half;

    this.graphics.fillStyle(style.color, 0.22);
    this.graphics.fillRect(x + 1, y + 1, this.squareSize - 2, this.squareSize - 2);
    this.graphics.lineStyle(2, style.color, 0.78);
    this.graphics.strokeRect(x + 1, y + 1, this.squareSize - 2, this.squareSize - 2);

    const tag = ann.label || style.tag;
    const text = this.scene.add
      .text(x + 3, y + 2, tag, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: `${Math.max(8, Math.floor(this.squareSize * 0.14))}px`,
        color: style.textColor,
        backgroundColor: '#0f141eCC',
        padding: { x: 3, y: 1 },
      })
      .setDepth(52);
    this.labelTexts.push(text);
  }

  private renderArrow(spec: OverlayArrow): void {
    const from = this.squareToPixel(spec.from);
    const to = this.squareToPixel(spec.to);
    if (!from || !to) return;

    const style = ARROW_STYLES[spec.kind];
    const arrowColor = this.getArrowColor(spec.kind);
    const dx = to.cx - from.cx;
    const dy = to.cy - from.cy;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return;

    const ux = dx / len;
    const uy = dy / len;

    // Slight start inset so arrows begin near piece center cleanly
    const startX = from.cx + ux * (this.squareSize * 0.14);
    const startY = from.cy + uy * (this.squareSize * 0.14);
    const tipX = to.cx - ux * (this.squareSize * 0.08);
    const tipY = to.cy - uy * (this.squareSize * 0.08);

    const shaftWidth = this.squareSize * style.widthFactor;
    const headLength = this.squareSize * style.headFactor;
    const headWidth = this.squareSize * (style.widthFactor * 2.15);

    const shaftEndX = tipX - ux * headLength;
    const shaftEndY = tipY - uy * headLength;

    const px = -uy;
    const py = ux;

    this.graphics.fillStyle(arrowColor, style.alpha);
    this.graphics.lineStyle(0, arrowColor, 0);

    const shaftPoints = [
      { x: startX + (px * shaftWidth) / 2, y: startY + (py * shaftWidth) / 2 },
      { x: shaftEndX + (px * shaftWidth) / 2, y: shaftEndY + (py * shaftWidth) / 2 },
      { x: shaftEndX - (px * shaftWidth) / 2, y: shaftEndY - (py * shaftWidth) / 2 },
      { x: startX - (px * shaftWidth) / 2, y: startY - (py * shaftWidth) / 2 },
    ];
    this.graphics.fillPoints(shaftPoints, true);

    const headPoints = [
      { x: tipX, y: tipY },
      { x: shaftEndX + (px * headWidth) / 2, y: shaftEndY + (py * headWidth) / 2 },
      { x: shaftEndX - (px * headWidth) / 2, y: shaftEndY - (py * headWidth) / 2 },
    ];
    this.graphics.fillPoints(headPoints, true);
  }

  public destroy(): void {
    this.clearLabels();
    this.graphics.destroy();
  }
}
