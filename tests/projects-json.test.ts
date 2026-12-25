import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const built = JSON.parse(readFileSync(new URL('../dist/projects.json', import.meta.url), 'utf8'))
const reference = JSON.parse(
  readFileSync(
    '/Users/russellwarner/Development/russellbits.com/build/projects.json',
    'utf8'
  )
)

describe('/projects.json', () => {
  it('has one entry per project, in the reference order', () => {
    expect(built.map((p: any) => p.path)).toEqual(reference.map((p: any) => p.path))
  })

  it('carries every field the reference carries', () => {
    for (let i = 0; i < reference.length; i++) {
      expect(Object.keys(built[i].meta).sort()).toEqual(Object.keys(reference[i].meta).sort())
      expect(built[i].meta).toEqual(reference[i].meta)
    }
  })
})
