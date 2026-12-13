#!/usr/bin/env bash
# skills/meowarchy-config/config.sh: scan reads app IDs only, merge edits only the user's file.
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
work=$(mktemp -d "${TMPDIR:-/tmp}/meowarchy-config.XXXXXX")
trap 'rm -rf -- "$work"' EXIT
fail() { echo "FAIL: $*" >&2; exit 1; }

mkdir -p "$work/home/apps/applications" "$work/system/applications" "$work/bin" "$work/config"
entry() { printf '%s\n' "[Desktop Entry]" "$@" > "$1"; sed -i '2d' "$1"; }
cd "$work/system/applications"
entry editor.desktop Type=Application Name=Editor Categories=Development\;IDE\; StartupWMClass=dev.editor
entry notes.desktop Type=Application Name=Notes Categories=Office\;
entry pdf.desktop Type=Application Name=PDF Categories=Graphics\;Office\;Viewer\;
entry photos.desktop Type=Application Name=Photos Categories=Graphics\;Viewer\;
entry tunes.desktop Type=Application Name=Tunes Categories=Audio\;Music\;Player\;
entry hidden.desktop Type=Application Name=Hidden Categories=Game\;
entry settings.desktop Type=Application Name=Settings Categories=Settings\; NoDisplay=true
printf '%s\n' "[Desktop Entry]" Type=Application Name=Web "Exec=launch-webapp https://chat.example.com/inbox?x=secret" \
  "[Desktop Action new]" Categories=Game\; > web.desktop
entry "$work/home/apps/applications/hidden.desktop" Hidden=true

# hyprctl reports titles too; the scan must keep only the class.
printf '%s\n' '#!/bin/sh' "echo '[{\"class\":\"kitty\",\"title\":\"SECRET-TITLE\"},{\"class\":\"kitty\",\"title\":\"x\"}]'" > "$work/bin/hyprctl"
printf '%s\n' '#!/bin/sh' 'echo "org.mpris.MediaPlayer2.mpv 123 mpv user :1.5 - - -"' \
  'echo "org.mpris.MediaPlayer2.firefox.instance_1_54 9 firefox user :1.6 - - -"' > "$work/bin/busctl"
chmod +x "$work/bin/hyprctl" "$work/bin/busctl"

scan=$(PATH="$work/bin:$PATH" XDG_DATA_HOME="$work/home/apps" XDG_DATA_DIRS="$work/system" \
  bash "$root/skills/meowarchy-config/config.sh" scan)
row() { grep -P "^$1\t$2\t" <<<"$scan" || fail "no $1 row for $2"; }
[[ $(row installed editor) == *$'\t'dev.editor$'\t'* && $(row installed editor) == *$'\t'coding ]] || fail "editor"
[[ $(row installed notes) == *$'\t'writing ]] || fail "notes"
[[ $(row installed pdf) == *$'\t'reading ]] || fail "pdf viewer"
[[ $(row installed web) == *$'\t'chat.example.com$'\t?' ]] || fail "web app site"
row open kitty >/dev/null
row media mpv >/dev/null
row media firefox >/dev/null
for gone in photos tunes hidden settings; do grep -qP "^installed\t$gone\t" <<<"$scan" && fail "$gone listed without --all"; done
grep -q 'SECRET\|inbox' <<<"$scan" && fail "scan leaked a title or URL path"
[[ $(grep -c $'^open\tkitty' <<<"$scan") == 1 ]] || fail "open windows not deduplicated"
all=$(PATH="$work/bin:$PATH" XDG_DATA_HOME="$work/home/apps" XDG_DATA_DIRS="$work/system" \
  bash "$root/skills/meowarchy-config/config.sh" scan --all)
grep -qP '^installed\tphotos\t' <<<"$all" || fail "--all hid an app"
grep -qP '^installed\t(hidden|settings)\t' <<<"$all" && fail "--all listed a hidden app"

export XDG_CONFIG_HOME="$work/config"
export XDG_STATE_HOME="$work/state"
file=$work/config/omarchy/meowarchy/apps.json
settings=$work/config/omarchy/meowarchy/settings.json
care=$work/state/omarchy/meowarchy/care.json
mkdir -p "$(dirname "$care")"
printf '%s\n' '{"version":3,"name":"Kitty","food":100,"happiness":60}' > "$care"
cfg() { bash "$root/skills/meowarchy-config/config.sh" "$@"; }
[[ $(cfg show) == *"(not created: defaults apply)"* ]] || fail "show before any file"
echo '{"apps": {"coding": ["Dev.Editor", " kitty "], "reading": ["chat.example.com"]}, "videoSites": ["Example.TV"]}' \
  | bash "$root/skills/meowarchy-config/config.sh" merge >/dev/null
echo '{"apps": {"none": ["kitty"], "chat": ["chat.example.com"]}, "videoPlayers": {"mpv": ["mpv-wrapper"]}, "videoSites": ["example.tv"]}' \
  | bash "$root/skills/meowarchy-config/config.sh" merge >/dev/null
expected='{"apps":{"chat":["chat.example.com"],"coding":["dev.editor"],"none":["kitty"],"reading":[]},"browsers":[],"notVideoSites":[],"version":1,"videoPlayers":{"mpv":["mpv-wrapper"]},"videoSites":["example.tv"]}'
[[ $(jq -cS . "$file") == "$expected" ]] || fail "merge result: $(jq -cS . "$file")"
echo '["not", "an", "object"]' | bash "$root/skills/meowarchy-config/config.sh" merge 2>/dev/null && fail "merged a non-object"
echo 'oops' > "$file"
echo '{}' | bash "$root/skills/meowarchy-config/config.sh" merge 2>/dev/null && fail "overwrote a broken user file"
[[ $(cat "$file") == oops ]] || fail "broken user file was changed"
[[ -z $(find "$work/config" -name 'apps.json.*') ]] || fail "temporary file left behind"

# Appearance & user settings: only values the widget accepts are written.
cfg set name '  Mochi  ' >/dev/null
cfg set catColor 'E07A5F' >/dev/null
cfg set bowlLeft left >/dev/null
cfg set laserEnabled off >/dev/null
[[ $(jq -cS . "$settings") == '{"bowlLeft":true,"catColor":"#e07a5f","laserEnabled":false,"name":"Mochi"}' ]] || fail "set: $(cat "$settings")"
cfg set name '' >/dev/null
cfg set catColor '' >/dev/null
cfg set bowlLeft FALSE >/dev/null
cfg set laserEnabled on >/dev/null
cfg set season rainy >/dev/null
[[ $(jq -cS . "$settings") == '{"bowlLeft":false,"catColor":"","laserEnabled":true,"name":"","season":"rain"}' ]] || fail "season rain: $(cat "$settings")"
cfg set season fall >/dev/null
[[ $(jq -cS . "$settings") == '{"bowlLeft":false,"catColor":"","laserEnabled":true,"name":"","season":"autumn"}' ]] || fail "season fall: $(cat "$settings")"
cfg set season '' >/dev/null
[[ $(jq -cS . "$settings") == '{"bowlLeft":false,"catColor":"","laserEnabled":true,"name":"","season":"auto"}' ]] || fail "reset: $(cat "$settings")"
for bad in "catColor orange" "catColor #e07a5" "bowlLeft maybe" "season tropical" "laserEnabled maybe" "name 1234567890123456789012345" "unknownKey Kitty" ""; do
  # shellcheck disable=SC2086
  cfg set $bad 2>/dev/null && fail "accepted: set $bad"
done
[[ $(jq -cS . "$settings") == '{"bowlLeft":false,"catColor":"","laserEnabled":true,"name":"","season":"auto"}' ]] || fail "a rejected value changed the file"
[[ $(cfg show) == *"settings.json"*'"bowlLeft": false'*"apps.json"*"care.json"*'"name":"Kitty"'* ]] || fail "show"
[[ -z $(find "$work/config" -name '*.json.*') ]] || fail "temporary file left behind"
echo "config skill ok"
