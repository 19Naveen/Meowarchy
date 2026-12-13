#!/usr/bin/env bash
# Auto-update helper with mocked systemctl, updater and notifications. Nothing touches the real system.
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
work=$(mktemp -d "${TMPDIR:-/tmp}/meowarchy-update.XXXXXX")
trap 'rm -rf "$work"' EXIT

plugin=io.github.19naveen.meowarchy
home="$work/home"
dir="$home/.config/omarchy/plugins/$plugin"
units="$home/.config/systemd/user"
mkdir -p "$work/bin" "$dir/.git"
printf '{\n  "id": "%s",\n  "version": "1.1.0"\n}\n' "$plugin" >"$dir/manifest.json"

cat >"$work/bin/mock" <<'MOCK'
#!/bin/bash
printf '%s %s\n' "${0##*/}" "$*" >>"$EVENT_LOG"
case "${0##*/}:$*" in
  systemctl:'--user is-enabled meowarchy-update.timer') [[ -f $UNITS/meowarchy-update.timer ]] && echo enabled || echo disabled ;;
  omarchy-plugin-update:*) [[ -z ${NEW_VERSION:-} ]] || sed -i "s/1\.1\.0/$NEW_VERSION/" "$PLUGIN_DIR/manifest.json"
    exit "${UPDATE_STATUS:-0}" ;;
esac
MOCK
chmod +x "$work/bin/mock"
for command in systemctl omarchy-plugin-update notify-send; do
  ln -s mock "$work/bin/$command"
done

run() {
  env -u XDG_CONFIG_HOME HOME="$home" EVENT_LOG="$work/log" UNITS="$units" PLUGIN_DIR="$dir" \
    PATH="$work/bin:$PATH" bash "$root/tools/meowarchy-update.sh" "$@"
}

expect_calls() {
  diff -u <((( $# == 0 )) || printf '%s\n' "$@") "$work/log"
  : >"$work/log"
}

: >"$work/log"
[[ $(run status) == "Auto-update is off." ]]
expect_calls 'systemctl --user is-enabled meowarchy-update.timer'

run on >/dev/null
expect_calls 'systemctl --user daemon-reload' 'systemctl --user enable --now meowarchy-update.timer'
grep -qx 'OnCalendar=daily' "$units/meowarchy-update.timer"
grep -qx 'Persistent=true' "$units/meowarchy-update.timer"
grep -qx "ExecStart=/usr/bin/env bash %h/.config/omarchy/plugins/$plugin/tools/meowarchy-update.sh now" "$units/meowarchy-update.service"
grep -qx "ConditionPathExists=%h/.config/omarchy/plugins/$plugin/.git" "$units/meowarchy-update.service"
[[ $(run status) == "Auto-update is on." ]]
: >"$work/log"

# No new version: update runs, no notification.
run now
expect_calls "omarchy-plugin-update $plugin --yes"

# New version: one notification naming it.
NEW_VERSION=1.2.0 run now
expect_calls "omarchy-plugin-update $plugin --yes" 'notify-send -a Meowarchy Meowarchy updated Kitty is now on v1.2.0.'

# A failed update keeps its failure status and sends nothing.
if UPDATE_STATUS=1 run now; then
  echo "Expected the update failure to be preserved" >&2; exit 1
fi
expect_calls "omarchy-plugin-update $plugin --yes"

# A linked development checkout is never auto-updated.
mv "$dir" "$work/checkout" && ln -s "$work/checkout" "$dir"
run now >/dev/null
expect_calls

run off >/dev/null
expect_calls 'systemctl --user disable --now meowarchy-update.timer' 'systemctl --user daemon-reload'
[[ ! -e $units/meowarchy-update.timer && ! -e $units/meowarchy-update.service ]]

# Bad arguments are refused.
if run 2>/dev/null; then exit 1; fi
if run on extra 2>/dev/null; then exit 1; fi

echo "meowarchy-update: ok"
