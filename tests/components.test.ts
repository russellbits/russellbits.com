import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parse } from 'node-html-parser'

const home = parse(readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8'))

describe('home page', () => {
  it('keeps the intro copy', () => {
    expect(home.text).toContain('I am a user interface architect.')
    expect(home.text).toContain('transparency, decision reduction, and joy')
  })

  it('renders the mauve cube for the "Hello." title and the blue cube for the project title', () => {
    const srcs = home.querySelectorAll('img').map((i) => i.getAttribute('src'))
    expect(srcs).toContain('/images/cube-mauve-large.png')
    expect(srcs).toContain('/images/cube-blue-large.png')
  })

  it('renders the Seqseco figure with its caption', () => {
    const fig = home.querySelector('figure')
    expect(fig!.querySelector('img')!.getAttribute('src')).toBe(
      '/images/projects/seqseco/project-display.gif'
    )
    expect(fig!.querySelector('img')!.getAttribute('alt')).toBe(
      'iphone displaying the seqseco web app.'
    )
    expect(fig!.querySelector('figcaption')!.text).toContain('Seqseco is a sequenced timer web app')
  })

  it('links the project title and the Read More button to the project page', () => {
    const hrefs = home.querySelectorAll('a').map((a) => a.getAttribute('href'))
    expect(hrefs.filter((h) => h === '/projects/seqseco/').length).toBeGreaterThanOrEqual(2)
  })

  it('renders the Read More button label', () => {
    const button = home.querySelectorAll('span.button').find((s) => s.text.includes('Read More'))
    expect(button).toBeTruthy()
    expect(button!.getAttribute('class')).toContain('small')
  })
})
