#!/usr/bin/env python3
"""Wrap star glyphs in spans with staggered animation delays.

Emits static HTML — the animation is pure CSS, so it needs no client-side
JavaScript and degrades to a still star field when scripting or motion is off.
Only background stars are wrapped; the vignette itself never animates.
"""
import html
import random
import sys

STARS = set(".˙*·'`")


def twinkle(text, seed=3, dur=(2.6, 7.0)):
    rng = random.Random(seed)
    out = []
    for ch in text:
        if ch in STARS:
            d = rng.uniform(0, 6)
            s = rng.uniform(*dur)
            out.append(
                f'<span class="tw" style="animation-delay:{d:.2f}s;'
                f'animation-duration:{s:.2f}s">{html.escape(ch)}</span>'
            )
        else:
            out.append(html.escape(ch))
    return "".join(out)


if __name__ == "__main__":
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    print(twinkle(sys.stdin.read().rstrip("\n"), seed))
