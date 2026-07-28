#!/usr/bin/env python3
"""Convert an image to text art: block-shaded, braille, or ASCII ramp.

Monospace cells are about twice as tall as they are wide, which is corrected
for in every mode. Braille packs 2x4 dots per cell, so its dots come out
square and it carries roughly 8x the detail of block mode.
"""
import sys
from PIL import Image, ImageOps, ImageEnhance

CELL_ASPECT = 0.5          # character width / height
BLOCKS = " ░▒▓█"      # (space) light, medium, dark, full
ASCII_RAMP = " .:-=+*#%@"

# (dx, dy) -> braille dot bit, base U+2800
DOTS = {(0, 0): 0x01, (0, 1): 0x02, (0, 2): 0x04, (0, 3): 0x40,
        (1, 0): 0x08, (1, 1): 0x10, (1, 2): 0x20, (1, 3): 0x80}


def center_crop(img, frac):
    w, h = img.size
    cw, ch = int(w * frac), int(h * frac)
    left, top = (w - cw) // 2, (h - ch) // 2
    return img.crop((left, top, left + cw, top + ch))


def box_crop(img, spec):
    """spec is 'x0,y0,x1,y1' as fractions of width/height."""
    w, h = img.size
    x0, y0, x1, y1 = (float(v) for v in spec.split(","))
    return img.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))


def prep(path, contrast, gamma, invert, autocrop, crop=1.0, box=None):
    img = Image.open(path).convert("L")
    if box:
        img = box_crop(img, box)
    elif crop < 1.0:
        img = center_crop(img, crop)
    if autocrop:
        # trim uniform border (these NASA frames are matted in black)
        bbox = ImageOps.invert(img).getbbox() if not invert else img.getbbox()
        if bbox:
            img = img.crop(bbox)
    if contrast != 1.0:
        img = ImageEnhance.Contrast(img).enhance(contrast)
    if gamma != 1.0:
        lut = [min(255, int(((i / 255.0) ** gamma) * 255 + 0.5)) for i in range(256)]
        img = img.point(lut)
    if invert:
        img = ImageOps.invert(img)
    return img


def ramp_art(img, cols, ramp):
    w, h = img.size
    rows = max(1, int(cols * (h / w) * CELL_ASPECT))
    img = img.resize((cols, rows), Image.LANCZOS)
    px = img.load()
    n = len(ramp) - 1
    out = []
    for y in range(rows):
        out.append("".join(ramp[round(px[x, y] / 255 * n)] for x in range(cols)))
    return "\n".join(out)


def braille_art(img, cols, threshold):
    w, h = img.size
    dot_w = cols * 2
    rows = max(1, round(dot_w * (h / w) / 4))
    dot_h = rows * 4
    img = img.resize((dot_w, dot_h), Image.LANCZOS)
    # 1-bit conversion with Floyd-Steinberg dithering
    if threshold is None:
        img = img.convert("1")
    else:
        img = img.point(lambda v: 255 if v > threshold else 0, mode="1")
    px = img.load()
    out = []
    for r in range(rows):
        line = []
        for c in range(cols):
            bits = 0
            for (dx, dy), bit in DOTS.items():
                if px[c * 2 + dx, r * 4 + dy]:
                    bits |= bit
            line.append(chr(0x2800 + bits))
        out.append("".join(line).rstrip() or "⠀")
    return "\n".join(out)


def main():
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument("image")
    p.add_argument("--mode", choices=["block", "braille", "ascii"], default="block")
    p.add_argument("--cols", type=int, default=64)
    p.add_argument("--contrast", type=float, default=1.0)
    p.add_argument("--gamma", type=float, default=1.0)
    p.add_argument("--threshold", type=int, default=None)
    p.add_argument("--invert", action="store_true")
    p.add_argument("--no-crop", action="store_true")
    p.add_argument("--crop", type=float, default=1.0,
                   help="center-crop to this fraction before converting")
    p.add_argument("--box", help="crop to x0,y0,x1,y1 as fractions of the frame")
    a = p.parse_args()

    img = prep(a.image, a.contrast, a.gamma, a.invert, not a.no_crop, a.crop, a.box)
    if a.mode == "braille":
        print(braille_art(img, a.cols, a.threshold))
    else:
        print(ramp_art(img, a.cols, BLOCKS if a.mode == "block" else ASCII_RAMP))


if __name__ == "__main__":
    main()
