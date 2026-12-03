import { test, expect } from '@playwright/test';
import { waitForChessboardReady } from './helpers';

test.describe('Test C — Real Stockfish 19 WASM Web Worker Verification', () => {
  test('loads real locally hosted Stockfish JS + WASM assets, handshakes UCI, analyses, and stops cleanly', async ({ page }) => {
    const engineResponses: { url: string; status: number }[] = [];
    const pageErrors: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.url().includes('/engine/stockfish-19-lite-single.')) {
        engineResponses.push({ url: res.url(), status: res.status() });
      }
    });

    await page.goto('/');
    await page.getByTestId('nav-openings').click();
    await waitForChessboardReady(page);

    // Trigger real Stockfish analysis
    await page.getByRole('button', { name: 'Analyse' }).click();

    // Verify real HTTP 200 requests for BOTH JS worker and WASM binary
    await expect
      .poll(() => engineResponses.some((r) => r.url.endsWith('.js') && r.status === 200))
      .toBe(true);
    await expect
      .poll(() => engineResponses.some((r) => r.url.endsWith('.wasm') && r.status === 200), {
        timeout: 20_000,
      })
      .toBe(true);

    // Wait for real UCI depth & evaluation/best-move output (proving uciok + readyok succeeded)
    const depthEl = page.getByTestId('engine-depth');
    await expect(depthEl).toContainText(/ply/i, { timeout: 20_000 });

    const bestMoveEl = page.getByTestId('engine-best-move');
    await expect(bestMoveEl).not.toHaveText(/^(—|Calculating\.\.\.)$/, { timeout: 20_000 });

    // Verify Stop Analysis works cleanly
    const stopBtn = page.getByRole('button', { name: 'Stop' });
    if (await stopBtn.isVisible()) {
      await stopBtn.click();
    }
    await expect(page.getByTestId('engine-status')).toHaveText(/ready/i);

    // Switch variation move & verify fresh position doesn't crash
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    expect(pageErrors).toEqual([]);
  });
});
