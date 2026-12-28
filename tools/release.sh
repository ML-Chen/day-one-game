#!/bin/bash
# Test the exact files that would go online, and only then commit and push them.
# tools/release.sh "commit message" [paths to add, default: play tools]
set -e
cd "$(dirname "$0")/.."
msg="$1"; shift || true
exec 9> .git/release.lock; flock -n 9 || { echo "Another release is running. NOT PUSHED"; exit 1; }
git add -A "${@:-play}" ${1:+} ; [ $# -gt 0 ] || git add -A tools
# Files listed in .git/hold are not ready: they keep their last pushed version, or stay out if they are new.
if [ -s .git/hold ]; then while read -r f; do [ -n "$f" ] || continue; git reset -q -- "$f" 2>/dev/null || true; echo "held back: $f"; done < .git/hold; fi
# A file under .git/overlay goes online in place of the one in the working folder (a small fix while a bigger change is still being tested).
if [ -d .git/overlay ]; then while read -r f; do git update-index --add --cacheinfo "100644,$(git hash-object -w ".git/overlay/$f"),$f"; echo "from the overlay: $f"; done < <(cd .git/overlay && find . -type f | sed 's#^\./##'); fi
tree=$(git write-tree); tmp=$(mktemp -d "${TMPDIR:-/tmp}/release.XXXX"); trap 'rm -rf "$tmp"' EXIT
git archive "$tree" play | tar x -C "$tmp"
for f in "$tmp"/play/js/*.js; do node --check --input-type=module < "$f" > /dev/null || { echo "syntax problem in $(basename "$f")"; exit 1; }; done
node tools/import_check.mjs "$tmp/play" || { echo "NOT PUSHED"; exit 1; }
node tools/boot_check.mjs "$tmp/play" || { echo "NOT PUSHED"; exit 1; }
[ "$(git write-tree)" = "$tree" ] || { echo "The staged files changed during the test. NOT PUSHED"; exit 1; }
git commit -q -F - <<< "$msg"
git push -u origin main 2>&1 | grep -E 'main ->|error|rejected'
