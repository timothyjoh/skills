# Scroll story

A scroll story changes the page as the visitor scrolls, to walk them through a short story that ends at the CTA. Example: a to-do list where each item is a feature; items tick off one by one as the visitor scrolls, a mascot reacts at each step, and the last item is the call to action.

## 1. Storyboard first

Before any code, write `landing/storyboard.md` with the user:

- The story in one sentence, and why it fits this product.
- Steps (four to seven): what is on screen, what changes, which copy line appears, and the scroll position where it happens (as a share of the section, for example 0 to 15%).
- The end state: the CTA, fully visible and static.
- What each visual is made from: code (SVG, CSS, canvas, three.js), or a generated image or clip (through the gen-media skill).

Get the user's yes on the storyboard. Generated clips take time and cost; changing a storyboard costs nothing.

## 2. Build

- Pin the story section (`position: sticky`) and drive it from scroll progress: CSS scroll-driven animations (`animation-timeline: view()`) where the browser supports them, with a small `IntersectionObserver` or scroll-progress script as the fallback. GSAP ScrollTrigger is fine in a project that already uses GSAP.
- Animate `transform` and `opacity` only; no layout properties on scroll.
- A generated video in a scroll story: scrub it by setting `currentTime` from scroll progress, with an `.mp4` encoded for seeking (frequent keyframes) and a poster image.
- `prefers-reduced-motion: reduce`: show each step as a static block in order, with the same copy.
- On phones, keep the pinned area to one screen height and test at 390 px.

## 3. Check

Scroll through at 1440 px and 390 px and take a screenshot at each step's position. Every step's copy is readable, nothing jumps, the CTA is reachable without finishing a long animation, and the reduced-motion version reads as a complete page.
