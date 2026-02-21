import { test, expect } from '@playwright/test';

test('D20 dice roll visibility', async ({ page }) => {
  // Start dev server is assumed to be running

  // Navigate to a campaign canvas
  // Note: You'll need to replace with actual campaign ID
  await page.goto('http://localhost:3000/campaigns', { waitUntil: 'networkidle' });

  // Click first campaign
  const campaignLink = page.locator('a').first();
  await campaignLink.click();

  // Navigate to canvas
  const canvasLink = page.getByText('Scene');
  await canvasLink.click({ timeout: 5000 });

  // Wait for page to load
  await page.waitForTimeout(2000);

  // Find and click the D20 button
  const d20Button = page.locator('button').filter({ hasText: 'D20' });

  // Take initial screenshot
  await page.screenshot({ path: 'dice-roll-1.png', fullPage: false });

  // Click roll
  await d20Button.click();

  // Wait for dice animation
  await page.waitForTimeout(3000);

  // Take screenshot of settled dice
  await page.screenshot({ path: 'dice-roll-2.png', fullPage: false });

  // Get the result from chat
  const resultText = page.locator('text=/^[0-9]+$/').last();
  const result = await resultText.textContent();

  console.log('Registered result:', result);
  console.log('Check if visible face number matches:', result);
});
