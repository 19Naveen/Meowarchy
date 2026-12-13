---
name: meowarchy-config
description: >
  Set up and customize the Meowarchy bar cat for this user without them touching plugin code or commands.
  Covers Kitty's name, coat color ("make my cat orange", "match my theme", "black cat"), food bowl side,
  laser pointer toggle, and weather/season themes ("turn off weather", "make it rain", "follow Omarchy
  weather", "windy mode", "snowy cat"). Also tunes which app makes it code, write, read, game, chat or
  watch a movie from installed and open apps (app IDs only, never titles). All user settings and state
  live on the user side in ~/.config/omarchy/meowarchy/ (settings.json, apps.json) and
  ~/.local/state/omarchy/meowarchy/care.json, reloaded live.
  Triggers: meowarchy, cat name, rename cat, cat color or coat, bowl side, laser pointer, weather,
  season, rain, storm, windy, autumn, snow, winter, spring, summer, fog, starry, turn off weather,
  my cat doesn't notice an app, cat should code/read/write in X, ignore an app, add a video site or
  player, tune or fine-tune Meowarchy.
---

# Configuring Meowarchy

Do the work for the user: they describe what they want, and you change their user-side files—never the plugin's own files. Everything configurable lives in `${XDG_CONFIG_HOME:-~/.config}/omarchy/meowarchy/`, and pet care state (name, food, happiness, bond counters) lives in `${XDG_STATE_HOME:-~/.local/state}/omarchy/meowarchy/care.json`; plugin updates never touch either folder. The widget reloads `settings.json` and `apps.json` live as soon as they change (at once for an existing file, and within 10 seconds for a new one). Nothing needs a restart.

| File | Holds |
|---|---|
| `settings.json` | user look & behavior preferences: `name`, `catColor`, `bowlLeft`, `season`, `laserEnabled` |
| `apps.json` | which app makes her do what |
| `care.json` (state dir) | pet care state: `name`, `food`, `happiness`, `petCount`, `treatsGiven`, `away` |

`config.sh` sits next to this file. Run it as `bash <this skill's folder>/config.sh`. `config.sh show` prints `settings.json`, `apps.json`, and `care.json`. It is the only thing that writes config files, and it refuses to touch a file that isn't valid JSON; show the user the problem instead.

## Look, name, laser & weather (`settings.json`)

| Key | Value | Default |
|---|---|---|
| `name` | 1–24 characters without control characters; updates Kitty's name in `care.json` (`""` leaves the stored name alone) | `""` (`"Kitty"` initially) |
| `catColor` | `#rrggbb`, or `""` to follow the theme's foreground color | `""` |
| `bowlLeft` | `true` puts the food bowl at the left end of her lane | `false` (right) |
| `season` | `auto` (live Omarchy weather), `off`, or a pinned theme: `rain`, `storm`, `windy`, `autumn`, `snow`, `spring`, `summer`, `fog`, `starry` | `auto` |
| `laserEnabled` | `true` enables the hover red laser pointer; `false` disables it | `true` |

```bash
bash config.sh set name 'Mochi'
bash config.sh set catColor '#e0823d'   # or '' to follow the theme again
bash config.sh set bowlLeft true
bash config.sh set season rain          # or 'auto' for live Omarchy weather, 'off' to disable
bash config.sh set laserEnabled true
```

### Weather & seasons (`season`)

- `auto` (the default) reads Omarchy's built-in weather (`omarchy-weather-icon` and `omarchy-weather-status`) once an hour and reacts live whenever the user changes location in Omarchy's Weather panel (`~/.local/state/omarchy/settings/weather.json`).
- Depending on the weather, Meowarchy renders ambient effects in the bar and shifts Kitty's behavior:
  - `rain` (rain/drizzle/sleet): falling raindrops & splashes; Kitty stays cozy indoors and shelters in her box if caught walking.
  - `storm` (thunderstorm): heavy rain, wind gusts & lightning flashes; Kitty hops straight into her box for shelter.
  - `windy` (wind ≥ 20 km/h): sweeping wind ribbons & flying autumn leaves; Kitty stalks and pounces at the leaves.
  - `snow` (snow, or clear day ≤ 1°C / Dec–Feb): drifting snowflakes; Kitty curls up for longer cozy naps.
  - `spring` (clear day 12–21.9°C / Mar–May): floating cherry-blossom petals; Kitty chases butterflies more often.
  - `summer` (clear day ≥ 22°C / Jun–Aug): warm corner sun & golden motes; lazy sunbathing naps.
  - `autumn` (clear day 1.1–11.9°C / Sep–Nov): calm falling leaves; patrols and gentle play.
  - `fog` (mist/fog/cloudy): drifting mist wisps; quiet resting and grooming.
  - `starry` (clear/partly cloudy night): crescent moon, twinkling stars & night motes.
- Aliases accepted by `config.sh set season`: `rainy`/`drizzle` → `rain`, `stormy`/`thunder` → `storm`, `wind`/`breeze` → `windy`, `fall` → `autumn`, `snowy`/`winter`/`frost` → `snow`, `blossom` → `spring`, `sunny`/`clear` → `summer`, `mist`/`cloudy`/`overcast` → `fog`, `night`/`stars` → `starry`, `none`/`false` → `off`.
- For a temporary live preview without changing `settings.json`, run `omarchy-shell io.github.19naveen.meowarchy weatherTest <theme>` (and `""` to return to live weather).

### Choosing a coat color

- Turn a description into one hex color. Starting points:
  - ginger `#e0823d`
  - cream `#efd9b4`
  - grey `#9a9aa6`
  - brown `#7b5137`
  - white `#f2f0ea`
  - black `#2e2e33`
- To match the theme, read `~/.local/state/omarchy/current/theme/colors.toml`. Offer its `accent`, or a color the user names from it. `""` follows the theme on its own, and changes whenever the theme does.
- Her eyes and the lines cut into her coat switch to near-black or near-white on their own, so any coat stays readable. Only the coat against the bar matters. Before you set a very dark coat on a dark bar, or a very light one on a light bar, warn the user: she can almost disappear. The bar's color is the theme's `background`.
- Say what you set in words and hex, and tell the user they can see it on the bar now.

The user can also rename Kitty directly from the care card that opens when they right-click her, or via `config.sh set name ...`.

## Which app does what (`apps.json`)

Meowarchy reacts to the focused window's app ID (its Hyprland class), never its title:

| Activity | Pose |
|---|---|
| `coding` | laptop (editors, IDEs, AI coding apps, terminals) |
| `writing` | clipboard and pencil (office, notes, design, video editing) |
| `reading` | book (PDF and e-book readers; any browser not listed elsewhere) |
| `gaming` | controller |
| `chat` | phone (chat, mail, calls) |
| `movie` | popcorn when the app is focused (video players, streaming web apps) |
| `none` | nothing: silences an app the defaults catch |

Shipped defaults live in the plugin at `~/.config/omarchy/plugins/io.github.19naveen.meowarchy/config/apps.json`. Read them, but never edit them: updates replace them. The user's `apps.json` has the same shape, and every key is optional. Its `apps` entries are checked before the defaults, so they win. Its `browsers`, `videoPlayers`, `videoSites` and `notVideoSites` add to the defaults.

```json
{
  "version": 1,
  "apps": { "coding": ["dev.editor"], "none": ["kitty"] },
  "browsers": ["ladybird"],
  "videoPlayers": { "mpv": ["io.mpv.mpv"] },
  "videoSites": ["example.tv"],
  "notVideoSites": ["music.youtube.com"]
}
```

Matching, all lower case:

- An `apps` or `browsers` entry matches the whole app ID, or a whole part of it between `.`, `-`, `_` or a space. `zen` matches `app.zen_browser.zen` but not `zenity`. `code` matches `code-url-handler` but not `vscode`.
- A web app's class contains its site, so the site works as an entry. For example, `chat.example.com` matches `chrome-chat.example.com__-Default`.
- The first activity that matches wins, in this order: `none`, `movie`, `coding`, `writing`, `gaming`, `chat`, `reading`. The user's file is checked before the defaults.
- `videoPlayers` maps a player name to its exact desktop or MPRIS IDs. A focused video player that is playing gets popcorn.
- `videoSites` (a host and its subdomains) tells a Firefox-family browser's playback apart from music. Chromium-family browsers send no URL, so any playback that is focused there counts as video.

If the user names one app ("ignore kitty", "Obsidian is reading"), merge that one entry; there is no need to scan. To tune everything:

1. **Scan.** Run `config.sh scan`. It prints tab-separated rows: `source id class name categories site suggested`.
   - `installed` rows come from desktop entries. Only apps whose freedesktop categories suggest an activity are listed; `scan --all` lists every app.
   - `open` rows are the classes of open windows. `media` rows are MPRIS players.
   - `suggested` is a guess from the categories: `browser` belongs in `browsers`, and `?` means a web app whose category says nothing.
   - The scan is read-only. Never read window titles, browser history or file contents instead.
2. **Compare.** Read the defaults and the user's file. For each scanned app, work out which activity it gets today using the matching rules above. Keep only these:
   - apps nothing matches that have a clear suggestion;
   - apps whose current activity contradicts their categories;
   - open windows and media players nothing covers.

   Skip music players (headphones come from playback on their own) and system tools; a screenshot tool tagged Graphics is not writing.
3. **Ask** about anything you are unsure of, in one round:
   - web apps marked `?`;
   - terminals the user may not code in;
   - a media player that could be video or music;
   - launchers that also run non-games.
4. **Show the plan** as a short table (app, class, now, proposed) and wait for the user's OK.
5. **Merge** only what was agreed. Pipe a patch to `config.sh merge`:
   ```bash
   echo '{"apps": {"coding": ["dev.editor"], "none": ["kitty"]}, "videoSites": ["example.tv"]}' | bash config.sh merge
   ```
   - Use the `class` column, or the `site` for web apps.
   - An app added to one activity leaves the user's other activities. Lists only grow.
   - To drop an entry, rewrite the file with `jq` and remove it.
6. **Check.** Look for a parse warning with `journalctl --user -t omarchy-shell --since '2 minutes ago' | grep -i meowarchy`. Ask the user to focus one of the changed apps and watch the cat.
