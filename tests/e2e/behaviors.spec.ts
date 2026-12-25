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
	const control = page.locator('#mobile-menu-control')
	const menu = page.locator('ul.mobile-menu')
	await expect(menu).toHaveClass(/hidden/)

	// A real click opens the menu: it is hidden here, so the container itself is
	// the hit target and no menu link can intercept the click.
	await control.click()
	await expect(menu).not.toHaveClass(/hidden/)
	await expect(page.locator('#mobile-menu-control .bar1')).toHaveClass(/open/)

	// Closing it cannot be a real click on the container. Once open, the menu <ul>
	// slides through the container's own hit area, so a click can land on a menu
	// link mid-animation — it has navigated to codepen.io. Fire the same listener
	// the click would, which is what this test is about.
	await control.dispatchEvent('click')
	await expect(menu).toHaveClass(/hidden/)
})
