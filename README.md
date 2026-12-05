# Eat My Puke

Thoughts that needed to go somewhere. A static site built with [Astro](https://astro.build), published to GitHub Pages on every push to `main`.

Live at https://eatmypuke.com

## Writing

Add one Markdown file and push. The site rebuilds and goes live in about two minutes. You can do this from GitHub's web editor too.

**An essay** goes in `src/content/essays/<slug>.md`. The filename becomes the URL (`/essays/<slug>/`).

```markdown
---
title: Why every empire thinks it is the exception
dek: On Rome, Britain, and whoever is next.
date: 2026-12-02
topic: history
---

Every empire writes the same diary entry…

Footnotes work like this.[^1] They show in the margin on wide screens.

[^1]: And at the end of the essay on phones.
```

**A note** goes in `src/content/notes/<yyyy-mm-dd>.md` (add `-2`, `-3` for more than one on the same day). Notes have no title and are printed in full.

```markdown
---
date: 2026-11-21
topic: nonsense
---

Every pigeon has the face of someone who owes you money.
```

**Topics** are fixed: `history`, `world`, `ideas`, `science`, `technology`, `cinema`, `books`, `nonsense`. A typo fails the build with a list of the valid ones. To add a topic, edit `src/lib/topics.ts`.

**Drafts:** add `draft: true` to the front matter. Drafts show while running locally and never on the live site.

The masthead's issue number and date, the topic counts and the RSS feed all update on their own when you publish.

## Running locally

Needs Node 24 (`nvm use`).

```sh
npm install
npm run dev          # http://localhost:4321/
npm test             # unit tests
npm run test:build   # builds the sample posts in tests/fixtures/content and checks every page
npm run check        # type check
```

## Configuration

The name, tagline and address live in `src/config.ts`.

**Domain:** the site is served at `eatmypuke.com` (registered at GoDaddy). DNS there has four `A` records for `@` (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153), a `CNAME` for `www` → `mudsahni.github.io`, and GitHub's domain-verification `TXT` record. The domain is set in the repo's Settings → Pages, with "Enforce HTTPS" on. The old address, `mudsahni.github.io/muditsahni.com`, redirects to it.

To serve the site without a custom domain again, set `url: 'https://mudsahni.github.io'` and `base: '/muditsahni.com'` in `src/config.ts` and remove the domain in Settings → Pages.

**Changing the name:** the masthead sizes the name to fill its red block. The two `cqi` values in `src/styles/global.css` (`.masthead h1`) are measured for "EAT MY PUKE" and need re-measuring for a different name.

## Design

- Spec: `docs/superpowers/specs/2026-12-05-eat-my-puke-design.md`
- Prototype: `docs/design/prototype.html`
- The previous Eleventy site is kept under the git tag `eleventy-v1`.
