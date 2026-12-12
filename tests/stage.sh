#!/usr/bin/env bash
set -euo pipefail
script="$(pwd)/scripts/stage.sh"
sandbox=$(mktemp -d)
cd "$sandbox"
git init -q -b main
git init -q --bare "$sandbox/remote.git"
git remote add origin "$sandbox/remote.git"
echo source > source.txt; git add source.txt
git -c user.name=Tester -c user.email=dev@example.org commit -q --allow-empty -m initial
git push -q origin main
export GITHUB_REPOSITORY=example/Dragongilt GITHUB_REPOSITORY_OWNER=example GITHUB_STEP_SUMMARY="$sandbox/summary"
export HEAD_SHA
HEAD_SHA=$(git rev-parse HEAD)
gh(){ echo "${STATE:-open} $HEAD_SHA"; }
export -f gh
mkdir dist
stage(){
 echo "$2" > dist/index.html
 PR="$1" ACTION="${3:-}" bash "$script"
}
read_site(){ git --git-dir="$sandbox/remote.git" show "pages-content:${1:-}index.html"; }
stage '' main1
stage 21 first
stage 22 second
stage '' main2
stage 21 revised
[[ "$(read_site)" == main2 ]]
[[ "$(read_site pr/21/)" == revised ]]
[[ "$(read_site pr/22/)" == second ]]
STATE=closed stage 21 deleted closed
[[ "$(read_site)" == main2 ]]
[[ "$(read_site pr/22/)" == second ]]
[[ -z $(git --git-dir="$sandbox/remote.git" ls-tree pages-content pr/21) ]]
echo 'Pages staging, replacement, preservation and cleanup passed'
