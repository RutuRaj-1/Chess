import { test, expect } from '@playwright/test';

test.describe('Phase 5 PWA, Service Worker & Offline Capability Verification', () => {
  test('registers service worker, caches learning shell & Stockfish on demand, and renders offline', async ({ page, context }) => {
    await page.goto('/');

    // 1. Wait for Service Worker registration, activation & client control
    await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) throw new Error('SW unsupported');
      await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, {
      timeout: 15_000,
    });

    // 2. Confirm Stockfish WASM is NOT cached automatically on dashboard startup
    const engineCachedInitially = await page.evaluate(async () => {
      const cache = await caches.open('chess-atlas-engine-v1');
      const keys = await cache.keys();
      return keys.length;
    });
    expect(engineCachedInitially).toBe(0);

    // 3. Navigate to Settings -> trigger Prepare Offline & Download Engine
    await page.getByTestId('nav-settings').click();
    await page.getByRole('button', { name: 'Prepare Offline' }).click();
    await expect(page.getByText(/Cached \d+ learning modules/i)).toBeVisible({ timeout: 20_000 });

    await page.getByRole('button', { name: 'Download Engine' }).click();
    await expect(page.getByRole('button', { name: /Cached ✓/i })).toBeVisible({ timeout: 25_000 });

    // 4. Switch Chromium network context OFFLINE and verify cached Dashboard + Openings + Engine
    await context.setOffline(true);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('THE CHESS ATLAS', { exact: true })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('offline-indicator')).toBeVisible();

    // Navigate to Opening Kingdom while completely offline
    await page.getByTestId('nav-openings').click();
    await expect(page.getByText('Select Repertoire')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-testid="game-chessboard"] canvas')).toHaveCount(1);

    // Trigger Stockfish offline from cached WASM!
    await page.getByRole('button', { name: 'Analyse' }).click();
    await expect(page.getByTestId('engine-depth')).toContainText(/ply/i, { timeout: 20_000 });

    await context.setOffline(false);
  });
});
