# Meowarchy

[![Release](https://img.shields.io/github/v/release/19Naveen/Meowarchy?style=flat-square&label=release&color=b8895a)](https://github.com/19Naveen/Meowarchy/releases/latest)
[![License](https://img.shields.io/github/license/19Naveen/Meowarchy?style=flat-square&color=b8895a)](LICENSE)
[![Omarchy](https://img.shields.io/badge/Omarchy-4.6%2B-b8895a?style=flat-square)](https://omarchy.org)

![Meowarchy — a living cat for the Omarchy bar](preview.gif)

A living, window-aware cat for the Omarchy bar. Meowarchy naps, patrols, plays with a red laser, reacts to the app you are using, and keeps a small food-and-happiness profile. The default name is **Kitty**; rename it from the pet card.

## Requirements

- Omarchy 4.6 Quattro or newer with the Quickshell bar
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

- **Hover** the cat lane to offer the red laser. Kitty looks around if the dot disappears; move the pointer again if it times out. Laser play pauses from 22:00 to 06:00 local time.
- **Left-click** to pet Kitty when she's awake. If you disturb her sleep, she gets upset, loses 2 happiness (down to a minimum of 0), then goes back to sleep.
- **Right-click** the cat or the food bowl to open the pet card.
- **Left-click** the bowl to refill food.
- In the card you can rename the cat, refill food, pet, give a treat, or toggle the laser.

Food does not decay with time. A finished meal deducts one 20% serving, then Kitty washes her paws. Treats add happiness rather than food. Low food slowly lowers happiness; a neglected cat can leave. Refill the bowl to welcome it back.

The cat reacts to the active app's class or app ID. Known video players such as mpv, VLC, Celluloid, and Haruna can get a popcorn reaction when focused.

Playback has its own reaction: Kitty wears headphones when an app reports `Playing` over MPRIS during the day or evening. This can include music players and browser media such as YouTube in Brave, as long as the browser exposes playback to the desktop. Opening a tab alone doesn't count. Kitty doesn't read window titles, track metadata, or URLs to tell music and video apart.

## Customize

Appearance is configuration, not UI. The widget reads two options from its entry in `~/.config/omarchy/shell.json`; `omarchy bar set` updates them live.

```bash
# Coat color: any #rrggbb. Empty returns to the theme foreground.
omarchy bar set io.github.19naveen.meowarchy catColor '#e07a5f'
omarchy bar set io.github.19naveen.meowarchy catColor ''

# Food bowl side: true = left, false = right (the default).
omarchy bar set io.github.19naveen.meowarchy bowlLeft true --json
omarchy bar set io.github.19naveen.meowarchy bowlLeft false --json
```

The cat's eyes and knockout lines switch between near-black and near-white automatically so they stay readable on the chosen coat. Invalid colors fall back to the theme. If you edit `shell.json` by hand, run `omarchy-restart-shell` to reload the widget.

## Data and privacy

Care state is saved atomically to:

```text
${XDG_STATE_HOME:-$HOME/.local/state}/omarchy/meowarchy/care.json
```

The save file holds the cat's name, food, and happiness. New saves start as **Kitty**. The plugin makes no network requests and sends no data anywhere. Deleting the save file resets the cat to a new adoption.

## Remove

```bash
omarchy plugin remove io.github.19naveen.meowarchy --yes
```

Removing the plugin leaves the save file in place. To remove the pet's state as well:

```bash
rm -rf "${XDG_STATE_HOME:-$HOME/.local/state}/omarchy/meowarchy"
```

## Project layout

- `src/PetWidget.qml` — bar widget entry point
- `src/components/` — cat and food-bowl drawing components
- `src/core/` — activity logic, care model, appearance helpers, and SVG frame paths
- `src/state/` — persistent care-state singleton
- `i18n/` — translations
- `tests/` — Node tests for the care model, activity logic, and frame coverage
- `tools/` — optional artwork renderer for the README

## Development

Run the checks from a checkout:

```bash
node --test tests/*.test.mjs
omarchy plugin validate .
```

Regenerate the README artwork with the real cat components:

```bash
./tools/render_preview.sh
```

The renderer builds a throwaway Quickshell config, writes `preview.gif` plus a full-resolution `preview.png` fallback, and needs Quickshell and ffmpeg. None of that is part of the plugin runtime.

To try the working tree live, copy or link it into `~/.config/omarchy/plugins/io.github.19naveen.meowarchy`, rescan plugins, and enable it. The plugin is a single-directory bar widget; its only runtime state is the file listed above.

## License

MIT. See [LICENSE](LICENSE).

Inspired by CatBatt. The original MIT copyright notice is retained in [LICENSE](LICENSE).
