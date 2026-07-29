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


if __name__ == "__main__":
    unittest.main()
