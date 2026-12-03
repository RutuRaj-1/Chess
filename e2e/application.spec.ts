import { test, expect } from '@playwright/test';

test.describe('Test A — Application Startup & Lazy Loading', () => {
  test('renders Sanctum Dashboard cleanly without uncaught errors or eager Phaser bundle', async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    const requestedUrls: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('request', (req) => requestedUrls.push(req.url()));

    await page.goto('/');
    await expect(page.getByText('THE CHESS ATLAS', { exact: true })).toBeVisible();
    await expect(page.getByTestId('skill-radar-widget')).toBeVisible();
    await expect(page.getByText('7-Domain Chess Mastery Profile')).toBeVisible();

    // Ensure Phaser chunk is NOT downloaded on Dashboard alone
    const phaserRequests = requestedUrls.filter((u) => /phaser.*\.js/i.test(u));
    expect(phaserRequests).toHaveLength(0);

    // Ensure zero fatal JS/console errors
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
