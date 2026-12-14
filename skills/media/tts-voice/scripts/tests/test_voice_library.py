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
                                  tag=["gravelly"], force=False)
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


if __name__ == "__main__":
    unittest.main()
