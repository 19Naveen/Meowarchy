#!/usr/bin/env bash
# Render the Meowarchy README hero from the real CatIcon QML artwork.
# Needs Quickshell and ffmpeg; neither is a plugin runtime dependency.
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
shell_dir=${OMARCHY_SHELL_DIR:-/usr/share/omarchy/shell}
gif_out=${MEOWARCHY_PREVIEW_OUT:-"$root/preview.gif"}
png_out=${MEOWARCHY_PREVIEW_PNG:-"$root/preview.png"}
frames_total=${MEOWARCHY_FRAMES:-60}
fps=${MEOWARCHY_FPS:-15}

command -v qs >/dev/null 2>&1 || {
  echo "qs (Quickshell) is required to render the preview" >&2
  exit 1
}
command -v ffmpeg >/dev/null 2>&1 || {
  echo "ffmpeg is required to assemble the GIF" >&2
  exit 1
}
[ -d "$shell_dir/Commons" ] && [ -d "$shell_dir/Ui" ] || {
  echo "Omarchy shell modules not found in $shell_dir" >&2
  echo "Set OMARCHY_SHELL_DIR to the Omarchy shell directory." >&2
  exit 1
}

work=$(mktemp -d "${TMPDIR:-/tmp}/meowarchy-preview.XXXXXX")
trap 'rm -rf "$work"' EXIT

config="$work/config/shell"
frames="$work/frames"
mkdir -p "$config" "$work/state" "$frames"
cp -a "$shell_dir/Commons" "$config/Commons"
cp -a "$shell_dir/Ui" "$config/Ui"
cp -a "$root/src" "$config/src"
cp -a "$root/i18n" "$config/i18n"
cp -a "$root/config" "$config/config"
cp "$root/tools/Preview.qml" "$config/shell.qml"

XDG_CONFIG_HOME="$work/config" \
XDG_STATE_HOME="$work/state" \
QT_SCALE_FACTOR=1 \
MEOWARCHY_FRAMES_DIR="$frames" \
MEOWARCHY_FRAMES="$frames_total" \
MEOWARCHY_FPS="$fps" \
  timeout 180 qs -n -p "$config" --no-color

count=$(find "$frames" -maxdepth 1 -name 'frame_*.png' | wc -l)
if [ "$count" -ne "$frames_total" ]; then
  echo "rendered $count of $frames_total frames" >&2
  exit 1
fi

ffmpeg -y -loglevel error -framerate "$fps" -i "$frames/frame_%04d.png" \
  -vf "scale=1200:570:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5" \
  -loop 0 "$gif_out"

# Full-resolution static fallback, taken from the middle of the loop.
cp "$frames/frame_$(printf '%04d' $((frames_total / 2))).png" "$png_out"

printf 'wrote %s (%s bytes)\n' "$gif_out" "$(stat -c%s "$gif_out")"
printf 'wrote %s (%s bytes)\n' "$png_out" "$(stat -c%s "$png_out")"
