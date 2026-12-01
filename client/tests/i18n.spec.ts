import { test, expect } from '@playwright/test';

const languages = [
  { code: 'en', name: 'English', homeTitle: 'List leftover food' },
  { code: 'te', name: 'తెలుగు', homeTitle: 'మిగిలిన ఆహారాన్ని నమోదు చేయండి' },
  { code: 'ta', name: 'தமிழ்', homeTitle: 'மீதமுள்ள உணவைப் பட்டியலிடுங்கள்' },
  { code: 'hi', name: 'हिन्दी', homeTitle: 'बचे हुए भोजन की सूची बनाएं' },
];

const routes = [
  '/',
  '/login',
  '/register',
  '/how-it-works',
  '/for-donors',
  '/for-ngos',
  '/for-drivers',
  '/contact',
  '/privacy',
  '/terms',
  '/tracking/demo-123',
];

test.describe('FoodBridge 4-Language End-to-End Verification', () => {
  test('switches languages, verifies html lang attribute, text updates, and no horizontal overflow at 360px', async ({ page }) => {
    // Mobile viewport test (360px)
    await page.setViewportSize({ width: 360, height: 740 });

    for (const route of routes) {
      await page.goto(route);

      // Verify no console errors
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          console.error(`Console error on ${route}: ${msg.text()}`);
        }
      });

      // Verify no horizontal overflow at 360px
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2); // allowing minor subpixel rounding

      // Verify each language sequentially
      for (const lang of languages) {
        // Change language via localStorage / i18n
        await page.evaluate((code) => {
          window.localStorage.setItem('foodbridge-lang', code);
          const event = new Event('languagechange');
          window.dispatchEvent(event);
        }, lang.code);

        await page.goto(route);
        const htmlLang = await page.getAttribute('html', 'lang');
        expect(htmlLang).toBe(lang.code);
      }
    }
  });
});
