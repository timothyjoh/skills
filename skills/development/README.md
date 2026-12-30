# Development

Delegating work to project agents and collecting their results, explaining and reviewing code changes, choosing a browser for web work, testing in the Brave browser, checking AI plan usage, and running authorized security tests with Decepticon.

## Model-invoked

- **[t3-handoff](./t3-handoff/SKILL.md)**: Hand off a task to a registered T3 Code project, follow its progress reports, and collect the agent's result.
- **[t3-report](./t3-report/SKILL.md)**: Send progress reports from a delegated T3 session back to the coordinator that started it.
- **[explain-pr](./explain-pr/SKILL.md)**: Explain a PR or commit range as a staff-engineer brief, with every code link checked against the pinned commits.
- **[pick-browser](./pick-browser/SKILL.md)**: Choose the browser for a web task: headless `blood-browser` for public pages, Ardia for sign-ins, the T3 Code browser only for testing the app being built.
- **[brave-browser](./brave-browser/SKILL.md)**: Do browser work in Brave, through Claude in Chrome, when the request names Brave.
- **[check-usage](./check-usage/SKILL.md)**: Check AI plan usage, limit resets and renewal dates for Claude, ChatGPT and Gemini in your own signed-in browser.
- **[decepticon](./decepticon/SKILL.md)**: Plan, configure, and run authorized security tests with BitterSecurity/Decepticon (Docker stack, RoE gates, pentest and planning modes, MCP bridge).
