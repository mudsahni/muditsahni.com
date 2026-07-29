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
