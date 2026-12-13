# Meowarchy

[![Release](https://img.shields.io/github/v/release/19Naveen/Meowarchy?style=flat-square&label=release&color=b8895a)](https://github.com/19Naveen/Meowarchy/releases/latest)
[![License](https://img.shields.io/github/license/19Naveen/Meowarchy?style=flat-square&color=b8895a)](LICENSE)
[![Omarchy](https://img.shields.io/badge/Omarchy-4.6%2B-b8895a?style=flat-square)](https://omarchy.org)
[![Omarchy plugins](https://img.shields.io/badge/Omarchy%20plugins-Meowarchy-b8895a?style=flat-square)](https://plugins.omarchy.org/plugin.html?id=io.github.19naveen.meowarchy)

![Meowarchy — a living cat for the Omarchy bar](preview.png)

A living, window-aware cat for the Omarchy bar. Meowarchy naps, patrols, plays with a red laser, reacts to the app you are using, and keeps a small food-and-happiness profile. The default name is **Kitty**; rename it from the pet card.

**Website:** [19naveen.github.io/Meowarchy](https://19naveen.github.io/Meowarchy/), with every animation playing live.

Like her? Tap the ♥ on [her marketplace page](https://plugins.omarchy.org/plugin.html?id=io.github.19naveen.meowarchy). Hearts help other Omarchy users find her.

## Requirements

- Omarchy 4.6 Quattro or newer with the Quickshell bar. Works on the latest Omarchy: tested on Omarchy 4.6.1, Qt 6.12.1 and Quickshell 0.3.2 on 13/12/2026.
- No extra runtime packages
- Node.js 20+ only for the tests

Laser play needs a horizontal bar and motion enabled. On a vertical bar the cat still lives on the bar, but laser play is unavailable.

## Install

```bash
omarchy plugin add https://github.com/19Naveen/Meowarchy.git --enable
```

Choose a bar section when prompted; the manifest default is `left`. To place it later:

```bash
omarchy bar put io.github.19naveen.meowarchy --section left
```

Update an installed copy with:

```bash
omarchy plugin update io.github.19naveen.meowarchy --yes
```

## Use

**See every animation:** [**19naveen.github.io/Meowarchy**](https://19naveen.github.io/Meowarchy/animations.html) plays every pose Kitty can show, at bar timing, with a coat-colour picker. Nothing to install.

The plugin also ships the same gallery as a single offline page (no network access):

```bash
xdg-open ~/.config/omarchy/plugins/io.github.19naveen.meowarchy/docs/animations.html
```

- **Hover** the lane while Kitty is awake to offer the red laser, even while she's busy coding, reading, or watching with you; she goes back to it when you stop. Hold the dot still and she pounces and pins it, then lifts her paw to check underneath and finds nothing. Flick it away mid-pounce to see her skid. Move the pointer again if the dot times out. Laser play pauses during naps and from 22:00 to 06:00 local time.
- **Left-click** to pet Kitty when she's awake. If you disturb her sleep, she gets upset, loses 2 happiness (down to a minimum of 0), then goes back to sleep.
- **Hover** over sleeping Kitty to see one ear twitch without waking her. Pet her during a paw wash and she holds up her paw, gives you a look, then finishes washing.
- **Right-click** the cat or the food bowl to open the pet card.
- **Left-click** the bowl to refill food.
- In the card you can rename the cat, refill food, pet, give a treat, or toggle the laser.

Food does not decay with time. A finished meal deducts one 20% serving, then Kitty washes her paws. A low bowl can get one quiet visual meow; refill it while Kitty is awake and idle to see her trot over and sniff it. She only eats if a meal is due. Treats add happiness rather than food. Low food slowly lowers happiness; a neglected cat can leave. Refill the bowl to welcome it back.

### What she does

| When… | Kitty… |
|---|---|
| You're coding, writing, reading, chatting or gaming | types on a laptop, writes on a clipboard, reads with glasses, checks messages, or plays |
| Music or a video plays | wears headphones, or settles in with popcorn for a focused video |
| You hover the bar | chases the red laser; she pins a still dot and checks under her paw if it vanishes |
| You switch workspace | dashes toward that side and glances over |
| You switch Omarchy theme | gets splashed in the new theme's colour, shakes the paint off, then sparkles |
| You plug in after a low-battery scare | relaxes and stretches |
| The battery runs low | chases a rat |
| You come back after a break | blinks at you, or stretches and greets you |
| It's meal time | walks to her bowl, eats, licks her lips and washes her paws |
| You give her a treat | eats the fish bite by bite, licks her lips, and gets a heart |
| You right-click her | opens her pet card: food, happiness, care buttons, and her moment album |
| It's night (22:00–06:00) | curls up and sleeps, sometimes dreaming of fish or yarn |

**Moment album:** click **Moments** at the bottom of her pet card to open it. It collects 12 rare moments, such as a butterfly landing on her nose, a dream of yarn, or a peek out of her box. Each tile shows her real art: faded until she has done it, then with the date she first did it and how many times since. It is stored only in her save file on your machine.

**Little stories:** many moments play out instead of looping. A treat gets three bites until the fish is gone, then a lick and a heart. At the bowl she sniffs, eats with kibble flying, licks her lips, and washes her paws. A butterfly she swats at lands on her nose (she goes cross-eyed) before fluttering off. In her box she hops in, ducks out of sight, and peeks out with just her ears and eyes. On long naps she sometimes dreams of fish or yarn.

**Readable at bar size:** the bar is small, so each moment gets a bold, colour-coded sign beside her, like the music note: `</>` while coding, a thought bubble with a fish when she's hungry, sound waves when she meows, a `?` when the laser vanishes, a broken heart when she leaves and a heart when she comes back, a bolt when you plug in, a camera for screenshots, and a padlock in privacy mode.

During the day, Kitty blinks at you after a short idle break (at least one minute). After five minutes or more she stretches and greets you. Plug in after a low-battery scare to see her relax and stretch.

**Movie time:** When a known video player such as mpv, VLC, Celluloid, or Haruna has focus **and that player reports `Playing` over MPRIS**, Kitty settles in with popcorn. The same goes for a focused browser playing video. Gecko browsers (Firefox, Zen, LibreWolf, Floorp, Waterfox…) report the page address, so only listed video sites count: YouTube, Netflix, Twitch, Prime Video, Vimeo, Disney+, Hotstar, Crunchyroll, Max, and Dailymotion out of the box, plus any you add (see [Your apps](#your-apps)). Chromium-based browsers (Chromium, Chrome, Brave, Vivaldi, Edge, Omarchy web apps…) don't report an address, so anything they play while focused counts, YouTube Music included. Other playback, including a video in a browser you aren't looking at, gets headphones during the day and evening if the app reports it. When the last player stops, Kitty takes her headphones off and returns to her routine. Opening a tab alone doesn't count. Meowarchy uses app IDs, MPRIS player identity and status, and only the host name of the URL the browser reports over MPRIS (for example `www.youtube.com`). It never reads window titles, track titles, or the rest of the URL, and nothing is stored or sent.

**Work buddy:** Switch to an editor, IDE, terminal, or AI coding app (VS Code, VSCodium, Cursor, Windsurf, Antigravity, Zed, Kiro, Vim, Neovim, Emacs, JetBrains IDEs, Claude, ChatGPT, kitty, Ghostty, Warp…) and Kitty types on her laptop; coding agents in a terminal count through the terminal. Office suites, notes, writing, and design apps (LibreOffice, OnlyOffice, Obsidian, Notion, Logseq, Joplin, Typora, GIMP, Inkscape, Krita, Blender, Figma) get her clipboard and pencil, filling a page line by line. Browsers and PDF or e-book readers get her glasses and book; chat apps and games get their own short poses. While that app stays focused, she does it again every three minutes or so whenever she's resting. She doesn't do it at night. Every one of these lists is data you can change; see [Your apps](#your-apps).

### Screenshots and private browsing

Use the included shortcut helper from the installed plugin:

```bash
pet="$HOME/.config/omarchy/plugins/io.github.19naveen.meowarchy/tools/meowarchy-event.sh"
bash "$pet" screenshot save   # Fullscreen screenshot on the focused display; `copy` also works
bash "$pet" privacy           # Toggle the closed-eyes paw-cover pose
bash "$pet" private-brave     # Turn on the pose, then open Brave incognito
bash "$pet" privacy off       # Leave the pose when done, including after closing Brave
```

The fullscreen helper cues Kitty before capture, then she peeks back out. Other screenshot shortcuts are unchanged. Privacy mode is a cosmetic reaction, not a privacy tool: it does not detect incognito windows, inspect the browser, or turn itself off when the window closes. It lasts until toggled off or the shell restarts. Neither pose changes Kitty's care stats.

To make them keyboard shortcuts, add these bindings to `~/.config/hypr/bindings.lua`:

```lua
local meowarchy = 'bash "$HOME/.config/omarchy/plugins/io.github.19naveen.meowarchy/tools/meowarchy-event.sh"'
o.bind("SUPER + SHIFT + PRINT", "Fullscreen screenshot (Meowarchy)", meowarchy .. " screenshot save")
o.bind("SUPER + ALT + I", "Toggle Meowarchy privacy pose", meowarchy .. " privacy")
o.bind("SUPER + ALT + SHIFT + I", "Brave incognito with Meowarchy", meowarchy .. " private-brave")
```

## Customize

Everything you can change lives in your own folder, `${XDG_CONFIG_HOME:-$HOME/.config}/omarchy/meowarchy/`, kept apart from the plugin so updates never touch it. Edit the files and the cat changes at once; a new file is picked up within 10 seconds. A file that isn't valid JSON is ignored with a warning in the shell journal, and the defaults keep working.

**The easy way: ask your agent.** The plugin includes an agent skill, `skills/meowarchy-config`. Tell your agent "make my cat ginger", "match my theme", "put her bowl on the left", or "tune Meowarchy to my apps". It picks the color, scans the apps installed and open on your machine (app IDs only, never titles), asks about anything unclear, and writes the files for you. Link it into your agent's skills folder once:

```bash
ln -s ~/.config/omarchy/plugins/io.github.19naveen.meowarchy/skills/meowarchy-config ~/.claude/skills/   # or ~/.agents/skills, ~/.codex/skills…
```

### Her look: `settings.json`

```json
{ "catColor": "#e07a5f", "bowlLeft": true }
```

- `catColor`: any `#rrggbb`. Leave it as `""` (the default) to follow the theme's foreground color.
- `bowlLeft`: `true` puts the food bowl on the left; `false` (the default) puts it on the right.

Her eyes and the lines cut into her coat switch between near-black and near-white so they stay readable on any coat. An invalid color falls back to the theme. Values set earlier with `omarchy bar set io.github.19naveen.meowarchy catColor …` still work for any key `settings.json` leaves out.

### Your apps: `apps.json`

Which app makes Kitty code, write, read, game, chat, or watch a movie is plain data:

- `config/apps.json` in the plugin ships the defaults. Don't edit it; updates replace it.
- Your `apps.json` has the same shape, and every key is optional. Your `apps` entries are checked first, so they win, and `"none"` silences an app. Your `browsers`, `videoPlayers`, `videoSites`, and `notVideoSites` add to the defaults.

```json
{
  "version": 1,
  "apps": { "coding": ["my-editor"], "reading": ["obsidian"], "none": ["kitty"] },
  "videoPlayers": { "mpv": ["mpv-wrapper"] },
  "videoSites": ["example.tv"]
}
```

Entries are lower-case app IDs, the Hyprland classes that `hyprctl clients` lists. An entry matches the whole ID, or a whole part of it between `.`, `-`, `_`, or a space: `zen` matches `app.zen_browser.zen` but not `zenity`. A web app's site works too, for example `chat.example.com`.

The skill's helper also works without an agent:

```bash
cd ~/.config/omarchy/plugins/io.github.19naveen.meowarchy/skills/meowarchy-config
bash config.sh show                       # both files
bash config.sh set catColor '#e0823d'     # or '' for the theme color
bash config.sh set bowlLeft true
bash config.sh scan                       # what's installed and open, with suggested activities
```

## Data and privacy

Care state is saved atomically to:

```text
${XDG_STATE_HOME:-$HOME/.local/state}/omarchy/meowarchy/care.json
```

The save file holds the cat's name, food, happiness, care counters, and her moment album (which moments she has had, the first date, and a count). New saves start as **Kitty**. The plugin makes no network requests and sends no data anywhere. Deleting the save file resets the cat to a new adoption.

### What it executes, exactly

**The widget reads only:**

- the focused window's app ID (class), never its title;
- MPRIS player identity and playing status, and from a browser only the host of the video URL (for example `www.youtube.com`), never titles, paths, or queries;
- the battery and charging state from UPower;
- the Omarchy theme colours, the workspace number, and whether you are idle;
- its own files: `care.json` (above), and your `settings.json` and `apps.json` in `${XDG_CONFIG_HOME:-$HOME/.config}/omarchy/meowarchy/`.

**The widget runs one command:** `mkdir -p -m 700` to create its own state folder. Nothing else.

**It never** reads keystrokes, window titles, notification content, files outside the folders above, or the network.

**Optional helpers run only when you start them:**

- `tools/meowarchy-event.sh` runs `omarchy capture screenshot`, `omarchy-shell` (to show the camera or privacy pose), and, for `private-brave`, `uwsm-app -- brave --incognito`.
- The `meowarchy-config` skill's `config.sh` reads desktop-entry files and app classes from `hyprctl clients` (through `jq`, which keeps only the class), lists MPRIS players with `busctl`, and writes only your `settings.json` and `apps.json`.

## Remove

```bash
omarchy plugin remove io.github.19naveen.meowarchy --yes
```

Removing the plugin leaves the save file and your config folder in place. To remove those as well:

```bash
rm -rf "${XDG_STATE_HOME:-$HOME/.local/state}/omarchy/meowarchy" "${XDG_CONFIG_HOME:-$HOME/.config}/omarchy/meowarchy"
rm -f ~/.claude/skills/meowarchy-config   # if you linked the skill
```

## Project layout

- `src/PetWidget.qml` — bar widget entry point
- `src/components/` — cat and food-bowl drawing components
- `src/core/` — activity logic, care model, appearance helpers, and SVG frame paths
- `src/state/` — care state, shared screenshot/privacy moments, and your config files (`UserConfig.qml`)
- `config/apps.json` — default app lists (apps per activity, browsers, video players and sites)
- `skills/meowarchy-config/` — agent skill and `config.sh` helper that set your coat, bowl side, and app lists
- `i18n/` — every user-facing string (`en.json`), loaded with Omarchy's translations so other languages can be added
- `docs/animations.html` — offline gallery of every pose, generated by `tools/animation_preview.mjs --release`
- `tests/` — Node tests for the care model, activity logic, and frame coverage
- `tools/` — optional screenshot/privacy shortcut helper, preview renderer, and animation gallery generator

## Development

Run the checks from a checkout:

```bash
node --test tests/*.test.mjs
bash tests/widget-smoke.sh
bash tests/meowarchy-event.sh
bash tests/config-skill.sh
node tools/animation_preview.mjs             # animations.html: every pose in your theme, beside v1.0.0
node tools/animation_preview.mjs --release   # docs/animations.html: the shipped gallery (a test checks it is current)
omarchy plugin validate .
```

For a daytime animation check after bedtime, run
`omarchy-shell io.github.19naveen.meowarchy wakeForTest`. The five-minute
override is session-only. Use `endWakeTest` in place of `wakeForTest` to end it early.

Regenerate the preview with the real cat components:

```bash
./tools/render_preview.sh
```

The renderer builds a throwaway Quickshell config and writes one looping animated PNG, `preview.png`: it plays in the README, and the marketplace uses it as the listing preview. It needs Quickshell and ffmpeg; neither is part of the plugin runtime.

To try the working tree live, copy or link it into `~/.config/omarchy/plugins/io.github.19naveen.meowarchy`, rescan plugins, and enable it. The plugin is a single-directory bar widget; its only runtime files are the save file and your config folder above.

## License

MIT. See [LICENSE](LICENSE).

Inspired by CatBatt. The original MIT copyright notice is retained in [LICENSE](LICENSE).
