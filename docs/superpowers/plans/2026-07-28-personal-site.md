# Personal Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static personal essay site — markdown in the repo, `git push` to publish — with a monospace notebook aesthetic, light/dark themes, and generated ASCII art vignettes in a twinkling star field, deployed to GitHub Pages at `muditsahni.com`.

**Architecture:** Eleventy turns `content/posts/*.md` into two page types (home, post) using Nunjucks templates and one stylesheet. A Python pipeline in `art/` converts public-domain images into ASCII vignettes wrapped in a star field, emitting static HTML that CSS animates. A GitHub Action builds and deploys on push to `main`.

**Tech Stack:** Eleventy 3 (Nunjucks), Node 22, `node --test` for JS tests, Python 3.12 + Pillow (in `venv/`) for the art pipeline, Python `unittest` for its tests, GitHub Actions + GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-07-28-personal-site-design.md`

---

## File Structure

| Path | Responsibility |
|---|---|
| `eleventy.config.js` | Eleventy config: dirs, passthrough, filter registration |
| `lib/reading-time.js` | Word count → minutes. Pure function, no Eleventy coupling |
| `lib/reading-time.test.js` | Tests for the above |
| `_data/vignettes.js` | Reads `art/out/*.twinkle.html` into a global data array |
| `_includes/base.njk` | HTML shell, `<head>`, theme toggle, footer |
| `_includes/home.njk` | Masthead, bio, vignette, contents list, projects |
| `_includes/post.njk` | Chrome, title, meta + reading time, body, mascot |
| `css/site.css` | Both themes, typography, star animation classes |
| `art/convert.py` | Image → text art (exists) |
| `art/starfield.py` | Scatter stars around art (exists) |
| `art/twinkle.py` | Wrap stars in spans with **delay classes** (needs rework) |
| `art/test_pipeline.py` | Tests for all three art scripts |
| `art/out/*.txt` | Generated vignettes (plain) |
| `art/out/*.twinkle.html` | Generated vignettes (span-wrapped, committed) |
| `content/posts/*.md` | The writing |
| `_includes/projects.njk` | Short projects list, included by the homepage |
| `.github/workflows/build.yml` | Build + deploy |
| `CNAME` | `muditsahni.com` |

Art `.twinkle.html` files are **committed**, not generated at build time — the site build stays pure Node, and CI never needs Python.

---

### Task 1: Project scaffolding

**Files:**
- Create: `package.json`, `eleventy.config.js`, `.gitignore` (modify)

- [ ] **Step 1: Initialise the package**

```bash
cd ~/Documents/Projects/muditsahni.com
npm init -y
npm pkg set type=module
npm pkg set name=muditsahni-com
npm pkg set scripts.build="eleventy"
npm pkg set scripts.serve="eleventy --serve"
npm pkg set scripts.test="node --test"
npm pkg set private=true --json
npm install --save-dev @11ty/eleventy@^3
```

Then open `package.json` and delete the `npm init -y` leftovers: `main`,
`directories`, `description`, `keywords`, `author`, and `license`.

**Do not write `node --test lib/`.** Passing a directory to `node --test` fails to
resolve it as a module, so the tests inside are never loaded — verified on Node
22.18: with a real test file present, `node --test lib/` reports 1 test / 0 pass /
1 fail, while bare `node --test` passes. Node's default discovery already recurses
for `**/*.test.js`. Task 10's CI runs `npm test` before building, so getting this
wrong blocks every deploy. Avoid a shell glob too — `**` is not portably recursive.

`license` is deliberately absent rather than set: `npm init -y` guessed ISC, and
the licensing of this site's writing is the author's call, not a default. `private:
true` makes the field optional.

- [ ] **Step 2: Create the Eleventy config**

Create `eleventy.config.js`:

```js
export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addPassthroughCopy("CNAME");

  return {
    dir: {
      input: "content",
      includes: "../_includes",
      data: "../_data",
      output: "_site",
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
```

- [ ] **Step 3: Create directories and a placeholder post**

```bash
mkdir -p content/posts _includes _data lib css art/out
```

Create `content/posts/hello.md`:

```markdown
---
title: A first note
date: 2026-07-28
draft: false
---

This is the first post. It exists so the build has something to render.
```

- [ ] **Step 4: Verify the build runs**

Run: `npm run build`
Expected: Eleventy writes `_site/`, reporting at least 1 file. It will be unstyled and template-less — that is fine at this stage.

- [ ] **Step 5: Update .gitignore and commit**

Append to `.gitignore`:

```
_site/
node_modules/
```

```bash
git add -A
git commit -m "chore: scaffold Eleventy project"
```

---

### Task 2: Reading time (TDD)

**Files:**
- Create: `lib/reading-time.js`
- Test: `lib/reading-time.test.js`

- [ ] **Step 1: Write the failing tests**

Create `lib/reading-time.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { readingTime } from "./reading-time.js";

test("counts plain words at 220 wpm", () => {
  const words = Array(220).fill("word").join(" ");
  assert.equal(readingTime(words), 1);
});

test("rounds up past the boundary", () => {
  const words = Array(221).fill("word").join(" ");
  assert.equal(readingTime(words), 2);
});

test("never returns less than one minute", () => {
  assert.equal(readingTime(""), 1);
  assert.equal(readingTime("   "), 1);
});

test("strips HTML tags before counting", () => {
  const html = "<p>" + Array(440).fill("word").join(" ") + "</p>";
  assert.equal(readingTime(html), 2);
});

test("does not merge words across tag boundaries", () => {
  // <p>one</p><p>two</p> is two words, not one ("onetwo")
  assert.equal(readingTime("<p>one</p><p>two</p>"), 1);
  const many = Array(110).fill("<p>a b</p>").join("");
  assert.equal(readingTime(many), 1); // 220 words exactly
});

test("counts code block contents", () => {
  const code = "<pre><code>" + Array(220).fill("x").join(" ") + "</code></pre>";
  assert.equal(readingTime(code), 1);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test lib/`
Expected: FAIL — `Cannot find module './reading-time.js'`

- [ ] **Step 3: Write the implementation**

Create `lib/reading-time.js`:

```js
const WORDS_PER_MINUTE = 220;

/**
 * Minutes to read the given HTML or plain text, rounded up, minimum 1.
 * Tags are replaced with a space so adjacent blocks don't merge into one word.
 */
export function readingTime(content) {
  const text = String(content ?? "").replace(/<[^>]+>/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test lib/`
Expected: PASS — 6 tests, 0 failures

- [ ] **Step 5: Register the filter**

In `eleventy.config.js`, add the import at the top and the filter inside the function:

```js
import { readingTime } from "./lib/reading-time.js";
```

```js
  eleventyConfig.addFilter("readingTime", readingTime);
```

- [ ] **Step 6: Commit**

```bash
git add lib/ eleventy.config.js package.json
git commit -m "feat: add reading time filter"
```

---

### Task 3: Star delay classes (TDD)

The prototype `twinkle.py` writes inline `style="animation-delay:..."` on every star, costing 21 KB for 253 stars. Replace with shared classes.

**Files:**
- Modify: `art/twinkle.py`
- Test: `art/test_pipeline.py`

- [ ] **Step 1: Write the failing test**

Create `art/test_pipeline.py`:

```python
import re
import unittest

from twinkle import twinkle

STAR_TEXT = ". ˙ * · ' `"


class TwinkleTest(unittest.TestCase):
    def test_wraps_every_star_glyph(self):
        out = twinkle(STAR_TEXT)
        self.assertEqual(out.count('class="tw'), 6)

    def test_uses_classes_not_inline_styles(self):
        out = twinkle(STAR_TEXT)
        self.assertNotIn("style=", out)
        self.assertNotIn("animation-delay", out)

    def test_class_indices_are_within_range(self):
        out = twinkle(" ".join(["."] * 400))
        for delay, dur in re.findall(r'class="tw d(\d+) s(\d+)"', out):
            self.assertLess(int(delay), 12)
            self.assertLess(int(dur), 4)

    def test_leaves_non_star_characters_alone(self):
        out = twinkle("@@@ ### %%%")
        self.assertNotIn("tw", out)
        self.assertIn("@@@ ### %%%", out)

    def test_escapes_html_special_characters(self):
        out = twinkle("<>&")
        self.assertIn("&lt;", out)
        self.assertIn("&gt;", out)
        self.assertIn("&amp;", out)

    def test_is_deterministic_for_a_seed(self):
        self.assertEqual(twinkle(STAR_TEXT, seed=9), twinkle(STAR_TEXT, seed=9))


if __name__ == "__main__":
    unittest.main()
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd art && ../venv/bin/python -m unittest test_pipeline -v`
Expected: FAIL — `test_uses_classes_not_inline_styles` fails, output still contains `style=`

- [ ] **Step 3: Rewrite twinkle.py**

Replace the body of `art/twinkle.py` with:

```python
#!/usr/bin/env python3
"""Wrap star glyphs in spans carrying shared animation classes.

Emits static HTML — the animation is pure CSS, so it needs no client-side
JavaScript and degrades to a still star field when motion is reduced.
Delay and duration are shared classes rather than inline styles, which keeps
a few hundred stars to a few KB instead of tens.
"""
import html
import random
import sys

STARS = set(".˙*·'`")
DELAY_STEPS = 12
DURATION_STEPS = 4


def twinkle(text, seed=3):
    rng = random.Random(seed)
    out = []
    for ch in text:
        if ch in STARS:
            d = rng.randrange(DELAY_STEPS)
            s = rng.randrange(DURATION_STEPS)
            out.append(f'<span class="tw d{d} s{s}">{html.escape(ch)}</span>')
        else:
            out.append(html.escape(ch))
    return "".join(out)


if __name__ == "__main__":
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    print(twinkle(sys.stdin.read().rstrip("\n"), seed))
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `cd art && ../venv/bin/python -m unittest test_pipeline -v`
Expected: PASS — 6 tests

- [ ] **Step 5: Commit**

```bash
git add art/twinkle.py art/test_pipeline.py
git commit -m "refactor: use shared classes for star animation"
```

---

### Task 4: Art pipeline tests

Lock down the two invariants that are invisible until the page looks wrong: uniform row width, and stars never intruding on the art.

**Files:**
- Modify: `art/test_pipeline.py`

- [ ] **Step 1: Write the failing tests**

Append to `art/test_pipeline.py`, above the `if __name__` block:

```python
from PIL import Image

from convert import ramp_art, braille_art, BLOCKS
from starfield import composite


def gradient(w=64, h=64):
    img = Image.new("L", (w, h))
    img.putdata([(x * 255) // w for _ in range(h) for x in range(w)])
    return img


class ConvertTest(unittest.TestCase):
    def test_ramp_rows_are_uniform_width(self):
        art = ramp_art(gradient(), 40, BLOCKS)
        widths = {len(line) for line in art.split("\n")}
        self.assertEqual(len(widths), 1)
        self.assertEqual(widths.pop(), 40)

    def test_ramp_corrects_for_character_aspect(self):
        # A square image at 40 cols should be ~20 rows, not 40
        art = ramp_art(gradient(64, 64), 40, BLOCKS)
        self.assertEqual(len(art.split("\n")), 20)

    def test_braille_rows_are_uniform_width(self):
        art = braille_art(gradient(), 20, threshold=128)
        widths = {len(line) for line in art.split("\n")}
        self.assertEqual(len(widths), 1)

    def test_braille_emits_only_braille_codepoints(self):
        art = braille_art(gradient(), 20, threshold=128)
        for ch in art.replace("\n", ""):
            self.assertTrue(0x2800 <= ord(ch) <= 0x28FF, f"not braille: {ch!r}")


class StarfieldTest(unittest.TestCase):
    ART = ["####", "####"]

    def test_never_places_a_star_within_the_clearance_radius(self):
        out = composite(self.ART, pad_x=8, pad_y=4, density=1.0,
                        clearance=2, seed=1)
        grid = [list(r) for r in out.split("\n")]
        art_cells = [(y, x) for y, r in enumerate(grid)
                     for x, c in enumerate(r) if c == "#"]
        star_cells = [(y, x) for y, r in enumerate(grid)
                      for x, c in enumerate(r) if c not in " #"]
        for sy, sx in star_cells:
            for ay, ax in art_cells:
                close = abs(sy - ay) <= 2 and abs(sx - ax) <= 4
                self.assertFalse(close, f"star at {(sy, sx)} too near {(ay, ax)}")

    def test_preserves_the_original_art(self):
        out = composite(self.ART, pad_x=6, pad_y=3, density=0.2, seed=2)
        self.assertIn("####", out)

    def test_is_deterministic_for_a_seed(self):
        a = composite(self.ART, density=0.3, seed=4)
        b = composite(self.ART, density=0.3, seed=4)
        self.assertEqual(a, b)
```

- [ ] **Step 2: Run the tests**

Run: `cd art && ../venv/bin/python -m unittest test_pipeline -v`
Expected: PASS — 13 tests total. If `test_ramp_corrects_for_character_aspect` fails, the `CELL_ASPECT` handling in `ramp_art` regressed and must be fixed rather than the test loosened.

- [ ] **Step 3: Commit**

```bash
git add art/test_pipeline.py
git commit -m "test: cover art pipeline invariants"
```

---

### Task 5: Generate two more vignettes

The random-vignette feature is invisible with a set of one.

**Files:**
- Create: `art/sources/*.jpg`, `art/out/*.txt`, `art/out/*.twinkle.html`, `art/SOURCES.md`

- [ ] **Step 1: Ask before downloading**

Downloading files needs the user's explicit approval. Present two or three candidate NASA public-domain images with filename, source URL, and size, and wait for a yes. Good candidates for text art have **large smooth luminance gradients and a clear silhouette** — a nebula, a planet with a terminator, a galaxy. Avoid dense star fields: they convert to noise (this was tried and failed with `behemoth`).

Search with:

```bash
curl -s "https://images-api.nasa.gov/search?q=nebula&media_type=image" | head -c 2000
```

- [ ] **Step 2: Generate each piece**

For each approved source, tune `--box`, `--contrast` and `--gamma` by eye, then:

```bash
cd art
../venv/bin/python convert.py sources/<name>.jpg --mode ascii --cols 48 \
  --box <x0,y0,x1,y1> --contrast 1.55 --gamma 0.85 > out/<name>.txt
../venv/bin/python -c "
import sys; sys.path.insert(0,'.')
from starfield import composite
lines = open('out/<name>.txt').read().split('\n')
while lines and not lines[-1].strip(): lines.pop()
open('out/<name>.star.txt','w').write(
    composite(lines, pad_x=10, pad_y=3, density=0.16, clearance=1, seed=<n>))
"
../venv/bin/python twinkle.py <n> < out/<name>.star.txt > out/<name>.twinkle.html
```

Use a **different seed per piece** so each artwork gets its own sky.

- [ ] **Step 3: Regenerate the black hole with the new twinkle.py**

```bash
cd art
../venv/bin/python twinkle.py 5 < out/bh-starfield.txt > out/bh-blackhole.twinkle.html
wc -c out/bh-blackhole.twinkle.html
```

Expected: roughly 5–7 KB, down from 21 KB.

- [ ] **Step 4: Record attribution**

Create `art/SOURCES.md`:

```markdown
# Art sources

Every vignette is generated by `art/convert.py` from a public-domain or
compatibly licensed source image. No found ASCII art is used.

| Vignette | Source | Licence | Credit line |
|---|---|---|---|
| `bh-blackhole` | NASA PIA22085 — black hole with relativistic jet | Public domain | after NASA/JPL-Caltech |
```

Add a row per new piece.

- [ ] **Step 5: Commit**

```bash
git add art/
git commit -m "feat: add vignettes and source attribution"
```

---

### Task 6: Base layout and stylesheet

**Files:**
- Create: `_includes/base.njk`, `css/site.css`

- [ ] **Step 1: Create the base layout**

Create `_includes/base.njk`:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{% if title %}{{ title }} — {% endif %}Mudit Sahni</title>
<meta name="description" content="{{ description or 'Essays on science, consciousness, history, space, books, and politics.' }}">
<link rel="stylesheet" href="/css/site.css">
<script>
  // Applied before first paint so the correct theme never flashes.
  (function () {
    var t = localStorage.getItem("theme");
    if (t) document.documentElement.dataset.theme = t;
  })();
</script>
</head>
<body>
<main>{{ content | safe }}</main>
<footer class="site-foot">
  <button type="button" id="theme-toggle" aria-live="polite">Lights</button>
</footer>
<script>
  document.getElementById("theme-toggle").addEventListener("click", function () {
    var root = document.documentElement;
    var dark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    localStorage.setItem("theme", root.dataset.theme);
  });
</script>
</body>
</html>
```

- [ ] **Step 2: Create the stylesheet**

Create `css/site.css`:

```css
:root {
  --bg: #f3ece0;
  --fg: #2b2620;
  --rule: #b3a894;
  --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas,
          "DejaVu Sans Mono", monospace;
  --measure: 62ch;
}
@media (prefers-color-scheme: dark) {
  :root { --bg: #1a1613; --fg: #e6dcc8; --rule: #4a4034; }
}
:root[data-theme="dark"]  { --bg: #1a1613; --fg: #e6dcc8; --rule: #4a4034; }
:root[data-theme="light"] { --bg: #f3ece0; --fg: #2b2620; --rule: #b3a894; }

* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 3rem 1.25rem 4rem;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--mono);
  font-size: 15px;
  line-height: 1.85;
}
main { max-width: var(--measure); margin: 0 auto; }

.chrome {
  letter-spacing: .22em; text-transform: uppercase;
  font-size: .68rem; opacity: .55;
}
h1 { font-size: 1.35rem; letter-spacing: .05em; line-height: 1.35; font-weight: 600; }
.masthead h1 { letter-spacing: .08em; }
.bio { opacity: .7; }
a, .lnk { color: inherit; text-decoration: none; border-bottom: 1px solid var(--rule); }
a:hover { border-bottom-color: currentColor; }
.rule-double { border-top: 3px double var(--rule); margin: 1.4rem 0; }
.rule-single { border-top: 1px solid var(--rule); margin: 1rem 0; }
.dim { opacity: .45; }

.contents { list-style: none; padding: 0; margin: 0; }
.contents li { margin: .6rem 0; }

.post-body p { margin: 0 0 1.15rem; }
.post-body blockquote {
  margin: 1.4rem 0; padding-left: 1rem;
  border-left: 2px solid var(--rule); opacity: .82; font-style: italic;
}
.post-body pre {
  overflow-x: auto; padding: .8rem; border: 1px solid var(--rule);
  font-size: .82rem; line-height: 1.5;
}
.meta { display: flex; gap: .7rem; flex-wrap: wrap; align-items: center; }
.reading-time { border: 1px solid var(--rule); padding: .05rem .45rem; opacity: .75; }

/* ── art ─────────────────────────────────────────────── */
.vignette { display: flex; justify-content: center; margin: 1rem 0 0; overflow-x: auto; }
.vignette pre {
  margin: 0; white-space: pre; line-height: 1.05;
  font-size: 6.5px; font-family: var(--mono);
}
@media (min-width: 700px) { .vignette pre { font-size: 8px; } }
.credit {
  text-align: center; font-size: .58rem; opacity: .32;
  letter-spacing: .13em; text-transform: uppercase; margin-top: .6rem;
}
.visually-hidden {
  position: absolute; width: 1px; height: 1px; overflow: hidden;
  clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap;
}

.tw { animation-name: twk; animation-iteration-count: infinite;
      animation-timing-function: ease-in-out; }
@keyframes twk { 0%, 100% { opacity: .22 } 50% { opacity: 1 } }
.d0{animation-delay:0s}    .d1{animation-delay:.5s}  .d2{animation-delay:1s}
.d3{animation-delay:1.5s}  .d4{animation-delay:2s}   .d5{animation-delay:2.5s}
.d6{animation-delay:3s}    .d7{animation-delay:3.5s} .d8{animation-delay:4s}
.d9{animation-delay:4.5s}  .d10{animation-delay:5s}  .d11{animation-delay:5.5s}
.s0{animation-duration:2.8s} .s1{animation-duration:4.1s}
.s2{animation-duration:5.4s} .s3{animation-duration:6.7s}
@media (prefers-reduced-motion: reduce) {
  .tw { animation: none; opacity: .7; }
}

.site-foot { max-width: var(--measure); margin: 3rem auto 0; }
#theme-toggle {
  background: none; border: 1px solid var(--rule); color: inherit;
  font: inherit; font-size: .68rem; letter-spacing: .18em;
  text-transform: uppercase; padding: .2rem .6rem; cursor: pointer;
}
.mascot { margin: .8rem 0 0; line-height: 1.15; font-size: .72rem; opacity: .6; }
```

- [ ] **Step 3: Verify the build still runs**

Run: `npm run build`
Expected: succeeds, `_site/css/site.css` exists.

- [ ] **Step 4: Commit**

```bash
git add _includes/base.njk css/site.css
git commit -m "feat: add base layout and stylesheet"
```

---

### Task 7: Post template

**Files:**
- Create: `_includes/post.njk`, `content/posts/posts.json`

- [ ] **Step 1: Apply the layout to all posts**

Create `content/posts/posts.json`:

```json
{
  "layout": "post.njk",
  "tags": ["posts"],
  "eleventyComputed": {
    "permalink": "/{{ page.fileSlug }}/"
  }
}
```

- [ ] **Step 2: Create the post template**

Create `_includes/post.njk`:

```html
---
layout: base.njk
---
<article>
  <div class="chrome"><a href="/">← Contents</a></div>
  <div class="rule-single"></div>

  <h1>{{ title }}</h1>
  <div class="chrome meta">
    <span>{{ page.date | readableDate }}</span>
    <span>·</span>
    <span class="reading-time">{{ content | readingTime }} min read</span>
  </div>

  <div class="rule-double"></div>
  <div class="post-body">{{ content | safe }}</div>
  <div class="rule-double"></div>

  <pre class="mascot" aria-hidden="true"> /\_/\
( o.o )   still here?
 &gt; ^ &lt;    go read another one.</pre>
</article>
```

- [ ] **Step 3: Add the date filter**

In `eleventy.config.js`, inside the config function. It is named `readableDate`,
not `date`, so it can never collide with the `date` variable from frontmatter:

```js
  eleventyConfig.addFilter("readableDate", (value) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
    }).format(value)
  );
```

- [ ] **Step 4: Verify**

Run: `npm run build && cat _site/hello/index.html | grep -o "min read"`
Expected: prints `min read`

- [ ] **Step 5: Commit**

```bash
git add _includes/post.njk content/posts/posts.json eleventy.config.js
git commit -m "feat: add post template with reading time"
```

---

### Task 8: Vignette data and random selection

**Files:**
- Create: `_data/vignettes.js`

- [ ] **Step 1: Create the data file**

Create `_data/vignettes.js`:

```js
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "art/out";

// Credit lines keyed by vignette slug. Keep in sync with art/SOURCES.md.
const CREDITS = {
  "bh-blackhole": {
    credit: "Black hole · after NASA/JPL-Caltech",
    alt: "ASCII illustration of a black hole and its accretion disc, in a field of stars",
  },
};

export default function () {
  return readdirSync(DIR)
    .filter((f) => f.endsWith(".twinkle.html"))
    .sort()
    .map((f) => {
      const slug = f.replace(/\.twinkle\.html$/, "");
      const meta = CREDITS[slug] ?? { credit: "", alt: "ASCII illustration" };
      return { slug, html: readFileSync(join(DIR, f), "utf8"), ...meta };
    });
}
```

- [ ] **Step 2: Verify the data loads**

Run: `npm run build && node -e "import('./_data/vignettes.js').then(m => console.log(m.default().map(v => v.slug)))"`
Expected: prints an array of vignette slugs, one per `.twinkle.html` file.

- [ ] **Step 3: Commit**

```bash
git add _data/vignettes.js
git commit -m "feat: load vignettes as global data"
```

---

### Task 9: Home template

**Files:**
- Create: `_includes/home.njk`, `content/index.njk`, `_includes/projects.njk`

- [ ] **Step 1: Create the projects content**

This lives in `_includes/` as plain HTML rather than as markdown under `content/`.
A `.md` file in the input directory becomes a page of its own, and Nunjucks
`{% include %}` does not run the markdown renderer — so an included `.md` would
emit raw asterisks. HTML here avoids both problems, and it is the one file to edit
when a project is added.

Create `_includes/projects.njk`:

```html
<ul class="contents">
  <li>
    <a href="https://github.com/mudsahni">Something you built</a>
    <span class="dim">— one line on what it is and why it exists.</span>
  </li>
</ul>
```

- [ ] **Step 2: Create the home template**

Create `_includes/home.njk`:

```html
---
layout: base.njk
---
<div class="masthead">
  <div class="chrome">Notebook · Vol. 1</div>
  <h1>MUDIT SAHNI</h1>
  <p class="bio">Essays on science, consciousness, history, space, books, and politics.</p>
</div>

{% for v in vignettes %}
{# `hidden` must be an all-or-nothing attribute: hidden="" still hides. #}
<div class="vignette" data-vignette {% if not loop.first %}hidden{% endif %}>
  <div>
    <pre aria-hidden="true">{{ v.html | safe }}</pre>
    <p class="visually-hidden">{{ v.alt }}</p>
    <p class="credit">{{ v.credit }}</p>
  </div>
</div>
{% endfor %}

<div class="rule-double"></div>
<div class="chrome">Contents</div>
<ul class="contents">
{% for post in collections.posts | reverse %}
  <li>
    <a href="{{ post.url }}">{{ post.data.title }}</a>
    <span class="dim">{{ post.data.date | readableDate }}</span>
  </li>
{% endfor %}
</ul>

<div class="rule-double"></div>
<div class="chrome">Projects</div>
<div class="post-body">{% include "projects.njk" %}</div>

<div class="rule-double"></div>
<div class="chrome" style="text-align:right">— 1 —</div>

<script>
  // Show a different vignette each visit. With JS off the first one stays.
  (function () {
    var all = document.querySelectorAll("[data-vignette]");
    if (all.length < 2) return;
    var pick = Math.floor(Math.random() * all.length);
    all.forEach(function (el, i) { el.hidden = i !== pick; });
  })();
</script>
```

- [ ] **Step 3: Create the index page**

Create `content/index.njk`:

```
---
layout: home.njk
permalink: /
---
```

- [ ] **Step 4: Exclude drafts**

In `eleventy.config.js`, inside the config function:

```js
  eleventyConfig.addCollection("posts", (api) =>
    api.getFilteredByTag("posts").filter((p) => !p.data.draft)
  );
```

- [ ] **Step 5: Verify**

Run: `npm run build && grep -c "data-vignette" _site/index.html`
Expected: prints the number of vignettes.

Run: `npm run serve` and open the local URL. Check: masthead, one visible vignette, contents list, projects, theme toggle flips light/dark and survives reload.

- [ ] **Step 6: Commit**

```bash
git add _includes/home.njk _includes/projects.njk content/index.njk eleventy.config.js
git commit -m "feat: add homepage with rotating vignette"
```

---

### Task 10: Deploy

**Files:**
- Create: `.github/workflows/build.yml`, `CNAME`

- [ ] **Step 1: Create the CNAME file**

```bash
echo "muditsahni.com" > CNAME
```

- [ ] **Step 2: Create the workflow**

Create `.github/workflows/build.yml`:

```yaml
name: Build and deploy

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: _site

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 3: Create the repo and push**

```bash
cd ~/Documents/Projects/muditsahni.com
git add -A
git commit -m "feat: add build and deploy workflow"
gh repo create muditsahni.com --public --source=. --remote=origin --push
```

- [ ] **Step 4: Enable Pages**

In the repo on GitHub: **Settings → Pages → Source → GitHub Actions**.

Then **Settings → Pages → Custom domain** → enter `muditsahni.com` → Save.

- [ ] **Step 5: Configure DNS at the registrar**

This is the user's action — it needs registrar credentials and must not be automated here.

| Type | Name | Value |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| AAAA | `@` | `2606:50c0:8000::153` |
| AAAA | `@` | `2606:50c0:8001::153` |
| AAAA | `@` | `2606:50c0:8002::153` |
| AAAA | `@` | `2606:50c0:8003::153` |
| CNAME | `www` | `mudsahni.github.io` |

Do **not** use registrar URL forwarding — it leaves `mudsahni.github.io` in the address bar and complicates TLS.

- [ ] **Step 6: Verify propagation, then enforce HTTPS**

```bash
dig +short muditsahni.com
curl -sI https://muditsahni.com | head -1
```

Expected: the four GitHub IPs, then `HTTP/2 200`.

Once the certificate is issued (up to 24h), tick **Enforce HTTPS** in Settings → Pages.

---

### Task 11: Final verification

- [ ] **Step 1: Run the full test suite**

```bash
npm test
cd art && ../venv/bin/python -m unittest test_pipeline -v
```

Expected: all pass.

- [ ] **Step 2: Manual checks**

Against the running site:

- Both themes, via the toggle and via OS setting
- A long post at 375px width — no horizontal scroll on body text; the vignette may scroll inside its own container
- JavaScript disabled: first vignette shows, theme follows the OS, twinkling still animates
- `prefers-reduced-motion: reduce` set: stars are static
- A screen reader on the homepage announces the vignette's alt text, not punctuation

- [ ] **Step 3: Write the first real post and push**

```bash
git add content/posts/
git commit -m "post: <title>"
git push
```

Watch the Action, then load `https://muditsahni.com`.

---

## Deferred

Not in this plan, in rough priority order: **RSS feed** (~15 lines, do this first), 404 page, OpenGraph tags and a social card, sitemap, tags/categories, search, analytics.
