"""Text-repair tests for pdf-to-text.py. Run: python3 -m unittest discover -s <skill>/scripts/tests -p 'test_*.py'"""
import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location("pdf_to_text", pathlib.Path(__file__).parent.parent / "pdf-to-text.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


class Repairs(unittest.TestCase):
    def test_ligature_splits_rejoin(self):
        self.assertEqual(mod.fix_ligatures("the fi rst fl oor"), "the first floor")
        self.assertEqual(mod.fix_ligatures("More specifi cally, Pacifi c time"), "More specifically, Pacific time")
        self.assertEqual(mod.fix_ligatures("the ﬁ rst"), "the first")

    def test_real_word_breaks_stay(self):
        self.assertEqual(mod.fix_ligatures("leading oﬀ the hall"), "leading off the hall")
        self.assertEqual(mod.fix_ligatures("if you go off the stairs"), "if you go off the stairs")

    def test_ff_splits_join_only_when_not_real_words(self):
        no_dict = set()
        self.assertEqual(mod.join_ff("a fluff y cat, sniff ed, diff erent, an off icial", no_dict), "a fluffy cat, sniffed, different, an official")
        self.assertEqual(mod.join_ff("he ran off the stairs with the stuff ready", no_dict), "he ran off the stairs with the stuff ready")
        self.assertEqual(mod.join_ff("the off ice", {"office"}), "the office")

    def test_hyphenated_line_breaks_join(self):
        self.assertEqual(mod.join(["allot-", "ted time"]), "allotted time")
        self.assertEqual(mod.join(["More specifi -", "cally, cat"]), "More specifically, cat")


if __name__ == "__main__":
    unittest.main()
