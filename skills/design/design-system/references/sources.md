# Sources: the brand's own site, or Refero references

Read the part for the path the brief chose.

## Contents

- [Path A: the brand already exists](#path-a-the-brand-already-exists)
- [Path B: Refero references](#path-b-refero-references)
- [Mixing](#mixing)

## Path A: the brand already exists

Use what the brand already has. Do not redesign it unless the user asks.

- **Code in this project** (CSS variables, a Tailwind theme, token files): read them. If the Impeccable skill is installed, its `document` command does this extraction; call the Skill tool with `impeccable` and the argument `document`, then check its `DESIGN.md` against [design-md.md](design-md.md).
- **A live site**: open it in the browser tool. Take a full-page screenshot of the home page and one inner page. Read computed styles with the browser's JavaScript tool:

  ```js
  (() => {
    const pick = (sel) => { const el = document.querySelector(sel); if (!el) return null;
      const s = getComputedStyle(el);
      return { sel, color: s.color, bg: s.backgroundColor, font: s.fontFamily, size: s.fontSize,
               weight: s.fontWeight, lh: s.lineHeight, ls: s.letterSpacing, radius: s.borderRadius, pad: s.padding }; };
    const vars = [...document.styleSheets].flatMap((sh) => { try { return [...sh.cssRules]; } catch { return []; } })
      .filter((r) => r.selectorText === ':root').flatMap((r) => [...r.style].filter((p) => p.startsWith('--'))
      .map((p) => [p, r.style.getPropertyValue(p).trim()]));
    return { vars: Object.fromEntries(vars), els: ['body','h1','h2','h3','p','a','button','nav','footer','input']
      .map(pick).filter(Boolean) };
  })()
  ```

- **Logo**: ask for the file (SVG preferred). If none, take it from the site (`<svg>` in the header or the `og:image`) and say where it came from. Save it under `brand/`.
- Collect the brand's own headline and two paragraphs of its copy for the Voice & Content Strategy section.

## Path B: Refero references

Refero Styles (styles.refero.design) holds 2,000+ design systems taken from real product sites. Each style page has a mood line, color and type tokens with roles, components, Do's and Don'ts, an "Agent Prompt Guide", similar brands and CSS variables.

**With the Refero MCP** (paid plan; check whether `refero_search_styles` is among your tools): search with the niche and two or three mood words, then `refero_get_style` for the 5 or so best hits.

**Without it, use the browser** (Refero's search runs only in the page, and its robots.txt asks AI crawlers to stay off, so never fetch its pages with curl or a fetch tool):

1. Open `https://styles.refero.design` in the user's browser tool.
2. Search with the niche and the mood words from the brief. Try two or three searches; note what each returns.
3. Open the 5 or 6 most likely styles. For each, read the page text (the browser's page-text tool) and take one screenshot of its preview.
4. Record per style: name, URL, mood line, theme (dark or light), the 4 or 5 key colors with roles, fonts, two signature components, and its "Similar Brands" line.

If the host has no browser tool, ask the user to open Refero, pick 3 to 5 styles, and paste each page's DESIGN.md export (the page has a copy button) or its URL and a screenshot.

Show the shortlist as a compact table plus the screenshots, with one line each on why it fits the brief. Ask the user which parts they like from which style.

## Mixing

The goal is a system that belongs to this brand, not a copy of another one.

- Take parts from at least two styles (for example the type and density from one, the palette from another), or change one of palette and type on purpose.
- Never use another brand's name, logo, wordmark, product imagery or signature illustration.
- A commercial font in a reference gets a free substitute ([fonts.md](fonts.md)).
- Write down in Overview which style each part came from, so a later refresh can go back to it.
- Build two or three different mixes as preview pages when the user is unsure; one is usually clearly closer.
