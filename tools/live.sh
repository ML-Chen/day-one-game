#!/bin/bash
# Wait until the newest pushed version of the game is online. Start the website build again if it failed or hangs.
# tools/live.sh   (needs the GitHub command line tool, signed in)
cd "$(dirname "$0")/.."; repo=ML-Chen/day-one-game; site=https://ml-chen.github.io/day-one-game/play/
want=$(git log --format=%h -n 1 origin/main -- play); sha=$(git rev-parse origin/main); t0=$SECONDS; tries=0
while [ $((SECONDS-t0)) -lt 600 ]; do
  curl -s -A city-prototype/0.1 "$site?c=$RANDOM$RANDOM" | grep -q "v/$want/" && { echo "online: $want after $((SECONDS-t0)) s"; exit 0; }
  read -r id state result age < <(gh run list --repo $repo --commit "$sha" --limit 1 --json databaseId,status,conclusion,startedAt -q '.[0]|"\(.databaseId) \(.status) \(if (.conclusion//"")=="" then "none" else .conclusion end) \(now-((.startedAt//"")|fromdateiso8601? // now)|floor)"')
  if [ $tries -lt 4 ] && [ -n "$id" ]; then
    if [ "$state" = completed ] && [ "$result" != success ]; then tries=$((tries+1)); echo "build $result, starting it again"; gh run rerun "$id" --repo $repo; sleep 10
    elif [ "$state" = in_progress ] && [ "${age:-0}" -gt 150 ]; then tries=$((tries+1)); echo "build hangs since $age s, starting it again"; gh run cancel "$id" --repo $repo; sleep 12; gh run rerun "$id" --repo $repo; sleep 10; fi
  fi
  sleep 5
done; echo "NOT ONLINE: $want"; exit 1
