import contextlib
import io
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import review_script
from story_jobs import parse


def flags(text, **kw):
    return [(f["line"], f["kind"], f["severity"]) for f in review_script.review(parse(text), **kw)]


def filler(n):
    return "[NARRATOR] The river ran on.\n" * n


OPENING = "[NARRATOR] Rita and Roddy stood on the deck.\n"


class Scene(unittest.TestCase):
    def test_a_right_script_has_no_flags(self):
        self.assertEqual(flags(OPENING + "[RITA] Where are we?\n[RODDY] Lost.\n[NARRATOR] Rita laughed."), [])

    def test_a_speaker_who_left_long_ago(self):
        text = OPENING + "[RITA] Goodbye.\n[RODDY] Goodbye.\n" + filler(70) + "[NARRATOR] Roddy sat alone.\n[RITA] Hello.\n"
        self.assertEqual(flags(text), [(75, "OUT_OF_SCENE", "HIGH")])
        self.assertEqual(flags(text, recent=80), [])
        self.assertEqual(review_script.review(parse(text))[0]["suggest"], ["RODDY"])

    def test_a_second_wrong_line_does_not_vouch_for_the_first(self):
        text = OPENING + "[RITA] Goodbye.\n" + filler(70) + "[RITA] Hello.\n[RITA] Is it cold?\n"
        self.assertEqual(flags(text), [(73, "OUT_OF_SCENE", "HIGH")])

    def test_a_name_just_after_the_line_puts_the_speaker_in_the_scene(self):
        self.assertEqual(flags(OPENING + "[RITA] Goodbye.\n" + filler(70) + "[RITA] Hello.\n[NARRATOR] It was Rita."), [])

    def test_first_lines(self):
        never = "[NARRATOR] A knock.\n[TOMAS] Anybody home?\n"
        self.assertEqual(flags(never), [(2, "FIRST_SPEAK", "MED")])  # a stranger at the door is fine
        self.assertEqual(flags(never + filler(70) + "[NARRATOR] His name was Tomas."), [(2, "FIRST_SPEAK", "HIGH")])
        self.assertEqual(flags(filler(70) + never), [(72, "FIRST_SPEAK", "HIGH")])
        self.assertEqual(flags(filler(70) + "[TOMAS] My name is Tomas."), [])

    def test_a_first_person_narrator_is_never_out_of_the_scene(self):
        text = filler(70) + "[ME] I was there."
        cast = {"NARRATOR": "inworld/Conrad", "ME": "inworld/Conrad"}
        self.assertEqual((flags(text), flags(text, cast=cast)), ([(71, "FIRST_SPEAK", "HIGH")], []))


class Attribution(unittest.TestCase):
    def clash(self, text, kind="NAME_CLASH", **kw):
        return [f[0] for f in flags(OPENING + text, cast={"RITA": "a", "RODDY": "b"}, **kw) if f[1] == kind]

    def test_narration_that_names_another_speaker(self):
        self.assertEqual(self.clash("[NARRATOR] Then Roddy said,\n[RITA] Jump!"), [3])
        self.assertEqual(self.clash("[RITA] Jump!\n[NARRATOR] Roddy shouted over the noise."), [2])
        self.assertEqual(self.clash("[RODDY] Jump!\n[NARRATOR] Roddy shouted over the noise."), [])

    def test_narration_that_leads_into_the_next_line_says_nothing_about_this_one(self):
        self.assertEqual(self.clash("[RITA] Jump!\n[NARRATOR] Roddy said,\n[RODDY] No."), [])
        self.assertEqual(self.clash("[RITA] Jump,\n[NARRATOR] Roddy said,\n[RODDY] now."), [2])

    def test_the_verb_may_come_first(self):
        self.assertEqual(self.clash("[RITA] Jump!\n[NARRATOR] said old Roddy, and he did."), [2])
        self.assertEqual(self.clash("[RODDY] Jump!\n[NARRATOR] said Roddy. Rita agreed."), [])

    def test_after_a_finished_sentence_only_a_bare_tag_counts(self):
        self.assertEqual(self.clash("[RITA] We jump.\n[NARRATOR] Roddy said."), [2])
        self.assertEqual(self.clash("[RITA] We jump.\n[NARRATOR] Roddy called the dog and went below."), [])

    def test_lower_case_names_in_the_cast(self):
        text = OPENING + "[RITA] Jump!\n[NARRATOR] Rita shouted over the noise."
        self.assertEqual(flags(text, cast={"rita": "a"}), [])

    def test_what_is_not_an_attribution(self):
        for said in ("Roddy didn't say a word.", "Roddy said nothing.", "Roddy would have said so.", "Roddy never answered.", "Roddy, looking out at the water, said nothing.",
                     "The man behind Roddy answered.", "Roddy sat. Somebody answered."):
            self.assertEqual(self.clash(f"[RITA] Jump!\n[NARRATOR] {said}"), [], said)

    def test_he_and_she(self):
        sex = {"genders": {"RITA": "f", "RODDY": "m"}}
        he = lambda text, **kw: self.clash(text, "GENDER_CLASH", **kw)
        self.assertEqual(he("[RITA] Jump!\n[NARRATOR] He said it twice.", **sex), [2])
        self.assertEqual(he("[RITA] Jump!\n[NARRATOR] He said it twice."), [])
        self.assertEqual(he("[RITA] Jump!\n[NARRATOR] She said it twice.", **sex), [])
        self.assertEqual(he("[RITA] Jump!\n[NARRATOR] He heard Rita, she said it twice.", **sex), [])

    def test_a_name_that_is_also_a_word_needs_a_pattern(self):
        text = "[NARRATOR] Will came in.\n[WILL] Hello.\n" + filler(70) + "[NARRATOR] They will see.\n[WILL] Goodbye.\n"
        self.assertEqual(flags(text), [])
        self.assertEqual(flags(text, names={"WILL": [{"p": r"\bWill\b"}]}), [(74, "OUT_OF_SCENE", "HIGH")])


class Small(unittest.TestCase):
    def test_short_lines_runs_and_quotes(self):
        self.assertEqual(flags(OPENING + "[RITA] One thing is\n[RODDY] Yes.\n[RITA] very clear."), [(3, "SHORT_INTERJECTION", "MED")])
        self.assertEqual(flags(OPENING + "[RITA] One thing is clear.\n[RODDY] Yes.\n[RITA] We are lost."), [])
        run = OPENING + "".join(f"[RITA] Part {n}.\n" for n in range(5))
        self.assertEqual(flags(run), [(2, "LONG_SAME_RUN", "LOW")])
        self.assertEqual(flags(run + "[RODDY] So?"), [(2, "LONG_SAME_RUN", "LOW")])
        self.assertEqual(flags(OPENING + "[RITA] He said \u201cno."), [(2, "QUOTE_UNPAIRED", "LOW")])


class Command(unittest.TestCase):
    def run_it(self, script, *args, **files):
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "a.script")
            for name, text in {"a.script": script, **{k.replace("_", "."): v for k, v in files.items()}}.items():
                with open(os.path.join(d, name), "w", encoding="utf-8") as f:
                    f.write(text)
            out, err = io.StringIO(), io.StringIO()
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                code = review_script.main([path, *(os.path.join(d, x) if x.endswith(".json") else x for x in args)])
            made = []
            for end in (".review.md", ".review.json"):
                with open(path + end, encoding="utf-8") if os.path.exists(path + end) else io.StringIO() as f:
                    made.append(f.read())
            return code, out.getvalue(), err.getvalue(), *made

    def test_a_high_flag_stops_the_gate_until_it_is_accepted_with_a_reason(self):
        wrong = filler(70) + "%s[TOMAS] Anybody home?\n"
        code, out, _, md, data = self.run_it(wrong % "")
        self.assertEqual(code, 1)
        self.assertIn("line 71 [TOMAS] FIRST_SPEAK", out)
        self.assertEqual(json.loads(data)["flags"][0]["kind"], "FIRST_SPEAK")
        self.assertEqual(self.run_it(wrong % "# review-ok:\n")[0], 1)
        code, out, _, md, data = self.run_it(wrong % "# review-ok: a stranger\n")
        self.assertEqual(code, 0)
        self.assertIn("0 HIGH, 0 MED, 0 LOW, 1 accepted", out)
        self.assertIn("- accepted: a stranger", md)

    def test_a_file_that_is_missing_or_broken_is_an_error(self):
        self.assertEqual(self.run_it(OPENING, "--config", "gone.json")[0], 2)
        self.assertEqual(self.run_it(OPENING, "--cast", "gone.json")[0], 2)
        code, _, err, _, _ = self.run_it(OPENING, "--config", "bad.json", bad_json="{")
        self.assertEqual(code, 2)
        self.assertIn("bad.json", err)
        self.assertEqual(self.run_it(OPENING, "--config", "odd.json", odd_json='{"names": {"RITA": ["Rita"]}}')[0], 2)

    def test_a_byte_order_mark_is_not_part_of_the_first_tag(self):
        self.assertIn('"spoken": 1', self.run_it("\ufeff[RITA] I am Rita.\n")[4])


if __name__ == "__main__":
    unittest.main()
