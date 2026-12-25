import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { parse } from 'node-html-parser'

const dist = new URL('../dist/', import.meta.url)

function htmlFiles(dir: URL = dist): URL[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir)
    if (entry.isDirectory()) return entry.name === '_astro' ? [] : htmlFiles(url)
    return entry.name.endsWith('.html') ? [url] : []
  })
}

describe('image integrity', () => {
  it('references every image by path, never by a leaked component or object', () => {
    const bad: string[] = []
    for (const file of htmlFiles()) {
      const root = parse(readFileSync(file, 'utf8'))
      for (const img of root.querySelectorAll('img')) {
        const src = img.getAttribute('src') ?? ''
        if (!src || /^(https?:)?\/\//.test(src)) continue
        if (!src.startsWith('/')) bad.push(`${file.pathname} -> ${src.slice(0, 60)}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('every url() in the built CSS resolves inside the build', () => {
    const cssDir = new URL('_astro/', dist)
    const missing: string[] = []
    let checked = 0
    for (const file of readdirSync(cssDir)) {
      if (!file.endsWith('.css')) continue
      const css = readFileSync(new URL(file, cssDir), 'utf8')
      for (const match of css.matchAll(/url\((['"]?)(\/[^'")]+)\1\)/g)) {
        checked++
        if (!existsSync(new URL('.' + match[2], dist))) missing.push(`${file} -> ${match[2]}`)
      }
    }
    // A stylesheet with no absolute url() at all would make this assertion vacuous.
    expect(checked).toBeGreaterThan(0)
    expect(missing).toEqual([])
  })

  it('every referenced local image exists in the build', () => {
    const missing: string[] = []
    for (const file of htmlFiles()) {
      const root = parse(readFileSync(file, 'utf8'))
      for (const img of root.querySelectorAll('img')) {
        const src = img.getAttribute('src')
        if (!src || !src.startsWith('/')) continue
        if (!existsSync(new URL('.' + src, dist))) missing.push(`${file.pathname} -> ${src}`)
      }
    }
    expect(missing).toEqual([])
  })
})
