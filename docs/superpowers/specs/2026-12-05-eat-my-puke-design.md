# Eat My Puke: site design

Date: 2026-12-05
Status: approved (prototype reviewed in brainstorming)
Visual reference: `docs/design/prototype.html` (open it in a browser). Where this
document and the prototype disagree, this document wins.

## Purpose

A personal website for writing about anything: history, news and global events,
philosophy, science, technology, films, books, and plain nonsense. Not a
developer blog. The site must make writing the only effort: one Markdown file
per post, pushed to GitHub, live in about two minutes.

## Name and voice

- Name: **Eat My Puke** (set in uppercase in the masthead).
- Tagline: "Thoughts that needed to go somewhere. This is a place as good as any."
- Both live in `src/config.ts` only, so they can change in one place.

## Direction

Swiss / International Typographic Style: a heavy grotesk, one signal red,
an asymmetric two-column grid, ruled lists, generous space. Retro through
typography, not decoration. Dark mode is the "night edition".

## Visual system

### Type

- One family: **Archivo**, self-hosted via `@fontsource/archivo`
  (400, 500, 700, 800, and 400 italic).
- Root size `106.25%` so `1rem = 17px`. Every size comes from this scale:

| Token       | Value                     | Used for |
| ----------- | ------------------------- | -------- |
| `--fs-xs`   | 0.75rem (12.75px)         | labels, metadata, sidenotes |
| `--fs-sm`   | 0.875rem (14.9px)         | deks, row subtitles, footnotes, "Filed under" |
| `--fs-base` | 1rem (17px)               | body text, notes, row names |
| `--fs-md`   | 1.3rem (22px)             | list titles, essay standfirst, tagline |
| `--fs-lg`   | 2rem (34px)               | archive year |
| `--fs-xl`   | clamp(2.25rem, 7vw, 3rem) | page and essay `h1` |

Two display sizes sit outside the scale: the masthead name (fitted to the block,
see Masthead) and the 404 numeral (`clamp(5rem, 24vw, 9rem)`).

- Weights: 800 for masthead, page `h1`, essay `h1`, archive year, drop cap;
  700 for list titles, row names and labels; 500 for tagline; 400 otherwise.
- Line heights: `--lh-tight 1.05` (titles), `--lh-snug 1.35` (labels, deks),
  `--lh-body 1.6`.
- Letter-spacing: `--track-label 0.06em` (uppercase labels),
  `--track-head -0.015em` (titles), `--track-display -0.035em` (display).
- Apostrophes in display text are typographic (’).

### Colour

Only these tokens. All text/background pairs pass WCAG AA (lowest is the day
accent at 4.53:1).

| Token         | Day       | Night     |
| ------------- | --------- | --------- |
| `--paper`     | `#efede8` | `#141414` |
| `--ink`       | `#141414` | `#ecebe6` |
| `--ink-muted` | `#5c5a55` | `#9b9890` |
| `--rule`      | `#c9c6be` | `#33322f` |
| `--accent`    | `#c8341a` | `#ff5b3a` |
| `--on-accent` | `#efede8` | `#141414` |

### Spacing and rules

- Spacing scale: `--s-1` .25rem, `--s-2` .5rem, `--s-3` .75rem, `--s-4` 1rem,
  `--s-5` 1.5rem, `--s-6` 2rem, `--s-7` 3rem, `--s-8` 4rem. No other values.
- A **3px ink rule opens every list or section** (entry lists, row lists,
  essay header, footer). Items inside are separated by 1px `--rule` lines.
  Never two thick rules in a row.

### Grid

- Page width `44rem`, centred, side gutter `max(16px, safe-area inset)`.
- At ≥ 760px: two columns, `9rem` left + flexible right, `2rem` gap. The left
  column holds labels, metadata and sidenotes; the right holds titles and text.
- Below 760px: one column; left-column content becomes one wrapped line above
  its item.

## Components

- **Top bar** (every page, identical): wordmark (left column), links Essays ·
  Notes · Topics · About (start of right column), edition toggle (far right).
  All `--fs-xs` labels. Current page in accent. On phones: wordmark + toggle on
  row one, links on row two.
- **Masthead** (home only): red block, `min-height: clamp(17rem, 48vw, 22rem)`,
  padding `clamp(1.25rem, 4vw, 2.25rem)`. Top row: tagline (left, max 16em)
  and dateline (right): "No. {published entry count}" over the date of the
  newest entry. Name anchored to the bottom edge, uppercase 800, filling the
  block's inner width exactly: one line when the block is ≥ 34rem wide
  (`14.9cqi`), otherwise "EAT MY / PUKE" on two lines (`26.9cqi`), with
  `margin-left: -0.04em` optical correction. These cqi values are measured for
  this name; changing the name means re-measuring them.
- **Essay item**: left = TOPIC (accent link), date, "N min read"; right = title
  link (`--fs-md` 700) and dek.
- **Note item**: left = NOTE (ink, links to the note's permalink), TOPIC, date;
  right = full body. No title, no border bar.
- **Row** (archive, topics): name (700) with optional subtitle, value on the
  right (`--fs-sm`, tabular figures). Rows without a link are muted.
- **Page head** (inner pages): optional accent kicker, uppercase `h1`, muted sub.
- **Footer** (every page, pinned to bottom of short pages): 3px rule, name in
  the left column, "RSS feed · About · © {year}" in the right.

## Content model

Two Astro content collections, Markdown, schemas enforced with Zod.

### Essays: `src/content/essays/<slug>.md`

```yaml
title: Why every empire thinks it is the exception   # required
dek: On Rome, Britain, and whoever is next.          # required
date: 2026-12-02                                     # required
topic: history                                       # required
draft: false                                         # optional
```

URL `/essays/<slug>/`. Reading time = words / 230, rounded up, minimum 1.

### Notes: `src/content/notes/<yyyy-mm-dd>[-n].md`

`date`, `topic`, optional `draft`; body only. The filename is the note id and
its anchor on `/notes/`.

### Topics

Fixed list, unknown topics fail the build:

| Key | Label | Blurb |
| --- | --- | --- |
| `history` | History | Empires, maps and the long view |
| `world` | World | News and global events, slightly after the fact |
| `ideas` | Ideas | Philosophy, mostly amateur |
| `science` | Science | Things that are true whether or not we like it |
| `technology` | Technology | Machines and what they do to us |
| `cinema` | Cinema | Films, defended and attacked |
| `books` | Books | Literature and other long reads |
| `nonsense` | Nonsense | Stupid things, taken seriously |

## Pages

- `/` Home: top bar, masthead, the 20 newest entries (essays and notes mixed,
  newest first; same day: essays before notes, then id descending), then
  "Older entries →" to `/essays/` and `/notes/` when there are more than 20.
- `/essays/<slug>/` Essay: grid with metadata (topic, long date, read time) on
  the left; `h1`, standfirst (dek), body with drop cap, footnotes, "Filed under
  <Topic>" on the right. Sidenotes (below) in the left column.
- `/essays/` Archive: page head "Essays" + "{n} longer pieces, newest first";
  per year a grid section, year in the left column, rows (title + topic
  subtitle, "2 Dec") on the right.
- `/notes/` All notes, newest first, same item style as home.
- `/topics/` Page head; left column "8 topics / {n} entries"; rows of topic
  label + blurb with "{n} entries" (singular "entry"). Zero-entry topics are
  listed without a link.
- `/topics/<key>/` Kicker "Topic", label as `h1`, blurb as sub, entry list.
  Only generated for topics with entries.
- `/about/` Page head "About", left column "Est. 2026", prose on the right.
- `/rss.xml` RSS of all published essays and notes. Notes are titled
  "Note: <Topic>, <long date>".
- 404: large accent "404", page head "Page not found" with a link home.

## Sidenotes

Markdown footnotes (`[^1]`). A build-time rehype plugin copies each footnote's
content into `<aside class="sidenote">` placed right after the top-level block
that first references it. At ≥ 760px the asides float into the left column
beside their paragraph and the end-of-article footnotes are hidden; below 760px
the asides are hidden and footnotes show. No client JS.

## Night edition

- Default follows `prefers-color-scheme`.
- Toggle labels: "Night edition" in day, "Day edition" in night, with a
  half-filled circle icon. Click sets `<html data-edition>` and stores it in
  `localStorage` (wrapped in try/catch).
- An inline `<head>` script applies the stored choice before first paint.
- Without JS the toggle is hidden and the system preference applies.

## Behaviour and constraints

- Static output. The only client JS is the edition script.
- Drafts are excluded from every page, count, dateline and feed in production
  builds and shown in `astro dev`.
- Dates computed in UTC: "2 Dec 2026" in lists, "2 December 2026" on essays,
  "2 Dec" in the archive.
- Semantic HTML: one `h1` per page, `<article>`, `<time datetime>`, skip link.
- No comments, analytics, newsletter or search.

## Stack and hosting

- Astro 7.4.12, TypeScript strict, Node 24 (`.nvmrc`).
- Repo `mudsahni/muditsahni.com`, replacing the Eleventy site (kept under tag
  `eleventy-v1`).
- GitHub Pages via GitHub Actions on push to `main`. The site is served at
  `https://mudsahni.github.io/muditsahni.com/` until the custom domain is
  configured, so `site` and `base` come from `src/config.ts` and every internal
  link and asset goes through a `url()` helper. Moving to `muditsahni.com`
  means setting `base` to `/` and adding a `CNAME`.

## Testing

- Unit tests (Vitest, `TZ=America/Los_Angeles`): topics, dates, reading time,
  entry sorting and filtering, dateline, sidenote plugin, colour contrast.
- Build tests parse `dist/` HTML for every page, the base path, drafts and RSS.
- `astro check`, tests and build run in CI before deploy.
- Manual browser check of every page in both editions at desktop and ~390px.
