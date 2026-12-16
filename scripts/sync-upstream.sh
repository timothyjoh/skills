#!/bin/bash
# Keep this skills checkout in step with GitHub on every machine.
# Adapted from timothyjoh/aos scripts/sync-upstream.sh.
#
# Usage: scripts/sync-upstream.sh [session|prompt|push]
#   session  always fetch (Claude Code SessionStart hook, or run by hand)
#   prompt   fetch at most every SKILLS_SYNC_INTERVAL seconds (default 300)
#            (Claude Code UserPromptSubmit hook)
#
# Safe by design:
#   - behind only        -> git merge --ff-only (git refuses if a dirty file would be overwritten)
#   - behind and ahead   -> git rebase, only with a clean tree; aborts on conflict
#   - anything else      -> report, change nothing
# Prints nothing when already up to date. Always exits 0 so it never blocks a prompt.

mode="${1:-session}"
interval="${SKILLS_SYNC_INTERVAL:-300}"

repo="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
cd "$repo" 2>/dev/null || exit 0
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0
gitdir="$(git rev-parse --absolute-git-dir)"

say() { echo "skills sync: $*"; }

if [ "$mode" = "prompt" ]; then
  now="$(date +%s)"
  last="$(cat "$gitdir/skills-sync-stamp" 2>/dev/null || echo 0)"
  [ $((now - last)) -lt "$interval" ] && exit 0
fi

lock="$gitdir/skills-sync.lock"
if ! mkdir "$lock" 2>/dev/null; then
  if [ -n "$(find "$lock" -maxdepth 0 -mmin +2 2>/dev/null)" ]; then
    rmdir "$lock" 2>/dev/null
    mkdir "$lock" 2>/dev/null || exit 0
  else
    exit 0
  fi
fi
trap 'rmdir "$lock" 2>/dev/null' EXIT

date +%s >"$gitdir/skills-sync-stamp"

for f in rebase-merge rebase-apply MERGE_HEAD CHERRY_PICK_HEAD; do
  if [ -e "$gitdir/$f" ]; then
    say "skipped, a merge or rebase is in progress. Finish it first."
    exit 0
  fi
done

branch="$(git symbolic-ref --quiet --short HEAD)" || { say "skipped, HEAD is detached."; exit 0; }
upstream="$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null)" || exit 0
remote="${upstream%%/*}"

export GIT_TERMINAL_PROMPT=0
export GIT_SSH_COMMAND="${GIT_SSH_COMMAND:-ssh -o ConnectTimeout=5 -o BatchMode=yes}"
if ! fetch_err="$(git fetch --quiet "$remote" 2>&1)"; then
  [ "$mode" = "session" ] && say "could not fetch $remote, working from the local copy. ${fetch_err%%$'\n'*}"
  exit 0
fi


# In push mode, push committed local commits once nothing is waiting upstream.
finish() {
  if [ "$mode" = "push" ]; then
    b="$(git rev-list --count "HEAD..$upstream" 2>/dev/null || echo 1)"
    a="$(git rev-list --count "$upstream..HEAD" 2>/dev/null || echo 0)"
    if [ "$b" -eq 0 ] && [ "$a" -gt 0 ]; then
      if perr="$(git push --quiet "$remote" "$branch" 2>&1)"; then
        say "pushed $a commit(s) to $upstream."
      else
        say "push of $a commit(s) to $upstream failed. Tell the user. ${perr%%$'\n'*}"
      fi
    fi
  fi
  exit 0
}

behind="$(git rev-list --count "HEAD..$upstream")"
ahead="$(git rev-list --count "$upstream..HEAD")"

if [ "$behind" -eq 0 ]; then
  [ "$mode" = "session" ] && [ "$ahead" -gt 0 ] && say "$ahead local commit(s) on $branch not pushed to $upstream. Other devices cannot see them yet."
  finish
fi

old="$(git rev-parse --short HEAD)"
changed="$(git diff --name-only "HEAD...$upstream" | head -20)"
dirty="$(git status --porcelain --untracked-files=no)"

if [ "$ahead" -eq 0 ]; then
  if err="$(git merge --ff-only --quiet "$upstream" 2>&1)"; then
    say "pulled $behind commit(s) from $upstream ($old..$(git rev-parse --short HEAD)). Re-read these files if you had them in context:"
    echo "$changed"
  else
    say "$upstream has $behind new commit(s) but fast-forward failed, local edits would be overwritten. Nothing changed. Tell the user. Git said:"
    echo "$err" | head -10
  fi
  finish
fi

if [ -n "$dirty" ]; then
  say "$branch and $upstream have diverged ($ahead local, $behind upstream) and the tree has uncommitted edits. Nothing changed. Tell the user; commit or stash, then run scripts/sync-upstream.sh."
  finish
fi

if git rebase --quiet "$upstream" >/dev/null 2>&1; then
  say "rebased $ahead local commit(s) onto $behind upstream commit(s) from $upstream. Push when ready. Re-read these files if you had them in context:"
  echo "$changed"
else
  git rebase --abort >/dev/null 2>&1
  say "$branch and $upstream have diverged ($ahead local, $behind upstream) and the rebase hit conflicts. Aborted, nothing changed. Tell the user."
fi
finish
