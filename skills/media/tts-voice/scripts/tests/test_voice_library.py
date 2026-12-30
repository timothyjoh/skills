"""Voice library: cards from any source, flat legacy folders, resolution and import."""

import argparse
import json
import os
import shutil
import sys
import tempfile
import unittest
import wave

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import voice_library as vl  # noqa: E402


def silent_wav(path, seconds=10.0, rate=24000):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(b"\0\0" * int(seconds * rate))


def card(folder, **fields):
    with open(os.path.join(folder, "voice.json"), "w", encoding="utf-8") as f:
        json.dump(fields, f)


def filters(**kw):
    base = dict(source=None, lang=None, gender=None, tag=None, emotion=None, search=None)
    return argparse.Namespace(**{**base, **kw})


class VoiceLibrary(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.root, True)
        os.environ["VOICE_LIBRARY"] = self.root
        luna = os.path.join(self.root, "inworld", "Luna")
        silent_wav(os.path.join(luna, "neutral.wav"))
        silent_wav(os.path.join(luna, "sad.wav"), 12.0)
        card(luna, source="inworld", voice="Luna", language="en-us", gender="female",
             tags=["calm", "soft-spoken"], description="Sleep stories",
             references={"sad": {"file": "sad.wav", "seconds": 12.0, "steering": "[say sadly]"}})
        silent_wav(os.path.join(self.root, "recorded", "Grandpa", "neutral.wav"), 9.0)
        silent_wav(os.path.join(self.root, "_supercuts", "aiden.wav"))
        silent_wav(os.path.join(self.root, "_supercuts", "luna-supercut.wav"))

    def tearDown(self):
        os.environ.pop("VOICE_LIBRARY", None)

    def test_scan_finds_carded_uncarded_and_flat_voices(self):
        found = {(v["source"], v["voice"]): v for v in vl.scan()}
        self.assertEqual(sorted(found), [("_supercuts", "aiden"), ("_supercuts", "luna"),
                                         ("inworld", "Luna"), ("recorded", "Grandpa")])
        luna = found[("inworld", "Luna")]
        self.assertEqual(sorted(luna["references"]), ["neutral", "sad"])
        self.assertEqual(luna["references"]["sad"]["steering"], "[say sadly]")
        self.assertEqual(luna["references"]["neutral"]["seconds"], 10.0)  # read from the WAV
        self.assertEqual(found[("recorded", "Grandpa")]["references"]["neutral"]["seconds"], 9.0)
        self.assertTrue(found[("_supercuts", "aiden")]["flat"])

    def test_filters(self):
        pick = lambda **kw: [f"{v['source']}/{v['voice']}" for v in vl.scan() if vl.matches(v, filters(**kw))]
        self.assertEqual(pick(emotion="sad"), ["inworld/Luna"])
        self.assertEqual(pick(lang="en"), ["inworld/Luna"])
        self.assertEqual(pick(tag=["calm"], gender="female"), ["inworld/Luna"])
        self.assertEqual(pick(search="sleep"), ["inworld/Luna"])
        self.assertEqual(pick(source="recorded"), ["recorded/Grandpa"])

    def test_resolve_prefers_carded_voice_and_checks_emotion(self):
        self.assertTrue(vl.resolve("luna", "sad").endswith(os.path.join("inworld", "Luna", "sad.wav")))
        self.assertTrue(vl.resolve("Luna").endswith(os.path.join("inworld", "Luna", "neutral.wav")))
        self.assertTrue(vl.resolve("_supercuts/luna").endswith("luna-supercut.wav"))
        self.assertTrue(vl.resolve("aiden").endswith("aiden.wav"))
        with self.assertRaises(SystemExit):
            vl.resolve("Grandpa", "sad")
        with self.assertRaises(SystemExit):
            vl.resolve("Nobody")

    def test_two_carded_sources_are_ambiguous(self):
        silent_wav(os.path.join(self.root, "recorded", "Luna", "neutral.wav"))
        with self.assertRaises(SystemExit):
            vl.resolve("Luna")
        self.assertIn("recorded", vl.resolve("recorded/Luna"))

    @unittest.skipUnless(shutil.which("ffmpeg"), "needs ffmpeg")
    def test_add_converts_and_writes_the_card(self):
        src = os.path.join(self.root, "..", os.path.basename(self.root) + "-in.wav")
        silent_wav(src, 20.0, rate=48000)
        self.addCleanup(os.remove, src)
        args = argparse.Namespace(wav=src, source="recorded", voice="Grandpa", emotion="warm", trim=11.0,
                                  language="en-us", gender="male", age=None, accent=None, description=None,
                                  origin="Tim's recording, with consent", license=None, script=None,
                                  tag=["gravelly"], force=False, lang=None)
        vl.cmd_add(args)
        out = os.path.join(self.root, "recorded", "Grandpa", "warm.wav")
        with wave.open(out, "rb") as w:
            self.assertEqual((w.getnchannels(), w.getframerate()), (1, 24000))
        self.assertEqual(vl.wav_seconds(out), 11.0)
        c = vl.read_card(os.path.dirname(out))
        self.assertEqual((c["source"], c["gender"], c["tags"]), ("recorded", "male", ["gravelly"]))
        self.assertEqual(c["references"]["warm"]["seconds"], 11.0)
        with self.assertRaises(SystemExit):  # exists, no --force
            vl.cmd_add(args)

    @unittest.skipUnless(shutil.which("ffmpeg"), "needs ffmpeg")
    def test_a_recording_never_gets_another_ones_words(self):
        src = os.path.join(self.root, "..", os.path.basename(self.root) + "-s.wav")
        silent_wav(src)
        self.addCleanup(os.remove, src)
        for emotion, script in (("neutral", "One."), ("sad", "One."), ("angry", "Two."), ("warm", None)):
            vl.main(["add", src, "--source", "recorded", "--voice", "Bea", "--emotion", emotion, "--origin", "test"]
                    + (["--script", script] if script else []))
        c = vl.read_card(os.path.join(self.root, "recorded", "Bea"))
        self.assertEqual(c["script"], "One.")
        self.assertNotIn("script", c["references"]["sad"])
        self.assertEqual((c["references"]["angry"]["script"], c["references"]["warm"]["script"]), ("Two.", None))

    @unittest.skipUnless(shutil.which("ffmpeg"), "needs ffmpeg")
    def test_add_in_another_language_goes_to_its_subfolder(self):
        src = os.path.join(self.root, "..", os.path.basename(self.root) + "-ja.wav")
        silent_wav(src, 10.0)
        self.addCleanup(os.remove, src)
        args = argparse.Namespace(wav=src, source="inworld", voice="Luna", emotion="neutral", trim=None,
                                  language=None, gender=None, age=None, accent=None, description=None,
                                  origin="test", license=None, script=None, tag=None, force=False, lang="ja-JP")
        vl.cmd_add(args)
        out = os.path.join(self.root, "inworld", "Luna", "ja", "neutral.wav")
        self.assertTrue(os.path.exists(out))
        self.assertEqual(vl.read_card(os.path.dirname(out))["language"], "ja-JP")
        self.assertEqual(vl.resolve("Luna", lang="ja"), out)

    def test_language_subfolders_list_and_resolve(self):
        luna = os.path.join(self.root, "inworld", "Luna")
        silent_wav(os.path.join(luna, "ja", "neutral.wav"))
        silent_wav(os.path.join(luna, "ja", "happy.wav"))
        card(os.path.join(luna, "ja"), source="inworld", voice="Luna", language="ja-jp")
        silent_wav(os.path.join(luna, "script-1a2b3c4d", "neutral.wav"))  # custom script: not listed
        entries = [v for v in vl.scan() if v["voice"] == "Luna" and v["source"] == "inworld"]
        self.assertEqual([v["id"] for v in entries], ["inworld/Luna", "inworld/Luna/ja"])
        ja = entries[1]
        self.assertEqual((ja["lang"], ja["language"], ja["gender"]), ("ja", "ja-jp", "female"))  # gender from the voice card
        self.assertEqual(sorted(ja["references"]), ["happy", "neutral"])
        # No language: the voice folder, as before. A language: its folder, or the voice folder when it speaks it.
        self.assertTrue(vl.resolve("Luna").endswith(os.path.join("Luna", "neutral.wav")))
        self.assertTrue(vl.resolve("Luna", "happy", lang="ja").endswith(os.path.join("Luna", "ja", "happy.wav")))
        self.assertTrue(vl.resolve("inworld/Luna/ja", "happy").endswith(os.path.join("ja", "happy.wav")))
        self.assertTrue(vl.resolve("Luna", "sad", lang="en-US").endswith(os.path.join("Luna", "sad.wav")))
        with self.assertRaises(SystemExit):
            vl.resolve("Luna", "happy")  # only the Japanese folder has happy
        with self.assertRaises(SystemExit):
            vl.resolve("Luna", lang="es")
        pick = lambda **kw: [v["id"] for v in vl.scan() if vl.matches(v, filters(**kw))]
        self.assertEqual(pick(lang="ja"), ["inworld/Luna/ja"])

    def test_voice_with_only_a_language_folder(self):
        silent_wav(os.path.join(self.root, "inworld", "Hina", "ja", "neutral.wav"))
        self.assertIn("inworld/Hina/ja", [v["id"] for v in vl.scan()])
        with self.assertRaises(SystemExit):
            vl.resolve("Hina")
        self.assertTrue(vl.resolve("Hina", lang="ja").endswith(os.path.join("Hina", "ja", "neutral.wav")))


    def test_page_lists_every_row_and_mood_with_relative_paths(self):
        luna = os.path.join(self.root, "inworld", "Luna")
        silent_wav(os.path.join(luna, "ja", "happy.wav"))
        c = vl.read_card(luna)
        c["used_in"] = [{"project": "games/uno", "role": "bot <one>"}]
        card(luna, **c)
        page = vl.page_html(vl.scan(), self.root)
        self.assertIn('src="inworld/Luna/sad.wav"', page)
        self.assertIn('src="inworld/Luna/ja/happy.wav"', page)
        self.assertIn("Used in: games/uno", page)
        self.assertIn("Not used in a project yet", page)
        self.assertIn("bot &lt;one&gt;", page)  # card text is escaped
        self.assertNotIn("aiden", page)  # flat legacy files have no card or moods to show
        for mood in vl.PAGE_MOODS:
            self.assertIn(f"<th>{mood}</th>", page)
        args = argparse.Namespace(out=None)
        vl.cmd_page(args)
        self.assertTrue(os.path.exists(os.path.join(self.root, "voices.html")))
        self.assertIn("inworld/Luna", [v["id"] for v in vl.scan()])  # the page is not mistaken for a voice


if __name__ == "__main__":
    unittest.main()
