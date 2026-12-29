## What it does

`ui-perspective-shots` films a web app's real interface from an angle, with a shallow focus and one steady camera move, and gives you a launch video and a set of stills. It was written by [Pritam Paul](https://github.com/pritamux/ui-perspective-shots). One line of its header is quoted here so that it loads; the rest is unchanged.

The defining constraint: it captures the running page and films that. Your interface is never redrawn, so text, fonts and colours are exact at any size.

## When to reach for it

The agent reaches for it when you ask for tilted or angled shots of a screen, a feature announcement video, or stills of an interface. For an iPhone app on a 3D phone, use [app-3d-video](./app-3d-video.md). For a narrated walk through a product, use `product-demo`.

## Prerequisites

Node, `ffmpeg`, Chrome and an app that runs in the browser.

## What our demo showed

We filmed one real hand of our card game Spades, from bid to win, as a 16 second video and eight 4K stills. The camera rules (one angle, one direction, constant speed, hard cuts) worked as written. The kit is made for pages with headings and rows of text, so a game needed changes:

- **Capture:** it waits for a main heading and saves one page per address. States you reach by playing need a custom capture.
- **Angle:** the standard spin lays cards and other upright pictures on their sides. About half as much spin worked.
- **Sharpness:** tilted edges came out stepped until the page was drawn at twice its size.
- **Large stills:** a 4K still lost half its page without an error. Look at every still.
- **Sound:** the kit makes silent video.

## Common questions

**Can it show screens that need a login or live data?** It films whatever page the agent can open and capture. Use sample data for anything private.

## It's working if

- Every word and number in the film matches the real app.
- The camera moves one way at one speed, and cuts land while something is moving.
- You get stills as well as the video.
