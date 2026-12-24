# SvelteKit → Astro Port Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static Astro site at `/Users/russellwarner/Development/russellbits-astro/` that reproduces `build/` for the home, projects, project-detail, and contact routes.

**Architecture:** Hand-port of seven small Svelte components to `.astro`, with each component's `<style>` block and the three global stylesheets moved over verbatim. Astro scopes `<style>` the way Svelte does, so component CSS needs no rewriting. The five project pages become MDX behind one layout, driven by a content collection that also generates the preserved `/projects.json`.

**Tech Stack:** Astro 7.5.3 (static output), `@astrojs/mdx`, Vitest + `node-html-parser` for build-output assertions, Playwright for the two interactive behaviors.

**Spec:** `docs/superpowers/specs/2026-12-23-sveltekit-to-astro-design.md` (in `/Users/russellwarner/Development/russellbits.com/`)

## Global Constraints

- **Target root:** `/Users/russellwarner/Development/russellbits-astro/`, its own git repo. All paths below are relative to it unless absolute.
- **Source of truth:** `/Users/russellwarner/Development/russellbits.com/`. Its `src/` is read-only source material; its `build/` is the frozen comparison target and must not be modified.
- **Astro 7.5.3**, Node v26.13.1, npm 11.20.0. Confirm version-specific APIs (content collections, `astro.config.mjs` shape, `astro/container`) against the installed version before relying on memory.
- **Fully static.** No SSR adapter, no server runtime. `trailingSlash: 'always'`.
- **No Svelte.** No `@astrojs/svelte`, no `.svelte` files, no SvelteKit imports (`$app/state`, `$app/stores`, `$lib`).
- **No Sass.** `house.scss` becomes `house.css`; `sass` is not a dependency.
- **CSS is moved, not retyped.** Every ported `<style>` block must be byte-identical to its Svelte source except for removing rules belonging to dropped routes (`main.blog`, `main.lab`) and dropping the now-unused `lang="scss"` attribute.
- **Copy rules:** nav and footer list `Projects` then `Writing`; footer credit reads "Made with 💖 and Astro."; internal links carry trailing slashes (`/projects/`).
- **Routes produced:** `/index.html`, `/projects/index.html`, five `/projects/<slug>/index.html`, `/contact/index.html`, `/projects.json`.
- **Never commit to `/Users/russellwarner/Development/russellbits.com/`.**

## Review Focus

Input classes and failure modes the spec implies but the per-task tests don't reach. Each has its test in the owning task.

1. **Broken image paths.** A `Figure` or preview card whose `imgUrl` doesn't resolve renders a silently broken image — no build error, no test failure. Caught by the image-integrity walk in Task 3, extended in Task 8.
2. **Narrow viewports.** Every ported stylesheet carries 768px and 480px media queries that a desktop-only assertion never exercises. Caught by the breakpoint assertions in Tasks 1, 2, and 3.
3. **The shrinking logo below the fold.** `handleScroll` only transforms the logo once `window.scrollY > 0`, so a page-load assertion sees nothing. Caught by the Playwright scroll test in Task 2.
4. **The hamburger menu.** Its open state is CSS-driven off two toggled classes and is invisible at desktop widths. Caught by the Playwright viewport test in Task 2.
5. **Direct navigation without a trailing slash.** A visitor typing `/projects` must still land on the page. Caught by the `trailingSlash` and output-format assertions in Task 1.

---

### Task 1: Project skeleton, assets, and global styles

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`
- Create: `src/styles/house.css`, `src/styles/markdown.css`, `src/styles/entypo.css`
- Create: `src/pages/index.astro` (placeholder; replaced in Task 3)
- Create: `tests/skeleton.test.ts`
- Create: `public/` (copied tree)

**Interfaces:**
- Consumes: nothing.
- Produces: a building Astro project; `public/` asset tree; `src/styles/{house,markdown,entypo}.css`; `npm run build` → `dist/`; `npm test` → builds then runs Vitest.

- [ ] **Step 1: Create the project skeleton**

```bash
mkdir -p /Users/russellwarner/Development/russellbits-astro
cd /Users/russellwarner/Development/russellbits-astro
git init
```

Write `package.json`:

```json
{
  "name": "russellbits-astro",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "test": "npm run build && vitest run",
    "test:e2e": "npm run build && playwright test"
  }
}
```

Write `astro.config.mjs`:

```js
import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'

export default defineConfig({
  site: 'https://www.russellbits.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [mdx()]
})
```

Write `tsconfig.json` as `{ "extends": "astro/tsconfigs/strict" }`.

Write `.gitignore` covering `node_modules/`, `dist/`, `.astro/`, `test-results/`, `playwright-report/`, `.DS_Store`.

- [ ] **Step 2: Install dependencies**

```bash
npm install astro@^7.5.3 @astrojs/mdx
npm install -D vitest node-html-parser @playwright/test
npx playwright install chromium
```

- [ ] **Step 3: Write the failing test**

`tests/skeleton.test.ts`:

```ts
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
    expect(css()).toContain('linear-gradient(161deg, rgba(46, 51, 75, 1) 0%, rgba(89, 113, 226, 1) 16%)')
  })

  it('carries the 768px and 480px breakpoints', () => {
    expect(css()).toContain('max-width: 768px')
    expect(css()).toContain('max-width: 480px')
  })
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
```

- [ ] **Step 4: Run the test and confirm it fails**

Run: `npm test`
Expected: FAIL — `dist/index.html` does not exist; `astro build` finds no pages.

- [ ] **Step 5: Copy assets into `public/`**

```bash
cd /Users/russellwarner/Development/russellbits-astro
SRC=/Users/russellwarner/Development/russellbits.com/static
mkdir -p public
cp -R "$SRC"/fonts "$SRC"/knowledgebase public/
cp "$SRC"/favicon.ico "$SRC"/favicon.png "$SRC"/apple-touch-icon.png "$SRC"/apple-touch-icon-precomposed.png public/
mkdir -p public/images
cp "$SRC"/images/*.png "$SRC"/images/*.jpg "$SRC"/images/*.svg public/images/
cp -R "$SRC"/images/projects public/images/
```

Then confirm nothing referenced by a surviving page was missed:

```bash
ls public/images/lab public/images/blog public/images/timeline 2>&1 | head
```

Expected: "No such file or directory" for each. Deliberately not copied: `images/{blog,lab,timeline}/`, `projects.json`, `timeline.json`, `vcard-qrs/`.

- [ ] **Step 6: Write the global stylesheets**

Copy `src/lib/styles/markdown.css` and `src/lib/styles/entypo.css` from the source repo to `src/styles/` unchanged.

Copy `src/lib/styles/house.scss` to `src/styles/house.css`, changing only the banner comment to `/* house.css */`. Nothing else changes — the file has no nesting, variables, or mixins.

Import all three globally at the top of `src/pages/index.astro`'s frontmatter:

```astro
---
import '../styles/house.css'
import '../styles/markdown.css'
import '../styles/entypo.css'
---
```

`markdown.css` is also `@import`ed by `house.css`, exactly as it was by `house.scss`. Leave both.

- [ ] **Step 7: Write a placeholder home page**

```astro
---
import '../styles/house.css'
import '../styles/markdown.css'
import '../styles/entypo.css'
---

<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="icon" href="/favicon.png" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Russellbits</title>
  </head>
  <body>
    <p>placeholder</p>
  </body>
</html>
```

This is replaced wholesale in Task 2 by `Layout.astro`, which takes over the three stylesheet imports and the `<head>`.

- [ ] **Step 8: Run the test and confirm it passes**

Run: `npm test`
Expected: PASS, 8 tests.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "🎉 Astro project skeleton, global styles, and assets"
```

---

### Task 2: Site shell — Layout, Navigation, Footer, and the two behaviors

**Files:**
- Create: `src/layouts/Layout.astro`
- Create: `src/components/Navigation.astro`, `src/components/Footer.astro`
- Create: `src/assets/icon-codepen.svg` (copied)
- Modify: `src/pages/index.astro`
- Create: `tests/shell.test.ts`, `playwright.config.ts`, `tests/e2e/behaviors.spec.ts`

**Interfaces:**
- Consumes: `src/styles/*.css` from Task 1.
- Produces: `Layout.astro`, which every page uses. It renders the fixed logo, `<Navigation />`, a `<main class={layoutClass}>` slot, and `<Footer />`. `layoutClass` is `'home'` for `/` and otherwise the first path segment with its trailing slash stripped. `Navigation.astro` and `Footer.astro` take no props.

- [ ] **Step 1: Write the failing test**

`tests/shell.test.ts`:

```ts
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
    expect(home.text).not.toContain('/blog')
    expect(home.text).not.toContain('/lab')
  })

  it('keeps all five social icons', () => {
    const hrefs = home
      .querySelectorAll('header nav.menu > ul > li > span > a')
      .map((a) => a.getAttribute('href'))
    expect(hrefs).toContain('/contact')
    expect(hrefs).toContain('http://github.com/russellbits')
    expect(hrefs).toContain('http://linkedin.com/in/russellbits')
    expect(hrefs).toContain('https://codepen.io/russellbits')
    expect(hrefs).toContain('http://instagram.com/belovedleader')
  })

  it('renders the mobile menu control', () => {
    expect(home.querySelector('#mobile-menu-control')).toBeTruthy()
    expect(home.querySelector('ul.mobile-menu')).toBeTruthy()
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
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test`
Expected: FAIL — no `.logo`, no `header nav.menu`.

- [ ] **Step 3: Port `Navigation.astro`**

Copy `src/lib/components/Navigation.svelte` (445 lines). Changes:

- Frontmatter becomes `---` with no imports except `import '../styles/entypo.css'` (moved here from the component's `<script>`, keeping it global).
- `navItems` becomes:

```js
const navItems = [
  { label: 'Projects', href: '/projects/' },
  { label: 'Writing', href: 'https://github.com/russellbits/Writing', external: true }
]
```

- `currentPath` is `Astro.url.pathname`; the `class:active` expression becomes an inline ternary on the same comparison. Only `/projects/` can be active now.
- The Writing link gets `target="_blank" rel="noopener"`.
- `data-sveltekit-prefetch` is removed from both loops.
- `{@each}` becomes `.map()`.
- `$lib/assets/icon-codepen.svg` is copied to `src/assets/icon-codepen.svg` and imported in the frontmatter.
- The hamburger `onclick={toggleMobileMenu}` is removed from `#mobile-menu-control`; a `<script>` replaces it:

```js
const control = document.querySelector('#mobile-menu-control')
const bars = control.querySelectorAll('div')
const menu = control.querySelector('ul.mobile-menu')
control.addEventListener('click', () => {
  bars.forEach((bar) => bar.classList.toggle('open'))
  menu.classList.toggle('hidden')
})
```

Note the source's initial state: `isVisible = false` and `isHamburgerOpen = true`, so `class:hidden={!isVisible}` evaluates true and `class:open={!isHamburgerOpen}` evaluates false. The markup must render with **`hidden` on `ul.mobile-menu` and no `open` on any bar**. `build/index.html` confirms this: `<ul class="mobile-menu ... hidden">` and `<div class="bar1 ...">`.

- The entire `<style lang="scss">` block carries over with `lang="scss"` dropped. Nothing in it uses Sass.

- [ ] **Step 4: Port `Footer.astro`**

Copy `src/lib/components/Footer.svelte` (133 lines). Changes: the same two-item `navItems`; `class:active` becomes the inline ternary; `data-sveltekit-prefetch` removed; the credit becomes `Made with &#128150; and <a href="https://astro.build">Astro</a>. &copy; Russell Warner 2024.`; `$app/state` import dropped; the `<style lang="scss">` block carries over with `lang="scss"` dropped.

- [ ] **Step 5: Port `Layout.astro`**

Copy `src/routes/+layout.svelte` (198 lines). Changes:

- Frontmatter: `import '../styles/house.css'` (and keep the `markdown.css` / `entypo.css` imports here only if they are not already loaded by the page — they are loaded globally by the page, so this file imports `house.css` alone).
- `data.currentRoute` becomes `Astro.url.pathname`.
- `layoutClass` becomes:

```js
const path = Astro.url.pathname
const layoutClass = path !== '/' ? path.slice(1).replace(/\/$/, '') : 'home'
```

- The logo conditional is `{path !== '/' ? ... : ...}`, emitting `<div class="logo small">` off the home page and `<div class="logo">` on it.
- `<Navigation />` and `<Footer />` are imported components; `{@render children()}` becomes `<slot />`.
- The layout owns the document head, replacing `src/app.html`. This is the only `<head>` in the project:

```astro
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="icon" href="/favicon.png" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta property="og:title" content="Russell Warner, User Interface Architect" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://www.Russellbits.com/" />
    <meta property="og:image" content="/images/og-site-image.png" />
    <slot name="head" />
  </head>
  <body>
    <slot />
    <script src="https://cdn.botpress.cloud/webchat/v1/inject.js" is:inline></script>
    <script
      src="https://mediafiles.botpress.cloud/693e27d0-6cda-496a-bcaf-f4ba5184803a/webchat/config.js"
      defer
      is:inline
    ></script>
  </body>
</html>
```

The `%sveltekit.assets%` prefix on the favicon, the `data-sveltekit-preload-data` body attribute, and the `display: contents` wrapper div are all dropped — they existed for SvelteKit's hydration. `is:inline` is required on both Botpress scripts so Astro leaves them as plain tags.

`Layout.astro` also imports the three global stylesheets, and the pages stop importing them:

```astro
---
import '../styles/house.css'
import '../styles/markdown.css'
import '../styles/entypo.css'
import Navigation from '../components/Navigation.astro'
import Footer from '../components/Footer.astro'
---
```
- The `lab`/`blog`/`projects` Title block is deleted — the Projects page renders its own heading (Task 5).
- The `{#key}` wrapper and the `in:fade` / `out:fade` directives are dropped; `<main>` keeps its `class={layoutClass}`.
- `main.blog` and `main.lab` rules are deleted from the style block. `main.home` and `main.projects` stay.
- The `<script>` reproduces `handleScroll` verbatim, minus the Svelte reactivity:

```js
const logo = document.querySelector('.logo')
const maxScroll = 200
const handleScroll = () => {
  const scrollY = window.scrollY
  const isMobile = window.innerWidth <= 768
  if (!isMobile && logo) {
    const clamped = Math.min(scrollY, maxScroll)
    const scaleFactor = 1 - (clamped / maxScroll) * 0.4
    const moveLeft = Math.max((clamped / maxScroll) * 60, 0)
    logo.style.transform = `scale(${scaleFactor}) translateX(${moveLeft}px)`
  } else if (logo) {
    logo.style.transform = 'scale(0.3) translateX(0)'
  }
}
window.addEventListener('scroll', handleScroll)
handleScroll()
```

The `pageWidth` / `pageHeight` state and the commented-out `ParallaxLayer` go — nothing consumes them.

- [ ] **Step 6: Point the home page at the layout**

`src/pages/index.astro` drops its stylesheet imports — `Layout.astro` owns them now:

```astro
---
import Layout from '../layouts/Layout.astro'
---

<Layout>
  <p>placeholder</p>
</Layout>
```

- [ ] **Step 7: Run the test and confirm it passes**

Run: `npm test`
Expected: PASS, 17 tests.

- [ ] **Step 8: Write the Playwright config and the failing behavior tests**

`playwright.config.ts`:

```ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL: 'http://localhost:4321' },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI
  }
})
```

`tests/e2e/behaviors.spec.ts`:

```ts
import { test, expect } from '@playwright/test'

test('the logo shrinks as the page scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  const logo = page.locator('.logo')
  const before = await logo.evaluate((el) => getComputedStyle(el).transform)
  await page.evaluate(() => window.scrollTo(0, 200))
  await page.waitForTimeout(200)
  const after = await logo.evaluate((el) => getComputedStyle(el).transform)
  expect(after).not.toBe(before)
  expect(after).toContain('0.6')
})

test('the logo is forced small on mobile widths', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 800 })
  await page.goto('/')
  await expect(page.locator('.logo')).toHaveCSS('transform', /0\.3/)
})

test('the hamburger toggles the mobile menu', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 800 })
  await page.goto('/')
  const menu = page.locator('ul.mobile-menu')
  await expect(menu).toHaveClass(/hidden/)
  await page.locator('#mobile-menu-control').click()
  await expect(menu).not.toHaveClass(/hidden/)
  await expect(page.locator('#mobile-menu-control .bar1')).toHaveClass(/open/)
  await page.locator('#mobile-menu-control').click()
  await expect(menu).toHaveClass(/hidden/)
})
```

- [ ] **Step 9: Run the behavior tests and confirm they pass**

Run: `npm run test:e2e`
Expected: PASS, 3 tests.

If the scroll test fails with `after === before`, the `<script>` is running before the `.logo` element exists. Move it into `<script is:inline>` at the end of the body, or wrap the query in a `DOMContentLoaded` listener.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "🧱 Site shell: layout, navigation, footer, and both behaviors"
```

---

### Task 3: Shared components and the real home page

**Files:**
- Create: `src/components/Title.astro`, `src/components/Tag.astro`, `src/components/Button.astro`, `src/components/Figure.astro`
- Modify: `src/pages/index.astro`
- Create: `tests/components.test.ts`, `tests/images.test.ts`

**Interfaces:**
- Consumes: `Layout.astro` from Task 2.
- Produces:
  - `Title.astro` — props `{ title = 'title', color = 'mauve', align = 'left', link = 'false', topMargin = '' }`
  - `Tag.astro` — props `{ name }`
  - `Button.astro` — props `{ label, url = undefined, style = '', type = undefined }`
  - `Figure.astro` — props `{ imgUrl, altname, caption = 'none', figClass }`; renders `src={"/images" + imgUrl}`

- [ ] **Step 1: Write the failing tests**

`tests/components.test.ts`:

```ts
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
```

`tests/images.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npm test`
Expected: FAIL — the home page renders only `placeholder`.

- [ ] **Step 3: Port `Title.astro`**

Copy `src/lib/components/Title.svelte` (108 lines). Changes: drop the unused `$app/state` import and `currentPath`; `$props()` becomes `Astro.props` with the same five defaults; the `<style>` block carries over unchanged (it has no Sass).

- [ ] **Step 4: Port `Tag.astro` and `Button.astro`**

Copy `src/lib/components/Tag.svelte` (26 lines) and `Button.svelte` (94 lines). Changes: `$props()` becomes `Astro.props` with the same defaults; `{#if}`/`{:else if}`/`{:else}` becomes the equivalent ternary in the template. The `<style>` blocks carry over unchanged.

- [ ] **Step 5: Port `Figure.astro`**

Copy `src/lib/components/Figure.svelte` (170 lines). Changes: drop the unused `$app/state` import and `currentPath`; `$props()` becomes `Astro.props`; `{#if caption !== 'none'}` becomes the equivalent conditional. Keep the `src={"/images" + imgUrl}` concatenation and every `figure.*` variant, including the ones the surviving pages don't use. The `<style>` block carries over unchanged.

- [ ] **Step 6: Write the real home page**

Replace `src/pages/index.astro`'s body with the content of `src/routes/+page.svelte` (87 lines). The page keeps only its `import Layout` — the three stylesheet imports live in `Layout.astro` as of Task 2. Changes: the four component imports become `../components/*.astro`; `<Layout>` wraps everything; `{...fig}` becomes `{...fig}` in Astro's JSX-like attribute spread, which works unchanged; the `<style lang="scss">` block carries over with `lang="scss"` dropped.

- [ ] **Step 7: Run the tests and confirm they pass**

Run: `npm test`
Expected: PASS, 23 tests.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "✨ Shared components and the home page"
```

---

### Task 4: Project content collection and detail pages

**Files:**
- Create: `src/content.config.ts`
- Create: `src/content/projects/{seqseco,telepathy,hiex-interactive-map,phylos-customer-dashboard,zgear}.mdx`
- Create: `src/layouts/ProjectLayout.astro`
- Create: `src/pages/projects/[slug].astro`
- Create: `tests/projects-detail.test.ts`

**Interfaces:**
- Consumes: `Title.astro` and `Figure.astro` from Task 3; `Layout.astro` from Task 2.
- Produces: a `projects` collection whose entries carry `title`, `date`, `caption`, `summary`, `tags`, `projectImage`, `order`. `ProjectLayout.astro` takes an `entry` prop and renders an unnamed slot. The MDX bodies read their own URL prefix from `Astro.props.slug`, supplied by the route as `"/projects/" + entry.id + "/"`.

- [ ] **Step 1: Write the failing test**

`tests/projects-detail.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test`
Expected: FAIL — `dist/projects/seqseco/index.html` does not exist.

- [ ] **Step 3: Define the collection**

`src/content.config.ts`. Confirm the exact API against the installed Astro version first.

```ts
import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'

const projects = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    date: z.string(),
    caption: z.string(),
    summary: z.string(),
    tags: z.array(z.string()),
    projectImage: z.string(),
    order: z.number()
  })
})

export const collections = { projects }
```

- [ ] **Step 4: Create the five project entries**

Copy the three `.md` files from `src/routes/projects/*/+page.md` to `src/content/projects/<slug>.mdx`, and the two `.svelte` files from `src/routes/projects/{seqseco,telepathy}/+page.svelte` to the same place as `.mdx`, unwrapping their `<script>`/`<article>` shells into MDX.

For every entry:

- The `<script>` block's `import { page } from '$app/stores'` and `const slug = $page.url.pathname` are deleted. Every `${slug}` inside a `Figure` `imgUrl` becomes `${Astro.props.slug}`, which the route supplies in Step 6.
- Component imports become `import Title from '../../components/Title.astro'` and `import Figure from '../../components/Figure.astro'`.
- Frontmatter gains `caption`, `summary`, `tags`, `projectImage`, and `order` copied verbatim from `static/projects.json` in the source repo.
- `order` is `1` for seqseco, `2` for hiex-interactive-map, `3` for phylos-customer-dashboard, `4` for telepathy, `5` for zgear — the order `build/projects/index.html` renders them in.
- `hiex-interactive-map`'s date is corrected from `'2020-19-18'` to `'2020-09-18'`.

For the two converted from `.svelte`, the `<article>` wrapper and the page-level `<style>` blocks stay; only the Svelte-isms come out.

- [ ] **Step 5: Port `ProjectLayout.astro`**

Copy `src/routes/projects/project.svelte` (24 lines):

```astro
---
import Layout from './Layout.astro'
const { entry } = Astro.props
---

<Layout>
  <title>Russellbits Projects | {entry.data.title}</title>
  <meta property="og:title" content={entry.data.title} />
  <meta name="date" content={entry.data.date} />
  <article class="markdown project">
    <slot />
  </article>
</Layout>

<style>
  .markdown.project {
    width: 778px;
    margin: 1em auto;
  }
</style>
```

The `<title>` and `<meta>` tags must land in `<head>`. Astro hoists them out of nested components; if they don't appear there, move them into `Layout.astro`'s `<slot name="head" />` instead.

- [ ] **Step 6: Add the dynamic route**

Create `src/pages/projects/[slug].astro`. This is what turns the collection into five pages:

```astro
---
import { getCollection, render } from 'astro:content'
import ProjectLayout from '../../layouts/ProjectLayout.astro'

export async function getStaticPaths() {
  const projects = await getCollection('projects')
  return projects.map((entry) => ({ params: { slug: entry.id }, props: { entry } }))
}

const { entry } = Astro.props
const { Content } = await render(entry)
---

<ProjectLayout entry={entry}>
  <Content slug={`/projects/${entry.id}/`} />
</ProjectLayout>
```

Confirm `render` and the `getStaticPaths` signature against the installed Astro version — the content-collection API has moved recently.

If `<Content slug={...} />` doesn't forward props in the installed version, fall back to writing literal paths in each MDX figure (`imgUrl="/projects/zgear/showcase.jpg"`) and drop `Astro.props.slug`. The Step 7 tests catch whichever choice is wrong.

- [ ] **Step 7: Run the tests and confirm they pass**

Run: `npm test`
Expected: PASS, 29 tests.

If figures 404 as `/images/projects/undefined/...`, `Astro.props.slug` isn't reaching the MDX body — use the literal-path fallback from Step 6.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "📄 Project content collection and detail pages"
```

---

### Task 5: Projects index page

**Files:**
- Create: `src/components/ProjectPreview.astro`
- Create: `src/pages/projects/index.astro`
- Create: `tests/projects-index.test.ts`

**Interfaces:**
- Consumes: the `projects` collection from Task 4; `Figure.astro`, `Button.astro`, `Tag.astro` from Task 3.
- Produces: `ProjectPreview.astro` — props `{ title, projectImage, caption, tags = [], link = '#' }`; renders `src={"/projects" + projectImage}` through `Figure`.

- [ ] **Step 1: Write the failing test**

`tests/projects-index.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test`
Expected: FAIL — `dist/projects/index.html` does not exist.

- [ ] **Step 3: Port `ProjectPreview.astro`**

Copy `src/lib/components/ProjectPreview.svelte` (111 lines). Changes: `$props()` becomes `Astro.props`; the `slug` prop is deleted; the `Figure` `imgUrl` becomes `{"/projects" + projectImage}`; the three component imports become `.astro`; `{#each tags}` becomes a `.map()`; the `<style>` block carries over unchanged.

- [ ] **Step 4: Write the Projects index page**

`src/pages/projects/index.astro`:

```astro
---
import Layout from '../../layouts/Layout.astro'
import Title from '../../components/Title.astro'
import ProjectPreview from '../../components/ProjectPreview.astro'
import { getCollection } from 'astro:content'

const projects = (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order)
---

<Layout>
  <Title title="projects" color="mauve" align="center" />
  <div class="grid">
    {projects.map((entry, index) => (
      <div class={index % 2 === 0 ? 'preview left' : 'preview right'}>
        <ProjectPreview
          title={entry.data.title}
          caption={entry.data.caption}
          projectImage={entry.data.projectImage}
          link={`/projects/${entry.id}/`}
          tags={entry.data.tags}
        />
      </div>
    ))}
  </div>
</Layout>

<style>
  .grid {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    width: 75vw;
    margin-left: 10vw;
  }
  .preview {
    width: 380px;
    margin: 1em;
  }
  .left {
    grid-column-start: 1;
    grid-column-end: 2;
  }
  .right {
    grid-column-start: 2;
    grid-column-end: 3;
  }

  @media only screen and (max-width: 768px) {
  }
  @media screen and (max-width: 480px) {
  }
</style>
```

The heading comes from the page, not the layout — the spec moved it here. The `<Title>` must render inside `<main>`, which it does because `Layout`'s slot is inside `<main>`.

- [ ] **Step 5: Run the test and confirm it passes**

Run: `npm test`
Expected: PASS, 35 tests.

If the preview order is wrong, `order` is missing from an entry or the sort is absent.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "🖼️ Projects index page"
```

---

### Task 6: The `/projects.json` endpoint

**Files:**
- Create: `src/pages/projects.json.ts`
- Create: `tests/projects-json.test.ts`

**Interfaces:**
- Consumes: the `projects` collection from Task 4.
- Produces: `/projects.json` — an array of `{ meta: { title, date, caption, tags, summary, projectImage }, path }`, sorted by `order`.

- [ ] **Step 1: Write the failing test**

`tests/projects-json.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test`
Expected: FAIL — `dist/projects.json` does not exist.

- [ ] **Step 3: Write the endpoint**

```ts
import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'

export const GET: APIRoute = async () => {
  const projects = (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order)
  const body = projects.map((entry) => ({
    meta: {
      title: entry.data.title,
      date: entry.data.date,
      caption: entry.data.caption,
      tags: entry.data.tags,
      summary: entry.data.summary,
      projectImage: entry.data.projectImage
    },
    path: `/projects/${entry.id}/`
  }))
  return new Response(JSON.stringify(body, null, '\t'), {
    headers: { 'Content-Type': 'application/json' }
  })
}
```

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npm test`
Expected: PASS, 37 tests.

If the deep-equality assertion fails, read the diff. The reference nests `meta` under a top-level array element with a `path` sibling, and `tags` is an array of strings.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "🔌 Regenerate /projects.json from the content collection"
```

---

### Task 7: Contact page with inert submission

**Files:**
- Create: `src/pages/contact.astro`
- Create: `tests/contact.test.ts`, `tests/e2e/contact.spec.ts`

**Interfaces:**
- Consumes: `Layout.astro` from Task 2; `Title.astro`, `Button.astro` from Task 3.
- Produces: `/contact/index.html` with a form that never leaves the page.

- [ ] **Step 1: Write the failing tests**

`tests/contact.test.ts`:

```ts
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
```

`tests/e2e/contact.spec.ts`:

```ts
import { test, expect } from '@playwright/test'

test('submitting shows the not-yet-connected notice and does not navigate', async ({ page }) => {
  await page.goto('/contact/')
  await page.fill('#name', 'A Tester')
  await page.fill('#email', 'tester@example.com')
  await page.fill('#message', 'Hello there')
  await page.click('input[type="submit"]')
  await expect(page.locator('.message')).toBeVisible()
  expect(page.url()).toContain('/contact/')
})
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npm test`
Expected: FAIL — `dist/contact/index.html` does not exist.

- [ ] **Step 3: Port the contact page**

Copy `src/routes/contact/+page.svelte` (281 lines). Changes:

- The whole `<script>` block is replaced. Delete the `supabaseClient` import and every Supabase query.
- Component imports become `../components/Title.astro` and `../components/Button.astro`.
- The success/error `{#if successMessage}` block and the `.message` element are **deleted from the markup entirely** — the node is created on submit instead. Leaving it in place would render an empty purple pill, because `.message` is `opacity: 0` with a `forwards` fade-in.
- A `<script>` adds the submit handler, with the future network call isolated in one function:

```js
async function submitContactForm(values) {
  // The new server endpoint goes here.
  return { ok: true, message: `Thanks, ${values.first_name}! Your message was submitted to Russellbits.com` }
}

document.querySelector('#contact-form').addEventListener('submit', async (event) => {
  event.preventDefault()
  const form = event.currentTarget
  const values = Object.fromEntries(new FormData(form))
  const parts = (values.sender_name || '').split(' ')
  values.first_name = parts[0] || ''
  values.last_name = parts.slice(1).join(' ')

  const result = await submitContactForm(values)

  const notice = document.createElement('p')
  notice.className = 'message'
  notice.textContent = result.message
  form.closest('section').prepend(notice)
  form.reset()
  window.scrollTo({ top: 0, behavior: 'smooth' })
})
```

- The `<style lang="scss">` block carries over with `lang="scss"` dropped, including `.message` and its `@keyframes fadeIn`.
- `<svelte:head>` becomes plain `<title>Russellbits - Contact</title>` and `<meta property="og:title" content="Contact" />` inside `<Layout>`.

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npm test && npm run test:e2e`
Expected: PASS, 42 unit tests and 4 e2e tests.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "📬 Contact page with an inert submission"
```

---

### Task 8: Full fidelity pass against `build/`

**Files:**
- Create: `tests/fidelity.test.ts`
- Modify: any component whose output drifts

**Interfaces:**
- Consumes: every artifact from Tasks 1–7.
- Produces: nothing new; this task is the spec's verification step.

- [ ] **Step 1: Write the comparison test**

`tests/fidelity.test.ts` compares the built pages against
`/Users/russellwarner/Development/russellbits.com/build/`, normalizing whitespace, stripping
`<script>` and `<style>` contents, and asserting:

- **Home page body text** matches the reference exactly, for the region inside `<main>`.
- **Projects index body text** inside `<main>` matches, after removing the reference's
  "Projects | Blog | Lab" nav echo.
- **Each project detail page** inside `<article>` matches the reference's `<article>` text.
- **Contact page** form region text matches.

Assert the expected differences explicitly, so drift in the wrong direction is caught:

- The nav and footer read "Projects | Writing" and contain no `/blog` or `/lab` href.
- The footer contains "Astro" and not "Sveltekit".
- No page contains `data-sveltekit-`.
- `hiex-interactive-map`'s `<meta name="date">` is `2020-09-18`.

- [ ] **Step 2: Run it**

Run: `npm test`
Expected: PASS. Every failure here is a real drift; fix the component, not the assertion.

- [ ] **Step 3: Extend the image-integrity walk**

`tests/images.test.ts` already walks every built HTML file from Task 3. Add CSS `url(...)`
references, so a stylesheet pointing at a dropped asset fails:

```ts
const cssUrlPattern = /url\((['"]?)(\/[^'")]+)\1\)/g
```

Read every `.css` file under `dist/_astro/` and assert each absolute `url(...)` target exists
in `dist/`.

- [ ] **Step 4: Run it**

Run: `npm test`
Expected: PASS. A failure naming `/images/entypo.png` means the icon sprite was not copied in
Task 1.

- [ ] **Step 5: Verify the responsive breakpoints by hand**

Run `npm run preview`, then compare the surviving routes against a static server over
`build/` at 1280px, 768px, and 480px. Specifically check: the logo's size and position, the
`main.home` two-column grid collapsing to a column, the `main.projects` grid, the hamburger
replacing the desktop nav at 768px, and the tooltip positioning on the social icons.

Record any drift found as a new commit fixing the responsible component.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "✅ Fidelity pass against the frozen build"
```

---

## Done when

`npm test` and `npm run test:e2e` pass, the hand check in Task 8 shows no drift, and
`/Users/russellwarner/Development/russellbits.com/` is unmodified — `git status` in that repo
shows only the changes that were already there before this work started.
