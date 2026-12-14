"""Reference library: made once, reused, remade only when the recipe changes. No network."""

import json
import os
import sys
import tempfile
import unittest
import wave

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import inworld_tts as it  # noqa: E402


def silent_wav(path, seconds=10.0, rate=24000):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(b"\0\0" * int(seconds * rate))


def read_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f)


class FakeInworld:
    def __init__(self):
        self.calls = []
        self.languages = []

    def __call__(self, text, voice, model, delivery, out, language=None):
        self.calls.append((voice, text, model, delivery))
        self.languages.append(language)
        silent_wav(out)
        return len(text)


class ReferenceLibrary(unittest.TestCase):
    def test_library_is_the_inworld_folder_of_the_shared_root(self):
        old = os.environ.get("VOICE_LIBRARY")
        os.environ["VOICE_LIBRARY"] = os.path.join("x", "lib")
        try:
            self.assertEqual(it.library_dir(), os.path.join("x", "lib", "inworld"))
        finally:
            os.environ.pop("VOICE_LIBRARY") if old is None else os.environ.__setitem__("VOICE_LIBRARY", old)

    def setUp(self):
        self.lib = tempfile.mkdtemp()
        self.fake = FakeInworld()

    def run_refs(self, emotions, **kw):
        return it.ensure_references("Luna", emotions, lib=self.lib, make=self.fake, **kw)

    def test_dry_run_makes_nothing_and_counts_characters(self):
        res = self.run_refs(["neutral", "sad"], dry_run=True)
        self.assertEqual([r["status"] for r in res], ["to-make", "to-make"])
        self.assertEqual(self.fake.calls, [])
        self.assertFalse(os.path.exists(os.path.join(self.lib, "Luna")))
        self.assertGreater(res[1]["chars"], res[0]["chars"])  # the steering tag is billed too

    def test_made_once_then_reused(self):
        first = self.run_refs(["neutral", "sad"])
        self.assertEqual([r["status"] for r in first], ["made", "made"])
        second = self.run_refs(["sad", "neutral", "excited"])
        self.assertEqual([r["status"] for r in second], ["library", "library", "made"])
        self.assertEqual(len(self.fake.calls), 3)
        self.assertEqual(second[0]["chars"], 0)
        index = read_json(os.path.join(self.lib, "Luna", "voice.json"))
        self.assertEqual(sorted(index["references"]), ["excited", "neutral", "sad"])
        self.assertEqual(index["references"]["neutral"]["delivery"], "stable")
        self.assertEqual(index["references"]["sad"]["seconds"], 10.0)
        # The card carries catalog fields, so the shared library can search Inworld voices.
        self.assertEqual((index["source"], index["voice"]), ("inworld", "Luna"))
        self.assertTrue(index["language"].startswith("en"))
        self.assertIn("tags", index)

    def test_neutral_has_no_steering_and_others_lead_with_it(self):
        self.run_refs(["neutral", "sad"])
        (_, neutral, _, d1), (_, sad, _, d2) = self.fake.calls
        self.assertEqual(neutral, it.REFERENCE_SCRIPT)
        self.assertTrue(sad.startswith(it.STEERING["sad"]))
        self.assertEqual((d1, d2), ("stable", "balanced"))

    def test_changed_steering_remakes(self):
        self.run_refs(["warm"])
        path = os.path.join(self.lib, "Luna", "voice.json")
        index = read_json(path)
        index["references"]["warm"]["steering"] = "[say warmly, with gentle affection]"
        write_json(path, index)
        self.assertEqual(self.run_refs(["warm"], dry_run=True)[0]["status"], "stale")
        self.assertEqual(self.run_refs(["warm"])[0]["status"], "remade")

    def test_other_model_remakes_and_force_remakes(self):
        self.run_refs(["neutral"])
        self.assertEqual(self.run_refs(["neutral"], model="inworld-tts-2-flash")[0]["status"], "remade")
        self.assertEqual(self.run_refs(["neutral"], model="inworld-tts-2-flash", force=True)[0]["status"], "remade")

    def test_hand_placed_file_is_trusted(self):
        os.makedirs(os.path.join(self.lib, "Luna"))
        silent_wav(os.path.join(self.lib, "Luna", "sad.wav"), seconds=9.0)
        res = self.run_refs(["sad"])
        self.assertEqual((res[0]["status"], res[0]["seconds"]), ("library", 9.0))
        self.assertEqual(self.fake.calls, [])

    def test_custom_script_gets_its_own_folder(self):
        self.run_refs(["neutral"])
        res = self.run_refs(["neutral"], script="A different line to read.")
        self.assertEqual(res[0]["status"], "made")
        self.assertIn("script-", res[0]["path"])
        self.assertTrue(os.path.exists(os.path.join(self.lib, "Luna", "neutral.wav")))

    def test_other_language_gets_its_folder_script_and_language(self):
        self.run_refs(["neutral"])
        res = self.run_refs(["neutral", "happy"], language="ja-JP")
        self.assertEqual([r["status"] for r in res], ["made", "made"])
        self.assertEqual(res[0]["path"], os.path.join(self.lib, "Luna", "ja", "neutral.wav"))
        self.assertEqual(self.fake.calls[1][1], it.REFERENCE_SCRIPTS["ja"])
        self.assertTrue(self.fake.calls[2][1].startswith(it.STEERING["happy"]))
        self.assertEqual(self.fake.languages, [None, "ja-JP", "ja-JP"])  # English keeps auto-detect
        card = read_json(os.path.join(self.lib, "Luna", "ja", "voice.json"))
        self.assertEqual((card["language"], card["script"]), ("ja", it.REFERENCE_SCRIPTS["ja"]))
        self.assertEqual(self.run_refs(["happy"], language="ja")[0]["status"], "library")

    def test_language_without_a_script_needs_one_then_keeps_it(self):
        with self.assertRaises(SystemExit):
            self.run_refs(["neutral"], language="sv")
        self.assertEqual(self.fake.calls, [])
        res = self.run_refs(["neutral"], language="sv", script="Ta med den gula mappen, tack.")
        self.assertEqual(res[0]["path"], os.path.join(self.lib, "Luna", "sv", "neutral.wav"))
        self.assertEqual(self.run_refs(["neutral"], language="sv")[0]["status"], "library")
        other = self.run_refs(["neutral"], language="sv", script="Något annat.")
        self.assertIn(os.path.join("sv", "script-"), other[0]["path"])

    def test_card_language_is_what_the_references_speak(self):
        cache = {"voices": [{"voiceId": "Hina", "langCode": "JA_JP", "gender": "female", "ageGroup": "young",
                             "tags": ["formal"], "description": "A young Japanese voice."}]}
        real = it.load_cache
        it.load_cache = lambda: cache
        try:
            self.assertEqual((it.catalog_card("Hina")["language"], it.catalog_card("Hina")["native_language"]),
                             ("en", "ja-jp"))
            self.assertEqual((it.catalog_card("Hina", "ja")["language"], it.catalog_card("Hina", "ja")["native_language"]),
                             ("ja-jp", None))
        finally:
            it.load_cache = real

    def test_catalog_groups_locales_and_shows_library_moods(self):
        self.run_refs(["neutral", "sad"])
        self.run_refs(["happy"], language="ja")
        data = {"fetchedAt": "2026-12-14T00:00:00Z", "voices": [
            {"voiceId": "Luna", "langCode": "EN_US", "gender": "female", "ageGroup": "middle_aged",
             "tags": ["calm"], "categories": ["companions"], "description": 'Calm, "soft" voice.'},
            {"voiceId": "Imogen", "langCode": "EN_GB", "gender": "female", "ageGroup": "",
             "tags": ["refined"], "categories": [], "description": "Refined."},
            {"voiceId": "Hina", "langCode": "JA_JP", "gender": "female", "ageGroup": "young",
             "tags": ["formal"], "categories": [], "description": "Formal."},
            {"voiceId": "Ayse", "langCode": "TR_TR", "gender": "female", "ageGroup": "young",
             "tags": [], "categories": [], "description": "Turkish."}]}
        text, total, locales = it.catalog_yaml(data, lib=self.lib)
        self.assertEqual((total, locales), (3, 3))
        self.assertLess(text.index("  en-us:"), text.index("  en-gb:"))
        self.assertLess(text.index("  en-gb:"), text.index("  ja-jp:"))
        self.assertIn("Left out (other languages): TR_TR (1)", text)
        self.assertIn('description: "Calm, \\"soft\\" voice."', text)  # quotes stay valid YAML
        self.assertIn("          en: [neutral, sad]", text)
        self.assertIn("          ja: [happy]", text)
        self.assertIn('note: "Tim prefers not to use her', text)
        self.assertIn('age: "unknown"', text)
        only_ja, total, _ = it.catalog_yaml(data, ["ja"], lib=self.lib)
        self.assertEqual(total, 1)
        self.assertNotIn("en-us:", only_ja)

    def test_unknown_emotion_stops_before_any_call(self):
        with self.assertRaises(SystemExit):
            self.run_refs(["neutral", "grumpy"])
        self.assertEqual(self.fake.calls, [])


if __name__ == "__main__":
    unittest.main()
