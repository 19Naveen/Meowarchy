# AGENTS.md

Meowarchy is a single Omarchy bar widget (QML/Quickshell). No build step, no package manager, no JS dependencies.

## Verify

```bash
node --test tests/*.test.mjs                              # all tests
node --test tests/pet.test.mjs                            # one file
node --test --test-name-pattern='laser' tests/*.test.mjs  # one case
bash tests/widget-smoke.sh                                # QML smoke test on Wayland, with temporary care state
bash tests/meowarchy-event.sh                            # screenshot/privacy helper with mocked desktop commands
bash tests/config-skill.sh                               # skill helper: scan, merge and set with fake apps
bash tests/meowarchy-update.sh                            # opt-in auto-update helper with mocked systemctl/updater
omarchy plugin validate .                                 # silent on success
```

Use Qt 6 `qmllint` (on Arch: `/usr/lib/qt6/bin/qmllint`); the Qt 5 binary cannot parse typed IPC methods. Static lint cannot catch runtime binding errors. After changing QML, reload and read the journal:

```bash
omarchy-restart-shell
journalctl --user -t omarchy-shell --since '2 minutes ago' | grep -i meowarchy
```

For live work, link the checkout at `~/.config/omarchy/plugins/io.github.19naveen.meowarchy` (already done on this machine). Quickshell's file watcher is disabled, so a restart is what loads edits.

## Layout

- `src/PetWidget.qml` — `BarWidget` entry; animation state machine, bar layout, care card.
- `src/core/Pet.js` — pure activity/pose policy. Randomness is passed in so tests can drive it.
- `src/core/Care.js` — food/happiness model, the moment album (`MOMENT_KEYS`, `recordMoment`), and v1–v3 → v4 migration.
- `src/core/Appearance.js` — strict `#rrggbb` parsing and contrast ink for custom coats.
- `src/core/CatFrames.js` — inline SVG path data for every pose; large and easy to break.
- `src/state/CareStore.qml` — `pragma Singleton` registered by `src/state/qmldir`; atomic JSON at `${XDG_STATE_HOME:-$HOME/.local/state}/omarchy/meowarchy/care.json`.
- `src/state/Moments.qml` — shared, session-only screenshot/privacy poses; its IPC only changes visuals, never runs commands.
- `src/state/UserConfig.qml` — singleton for the user's `${XDG_CONFIG_HOME:-~/.config}/omarchy/meowarchy/` (both live-reloaded): `rules` = `config/apps.json` defaults merged with the user's `apps.json` (the `rules` argument of `Pet.windowActivity/videoPlayer/videoSite/isBrowser/browserVideo/mediaPose`), `settings` = the user's `settings.json`.
- `config/apps.json` — every app/browser/player/site list. Never put lists back in `Pet.js`; matching is whole-token (`Pet.appMatches`), user entries checked first.
- `skills/meowarchy-config/` — agent skill plus `config.sh`: `scan` is read-only (desktop entries, window classes via jq, MPRIS bus names); `merge`/`set` write only the user's files, atomically, and only values the widget accepts.
- `i18n/en.json` — all user-facing strings; only English ships.

## Test harness quirk

Tests do not load QML. They read `src/core/*.js`, strip the leading `.pragma library`, and run the file in `node:vm` with a fake `module` (see `tests/care.test.mjs`). Keep core JS free of imports/Node APIs and keep the trailing `if (typeof module !== "undefined") module.exports = {...}` guard. QML changes need `qmllint` plus a live shell; tests will not see them. `tests/pet.test.mjs` builds its `rules` from the real `config/apps.json`. `widget-smoke.sh` runs on a private D-Bus session with a user `apps.json`, and pins every `step()` to noon; pass a date to any new `step()` call, or the wall clock (evening dinner) leaks in.

## Appearance config

There are deliberately no appearance controls in the pet card. User config lives in `${XDG_CONFIG_HOME:-~/.config}/omarchy/meowarchy/`, never in the plugin: `settings.json` holds `name` (synced into `care.json` when changed), `catColor` (`#rrggbb` or `""` for the theme), `bowlLeft`, `season` (`"auto"`, `"off"`, or a pinned theme), and `laserEnabled`. `PetWidget.option(name, fallback)` reads `Store.UserConfig.settings` first, then the older bar setting (`setting()` from `shell.json`) for keys the file leaves out. Add a new user option to `settings.json` the same way, plus `config.sh set` validation and the skill's table. Do not move these into `PersistentProperties` (`remembered` holds only routine internals: meal date, panic/scared flags, laser toggle, and last-applied config sync keys).

Coat color must update both `CatIcon.iconColor` (fill) and `CatIcon.detailColor` (eyes and knockout lines). `detailColor` is the theme background for the default coat and `Appearance.contrastInk()` for a custom coat. A new detail that is "cut out" of the cat should use `detailColor`, not `Commons.Color.background`.

Bowl side is not just a position: `bowlLeft` drives `laneX`, the cat/rat/laser x offsets, the care-trip target (0 vs `travel`), and the leave exit (`-cat.width - laneX`). Change them together or eating/laser will drift.

## Constraints

- Qt 6.12 / marketplace: never write bare `Color.*`; use `Commons.Color.*`. Import `qs.Commons` for `Style`.
- Auto-update is opt-in and lives outside the widget: `tools/meowarchy-update.sh on` writes a systemd user timer that fires once, 1 minute after login (`OnStartupSec=1min`), and runs Omarchy's `omarchy-plugin-update` (fetch, fast-forward, validate, roll back). It skips a symlinked dev checkout. Never add update checks or any network call to QML.
- No telemetry, sudo, or reading window titles. No direct network calls: the only network touch is `WeatherStore.qml` running Omarchy's own `omarchy-weather-icon` / `omarchy-weather-status` scripts (wttr.in) at most once an hour (and when the location or connection changes), and only while at least one widget has `season` set to `"auto"`. Use only the focused window class/app ID, MPRIS playback, and UPower. From MPRIS metadata read only the `xesam:url` host (`Pet.videoSite`); never titles, paths, or queries.
- Food-only care is intentional. State schema is v4 (v4 added `moments`); add a migration in `Care.js` and bump `version` for any shape change. A newer save is rejected by older releases, so mention schema bumps in release notes.
- The moment album is recorded by `PetWidget.trackMoments()` from the drawn pose and frame, once per occurrence (`notedMoments` resets when the action changes). A new moment needs, together: a key in `Care.MOMENT_KEYS`, a tile in the pet card's album model, and `moment.<key>` in `i18n/en.json`.
- Reduced motion: gate animation on `Style.duration(120) > 0`.
- Naming: Meowarchy, ID `io.github.19naveen.meowarchy`, state directory `omarchy/meowarchy`. CatBatt appears only as inspiration in README and the required MIT copyright in `LICENSE`; do not add its author as a contributor.
- `node tools/animation_preview.mjs` writes `animations.html` (gitignored): every pose from the real frame data at widget timing in your theme, beside the same pose from `v1.0.0` (`MEOWARCHY_BASELINE` picks the tag; `baselineLayers()` mirrors that release's `CatIcon.qml`). It checks that each frame draws a body. `model()` (in `tools/cat_model.mjs`, shared by every generated page) mirrors the `CatIcon.qml` layer table and `PetWidget.qml` frame timing; update it when either changes, and add a clip for any new pose.
- The website shell lives in `tools/site_shell.mjs`: the Omarchy-style page themes (stored only in `localStorage`), the bar nav with the walking Kitty, the footer and the self-hosted fonts in `docs/fonts/` (OFL, see `docs/fonts/OFL.txt`). The website makes no third-party requests; keep it that way. Regenerate `docs/weather.html` with `node tools/weather_preview.mjs --release` after shell or weather changes; it is not covered by the stale test.
- `docs/animations.html` ships to users and is published on GitHub Pages (main branch, `/docs` folder) at https://19naveen.github.io/Meowarchy/animations.html; `docs/index.html` is the homepage, written by the same `--release` run from `tools/site_home.mjs` (every cat on it is drawn in the browser from the embedded core files). Anything committed in `docs/` on `main` goes public. Regenerate it with `node tools/animation_preview.mjs --release` after any art or timing change: default colours, the manifest version, no baseline, byte-for-byte reproducible. `tests/animations-page.test.mjs` fails when it is stale.
- `preview.png` is the only preview: a looping animated PNG (APNG) that plays in the README and is the marketplace listing image (it accepts png/jpg/webp/avif, not gif). It is generated: run `./tools/render_preview.sh` (needs `qs`, `ffmpeg`, and Omarchy shell `Commons`/`Ui`; env overrides `OMARCHY_SHELL_DIR`, `MEOWARCHY_PREVIEW_PNG`, `MEOWARCHY_FRAMES`, `MEOWARCHY_FPS`). Do not hand-edit it.
- Marketplace submission requires a root manifest, README with install/removal, LICENSE, `preview.png`, no symlinks, and a free ID. Keep `manifest.json` version in sync with release tags (`vX.Y.Z`).
