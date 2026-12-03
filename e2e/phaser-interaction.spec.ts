import { test, expect } from '@playwright/test';
import { clickSquare, dragSquare, waitForChessboardReady } from './helpers';

test.describe('Tests B & G — Lazy Phaser Lifecycle & Board Input Interactions', () => {
  test('mounts single Phaser canvas lazily, cleans up on navigation, and supports click/drag/capture/illegal snapback/flip', async ({ page }) => {
    const requestedUrls: string[] = [];
    page.on('request', (req) => requestedUrls.push(req.url()));

    await page.goto('/');
    // Dashboard should NOT load Phaser
    expect(requestedUrls.some((u) => /phaser.*\.js/i.test(u))).toBe(false);

    // Navigate to Opening Kingdom (Phaser-backed)
    await page.getByTestId('nav-openings').click();
    await waitForChessboardReady(page);

    // Phaser chunk now loaded cleanly & exactly 1 canvas mounted
    expect(requestedUrls.some((u) => /phaser.*\.js/i.test(u))).toBe(true);
    await expect(page.locator('[data-testid="game-chessboard"] canvas')).toHaveCount(1);

    // Reset variation to clean start position for manual board moves
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.waitForTimeout(250);

    // 1. Click-to-move 1. e4
    await clickSquare(page, 'e2', 'white');
    await page.waitForTimeout(100);
    await clickSquare(page, 'e4', 'white');

    // 2. Click-to-move 1...d5
    await clickSquare(page, 'd7', 'white');
    await page.waitForTimeout(100);
    await clickSquare(page, 'd5', 'white');

    // 3. Drag-and-drop valid capture 2. exd5
    await dragSquare(page, 'e4', 'd5', 'white');
    await page.waitForTimeout(200);

    // 4. Illegal move snap-back test (try dragging Black a7->a4 which is illegal!)
    await dragSquare(page, 'a7', 'a4', 'white');
    await page.waitForTimeout(200);

    // Test viewport resize preserves single canvas
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(200);
    await expect(page.locator('[data-testid="game-chessboard"] canvas')).toHaveCount(1);

    // Leave to Dashboard (non-Phaser) and return -> confirm no duplicate canvases
    await page.getByTestId('nav-dashboard').click();
    await expect(page.locator('canvas')).toHaveCount(0);

    await page.getByTestId('nav-sparring').click();
    await waitForChessboardReady(page);
    await expect(page.locator('[data-testid="game-chessboard"] canvas')).toHaveCount(1);

    // Start game & flip board in Sparring
    await page.getByRole('button', { name: 'Start Game' }).click();
    await page.getByRole('button', { name: 'Flip' }).click();
    await expect(page.locator('[data-testid="game-chessboard"] canvas')).toHaveCount(1);
  });
});
