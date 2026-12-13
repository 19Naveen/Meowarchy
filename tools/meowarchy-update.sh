#!/usr/bin/env bash
# Opt-in daily auto-update for Meowarchy. The widget itself never touches the network;
# this helper only schedules Omarchy's own updater (fetch, fast-forward, validate, roll back on failure).
set -euo pipefail

plugin=io.github.19naveen.meowarchy
dir="$HOME/.config/omarchy/plugins/$plugin"
units="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
unit=meowarchy-update

usage() {
  printf 'Usage: bash %s on|off|status|now\n' "$0" >&2
  exit 2
}

version() {
  sed -n 's/^ *"version": *"\([^"]*\)".*/\1/p' "$dir/manifest.json" 2>/dev/null | head -n 1
}

(( $# == 1 )) || usage
case $1 in
  on)
    mkdir -p "$units"
    printf '%s\n' \
      '[Unit]' \
      'Description=Update the Meowarchy bar cat' \
      'Documentation=https://github.com/19Naveen/Meowarchy' \
      "ConditionPathExists=%h/.config/omarchy/plugins/$plugin/.git" \
      '' \
      '[Service]' \
      'Type=oneshot' \
      "ExecStart=/usr/bin/env bash %h/.config/omarchy/plugins/$plugin/tools/meowarchy-update.sh now" \
      >"$units/$unit.service"
    printf '%s\n' \
      '[Unit]' \
      'Description=Check for Meowarchy updates once a day' \
      '' \
      '[Timer]' \
      'OnCalendar=daily' \
      'RandomizedDelaySec=2h' \
      'Persistent=true' \
      '' \
      '[Install]' \
      'WantedBy=timers.target' \
      >"$units/$unit.timer"
    systemctl --user daemon-reload
    systemctl --user enable --now "$unit.timer"
    echo "Auto-update is on: Meowarchy checks for updates once a day."
    ;;
  off)
    systemctl --user disable --now "$unit.timer" 2>/dev/null || :
    rm -f "$units/$unit.service" "$units/$unit.timer"
    systemctl --user daemon-reload
    echo "Auto-update is off."
    ;;
  status)
    if [[ $(systemctl --user is-enabled "$unit.timer" 2>/dev/null) == enabled ]]; then
      echo "Auto-update is on."
    else
      echo "Auto-update is off."
    fi
    ;;
  now)
    if [[ -L $dir ]]; then
      echo "Skipping: $dir links to a development checkout."
      exit 0
    fi
    before=$(version)
    omarchy-plugin-update "$plugin" --yes
    after=$(version)
    if [[ -n $after && $after != "$before" ]]; then
      notify-send -a Meowarchy "Meowarchy updated" "Kitty is now on v$after." || :
    fi
    ;;
  *) usage ;;
esac
