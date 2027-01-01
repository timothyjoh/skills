import json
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


def setUpModule():
    """The made-up references of LIB have made-up contents."""
    real = story_jobs.contents
    story_jobs.contents = lambda path: f"contents of {path}" if path.startswith("/lib/") else real(path)
    unittest.addModuleCleanup(setattr, story_jobs, "contents", real)


def plan(lines, cast, workdir="/work", **kw):
    notes = []
    lines = [story_jobs.Line(n, *x) for n, x in enumerate(lines, 1)]
    jobs = story_jobs.plan(lines, cast, workdir, LIB, None, note=notes.append, **kw)
    return jobs, notes


class Parse(unittest.TestCase):
    def test_tags_moods_comments_and_untagged_lines(self):
        text = "[RITA:Sad] Oh no.\r\n# a comment\n\n[RODDY] Hello there.\nJust narration.\n[RITA:neutral] Fine.\n[RITA]   \n"
        self.assertEqual([tuple(x) for x in story_jobs.parse(text)], [
            (1, "RITA", "sad", "Oh no.", ""), (4, "RODDY", "", "Hello there.", ""),
            (5, "NARRATOR", "", "Just narration.", ""), (6, "RITA", "", "Fine.", "")])

    def test_only_a_new_line_ends_a_line(self):
        self.assertEqual([x.n for x in story_jobs.parse("[RITA] One\u2028more.\r\n[RITA] Two.\r\n")], [1, 2])

    def test_a_review_ok_comment_belongs_to_the_next_spoken_line_only(self):
        lines = story_jobs.parse("# review-ok: a stranger\n\n[tomas] Hello?\n[RITA] Who is it?\n# review-ok:\n[RITA] Well?")
        self.assertEqual([(x.who, x.ok) for x in lines], [("TOMAS", "a stranger"), ("RITA", ""), ("RITA", "")])


class Plan(unittest.TestCase):
    def test_a_library_voice_gets_the_reference_for_its_mood(self):
        jobs, notes = plan([("RITA", "sad", "Oh no."), ("RITA", "", "Fine.")], {"RITA": "inworld/Luna"})
        self.assertEqual([j["ref"] for j in jobs], ["/lib/Luna/sad.wav", "/lib/Luna/neutral.wav"])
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


class ClipNames(unittest.TestCase):
    RITA = {"RITA": "inworld/Luna"}

    def names(self, *lines, cast=None, **kw):
        return [j["out"] for j in plan(lines, cast or self.RITA, **kw)[0]]

    def test_a_line_keeps_its_clip_when_others_come_and_go(self):
        a, b = ("RITA", "", "One."), ("RITA", "", "Two.")
        self.assertEqual(self.names(a, b), self.names(a, ("RITA", "", "New."), b)[::2])
        self.assertRegex(self.names(a)[0], r"^/work/clip-[0-9a-f]{12}\.mp3$")

    def test_words_voice_mood_and_engine_each_change_the_clip(self):
        cast = {"RITA": "inworld/Luna", "G": "glados"}
        made = self.names(("RITA", "", "One."), ("RITA", "", "Won."), ("G", "", "One."), ("RITA", "sad", "One."), ("RITA", "proud", "One."), cast=cast)
        made += self.names(("RITA", "", "One."), engine="drama3") + self.names(("RITA", "", "One."), engine="chatterbox")
        self.assertEqual(len(set(made)), 7)

    def test_a_replaced_recording_changes_the_clip(self):
        with tempfile.TemporaryDirectory() as d:
            made = []
            for name, sound in (("a.wav", b"one"), ("b.wav", b"two"), ("c.wav", b"one")):
                with open(os.path.join(d, name), "wb") as f:
                    f.write(sound)
                made += self.names(("R", "", "Hi."), cast={"R": os.path.join(d, name)})
            self.assertEqual((made[0] == made[1], made[0] == made[2]), (False, True))

    def test_the_same_line_twice_gets_two_takes(self):
        made = self.names(("RITA", "", "No."), ("RITA", "", "No."))
        self.assertEqual(made[1], made[0].replace(".mp3", "-2.mp3"))

    def test_redo_drops_only_the_named_lines_and_refuses_a_line_that_is_not_spoken(self):
        with tempfile.TemporaryDirectory() as d:
            lines = [story_jobs.Line(3, "RITA", "", "One."), story_jobs.Line(9, "RITA", "", "Two.")]
            jobs = story_jobs.plan(lines, self.RITA, d, LIB)
            def make():
                for j in jobs:
                    open(j["out"], "wb").close()
            there = lambda: [os.path.exists(j["out"]) for j in jobs]
            make()
            with self.assertRaisesRegex(ValueError, "line 4 of the script is not a spoken line"):
                story_jobs.redo(lines, jobs, "9,4")
            self.assertEqual(there(), [True, True])
            story_jobs.redo(lines, jobs, "9")
            self.assertEqual(there(), [True, False])
            story_jobs.redo(lines, jobs, "all")
            self.assertEqual(there(), [False, False])

    def test_finish_keeps_what_the_story_uses_and_names_a_character_with_two_engines(self):
        with tempfile.TemporaryDirectory() as d:
            a, b, old = ("clip-%s.mp3" % (c * 12) for c in "abc")
            for name in (a, b, old, "pause.mp3", "mine.mp3"):
                open(os.path.join(d, name), "wb").close()
            def write(name, text):
                with open(os.path.join(d, name), "w", encoding="utf-8") as f:
                    f.write(text)
            write("clips.json", json.dumps([{"clip": a, "line": 1, "who": "RITA", "cloned": True}, {"clip": b, "line": 4, "who": "RITA", "cloned": True}]))
            write("batch.out", json.dumps({"out": f"C:\\x\\{a}", "status": "done", "engine": "drama3"}) + "\nnoise\n")
            notes = []
            story_jobs.finish(d, notes.append)
            self.assertEqual((notes, sorted(x for x in os.listdir(d) if x.endswith(".mp3"))), ([], sorted([a, b, "mine.mp3", "pause.mp3"])))
            # The next run renders only b, with the other engine: the first run is remembered.
            write("batch.out", json.dumps({"out": f"{d}/{b}", "status": "done", "engine": "chatterbox"}))
            story_jobs.finish(d, notes.append)
            self.assertIn("two engines voice RITA", notes[0])


if __name__ == "__main__":
    unittest.main()
