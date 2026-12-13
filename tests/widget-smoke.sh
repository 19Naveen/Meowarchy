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
ln -s "$root/src" "$root/i18n" "$root/config" "$work/config/"
cp "$root/tests/WidgetSmoke.qml" "$work/config/shell.qml"
mkdir -p "$work/config/omarchy/meowarchy"
printf '%s\n' '{"apps": {"none": ["smoke-quiet"], "gaming": ["smoke-game"]}}' > "$work/config/omarchy/meowarchy/apps.json"
printf '%s\n' '{"catColor": "#E07A5F", "name": "Mochi"}' > "$work/config/omarchy/meowarchy/settings.json"

# Avoid launching qs without a writable runtime dir / Wayland socket (qs dereferences null QDir* on runtime-dir failure).
runtime_dir=${XDG_RUNTIME_DIR:-/run/user/$(id -u)}
display=${WAYLAND_DISPLAY:-}
if [[ -z $display && -d $runtime_dir ]]; then
  sock=$(ls -t "$runtime_dir"/wayland-[0-9]* 2>/dev/null | grep -v '\.lock$' | head -n1 || true)
  [[ -n $sock ]] && display=${sock##*/}
fi
display_socket=$display
[[ $display_socket == /* ]] || display_socket="$runtime_dir/$display_socket"
if [[ ! -w $runtime_dir || -z $display || ! -S $display_socket ]]; then
  echo "widget-smoke.sh: writable XDG_RUNTIME_DIR and active Wayland socket required (got '$runtime_dir', '$display')" >&2
  exit 1
fi
export XDG_RUNTIME_DIR="$runtime_dir" WAYLAND_DISPLAY="$display"

# A private session bus hides the desktop's media players, so whatever is playing can't change the result.
isolate=()
command -v dbus-run-session >/dev/null && isolate=(dbus-run-session --)
XDG_CONFIG_HOME="$work/config" XDG_STATE_HOME="$work/state" \
  QT_QPA_PLATFORM=wayland "${isolate[@]}" timeout 20 qs -n -p "$work/config" --no-color 2>&1 | tee "$work/log"
grep -q 'MEOWARCHY_SMOKE_PASS' "$work/log"
