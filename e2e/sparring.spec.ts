import { test, expect } from '@playwright/test';
import { clickSquare, waitForChessboardReady } from './helpers';

test.describe('Tests D & E — AI Sparring Arena (Real Stockfish 19 WASM)', () => {
  test('Test D: Play as White, receive real legal Stockfish reply, test Undo & Restart safely', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('nav-sparring').click();
    await waitForChessboardReady(page);

    await page.getByRole('button', { name: 'Start Game' }).click();
    await expect(page.getByTestId('sparring-status')).toContainText('Your move');

    // Play 1. e4 via canvas click-to-move
    await clickSquare(page, 'e2', 'white');
    await page.waitForTimeout(120);
    await clickSquare(page, 'e4', 'white');

    const chronicle = page.getByTestId('sparring-move-chronicle');
    await expect(chronicle).toContainText('e4');

    // Wait for real Stockfish 19 WASM response move (ply count increases to >= 2 and turn returns to player)
    await expect(chronicle).toContainText('2 ply', { timeout: 25_000 });
    await expect(page.getByTestId('sparring-status')).toContainText('Your move', { timeout: 25_000 });

    // Test Practice-mode Undo back to 0 ply
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(chronicle).toContainText('0 ply');

    // Test Restart resets cleanly without stale responses mutating board
    await page.getByRole('button', { name: 'Restart' }).click();
    await page.waitForTimeout(500);
    await expect(chronicle).toContainText('0 ply');
  });

  test('Test E: Play as Black — Stockfish makes opening move automatically and accepts legal reply', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('nav-sparring').click();
    await waitForChessboardReady(page);

    // Choose Black & Beginner difficulty
    await page.getByRole('button', { name: 'black', exact: true }).click();
    await page.getByRole('button', { name: 'Start Game' }).click();

    const chronicle = page.getByTestId('sparring-move-chronicle');
    // Stockfish automatically calculates & makes White's move 1
    await expect(chronicle).toContainText('1 ply', { timeout: 25_000 });
    await expect(page.getByTestId('sparring-status')).toContainText('Your move', { timeout: 25_000 });

    // Player makes legal Black reply e7 -> e5 (flipped orientation = 'black')
    // Fallback to d7 -> d5 if Stockfish happened to open with something allowing either, e.g. e7-e5 or c7-c5!
    // Actually 1...c5 is ALWAYS legal against ANY White opening move in chess!
    await clickSquare(page, 'c7', 'black');
    await page.waitForTimeout(120);
    await clickSquare(page, 'c5', 'black');

    await expect(chronicle).toContainText('c5');
    // Wait for Stockfish move 2 (ply >= 3)
    await expect(chronicle).toContainText('3 ply', { timeout: 25_000 });
  });
});
