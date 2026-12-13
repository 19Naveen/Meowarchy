# Meowarchy

[![Release](https://img.shields.io/github/v/release/19Naveen/Meowarchy?style=flat-square&label=release&color=b8895a)](https://github.com/19Naveen/Meowarchy/releases/latest)
[![License](https://img.shields.io/github/license/19Naveen/Meowarchy?style=flat-square&color=b8895a)](LICENSE)
[![Omarchy](https://img.shields.io/badge/Omarchy-4.6%2B-b8895a?style=flat-square)](https://omarchy.org)
[![Website](https://img.shields.io/badge/website-live%20demo-b8895a?style=flat-square)](https://19naveen.github.io/Meowarchy/)

[![Meowarchy, a living cat for the Omarchy bar](preview.png)](https://19naveen.github.io/Meowarchy/)

**A tiny cat lives in your Omarchy bar.** She types when you code, puts on headphones when music plays, chases a red laser when you hover, reacts to Omarchy's weather, and curls up to sleep at night. Feed her and she stays happy. Forget her and she leaves.

**[▶ Meet her live](https://19naveen.github.io/Meowarchy/)** · [Every animation](https://19naveen.github.io/Meowarchy/animations.html) · [Weather & seasons](https://19naveen.github.io/Meowarchy/weather.html) · [♥ Her on the marketplace](https://plugins.omarchy.org/plugin.html?id=io.github.19naveen.meowarchy)

```bash
omarchy plugin add https://github.com/19Naveen/Meowarchy.git --enable
```

Omarchy 4.6+ with the Quickshell bar. No extra packages. Tested on Omarchy 4.6.1 on 13/12/2026.

## What she does

| When you… | Kitty… |
|---|---|
| code, write, read, chat or game | types on a laptop, fills a clipboard, reads with glasses, texts, or plays |
| play music or a video | wears headphones, or settles in with popcorn |
| hover the bar | chases the laser, pins it, and checks under her paw |
| switch workspace | dashes toward that side |
| switch theme | gets splashed in the new colour and shakes it off |
| hit low battery | chases a rat, then relaxes when you plug in |
| come back from a break | blinks at you, or stretches and says hello |
| see weather or seasons change | hides from storms, bats autumn leaves, chases spring butterflies, or naps longer in snow |
| reach meal time | trots to her bowl, eats, and washes her paws |
| go to bed (22:00–06:00) | sleeps and dreams of fish or yarn |

She collects **40 rare moments** in an album on her pet card: a butterfly on her nose, a peek out of her box, a dream of yarn, and more.

## Play with her

- **Hover** the bar: red laser. Hold it still and she pounces.
- **Left-click** her: pet her. Don't wake her up, she gets grumpy.
- **Left-click** the bowl: refill food.
- **Right-click** her or the bowl: her pet card, with name, food, happiness, treats and her moment album.

## Make her yours

Ask your agent: *"make my cat ginger"*, *"put her bowl on the left"*, *"set the weather to autumn"*, or *"tune Meowarchy to my apps"*. Link the included skill once:

```bash
ln -s ~/.config/omarchy/plugins/io.github.19naveen.meowarchy/skills/meowarchy-config ~/.claude/skills/
```

Or edit `~/.config/omarchy/meowarchy/settings.json` yourself so you never touch plugin code. Changes apply live:

```json
{ "name": "Mochi", "catColor": "#e07a5f", "bowlLeft": true, "season": "auto", "laserEnabled": true }
```

<details>
<summary>Teach her your apps (<code>apps.json</code>) and weather</summary>

The defaults live in the plugin's `config/apps.json`. Put overrides in `~/.config/omarchy/meowarchy/apps.json`. Every key is optional, your entries win, and `"none"` silences an app:

```json
{
  "version": 1,
  "apps": { "coding": ["my-editor"], "reading": ["obsidian"], "none": ["kitty"] },
  "videoPlayers": { "mpv": ["mpv-wrapper"] },
  "videoSites": ["example.tv"]
}
```

Entries are lower-case app IDs, the classes that `hyprctl clients` lists. They match whole parts only, so `zen` matches `app.zen_browser.zen` but not `zenity`. No agent? Run the helper yourself from the skill folder: `bash config.sh scan`, `bash config.sh show`, or `bash config.sh set catColor '#e0823d'`.

`season` accepts `"auto"` (follows `omarchy-weather-icon` / `omarchy-weather-status`), `"off"`, or a pinned theme (`rain`, `storm`, `windy`, `autumn`, `snow`, `spring`, `summer`, `fog`, `starry`). Test live with `omarchy-shell io.github.19naveen.meowarchy weatherTest rain`.

Popcorn needs the player to report `Playing` over MPRIS while it has focus. Firefox-family browsers count only listed video sites (YouTube, Netflix, Twitch and more). Chromium-family browsers count anything playing.
</details>

<details>
<summary>Screenshot and privacy poses (optional shortcuts)</summary>

Add these to `~/.config/hypr/bindings.lua`:

```lua
local meowarchy = 'bash "$HOME/.config/omarchy/plugins/io.github.19naveen.meowarchy/tools/meowarchy-event.sh"'
o.bind("SUPER + SHIFT + PRINT", "Fullscreen screenshot (Meowarchy)", meowarchy .. " screenshot save")
o.bind("SUPER + ALT + I", "Toggle Meowarchy privacy pose", meowarchy .. " privacy")
o.bind("SUPER + ALT + SHIFT + I", "Brave incognito with Meowarchy", meowarchy .. " private-brave")
```

She reacts to the camera, then peeks back out. Privacy mode only covers her eyes and lasts until you toggle it off. It does not detect incognito windows.
</details>

## Privacy

| She reads | She runs | She never touches |
|---|---|---|
| the focused app's ID, MPRIS play status and video host (e.g. `www.youtube.com`), battery, theme, weather from Omarchy's own `omarchy-weather` scripts (the same wttr.in lookup as your Omarchy weather), workspace, idle | `mkdir` for her own save folder, and Omarchy's weather scripts once an hour while `season` is `auto` | window titles, track titles, keystrokes, notifications |

Her save file is `~/.local/state/omarchy/meowarchy/care.json`, and it never leaves your machine. The optional helpers run only when you start them: the screenshot script calls `omarchy capture`, auto-update runs `omarchy plugin update` for this plugin once per login (a `git fetch` from GitHub, and only if you turned it on), and the skill's `config.sh` reads app classes with `hyprctl`/`jq` and MPRIS names with `busctl`.

## Updates

Turn on auto-update once, and she checks for a new version every time you log in. Each update is validated and rolled back if it breaks, and you get a notification when she updates:

```bash
bash ~/.config/omarchy/plugins/io.github.19naveen.meowarchy/tools/meowarchy-update.sh on   # off · status · now
```

It's off by default. To update by hand: `omarchy plugin update io.github.19naveen.meowarchy --yes`.

## Remove

```bash
bash ~/.config/omarchy/plugins/io.github.19naveen.meowarchy/tools/meowarchy-update.sh off   # if you turned on auto-update
omarchy plugin remove io.github.19naveen.meowarchy --yes
rm -rf ~/.local/state/omarchy/meowarchy ~/.config/omarchy/meowarchy   # optional: her save and your config
```

<details>
<summary>Development</summary>

```bash
node --test tests/*.test.mjs
bash tests/widget-smoke.sh
bash tests/meowarchy-event.sh
bash tests/config-skill.sh
bash tests/meowarchy-update.sh
node tools/animation_preview.mjs --release   # regenerates docs/ (website + gallery)
node tools/weather_preview.mjs --release     # regenerates docs/weather.html
./tools/render_preview.sh                    # regenerates preview.png
omarchy plugin validate .
```

`src/PetWidget.qml` is the widget. `src/core/` holds pure logic and art, `config/apps.json` the app lists, and `i18n/en.json` every string. To check daytime animations after bedtime, run `omarchy-shell io.github.19naveen.meowarchy wakeForTest`.
</details>

## License

MIT. See [LICENSE](LICENSE). Inspired by CatBatt; its MIT notice is kept in [LICENSE](LICENSE).
