#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Rekan& Studio — Automated Build, Commit, and Push Helper
# Usage:
#   ./scripts/git-ship.sh "feat/content: update project copy"
#   ./scripts/git-ship.sh  (uses default message if omitted)
# ==============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

COMMIT_MSG="${1:-chore/release: update static website assets}"
BRANCH="$(git symbolic-ref --short HEAD 2>/dev/null || echo main)"

if [[ "${#COMMIT_MSG}" -gt 70 ]]; then
  echo "[ERROR] Commit message exceeds 70 chars (${#COMMIT_MSG}): $COMMIT_MSG" >&2
  exit 1
fi

if ! grep -qE '^(fix|feat|chore|refactor|perf|test|style|ci|docs)(/[a-z0-9-]+|\([a-z0-9-]+\)): .+' <<< "$COMMIT_MSG"; then
  echo "[ERROR] Invalid Conventional Commit format. Use: type/scope: description" >&2
  exit 1
fi

echo "[git-ship] 1/4 Running pre-commit build verification..."
bash scripts/build-netlify.sh

echo "[git-ship] 2/4 Checking Git remote..."
if ! git remote get-url origin >/dev/null 2>&1; then
  echo "[ERROR] Git remote 'origin' is not configured." >&2
  exit 1
fi

echo "[git-ship] 3/4 Staging and committing changes..."
if [[ -n "$(git status --porcelain)" ]]; then
  git add -A
  git commit -m "$COMMIT_MSG"
else
  echo "[git-ship] Working tree clean — skipping commit."
fi

echo "[git-ship] 4/4 Pushing branch '$BRANCH' to origin..."
git push -u origin "$BRANCH"
echo "[git-ship] Done -> $(git remote get-url origin) ($BRANCH @ $(git rev-parse --short HEAD))"
