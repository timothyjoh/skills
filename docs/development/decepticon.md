## What it does

Guides planning, setup checks, and authorized security testing with [BitterSecurity/Decepticon](https://github.com/BitterSecurity/Decepticon), a local Docker-backed autonomous pentest and red-team agent. It maps goals to the right Decepticon mode and workflow, checks local runtime prerequisites, and gives exact CLI, slash, and MCP commands.

The defining constraint: Decepticon runs active exploit chains, not passive scans. The skill checks prerequisites without overwriting local config, requires explicit target authorization and a bounded `plan/roe.json` scope before active testing, and steers sensitive or company apps toward non-production environments and approved LLM endpoints.

## When to reach for it

The agent reaches for it when you ask to run Decepticon, set up a Decepticon pentest or red-team run, draft a Decepticon Rules of Engagement file, check Decepticon's Docker stack, or connect it via MCP. It is not for static code review, dependency scanning, or targets you do not have permission to test.

## Prerequisites

- Docker Engine (or Colima / Docker Desktop) with Compose v2, at least 8 GiB RAM (16 GiB recommended).
- The `decepticon` launcher installed and configured through `decepticon onboard`.
- Written authorization and a non-production target before running `/mode red`.

## Picking a testing mode

The skill routes you to the lightest mode that fits the job:

- **Plan-only (`/mode plan`):** zero active traffic. Uses Soundwave to generate threat profile, abort, data-handling, and candidate RoE documents for security sign-off.
- **Black-box pentest (`--workflow pentest`):** external testing against one authorized staging or local host.
- **Grey-box / authenticated testing (`--workflow pentest` or `--workflow vulnerability-research`):** seed the engagement workspace with API specs or source plus two synthetic tenant logins so the agent focuses on cross-tenant IDOR, RBAC, and business logic.
- **MCP bridge (`decepticon mcp serve`):** connect Claude Code or Codex to inspect runs, stream transcripts, and pull SARIF summaries.
- **Red + Blue (`/mode red` and `/mode blue`):** test whether active attacks actually produce local sensor alerts and telemetry.

## Scope and authorization

Every active run is gated by `plan/roe.json` inside `~/.decepticon/workspace/<engagement>/`. Planning mode can draft a candidate (`plan/roe-authorized.json`), but agents cannot write or broaden `plan/roe.json` themselves; an operator reviews and imports it with `/scope import <file> --confirm`.

## Common questions

**Why not just run `decepticon skill install` instead?** Decepticon ships its own larger operator skill geared toward deep MCP control and internals. This skill stays lightweight, adds prerequisite checks for local Docker/Colima setups, and puts authorization, non-production targeting, and LLM data-flow checks up front.

**Does quitting the CLI stop the containers?** No. Leaving the interactive CLI keeps Postgres, Neo4j, LiteLLM, LangGraph, and the sandbox warm. Run `decepticon stop` when you are done to reclaim RAM.

## It's working if

- Prerequisite checks verify Docker, the `decepticon` binary, and `~/.decepticon/.env` before trying to launch a stack.
- No active testing starts without explicit confirmation of the non-production target, exclusions, and RoE.
- For security sign-off prep, the agent recommends `/mode plan` first rather than firing active traffic.
- Reports distinguish verified findings in `findings/` and `report/` from untested or blocked surfaces.
