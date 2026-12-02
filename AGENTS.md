# AGENTS.md

Meowarchy is a single Omarchy bar widget (QML/Quickshell). No build step, no package manager, no JS dependencies.

## Verify

```bash
node --test tests/*.test.mjs                              # all tests
node --test tests/pet.test.mjs                            # one file
node --test --test-name-pattern='laser' tests/*.test.mjs  # one case
bash tests/widget-smoke.sh                                # QML smoke test on Wayland, with temporary care state
qmllint -I /usr/share/omarchy/shell $(find src -name '*.qml' | sort)
omarchy plugin validate .                                 # silent on success
```

`qmllint` cannot catch runtime binding errors. After changing QML, reload and read the journal:

```bash
omarchy-restart-shell
journalctl --user -t omarchy-shell --since '2 minutes ago' | grep -i meowarchy
```

For live work, link the checkout at `~/.config/omarchy/plugins/io.github.19naveen.meowarchy` (already done on this machine). Quickshell's file watcher is disabled, so a restart is what loads edits.

## Layout

- `src/PetWidget.qml` — `BarWidget` entry; animation state machine, bar layout, care card.
- `src/core/Pet.js` — pure activity/pose policy. Randomness is passed in so tests can drive it.
- `src/core/Care.js` — food/happiness model and v1/v2 → v3 migration.
- `src/core/Appearance.js` — strict `#rrggbb` parsing and contrast ink for custom coats.
- `src/core/CatFrames.js` — inline SVG path data for every pose; large and easy to break.
- `src/state/CareStore.qml` — `pragma Singleton` registered by `src/state/qmldir`; atomic JSON at `${XDG_STATE_HOME:-$HOME/.local/state}/omarchy/meowarchy/care.json`.
- `i18n/en.json` — all user-facing strings; only English ships.

## Test harness quirk

Tests do not load QML. They read `src/core/*.js`, strip the leading `.pragma library`, and run the file in `node:vm` with a fake `module` (see `tests/care.test.mjs`). Keep core JS free of imports/Node APIs and keep the trailing `if (typeof module !== "undefined") module.exports = {...}` guard. QML changes need `qmllint` plus a live shell; tests will not see them.

## Appearance config

There are deliberately no appearance controls in the pet card. `catColor` and `bowlLeft` are per-widget options read with `setting(name, fallback)` from the widget's entry in `~/.config/omarchy/shell.json`:

```bash
omarchy bar set io.github.19naveen.meowarchy catColor '#e07a5f'
omarchy bar set io.github.19naveen.meowarchy bowlLeft true --json
```

`omarchy bar set` applies live. Hand-editing `shell.json` needs `omarchy-restart-shell`. Do not move these into `PersistentProperties` (`remembered` holds only routine internals: meal date, panic/scared flags, laser toggle).

Coat color must update both `CatIcon.iconColor` (fill) and `CatIcon.detailColor` (eyes and knockout lines). `detailColor` is the theme background for the default coat and `Appearance.contrastInk()` for a custom coat. A new detail that is "cut out" of the cat should use `detailColor`, not `Commons.Color.background`.

Bowl side is not just a position: `bowlLeft` drives `laneX`, the cat/rat/laser x offsets, the care-trip target (0 vs `travel`), and the leave exit (`-cat.width - laneX`). Change them together or eating/laser will drift.

## Constraints

- Qt 6.12 / marketplace: never write bare `Color.*`; use `Commons.Color.*`. Import `qs.Commons` for `Style`.
- No network, telemetry, sudo, or reading window titles. Use only the focused window class/app ID, MPRIS playback, and UPower.
- Food-only care is intentional. State schema is v3; add a migration in `Care.js` and bump `version` for any shape change.
- Reduced motion: gate animation on `Style.duration(120) > 0`.
- Naming: Meowarchy, ID `io.github.19naveen.meowarchy`, state directory `omarchy/meowarchy`. CatBatt appears only as inspiration in README and the required MIT copyright in `LICENSE`; do not add its author as a contributor.
- `preview.gif` / `preview.png` are generated: run `./tools/render_preview.sh` (needs `qs`, `ffmpeg`, and Omarchy shell `Commons`/`Ui`; env overrides `OMARCHY_SHELL_DIR`, `MEOWARCHY_PREVIEW_OUT`, `MEOWARCHY_PREVIEW_PNG`, `MEOWARCHY_FRAMES`, `MEOWARCHY_FPS`). Do not hand-edit the previews.
- Marketplace submission requires a root manifest, README with install/removal, LICENSE, `preview.png`, no symlinks, and a free ID. Keep `manifest.json` version in sync with release tags (`vX.Y.Z`).
