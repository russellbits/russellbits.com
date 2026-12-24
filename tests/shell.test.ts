import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parse } from 'node-html-parser'

const read = (p: string) => parse(readFileSync(new URL(`../dist/${p}`, import.meta.url), 'utf8'))

describe('shell', () => {
	const home = read('index.html')

	it('renders the logo linking home', () => {
		const logo = home.querySelector('.logo')
		expect(logo).toBeTruthy()
		expect(logo!.querySelector('a')!.getAttribute('href')).toBe('/')
		expect(logo!.querySelector('img')!.getAttribute('src')).toBe('/images/russellbits-logo-lg.png')
	})

	it('lists Projects and Writing, and no removed route', () => {
		const items = home.querySelectorAll('header nav.menu > ul > li > a')
		expect(items.map((a) => a.text.trim())).toEqual(['Projects', 'Writing'])
		expect(items[0].getAttribute('href')).toBe('/projects/')
		expect(items[1].getAttribute('href')).toBe('https://github.com/russellbits/Writing')
		expect(items[1].getAttribute('target')).toBe('_blank')

		// Asserted on hrefs, not text: text content never contains an href, so a
		// text assertion here would pass whatever the markup said.
		const hrefs = home.querySelectorAll('a').map((a) => a.getAttribute('href') ?? '')
		for (const removed of ['/blog', '/lab', '/timeline', '/writing']) {
			expect(hrefs.some((h) => h.startsWith(removed))).toBe(false)
		}
	})

	it('keeps all five social icons', () => {
		const hrefs = home
			.querySelectorAll('header nav.menu > ul > li > span > a')
			.map((a) => a.getAttribute('href'))
		expect(hrefs).toContain('/contact/')
		expect(hrefs).toContain('http://github.com/russellbits')
		expect(hrefs).toContain('http://linkedin.com/in/russellbits')
		expect(hrefs).toContain('https://codepen.io/russellbits')
		expect(hrefs).toContain('http://instagram.com/belovedleader')
	})

	it('renders the mobile menu control', () => {
		expect(home.querySelector('#mobile-menu-control')).toBeTruthy()
		expect(home.querySelector('ul.mobile-menu')).toBeTruthy()
	})

	it('starts the mobile menu hidden with the bars closed', () => {
		expect(home.querySelector('ul.mobile-menu')!.getAttribute('class')).toContain('hidden')
		const bars = home.querySelectorAll('#mobile-menu-control .bar1, #mobile-menu-control .bar2, #mobile-menu-control .bar3')
		expect(bars.length).toBe(3)
		for (const bar of bars) {
			expect(bar.getAttribute('class')).not.toContain('open')
		}
	})

	it('credits Astro in the footer', () => {
		const footer = home.querySelector('footer')
		expect(footer!.text).toContain('Astro')
		expect(footer!.text).not.toContain('Sveltekit')
	})

	it('keeps the four footer properties', () => {
		const names = home.querySelectorAll('footer .property h3').map((h) => h.text.trim())
		expect(names).toEqual(['Banapana', 'Nicolle Bradford Plays', 'Whatnow.is', 'Brother Dustfish'])
	})

	it('applies main.home on the home page', () => {
		expect(home.querySelector('main')!.getAttribute('class')).toBe('home')
	})

	it('writes the site meta tags into the head', () => {
		const metas = home.querySelectorAll('head meta')
		const byProperty = (p: string) => metas.find((m) => m.getAttribute('property') === p)
		expect(byProperty('og:title')!.getAttribute('content')).toBe(
			'Russell Warner, User Interface Architect'
		)
		expect(byProperty('og:type')!.getAttribute('content')).toBe('website')
		expect(byProperty('og:url')!.getAttribute('content')).toBe('https://www.Russellbits.com/')
		expect(byProperty('og:image')!.getAttribute('content')).toBe('/images/og-site-image.png')
		expect(home.querySelector('head link[rel="icon"]')!.getAttribute('href')).toBe('/favicon.png')
		expect(home.querySelector('head meta[name="viewport"]')).toBeTruthy()
	})

	it('loads the Botpress chat widget', () => {
		const srcs = home.querySelectorAll('script').map((s) => s.getAttribute('src'))
		expect(srcs).toContain('https://cdn.botpress.cloud/webchat/v1/inject.js')
		expect(srcs).toContain(
			'https://mediafiles.botpress.cloud/693e27d0-6cda-496a-bcaf-f4ba5184803a/webchat/config.js'
		)
	})
})
