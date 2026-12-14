# Eat My Puke

Thoughts that needed to go somewhere. A static site built with [Astro](https://astro.build), published to GitHub Pages on every push to `main`.

Live at https://eatmypuke.com

## Writing in Obsidian

`src/content` is an Obsidian vault. Obsidian writes from its own copy of the repo at `~/Documents/Eat My Puke` (a sparse checkout of just `src/content`, so it never commits site code), and the Obsidian Git plugin commits and pushes a few minutes after you stop typing.

- Write in `drafts/`, which the site never reads. Moving a file into `essays/` or `notes/` publishes it; moving it back takes it down.
- Templates for an essay and a note live in `templates/`. The *Unique note creator* makes a dated note file in `drafts/` with the note template.
- `Start here.md` in the vault is the short version of this.
- Pasted images are saved in an `attachments/` folder next to the file and work as they are.
- Pushes go over SSH: the Flatpak's sandbox can use the SSH agent but not the `gh` credential helper.

To set it up on another machine: clone with `git clone --sparse git@github.com:mudsahni/muditsahni.com.git` and `git sparse-checkout set src/content`, open `src/content` as a vault, turn on community plugins and install **Git** (by Vinzent).

## Writing by hand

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

Footnotes work like this.[^1] Click the number to jump to the note and the return arrow to go back.

[^1]: And at the end of the essay on phones.
```

**A note** goes in `src/content/notes/<yyyy-mm-dd>.md` (add `-2`, `-3`, or a time like `-1432`, for more than one on the same day). Notes have no title and are printed in full. A note without a `date` takes it from its filename.

```markdown
---
date: 2026-11-21
topic: nonsense
---

Every pigeon has the face of someone who owes you money.
```

**Topics** are fixed: `history`, `world`, `ideas`, `science`, `technology`, `cinema`, `books`, `nonsense`. A typo fails the build with a list of the valid ones. To add a topic, edit `src/lib/topics.ts`.

**Drafts:** put the file in `src/content/drafts/`, or add `draft: true` to its front matter (those show while running locally, never on the live site).

The archive, topic counts, RSS feed and sitemap update on every push. New posts appear above the curated set of stories and projects. The reader keeps links like `/essays/why-empires/` and `/notes/#2026-11-21-2` working.

## Running locally

Needs Node 24 (`nvm use`).

```sh
npm ci
npm run build        # build the Space Age edition in dist/
npm run preview      # preview the finished site
npm run dev          # Astro's editorial view for checking Markdown and drafts
npm test             # unit tests
npm run test:build   # builds the sample posts in tests/fixtures/content and checks every page
npm run check        # type check
```

## Configuration

The name, tagline and address live in `src/config.ts`.

**Domain:** the site is served at `eatmypuke.com` (registered at GoDaddy). DNS there has four `A` records for `@` (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153), a `CNAME` for `www` → `mudsahni.github.io`, and GitHub's domain-verification `TXT` record. The domain is set in the repo's Settings → Pages, with "Enforce HTTPS" on. The old address, `mudsahni.github.io/muditsahni.com`, redirects to it.

The interactive edition uses root-relative URLs for this domain. Changing to a subdirectory also requires updating the paths in `edition/`.

## Space Age edition

- The existing Astro build runs first. It handles Markdown, validation, images, drafts, dates, the feed and permalinks. `edition/build.mjs` turns that output into the final site. Use `npm run build` for publication. GitHub Pages already runs it.
- `edition/shell.html` contains the site layout and `edition/static/` contains the artwork, fonts, films, game, sound and browser scripts. `edition/routes.js` maps reader IDs to public URLs.
- The full Last Light video is in four ordered parts under `edition/film/`. The build joins them and validates the SHA-256 before writing a single `/films/Last-Light.mp4`.
- `edition/lineup.json` sets the featured order, art positions and related posts. The writing stays entirely in Obsidian. Entries absent from Astro's published feed cannot surface through the lineup.
- `npm run test:build` checks the source pages first, then runs the edition over the fixtures. Both fixture and production builds validate all published post URLs, generated pages and local assets. The build fails before deployment if any pages are left in the editorial layout.

## Earlier designs

- Spec: `docs/superpowers/specs/2026-12-05-eat-my-puke-design.md`
- Prototype: `docs/design/prototype.html`
- The previous Eleventy site is kept under the git tag `eleventy-v1`.
