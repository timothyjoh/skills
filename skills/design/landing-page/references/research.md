# Research: structure, sections and copy

Read this at step 3, and the copy rules again at step 4.

## Contents

- [Lapa Ninja: page structure](#lapa-ninja-page-structure)
- [21st.dev: sections and components](#21stdev-sections-and-components)
- [Competitor copy](#competitor-copy)
- [Copy rules](#copy-rules)

## Lapa Ninja: page structure

Lapa Ninja (lapa.ninja) has 7,000+ landing pages, each as one full-page screenshot, so the whole section order is visible in one image. It is behind a Cloudflare check that blocks curl and fetch tools; use the user's browser.

1. Open `https://www.lapa.ninja` in the browser tool. Search with the niche and the product type; also browse its category for the niche.
2. Pick five or six pages close to the brief (same audience or same kind of offer). Open each and take the full-page screenshot or open the image itself.
3. Write a section map for the three to five best:

   ```markdown
   ### <site name>, <Lapa Ninja URL>
   1. Nav: logo left, 4 links, CTA button right
   2. Hero: headline left, product UI right, one CTA, logo strip under it
   3. Problem: three pains as short cards
   ...
   Proof sits: after hero (logos), after features (one big quote)
   CTA appears: hero, after pricing, footer
   ```

A section map is about order and layout. Ignore the reference's colors and fonts: the look comes from `DESIGN.md`.

## 21st.dev: sections and components

21st.dev has 12,000+ community React and Tailwind sections and components. Its pages have Markdown versions for agents (add `.md`), which a fetch tool may read:

- Category list: `https://21st.dev/community/components/s/<tag>.md` (tags such as `hero`, `pricing-section`, `testimonials`, `features`, `cta`, `footer`, `landing-page`).
- One component: `https://21st.dev/@<author>/components/<slug>.md`: description, tags, license, live preview link, install line.

For each section in the plan, list one to three candidates with URL, license and why it fits. Read descriptions and look at live previews; quality differs by author.

Getting the code needs a 21st.dev account (free: 2 copies or installs a day). Copy it through the user's signed-in browser from the component page. Use it only in a React and Tailwind project, and restyle it to `DESIGN.md` tokens. For a single-file page, rebuild the section in plain HTML and CSS from the description and preview instead.

## Competitor copy

1. Find the top five players in the niche (ask the user, or search and confirm with them).
2. Read each home page (a fetch tool is fine for ordinary sites; use the browser when one blocks it).
3. Note, per site: the headline (exact words), the sub-line, how the offer is explained (outcome, mechanism, or audience first), the proof style, the CTA label, and words that recur across the niche.
4. Summarise the patterns in `landing/research.md`: what all five do (the niche's expected vocabulary) and where they are all the same (room to stand out).

Use the patterns, not the sentences. Never copy a competitor's lines.

## Copy rules

AI copy is the second quickest tell of an AI-made page, after the default font. The voice in `DESIGN.md` comes first; these rules apply on top of it.

- Headline: the outcome for this audience in their words, under about 10 words. A specific claim beats a clever one.
- Sub-line: how it works or who it is for, one sentence.
- Every claim is specific and true: a number, a named feature, a time saved. Placeholders for proof the user has not given (`[customer quote]`).
- Buttons say what happens: "Book a 20-minute demo", not "Get started" when something else happens.
- Cut these unless the brand voice uses them: unlock, elevate, seamless, supercharge, empower, revolutionize, game-changer, next-level, "in today's fast-paced world", "whether you're X or Y", and lists of three adjectives.
- No em-dashes as a style habit, no exclamation marks in headlines, no rhetorical questions as section titles.
- Read it aloud: if a sentence could sit on any competitor's page, rewrite it with something only this product can say.
