# Eat My Puke Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Eleventy site in this repo with the static "Eat My Puke" site: essays and notes in Markdown, Swiss design, night edition, RSS, deployed to GitHub Pages.

**Architecture:** Astro static site. Pure, unit-tested helpers in `src/lib/`. One astro-aware module (`src/lib/content.ts`) turns collections into plain `Entry` objects for pages. Build-output tests parse `dist/`.

**Tech Stack:** Node 24, Astro 7.4.12, TypeScript strict, `@astrojs/rss`, `@astrojs/check`, `@fontsource/archivo`, Vitest, `node-html-parser`, unified/remark/rehype for plugin tests.

**Spec:** `docs/superpowers/specs/2026-12-05-eat-my-puke-design.md`. Visual reference: `docs/design/prototype.html`.

## Global Constraints

- Node ≥ 22.23.4 (use 24, `.nvmrc` = `24`). Pin `astro@7.4.12`.
- `z` from `astro/zod`.
- `SITE` in `src/config.ts`: `{ name: "Eat My Puke", tagline: "Thoughts that needed to go somewhere. This is a place as good as any.", description, url: "https://mudsahni.github.io", base: "/muditsahni.com" }`.
- Every internal href and asset uses `url(path)`.
- Tokens, type scale, spacing scale, colours and copy exactly as in the spec.
- Dates in UTC. Reading time 230 wpm, ceil, min 1.
- Drafts hidden in production, shown in dev.
- Only client JS: the edition script.

## Review Focus

1. **Build machine west of UTC:** dates must not shift by a day. Tests run under `TZ=America/Los_Angeles`.
2. **Base path:** a link without `url()` 404s on GitHub Pages. A build test asserts every internal `href`/`src` starts with `/muditsahni.com/`.
3. **Two notes on the same day:** need a stable order and unique anchors.
4. **Footnote edge cases:** none at all, inside a list, or referenced twice.
5. **JS disabled or storage blocked:** the page still follows the system scheme, and the toggle stays hidden.

---

### Task 1: Scaffold and pure helpers

**Files:** delete the Eleventy files (`_data/`, `_includes/`, `art/`, `content/`, `css/`, `lib/`, `eleventy.config.js`, `package*.json`). Create `package.json`, `.nvmrc`, `.gitignore`, `tsconfig.json`, `astro.config.ts`, `vitest.config.ts`, `src/config.ts`, `src/lib/{topics,dates,reading-time,url}.ts`, plus tests in `tests/unit/`.

**Produces:** `SITE`; `TOPIC_KEYS`, `TopicKey`, `TOPIC_LABELS`, `TOPIC_BLURBS`, `topicLabel()`; `formatShort/formatLong/formatDayMonth/isoDate(d: Date): string`; `readingMinutes(md: string): number`; `url(path: string): string`, which joins `SITE.base` and the path with exactly one slash and keeps a trailing slash.

- [ ] Write the tests:
  - The topic keys, labels and blurbs match the spec.
  - The date outputs are exactly `2 Dec 2026` / `2 December 2026` / `2 Dec` / `2026-12-02` for `new Date('2026-12-02')`, and `5 Sep 2026` for September.
  - Reading time is 1 / 1 / 2 / 5 for 0, 230, 231 and 1000 words.
  - `url('/')` is `/muditsahni.com/`, `url('essays/x/')` is `/muditsahni.com/essays/x/`, and `url('/rss.xml')` is `/muditsahni.com/rss.xml`.
- [ ] Run `npm test` and expect FAIL. Implement the helpers. Run `npm test` again and expect PASS.
- [ ] Commit with message `feat: scaffold Astro site and pure helpers`.

### Task 2: Content collections, entries and seed posts

**Produces:**
- `EssayEntry { kind:'essay'; id; date; topic; title; dek; minutes }`
- `NoteEntry { kind:'note'; id; date; topic; html }`
- `isVisible(draft, includeDrafts)`
- `sortEntries(entries)`: date desc, then essays before notes, then id desc
- `countByTopic(entries)`
- `dateline(entries): { number: number; date: Date } | null`
- `getEssays()`, `getEntries()` in `src/lib/content.ts`

- [ ] Write the tests for the four pure functions, including `dateline` returning `null` for an empty list.
- [ ] Implement the functions and `src/content.config.ts`, using the glob loader and the Zod schema from the spec.
- [ ] Seed content:
  - Essays: the prototype's seven, with the empires essay keeping its two footnotes, one of them inside a list item.
  - Notes: the prototype's six.
  - One draft essay, "An unfinished draft".
- [ ] Verify that a note with `topic: histroy` fails the build, then delete it. Commit.

### Task 3: Layout, styles, night edition, all pages

**Files:**
- Styles: `src/styles/tokens.css`, `src/styles/global.css` (ported from the prototype).
- Layouts: `src/layouts/Base.astro`.
- Components: `TopBar`, `Masthead`, `EntryList`, `EssayItem`, `NoteItem`, `Row`, `PageHead`, `Footer`, `EditionToggle`.
- Pages: `index`, `notes`, `essays/index`, `essays/[slug]`, `topics/index`, `topics/[topic]`, `about.md` (through `src/layouts/Page.astro`), `404`.
- Tests: `tests/unit/contrast.test.ts`, `tests/build/*.test.ts`, with the shared `tests/build/dist.ts` `page(path)` helper.

- [ ] Write the contrast test (it parses `tokens.css`, with every pair ≥ 4.5).
- [ ] Write the build tests:
  - **Home:** the `h1` text is "Eat My Puke", the dateline reads "No. 13" and "2 Dec 2026", there are 13 articles and no draft, and the notes `2026-11-21` and `2026-11-21-2` appear in that order.
  - **Notes:** each note's permalink ends with its id.
  - **Essay:** has `aside.sidenote`, and its "Filed under" link goes to `/muditsahni.com/topics/history/`.
  - **Archive:** has the 2026 and 2025 sections.
  - **Topics:** 8 rows, with History at "2 entries" and World at "1 entry".
  - **Topic pages:** `/topics/nonsense/` exists and has 2 articles.
  - **All pages:** every internal `href` and `src` starts with `/muditsahni.com/`.
  - **Toggle:** the button has the `hidden` attribute, and the head script contains `try`.
- [ ] Implement until `npm run test:build` passes. Commit.

### Task 4: Sidenotes, RSS, deploy workflow

- [ ] Sidenote plugin tests:
  - A paragraph reference puts the aside after its `</p>`.
  - A list reference puts it after the `</ul>`.
  - A footnote referenced twice gives one aside.
  - A document with no footnotes is unchanged.
  - The aside has no backref arrow.
- [ ] Implement the plugin and register it in `astro.config.ts`.
- [ ] RSS (`src/pages/rss.xml.ts`) with build tests:
  - 13 items, none of them the draft.
  - The note title is "Note: Nonsense, 21 November 2026".
  - Links are absolute and include `/muditsahni.com/`.
- [ ] Rewrite `.github/workflows/build.yml`:
  - Node from `.nvmrc`, then `npm ci`, `npm run check`, `npm test`, `npm run test:build`.
  - Upload `dist`, then deploy with `actions/deploy-pages@v4`.
- [ ] Rewrite `README.md`: how to write a post, and what changes when moving to the custom domain. Commit.

### Task 5: Local verification

- [ ] Run `npm run check && npm test && npm run test:build` and expect all green.
- [ ] Run `astro preview` and look at every page:
  - in both editions
  - at desktop width and at 390px
  - with sidenotes on desktop and footnotes on phones
  - with no sideways scrolling
- [ ] Share screenshots. Push only after approval.
