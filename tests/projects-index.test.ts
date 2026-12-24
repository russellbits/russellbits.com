import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parse } from 'node-html-parser'

const page = parse(readFileSync(new URL('../dist/projects/index.html', import.meta.url), 'utf8'))

describe('projects index', () => {
  it('lists all five projects in the authored order', () => {
    const titles = page.querySelectorAll('.preview h2').map((h) => h.text.trim())
    expect(titles).toEqual([
      'Seqseco',
      'Holiday Inn Express Interactive Map',
      'Phylos Customer Dashboard',
      'Telepathy',
      'Z Gear'
    ])
  })

  it('alternates left and right preview placement', () => {
    const classes = page.querySelectorAll('.preview').map((p) => p.getAttribute('class'))
    expect(classes).toEqual([
      'preview left',
      'preview right',
      'preview left',
      'preview right',
      'preview left'
    ])
  })

  it('renders each project image and caption', () => {
    expect(page.querySelectorAll('img').map((i) => i.getAttribute('src'))).toContain(
      '/images/projects/seqseco/project-display-sm.png'
    )
    expect(page.text).toContain('A web-based sequenced timer app.')
  })

  it('renders every tag', () => {
    const tags = page.querySelectorAll('span.tag').map((t) => t.text.trim())
    expect(tags).toContain('Svelte')
    expect(tags).toContain('Google Maps API')
    expect(tags).toContain('Wordpress')
  })

  it('renders the mauve projects heading from the layout', () => {
    const heading = page.querySelector('.title h1')
    expect(heading!.text.trim()).toBe('projects')
    expect(page.querySelector('.title img')!.getAttribute('src')).toBe(
      '/images/cube-mauve-large.png'
    )
  })

  it('links each preview to its project page', () => {
    const hrefs = page.querySelectorAll('a').map((a) => a.getAttribute('href'))
    for (const slug of ['seqseco', 'hiex-interactive-map', 'phylos-customer-dashboard', 'telepathy', 'zgear']) {
      expect(hrefs).toContain(`/projects/${slug}/`)
    }
  })
})
