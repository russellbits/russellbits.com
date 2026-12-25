import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parse } from 'node-html-parser'

const page = parse(readFileSync(new URL('../dist/contact/index.html', import.meta.url), 'utf8'))

describe('contact page', () => {
  it('keeps every form field', () => {
    const names = page.querySelectorAll('form [name]').map((el) => el.getAttribute('name'))
    expect(names).toEqual([
      'sender_name',
      'email',
      'message',
      'message_category',
      'site',
      'site_url'
    ])
  })

  it('keeps the submit button', () => {
    expect(page.querySelector('form input[type="submit"]')).toBeTruthy()
  })

  it('does not render an empty message element', () => {
    expect(page.querySelector('.message')).toBeNull()
  })

  it('carries no Supabase reference', () => {
    const html = readFileSync(new URL('../dist/contact/index.html', import.meta.url), 'utf8')
    expect(html).not.toContain('supabase')
    expect(html).not.toContain('russellbits_messages')
  })

  it('renders the contact heading', () => {
    expect(page.querySelector('.title h1')!.text.trim()).toBe('Contact')
    expect(page.querySelector('.title img')!.getAttribute('src')).toBe(
      '/images/cube-blue-large.png'
    )
  })
})
