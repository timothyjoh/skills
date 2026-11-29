# Formats

Sizes are the common upload sizes as of late 2026. Platforms change them; when a size matters (a paid ad), check the platform's current spec page.

## Contents

- [Sizes](#sizes)
- [Thumbnails](#thumbnails)
- [Carousels](#carousels)
- [Infographics](#infographics)
- [Ads](#ads)

## Sizes

| Format | Size (px) | Ratio | Notes |
|---|---|---|---|
| YouTube thumbnail | 1280x720 | 16:9 | Duration badge covers the bottom-right corner |
| Instagram feed post or carousel slide | 1080x1350 | 4:5 | The grid shows a 3:4 crop from the center |
| Instagram or Facebook square | 1080x1080 | 1:1 | |
| Story, Reel or Short cover | 1080x1920 | 9:16 | Keep text out of the top 250 px and bottom 340 px |
| LinkedIn image post | 1200x627 | 1.91:1 | 1080x1350 also works and takes more feed space |
| LinkedIn document carousel | 1080x1350 | 4:5 | Upload the slides as one PDF |
| X image post | 1600x900 | 16:9 | |
| Pinterest pin | 1000x1500 | 2:3 | |
| Meta ad | 1080x1080, 1080x1350, 1080x1920 | | Make each placement as its own image, not a crop |

## Thumbnails

- One idea, seen in under a second at about 320 px wide. Test it: render, then look at the image scaled down to that width.
- At most four words of text, large; the text adds to the title, it does not repeat it.
- One focal subject (a face with a clear expression, a product, or a striking object), high contrast against the background.
- Keep the bottom-right corner clear for the duration badge.
- Make many: 20 is a normal first round, 50 for an important video. Vary the concept, not only the color.
- A recurring brand motif (the same 3D object or character every time) builds recognition; keep its reference images in the brand folder and pass them to gen-media every time.

## Carousels

- Slide 1 is the hook: the promise of the whole carousel in one line. The last slide is the action (follow, save, visit) and a summary.
- One idea per slide, same grid and margins on every slide, a page marker (2/8) in the same place.
- Body text at least 32 px at 1080 wide; no more than about 30 words a slide.
- Build all slides from one shared stylesheet so changes apply everywhere; render, then check them in order as a strip.

## Infographics

- One question answered, stated as the title. Every number has its source in small type at the bottom.
- One chart type per idea; label data directly instead of a legend where possible.
- Reading order top to bottom; group with space, not boxes.
- Draw charts in code (SVG) from the real numbers; never ask an image model for a chart.

## Ads

- The product, the benefit and the action, readable in the first second; the brand logo small and consistent.
- Use real product photos as the input to any generated scene, and check that the product, its label and its colors are unchanged.
- Make each placement size on purpose, and two or three different hooks per size for testing.
- Keep text on the image short; the ad's own text field carries the rest.
