# Tuning notes

Tuning ran on 2026-12-03 in eight rounds plus a character run (the images are kept outside this repo). Round 8 is the current `style.json`. Engine: the built-in image generation tool in Codex, driven by gpt-6.2-sol.

## What each round taught

- **Round 1** (feature list only: flat tones, no outlines, warm palette, "rubbery caricature"): palette and panel layout transfer, but figures come out as clean, cute children's-book cartoons with round eyes and toothy grins. Score 2-3/5.
- **Round 2** (added: jagged shard-like tone shapes, beak noses, eyes as slivers, claw fingers, flame hair, "grotesque", "not cute"): the cute look is gone and the shapes are right, but characters turn sinister, like witches and goblins. A reference image helps the palette; 1 and 3 references score about the same. Score 3-4/5.
- **Round 3** ("whimsical", "goofy", rounded masses carved by sharp shapes, noses long or bulbous): Tim liked it, but still too angular, and faces looked evil and angry.
- **Round 4** (current: fluid organic shapes with pointed tips only at noses, fingers, hair, tails and cloth; eyes slit, dot or closed; expressions "bewildered, dreamy, delighted or surprised"; mood "warm, playful and absurd"; no jutting chins or claw fingers): rounder and friendlier, but Tim found it less whimsical than round 3. Softening the shapes was the wrong lever.
- **Round 5** (back to round 3's shapes; change faces only): what made round 3 angry was furrowed brows, square toothy mouths and claw hands. Variant A fixed it with "eyebrows arch high in surprise", eyes closed or a sliver or a dot, "a small round 'o' or a lopsided grin", "more surprised than upset", spindly fingers instead of spiky. Adding "slapstick" made faces sleepy; 3 refs were livelier than 1 but close. New risk: every face the same.
- **Round 6** (current: A + "expressions vary from figure to figure: bewildered, startled, dreamy, sheepish or delighted"): 4 new subjects chosen to provoke anger (dog chase, chess argument, cake stack, chef on black) all came out whimsical with varied faces. One claw-like hand remained.
- **Round 7** (round 6 style, unchanged, 8 new subjects): quiet scenes (letter by lamplight, old couple dancing), animals (elephant on a unicycle, giant fish), crowds (subway on black), sci-fi (moon garden) all hold the style. `--orientation landscape|square`, `--palette` (teal/mint/navy/coral) and `--refs 3` all work. Watch: nearly every figure gets the same long beak nose, children included, and a reaching hand can still turn claw-like.
- **Round 8** (round 6 + "huge noses that vary from figure to figure: long and pointed, big and round, or small and upturned, with small button noses on children"): the toddler got a button nose; subway and tandem crowds mix pointed and round noses; the chef page kept its whimsy.
- **Round 9** (current, 2026-12-29: noses "of mixed sizes, a different size and shape for each figure ... never longer than half the height of the head", plus a sentence that the noses in the references are too big): Tim found every nose in the first Nosepilot film over-exaggerated, then found small noses on everyone too small, and asked for a mixture. Three tests (bench spot, postwoman page, night-bus black page) gave small, round and pointed noses side by side, none enormous, with the rest of the look unchanged. The round 8 wording is kept as `--noses huge`.
- **Character run** (Carl and Donut, 10 scenes, `--char` with a toy-figure photo plus the costume spelled out in the subject): costume details held in all 10 (heart boxers, spiked gauntlet, knee pads, cloak, tiara, pink goggles). An unnamed monster ("a towering boss monster") came out as the walrus from the book page then used as `refs/spot-1.jpg`; naming the monster fixed it.

## Fixes when an image drifts

| Drift | Fix |
|---|---|
| Cute cartoon faces, round eyes | Add `--refs 1` or more; add to the subject "faces with slit eyes and big noses" |
| Sinister, angry or monstrous | Put the mood in the subject ("a delighted chef...") or try `--refs 3`; action subjects (chases, fights) pull faces toward shouting |
| Too soft, generic, loses energy | Do not soften the shapes (round 4 lesson); keep the face fix instead |
| Faceted low-poly look, all hard polygons | Add "soft rounded bulky shapes" to the subject |
| Too much detail, reads as an illustration | Use `spot`, or add "fewer, larger shapes" |
| Every nose the same long beak (less common since round 8) | Name the nose in the subject ("a toddler with a tiny button nose", "a man with a big round nose") |
| A creature or prop copied from a style ref (with the book pages as refs, a walrus) | Name every creature in the subject; vague ones get filled from the refs |
| Outlines or gradients appear | Regenerate; it is usually a one-off |
| Codex pads or resizes the PNG | Take the original from `~/.codex/generated_images/<session>/` |

## Local engines

On 2026-12-11 the round 8 prompt was run on four local ComfyUI models: 12 new subjects (4 per layout), seed 777, text only with no reference images. Z-Image Turbo and MOSS-Image got the `scripts/nosepilot.py prompt --refs 0` text; WAI-Illustrious v8 and Illustrious-XL v2 got a tag translation of it. Scored by eye against `refs/`, out of 20:

| Engine | Score | Per image | What it does |
|---|---|---|---|
| MOSS-Image | 16.0 | about 170 s | The only one with the real look: skewed panels, fragment close-ups, a floating figure, big noses that differ, closed or dot eyes. Shapes come out faceted like low-poly instead of clean cut paper, spots get extra figures, and warm pages reuse one panel layout. |
| Z-Image Turbo | 12.8 | about 38 s | Cleanest flat tones and right palettes, but one carrot nose and round eyes on every face, pages become grids of repeated heads, spots get cone-headed extras. |
| WAI-Illustrious v8 | 8.8 | about 35 s | Stays outlined anime line art; pages on black come out light. |
| Illustrious-XL v2 | 6.0 | about 62 s | Outlined, often loses the subject. |

Tim's verdict: GPT Image 2 is still the best model for this skill. For local-only generation MOSS-Image is adequate, at about 70% of the look. Untried: MOSS with the style refs through its edit workflow, and "one figure group only" in spot subjects.

## References

Rounds 1 to 8 used pages from the book as `refs/`. On 2026-12-10 they were replaced with nine images from rounds 6 to 8 (listed in [refs/SOURCE.md](refs/SOURCE.md)). If later images drift from the look, try `--refs 0` to see whether the references or the prompt cause it.

First check with the new references (2026-12-10, beekeeper page, window-cleaner spot, night-bakery black page): all three kept flat tones, no outlines, cut-paper shapes, varied noses (a round clown nose next to pointed ones) and delighted faces. Hands still turn claw-like now and then.

Tuppy pages added 2026-12-10 (`page-4`, `black-4` to `black-6`; `--refs` now goes up to the list length). A leak test with every ref attached (`black --refs 6`: lighthouse keeper and seagull playing cards; `page --refs 4`: tailor measuring a giraffe) drew no dog, and both pages kept the style.

Six more references added 2026-12-10 for range (`page-5`, `page-6`, `spot-4` to `spot-6`, `black-7`): storm market, octopus tea party, hang-gliding knitter, girl and heron, stilt juggler, sleeper-train chase. All six passed the check on the first try with `--refs 3`; only the named creatures appeared.
