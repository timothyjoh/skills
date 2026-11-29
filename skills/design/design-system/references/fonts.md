# Fonts

Read this at the font step. The default AI font is one of the quickest tells of an AI design, so this step chooses faces on purpose.

## Defaults to avoid

Do not choose these as a visible face unless the brand already uses them: Inter, Roboto, Open Sans, Lato, Montserrat, Poppins, Arial, Helvetica, `system-ui`. They may stay in a fallback stack after the chosen face.

## Fontshare first

Fontshare (Indian Type Foundry) has 100 free families, most of them not on Google Fonts. The script in this skill reads its public API:

```bash
node <skill>/scripts/fontshare.mjs list --category Sans          # also Serif, Display, Slab, Script, Handwritten
node <skill>/scripts/fontshare.mjs list --tag Websites --json    # tags: Branding, Editorial, Headlines, Apps, Books, ...
node <skill>/scripts/fontshare.mjs css satoshi@400,700 gambetta@400i
node <skill>/scripts/fontshare.mjs embed satoshi@400,700 gambetta@400i --out brand/fonts.css
```

`list` prints slug, name, category, upright weights, italics and variable support, the x-height to cap-height ratio (`x/cap`), use tags, and license (`itf_ffl` is the ITF Free Font License, `sil_ofl` is the SIL Open Font License). `css` prints one stylesheet URL per family, for a `<link>` each (the API serves only the first family per request). `embed` writes `@font-face` rules with the woff2 files inlined as base64, for pages that may not load fonts from other hosts; the file is about 30 KB per weight.

Weight specs: `400`, `400,700`, `400i` for italic. Request only the weights the type scale uses.

Before the user ships commercial work, point them to the license page on fontshare.com for the chosen family. Fontshare says its fonts are free; the license text itself was not read when this skill was written, because the page renders only in JavaScript.

When no Fontshare face fits (a script it does not cover, or a brand already on Google Fonts), use Google Fonts with the same rules.

## Choosing

1. Shortlist 3 or 4 faces per role from the brief's mood words and the references: one display face (headlines) and one text face (body). A mono face is a third family only when the brand shows code or data.
2. Pair by contrast in structure and agreement in proportion: a geometric display with a humanist text face, or a high-contrast serif display with a plain sans. Keep the two `x/cap` values within about 0.05 of each other so mixed lines sit level.
3. Check the weights exist: the display face needs the headline weight, the text face needs regular and bold (and italic if the voice uses emphasis).
4. Show the shortlist as a specimen (the preview page, or a quick HTML file): the brand's real headline in each display face, a real paragraph in each text face. Pick with the user, never from names alone.
5. A Refero reference often names a commercial font (for example a foundry face on a big brand's site). Do not use it unless the user has a license. Name the nearest Fontshare face and say what changes.

For more pairing ideas, a person can browse Fontjoy (fontjoy.com, Google Fonts only); the agent does not call it.

## Writing it down

In `DESIGN.md`, the front matter `typography` entries carry the family with a fallback stack (`"Satoshi, system-ui, sans-serif"`). The Typography section names the source (Fontshare or Google Fonts), the weights used, and how pages load it: the `css` links, or `brand/fonts.css` from `embed`.
