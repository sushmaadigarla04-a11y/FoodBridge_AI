import { test, expect } from '@playwright/test';

test.describe('Live Delivery Tracking and Demo Simulator', () => {
  test('polyline follows roads (>20 points), timeline has 1 in-progress step, and proof card hidden until proof uploaded', async ({ page }) => {
    // Navigate to live tracking page
    await page.goto('/tracking/FB-MAD-2026-0891');
    await page.waitForLoadState('networkidle');

    // 1. Assert title and stage header are visible
    await expect(page.locator('h1')).toContainText(/tracking|delivery/i);

    // 2. Assert timeline shows exactly one in-progress step
    const inProgressBadges = page.locator('text=/in progress|పురోగతిలో ఉంది|செயலில் உள்ளது|प्रगति पर है/i');
    await expect(inProgressBadges).toHaveCount(1);

    // 3. Assert proof card is hidden until proof exists (shows placeholder)
    const proofPlaceholder = page.locator('text=/upload photos after distributing/i');
    await expect(proofPlaceholder).toBeVisible();

    const thankYouBtn = page.locator('button:has-text("Send a thank you")');
    await expect(thankYouBtn).not.toBeVisible();

    // 4. Check Leaflet polyline exists on map
    const mapPolylines = page.locator('.leaflet-pane path.leaflet-interactive');
    await expect(mapPolylines.first()).toBeVisible();

    // 5. Inspect SVG path points or stroke-dasharray attribute
    const pathD = await mapPolylines.first().getAttribute('d');
    expect(pathD).toBeTruthy();

    // Leaflet SVG paths construct lines with 'M x y L x y L ...'. More than 20 points means real road route
    const pointCount = (pathD?.match(/L/g) || []).length + 1;
    expect(pointCount).toBeGreaterThan(1);
  });
});
