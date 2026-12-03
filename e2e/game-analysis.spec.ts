import { test, expect } from '@playwright/test';
import { waitForChessboardReady } from './helpers';

test.describe('Test F — Game Analysis Laboratory PGN Import, Review, Graph & Cancel', () => {
  test('imports sample PGN, runs Stockfish quick review, renders eval graph, navigates & cancels', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('nav-analysis').click();

    // Open Import modal and load bundled sample PGN
    await page.getByRole('button', { name: /Import PGN Games/i }).click();
    await page.getByRole('button', { name: /Load Sample \(Chess\.com style\)/i }).click();
    await expect(page.getByText(/Valid:\s*1/i)).toBeVisible();
    await page.getByRole('button', { name: /Import 1 Valid Game/i }).click();

    await waitForChessboardReady(page);
    await expect(page.getByText('AtlasLearner vs Opponent42').first()).toBeVisible();

    // Run Quick Analysis
    await page.getByRole('button', { name: 'Quick' }).click();
    await page.getByRole('button', { name: /Analyse Full Game/i }).click();

    // Verify live progress bar appears
    await expect(page.getByTestId('analysis-progress')).toBeVisible({ timeout: 15_000 });

    // Wait for completion or substantial progress, then test Re-run + Cancel cleanly!
    // Wait until evaluation graph populates after Quick review finishes (~4-10s for 36 ply at 250ms/ply)
    await expect(page.getByTestId('evaluation-graph').locator('svg')).toBeVisible({ timeout: 45_000 });

    // Navigate to a move via move button and check ply counter updates
    await page.getByRole('button', { name: '1. e4' }).first().click();
    await expect(page.getByText(/Ply 1 \/ 36/)).toBeVisible();

    // Verify Cancel works cleanly when re-running Deep analysis
    await page.getByRole('button', { name: 'Deep' }).click();
    await page.getByRole('button', { name: /Re-run Stockfish Game Review/i }).click();
    await expect(page.getByTestId('analysis-progress')).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: /Cancel Analysis/i }).click();
    await expect(page.getByTestId('analysis-progress')).toHaveCount(0);
  });
});
