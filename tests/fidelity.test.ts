import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'

const REF = '/Users/russellwarner/Development/russellbits.com/build/'
const dist = new URL('../dist/', import.meta.url)

const readDist = (p: string) => readFileSync(new URL(p, dist), 'utf8')
const readRef = (p: string) => readFileSync(REF + p, 'utf8')

const slugs = [
  'seqseco',
  'hiex-interactive-map',
  'phylos-customer-dashboard',
  'telepathy',
  'zgear'
]

function htmlFiles(dir: URL = dist): URL[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir)
    if (entry.isDirectory()) return entry.name === '_astro' ? [] : htmlFiles(url)
    return entry.name.endsWith('.html') ? [url] : []
  })
}

/** The raw markup of a region, with script and style contents removed. */
function region(html: string, tag: string): string {
  const stripped = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
  const match = stripped.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i'))
  if (!match) throw new Error(`no <${tag}> found in document`)
  return match[1]
}

/** Readable text: tags become spaces, entities decode, whitespace collapses. */
function text(fragment: string): string {
  return fragment
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

describe('body text against the frozen build', () => {
  it('renders the home page main region identically', () => {
    expect(text(region(readDist('index.html'), 'main'))).toBe(
      text(region(readRef('index.html'), 'main'))
    )
  })

  it('renders the projects index main region identically', () => {
    // The spec moved the `projects` heading from the layout into the page, but the
    // heading still renders above <main> where the frozen layout put it, so the main
    // region itself is unchanged. The heading is asserted on the page in Task 5.
    expect(text(region(readDist('projects/index.html'), 'main'))).toBe(
      text(region(readRef('projects/index.html'), 'main'))
    )
  })

  it('renders every project detail article identically', () => {
    for (const slug of slugs) {
      const page = `projects/${slug}/index.html`
      expect(text(region(readDist(page), 'article'))).toBe(text(region(readRef(page), 'article')))
    }
  })

  it('renders the contact form region identically', () => {
    expect(text(region(readDist('contact/index.html'), 'form'))).toBe(
      text(region(readRef('contact/index.html'), 'form'))
    )
  })
})

describe('the differences the port intends', () => {
  const pages = () => htmlFiles().map((f) => [f.pathname, readFileSync(f, 'utf8')] as const)

  it('drops the blog and lab routes everywhere', () => {
    for (const [file, html] of pages()) {
      for (const dead of ['/blog', '/lab']) {
        expect(html, `${file} still links ${dead}`).not.toContain(`href="${dead}`)
      }
    }
  })

  it('lists Projects and Writing in the header and footer', () => {
    const html = readDist('index.html')
    for (const part of [region(html, 'header'), region(html, 'footer')]) {
      expect(text(part)).toContain('Projects')
      expect(text(part)).toContain('Writing')
    }
  })

  it('credits Astro instead of Sveltekit', () => {
    const footer = text(region(readDist('index.html'), 'footer'))
    expect(footer).toContain('Astro')
    expect(footer).not.toContain('Sveltekit')
  })

  it('carries no SvelteKit artifacts', () => {
    for (const [file, html] of pages()) {
      expect(html, `${file} carries data-sveltekit-`).not.toContain('data-sveltekit-')
    }
  })

  it('never nests a paragraph inside a paragraph', () => {
    // MDX parses indented children of a JSX <p> as a markdown block, which emits
    // <p><p>…</p></p>. Browsers reparse that into stray empty paragraphs, so the DOM
    // drifts from the frozen build even when the text compares equal.
    for (const [file, html] of pages()) {
      const nested = html.match(/<p[^>]*>\s*<p/g)?.length ?? 0
      expect(nested, `${file} nests ${nested} paragraphs`).toBe(0)
    }
  })

  it('corrects the hiex publication date', () => {
    expect(readDist('projects/hiex-interactive-map/index.html')).toContain(
      '<meta name="date" content="2020-09-18">'
    )
  })

  it('puts each page title and its meta tags in the head, not the body', () => {
    for (const slug of slugs) {
      const file = `projects/${slug}/index.html`
      const head = readDist(file).slice(0, readDist(file).indexOf('</head>'))
      expect(head, `${file} has no <title> in <head>`).toContain('<title>')
      expect(head, `${file} has no og:title in <head>`).toContain('property="og:title"')
    }
    const contact = readDist('contact/index.html')
    const contactHead = contact.slice(0, contact.indexOf('</head>'))
    expect(contactHead).toContain('<title>Russellbits - Contact</title>')
    expect(contactHead).toContain('property="og:title" content="Contact"')
  })
})
