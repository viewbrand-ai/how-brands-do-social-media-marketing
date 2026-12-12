#!/usr/bin/env bash
set -euo pipefail
mode="${1:-publish}"
case "$mode" in publish|--dry-run) ;; *) echo 'Usage: update.sh [--dry-run]' >&2; exit 2;; esac
export GIT_TERMINAL_PROMPT=0
export GIT_SSH_COMMAND='ssh -i /srv/github-playbooks/credentials/github_ed25519 -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=/srv/github-playbooks/credentials/known_hosts -o BatchMode=yes -o ConnectTimeout=15'
cd /srv/github-playbooks/repository
command -v flock >/dev/null
exec 9>/srv/github-playbooks/update.lock
flock -n 9 || { echo 'Another update is running; skipped.'; exit 0; }
test "$(git remote get-url origin)" = 'git@github.com:viewbrand-ai/how-brands-do-social-media-marketing.git'
test "$(git branch --show-current)" = main
if test -n "$(git status --porcelain)"; then
 echo 'Working tree needs review; update stopped.' >&2
 exit 1
fi
# Generate and validate in a separate worktree for every run, including publication.
# A failed candidate remains recoverable without making the stable checkout dirty.
if test "$mode" = --dry-run; then
 git fetch https://github.com/viewbrand-ai/how-brands-do-social-media-marketing.git main
else
 git fetch origin main
fi
candidate=$(mktemp -d /srv/github-playbooks/candidate.XXXXXXXX)
git worktree add --detach "$candidate" FETCH_HEAD
cleanup() {
 status=$?
 trap - EXIT
 if test "$status" -eq 0; then
  git -C /srv/github-playbooks/repository worktree remove --force "$candidate"
 else
  echo "Update failed; candidate retained for review: $candidate" >&2
 fi
 exit "$status"
}
trap cleanup EXIT
cd "$candidate"
node library/tooling/scripts/refresh.mjs
node library/tooling/scripts/update.mjs --check
node library/tooling/scripts/verify-publication.mjs
if test "$mode" = --dry-run; then
 git diff --stat
 echo 'DRY RUN PASSED: data refreshed and publication validated; no commit or push.'
 exit 0
fi
git add -- README.md README.zh-CN.md library/industries library/languages library/tooling/data/catalog.json
if git diff --cached --quiet; then
 echo 'No generated changes after refresh; no commit.'
 exit 0
fi
git -c user.name='ViewBrand data updater' -c user.email='viewbrand-ai@users.noreply.github.com' commit -m "data: refresh public accounts $(TZ=Asia/Shanghai date +%F)"
git push origin HEAD:main
printf 'Published commit: '
git rev-parse HEAD
# The stable checkout advances only after the remote accepted the publication.
published=$(git rev-parse HEAD)
git -C /srv/github-playbooks/repository merge --ff-only "$published"
