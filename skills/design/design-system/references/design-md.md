# DESIGN.md format

Read this before you write or change a `DESIGN.md`. The file follows the open [DESIGN.md spec](https://raw.githubusercontent.com/google-labs-code/design.md/main/docs/spec.md) (Google Labs, Apache-2.0), which Impeccable, Stitch and other design tools read. Tokens in the YAML front matter are the normative values; the prose says where and why each one is used.

## Contents

- [Front matter](#front-matter)
- [Sections](#sections)
- [Skeleton](#skeleton)
- [Writing rules](#writing-rules)
- [Lint](#lint)

## Front matter

Only these top-level keys: `version`, `name`, `description`, `colors`, `typography`, `rounded`, `spacing`, `components`. Anything else (shadows, motion curves, breakpoints) goes in prose, in its section.

- `colors`: one entry per color the system uses. The main brand color is `primary` (the linter expects it); the rest get descriptive slugs (`ink`, `paper`, `line`), not `blue-500`. Hex is the default value format.
- `typography`: one entry per role (`display`, `headline`, `title`, `body`, `label`). Each is an object with only the props that are real: `fontFamily`, `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`.
- `rounded`, `spacing`: the scale steps the system uses, with whatever names fit.
- `components`: one entry per variant (`button-primary`, `button-primary-hover`, `card`). Allowed props: `backgroundColor`, `textColor`, `typography`, `rounded`, `padding`, `size`, `height`, `width`. Reference primitives as `{colors.ink}`, `{rounded.md}`, `{typography.label}`. Primitives never reference each other.

Never invent a token the system does not use. An empty or made-up token misleads every tool that reads the file.

## Sections

`##` headings, in this order, with these exact names. Omit a section that has nothing true to say; never rename one.

1. Overview
2. Colors
3. Typography
4. Layout
5. Elevation & Depth
6. Shapes
7. Motion & Micro-interaction
8. Voice & Content Strategy
9. Components
10. Do's and Don'ts

## Skeleton

````markdown
---
version: alpha
name: <Brand name>
description: <one-line description of the look>
colors:
  ink: "#16181d"
  paper: "#f6f3ec"
  primary: "#e8572a"
  muted: "#6b6f76"
  line: "#d9d4c7"
typography:
  display:
    fontFamily: "Clash Display, Georgia, serif"
    fontSize: 72px
    fontWeight: 600
    lineHeight: 1.0
    letterSpacing: -0.02em
  body:
    fontFamily: "Satoshi, system-ui, sans-serif"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Satoshi, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 500
    letterSpacing: 0.08em
rounded:
  sm: 4px
  pill: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 32px
  xl: 96px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: 14px 28px
    typography: "{typography.label}"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "{spacing.lg}"
  caption:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
---

# Design System: <Brand name>

## Overview

**North star: "<a named metaphor, e.g. The Field Notebook>"**

Two or three short paragraphs: the personality, the density, what the system refuses to look like. Name the references it was built from (Refero styles, the brand's own site) and what was taken from each.

**Key characteristics:**
- ...

## Colors

One sentence on the palette's character, then each color by role: **Signal Orange** (`primary`): the one action color; never body text, never more than one per screen.

**The <Name> Rule.** A short, firm rule about color use.

## Typography

Display face, text face, and why they pair. Then the hierarchy: role, size, weight, line height, where it appears. Body line length (60 to 75 characters).

## Layout

Grid or column model, max width, section rhythm (the `xl` spacing between sections), how the layout changes on a phone.

## Elevation & Depth

Shadows, tonal layers or borders: which one this system uses to separate surfaces, with exact values. If it is flat, say so and say how depth is shown instead.

## Shapes

Corner radius strategy, borders, any recurring silhouette.

## Motion & Micro-interaction

Durations, easing, what moves and what never moves. Hover and focus behavior.

## Voice & Content Strategy

How the brand writes: headline style, sentence length, words it uses and words it bans, how it states proof. Taken from the brand's own copy or the competitors studied, not invented.

## Components

For each component in the front matter: a character line, then shape, color, states (hover, focus, disabled), padding.

## Do's and Don'ts

- **Do** ...
- **Don't** ...
````

## Writing rules

- Lead with the description, put the value in parentheses: "softly rounded corners (4px)".
- Say where and why, not only what: "Line (#d9d4c7): hairline dividers between sections, never as a card border".
- One to three named rules per section (`**The <Name> Rule.**`). Agents follow a named rule more reliably than a loose bullet.
- One source of truth: a value lives in the front matter; prose names the token and never restates a different value.
- Do's and Don'ts are concrete and checkable ("Don't put the signal color on more than one element per screen"), and each traces to the references, the brand, or the user's choice.
- Logo: describe the files and their use in Overview or Components and keep the files beside `DESIGN.md` (for example `brand/logo.svg`), referenced by relative path.

## Lint

```bash
npx -y @google/design.md@0.4.0 lint DESIGN.md
```

It reports broken token references, unknown keys, section order and text contrast below WCAG AA (4.5:1) for each component. Fix every `error` and every contrast warning. An `orphaned-tokens` warning for a color used only for borders or dividers (no component prop holds a border) is expected; other warnings get fixed unless deliberate, with the reason written in the file.
