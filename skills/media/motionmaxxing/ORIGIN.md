# Origin

Vendored from a third-party repository.

| | |
|---|---|
| Upstream | https://github.com/Tejashmakwana/motionmaxxing, the repository root |
| Author | Tejas Makwana ([@makwanatejas170](https://x.com/makwanatejas170)) |
| Commit | `8c8ec0f2a6f6c9a0da15cd24f7b1298ab298368c` (2026-10-06) |
| License | Apache-2.0, see `LICENSE`, retained as the license requires |
| Vendored on | 2026-12-29 |

Files taken: `SKILL.md`, `LICENSE`, `NOTICE`, `examples/`, `library/`, `references/`, `runtime/`, `scripts/`, `studies/`, `taste/` and `templates/`, byte-identical. Not taken: `docs/` (19 MB of demo media), `README.md` and `install.sh`. `agents/openai.yaml` and this file are local additions.

## Why it is here

It is a rule book against films that look made by AI: an idea only this subject could own, timing measured from professional work, a list of things never to ship, and scripts that check the finished film.

## Know before you use it

The bundled parts keep their own licences, listed in `NOTICE`. GSAP (`runtime/vendor/gsap.min.js`) is under GreenSock's no-charge licence, which is not open source.

`taste/verdicts.md` holds the author's reactions to films, although the skill calls them "this user's own verdicts". The skill also tells the agent to add your reactions to that file. Do not let it: that edits a vendored file. Keep your reactions in the film's own folder.

## Keeping it current

Do not edit these files in place. A local edit is invisible to the next person who compares against upstream, and it is lost the next time the skill is refreshed. This repo's no-em-dash rule does not apply to vendored files. To refresh, copy the same files from a newer upstream commit over this folder (keep the local additions named above), and update the table.
