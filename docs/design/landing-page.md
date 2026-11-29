## What it does

`landing-page` builds a landing page that does not look AI-made by fixing its inputs before any code: your `DESIGN.md`, full-page references from [Lapa Ninja](https://www.lapa.ninja) for the section order, proven sections from [21st.dev](https://21st.dev), the page's goal and audience, and copy modelled on how your top five competitors write. It then builds two or three variations of the same plan at once, lets you pick, and audits the one you keep.

The defining constraint: you approve the section plan and the copy before anything is built, and you choose between variations rather than iterating on one. Copy changes are cheap before three variations exist.

The approach follows Ben AI's video [Claude Design 2.0 is Unbelievably Good](https://www.youtube.com/watch?v=6JkQlMufzGE).

## When to reach for it

Type `/landing-page` with what the page sells. The agent never starts it on its own. It needs a `DESIGN.md`; without one it asks you to run [design-system](./design-system.md) first. For thumbnails, carousels and ads, use [social-images](../media/social-images.md); for a demo video, [product-demo](../media/product-demo.md).

## Prerequisites

The Claude-in-Chrome extension in your browser: Lapa Ninja blocks plain fetches, and 21st.dev code comes from your signed-in account (a free account allows 2 copies a day). When you say Brave, the agent uses [brave-browser](../development/brave-browser.md) to pick it. Optional: the [Impeccable](https://github.com/pbakaus/impeccable) plugin for the audit, and [gen-media](../media/gen-media.md) for photos and video.

## What you get

Everything lands in `landing/`: the brief, the research (section maps, competitor copy patterns, 21st.dev candidates), the plan and copy deck, each variation (`a/`, `b/`, `c/`), and `compare.html` to see them side by side. The default output is a self-contained HTML page you open with a `file://` URL; in a framework project it follows the project's conventions instead.

## Scroll stories

If you want the page to change as the visitor scrolls (a list that ticks off feature by feature and ends at the call to action), the agent writes a storyboard with you first, then builds it with scroll-driven animation and a version for people who turn motion off.

## It's working if

- You saw and approved the plan and copy before any variation was built.
- Each variation renders at desktop and phone width without overlap or sideways scrolling, using only your tokens and fonts.
- Every claim on the page is real or marked as a placeholder.
- The audit findings are fixed, or listed with the reason they were left.
