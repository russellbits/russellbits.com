import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'

export default defineConfig({
	site: 'https://www.russellbits.com',
	trailingSlash: 'always',
	build: { format: 'directory' },
	integrations: [mdx()]
})
