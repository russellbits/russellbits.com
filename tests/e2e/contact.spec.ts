import { test, expect } from '@playwright/test'

test('submitting shows the not-yet-connected notice and does not navigate', async ({ page }) => {
	await page.goto('/contact/')
	await page.fill('#name', 'A Tester')
	await page.fill('#email', 'tester@example.com')
	await page.fill('#message', 'Hello there')
	await page.click('input[type="submit"]')

	const notice = page.locator('.message')
	await expect(notice).toBeVisible()
	// The notice is created by script, so only an unscoped rule can style it.
	await expect(notice).toHaveCSS('background-color', 'rgb(159, 49, 223)')
	// The spec requires a "not yet connected" notice: nothing was sent, so the page
	// must not claim otherwise, and must not throw the visitor's text away.
	await expect(notice).toContainText(/isn't connected yet/i)
	await expect(notice).toContainText(/wasn't sent/i)
	await expect(notice).not.toContainText(/was submitted/i)
	await expect(page.locator('#message')).toHaveValue('Hello there')
	expect(page.url()).toContain('/contact/')
})
