import { test, expect } from '@playwright/test'

test('the logo shrinks as the page scrolls', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 })
	await page.goto('/')
	const logo = page.locator('.logo')
	const before = await logo.evaluate((el) => getComputedStyle(el).transform)
	await page.evaluate(() => window.scrollTo(0, 200))
	await page.waitForTimeout(200)
	const after = await logo.evaluate((el) => getComputedStyle(el).transform)
	expect(after).not.toBe(before)
	expect(after).toContain('0.6')
})

test('the logo is forced small on mobile widths', async ({ page }) => {
	await page.setViewportSize({ width: 480, height: 800 })
	await page.goto('/')
	await expect(page.locator('.logo')).toHaveCSS('transform', /0\.3/)
})

test('the hamburger toggles the mobile menu', async ({ page }) => {
	await page.setViewportSize({ width: 480, height: 800 })
	await page.goto('/')
	const menu = page.locator('ul.mobile-menu')
	await expect(menu).toHaveClass(/hidden/)
	await page.locator('#mobile-menu-control').click()
	await expect(menu).not.toHaveClass(/hidden/)
	await expect(page.locator('#mobile-menu-control .bar1')).toHaveClass(/open/)
	await page.locator('#mobile-menu-control').click()
	await expect(menu).toHaveClass(/hidden/)
})
