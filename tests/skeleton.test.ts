import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)

describe('build output', () => {
	it('emits directory-format HTML', () => {
		expect(existsSync(new URL('index.html', dist))).toBe(true)
	})

	it('configures trailingSlash always', () => {
		const config = readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8')
		expect(config).toMatch(/trailingSlash:\s*'always'/)
	})

	it('emits every route as a directory, not a sibling file', () => {
		for (const route of ['projects', 'contact', 'projects/seqseco']) {
			expect(existsSync(new URL(`${route}/index.html`, dist)), `${route}/index.html`).toBe(true)
			expect(existsSync(new URL(`${route}.html`, dist)), `${route}.html should not exist`).toBe(false)
		}
	})
})

describe('global styles', () => {
	const css = () => {
		const html = readFileSync(new URL('index.html', dist), 'utf8')
		const hrefs = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)]
		return hrefs
			.map((m) => m[1])
			.map((href) => readFileSync(new URL('.' + href, dist), 'utf8'))
			.join('\n')
	}

	it('declares the Raleway and Entypo font faces', () => {
		expect(css()).toContain('/fonts/Raleway/raleway-regular.woff2')
		expect(css()).toContain('/fonts/Entypo/entypo.woff')
	})

	it('carries the body gradient', () => {
		// The build minifies: rgba() collapses to hex and whitespace is dropped.
		expect(css()).toMatch(
			/linear-gradient\(161deg,\s*(#2e334b|rgba\(46,\s*51,\s*75,\s*1\))\s*0%,\s*(#5971e2|rgba\(89,\s*113,\s*226,\s*1\))\s*16%\)/
		)
	})

	it('carries the 768px and 480px breakpoints', () => {
		// Minified to `width<=768px`, so match the value rather than the declaration.
		expect(css()).toContain('768px')
		expect(css()).toContain('480px')
	})
})

describe('source stylesheets are moved, not retyped', () => {
	const original = '/Users/russellwarner/Development/russellbits.com/src/lib/styles/'
	const pairs: [string, string][] = [
		['house.css', 'house.scss'],
		['markdown.css', 'markdown.css'],
		['entypo.css', 'entypo.css']
	]

	for (const [local, source] of pairs) {
		it(`${local} is byte-identical to ${source}`, () => {
			expect(readFileSync(new URL(`../src/styles/${local}`, import.meta.url), 'utf8')).toBe(
				readFileSync(original + source, 'utf8')
			)
		})
	}
})

describe('assets', () => {
	it('copies the fonts', () => {
		expect(existsSync(new URL('fonts/Raleway/raleway-regular.woff2', dist))).toBe(true)
		expect(existsSync(new URL('fonts/Entypo/entypo.woff', dist))).toBe(true)
	})

	it('drops assets belonging to removed routes', () => {
		expect(existsSync(new URL('images/blog', dist))).toBe(false)
		expect(existsSync(new URL('images/timeline', dist))).toBe(false)
		expect(existsSync(new URL('images/lab', dist))).toBe(false)
	})

	it('keeps the knowledgebase', () => {
		expect(existsSync(new URL('knowledgebase/introduction.txt', dist))).toBe(true)
	})
})
