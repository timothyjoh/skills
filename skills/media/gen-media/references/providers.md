# Provider commands

Read the section for the provider you are about to use. Each one is set up by the user; this file only finds and calls it.

## Contents

- [kie.ai](#kieai)
- [poyo.ai](#poyoai)
- [fal.ai](#falai)

## kie.ai

Official skill `kie-models`, installed with `npx skills add https://kie.ai -g` (into `~/.agents/skills/kie-models/`; without `-g`, into the project's `.agents/skills/`). Its `SKILL.md` is in Chinese; `references/en.md` beside it is the English version. Needs Node 18 or newer and `KIE_API_KEY`. Failed tasks are not charged.

Find the CLI:

```bash
ls ~/.agents/skills/kie-models/scripts/kie-cli.mjs .agents/skills/kie-models/scripts/kie-cli.mjs 2>/dev/null
```

Call it (`$KIE` is the path found above):

```bash
node "$KIE" list --task "Text to Image"         # also "Image to Image", "Image to Video", "Text to Speech", music tasks; --q <keyword>
node "$KIE" doc <model_id>                       # schema: required fields and their values
node "$KIE" price <keyword>
node "$KIE" run <model_id> --input '{"prompt":"..."}' --out assets/generated/<slug>.png
node "$KIE" status <task_id> --wait 15 --out assets/generated/<slug>.mp4
node "$KIE" balance
```

Video and music runs return a task id; poll with `status`. Read `references/en.md` in the installed skill for input file uploads (product photos) before an image-to-image or image-to-video call.

## poyo.ai

No official skill; use its MCP, or its REST API with `POYO_API_KEY`. Failed tasks are not charged.

MCP setup for Claude Code (the user runs this, with `POYO_API_KEY` exported in the shell that starts the client):

```bash
claude mcp add --transport http poyo https://api.poyo.ai/mcp --header "Authorization: Bearer $POYO_API_KEY"
```

With the MCP, use its tools to search models, check a price, submit, and poll (`poyo_list_jobs`, `poyo_upload_file` and others; the tool list is the reference).

Without the MCP, every model has a schema and price file at `https://poyo.ai/models/<model-id>/llms.txt` (index of models: `https://poyo.ai/llms.txt`). Then:

```bash
curl -s https://api.poyo.ai/api/generate/submit -H "Authorization: Bearer $POYO_API_KEY" \
  -H "Content-Type: application/json" -d '{"model":"<model-id>","input":{"prompt":"..."}}'
curl -s https://api.poyo.ai/api/generate/status/<task_id> -H "Authorization: Bearer $POYO_API_KEY"
```

Download the result URL from the status response with plain `curl -o` and no auth header.

## fal.ai

Two routes; use whichever is set up.

- **MCP** (browser sign-in, no key): the user runs `curl -fsSL https://fal.ai/mcp/install.sh | bash`. Use its tools to search models, read schemas, run, and fetch results.
- **genmedia CLI** with `FAL_KEY`: install from genmedia.sh (`curl https://genmedia.sh/install -fsS | bash`), then:

  ```bash
  genmedia models "product photo" --json
  genmedia schema <endpoint_id> --json
  genmedia run <endpoint_id> --prompt "..." --json --download assets/generated/
  genmedia run <endpoint_id> --prompt "..." --async --json      # video, audio
  genmedia status <endpoint_id> <request_id> --result --download assets/generated/ --json
  ```

fal's own skills (`fal-ai-community/skills`, MIT) add prompt guidance per model family and use-case recipes (`commercial` for product shots and ads, `marketing` for campaign variants). If they are installed, call the Skill tool with the matching one for prompt craft, and keep this skill's saving and checking steps.
