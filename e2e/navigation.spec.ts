import { test, expect } from '@playwright/test';

test.describe('Test H & PWA Metadata — Full Route Transitions & Offline Support Readiness', () => {
  test('navigates across all Academy Realms and Settings without runtime errors or duplicate canvases', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    // Verify PWA web app manifest link resolves cleanly
    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBe(true);
    const manifest = await manifestRes.json();
    expect(manifest.name).toBe('The Chess Atlas');
    expect(manifest.short_name).toBe('Chess Atlas');
    expect(manifest.display).toBe('standalone');

    const routes: Array<{ id: string; expectedText: string; hasBoard: boolean }> = [
      { id: 'openings', expectedText: 'Select Repertoire', hasBoard: true },
      { id: 'tactics', expectedText: 'Tactical Objective', hasBoard: true },
      { id: 'endgames', expectedText: 'Endgame Mastery', hasBoard: true },
      { id: 'sparring', expectedText: 'New Sparring Match', hasBoard: true },
      { id: 'repertoire', expectedText: 'My Opening Systems', hasBoard: false },
      { id: 'analysis', expectedText: 'Game Review & Mistake Laboratory', hasBoard: false },
      { id: 'strategy', expectedText: 'Positional & Strategic Concepts', hasBoard: true },
      { id: 'checkmates', expectedText: 'Checkmate Pattern Mastery', hasBoard: true },
      { id: 'grandmaster', expectedText: 'The Paris Opera Game', hasBoard: true },
      { id: 'settings', expectedText: 'Account & Application Settings', hasBoard: false },
      { id: 'dashboard', expectedText: '7-Domain Chess Mastery Profile', hasBoard: false },
    ];

    for (const r of routes) {
      await page.getByTestId(`nav-${r.id}`).click();
      await expect(page.getByText(r.expectedText).first()).toBeVisible({ timeout: 20_000 });
      if (r.hasBoard) {
        await expect(page.locator('[data-testid="game-chessboard"] canvas')).toHaveCount(1);
      } else {
        await expect(page.locator('[data-testid="game-chessboard"] canvas')).toHaveCount(0);
      }
    }

    // Check Local-Only Cloud fallback notice on Settings when env unconfigured
    await page.getByTestId('nav-settings').click();
    await expect(page.getByTestId('cloud-unconfigured-notice')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
