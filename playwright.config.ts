import { defineConfig } from '@playwright/test'

export default defineConfig({
	testDir: './tests/e2e',
	use: { baseURL: 'http://localhost:4321' },
	webServer: {
		// `astro preview` daemonizes, so Playwright sees it exit immediately.
		// tests/static-server.mjs serves dist/ in the foreground instead.
		command: 'node tests/static-server.mjs',
		url: 'http://localhost:4321',
		reuseExistingServer: !process.env.CI
	}
})
