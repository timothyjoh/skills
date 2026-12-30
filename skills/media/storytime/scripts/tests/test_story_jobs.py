import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import story_jobs


class FakeLibrary:
    """Stands in for voice_library: resolve returns a path, or exits with a message on stderr."""

    def __init__(self, refs):
        self.refs = refs

    def resolve(self, name, emotion="neutral", voices=None):
        if (name, emotion) not in self.refs:
            print(f"Error: {name} has no {emotion} reference", file=sys.stderr)
            sys.exit(5)
        return self.refs[(name, emotion)]


LIB = FakeLibrary({("inworld/Luna", "neutral"): "/lib/Luna/neutral.wav", ("inworld/Luna", "sad"): "/lib/Luna/sad.wav",
                   ("glados", "neutral"): "/lib/glados/neutral.wav"})


def plan(lines, cast, **kw):
    notes = []
    jobs = story_jobs.plan(lines, cast, "/work", LIB, None, note=notes.append, **kw)
    return jobs, notes


class Parse(unittest.TestCase):
    def test_tags_moods_comments_and_untagged_lines(self):
        text = "[RITA:Sad] Oh no.\r\n# a comment\n\n[RODDY] Hello there.\nJust narration.\n[RITA:neutral] Fine.\n[RITA]   \n"
        self.assertEqual(story_jobs.parse(text), [
            ("RITA", "sad", "Oh no."), ("RODDY", "", "Hello there."),
            ("NARRATOR", "", "Just narration."), ("RITA", "", "Fine.")])


class Plan(unittest.TestCase):
    def test_a_library_voice_gets_the_reference_for_its_mood(self):
        jobs, notes = plan([("RITA", "sad", "Oh no."), ("RITA", "", "Fine.")], {"RITA": "inworld/Luna"})
        self.assertEqual([j["ref"] for j in jobs], ["/lib/Luna/sad.wav", "/lib/Luna/neutral.wav"])
        self.assertEqual([j["out"] for j in jobs], ["/work/clip-0001.mp3", "/work/clip-0002.mp3"])
        self.assertIn("[RITA:sad → inworld/Luna]", notes[0])
        self.assertEqual([(j["speaker"], j["emotion"]) for j in jobs], [("RITA", "sad"), ("RITA", "neutral")])

    def test_a_missing_mood_falls_back_to_neutral_and_says_so(self):
        jobs, notes = plan([("RITA", "proud", "Then we go.")], {"RITA": "inworld/Luna"})
        self.assertEqual(jobs[0]["ref"], "/lib/Luna/neutral.wav")
        self.assertIn("has no proud reference; using neutral", notes[0])
        self.assertEqual(jobs[0]["emotion"], "proud")  # Drama 3 can still say it from a cue

    def test_an_uncast_character_gets_the_narrator_then_the_default_voice(self):
        jobs, _ = plan([("BOB", "", "Hi.")], {"NARRATOR": "inworld/Luna"})
        self.assertEqual(jobs[0]["ref"], "/lib/Luna/neutral.wav")
        jobs, notes = plan([("BOB", "sad", "Hi.")], {})
        self.assertNotIn("ref", jobs[0])
        self.assertIn("has no moods; ignoring :sad", notes[0])

    def test_a_wav_in_the_cast_is_the_reference_and_must_exist(self):
        with tempfile.TemporaryDirectory() as d:
            wav = os.path.join(d, "roddy.wav")
            open(wav, "wb").close()
            jobs, _ = plan([("RODDY", "", "Hello.")], {"RODDY": wav})
            self.assertEqual(jobs[0]["ref"], os.path.abspath(wav).replace("\\", "/"))
            with self.assertRaisesRegex(ValueError, r"line 1 \(RODDY\): reference not found"):
                plan([("RODDY", "", "Hello.")], {"RODDY": os.path.join(d, "gone.wav")})

    def test_a_plain_name_checks_the_flat_folder_first_unless_it_has_a_mood(self):
        with tempfile.TemporaryDirectory() as d:
            open(os.path.join(d, "glados-supercut.wav"), "wb").close()
            jobs, _ = plan([("G", "", "Hello.")], {"G": "glados"}, flat_dir=d)
            self.assertEqual(jobs[0]["ref"], os.path.join(d, "glados-supercut.wav").replace("\\", "/"))
            jobs, _ = plan([("G", "", "Hello.")], {"G": "glados"}, flat_dir=os.path.join(d, "none"))
            self.assertEqual(jobs[0]["ref"], "/lib/glados/neutral.wav")

    def test_an_unknown_voice_stops_the_plan_and_names_the_line(self):
        with self.assertRaisesRegex(ValueError, r"line 2 \(X\): nobody has no neutral reference"):
            plan([("RITA", "", "Fine."), ("X", "", "Hi.")], {"RITA": "inworld/Luna", "X": "nobody"})


if __name__ == "__main__":
    unittest.main()
