---
name: decepticon
description: Plan, configure, and run authorized security tests with BitterSecurity/Decepticon (Docker-backed autonomous red-team and pentest agent). Use when the user asks to run Decepticon, pentest or red-team an app with Decepticon, draft a Decepticon scope or Rules of Engagement (plan/roe.json), troubleshoot or check the Decepticon Docker stack, or connect Decepticon via MCP. Not for passive code review, static linting, or unauthorized targets.
---

# Decepticon

Lightweight operator guide for running [BitterSecurity/Decepticon](https://github.com/BitterSecurity/Decepticon) locally against authorized, non-production application targets.

## 1. Check prerequisites first

Before starting an engagement or troubleshooting, verify the local runtime without reinstalling or overwriting existing config:

```bash
docker info --format '{{.ServerVersion}}'
which decepticon && decepticon --version
test -f "${DECEPTICON_HOME:-$HOME/.decepticon}/.env" && echo "env ok" || echo "needs onboard"
```

- **Docker daemon stopped (Colima on macOS):** start it with `colima start`. Decepticon needs at least 8 GiB RAM (16 GiB recommended for Neo4j plus the Kali sandbox; example resize: `colima stop && colima start --memory 16 --cpu 4`).
- **Launcher missing:** hand off the official installer to the user (`curl -fsSL https://decepticon.red/install | bash`, installs `~/.local/bin/decepticon` and `~/.decepticon/`).
- **`.env` missing:** hand off `decepticon onboard` to the user. It is interactive and configures LLM auth (API keys, Azure OpenAI / Bedrock / Vertex, Claude or ChatGPT OAuth, or local Ollama) and model profiles.
- **Stack health:** run `decepticon doctor` or `decepticon status`. Tail logs with `decepticon logs langgraph` or `decepticon logs litellm`.

## 2. Authorization and safety gates

Never skip these checks before launching active traffic (`/mode red` or `decepticon start`):

1. **Confirm explicit authorization and target environment.** Default to local dev, isolated staging, or disposable preview environments. Refuse production targets unless the user explicitly confirms written approval and a bounded maintenance window.
2. **Keep `plan/roe.json` tight.** Include only exact authorized hostnames or IPs, and explicitly list exclusions (production subdomains, shared cloud infra, third-party SSO/IdP hosts). Decepticon enforces `plan/roe.json` at runtime and hard-blocks out-of-scope calls.
3. **Check LLM data exposure.** HTTP responses, headers, and files placed in the engagement workspace are sent to the configured LLM provider. For company or sensitive apps, recommend an enterprise endpoint (Azure OpenAI, Bedrock, Vertex) or local Ollama, and use synthetic test tenants only.
4. **Never start active testing silently.** Confirm the target, workflow, exclusions, and RoE with the user before entering `/mode red`.

## 3. Pick the right mode and workflow

Choose the lightest pattern that answers the user's question:

| Goal | How to run | Notes |
|---|---|---|
| Threat model and sign-off packet (zero active traffic) | Launch `decepticon`, switch to `/mode plan` | Soundwave drafts 7 planning docs (`threat-profile.json`, `conops.json`, `deconfliction.json`, `contact.json`, `data-handling.json`, `abort.json`, `cleanup.json`) and a candidate `plan/roe-authorized.json`. Cannot run offensive tools or edit `plan/roe.json`. |
| Black-box web app pentest | `decepticon start --workflow pentest` | Tests external surface, auth/session flaws, misconfigurations, and injection against a single authorized host. |
| Grey-box / authenticated multi-tenant testing | Seed workspace, then `decepticon start --workflow pentest` (or `--workflow vulnerability-research`) | Place OpenAPI specs, route maps, or repo slices plus credentials for two synthetic tenants in `~/.decepticon/workspace/<engagement>/`. OPPLAN uses provided context to skip blind discovery and focus on IDOR, cross-tenant isolation, RBAC, and business logic. |
| Full adversary simulation | `decepticon start --workflow red-team` | Multi-stage kill chain across authorized targets; heavier and noisier than `pentest`. |
| Coding-agent integration (MCP) | `decepticon start`, then register `decepticon mcp serve` | Lets Claude Code or Codex inspect state, stream transcripts, and pull graph/SARIF findings. |
| Defensive / telemetry validation | Pair `/mode red` with `/mode blue` | Connects a local Blue Cell sensor to check whether real attacks trigger alerts and audit logs. |

Available execution workflows: `pentest`, `red-team`, `bug-bounty`, `vulnerability-research`.

## 4. Common commands

### Host CLI

```bash
decepticon onboard                          # Interactive auth and model profile setup
decepticon doctor                           # Read-only install and service diagnostics
decepticon status                           # Running service status (--json for scripts)
decepticon                                  # Start core stack and open interactive CLI
decepticon start --workflow pentest         # Launch with a specific execution workflow
decepticon --continue                       # Continue the latest session
decepticon --resume                         # Pick a saved engagement thread
decepticon logs langgraph                   # Stream agent server logs
decepticon stop                             # Stop Docker stack (CLI exit leaves it running)
decepticon update                           # Update launcher and container images
```

### Interactive CLI slash commands

- `/mode plan` / `/mode red` / `/mode blue`: switch modes (switching never broadens scope).
- `/scope import <file> --confirm`: import an operator-reviewed RoE JSON into an engagement that lacks `plan/roe.json`.
- `/model` / `/status`: switch LiteLLM model route or inspect connections.
- `/sessions` / `/resume`: list or resume threads; `/new` starts a fresh thread in the same engagement.
- `/quit` or `/exit`: leave the TUI while keeping Docker services warm.

### MCP bridge (optional)

Start the stack first (`decepticon start`), then register the stdio bridge:

```bash
claude mcp add --scope user decepticon -- decepticon mcp serve
codex mcp add decepticon -- decepticon mcp serve
```

Note: `decepticon_engagement_findings` reads `graph.json` (summary/SARIF) when present; canonical markdown findings live on disk under the workspace. For Decepticon's own version-matched agent skill, run `decepticon skill install` (it skips existing skills unless `--force` is passed).

## 5. Workspace layout

Engagements live under `${DECEPTICON_HOME:-$HOME/.decepticon}/workspace/<engagement>/`:

- `plan/roe.json`: operator-approved scope and time window (immutable to agents).
- `plan/opplan.json`: execution orchestrator task DAG.
- `findings/`: verified findings and evidence artifacts.
- `report/`: finding reports and coverage summary (including negative results and untested surfaces).

## 6. Verification and wrap-up

After an engagement or setup check:

- Confirm `decepticon doctor` passes with no unhealthy core services (`litellm`, `langgraph`, `postgres`, `neo4j`, `sandbox`).
- Summarize verified findings from `findings/` and `report/`, calling out untested surfaces and blocked objectives rather than assuming full coverage.
- Remind the user to run `decepticon stop` when finished so Neo4j, Postgres, and the sandbox do not sit idle consuming VM RAM.
