import { test, expect } from '@playwright/test'

test('submitting shows the not-yet-connected notice and does not navigate', async ({ page }) => {
  await page.goto('/contact/')
  await page.fill('#name', 'A Tester')
  await page.fill('#email', 'tester@example.com')
  await page.fill('#message', 'Hello there')
  await page.click('input[type="submit"]')
  await expect(page.locator('.message')).toBeVisible()
  // The notice is created by script, so only an unscoped rule can style it.
  await expect(page.locator('.message')).toHaveCSS('background-color', 'rgb(159, 49, 223)')
  expect(page.url()).toContain('/contact/')
})
