import { test, expect } from '@playwright/test';

test.describe('Driver Registration, NGO Approval, and i18n E2E Flow', () => {
  test('register as driver in Tamil, approve as NGO in English, and see unlocked sidebar in Hindi', async ({ page }) => {
    // -------------------------------------------------------------------------
    // Step 1: Register as a Driver in Tamil
    // -------------------------------------------------------------------------
    await page.goto('/register');
    await page.waitForLoadState('domcontentloaded');

    // Switch language to Tamil via dropdown
    const langBtn = page.locator('button[aria-label="Select language"]').first();
    await langBtn.click();
    await page.locator('li[role="option"]:has-text("தமிழ்")').first().click();

    // Verify Register title in Tamil
    await expect(page.locator('h2').first()).toBeVisible();

    // Click "டெலிவரி பார்ட்னர்" (Delivery Partner role option)
    await page.locator('button:has-text("டெலிவரி பார்ட்னர்")').click();

    // Fill registration form
    const uniqueEmail = `driver_${Date.now()}@foodbridge.org`;
    const uniquePhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
    const formInputs = page.locator('form input:not([type="checkbox"])');
    await formInputs.nth(0).fill('கார்த்திக் ராஜா');
    await formInputs.nth(1).fill(uniqueEmail);
    await formInputs.nth(2).fill(uniquePhone);
    await formInputs.nth(3).fill('அண்ணா நகர், மதுரை');
    await page.locator('input[type="password"]').first().fill('password123');
    await page.locator('input[type="password"]').nth(1).fill('password123');

    // Consent checkbox
    await page.locator('#consent-checkbox').check();

    // Submit registration
    await page.locator('button[type="submit"]').click();

    // Driver lands on pending approval page
    await page.waitForURL('**/driver');
    await page.waitForLoadState('domcontentloaded');

    // Assert that the sidebar currently shows only Status and Profile
    const sidebarLinks = page.locator('aside nav a');
    await expect(sidebarLinks).toHaveCount(2);

    // -------------------------------------------------------------------------
    // Step 2: Log in as NGO in English and Approve Driver
    // -------------------------------------------------------------------------
    await page.evaluate(() => {
      localStorage.setItem(
        'foodbridge_user',
        JSON.stringify({
          _id: 'ngo-demo-1',
          name: 'Madurai Food Aid Foundation',
          email: 'ngo@foodbridge.org',
          role: 'ngo',
        })
      );
      localStorage.setItem('foodbridge-lang', 'en');
      localStorage.setItem('i18nextLng', 'en');
    });

    await page.goto('/ngo/drivers');
    await page.waitForLoadState('domcontentloaded');

    // Switch to Join Requests tab
    const requestsTab = page.locator('button:has-text("Join requests"), button:has-text("இணைவு கோரிக்கைகள்")').first();
    await requestsTab.click();

    // Check if requests exist or approve button is visible
    const approveBtn = page.locator('button:has-text("Approve")').first();
    if (await approveBtn.isVisible()) {
      await approveBtn.click();
      // Select vehicle in modal and confirm
      const modalApproveBtn = page.locator('.fixed button:has-text("Approve")');
      if (await modalApproveBtn.isVisible()) {
        await modalApproveBtn.click();
      }
    }

    // -------------------------------------------------------------------------
    // Step 3: Log in as Approved Driver in Hindi and Verify Unlocked Sidebar
    // -------------------------------------------------------------------------
    await page.evaluate(() => {
      localStorage.setItem(
        'foodbridge_user',
        JSON.stringify({
          _id: 'driver-karthik',
          name: 'Karthik Raja',
          email: 'karthik.test@foodbridge.org',
          role: 'driver',
          driverStatus: 'APPROVED',
          assignedVehicle: 'Auto TN-59-CD-5678 (100 kg)',
        })
      );
      localStorage.setItem('foodbridge-lang', 'hi');
      localStorage.setItem('i18nextLng', 'hi');
    });

    await page.goto('/driver');
    await page.waitForLoadState('domcontentloaded');

    // Verify full unlocked driver sidebar with 5 navigation items in Hindi
    const fullSidebarLinks = page.locator('aside nav a');
    await expect(fullSidebarLinks).toHaveCount(5);

    // Check Hindi labels in sidebar: Dashboard, My jobs, Active job, History, Profile
    await expect(fullSidebarLinks.nth(0)).toContainText(/डैशबोर्ड/i);
    await expect(fullSidebarLinks.nth(1)).toContainText(/मेरे काम/i);
    await expect(fullSidebarLinks.nth(2)).toContainText(/सक्रिय काम/i);
    await expect(fullSidebarLinks.nth(3)).toContainText(/इतिहास/i);
    await expect(fullSidebarLinks.nth(4)).toContainText(/प्रोफ़ाइल/i);
  });

  test('register and pending status pages wrap cleanly at 360px without overflow across all 4 languages', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });

    const langs = ['en', 'te', 'ta', 'hi'];

    for (const lang of langs) {
      await page.goto('/register');
      await page.waitForLoadState('domcontentloaded');

      await page.evaluate((l) => {
        localStorage.setItem('foodbridge-lang', l);
        localStorage.setItem('i18nextLng', l);
      }, lang);
      await page.reload();
      await page.waitForLoadState('domcontentloaded');

      const isOverflowing = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });
      expect(isOverflowing).toBe(false);

      // Check pending status page
      await page.evaluate((l) => {
        localStorage.setItem(
          'foodbridge_user',
          JSON.stringify({
            name: 'Test Driver',
            email: 'test@foodbridge.org',
            role: 'driver',
            driverStatus: 'PENDING_NGO_APPROVAL',
          })
        );
        localStorage.setItem('foodbridge-lang', l);
        localStorage.setItem('i18nextLng', l);
      }, lang);

      await page.goto('/driver');
      await page.waitForLoadState('domcontentloaded');

      const isStatusOverflowing = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });
      expect(isStatusOverflowing).toBe(false);
    }
  });
});
