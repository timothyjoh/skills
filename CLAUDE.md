Skills are organized into bucket folders under `skills/`:

- `knowledge/`: turning sources (YouTube channels, playlists, transcripts, web pages) into knowledge an agent can work with
- `writing/`: explaining things, to a lost reader or with a picture, coaching writing that has to tell a story, turning a problem into a step-by-step reveal page, writing and directing a short video story or a long documentary, and adapting a written source into a screenplay
- `design/`: brand design systems (`DESIGN.md`) and the pages built on them: design systems from references, landing pages, fast-talk decks, and reviewing the screens of an existing app
- `media/`: producing audio, images, narrated walkthroughs and videos: local image generation, routing to paid image and video services, TTS engines and timed narration, multi-voice stories, browser tours, social images, product demos, side-by-side video builds, and the filmmaker skills for short AI films (`media/filmmaker-library/` holds source prompt packs and is not a skill)
- `development/`: delegating coding work and collecting results from project agents, and explaining and reviewing code changes, and explaining and reviewing code changes

Every bucket is promoted: every skill must have a reference in the top-level `README.md` and an entry in `.claude-plugin/plugin.json`'s `skills` array (the Claude Code plugin ships the whole set). If a beta or retired bucket is ever needed, add it here and exclude it from both.

Install commands are copied verbatim from [.agents/install-block.md](./.agents/install-block.md). `.claude-plugin/marketplace.json` makes the repo its own single-plugin marketplace, which is the documented route here (this plugin is not in Claude Code's official marketplace). Run `claude plugin validate . --strict` after touching either manifest.

Each skill entry in the top-level `README.md` must link the skill name to its `SKILL.md`.

Each bucket folder has a `README.md` that lists every skill in the bucket with a one-line description, with the skill name linked to its `SKILL.md`. Bucket `README.md`s and the top-level `README.md` group entries into **User-invoked** and **Model-invoked**, omitting a group that is empty.

Every skill also has a human-facing docs page at `docs/<bucket>/<skill-name>.md`, following [.agents/writing-docs.md](./.agents/writing-docs.md): **What it does**, **When to reach for it**, **Common questions**, **It's working if**.

Every `SKILL.md` is either user-invoked (`disable-model-invocation: true` plus `policy.allow_implicit_invocation: false` in `agents/openai.yaml`, reachable only by the human; its description is a one-line human-facing summary) or model-invoked (model- or user-reachable; its description keeps rich trigger phrasing so auto-invocation fires). Every skill carries an `agents/openai.yaml` beside its `SKILL.md` with `interface.display_name` and `interface.short_description` for Codex. A skill that needs another skill says so with an explicit instruction to call the Skill tool with its name; a user-invoked skill can never be reached that way, so phrase that as an instruction for the human to run it.

Skills that ship scripts keep them inside the skill folder (`scripts/`, `workflow/`) and reach them relative to `SKILL.md`, never via a path outside the skill. A skill must work when its folder is copied or symlinked anywhere.

To (re)link every skill into the local harness skill directories (`~/.claude/skills`, `~/.agents/skills`), run `scripts/link-skills.sh`. Each entry is a symlink into this repo, so a `git pull` keeps installed skills current; re-run the script after adding, removing, or renaming a skill. On Windows, run it from Git Bash with Developer Mode on: it makes native symlinks and stops if it cannot, never folder copies.

`~/.agents/skills` is the installed source of truth for Tim's global skills (decision 2026-09-24, `~/wrk/aos/decisions/log.md`). Skills from this repo are symlinks there that point back here, so edit them in this repo. Every `~/.claude/skills` entry must be a symlink. Never make a real-directory copy of a skill, in `~/.claude/skills`, another repo, or under a new name.

Sync: this repo must stay in step with GitHub on every machine Tim uses (work Mac, Compy-z13 on Windows, Linux machines later). Claude Code does it through hooks in `.claude/settings.json`: `scripts/sync-upstream.sh session` and `prompt` pull from `origin`, and `push` (Stop hook) pushes committed commits. The script never commits for you, so commit finished work. Other agents: run `scripts/sync-upstream.sh session` before you read files, and `scripts/sync-upstream.sh push` after you commit. If it prints anything, tell Tim.

Releases use changesets: add one under `.changeset/` with every user-visible change; the release workflow opens a version PR, and `npm run version` keeps `.claude-plugin/plugin.json`'s version in sync with `package.json`.

A skill written by someone else carries an `origin` block under `metadata` in its `SKILL.md` frontmatter with two keys: `author` and `url` (the post or repository it came from, whichever is the better pointer). The README and docs entries name the author too. This is the credit; it does not change who maintains the copy here.

Vendored third-party skills carry an `ORIGIN.md` naming the upstream commit and license, and are kept byte-identical to upstream: never edit them in place, re-vendor instead. They are exempt from the em-dash rule below.

Skills that depend on a sibling skill's script (storytime, narrate-doc and browser-tour on tts-voice, explainer-video on narrate, product-demo on explainer-video) resolve it relative to their own folder (`../<skill>/scripts/`), so the dependency holds wherever the bucket is installed as a set; each such `SKILL.md` names the dependency under Prerequisites and offers an environment-variable override. Secrets never go in a file: a script that needs a credential reads it from an environment variable and fails with the variable's name when it is missing.

No em-dashes anywhere in this repo's prose (`SKILL.md` files, docs, `README.md`, `CHANGELOG.md`, changesets, code comments). Where a sentence reaches for one, rewrite it with a comma, colon, period, parentheses, or a conjunction.

When changing skills or their generators, apply [.agents/skill-quality.md](./.agents/skill-quality.md). Use [.agents/skill-evaluation.md](./.agents/skill-evaluation.md) for focused behavioral checks.
