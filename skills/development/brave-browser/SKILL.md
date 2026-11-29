---
name: brave-browser
description: Route browser work to Tim's Brave browser through the Claude in Chrome extension, not the T3 Code built-in browser or another connected Chrome. Use when the user names Brave as the browser, for example "do this in Brave", "use the Brave browser", "test in Brave", "open it in Brave", "check this in Brave", "log in with Brave", or "in Brave, go to ...". Not for requests that name no browser or name another one.
---

# Brave browser

Brave runs the Claude in Chrome extension, so its tools are the `mcp__claude-in-chrome__*` tools. Several browsers can be connected to the extension at the same time, and their names do not always say which one is Brave. This skill selects Brave before the first browser action, then follows the Claude in Chrome rules.

When the user names Brave, do not use these for the task:

- the T3 Code built-in browser (`preview_*` tools)
- the built-in Claude browser (`mcp__Claude_Browser__*`)
- `agent-desktop` or computer use on the Brave window

## 1. Load the Chrome rules

Call the Skill tool with `anthropic-skills:chrome-browser` before the first browser step. It covers tab handling, site permissions, dialogs, GIFs, console logs and when to stop. Follow it for the rest of the task.

If that skill is not available in this host, read on and apply the same rules: work in a new tab, avoid dialogs, and stop after two or three failed attempts.

## 2. Load the tools in one call

```
ToolSearch with query "select:mcp__claude-in-chrome__list_connected_browsers,mcp__claude-in-chrome__select_browser,mcp__claude-in-chrome__switch_browser,mcp__claude-in-chrome__tabs_context_mcp,mcp__claude-in-chrome__tabs_create_mcp,mcp__claude-in-chrome__tabs_close_mcp,mcp__claude-in-chrome__navigate,mcp__claude-in-chrome__computer,mcp__claude-in-chrome__read_page,mcp__claude-in-chrome__javascript_tool"
```

Add `read_console_messages` and `read_network_requests` for testing, `form_input` for forms, and `gif_creator` for recordings. If no `mcp__claude-in-chrome__*` tools exist and only `enable__mcp__claude-in-chrome` is present, call it first. If neither exists, tell the user the extension is not connected and stop.

## 3. Select Brave

Call `list_connected_browsers`, then match on the `name` field without regard to case:

| Result | Action |
|---|---|
| One browser has "brave" in its name | Call `select_browser` with its `deviceId`. Do this even when another browser shows `inUse`. |
| More than one has "brave" in its name | Ask with AskUserQuestion: one option per Brave entry (name, platform, `deviceId`), entries with `onThisComputer` or `isLocal` first. Select the answer. |
| None has "brave" in its name, one shows `inUse` | Keep it and go to step 4. The check there tells you whether it is Brave. If it is not, call `switch_browser` as in the next row. |
| None has "brave" in its name, none in use | Call `switch_browser`. Before the call, tell the user: "Click Connect in the extension in Brave, and name the browser Brave." |

A name typed at Connect can show in the `switch_browser` result ("Selected browser ...") but not in `list_connected_browsers` during the same session (seen 2026-11-29). Trust the step 4 check, not the name.

Never pick a browser by guessing from the platform or the order of the list.

## 4. Confirm it is Brave

Call `tabs_context_mcp`, open a new tab with `tabs_create_mcp`, and navigate to the task's first URL. Before you act on the page, run this with `javascript_tool`:

```js
({ brave: navigator.brave ? await navigator.brave.isBrave() : false,
   brands: navigator.userAgentData?.brands?.map(b => b.brand) })
```

`brave` is the answer. `brands` includes "Brave" in Brave and is a second sign.

- `brave` is `true`: continue.
- `brave` is `false`: the selected browser is not Brave. Do not continue the task. Tell the user which browser name was selected, and go back to step 3 with `switch_browser`.
- The call is refused or the page does not allow scripts: say that you could not confirm Brave, give the selected browser name, and continue only if the name has "brave" in it.

## 5. Do the task

Do the task with the Claude in Chrome tools, under the rules from step 1. For "test in Brave":

- Navigate to the URL the user gave, or the project's running dev server. Do not start a server to show a static HTML file; use a `file://` URL.
- Read console errors with `read_console_messages` and a `pattern`, and failed requests with `read_network_requests`.
- Report what you checked, what passed, and what failed, with the console or network lines as evidence.

Close the tabs you opened before you reply, unless the user wants them kept.

## Later in the session

Brave stays selected for the rest of the session. If the user later names a different browser ("now try Chrome"), call `list_connected_browsers` and select that one the same way. If a tool reports that the browser disconnected, say so and stop; do not fall back to another browser without asking.
