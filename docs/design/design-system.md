## What it does

`design-system` writes one file that makes later designs look like your brand instead of like every other AI design: `DESIGN.md`, in the open [DESIGN.md format](https://github.com/google-labs-code/design.md) from Google Labs. It holds your colors, type, spacing, shapes, components, motion and voice as tokens and short rules, with the logo and fonts beside it in `brand/`. If you have a site, it extracts the system from it. If not, it shortlists real design systems from [Refero Styles](https://styles.refero.design), shows them, and mixes the parts you choose (the type from one, the palette from another).

The defining constraint: nothing goes into the file that you did not approve on a preview page. The agent builds `brand/preview.html` from the tokens (swatches, the type scale with your real words, every component, a sample hero) and you approve that, not a list of hex codes.

The approach follows Ben AI's video [Claude Design 2.0 is Unbelievably Good](https://www.youtube.com/watch?v=6JkQlMufzGE): put real effort into the design system once, build it from references, mix them so it is yours, and pick fonts on purpose.

## When to reach for it

Type `/design-system`, with your site's URL or a short description of the business. The agent never starts it on its own. Run it once per brand, before [landing-page](./landing-page.md), [social-images](../media/social-images.md) or [product-demo](../media/product-demo.md); each of them reads the `DESIGN.md` it writes. To review or polish a design that already exists, the [Impeccable](https://github.com/pbakaus/impeccable) plugin's `critique` and `audit` commands are the better fit.

## Prerequisites

Node 18 or newer. The Claude-in-Chrome extension in your browser, for Refero and for reading a live site; when you say Brave, the agent uses [brave-browser](../development/brave-browser.md) to pick it. Optional: a paid Refero plan (its MCP replaces the browser search) and the Impeccable plugin (`/plugin marketplace add pbakaus/impeccable`) for a critique at the end.

## Fonts

The default AI font is one of the quickest tells of an AI design, so the skill does not use Inter, Roboto, Open Sans, Lato, Montserrat, Poppins, Arial or Helvetica as a visible face unless your brand already does. It shortlists from [Fontshare](https://www.fontshare.com) (100 free families from the Indian Type Foundry, read through its public API) and shows each candidate set in your own headline and paragraph. For more pairing ideas you can browse [Fontjoy](https://fontjoy.com) yourself; it covers Google Fonts only.

## Common questions

**Why does it use my browser for Refero instead of fetching pages?**
Refero's search runs only in the page, its MCP needs a paid plan, and its robots.txt asks AI crawlers to stay off. Your browser is how a person uses the site.

**Can several projects share one design system?**
Yes. Keep it in a folder per brand (for example `~/brands/acme/`) and give the other skills the path to its `DESIGN.md`.

## It's working if

- The shortlist shows real Refero styles with screenshots and says which part of each fits your brief.
- `npx @google/design.md lint DESIGN.md` reports no errors and no contrast warnings.
- The preview page uses only tokens from `DESIGN.md`, and every change you ask for lands in `DESIGN.md` first.
- No other brand's name, logo or whole system ends up in yours.
