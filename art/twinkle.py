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
