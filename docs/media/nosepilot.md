## What it does

`nosepilot` makes images in the style of Alex Sacui's graphic novel Nosepilot: angular, posterized flat-color vector art with no outlines, 3 to 5 flat tones per hue, and whimsical caricatures with noses of mixed sizes, slit or closed eyes and raised brows. It draws a comic page on white, a comic page on black, or a single spot figure. The images come from OpenAI image generation through Codex. Without Codex, the skill prints a prompt and a list of reference images to paste into ChatGPT.

The defining constraint: the prompt text lives in one file, `style.json`, tuned over nine rounds. The rounds found that angry faces came from the faces, not the shapes. So the prompt keeps the hard, cut-paper shapes and asks for surprised, dreamy or delighted faces and noses that differ from figure to figure.

## When to reach for it

The agent reaches for it when you say "nosepilot", ask for this look, or want existing characters drawn in it. You can also type `/nosepilot`. For local, offline images in other styles, use [moss-image](./moss-image.md); for paid image services, use [gen-media](./gen-media.md).

## Prerequisites

`python3`, plus one image route: T3 Code with a Codex provider, the `codex` CLI signed in, or a ChatGPT account for the copy-paste route.

## Three layouts

- `page`: 5 to 7 skewed panels on white, warm yellow-to-maroon palette with one cool panel.
- `spot`: one figure group alone on white, 3 to 4 tones of one hue.
- `black`: panels on black gutters, one jewel-tone color family per panel.

Options set the number of style references (up to 6 for page, 6 for spot, 7 for black), the orientation and the palette. `--char` attaches a photo, toy or drawing of existing characters as a costume reference.

## Reference images

`refs/` holds nineteen images made with this skill as style references: nine from its tuning, four pages of Tuppy (a Shih Tzu), and six more with varied subjects. The skill was first tuned against pages from the book, which are not in this repo. Replace the references with your own art and keep the file names.

## Common questions

**Which image model does it use?**
The built-in image generation tool in Codex, through your ChatGPT sign-in, which runs GPT Image 2. It is still the best model for this style.

**Can I make these images locally?**
Yes, with MOSS-Image (see [moss-image](./moss-image.md)): it gets about 70% of the look, with big varied noses and skewed panels, but shapes come out faceted rather than clean cut paper. Z-Image Turbo is faster but puts the same nose on every face. The Illustrious models stay anime line art. The comparison is in the skill's `NOTES.md`.

**Can I have the huge noses back?**
Yes: `--noses huge`. The default is a mixture, because huge noses on everyone were too much.

**Why did a monster I did not ask for appear?**
A creature the prompt leaves vague is filled in from the style references (with the book pages, a walrus kept appearing). Name every creature in the subject.

**The faces came out angry. What now?**
Put the mood in the subject ("a delighted chef") or use `--refs 3`. Chases and fights pull faces toward shouting.

## It's working if

- Images have flat tones with no outlines or gradients, and big shapes cut by sharp, jagged edges.
- Noses differ in size and shape between figures, from small to large, and none is enormous; children get small button noses.
- Faces look surprised, dreamy or delighted, not angry.
- Each generated PNG has a `.png.json` file beside it with the prompt and references used.
