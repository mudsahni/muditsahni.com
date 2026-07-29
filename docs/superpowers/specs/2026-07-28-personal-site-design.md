# Personal site — design

**Date:** 2026-07-28
**Repo:** `~/Documents/Projects/muditsahni.com`
**Live at:** `muditsahni.com` (GitHub Pages, custom domain)

## Purpose

A personal site whose success condition is **that there is writing on it**. Every
decision below follows from that: the site is a solved problem so that writing is
the only thing that takes effort.

Subjects: science, consciousness, history, space, astronomy, AI, books, politics.
This is an essayist's site, not a developer blog.

## Non-goals

Explicitly out of v1: comments, analytics, tags or categories, search, a projects
page, pagination, a CMS, an Obsidian sync pipeline. RSS is out of v1 but is the
first thing to add afterwards — it is roughly fifteen lines and readers will want it.

## Stack

**Eleventy (11ty)** → static HTML → **GitHub Pages** via GitHub Actions.

Eleventy was chosen over Astro and Hugo because it does close to nothing unasked:
markdown in, HTML out, hand-written templates, no component layer. The site's value
is typography and restraint, so the generator getting out of the way is the feature.
Node 22 is already installed.

**JavaScript budget.** No framework and no bundler. Two small inline scripts only —
the theme toggle and the vignette selection — each with a working no-JS fallback
(system colour scheme; a default vignette). Nothing else ships JS.

**No web fonts.** v1 uses the system monospace stack (`ui-monospace,
SFMono-Regular, Menlo, Consolas, monospace`). This achieves the actual goal — no
CDN, no external requests, no reader IPs leaked to a third party — at zero bytes
and zero latency, and it needs no licence check. If the system face proves wrong
for long-form prose, self-hosting a prose-oriented mono from `css/fonts/` is a
later refinement, not a v1 requirement.

Rejected: **Astro** brings a component and island system this site will never use.
**Hugo** is a fast single binary but Go templates are a tax at this size, and it
isn't installed. **Jekyll** is native to Pages but means a Ruby toolchain.

## Publishing

A post is one markdown file in `content/posts/`:

```markdown
---
title: Alexandria didn't burn in a day
date: 2026-03-19
draft: false
---
```

`git push` → Action builds → live in about a minute. No CMS, no sync, no copy of a
draft living in two places. `draft: true` excludes a file from the build.

## Site shape

The homepage **is** the writing. There is no separate landing page and no about
page. In order: masthead, one-line bio, the ASCII vignette, the chronological list
of posts, then a short **projects** section — a handful of lines each with a link,
held in a single `_includes/projects.njk`, not a page of its own. Two page types
total: home and post.

## Visual design

The "technical notebook" direction: cream stock, monospace, double rules, a
Contents masthead, a page number in the corner.

| | Light | Dark ("Ink") |
|---|---|---|
| Background | `#f3ece0` | `#1a1613` |
| Text | `#2b2620` | `#e6dcc8` |
| Rules | `#b3a894` | `#4a4034` |

Follows `prefers-color-scheme` by default, with a footer toggle that persists the
choice to `localStorage`.

**Typography.** Monospace throughout, body text included — a deliberate choice for
the aesthetic, made with the readability tradeoff understood. Two mitigations are
part of the design, not optional polish:

- Body measure capped at **~62 characters**. Monospace degrades much faster than a
  proportional face at a wide measure.
- Body line-height **1.85**, and a monospace face intended for prose rather than
  code (iA Writer Duospace or similar) rather than a tight coding font.

If long essays start to feel like work, the body face is a one-line change in
`css/site.css`. Nothing else in the design depends on it.

**Post page.** Chrome line (`← Contents`), title, then a meta line carrying date
and **reading time**. Reading time is computed at build from word count at 220 wpm,
rounded up.

## The ASCII art system

Three elements, all text, no images:

1. **A vignette** under the masthead on the homepage. Every piece in `art/out/` is
   embedded in the page; all but one are hidden with CSS, and a ~5-line inline
   script picks a different one on each page load. With JavaScript off, the default
   piece shows and nothing is broken. Chosen over picking one at build time, which
   would only change when the site is rebuilt rather than on each visit. The cost is
   a few KB per piece, which caps how large the set can get before this needs
   revisiting — at roughly a dozen pieces, switch to build-time selection.
   The set grows one piece at a time as new subjects get written about: Saturn, a
   synapse, a trilobite, a ballot box.
2. **A twinkling star field** surrounding the vignette.
3. **A fixed hand-drawn mascot** in the footer of each post.

### Pipeline

Public-domain source image → `convert.py` → `starfield.py` → `twinkle.py` → HTML.

- `convert.py` — image to text art. Modes: `ascii` (the chosen one, ramp
  `.:-=+*#%@`), `block` (`░▒▓█`), `braille`. Handles the 2:1 character-cell aspect,
  contrast, gamma, and crop box.
- `starfield.py` — scatters `. ˙ * · ' \`` around the vignette with a clearance
  radius so stars never crowd the subject. Seeded per piece, so each artwork gets
  its own sky.
- `twinkle.py` — wraps star glyphs in spans with staggered animation delays.

The ASCII ramp mode was chosen over block and braille: it holds the most structure
per character, it is pure 7-bit ASCII so nothing can fail to render it, and it
reads as drawn rather than photographed — which matters for a set that should look
like one hand made it.

### Constraints

- **Animation is pure CSS on pre-generated spans.** The twinkling involves no
  JavaScript at all, so it cannot silently fail and works with scripting disabled.
- **`prefers-reduced-motion: reduce` disables twinkling entirely.**
- **Only the star field animates.** The vignette itself never moves — nothing
  should be in motion above body text.
- **The build must emit delay classes, not inline styles.** The prototype's inline
  approach cost 21.9 KB for 253 stars; a dozen shared delay classes and four
  duration classes bring that to 9.5 KB — measured, not estimated. The floor is set
  by the `<span class="tw dN sN">` wrapper itself at ~33 bytes per star, so further
  savings would need fewer stars rather than shorter class names.
- **Accessibility:** art is `aria-hidden="true"` with an adjacent visually-hidden
  text alternative ("ASCII illustration of a black hole"), so a screen reader gets
  a description rather than several hundred punctuation marks.

### Attribution

Source images must be public domain or compatibly licensed, and credited in a line
beneath the art. The first piece is NASA **PIA22085** (artist's concept, black hole
with relativistic jet), cropped to the accretion disk — credited "after
NASA/JPL-Caltech". NASA imagery is public domain; NASA is credited as the source.

Found ASCII art is **not** to be used. Pieces on ASCII art sites are authored works
by named artists without reuse grants. Every piece here is generated from a
licensed source by this pipeline.

## Hosting and domain

GitHub Pages from repo `mudsahni/muditsahni.com`, deployed by Actions.

`muditsahni.com` is configured as the **custom domain** — not registrar URL
forwarding, which would leave `mudsahni.github.io` in the address bar and
complicate TLS.

- Apex `muditsahni.com` → A records `185.199.108.153`, `185.199.109.153`,
  `185.199.110.153`, `185.199.111.153`
- IPv6 → AAAA `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`,
  `2606:50c0:8003::153`
- `www` → CNAME to `mudsahni.github.io`
- `CNAME` file in the repo root containing `muditsahni.com`
- **Enforce HTTPS** enabled once available (up to 24h; certificate is automatic)

## Repo layout

```
muditsahni.com/
├── content/posts/*.md          ← the only thing touched when writing
├── _includes/
│   ├── base.njk                ← shell, theme toggle
│   ├── home.njk                ← masthead, vignette, contents list
│   ├── post.njk                ← title, meta + reading time, body, mascot
│   └── projects.njk            ← the short projects list
├── css/site.css                ← one stylesheet, both themes
├── art/
│   ├── convert.py
│   ├── starfield.py
│   ├── twinkle.py
│   ├── sources/                ← public-domain source images
│   └── out/*.txt               ← generated vignettes
├── .github/workflows/build.yml
├── .eleventy.js
└── CNAME
```

## Testing

The site has almost no logic, so testing is scoped to the parts that do:

- **Reading time** — unit test the word-count-to-minutes function, including the
  rounding boundary and a post containing code blocks.
- **Art pipeline** — assert `convert.py` emits uniform-width rows for a known
  fixture, and that `starfield.py` never places a star inside the clearance radius.
  Both are cheap and both are places where an off-by-one is invisible until it
  looks wrong on the page.
- **Build smoke test** — CI builds the site and fails on a broken template or a
  post with malformed frontmatter.

Manual check before first deploy: both themes, a long post at mobile width, and
the site with JavaScript disabled.

## Known risks

- **Monospace body at length.** Accepted deliberately; mitigated by measure and
  line-height, reversible in one line.
- **Art set of one.** The random-vignette feature is invisible until there are at
  least three pieces. Generating two more should happen in the first build.
