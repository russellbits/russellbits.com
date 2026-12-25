import { defineConfig } from '@playwright/test'

export default defineConfig({
	testDir: './tests/e2e',
	use: { baseURL: 'http://localhost:4321' },
	webServer: [
		{
			// `astro preview` daemonizes, so Playwright sees it exit immediately.
			// tests/static-server.mjs serves the directory in the foreground instead.
			command: 'node tests/static-server.mjs',
			url: 'http://localhost:4321',
			reuseExistingServer: !process.env.CI
		},
		{
			// The frozen SvelteKit build, so behavior can be compared route by route.
			command: 'PORT=4322 ROOT=/Users/russellwarner/Development/russellbits.com/build node tests/static-server.mjs',
			url: 'http://localhost:4322',
			reuseExistingServer: !process.env.CI
		}
	]
})
