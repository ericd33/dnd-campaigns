import { chromium } from 'playwright';
import fs from 'fs';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  console.log('🎲 Testing D20 dice visibility and alignment...\n');

  // Navigate to localhost
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Take screenshot of login/main page
  await page.screenshot({ path: 'test-1-main.png' });
  console.log('✓ Navigated to main page');

  // Try to find a campaign and navigate to it
  // This is dependent on existing campaigns, so we'll wait and see
  await page.waitForTimeout(1000);

  const campaignLinks = await page.locator('a[href*="/campaigns/"]').count();
  console.log(`Found ${campaignLinks} campaign links`);

  if (campaignLinks > 0) {
    // Click first campaign
    await page.locator('a[href*="/campaigns/"]').first().click();
    await page.waitForURL(/\/campaigns\/[^/]+\/?$/, { waitUntil: 'networkidle' });
    console.log('✓ Opened campaign');

    // Look for canvas/board link
    const canvasButton = page.locator('a, button').filter({ hasText: /Canvas|Scene|Board/i }).first();
    if (await canvasButton.isVisible()) {
      await canvasButton.click();
      await page.waitForTimeout(2000);
      console.log('✓ Opened canvas');

      // Take screenshot before roll
      await page.screenshot({ path: 'test-2-canvas.png' });

      // Find D20 button
      const d20Button = page.locator('button').filter({ hasText: 'D20' });
      if (await d20Button.isVisible()) {
        console.log('\n📍 Testing 3 dice rolls...\n');

        for (let roll = 1; roll <= 3; roll++) {
          console.log(`Roll ${roll}:`);

          // Click D20
          await d20Button.click();
          console.log('  - Clicked D20 button');

          // Wait for animation and settling
          await page.waitForTimeout(4000);

          // Take screenshot
          await page.screenshot({ path: `test-3-roll-${roll}.png` });
          console.log('  - Dice settled (screenshot taken)');

          // Get the registered result from the chat (rightmost large number)
          const resultElements = await page.locator('text=/^\\d{1,2}$/').all();
          if (resultElements.length > 0) {
            const lastResult = await resultElements[resultElements.length - 1].textContent();
            console.log(`  - Registered result: ${lastResult}`);
          }

          // Get the visible dice face (if we can find text on the dice)
          const diceCanvas = page.locator('canvas').first();
          if (await diceCanvas.isVisible()) {
            console.log('  - D20 model visible on canvas');
          }

          console.log('');
        }

        console.log('✅ Test complete! Check screenshots for visual alignment.');
        console.log('Look for: Dice showing a clear top face with a number that matches the chat result.');
      } else {
        console.log('❌ D20 button not found');
      }
    } else {
      console.log('❌ Canvas button not found');
    }
  } else {
    console.log('ℹ️  No campaigns found. Create one first to test dice rolls.');
  }

  await browser.close();
})();
