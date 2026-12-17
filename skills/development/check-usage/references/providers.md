# Provider pages

Where each service shows usage and renewal, and the words that mark each fact. Verified 2026-12-17 on one account per service (Claude Ultra, ChatGPT Pro 100, Google AI Pro). Other plans can show other meters: record what the page shows.

## Claude (claude.ai)

| Fact | URL | Look for |
|---|---|---|
| Usage meters | `https://claude.ai/settings/usage` | Section "Your usage": plan name, then one block per meter ("This week", and on some plans a session or per-model meter) with "Resets <day> <time>" and a percent. A status line such as "On track..." sits above. |
| Limit resets | same page | "Limit resets": count available, the model it applies to, "All expire <date>". |
| Usage credits | same page | "Usage credits": dollar amount. |
| Renewal | `https://claude.ai/settings/billing` | Section "<Plan> plan": "Your subscription will auto renew on <date>." |

Notes:

- The first read after opening often returns only the sidebar. Wait, then read the full page. In Ardia, the second plain `read` can answer "unchanged since last read"; use `read --full`.
- The page text starts with the sidebar (recent chats, projects, the user's display name). Take the text from the "Usage" heading onward.
- "Resets Wednesday 9:00 AM" names a weekday only; "Now: day N of 7" confirms which week. Turn it into a date.
- The billing page lists payment cards and invoices below the plan section. Take only the plan section.

## ChatGPT (chatgpt.com)

| Fact | URL | Look for |
|---|---|---|
| Plan | `https://chatgpt.com/settings/usage?tab=overview` | "Your plan": plan name and price. |
| Usage meters | same page | "Plan limits": one block per meter ("Weekly limit", and on some plans a 5-hour limit) with "Resets in <Nd Nh>" and "<N>% left". Limits are shared across ChatGPT and Codex. |
| Limit resets | same page | "Usage limit resets": count "Available", type ("Full reset"), "Expires <date>". |
| Credits | same page | "Credits": "<N> credits remaining". Below it, "Connected App Limits" lists caps the user set per app: not plan meters, leave them out. |
| Renewal | `https://chatgpt.com/settings/billing` | Under the plan name: "Your plan auto-renews on <date>". |

Notes:

- Settings also open as `https://chatgpt.com/#settings/Account`, which redirects to `/settings/account`. The Account tab shows only the plan name.
- The usage page reports "left", not "used". Convert for the table: used = 100 minus left.
- The billing page shows billing name, email, address, and transaction history. Take only the plan line and the renewal line.
- The usage page says a subscription bought in a mobile app is managed there. Then the renewal date may not be on the web billing page: write "not shown" (not verified).

## Gemini (gemini.google.com)

| Fact | URL | Look for |
|---|---|---|
| Usage meters | `https://gemini.google.com/usage` | Heading "Usage limits", a plan badge (for example "PRO"), then "Current usage ... <N>% used Resets at <time>" (a short rolling window; the page does not name its length) and "Weekly limit Resets <date> at <time> <N>% used". |
| Extra usage | same page | "Usage settings": "Extra usage On/Off". |
| Plan | `https://one.google.com/` | "Current plan", then the plan name split over several lines ("Google AI", "Pro", "(5 TB)"), then "Member since". Read the lines after "Current plan", not one matching line. |
| Renewal | `https://play.google.com/store/account/subscriptions` | "Active": "Google One ... Next payment: <price> on <date>". |

Notes:

- In the Gemini app the same page is under "Settings & help", then "Usage limits". "Manage subscription" in that menu leads to Google One.
- `https://one.google.com/settings` lists only management links, not the plan. Use the Google One home page.
- Signed out shows a "Sign in" button in Gemini, and Google One redirects to an account chooser at `accounts.google.com` that lists accounts as "Signed out". Ask the user to sign in.
- With several Google accounts, the pages show the first signed-in account. Google Workspace accounts get Gemini through their organization and may have no Google One or Play subscription: write "managed by organization" if the page says so (not verified).
- A plan bought through Apple appears in the Apple ID subscriptions, not on Google Play: write "not shown" (not verified).
