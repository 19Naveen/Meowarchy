#!/usr/bin/env bash
# Meowarchy's user config, for the meowarchy-config agent skill.
#
#   config.sh scan [--all]       list installed apps, open window classes and media players (read-only)
#   config.sh merge              merge a JSON patch from stdin into apps.json
#   config.sh set KEY VALUE      name, catColor, bowlLeft, season, laserEnabled (stored in user settings.json)
#   config.sh show               print user settings.json, apps.json, and care.json state
#
# Reads desktop-entry metadata and app IDs only: never window titles, file names,
# media metadata, or a web app's URL beyond its host.
set -euo pipefail

dir=${XDG_CONFIG_HOME:-$HOME/.config}/omarchy/meowarchy
state_dir=${XDG_STATE_HOME:-$HOME/.local/state}/omarchy/meowarchy
apps_file=$dir/apps.json
settings_file=$dir/settings.json
care_file=$state_dir/care.json

scan() {
  local all=${1:-}
  local dirs=("${XDG_DATA_HOME:-$HOME/.local/share}/applications") data dir
  IFS=: read -r -a data <<<"${XDG_DATA_DIRS:-/usr/local/share:/usr/share}"
  for dir in "${data[@]}"; do dirs+=("$dir/applications"); done
  dirs+=("$HOME/.local/share/flatpak/exports/share/applications" /var/lib/flatpak/exports/share/applications)

  printf 'source\tid\tclass\tname\tcategories\tsite\tsuggested\n'
  # Earlier directories win, as in the XDG spec, so a user's Hidden=true copy hides the system app.
  local files=()
  for dir in "${dirs[@]}"; do
    [[ -d $dir ]] && while IFS= read -r -d '' f; do files+=("$f"); done < <(find -L "$dir" -maxdepth 1 -name '*.desktop' -print0 2>/dev/null | sort -z)
  done
  (( ${#files[@]} )) && awk -v all="$all" '
    function has(c) { return index(";" cats ";", ";" c ";") > 0 }
    function suggest() {
      if (has("WebBrowser")) return "browser"
      if (has("Game")) return "gaming"
      if (has("TerminalEmulator") || has("Development") || has("IDE") || has("TextEditor")) return "coding"
      if (has("InstantMessaging") || has("Chat") || has("Email") || has("IRCClient") || has("VideoConference") || has("Telephony")) return "chat"
      if (has("Viewer")) return has("Office") || has("Literature") ? "reading" : ""
      if (has("Player")) return has("Video") || has("TV") || !(has("Audio") || has("Music")) ? "movie" : ""
      if (has("Office") || has("WordProcessor") || has("Spreadsheet") || has("Presentation") || has("Publishing") \
          || has("Graphics") || has("Photography") || has("AudioVideoEditing")) return "writing"
      if (has("Education") || has("Literature") || has("Dictionary") || has("Documentation")) return "reading"
      if (site != "") return "?"
      return ""
    }
    function flush() {
      if (id == "" || (id in seen)) return
      seen[id] = 1
      if (type != "Application" || hidden == "true" || nodisplay == "true") return
      s = suggest()
      if (all != "" || s != "")
        printf "installed\t%s\t%s\t%s\t%s\t%s\t%s\n", id, (wm != "" ? wm : id), name, cats, site, s
    }
    FNR == 1 {
      flush(); id = FILENAME; sub(/.*\//, "", id); sub(/\.desktop$/, "", id)
      section = type = name = wm = cats = hidden = nodisplay = site = ""
    }
    /^\[/ { section = $0; next }
    section != "[Desktop Entry]" { next }
    /^Type=/ { type = substr($0, 6) }
    /^Name=/ { name = substr($0, 6) }
    /^StartupWMClass=/ { wm = substr($0, 16) }
    /^Categories=/ { cats = substr($0, 12); sub(/;$/, "", cats) }
    /^Hidden=/ { hidden = substr($0, 8) }
    /^NoDisplay=/ { nodisplay = substr($0, 11) }
    /^Exec=/ { if (match($0, /https?:\/\/[^\/ "?#:]+/)) { site = substr($0, RSTART, RLENGTH); sub(/^https?:\/\//, "", site) } }
    END { flush() }
  ' "${files[@]}"

  # Open windows: the app class only. hyprctl also reports titles, so jq picks the class and nothing else.
  if command -v hyprctl >/dev/null && command -v jq >/dev/null; then
    hyprctl clients -j 2>/dev/null | jq -r '[.[].class] | unique[] | select(. != "") | "open\t\(.)\t\(.)\t\t\t\t"' || true
  fi
  # Media players: the bus name only, never what they are playing.
  if command -v busctl >/dev/null; then
    busctl --user list --no-legend 2>/dev/null | awk '$1 ~ /^org\.mpris\.MediaPlayer2\./ {
      n = $1; sub(/^org\.mpris\.MediaPlayer2\./, "", n); sub(/\.instance[0-9_]+$/, "", n)
      if (!(n in seen)) { seen[n] = 1; printf "media\t%s\t%s\t\t\t\t\n", n, n } }' || true
  fi
}

# Rewrite a user file through a jq filter, atomically. A file that isn't a JSON object is left alone.
update() {
  local file=$1 current='{}' tmp
  shift
  command -v jq >/dev/null || { echo "config.sh needs jq" >&2; exit 1; }
  if [[ -s $file ]]; then
    current=$(cat -- "$file")
    jq -e 'type == "object"' >/dev/null 2>&1 <<<"$current" || { echo "$file is not a JSON object; fix it first" >&2; exit 1; }
  fi
  mkdir -p -- "$dir"
  tmp=$(mktemp "$file.XXXXXX")
  trap 'rm -f -- "$tmp"' EXIT
  jq "$@" <<<"$current" > "$tmp"
  mv -- "$tmp" "$file"
  trap - EXIT
  cat -- "$file"
}

# The patch has the shape of apps.json; every key is optional. An app added to one
# activity leaves the user's other activities; lists are lower-cased and deduplicated.
merge() {
  local patch
  patch=$(cat)
  jq -e 'type == "object"' >/dev/null 2>&1 <<<"$patch" || { echo "the patch must be a JSON object" >&2; exit 1; }
  update "$apps_file" --argjson add "$patch" '
    def obj: if type == "object" then . else {} end;
    def clean: [.[]? | strings | ascii_downcase | gsub("^\\s+|\\s+$"; "") | select(. != "")];
    def union($a; $b): ($a | clean) + ($b | clean) | unique;
    (.apps | obj) as $old
    | ($add.apps | obj) as $new
    | [$new[] | clean[]] as $moved
    | .version = 1
    | .apps = reduce (($old + $new) | keys[]) as $k ({};
        .[$k] = (($old[$k] | clean | map(select(. as $e | $moved | any(.[]; . == $e) | not)))
          + ($new[$k] | clean) | unique))
    | .browsers = union(.browsers; $add.browsers)
    | .videoSites = union(.videoSites; $add.videoSites)
    | .notVideoSites = union(.notVideoSites; $add.notVideoSites)
    | .videoPlayers = ((.videoPlayers | obj) as $vp | ($add.videoPlayers | obj) as $np
        | reduce (($vp + $np) | keys[]) as $k ({}; .[$k] = union($vp[$k]; $np[$k])))'
}

# Only values the widget accepts are written, so a typo can't silently do nothing.
set_option() {
  local key=${1:-} value=${2-} json
  command -v jq >/dev/null || { echo "config.sh needs jq" >&2; exit 1; }
  case $key in
    name)
      json=$(jq -en --arg raw "$value" '
        ($raw | gsub("^\\s+|\\s+$"; "")) as $v
        | ($v | explode | any(. < 32 or (. >= 127 and . <= 159) or (. >= 8234 and . <= 8238) or (. >= 8294 and . <= 8297))) as $bad
        | if $v == "" then ""
          elif ($v | length) <= 24 and ($bad | not) then $v
          else error("invalid name") end') \
        || { echo "name is 1-24 characters without control characters, or '' to keep the current care.json name" >&2; exit 1; } ;;
    catColor)
      value=${value,,}
      [[ -z $value || $value =~ ^#?[0-9a-f]{6}$ ]] || { echo "catColor is #rrggbb, or '' for the theme color" >&2; exit 1; }
      [[ -z $value || $value == \#* ]] || value=#$value
      json=$(jq -n --arg v "$value" '$v') ;;
    bowlLeft)
      case ${value,,} in
        true|left) json=true ;;
        false|right) json=false ;;
        *) echo "bowlLeft is true (left) or false (right)" >&2; exit 1 ;;
      esac ;;
    laserEnabled)
      case ${value,,} in
        true|on) json=true ;;
        false|off) json=false ;;
        *) echo "laserEnabled is true or false" >&2; exit 1 ;;
      esac ;;
    season)
      case ${value,,} in
        ""|auto) value=auto ;;
        off|none|false) value=off ;;
        rain|rainy|drizzle|monsoon) value=rain ;;
        storm|stormy|thunder|thunderstorm) value=storm ;;
        wind|windy|breeze|breezy) value=windy ;;
        autumn|fall) value=autumn ;;
        snow|snowy|winter|frost) value=snow ;;
        spring|blossom|petals) value=spring ;;
        summer|sunny|clear) value=summer ;;
        fog|foggy|mist|misty|cloudy|overcast) value=fog ;;
        night|starry|stars) value=starry ;;
        *) echo "season is auto, off, rain, storm, windy, autumn, snow, spring, summer, fog, or starry" >&2; exit 1 ;;
      esac
      json=$(jq -n --arg v "$value" '$v') ;;
    *) echo "unknown setting '$key': use name, catColor, bowlLeft, season, or laserEnabled" >&2; exit 1 ;;
  esac
  update "$settings_file" --arg k "$key" --argjson v "$json" '.[$k] = $v'
}

show() {
  local file
  for file in "$settings_file" "$apps_file" "$care_file"; do
    printf '== %s\n' "$file"
    if [[ -e $file ]]; then cat -- "$file"; else echo "(not created: defaults apply)"; fi
  done
}

case ${1:-} in
  scan) scan "${2:-}" ;;
  merge) merge ;;
  set) set_option "${2:-}" "${3-}" ;;
  show) show ;;
  *) sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//' >&2; exit 2 ;;
esac
