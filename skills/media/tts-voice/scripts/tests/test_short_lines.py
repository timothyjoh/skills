"""Short lines: when a carrier is used and where its render is cut."""

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import short_lines as sl  # noqa: E402


def level(pattern):
    """dB frames from a string: '#' is a speech frame (0 dB), '.' a silent one (-60 dB)."""
    return [0.0 if c == "#" else -60.0 for c in pattern]


class WhenTest(unittest.TestCase):
    def test_auto_carries_up_to_four_words(self):
        self.assertTrue(sl.use_carrier("Wait."))
        self.assertTrue(sl.use_carrier("Don't."))
        self.assertTrue(sl.use_carrier("Open the damn door!"))
        self.assertFalse(sl.use_carrier("We have to go right now."))
        self.assertFalse(sl.use_carrier("..."))

    def test_modes_override(self):
        self.assertTrue(sl.use_carrier("We should leave before it gets dark.", "carrier"))
        self.assertFalse(sl.use_carrier("No!", "raw"))

    def test_carried_text(self):
        self.assertEqual(sl.carried(" No! "), "There was only one thing left to say. No!")


class CutTest(unittest.TestCase):
    def test_cuts_at_the_pause_before_the_phrase(self):
        db = level("." * 10 + "#" * 200 + "." * 30 + "#" * 40 + "." * 20)
        start, end = sl.cut_frames(db)
        self.assertEqual(start, 240 - sl.EDGE)
        self.assertEqual(end, 280 + sl.EDGE)

    def test_a_comma_pause_inside_the_phrase_is_not_the_cut(self):
        # carrier, pause, "Hey", comma pause, "you"
        db = level("." * 10 + "#" * 200 + "." * 30 + "#" * 25 + "." * 15 + "#" * 25 + "." * 20)
        start, _ = sl.cut_frames(db)
        self.assertEqual(start, 240 - sl.EDGE)

    def test_a_held_beat_shorter_than_the_full_stop_is_not_the_cut(self):
        # carrier, long pause, a slow angry "Not", shorter pause, "again"
        db = level("." * 10 + "#" * 200 + "." * 46 + "#" * 40 + "." * 21 + "#" * 60 + "." * 20)
        start, _ = sl.cut_frames(db)
        self.assertEqual(start, 256 - sl.EDGE)

    def test_a_short_dip_is_not_a_pause(self):
        db = level("#" * 200 + "." * 5 + "#" * 40)
        self.assertIsNone(sl.cut_frames(db))

    def test_silence_has_no_cut(self):
        self.assertIsNone(sl.cut_frames(level("." * 50)))

    def test_frame_db_is_relative_to_the_loudest_frame(self):
        db = sl.frame_db([0.5] * 240 + [0.005] * 240)
        self.assertAlmostEqual(db[0], 0.0, places=3)
        self.assertAlmostEqual(db[1], -40.0, places=1)


if __name__ == "__main__":
    unittest.main()
