import { test, expect } from '@playwright/test';
import { clickSquare, waitForChessboardReady } from './helpers';

test.describe('Phase 6 Adaptive Review, Missions, Visual Themes & PWA Assets', () => {
  test('renders adaptive Study Missions, executes Review Centre recall, persists themes, and serves PNG PWA icons', async ({ page, request }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    // 1. Dashboard Phase 6 Daily Missions Widget & Workload Switcher
    await expect(page.getByTestId('daily-missions-widget')).toBeVisible();
    await page.getByTestId('workload-quick').click();
    await expect(page.locator('[data-testid^="mission-card-"]')).toHaveCount(2);

    await page.getByTestId('workload-deep').click();
    await expect(page.locator('[data-testid^="mission-card-"]')).toHaveCount(4);

    // 2. Navigate to Review Centre & interact with spaced-repetition queue
    await page.getByTestId('dashboard-review-card').click();
    await expect(page.getByTestId('review-centre-view')).toBeVisible();
    await waitForChessboardReady(page);
    await expect(page.getByTestId('review-active-title')).toBeVisible();

    // Filter to Checkmates -> Back-Rank Mate -> execute winning move Rd8# on canvas
    await page.getByTestId('review-cat-checkmate').click();
    await expect(page.getByTestId('review-active-title')).toHaveText('Back-Rank Mate');
    await expect(page.getByTestId('game-chessboard')).toHaveAttribute(
      'data-fen',
      '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'
    );
    await page.waitForTimeout(250);
    await clickSquare(page, 'd1', 'white');
    await page.waitForTimeout(120);
    await clickSquare(page, 'd8', 'white');
    await expect(page.getByTestId('game-chessboard')).toHaveAttribute('data-fen', /3R2k1\/5ppp/);
    await expect(page.getByTestId('review-feedback')).toContainText(/Recall complete/i);
    await expect(page.getByTestId('review-next-btn')).toBeVisible();
    await page.getByTestId('review-next-btn').click();

    // Verify Header Streak updated cleanly from genuine review completion (1 Day!)
    await expect(page.getByTestId('header-streak')).toContainText('1 Day');
    await expect(page.getByTestId('header-xp')).toContainText(/20 \/ 150 XP/);

    // 3. Configure Visual Theme & verify persistence across reload
    await page.getByTestId('nav-settings').click();
    await expect(page.getByTestId('appearance-settings-section')).toBeVisible();
    await page.getByTestId('board-theme-option-emerald-academy').click();
    await page.getByTestId('piece-theme-option-tournament-staunton').click();

    await expect(page.getByTestId('theme-live-preview')).toHaveAttribute('data-board-theme', 'emerald-academy');
    await expect(page.getByTestId('theme-live-preview')).toHaveAttribute('data-piece-theme', 'tournament-staunton');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByTestId('nav-settings').click();
    await expect(page.getByTestId('theme-live-preview')).toHaveAttribute('data-board-theme', 'emerald-academy');
    await expect(page.getByTestId('theme-live-preview')).toHaveAttribute('data-piece-theme', 'tournament-staunton');

    // 4. Verify Manifest & Raster PNG PWA Assets load HTTP 200 cleanly
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    const iconUrls: string[] = (manifest.icons as Array<{ src: string }>).map((i) => i.src);
    expect(iconUrls).toContain('/icons/icon-192.png');
    expect(iconUrls).toContain('/icons/icon-512.png');
    expect(iconUrls).toContain('/icons/icon-512-maskable.png');

    for (const iconUrl of ['/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-512-maskable.png', '/icons/favicon-32.png']) {
      const iconRes = await request.get(iconUrl);
      expect(iconRes.status(), `Failed loading PWA icon ${iconUrl}`).toBe(200);
      expect(iconRes.headers()['content-type']).toContain('image/png');
      const body = await iconRes.body();
      expect(body.byteLength).toBeGreaterThan(200);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
