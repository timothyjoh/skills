## What it does

`fframes-video` builds programmatic videos in Rust with [fframes](https://github.com/dmtrKovalenko/fframes): a video is a Rust crate, and every frame is an SVG tree that a function returns. It plans the motion before writing code, scaffolds a project with `cargo fframes new`, opens a live preview window where you right-click a frame to leave a comment, checks frames and contact sheets from the command line, mixes the audio, and renders an MP4. It is vendored unmodified from the fframes repository by Dmitriy Kovalenko under MIT; see the skill's `ORIGIN.md`.

The defining constraint: the crate is the video. Every cut, caption, grade and audio level lives in the Rust code and `media/`, so one `render` command rebuilds the film. It does not compose or patch the video with ffmpeg or helper scripts, and when fframes cannot do something you asked for, it tells you instead of working around it.

## When to reach for it

The agent reaches for it when you ask for an fframes video, a motion graphic or promo built in Rust, or a change to an existing fframes project. For a narrated explainer in one of the 23 styles, use `explainer-video`; two of its styles build here, and any other does when you ask for it "with fframes": that skill writes the script and the narration and hands the build to this one. Its style catalogue says which engine each style uses.

## Prerequisites

Rust from rustup, plus the system libraries fframes's ffmpeg is built with (on macOS, `pkg-config`, `ffmpeg`, `x264`, `x265`, `opus`, `nasm` and `ninja` from Homebrew). A project's first build takes about half a minute on an M5 Pro once the crates are downloaded, and its `target/` folder takes about 2 GB. On Windows it needs a prebuilt FFmpeg 9 shared build and LLVM.

## The review loop

The first cut opens in the preview window. You watch it with sound, right-click a frame to comment or right-drag to draw, and press Enter; the agent reads each comment with its frame number and a picture, makes the change, and reopens the revised cut. Without a window, it checks contact sheets (`strip`), full-size frames (`frame`), layout and pop-in problems (`inspect`) and loudness (`audio analyze`) itself.

## Common questions

- **Is this the same skill as `npx skills add https://fframes.studio`?** Yes, at a fixed upstream commit. Install one or the other, not both, or the agent sees the skill twice.
- **How do I get a newer version?** This copy is refreshed by re-vendoring from upstream; `ORIGIN.md` names the commit it came from.

## It's working if

- The first cut opens in a preview window with sound, and a comment you leave there comes back as a change.
- Running `render` again with no edits gives the same film.
- The film has no template leftovers: the layout, colours, fonts and text were designed for your video.
- The report gives the MP4's path and duration, checked with `ffprobe`.
