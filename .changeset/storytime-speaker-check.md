---
"timothyjoh-skills": minor
---

`storytime` checks who speaks before it renders. `review_script.py` compares each spoken line with the text around it and flags speakers who are not in the scene, lines the narration gives to somebody else, and "he said" beside a woman's line. A flag is fixed, or accepted with a reason in the script. `storytime.sh` now keeps its clips: a stopped render goes on where it was, a changed script renders only the changed lines, and `--redo` makes a new take of the lines you name.
