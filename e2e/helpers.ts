import { Page, expect } from '@playwright/test';

/**
 * Computes exact viewport coordinates for an algebraic chess square on the Phaser 620x620 canvas.
 * Matches ChessboardScene.ts geometry: squareSize=70, boardOffset={x:30, y:30}.
 */
export async function getSquareViewportPoint(
  page: Page,
  square: string,
  orientation: 'white' | 'black' = 'white'
): Promise<{ x: number; y: number }> {
  const canvas = page.locator('[data-testid="game-chessboard"] canvas').first();
  await expect(canvas).toBeVisible();
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box || box.width < 100 || box.height < 100) {
    throw new Error('Phaser chessboard canvas bounding box unavailable');
  }

  const fileChar = square[0];
  const rankNum = parseInt(square[1], 10);

  const fileIdx =
    orientation === 'black'
      ? 'h'.charCodeAt(0) - fileChar.charCodeAt(0)
      : fileChar.charCodeAt(0) - 'a'.charCodeAt(0);
  const rankIdx = orientation === 'black' ? rankNum - 1 : 8 - rankNum;

  const boardX = 30 + fileIdx * 70 + 35;
  const boardY = 30 + rankIdx * 70 + 35;

  return {
    x: box.x + (boardX / 620) * box.width,
    y: box.y + (boardY / 620) * box.height,
  };
}

export async function waitForChessboardReady(page: Page): Promise<void> {
  const canvas = page.locator('[data-testid="game-chessboard"] canvas').first();
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  // Allow BootScene -> PreloadScene -> ChessboardScene initialization to attach listeners
  await page.waitForTimeout(450);
}

export async function clickSquare(
  page: Page,
  square: string,
  orientation: 'white' | 'black' = 'white'
): Promise<void> {
  const pt = await getSquareViewportPoint(page, square, orientation);
  await page.mouse.click(pt.x, pt.y);
}

export async function dragSquare(
  page: Page,
  from: string,
  to: string,
  orientation: 'white' | 'black' = 'white'
): Promise<void> {
  const start = await getSquareViewportPoint(page, from, orientation);
  const end = await getSquareViewportPoint(page, to, orientation);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 10 });
  await page.mouse.up();
}
