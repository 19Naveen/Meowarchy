#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
bash_bin=$(command -v bash)
work=$(mktemp -d "${TMPDIR:-/tmp}/meowarchy-event.XXXXXX")
trap 'find "$work" -depth -delete' EXIT

cat >"$work/mock" <<'MOCK'
#!/bin/bash
command=${0##*/}
printf '%s %s\n' "$command" "$*" >>"$EVENT_LOG"
case "$command:$*" in
  'omarchy-shell:io.github.19naveen.meowarchy cameraStart')
    printf '%s\n' "${CAMERA_REPLY-42}"
    exit "${START_STATUS:-0}"
    ;;
  'omarchy-shell:-q io.github.19naveen.meowarchy cameraEnd '*)
    exit "${END_STATUS:-0}"
    ;;
  omarchy:*)
    exit "${CAPTURE_STATUS:-0}"
    ;;
esac
MOCK
chmod +x "$work/mock"
for command in omarchy-shell omarchy sleep uwsm-app; do
  ln -s mock "$work/$command"
done

run() {
  EVENT_LOG="$work/log" PATH="$work" "$bash_bin" "$root/tools/meowarchy-event.sh" "$@"
}

expect_calls() {
  diff -u <(printf '%s\n' "$@") "$work/log"
  : >"$work/log"
}

plugin=io.github.19naveen.meowarchy
start="omarchy-shell $plugin cameraStart"
end="omarchy-shell -q $plugin cameraEnd"
capture='omarchy capture screenshot fullscreen'

run screenshot save
expect_calls "$start" 'sleep 0.15' "$capture save" "$end 42"

if CAMERA_REPLY=73 CAPTURE_STATUS=7 END_STATUS=9 run screenshot copy; then
  printf 'Expected the capture failure to be preserved\n' >&2
  exit 1
else
  [[ $? == 7 ]]
fi
expect_calls "$start" 'sleep 0.15' "$capture copy" "$end 73"

START_STATUS=1 run screenshot
expect_calls "$start" "$capture"

for reply in '' 'Target not found.' 0 -1; do
  CAMERA_REPLY="$reply" run screenshot
  expect_calls "$start" "$capture"
done

run privacy
run privacy on
run privacy off
run private-brave
expect_calls "omarchy-shell -q $plugin privacyToggle" "omarchy-shell -q $plugin privacyOn" \
  "omarchy-shell -q $plugin privacyOff" "omarchy-shell -q $plugin privacyOn" 'uwsm-app -- brave --incognito'

if run screenshot region 2>/dev/null; then
  printf 'Expected unsupported screenshot mode to be rejected\n' >&2
  exit 1
fi
[[ ! -s $work/log ]]
