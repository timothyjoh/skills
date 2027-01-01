"""storytime.sh from end to end, with a stand-in for tts-voice that makes a short tone."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPTS = os.path.dirname(HERE)
TTS = r'''#!/usr/bin/env bash
if [[ "$1" == --which-engine ]]; then echo "$FAKE_ENGINE"; exit 0; fi
[[ "$1" == --batch ]] || exit 9
exec "$FAKE_PYTHON" - "$2" <<'PY'
import json, os, subprocess, sys
left = int(os.environ.get("FAKE_STOP", "99"))
for line in open(sys.argv[1], encoding="utf-8"):
    job = json.loads(line)
    if os.path.exists(job["out"]):
        continue
    if not left:
        sys.exit(1)
    left -= 1
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=d=0.1", job["out"]], check=True)
    print(json.dumps({"out": job["out"], "status": "done", "engine": os.environ["FAKE_ENGINE"]}))
    print("made " + job["text"], file=sys.stderr)
PY
'''


@unittest.skipIf(os.name == "nt" or not shutil.which("ffmpeg"), "needs ffmpeg and a Unix shell")
class Render(unittest.TestCase):
    def setUp(self):
        box = tempfile.TemporaryDirectory()
        self.addCleanup(box.cleanup)
        self.dir = box.name
        os.mkdir(self.path("tts"))
        os.mkdir(self.path("tmp"))
        shutil.copy(os.path.join(SCRIPTS, "../../tts-voice/scripts/voice_library.py"), self.path("tts"))
        self.write("tts/tts-voice.sh", TTS)
        os.chmod(self.path("tts/tts-voice.sh"), 0o755)
        self.write("cast.json", json.dumps({"NARRATOR": self.path("a.wav"), "rita": self.path("b.wav")}))
        self.write("a.wav", "voice a")
        self.write("b.wav", "voice b")
        self.story("One.", "Two.", "Three.")

    def path(self, name):
        return os.path.join(self.dir, name)

    def write(self, name, text):
        with open(self.path(name), "w", encoding="utf-8") as f:
            f.write(text)

    def story(self, *said):
        self.write("rita's tale.script", "".join(f"[RITA] {x}\n" for x in said))

    def run_it(self, *args, engine="chatterbox", **env):
        """(exit status, the lines rendered, everything printed)"""
        r = subprocess.run(["bash", os.path.join(SCRIPTS, "storytime.sh"), self.path("rita's tale.script"), self.path("cast.json"), "-o", self.path("o.mp3"), *args],
                           env={**os.environ, "STORYTIME_TTS": self.path("tts/tts-voice.sh"), "TMPDIR": self.path("tmp"), "STORYTIME_WORKDIR": "",
                                "FAKE_PYTHON": sys.executable, "FAKE_ENGINE": engine, **env}, capture_output=True, text=True, encoding="utf-8")
        return r.returncode, [x[5:] for x in r.stderr.splitlines() if x.startswith("made ")], r.stdout + r.stderr

    def test_a_stopped_render_goes_on_and_a_changed_script_renders_only_the_change(self):
        code, made, _ = self.run_it(FAKE_STOP="1")
        self.assertEqual((code != 0, made), (True, ["One."]))
        self.assertEqual(self.run_it()[:2], (0, ["Two.", "Three."]))
        self.assertEqual(self.run_it()[:2], (0, []))
        self.story("New.", "One.", "Two.", "Three.")
        self.assertEqual(self.run_it()[:2], (0, ["New."]))
        self.assertEqual(self.run_it("--redo", "3")[:2], (0, ["Two."]))
        self.assertGreater(os.path.getsize(self.path("o.mp3")), 1000)

    def test_a_new_voice_is_heard_even_after_a_run_that_failed_to_plan(self):
        self.run_it()
        self.write("cast.json", json.dumps({"RITA": self.path("gone.wav")}))
        code, _, said = self.run_it()
        self.assertEqual(code, 1)
        self.assertIn("reference not found", said)
        self.write("b.wav", "another voice b")
        self.write("cast.json", json.dumps({"RITA": self.path("b.wav")}))
        self.assertEqual(self.run_it()[:2], (0, ["One.", "Two.", "Three."]))

    def test_another_engine_makes_its_own_clips(self):
        self.run_it()
        self.assertEqual(self.run_it(engine="drama3")[1], ["One.", "Two.", "Three."])
        self.assertEqual(self.run_it("--engine", "chatterbox", engine="drama3")[1], ["One.", "Two.", "Three."])


if __name__ == "__main__":
    unittest.main()
