#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
shell_dir=${OMARCHY_SHELL_DIR:-/usr/share/omarchy/shell}
work=$(mktemp -d "${TMPDIR:-/tmp}/meowarchy-smoke.XXXXXX")
trap 'find "$work" -depth -delete' EXIT
mkdir -p "$work/config" "$work/state"
for item in "$shell_dir"/*; do
  [[ ${item##*/} == shell.qml ]] || ln -s "$item" "$work/config/"
done
ln -s "$root/src" "$root/i18n" "$work/config/"
cp "$root/tests/WidgetSmoke.qml" "$work/config/shell.qml"

XDG_CONFIG_HOME="$work/config" XDG_STATE_HOME="$work/state" \
  QT_QPA_PLATFORM=wayland timeout 20 qs -n -p "$work/config" --no-color 2>&1 | tee "$work/log"
grep -q 'MEOWARCHY_SMOKE_PASS' "$work/log"
