---
"timothyjoh-skills": minor
---

Add `pick-browser`, a model-invoked development skill that chooses the browser for a web task when the request names none.

- Public pages go to `blood-browser` (headless); sign-ins, forms and live web apps go to Ardia; the T3 Code browser is only for testing the running web app being built in the current T3 session. If Ardia fails, the agent stops and says so.
- Checks the HTTP status, final URL and content of each `blood-browser` read, because a 403, a 404 and a sign-in form all exit 0.
- Keeps the user's cookies and tokens out of `blood-browser`.
