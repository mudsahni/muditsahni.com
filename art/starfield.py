#!/usr/bin/env python3
"""Composite a text-art vignette into a sparse ASCII starfield.

Star density falls off near occupied cells so the field never crowds the
subject, and a margin is padded around the art to give it room.
"""
import random
import sys

STARS = ".˙*·'`"
WEIGHTS = [40, 22, 6, 14, 10, 8]


def composite(art_lines, pad_x=6, pad_y=2, density=0.055, clearance=3, seed=7):
    rng = random.Random(seed)
    w = max(len(l) for l in art_lines)
    grid = [list(l.ljust(w)) for l in art_lines]

    # pad a margin around the art
    grid = [[" "] * (w + pad_x * 2) for _ in range(pad_y)] + \
           [[" "] * pad_x + row + [" "] * pad_x for row in grid] + \
           [[" "] * (w + pad_x * 2) for _ in range(pad_y)]
    H, W = len(grid), len(grid[0])

    def near_art(y, x):
        for dy in range(-clearance, clearance + 1):
            for dx in range(-clearance * 2, clearance * 2 + 1):
                ny, nx = y + dy, x + dx
                if 0 <= ny < H and 0 <= nx < W and grid[ny][nx] not in " ":
                    return True
        return False

    occupied = [[c != " " for c in row] for row in grid]
    for y in range(H):
        for x in range(W):
            if occupied[y][x] or rng.random() > density:
                continue
            if near_art(y, x):
                continue
            grid[y][x] = rng.choices(STARS, weights=WEIGHTS)[0]
    return "\n".join("".join(r).rstrip() for r in grid)


if __name__ == "__main__":
    lines = sys.stdin.read().split("\n")
    while lines and not lines[-1].strip():
        lines.pop()
    print(composite(lines))
