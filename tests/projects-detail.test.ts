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
