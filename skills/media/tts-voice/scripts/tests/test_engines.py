"""Engine choice and fallback, with fake engines: no model, no network, any platform."""

import contextlib
import io
import json
import os
import stat
import subprocess
import sys
import tempfile
import unittest
import wave
from unittest import mock

SCRIPTS = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, SCRIPTS)
import engines  # noqa: E402

# Stands in for the Drama 3 environment's Python: says each job unless its text asks for trouble.
FAKE_DRAMA = """#!{python}
import json, os, sys
if sys.argv[1] == "-c":
    print("True"); sys.exit()
open(os.environ["CALLS"], "a").write("drama3 start\\n")
if os.environ.get("DRAMA_LOAD_FAILS"):
    print("load-failed: RuntimeError: out of memory", file=sys.stderr); sys.exit(3)
failed = 0
for line in open(sys.argv[sys.argv.index("--jobs") + 1]):
    j = json.loads(line)
    open(os.environ["CALLS"], "a").write("drama3 " + json.dumps(j) + "\\n")
    if "DIE" in j["say"]:
        sys.exit(9)
    r = {{"out": j["out"], "engine": "drama3"}}
    if "BAD" in j["say"]:
        failed = 1; r.update(status="error", error="RuntimeError: the clip is silent")
    else:
        open(j["out"], "w").write("drama3"); r.update(status="done")
    print(json.dumps(r), flush=True)
open(os.environ["CALLS"], "a").write("drama3 end\\n")
sys.exit(failed)
"""

FAKE_CHATTERBOX = """#!{python}
import json, os, sys
open(os.environ["CALLS"], "a").write("chatterbox start\\n")
for line in open(sys.argv[sys.argv.index("--jobs") + 1]):
    j = json.loads(line)
    open(os.environ["CALLS"], "a").write("chatterbox " + json.dumps(j) + "\\n")
    open(j["out"], "w").write("chatterbox")
    print(json.dumps({{"out": j["out"], "status": "done", "engine": "chatterbox"}}))
"""

# python3 as tts-voice.sh finds it: runs engines.py as if on a Mac that can hold the model.
FAKE_PYTHON3 = """#!{python}
import os, sys
if len(sys.argv) > 1 and sys.argv[1].endswith("engines.py"):
    sys.path.insert(0, os.path.dirname(sys.argv[1]))
    import engines
    engines.platform.system = lambda: os.environ.get("FAKE_SYSTEM", "Darwin")
    engines.platform.machine = lambda: "arm64"
    engines.memory_gb = lambda: (64, float(os.environ.get("FAKE_FREE_GB", "50")))
    sys.exit(engines.main(sys.argv[2:]))
os.execv("{python}", ["{python}"] + sys.argv[1:])
"""


def executable(path, text):
    with open(path, "w") as f:
        f.write(text.format(python=sys.executable))
    os.chmod(path, os.stat(path).st_mode | stat.S_IXUSR)


@unittest.skipIf(os.name == "nt", "the fakes need shebang scripts")
class Bench(unittest.TestCase):
    """A machine with both engines faked, a model folder and a two-voice library."""

    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.dir = os.path.realpath(t.name)
        for d in ("bin", "model", "lib/test/Ann", "lib/test/Bob"):
            os.makedirs(self.path(d))
        executable(self.path("drama"), FAKE_DRAMA)
        executable(self.path("chatter"), FAKE_CHATTERBOX)
        executable(self.path("bin/python3"), FAKE_PYTHON3)
        for n in ("config.json", "tokenizer.json", "codec.safetensors", "model-00001.safetensors"):
            self.touch("model/" + n)
        for v in ("Ann", "Bob"):
            for e in ("neutral", "sad"):
                self.touch(f"lib/test/{v}/{e}.wav")
            with open(self.path(f"lib/test/{v}/voice.json"), "w") as f:
                json.dump({"script": f"{v} reads this.", "references": {}}, f)
        self.env = {**os.environ, "PATH": self.path("bin") + os.pathsep + os.environ["PATH"], "CALLS": self.path("calls"),
                    "DRAMA3_PYTHON": self.path("drama"), "DRAMA3_MODEL": self.path("model"),
                    "CHATTERBOX_PYTHON": self.path("chatter"), "CHATTERBOX_REPO": self.path("none"),
                    "VOICE_LIBRARY": self.path("lib"), "TTS_VOICE_CACHE": self.path("cache"),
                    "TTS_VOICE_WHISPER": self.path("no-whisper"), "CHATTERBOX_VOICES_DIR": self.path("flat")}
        for k in ("TTS_VOICE_ENGINE", "CHATTERBOX_DEVICE", "CHATTERBOX_CUDA_PYTHON", "DRAMA3_MIN_FREE_GB"):
            self.env.pop(k, None)

    def path(self, *p):
        return os.path.join(self.dir, *p)

    def touch(self, name):
        open(self.path(name), "w").close()
        return self.path(name)

    def tts(self, *args, **env):
        return subprocess.run(["bash", os.path.join(SCRIPTS, "tts-voice.sh"), *args], env={**self.env, **env},
                              capture_output=True, text=True)

    def batch(self, jobs, *args, **env):
        """Run a batch. jobs: (name, ref or None, extra). Returns (process, {name: result line})."""
        with open(self.path("jobs.jsonl"), "w") as f:
            for name, ref, extra in jobs:
                j = {"text": f"Line {name}.", "out": self.path(name + ".wav"), **extra}
                if ref:
                    j["ref"] = self.path("lib/test", ref)
                f.write(json.dumps(j) + "\n")
        r = self.tts("--batch", self.path("jobs.jsonl"), *args, **env)
        lines = [json.loads(x) for x in r.stdout.splitlines()]
        return r, {os.path.basename(x["out"])[:-4]: x for x in lines}

    def calls(self, engine=None):
        if not os.path.exists(self.path("calls")):
            return []
        with open(self.path("calls")) as f:
            lines = f.read().splitlines()
        if engine is None:
            return lines
        return [json.loads(x.split(" ", 1)[1]) for x in lines if x.startswith(engine + " {")]

    # Selection

    def test_auto_uses_drama3_for_references_and_chatterbox_for_the_built_in_voice(self):
        r, got = self.batch([("a", "Ann/neutral.wav", {}), ("b", None, {})])
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual((got["a"]["engine"], got["b"]["engine"]), ("drama3", "chatterbox"))

    def test_drama3_has_ended_before_chatterbox_starts(self):
        self.batch([("a", "Ann/neutral.wav", {}), ("b", None, {}), ("BAD", "Bob/neutral.wav", {})])
        calls = self.calls()
        self.assertLess(calls.index("drama3 end"), calls.index("chatterbox start"))
        self.assertEqual(calls.count("chatterbox start"), 1)

    def test_a_machine_default_and_a_flag_that_beats_it(self):
        _, got = self.batch([("a", "Ann/neutral.wav", {})], TTS_VOICE_ENGINE="chatterbox")
        self.assertEqual(got["a"]["engine"], "chatterbox")
        _, got = self.batch([("b", "Ann/neutral.wav", {})], "--engine", "drama3", TTS_VOICE_ENGINE="chatterbox")
        self.assertEqual(got["b"]["engine"], "drama3")
        _, got = self.batch([("c", None, {})], TTS_VOICE_ENGINE="drama3")
        self.assertEqual(got["c"]["engine"], "chatterbox", "the built-in voice is Chatterbox's")

    def test_chatterbox_named_outright_never_starts_drama3(self):
        r, got = self.batch([("a", "Ann/neutral.wav", {"engine": "drama3"})], "--engine", "chatterbox", TTS_VOICE_ENGINE="drama3")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(got["a"]["engine"], "chatterbox")
        self.assertEqual(self.calls("drama3"), [])

    def test_a_job_can_name_its_engine(self):
        _, got = self.batch([("a", "Ann/neutral.wav", {"engine": "chatterbox"}), ("b", "Bob/neutral.wav", {})])
        self.assertEqual((got["a"]["engine"], got["b"]["engine"]), ("chatterbox", "drama3"))

    def test_finished_jobs_are_skipped_unless_forced(self):
        self.touch("a.wav")
        _, got = self.batch([("a", "Ann/neutral.wav", {})])
        self.assertEqual(got["a"]["status"], "skipped")
        self.assertEqual(self.calls(), [])
        _, got = self.batch([("a", "Ann/neutral.wav", {})], "--force")
        self.assertEqual(got["a"]["status"], "done")

    # One call, not a batch

    def test_single_line_passes_mood_and_transcript_and_notes_unused_settings(self):
        r = self.tts("No more.", "--voice", "test/Ann", "--emotion", "sad", "--cfg", "0.3", "--format", "wav", "-o", self.path("x.wav"))
        self.assertEqual((r.returncode, r.stdout.strip()), (0, self.path("x.wav")), r.stderr)
        self.assertIn("no use for --cfg", r.stderr)
        job = self.calls("drama3")[0]
        self.assertEqual((job["say"], job["ref_text"]), ("No more.", "Ann reads this."))
        self.assertEqual(job["ref"], self.path("lib/test/Ann/sad.wav"))

    def test_the_default_voice_stays_on_chatterbox(self):
        r = self.tts("Hello.", "--format", "wav", "-o", self.path("x.wav"))
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(self.calls("drama3"), [])
        r = self.tts("Hello.", "--engine", "drama3", "--format", "wav", "-o", self.path("y.wav"))
        self.assertEqual(r.returncode, 2)
        self.assertIn("no built-in voice", r.stderr)

    # Every reason auto uses Chatterbox instead

    def assert_falls_back(self, reason, *args, jobs=None, **env):
        r, got = self.batch(jobs or [("a", "Ann/neutral.wav", {})], *args, **env)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual({x["engine"] for x in got.values()}, {"chatterbox"})
        self.assertRegex(r.stderr, reason)

    def test_not_apple_silicon(self):
        self.assert_falls_back("needs an Apple Silicon Mac", FAKE_SYSTEM="Linux")
        self.assertEqual(self.tts("--which-engine", FAKE_SYSTEM="Windows").stdout, "chatterbox\tDrama 3 needs an Apple Silicon Mac\n")

    def test_no_environment(self):
        self.assert_falls_back("no Drama 3 environment at", DRAMA3_PYTHON=self.path("gone"))

    def test_model_not_downloaded(self):
        self.assert_falls_back("22 GB\\) is not downloaded", DRAMA3_MODEL="someone/else", HF_HUB_CACHE=self.path("hub"))
        os.unlink(self.path("model/codec.safetensors"))
        self.assertIn("not downloaded", self.tts("--which-engine").stdout)

    def test_not_enough_memory(self):
        self.assert_falls_back("30 GB of free memory and 12 GB is free", FAKE_FREE_GB="12")
        self.assertEqual(self.calls("drama3"), [])

    def test_a_device_drama3_cannot_use(self):
        self.assert_falls_back("--cpu was asked for", "--cpu")

    def test_the_model_cannot_load(self):
        self.assert_falls_back("could not load \\(RuntimeError: out of memory\\)", DRAMA_LOAD_FAILS="1")

    def test_no_transcript_keeps_the_whole_character_on_chatterbox(self):
        self.touch("lib/test/loose.wav")
        r, got = self.batch([("a", "Ann/neutral.wav", {"speaker": "ANN"}), ("b", "loose.wav", {"speaker": "ANN"}),
                             ("c", "Bob/neutral.wav", {"speaker": "BOB"})])
        self.assertEqual([got[k]["engine"] for k in "abc"], ["chatterbox", "chatterbox", "drama3"])
        self.assertIn("every line of ANN", r.stderr)

    def test_a_failed_clip_goes_to_chatterbox_without_its_cue_and_the_mix_is_reported(self):
        r, got = self.batch([("a", "Ann/neutral.wav", {}), ("b", "Ann/neutral.wav", {"text": "[sighs] BAD day."})])
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual((got["a"]["engine"], got["b"]["engine"]), ("drama3", "chatterbox"))
        self.assertEqual(self.calls("chatterbox")[0]["text"], "BAD day.")
        self.assertIn("the clip is silent", r.stderr)
        self.assertIn("two engines voice Ann", r.stderr)

    def test_a_process_that_dies_is_started_once_more(self):
        r, got = self.batch([("a", "Ann/neutral.wav", {}), ("DIE", "Bob/neutral.wav", {}), ("c", "Bob/neutral.wav", {})])
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual([got[k]["engine"] for k in ("a", "DIE", "c")], ["drama3", "chatterbox", "chatterbox"])
        self.assertEqual(self.calls().count("drama3 start"), 2)
        self.assertNotIn("two engines", r.stderr)

    # Named outright: no fallback

    def test_drama3_named_outright_never_falls_back(self):
        r, got = self.batch([("a", "Ann/neutral.wav", {})], "--engine", "drama3", FAKE_SYSTEM="Linux")
        self.assertEqual((r.returncode, got), (3, {}))
        self.assertIn("Drama 3 was asked for and cannot run", r.stderr)
        r, got = self.batch([("BAD", "Ann/neutral.wav", {}), ("a", "Ann/neutral.wav", {})], "--engine", "drama3")
        self.assertNotEqual(r.returncode, 0)
        self.assertEqual((got["BAD"]["status"], got["BAD"]["engine"], got["a"]["status"]), ("error", "drama3", "done"))
        r, got = self.batch([("b", "Ann/neutral.wav", {})], "--engine", "drama3", DRAMA_LOAD_FAILS="1")
        self.assertEqual((got["b"]["status"], got["b"]["engine"]), ("error", "drama3"))
        self.assertEqual(self.calls("chatterbox"), [])

    def test_bad_input_stops_before_any_model(self):
        r, _ = self.batch([("a", "Ann/gone.wav", {})])
        self.assertEqual(r.returncode, 2)
        self.assertIn("ref not found", r.stderr)
        self.assertEqual(self.calls(), [])


class Moods(unittest.TestCase):
    def test_which_reference_and_cue_each_mood_gets(self):
        with tempfile.TemporaryDirectory() as d:
            p = lambda n: os.path.join(d, n + ".wav")
            open(p("neutral"), "w").close()
            say = lambda ref, **job: engines.delivery({"text": "Go.", "ref": p(ref), **job})
            self.assertEqual(say("sad", emotion="sad"), (p("sad"), "Go."))
            self.assertEqual(say("angry", emotion="angry"), (p("neutral"), "[angry] Go."))
            self.assertEqual(say("neutral", emotion="neutral"), (p("neutral"), "Go."))
            self.assertEqual(say("neutral", emotion="sad"), (p("neutral"), "[sad] Go."), "no sad reference: a cue")
            self.assertEqual(say("angry", emotion="angry", text="[sighs] Go."), (p("angry"), "[sighs] Go."))
            self.assertEqual(say("angry", emotion="angry", cue=""), (p("angry"), "Go."))
            self.assertEqual(say("sad", emotion="sad", cue="bitter"), (p("sad"), "[bitter] Go."))
            os.unlink(p("neutral"))
            self.assertEqual(say("angry", emotion="angry"), (p("angry"), "Go."), "nothing neutral to clone")

    def test_chatterbox_gets_text_without_cues(self):
        self.assertEqual(engines.for_chatterbox({"text": "[sad] Go. [sighs] Now."})["text"], "Go. Now.")
        self.assertEqual(engines.for_chatterbox({"text": "See note [1]."})["text"], "See note [1].")


class Transcripts(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.dir = t.name
        env = mock.patch.dict(os.environ, {"TTS_VOICE_CACHE": self.p("cache"), "VOICE_LIBRARY": self.p("lib"),
                                           "TTS_VOICE_WHISPER": self.p("whisper"), "TTS_VOICE_WHISPER_MODEL": self.p("whisper")})
        env.start()
        self.addCleanup(env.stop)

    def p(self, *a):
        return os.path.join(self.dir, *a)

    def write(self, name, data):
        os.makedirs(os.path.dirname(self.p(name)), exist_ok=True)
        with open(self.p(name), "w") as f:
            f.write(data if isinstance(data, str) else json.dumps(data))
        return self.p(name)

    def test_the_jobs_own_text_wins_then_the_card(self):
        ref = self.write("lib/inworld/Ann/sad.wav", "x")
        self.write("lib/inworld/Ann/voice.json", {"script": "Shared words."})
        self.assertEqual(engines.reference({"text": "Go.", "ref": ref, "ref_text": "Mine."}), (ref, "Mine."))
        self.assertEqual(engines.reference({"text": "Go.", "ref": ref}), (ref, "Shared words."))
        self.write("lib/inworld/Ann/voice.json", {"script": "Shared words.", "references": {"sad": {"script": "Sad words."}}})
        self.assertEqual(engines.reference({"text": "Go.", "ref": ref}), (ref, "Sad words."))

    def test_a_story_kit_new_custom_and_old(self):
        ref = self.write("story/voices/ann/sad.wav", "x")
        kit = lambda **k: self.write("story/voices/ann/voice-kit.json", {
            "engine": "inworld", "voice": "Ann", "script": "default", "references": {"sad": {"file": "sad.wav"}}, **k})
        kit(references={"sad": {"file": "sad.wav", "transcript": "Kept words."}})
        self.assertEqual(engines.reference({"text": "Go.", "ref": ref})[1], "Kept words.")
        kit(script="Custom words.")
        self.assertEqual(engines.reference({"text": "Go.", "ref": ref})[1], "Custom words.")
        kit()
        self.write("lib/inworld/Ann/voice.json", {"script": "Library words."})
        self.assertEqual(engines.reference({"text": "Go.", "ref": ref})[1], "Library words.")

    def test_a_loose_recording_needs_whisper_and_a_kept_transcript_is_used(self):
        ref = self.write("loose.wav", "x")
        with self.assertRaisesRegex(LookupError, "pass --ref-text"):
            engines.reference({"text": "Go.", "ref": ref})
        import hashlib
        self.write(f"cache/references/{hashlib.sha1(b'x').hexdigest()[:16]}.txt", "Heard words.\n")
        self.assertEqual(engines.reference({"text": "Go.", "ref": ref}), (ref, "Heard words."))

    def test_a_long_recording_is_cut_at_its_last_clear_pause(self):
        rate = 1000
        speech = [1.0, -1.0] * 5000  # 10 s
        x = speech + [0.0] * 500 + speech[:4000]
        self.assertEqual(engines.pause_before_end(x, rate), 10250)
        self.assertIsNone(engines.pause_before_end(speech, rate))


# mlx-audio stands in: 44.1 kHz audio, a quiet lead and tail, and trouble when the text asks.
FAKE_MLX = {
    "mlx/__init__.py": "",
    "mlx/core.py": "class random:\n    seed = staticmethod(lambda n: print('seed', n, file=__import__('sys').stderr))\n"
                   "clear_cache = lambda: None\nset_cache_limit = lambda n: None\n",
    "numpy.py": "float32 = None\narray = lambda x, dtype=None: List(x)\nclass List(list):\n    tolist = lambda self: list(self)\n",
    "mlx_audio/__init__.py": "", "mlx_audio/tts/__init__.py": "",
    "mlx_audio/utils.py": "import numpy\nresample_audio = lambda x, a, b: numpy.List(x[int(i * a / b)] for i in range(int(len(x) * b / a)))\n",
    "mlx_audio/tts/utils.py": '''
import math, numpy
class Clip:
    def __init__(self, x): self.audio = numpy.List(x)
class Model:
    sample_rate = 44100
    tries = 0
    def generate(self, text, ref_audio, ref_text, max_tokens):
        Model.tries += 1
        quiet = [0.0] * 44100
        tone = [0.5 * math.sin(i * 0.06) for i in range(44100)]
        if "SILENT" in text or ("FLAKY" in text and Model.tries == 1): yield Clip(quiet)
        elif "LONG" in text: yield Clip([0.1] * int(max_tokens * 2048))
        else: yield Clip(quiet + tone + quiet)
def load_model(path):
    if path == "broken": raise ValueError("bad weights")
    return Model()
''',
}


class DramaRunner(unittest.TestCase):
    """drama3-run.py itself, with mlx-audio faked."""

    def run_jobs(self, texts, model="ok", ext="wav"):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        for name, src in FAKE_MLX.items():
            os.makedirs(os.path.dirname(os.path.join(t.name, "fake", name)), exist_ok=True)
            with open(os.path.join(t.name, "fake", name), "w") as f:
                f.write(src)
        jobs = os.path.join(t.name, "jobs.jsonl")
        with open(jobs, "w") as f:
            for i, x in enumerate(texts):
                f.write(json.dumps({"say": x, "out": os.path.join(t.name, f"{i}.{ext}"), "ref": "r.wav", "ref_text": "r", "seed": 7}) + "\n")
        r = subprocess.run([sys.executable, os.path.join(SCRIPTS, "drama3-run.py"), "--jobs", jobs, "--model", model],
                           env={**os.environ, "PYTHONPATH": os.path.join(t.name, "fake")}, capture_output=True, text=True)
        return r, [json.loads(x) for x in r.stdout.splitlines()]

    def test_output_is_mono_24k_16_bit_with_its_silence_trimmed(self):
        r, got = self.run_jobs(["Hello there."])
        self.assertEqual((r.returncode, got[0]["status"], got[0]["engine"]), (0, "done", "drama3"), r.stderr)
        with wave.open(got[0]["out"]) as w:
            self.assertEqual((w.getnchannels(), w.getframerate(), w.getsampwidth()), (1, 24000, 2))
            self.assertAlmostEqual(w.getnframes() / 24000, 1.2, delta=0.03)

    def test_a_bad_take_is_tried_once_more_with_another_seed(self):
        r, got = self.run_jobs(["FLAKY line."])
        self.assertEqual((got[0]["status"], got[0]["take"]), ("done", 2))
        self.assertIn("seed 7\nseed 7926", r.stderr)

    def test_silent_and_runaway_takes_fail_and_the_rest_still_render(self):
        r, got = self.run_jobs(["SILENT one.", "LONG one.", "Fine."])
        self.assertEqual((r.returncode, [x["status"] for x in got]), (1, ["error", "error", "done"]))
        self.assertIn("silent", got[0]["error"])
        self.assertIn("ran on past", got[1]["error"])

    def test_a_model_that_cannot_load_says_so(self):
        r, got = self.run_jobs(["Hello."], model="broken")
        self.assertEqual((r.returncode, got), (3, []))
        self.assertIn("load-failed: ValueError: bad weights", r.stderr)


class SiblingSkills(unittest.TestCase):
    """The user narrates work documents with these, and Drama 3's licence may not cover that."""

    def test_browser_tour_names_chatterbox(self):
        path = os.path.join(SCRIPTS, "..", "..", "browser-tour", "SKILL.md")
        if not os.path.exists(path):
            self.skipTest("browser-tour is not installed beside this skill")
        with open(path, encoding="utf-8") as f:
            calls = [x for x in f if 'tts-voice.sh "' in x]
        self.assertTrue(calls)
        for x in calls:
            self.assertIn("--engine chatterbox", x)


if __name__ == "__main__":
    unittest.main()
