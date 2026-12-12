#!/usr/bin/env bash
set -euo pipefail
[[ -z "${PR}" || "$PR" =~ ^[1-9][0-9]*$ ]]
root=$(pwd)
branch=refs/heads/pages-content
export GIT_AUTHOR_NAME=github-actions[bot] GIT_COMMITTER_NAME=github-actions[bot]
export GIT_AUTHOR_EMAIL=41898282+github-actions[bot]@users.noreply.github.com
export GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"

# Concurrent PRs can change the branch between fetch and push. Reapply only
# this build's path on top of the winner, and never force push.
for attempt in {1..5}; do
  tmp=$(mktemp -d)
  export GIT_INDEX_FILE="$tmp/index" GIT_WORK_TREE="$tmp/site"
  mkdir "$GIT_WORK_TREE"
  parent=()
  if [[ -n $(git ls-remote origin "$branch") ]]; then
    git fetch --no-tags --depth=1 origin "$branch"
    base=$(git rev-parse FETCH_HEAD)
    parent=(-p "$base")
    git read-tree "$base"
    git checkout-index --all
  fi

  if [[ -n "$PR" ]]; then
    info=$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR" --jq '[.state, .head.sha] | join(" ")')
    if [[ "$ACTION" == closed ]]; then
      [[ "$info" == closed\ * ]] || exit 0
    else
      [[ "$info" == "open $HEAD_SHA" ]] || exit 0
    fi
    target="$GIT_WORK_TREE/pr/$PR"
    rm -rf -- "$target"
  else
    [[ $(git ls-remote origin refs/heads/main | cut -f1) == "$HEAD_SHA" ]] || exit 0
    target="$GIT_WORK_TREE"
    find "$target" -mindepth 1 -maxdepth 1 ! -name pr -exec rm -rf -- {} +
  fi
  if [[ "$ACTION" != closed ]]; then
    test -f "$root/dist/index.html"
    test ! -e "$root/dist/pr"
    mkdir -p "$target"
    cp -R "$root/dist/." "$target/"
  fi
  git add -Af -- .
  tree=$(git write-tree)
  commit=$(git commit-tree "$tree" "${parent[@]}" -m "Stage ${PR:-main} $HEAD_SHA $ACTION")
  if git push origin "$commit:$branch"; then
    if [[ -n "$PR" && "$ACTION" != closed ]]; then
      echo "Preview after Publish Pages succeeds: https://${GITHUB_REPOSITORY_OWNER}.github.io/${GITHUB_REPOSITORY#*/}/pr/$PR/" >> "$GITHUB_STEP_SUMMARY"
    fi
    exit 0
  fi
  sleep "$attempt"
done
exit 1
