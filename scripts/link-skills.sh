#!/usr/bin/env bash
set -euo pipefail

# NOTE: This is a dev-only script, intended for use by maintainers of this repo.
# It is not a supported installer.
#
# Links all skills in the repository into the local skill directories used by
# each agent harness:
#   - ~/.claude/skills: Claude Code
#   - ~/.agents/skills: Codex and other Agent Skills-compatible harnesses
# Each entry is a symlink into this repo, so a `git pull` is all that's needed
# to keep installed skills up to date.

REPO="$(cd "$(dirname "$0")/.." && pwd)"

# Windows (Git Bash, MSYS2, Cygwin): `ln -s` silently makes a full copy of the
# folder unless native symlinks are requested, and GNU `ln -sfn` over an
# existing link leaves a `CuXXXXXX` copy behind when its rename fails. Ask for
# native symlinks (which fail loudly instead of copying) and stop now if this
# machine cannot make them (turn on Developer Mode, or run as administrator).
case "$(uname -s)" in
  MINGW*|MSYS*|CYGWIN*)
    export MSYS=winsymlinks:nativestrict CYGWIN=winsymlinks:nativestrict
    probe="$(mktemp -d)"
    if ! ln -s "$REPO" "$probe/link" 2>/dev/null || [ ! -L "$probe/link" ]; then
      rm -rf "$probe"
      echo "error: this machine cannot make native symlinks." >&2
      echo "Turn on Windows Developer Mode (Settings > System > For developers) and re-run." >&2
      exit 1
    fi
    rm -rf "$probe"
    ;;
esac
DESTS=("$HOME/.claude/skills" "$HOME/.agents/skills")

# Collect the repo's skills once, link into every destination.
names=()
srcs=()
while IFS= read -r -d '' skill_md; do
  src="$(dirname "$skill_md")"
  names+=("$(basename "$src")")
  srcs+=("$src")
done < <(find "$REPO/skills" -name SKILL.md -not -path '*/node_modules/*' -print0)

for DEST in "${DESTS[@]}"; do
  # If $DEST is a symlink that resolves into this repo, we'd end up writing the
  # per-skill symlinks back into the repo's own skills/ tree. Detect and bail
  # out instead of polluting the working copy.
  if [ -L "$DEST" ]; then
    resolved="$(readlink -f "$DEST")"
    case "$resolved" in
      "$REPO"|"$REPO"/*)
        echo "error: $DEST is a symlink into this repo ($resolved)." >&2
        echo "Remove it (rm \"$DEST\") and re-run; the script will recreate it as a real dir." >&2
        exit 1
        ;;
    esac
  fi

  mkdir -p "$DEST"

  for i in "${!names[@]}"; do
    name="${names[$i]}"
    src="${srcs[$i]}"
    target="$DEST/$name"

    # Remove what is there first, then make a fresh link. `ln -sfn` would
    # replace a link through a temporary name, which breaks on Windows.
    if [ -L "$target" ]; then
      rm -f "$target"
    elif [ -e "$target" ]; then
      rm -rf "$target"
    fi

    ln -s "$src" "$target"
    if [ ! -L "$target" ]; then
      echo "error: $target is not a symlink after linking." >&2
      exit 1
    fi
    echo "linked $name -> $src ($DEST)"
  done
done
