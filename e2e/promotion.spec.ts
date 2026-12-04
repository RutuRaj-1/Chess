import { test, expect } from '@playwright/test';
import { clickSquare, waitForChessboardReady } from './helpers';

test.describe('Phase 6 Module F: Pawn Promotion Modal & Interaction Reliability', () => {
  test('supports White & Black orientations, Q/R/B/N promotion choices, cancel recovery, and theme switches cleanly', async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await page.getByTestId('nav-openings').click();
    await waitForChessboardReady(page);

    const board = page.getByTestId('game-chessboard');
    const fenInput = page.getByTestId('opening-custom-fen-input');
    const loadBtn = page.getByTestId('opening-load-fen-btn');

    // 1. White Promotion & Cancel Recovery
    const whitePromoFen = '6k1/4P3/4K3/8/8/8/8/8 w - - 0 1';
    await fenInput.fill(whitePromoFen);
    await loadBtn.click();
    await expect(board).toHaveAttribute('data-fen', whitePromoFen);

    // Click e7 -> e8 triggers Pawn Promotion modal
    await clickSquare(page, 'e7', 'white');
    await clickSquare(page, 'e8', 'white');
    await expect(page.getByTestId('promotion-modal')).toBeVisible();

    // Verify all 4 promotion choices render
    await expect(page.getByTestId('promotion-choice-q')).toBeVisible();
    await expect(page.getByTestId('promotion-choice-r')).toBeVisible();
    await expect(page.getByTestId('promotion-choice-b')).toBeVisible();
    await expect(page.getByTestId('promotion-choice-n')).toBeVisible();

    // Cancel move preserves pawn on e7 cleanly without leaving modal stuck
    await page.getByTestId('promotion-cancel').click();
    await expect(page.getByTestId('promotion-modal')).toBeHidden();
    await expect(board).toHaveAttribute('data-fen', whitePromoFen);

    // Promote cleanly to Queen, then test Rook, Bishop underpromotions
    await clickSquare(page, 'e7', 'white');
    await clickSquare(page, 'e8', 'white');
    await expect(page.getByTestId('promotion-modal')).toBeVisible();
    await page.getByTestId('promotion-choice-q').click();
    await expect(page.getByTestId('promotion-modal')).toBeHidden();
    await expect(board).toHaveAttribute('data-fen', /4Q1k1\/8\/4K3/);

    // Reload same FEN -> promote to Rook
    await fenInput.fill(whitePromoFen);
    await loadBtn.click();
    await clickSquare(page, 'e7', 'white');
    await clickSquare(page, 'e8', 'white');
    await page.getByTestId('promotion-choice-r').click();
    await expect(board).toHaveAttribute('data-fen', /4R1k1\/8\/4K3/);

    // Reload same FEN -> promote to Bishop
    await fenInput.fill(whitePromoFen);
    await loadBtn.click();
    await clickSquare(page, 'e7', 'white');
    await clickSquare(page, 'e8', 'white');
    await page.getByTestId('promotion-choice-b').click();
    await expect(board).toHaveAttribute('data-fen', /4B1k1\/8\/4K3/);

    // 2. Black Orientation Promotion (Flipped Board -> Knight Underpromotion)
    const blackPromoFen = '6K1/8/8/8/8/3k4/4p3/8 b - - 0 1';
    await fenInput.fill(blackPromoFen);
    await loadBtn.click();
    await page.getByTestId('opening-flip-board').click();
    await expect(board).toHaveAttribute('data-orientation', 'black');

    // Click e2 -> e1 in flipped ('black') orientation
    await clickSquare(page, 'e2', 'black');
    await clickSquare(page, 'e1', 'black');
    await expect(page.getByTestId('promotion-modal')).toBeVisible();
    await page.getByTestId('promotion-choice-n').click();
    await expect(page.getByTestId('promotion-modal')).toBeHidden();
    await expect(board).toHaveAttribute('data-fen', /\/4n3 w - - 0 2$/);

    // 3. Switch Visual Theme cleanly during active play, return to board with no leftover modal
    await page.getByTestId('nav-settings').click();
    await page.getByTestId('board-theme-option-royal-walnut').click();
    await page.getByTestId('piece-theme-option-royal-gold').click();
    await page.getByTestId('nav-openings').click();
    await waitForChessboardReady(page);
    await expect(page.getByTestId('promotion-modal')).toBeHidden();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
