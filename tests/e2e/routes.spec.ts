import { test, expect } from '@playwright/test'

const routes = [
	'/',
	'/projects/',
	'/projects/seqseco/',
	'/projects/hiex-interactive-map/',
	'/projects/phylos-customer-dashboard/',
	'/projects/telepathy/',
	'/projects/zgear/',
	'/contact/'
]

const overflow = (page: import('@playwright/test').Page) =>
	page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

// The frozen build overflows at narrow widths on the three markdown detail pages
// (the fixed 778px `.markdown.project` box). The port has to match it, not improve
// on it — an extra 322px here is how the nested <article> grid drift shows up.
for (const width of [768, 480]) {
	test(`no route overflows more than the frozen build at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 })
		for (const route of routes) {
			await page.goto(route)
			const ours = await overflow(page)
			await page.goto('http://localhost:4322' + route)
			const reference = await overflow(page)
			expect(ours, `${route} at ${width}px: port ${ours}px vs frozen ${reference}px`).toBeLessThanOrEqual(
				reference
			)
		}
	})
}

test('a route typed without its trailing slash still lands', async ({ page }) => {
	await page.goto('/projects')
	await expect(page.locator('.grid .preview').first()).toBeVisible()
	await page.goto('/contact')
	await expect(page.locator('#contact-form')).toBeVisible()
})
