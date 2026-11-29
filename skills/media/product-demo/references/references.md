# Demo references

Read this at step 4. One or two references are enough; they set structure and pace, not the look (the look comes from `DESIGN.md`).

## Where to look

- **The user's picks** first: demos they like, from any brand.
- **Product Hunt** (producthunt.com), in the user's browser; it blocks curl and fetch tools. Search the product's category, open the launch pages of the top products, and find the demo video in each launch's gallery (usually a YouTube or Loom embed).
- **Product Video Examples** (productvideoexamples.com), in the user's browser when they are signed in: 100+ chosen SaaS demos with filters for length, type and industry. If they are not signed in, skip it.
- For **physical products**, the user can browse the Meta Ad Library (facebook.com/ads/library) for brands they like and send you the ads they want to match; an ad that has run for months is likely one that works.

## Reading a reference

A model cannot watch a video directly; turn it into frames:

- **YouTube, Loom or a direct file:** download it with `yt-dlp` into a scratch folder and take a frame every two seconds:

  ```bash
  yt-dlp -f "bv*[height<=720]" -o "ref.%(ext)s" "<url>"
  ffmpeg -i ref.* -vf "fps=1/2,scale=480:-1,tile=6x5" sheet-%02d.png
  ```

  Each sheet shows one minute of video as 30 frames, so a 90-second demo gives two sheets.
- **A video that will not download:** play it in the browser and take a screenshot every few seconds.

For each reference, write down:

- link, length, and the structure with times (hook, problem, features, proof, action);
- cuts per ten seconds (pace);
- how the UI moves: zoom into an area, pan, a cursor that clicks, highlights, type-on text, screens that slide or stack;
- how text appears (captions, big titles, labels on the UI) and how long it stays;
- the sound: voice or none, music character, effects on clicks.

Then say which of these the new demo will borrow, in `demo/references.md`.
