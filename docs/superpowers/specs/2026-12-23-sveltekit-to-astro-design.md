# SvelteKit → Astro: russellbits.com

**Date:** 2026-12-23
**Status:** Approach approved (A). Awaiting design approval.

## Intent

`russellbits.com` is a prerendered static SvelteKit site. It is being converted to Astro.

`build/` is the frozen reference. It was produced 2025-04-30 and is what the converted
site must reproduce for the routes that survive. `src/` has drifted since that build (the
Svelte 5 runes migration landed in October 2025), so where `build/` and `src/` disagree,
`build/` wins and the difference gets reported.

## Why

Astro is the platform for growth — the site will expand — but the growth itself comes later,
not in this change. So: a literal port now, shaped so that growing is cheap, and nothing
built ahead of need.

The one piece of forward-looking structure is the content collection. Today the five project
pages are wired through a hand-maintained `projects.json` plus a page-level `fetch`; putting
them in a collection is the seam future pages get added through, and it's the same amount of
work as porting the current arrangement. Everything else stays as literal as it can be — no
view transitions, no extra layouts, no content pipeline beyond what these five pages need.

## Goals

- A static Astro site that reproduces `build/` for the routes that survive.
- Home and Projects carry over with their appearance intact.
- Projects detail pages keep being authored as prose-plus-components.
- Contact keeps its form and styling, with the Supabase dependency gone.
- Smaller repo: the removed routes and their assets are gone, not orphaned.

## Non-goals

- Redesigning anything. This is a port, not a refresh.
- Changing copy, images, fonts, or colors.
- Setting up the new contact backend. The form stays inert until that exists.
- Preserving Svelte component internals. `.svelte` files are source material, not something
  to keep compiling.

## Anti-goals

- A site that looks subtly different from `build/` because CSS was retyped rather than moved.
- Shipping Svelte alongside Astro "for now". That leaves two frameworks to maintain and
  isn't a conversion.
- Deleting `build/` or overwriting the SvelteKit source before the port is verified.

## Constraints

- **Astro 7.5.3** is the current release on npm; Node is v26.13.1. The builder must confirm
  version-specific APIs (content collections, config shape) against the installed version
  rather than against memory.
- Node v26 and npm 11.20.0. Network access to the npm registry works.
- Output must be fully prerendered. No server runtime, no SSR adapter.
- `build/` must survive untouched as the comparison target.

## Routes

**Surviving:** `/`, `/projects/`, the five project detail pages, `/contact/`.
**Removed:** `/blog/*`, `/lab/*`, `/timeline/`, `/writing/`, `/vcard/`, `/bookmarks/`,
`/api/posts`, `/api/experiments`.

`/bookmarks` never made it into `build/` and nothing links to it. Its `Bookmarks.svelte` and
`RecentBookmarks.svelte` components are not carried, and neither is the hardcoded Pinboard
token in its `+page.js`.
**Changed:** `/writing` becomes an external link to `https://github.com/russellbits/Writing`.

## Approaches considered

**A — Hand-port to `.astro`, carry the CSS over verbatim.** *(chosen)*
Each surviving Svelte component becomes a `.astro` file. Astro scopes `<style>` blocks the
way Svelte does, so component styles drop in nearly unchanged. `house.scss` is plain CSS
under an `@import`, so it becomes `house.css` and Sass leaves the project. The five project
pages become MDX behind one shared layout. Cheapest path to `build/`'s appearance, and the
components are small (`Tag` 26 lines, `Button` 94, `Title` 108).

**B — Keep `.svelte` files, add `@astrojs/svelte`.** Least work, but two frameworks, the
`+page.svelte` routing conventions still need rewriting, and the `$app/state` imports still
have to come out. Not a conversion.

**C — Rewrite from scratch against `build/`'s HTML.** Cleanest Astro code with no Svelte
idioms left, but retypes CSS that already works and invites drift.

## Where the work lives

New sibling directory: `/Users/russellwarner/Development/russellbits-astro/`, with its own
git repo. The existing repo is left alone — `build/` stays as the comparison target and the
SvelteKit source stays readable while the port is in progress.

Astro needs its own root for `package.json`, `astro.config.mjs`, `tsconfig.json`, and
`node_modules`; nesting that inside a repo that already has all four makes for confusing
duplicates.

This document lives in the existing repo because the Astro repo doesn't exist yet. It gets
copied into the new repo as its first commit.

## Decisions made together

- **Approach A.** Hand-port to `.astro`, CSS moved verbatim.
- **Writing** is an orphan page today — linked from nowhere. It becomes an external link in
  the nav and footer lists, beside Projects, opening in a new tab.
- **Contact** is kept. Supabase goes away. Submission is inert until the new server exists.
- **Removed-route images are dropped**: `static/images/blog/` (7.2M), `static/images/timeline/`
  (3.1M), `static/images/lab/` (124K).

## Decisions made as the builder's call

- **Target directory and its own git repo**, as above.
- **`house.scss` → `house.css`.** The file uses only `@import` and plain rules; Sass was
  never doing anything here. `sass` leaves `package.json`.
- **`entypo.css`, `markdown.css`, `house.css` stay global**, loaded as stylesheets rather
  than placed in component `<style>` blocks. They carry element selectors (`h1, h2, p`) that
  would break under Astro's style scoping. Today `entypo.css` arrives via an import in
  `Navigation.svelte`, `house.scss` via `+layout.svelte`, and `markdown.css` only through the
  `@import` at the top of `house.scss`.
- **`public/projects.json` is preserved as a generated endpoint.** Nothing outside the
  projects page reads it today, but it was a published URL and a 404 is a bad trade for the
  handful of lines it takes to keep. The content collection becomes the single source of
  truth; `src/pages/projects.json.ts` serializes `meta` (`title`, `date`, `caption`, `tags`,
  `summary`, `projectImage`) plus `path`, sorted by `order`, so the output is comparable
  field-for-field with `build/projects.json`. `timeline.json` is dropped with its route.
- **`static/` becomes `public/`**, minus the removed-route images, minus `projects.json` and
  `timeline.json`, minus `vcard-qrs/` (5.7M, belongs to the dropped `/vcard` route).
  `knowledgebase/` is kept — it isn't a route and the Botpress bot reads it.
- **The Botpress chat widget stays**, as it appears in `app.html` and in `build/`.
- **Footer credit changes** from "Made with 💖 and Sveltekit" to Astro.
- **Internal links get trailing slashes** (`/projects/`), matching the deployed directory
  structure and `trailingSlash: 'always'`. This is the one deliberate deviation from
  `build/`'s markup, which writes `href="/projects"`.
- **`data-sveltekit-prefetch` and `data-sveltekit-preload-data` attributes are dropped**, as
  are the `display: contents` body wrapper and the `%sveltekit.*%` placeholders. All are
  SvelteKit plumbing.
- **The page fade transition is dropped.** `in:fade`/`out:fade` keyed on the current route
  existed to soften client-side navigation; a static Astro site does full page loads, so it
  has nothing to soften. Worth revisiting if view transitions are ever wanted.
- **`reformatDate` is dropped from the projects path.** It ran in `+page.js` and its result
  was never rendered — the date markup in `ProjectPreview` is commented out.
- **The layout's `projects` heading moves into the Projects page.** Today the layout renders
  `<Title title="projects" color="mauve" align="center" />` for any of three route prefixes;
  only `projects` survives, so it belongs to the page that wants it. The layout keeps only
  the `main.projects` grid class.

## What gets built

```
russellbits-astro/
├── astro.config.mjs          static output, trailingSlash: 'always', site URL
├── package.json              astro, @astrojs/mdx; sass is gone
├── tsconfig.json
├── .gitignore
├── public/                   ← static/, minus the removals listed above
│   ├── fonts/{Entypo,Raleway}/
│   ├── images/               cube-*.png, entypo*.png, russellbits-logo-*.png,
│   │                         og-site-image.*, icon-codepen.svg, projects/
│   ├── knowledgebase/
│   └── favicon.ico, favicon.png, apple-touch-icon*.png
└── src/
    ├── assets/
    │   └── icon-codepen.svg       ← $lib/assets/icon-codepen.svg, imported by Navigation
    ├── components/
    │   ├── Navigation.astro       ← Navigation.svelte
    │   ├── Footer.astro           ← Footer.svelte
    │   ├── Title.astro            ← Title.svelte
    │   ├── Figure.astro           ← Figure.svelte
    │   ├── Button.astro           ← Button.svelte
    │   ├── Tag.astro              ← Tag.svelte
    │   └── ProjectPreview.astro   ← ProjectPreview.svelte
    ├── layouts/
    │   ├── Layout.astro           ← routes/+layout.svelte
    │   └── ProjectLayout.astro    ← routes/projects/project.svelte
    ├── styles/{house,markdown,entypo}.css
    ├── content.config.ts
    ├── content/projects/*.mdx     ← the five project pages
    └── pages/
        ├── index.astro
        ├── projects/index.astro
        ├── projects.json.ts
        └── contact.astro
```

Produces `/index.html`, `/projects/index.html`, five `/projects/<slug>/index.html`,
`/contact/index.html`, and `/projects.json`.

## Component mapping notes

**`Layout.astro`** — replaces `+layout.svelte`. `data.currentRoute` becomes
`Astro.url.pathname`; the `layoutClass` derivation (`main.home`, `main.projects`) carries
over as-is, minus the blog and lab branches. The scroll-shrinking logo keeps its behavior:
a `<script>` reproduces `handleScroll`, querying `.logo` — which works unchanged, since
Astro's scoping doesn't rename classes. The fixed logo, the `home`/`projects` grid
definitions, and both media query breakpoints (768px, 480px) stay.

**`Navigation.astro`** — nav items reduce to Projects plus the Writing link; Blog and Lab
go. The social icon row (mail, GitHub, LinkedIn, Codepen, Instagram) stays intact. The
mobile hamburger keeps its behavior: the `onclick` becomes an event listener on
`#mobile-menu-control` in a `<script>`, toggling the same `open`/`hidden` classes. The
tooltip CSS (`[tooltip]`) and the 1020px/768px/480px breakpoints stay.

**`Footer.astro`** — nav items reduce to Projects and Writing; the four "Other sites you may
like" properties stay untouched.

**`Figure.astro`, `Button.astro`, `Tag.astro`, `Title.astro`** — near-mechanical. Props
become `Astro.props` with the same defaults. `Figure`'s `/images${imgUrl}` prefix and every
`figure.*` variant (`normal`, `inline`, `preview`, `project`, `experiment`, `timelineWebsite`,
`floater`, `title`) carry over, even where the surviving pages don't use a variant — cheaper
to keep than to reason about later.

**`ProjectPreview.astro`** — props become `Astro.props`. It composes `Figure`, `Button`, and
`Tag`. The unused `slug` prop goes; `imgUrl` becomes
`/projects/${projectImage}` directly.

**Project detail pages** — `src/content/projects/*.mdx`, one per project, behind
`ProjectLayout.astro`. The three existing `.md` files (`hiex-interactive-map`, `phylos-customer-dashboard`,
`zgear`) and the two `.svelte` files (`seqseco`, `telepathy`) converge on one format. The
`$page.url.pathname` slug trick becomes a prop passed by the layout —
`/projects/${entry.id}/` — which is exactly what it evaluated to.

Frontmatter carries every field the Projects index and the published JSON need, not just the
two the detail pages render:

```yaml
title: Z Gear                              # detail page <title> and meta
date: '2018-08-11'                         # detail page <meta name="date">
caption: A retail site with interactive features.   # preview card text
summary: ...                               # in projects.json, unused by the index
tags: [HTML5, CSS3, Wordpress]             # preview card tags
projectImage: zgear/project-display.png    # preview card image
order: 5                                   # index position and left/right alternation
```

`order` exists because the index's arrangement is authored, not alphabetical. `build/`
renders seqseco → hiex → phylos → telepathy → zgear with alternating `preview left` /
`preview right` classes; a collection sorted by entry id would give hiex → phylos → seqseco →
telepathy → zgear, changing both the sequence and every left/right class. The index and the
JSON endpoint both sort by `order`.

`hiex-interactive-map`'s frontmatter date reads `'2020-19-18'` — not a valid date — while
`projects.json` publishes `2020-09-18` for the same project, and `build/` contains both. The
typo is corrected to `2020-09-18`; the resulting change to that page's `<meta name="date">`
is listed under expected differences.

**`contact.astro`** — markup, classes, and the whole `<style>` block carry over unchanged,
including the clipped-corner form outline and the `.message` fade-in. The `supabaseClient`
import and all query logic go. The form keeps its fields and hidden inputs. Submission is
inert: an inline `<script>` intercepts submit, prevents the default, and creates the
`.message` element with a short "not yet connected" notice. It has to be created on submit
rather than rendered empty — `.message` is styled `opacity: 0` with a `forwards` fade-in, so
an always-present empty node would fade in as a visible empty purple pill that
`build/contact/index.html` doesn't have. The point where the real request will go is isolated
in one named function so the new server drops in cleanly.

## Verification

The port is done when, for each surviving route, the rendered text and computed layout match
the corresponding page under `build/`. Concretely: run both the Astro dev server and a static
server over `build/`, and compare the surviving routes side by side at desktop (≥1020px),
tablet (768px), and mobile (480px) widths.

Differences that are expected and fine: no `data-sveltekit-*` attributes, trailing slashes on
internal hrefs, no fade transition, no `_app/` bundle, the nav and footer reading
"Projects | Writing" instead of "Projects | Blog | Lab", the footer credit reading Astro
instead of Sveltekit, and `hiex-interactive-map`'s `<meta name="date">` reading `2020-09-18`
instead of the built `2020-19-18`.

Differences that are not fine: anything about spacing, type size, color, grid placement,
image sizing, or the two behaviors (shrinking logo, hamburger).

## What's left to the builder

- Confirm the content-collection API and `astro.config.mjs` shape against the installed
  Astro version.
- Translate the two `<script>` blocks (scroll logo, hamburger) from Svelte idioms to plain
  DOM.
- Decide the exact wording of the contact stub notice.
- Assign `order` values matching the sequence in `build/projects.json`.
- Confirm that no image referenced by a surviving page lives in the folders being dropped.
