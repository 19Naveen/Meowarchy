#!/usr/bin/env bash
set -euo pipefail

plugin=io.github.19naveen.meowarchy

usage() {
  printf 'Usage: bash %s screenshot [copy|save]\n       bash %s privacy [on|off]\n       bash %s private-brave\n' "$0" "$0" "$0" >&2
  exit 2
}

case ${1:-} in
  screenshot)
    shift
    case "$#:${1:-}" in
      0:|1:copy|1:save) ;;
      *) usage ;;
    esac

    # Quiet IPC discards the token and reports success even on failure.
    if token=$(omarchy-shell "$plugin" cameraStart 2>/dev/null) &&
       [[ $token =~ ^[1-9][0-9]*$ ]]; then
      trap 'omarchy-shell -q "$plugin" cameraEnd "$token" || :' EXIT
      sleep 0.15  # Give the camera pose time to reach the compositor.
    fi
    omarchy capture screenshot fullscreen "$@"
    ;;
  privacy)
    shift
    case "$#:${1:-}" in
      0:) method=privacyToggle ;;
      1:on) method=privacyOn ;;
      1:off) method=privacyOff ;;
      *) usage ;;
    esac
    exec omarchy-shell -q "$plugin" "$method"
    ;;
  private-brave)
    (( $# == 1 )) || usage
    omarchy-shell -q "$plugin" privacyOn || :
    exec uwsm-app -- brave --incognito
    ;;
  *) usage ;;
esac
