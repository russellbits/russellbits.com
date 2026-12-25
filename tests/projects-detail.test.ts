import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { parse } from 'node-html-parser'

const read = (p: string) => parse(readFileSync(new URL(`../dist/${p}`, import.meta.url), 'utf8'))

const slugs = [
  'seqseco',
  'hiex-interactive-map',
  'phylos-customer-dashboard',
  'telepathy',
  'zgear'
]

describe('project detail pages', () => {
  it('emits one page per project', () => {
    for (const slug of slugs) {
      expect(existsSync(new URL(`../dist/projects/${slug}/index.html`, import.meta.url))).toBe(true)
    }
  })

  it('renders the seqseco story with correctly prefixed figures', () => {
    const page = read('projects/seqseco/index.html')
    expect(page.text).toContain('Seqseco: A Product Design Story')
    const srcs = page.querySelectorAll('img').map((i) => i.getAttribute('src'))
    expect(srcs).toContain('/images/projects/seqseco/project-display.png')
    expect(srcs).toContain('/images/projects/seqseco/design-step-1.jpg')
    expect(srcs).toContain('/images/projects/seqseco/design-step-4.jpg')
  })

  it('renders the telepathy figures from their own directory', () => {
    const srcs = read('projects/telepathy/index.html')
      .querySelectorAll('img')
      .map((i) => i.getAttribute('src'))
    expect(srcs).toContain('/images/projects/telepathy/telepathy-screen-sequence.png')
    expect(srcs).toContain('/images/projects/telepathy/telepathy-ui-flow.png')
  })

  it('renders the zgear prose from markdown', () => {
    const page = read('projects/zgear/index.html')
    expect(page.text).toContain('A retail site full of features')
    expect(page.querySelectorAll('img').map((i) => i.getAttribute('src'))).toContain(
      '/images/projects/zgear/showcase.jpg'
    )
  })

  it('writes the title into the document head', () => {
    expect(read('projects/zgear/index.html').querySelector('title')!.text).toBe(
      'Russellbits Projects | Z Gear'
    )
  })

  it('wraps only the markdown entries in the article the frozen build wrapped', () => {
    // The frozen build only put these two pages through `project.svelte`; they bring
    // their own <article>, so a wrapper around them would nest two grids.
    for (const slug of ['seqseco', 'telepathy']) {
      const raw = readFileSync(new URL(`../dist/projects/${slug}/index.html`, import.meta.url), 'utf8')
      expect(raw.match(/<article/g)?.length, `${slug} articles`).toBe(1)
      expect(raw, `${slug} is wrapped`).not.toContain('markdown project')
    }
    for (const slug of ['hiex-interactive-map', 'phylos-customer-dashboard', 'zgear']) {
      const raw = readFileSync(new URL(`../dist/projects/${slug}/index.html`, import.meta.url), 'utf8')
      expect(raw.match(/<article/g)?.length, `${slug} articles`).toBe(1)
      expect(raw, `${slug} is not wrapped`).toContain('markdown project')
    }
  })

  it('carries the same publication meta as the frozen build, with the hiex date corrected', () => {
    const dates: Record<string, string> = {
      seqseco: 'ABSENT', // the frozen page renders no date meta
      telepathy: 'ABSENT',
      zgear: '2018-08-11',
      'phylos-customer-dashboard': '2018-08-11',
      'hiex-interactive-map': '2020-09-18' // corrected from the frozen '2020-19-18'
    }
    for (const [slug, expected] of Object.entries(dates)) {
      const raw = readFileSync(new URL(`../dist/projects/${slug}/index.html`, import.meta.url), 'utf8')
      const found = raw.match(/<meta name="date" content="([^"]*)"/)
      expect(found?.[1] ?? 'ABSENT', `${slug} date meta`).toBe(expected)
    }
  })

  it('renders every page inside the site shell', () => {
    for (const slug of slugs) {
      const page = read(`projects/${slug}/index.html`)
      expect(page.querySelector('header nav.menu')).toBeTruthy()
      expect(page.querySelector('footer')).toBeTruthy()
      // Faithful to build/: detail pages get main class "projects/<slug>", slash and all.
      expect(page.querySelector('main')!.getAttribute('class')).toBe(`projects/${slug}`)
    }
  })
})
