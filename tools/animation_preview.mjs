#!/usr/bin/env node
// Build one self-contained HTML page that plays every Kitty animation from the real frame data.
//   node tools/animation_preview.mjs [out.html]            your theme, beside the baseline (default animations.html, gitignored)
//   node tools/animation_preview.mjs --release [out.html]  the shipped gallery for users (default docs/animations.html):
//     default colours, the manifest version, no baseline; tests/animations-page.test.mjs keeps it current.
// Each pose is shown beside the same pose from a baseline release (MEOWARCHY_BASELINE, default v1.0.0),
// read with `git show`, so changes can be compared. Without git or the tag the page shows only the current art.
// Art comes straight from src/core/CatFrames.js and Pet.js. model() mirrors the layer table in
// src/components/CatIcon.qml and the frame timing in src/PetWidget.qml: update it when those change.
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import vm from "node:vm"
import { homeHtml } from "./site_home.mjs"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const args = process.argv.slice(2)
const release = args.includes("--release")
const out = resolve(args.find(a => !a.startsWith("--")) || join(root, release ? "docs/animations.html" : "animations.html"))

// A core file as an expression: strip the QML pragma, return every top-level function and var.
function namespace(file) { return namespaceOf(readFileSync(join(root, "src/core", file), "utf8")) }
function namespaceOf(source) {
  const src = source.replace(/^\.pragma library\s*/, "")
  const names = [...new Set([...src.matchAll(/^(?:function|var)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]))]
  return `(function () {\n${src}\nreturn { ${names.join(", ")} }\n})()`
}
const sources = { Frames: namespace("CatFrames.js"), Pet: namespace("Pet.js"), Appearance: namespace("Appearance.js"), Care: namespace("Care.js") }

// Baseline release art for the before/after view. Its poses come from that release's frame-coverage test;
// a clip that uses any other pose is marked as new.
const baselineTag = process.env.MEOWARCHY_BASELINE || "v1.0.0"
let baseline = null
if (!release) try {
  const show = path => execFileSync("git", ["-C", root, "show", `${baselineTag}:${path}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
  const list = /const poses = \[([\s\S]*?)\]/.exec(show("tests/pet.test.mjs"))
  baseline = {
    tag: baselineTag,
    frames: namespaceOf(show("src/core/CatFrames.js")),
    poses: list ? [...list[1].matchAll(/"([A-Za-z]+)"/g)].map(m => m[1]) : null
  }
} catch { baseline = null }

// Bar colours from the current Omarchy theme; fallbacks are the shell's palette defaults.
const stateHome = process.env.XDG_STATE_HOME || join(process.env.HOME || "", ".local/state")
const themeFile = join(stateHome, "omarchy/current/theme/colors.toml")
const toml = existsSync(themeFile) ? readFileSync(themeFile, "utf8") : ""
const tomlColor = (key, fallback) =>
  (new RegExp(`^\\s*${key}\\s*=\\s*["'](#[0-9a-fA-F]{6})["']`, "m").exec(toml) || [])[1] || fallback
const theme = release
  ? { foreground: "#cacccc", background: "#101315", accent: "#cacccc", warning: "#c4a35a" }
  : {
    foreground: tomlColor("foreground", "#cacccc"),
    background: tomlColor("background", "#101315"),
    accent: tomlColor("accent", "#cacccc"),
    warning: "#c4a35a"
  }

let version = "working tree"
if (release) version = "v" + JSON.parse(readFileSync(join(root, "manifest.json"), "utf8")).version
else try { version = execFileSync("git", ["-C", root, "describe", "--always", "--dirty"], { encoding: "utf8" }).trim() } catch {}
const now = new Date()
const pad = n => String(n).padStart(2, "0")
const meta = { version, generated: `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}` }

// Pure: clips with per-frame pose, index and lane position, plus the CatIcon layer table.
function model(Frames, Pet) {
  const TICK = 120, LASER_TICK = 65, LANE = 150
  const CAT_W = 16 * Frames.VIEWBOX_WIDTH / Frames.VIEWBOX_HEIGHT, TRAVEL = LANE - CAT_W
  const RAT_W = 16 * 0.9
  const sections = [
    ["Routine", [
      ["rest", 24, "Default idle. She holds still between activities."],
      ["walk", 80, "Strolls along the bar."],
      ["boxSit", 140, "Hops in, ducks out of sight, peeks out with ears and eyes, pops up happy."],
      ["knead", 44, "Making biscuits, with a heart."],
      ["groom", 36, "Paw wash, usually after a meal."],
      ["glance", 18, "Looks toward the side you switched workspace to."],
      ["scamper", 6, "Switching workspace while she rests: a quick dash toward the new side, then the glance."],
      ["themeShake", 24, "You switched Omarchy theme: splashed in the new accent colour, she shakes the paint off, then sparkles."],
      ["yawn", 24, "End of a daytime nap: yawns, then naps again or wakes."]]],
    ["Sleep", [
      ["sleep", 160, "Night (22:00–06:00) and naps. A new frame every 2.4 s; every so often she dreams of fish or yarn."],
      ["tuck", 27, "Curling up when night starts."],
      ["wake", 30, "Morning stretch after the night."],
      ["napTwitch", 1, "Hover over her while she sleeps: one ear twitches."],
      ["sleepPet", 30, "Clicked while asleep: startled, loses 2 happiness, back to sleep."],
      ["sleepMeow", 24, "A sleepy meow."]]],
    ["Play", [
      ["play", 27, "Stalk, pounce, land."],
      ["yarn", 44, "Batting a ball of yarn."],
      ["butterfly", 40, "Swats at a butterfly; it lands on her nose (cross-eyed), then flutters away."],
      ["zoomies", 32, "A sudden sprint across the bar."]]],
    ["Petting and greetings", [
      ["pet", 24, "Left-click while she's awake."],
      ["playPet", 25, "Left-click while she plays: bow, wiggle, pounce."],
      ["meow", 24, "A quiet visual meow."],
      ["idleBlink", 8, "You're back after a minute or more away."],
      ["returnWake", 30, "You're back after five minutes or more: she stretches…"],
      ["returnWalk", 35, "…then walks over to greet you."]]],
    ["Work and media", [
      ["coding", 100, "Editor, IDE, terminal or AI coding app focused (VS Code, Vim, Cursor, Antigravity…)."],
      ["writing", 100, "Office suite, notes, writing or design app focused (LibreOffice, Obsidian, Figma…)."],
      ["reading", 100, "Browser, PDF or e-book reader focused."],
      ["gaming", 100, "Steam, Lutris, gamescope or a game focused."],
      ["chat", 50, "Discord, Slack, Telegram or mail focused."],
      ["movie", 48, "A focused video player or browser is playing video."],
      ["music", 84, "Anything else is playing. A new frame every 840 ms."],
      ["mediaOff", 12, "The last player stopped: headphones off."]]],
    ["Food and care", [
      ["careTripFood", 40, "A meal is due: she walks to the bowl."],
      ["careEat", 84, "Sniffs, eats one serving with kibble flying (about 10 s), licks her lips, then a happy heart."],
      ["treat", 40, "Treat from the right-click card: three bites until the fish is gone, a lick and a happy heart."],
      ["refillAlert", 8, "You refilled the bowl."],
      ["sniffBowl", 12, "She sniffs the refilled bowl."],
      ["hungryMeow", 12, "Bowl at 40% or less: one quiet meow toward it."],
      ["careLeave", 30, "Neglected for too long: she leaves…"],
      ["careReturn", 30, "…and comes back when you refill the bowl."]]],
    ["Battery", [
      ["ratChase", 36, "Battery falls to 20% while discharging: she chases a rat."],
      ["recover", 24, "Plugged in after the low-battery scare."]]],
    ["Laser pointer (65 ms ticks)", [
      ["laserStalk", 24, "Pointer close by: creeping."],
      ["laserChase", 24, "Pointer far away: running."],
      ["laserPounce", 12, "Pointer held still: pounce."],
      ["laserSwat", 24, "Pointer in reach: swatting."],
      ["laserCatch", 18, "Got it. If the dot then moves away or behind her, she lifts her paw to look underneath: where did it go?"],
      ["laserMiss", 12, "Missed, with a skid."],
      ["laserLost", 3, "The pointer left the lane."]]],
    ["Screenshots and privacy", [
      ["cameraShy", 20, "Screenshot helper: camera flash, both paws over her eyes, then she peeks with one eye."],
      ["privacy", 1, "Privacy toggle: sits with both paws over her eyes until you turn it off."]]]
  ]

  // PetWidget.displayPose and the CatIcon frameIndex binding.
  function frameOf(action, t) {
    if (action === "laserLost") return ["laserLost", t * 4]
    if (action === "laserChase") return [action, t]
    if (action.startsWith("laser")) return [action, Math.floor(t / 2)]
    if (action === "cameraShy") return [action, t < 10 ? 0 : 1]
    if (action === "laserCatch") return [action, t < 9 ? 0 : 1]
    if (action === "privacy") return [action, 0]
    if (action === "napTwitch") return [action, 1]
    const pose = action === "treat" ? "eat"
      : action === "careTripFood" ? "walk"
      : action === "play" ? Pet.playStage(t)
      : action === "playPet" ? Pet.playPetStage(t) : action
    const index = ["walk", "returnWalk", "careTripFood", "careLeave", "careReturn"].includes(action) ? Pet.walkFrame(t)
      : action === "ratChase" || action === "zoomies" || action === "scamper" || action === "themeShake" ? t
      : action === "rest" ? 0
      : action === "music" ? Math.floor(t / 7) % 12
      : Math.floor(t / (action === "sleep" ? 20 : action === "boxSit" ? 18 : action === "coding" || action === "writing" ? 4
        : action === "careEat" || action === "treat" ? 3 : 2))
    return [pose, index]
  }

  // PetWidget.step lane speeds, in bar pixels per tick.
  function speedAt(action, t) {
    if (action === "walk" || action === "returnWalk") return 0.34
    if (action === "zoomies") return 2.8
    if (action === "scamper") return 1.6
    if (action === "ratChase") return 2.1
    if (action === "yarn") return t % 8 === 3 || t % 8 === 4 ? 0.65 : 0
    if (action === "butterfly") return t < 16 && (t % 6 === 2 || t % 6 === 3) ? 0.65 : 0
    if (action === "play" && Pet.playStage(t) === "pounce") return [0.8, 1.7, 2.2, 1.7, 0.8][t - 10]
    if (action === "playPet" && Pet.playPetStage(t) === "petPounce") return [0.8, 1.7, 2.2, 1.7, 0.8][t - 15]
    return 0
  }

  function timeline(action, ticks) {
    const laser = action.startsWith("laser")
    const stride = laser || action === "cameraShy" ? 1 : Pet.tickStride(action)
    const ms = action === "laserLost" ? 210 : laser ? LASER_TICK : TICK * stride
    let x = action === "careReturn" ? -CAT_W : action === "careTripFood" ? 8 : TRAVEL * 0.3
    let left = action === "careLeave"
    const frames = []
    for (let t = 0; t < ticks; t += stride) {
      if (action === "careLeave") x = Math.max(-CAT_W, x - 1.4)
      else if (action === "careReturn") x = Math.min(0, x + 1)
      else if (action === "careTripFood") x = Math.min(TRAVEL, x + 0.75)
      else {
        const v = speedAt(action, t)
        x = Math.max(0, Math.min(TRAVEL, x + (left ? -v : v)))
        if (v && (x <= 0 || x >= TRAVEL)) left = !left
      }
      const [pose, index] = frameOf(action, t)
      const rat = action === "ratChase"
        ? { x: Math.max(0, Math.min(LANE - RAT_W, left ? x - CAT_W - 2 : x + CAT_W + 2)), index: Math.floor(t / 2) }
        : null
      frames.push({ pose, index, x, left, rat })
    }
    return { ms, frames }
  }

  const clips = []
  for (const [section, list] of sections)
    for (const [action, ticks, note] of list) clips.push({ section, action, note, ...timeline(action, ticks) })

  // Qt.lighter: scale HSV value, spilling the excess out of saturation.
  function lighter(hex, factor) {
    let [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
    let h = 0, s = max ? d / max : 0, v = max * factor
    if (d) h = (max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6
    if (v > 1) { s = Math.max(0, s - (v - 1)); v = 1 }
    const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), u = v * (1 - (1 - f) * s)
    ;[r, g, b] = [[v, u, p], [q, v, p], [p, v, u], [p, q, v], [u, p, v], [v, p, q]][i % 6]
    return "#" + [r, g, b].map(c => Math.round(c * 255).toString(16).padStart(2, "0")).join("")
  }

  // CatIcon.qml ShapePaths in draw order: [path, fill, stroke, strokeWidth].
  // Mirrors CatIcon's theme-switch splash: the coat blends toward the paint colour and the ink flips to stay readable.
  function mixHex(a, b, t) {
    const ch = (h, k) => parseInt(h.slice(1 + k * 2, 3 + k * 2), 16)
    return "#" + [0, 1, 2].map(k => Math.round(ch(a, k) + (ch(b, k) - ch(a, k)) * t).toString(16).padStart(2, "0")).join("")
  }
  function inkFor(hex) {
    const ch = k => parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16) / 255
    const lin = v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    const l = 0.2126 * lin(ch(0)) + 0.7152 * lin(ch(1)) + 0.0722 * lin(ch(2))
    return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#101010" : "#f7f7f7"
  }
  function layers(pose, i, c, left) {
    const splash = c.splash || "#7aa2f7", amount = Frames.splashAmount(pose, i)
    if (amount > 0) c = Object.assign({}, c, { coat: mixHex(c.coat, splash, amount), detail: amount > 0.5 ? inkFor(splash) : c.detail })
    const is = p => pose === p
    const napping = is("sleep") || is("napTwitch")
    const sleepFrame = is("napTwitch") ? 0 : i
    const curled = napping || (is("sleepPet") && i < 2) || is("sleepMeow") || is("yawn") || (is("tuck") && i >= 8)
    // Paws are coat-coloured with a thin outline (CatIcon.pawStroke), not lighter blobs.
    const paw = c.coat, pawStroke = 0.6
    return [
      [Frames.body(pose, i), c.coat, "", 0, "nonzero"],
      [Frames.face(pose, i), "", c.detail, 0.95],
      curled && [Frames.sleepTail(sleepFrame), lighter(c.coat, 1.14), c.detail, 0.95],
      [Frames.reactionPaw(pose, i), paw, c.detail, pawStroke],
      is("boxSit") && [Frames.boxProp(), "#b68656", c.detail, 0.8],
      is("boxSit") && [Frames.boxDetail(), "", c.detail, 0.6],
      is("boxSit") && [Frames.boxPaws(i), paw, c.detail, pawStroke],
      is("knead") && [Frames.kneadPaws(i), paw, c.detail, pawStroke],
      is("coding") && [Frames.laptopProp(), "#8c9aaf", c.detail, 0.6],
      is("coding") && [Frames.laptopScreen(i), "", "#7df9aa", 0.6],
      is("coding") && [Frames.typingPaws(i), paw, c.detail, pawStroke],
      is("writing") && [Frames.clipboardProp(), "#f4efe1", c.detail, 0.7],
      is("writing") && [Frames.clipboardClip(), "#8c9aaf", c.detail, 0.5],
      is("writing") && [Frames.handwriting(i), "", "#4f6a9a", 0.55],
      is("writing") && [Frames.writingArm(i), "", c.coat, 1.7],
      is("writing") && [Frames.pencilBody(i), "#f4d35e", c.detail, 0.35],
      is("writing") && [Frames.pencilTip(i), "#4a4a55"],
      is("writing") && [Frames.writingPaw(i), paw, c.detail, pawStroke],
      is("movie") && [Frames.popcornTop(i), "#fff4c2", c.detail, 0.6],
      is("movie") && [Frames.popcornKernels(i), "", "#d9a441", 0.45],
      is("movie") && [Frames.popcornBucket(), "#e05252", c.detail, 0.7],
      is("movie") && [Frames.popcornStripes(), "#f7f3ea"],
      (is("music") || (is("mediaOff") && i === 0)) && [Frames.headphones(i), "", "#72b4eb", 1.15],
      is("music") && [Frames.musicNote(i), "", "#f4d35e", 0.95],
      is("chat") && [Frames.chatBubble(i), "#eef0f8", c.detail, 0.65],
      is("chat") && [Frames.chatDots(i), "", c.detail, 1.0],
      is("gaming") && [Frames.gamepadProp(i), "#8e9ad8", c.detail, 0.7],
      is("gaming") && [Frames.gamepadButtons(i), "", "#7df9aa", 0.8],
      is("reading") && [Frames.glasses(i), "", "#607291", 0.75],
      is("reading") && [Frames.bookProp(), "#eee8d5", c.detail, 0.6],
      is("reading") && [Frames.bookLines(), "", "#8c9aaf", 0.4],
      is("eat") && [Frames.fish(i), "#e9a15b", c.detail, 0.5],
      is("eat") && [Frames.fishEye(i), "", c.detail, 0.8],
      is("yarn") && [Frames.yarnBall(i), "#e07a5f"],
      is("yarn") && [Frames.yarnThread(i), "", c.detail, 0.65],
      is("butterfly") && [Frames.butterfly(i), "#7ec8e3"],
      (is("zoomies") || is("laserMiss")) && [Frames.zoomiesDust(i), "", is("laserMiss") ? c.coat : "#a5aebe", 0.9],
      (is("pet") || is("knead")) && [Frames.heart(i), "#ff6b81"],
      is("sleepPet") && i < 8 && ["M 22.5 1.5 L 22.5 3.6 M 22.5 5.4 L 22.5 5.6", "", c.warning, 1.35],
      napping && [Frames.sleepZ(sleepFrame), "", c.coat, 1.35],
      // CatIcon badges: drawn last; "detail" means the cut-out ink colour.
      ...Frames.badge(pose, i, left).map(([d, fill, stroke, w]) =>
        [d, fill === "detail" ? c.detail : fill === "splash" ? splash : fill, stroke === "detail" ? c.detail : stroke === "splash" ? splash : stroke, w])
    ].filter(layer => layer && layer[0])
  }

  return { clips, layers, lighter, rat: Frames.rat, CAT_W, RAT_W, LANE }
}

// v1.0.0's CatIcon.qml ShapePaths in draw order: same [path, fill, stroke, width] shape as model().layers.
// v1.0.0 drew the cut-out lines in the theme background and had no badges or custom-coat ink.
function baselineLayers(F, lighter, pose, i, c) {
  const is = p => pose === p
  const curled = is("sleep") || (is("sleepPet") && i < 2) || is("sleepMeow") || is("yawn") || (is("tuck") && i >= 8)
  const paw = lighter(c.coat, 1.16)
  return [
    [F.body(pose, i), c.coat],
    [F.face(pose, i), "", c.detail, 0.95],
    curled && [F.sleepTail(i), lighter(c.coat, 1.14), c.detail, 0.95],
    is("groom") && [F.groomPaw(i), paw, c.detail, 1.05],
    is("boxSit") && [F.boxProp(), "#b68656", c.detail, 0.8],
    is("boxSit") && [F.boxDetail(), "", c.detail, 0.6],
    is("boxSit") && [F.boxPaws(i), paw, c.detail, 0.85],
    is("knead") && [F.kneadPaws(i), paw, c.detail, 0.95],
    is("coding") && [F.laptopProp(), "#8c9aaf", c.detail, 0.7],
    is("coding") && [F.laptopScreen(i), "", "#7df9aa", 0.8],
    is("coding") && [F.typingPaws(i), paw, c.detail, 0.85],
    is("movie") && [F.popcornTop(i), "#fff4c2", c.detail, 0.6],
    is("movie") && [F.popcornBucket(), "#e05252", c.detail, 0.7],
    is("music") && [F.headphones(i), "", "#72b4eb", 1.15],
    is("music") && [F.musicNote(i), "", "#f4d35e", 0.95],
    is("chat") && [F.chatBubble(i), "#eef0f8", c.detail, 0.65],
    is("chat") && [F.chatDots(i), "", c.detail, 1.0],
    is("gaming") && [F.gamepadProp(i), "#4e566c", c.detail, 0.7],
    is("gaming") && [F.gamepadButtons(i), "", "#7df9aa", 0.8],
    is("reading") && [F.glasses(i), "", "#607291", 0.75],
    is("reading") && [F.bookProp(), "#eee8d5", c.detail, 0.65],
    is("eat") && [F.fish(i), c.coat],
    is("yarn") && [F.yarnBall(i), "#e07a5f"],
    is("yarn") && [F.yarnThread(i), "", c.detail, 0.65],
    is("butterfly") && [F.butterfly(i), "#7ec8e3"],
    is("zoomies") && [F.zoomiesDust(i), "", "#a5aebe", 0.9],
    is("sleepPet") && [F.purrHeart(i), "#ff6b81"],
    (is("pet") || is("knead")) && [F.heart(i), "#ff6b81"],
    is("sleep") && [F.sleepZ(i), "", c.coat, 1.35]
  ].filter(layer => layer && layer[0])
}

// Browser only: builds the gallery and runs one animation loop for every view.
function ui(M, Appearance, theme, B) {
  const $ = s => document.querySelector(s)
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  const state = { coat: theme.foreground, custom: false, playing: !reduce, current: 0 }
  const colors = () => ({
    coat: state.coat, warning: theme.warning,
    // The theme-switch paint is the accent; if the accent equals the coat, use a visible blue.
    splash: theme.accent.toLowerCase() !== state.coat.toLowerCase() ? theme.accent : "#7aa2f7",
    detail: state.custom ? Appearance.contrastInk(state.coat) : theme.background
  })
  // QML ShapePath defaults to odd-even; a fifth entry "nonzero" mirrors ShapePath.WindingFill.
  const svg = (layers) => layers.map(([d, fill, stroke, width, rule]) =>
    `<path d="${d}" fill="${fill || "none"}" fill-rule="${rule || "evenodd"}"` +
    (stroke ? ` stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"` : "") + "/>").join("")
  // Only the lane flips the cat; badges are pre-flipped so their glyphs still read correctly.
  const catMarkup = (f, flipped) => svg(M.layers(f.pose, f.index, colors(), !!flipped))
  // Baseline release: the same pose and frame, drawn with that release's art; null if the pose is new since then.
  const inBaseline = clip => !!B && (!B.poses || clip.frames.every(f => B.poses.includes(f.pose)))
  const beforeMarkup = f => svg(B.layers(f.pose, f.index, { coat: state.coat, warning: theme.warning, detail: theme.background }))
  const newMarkup = `<text x="12" y="10.4" text-anchor="middle" font-size="2.6" fill="#a6a79f" font-family="system-ui, sans-serif">New in this version</text>`
  const ratMarkup = f => f.rat ? `<path d="${M.rat(f.rat.index)}" fill="#a5aebe" fill-rule="evenodd"/>` : ""
  // Grid cards, one per clip, grouped by section.
  const grid = $("#grid")
  let section = ""
  const cards = M.clips.map((clip, n) => {
    if (clip.section !== section) {
      section = clip.section
      grid.insertAdjacentHTML("beforeend", `<h2 class="group">${section}</h2>`)
    }
    grid.insertAdjacentHTML("beforeend",
      `<button class="card" type="button" data-n="${n}" aria-pressed="false">` +
      (B ? `<span class="pair"><span><svg class="before" viewBox="0 0 24 18" aria-hidden="true"><g></g></svg><span class="tag">${B.tag}</span></span>` +
        `<span><svg viewBox="0 0 24 18" aria-hidden="true"><g class="after"></g></svg><span class="tag">now</span></span></span>`
        : `<svg viewBox="0 0 24 18" aria-hidden="true"><g class="after"></g></svg>`) +
      `<span class="name">${clip.action}</span>` +
      `<span class="note">${clip.note}</span></button>`)
    const el = grid.lastElementChild
    el.addEventListener("click", () => select(n))
    const before = el.querySelector(".before g")
    if (before && !inBaseline(clip)) before.innerHTML = newMarkup
    return { el, g: el.querySelector("g.after"), before: before && inBaseline(clip) ? before : null, clip, elapsed: 0, shown: -1 }
  })

  const stage = { elapsed: 0, shown: -1 }
  const big = $("#big"), bigCat = $("#bigCat"), bigRat = $("#bigRat")
  const old = $("#old"), oldCat = $("#oldCat"), oldRat = $("#oldRat")
  const lanes = [...document.querySelectorAll(".lane")].map(lane => ({
    cat: lane.querySelector(".cat"), rat: lane.querySelector(".rat"), before: lane.classList.contains("before-lane")
  }))

  function frameAt(clip, elapsed) { return Math.floor(elapsed / clip.ms) % clip.frames.length }

  function drawStage(force) {
    const clip = M.clips[state.current]
    const n = frameAt(clip, stage.elapsed)
    if (n === stage.shown && !force) return
    stage.shown = n
    const f = clip.frames[n]
    const was = inBaseline(clip)
    big.setAttribute("viewBox", f.rat ? "0 0 44 18" : "0 0 24 18")
    bigCat.innerHTML = catMarkup(f)
    bigRat.innerHTML = ratMarkup(f)
    if (old) {
      old.setAttribute("viewBox", f.rat && was ? "0 0 44 18" : "0 0 24 18")
      oldCat.innerHTML = was ? beforeMarkup(f) : newMarkup
      oldRat.innerHTML = was ? ratMarkup(f) : ""
    }
    for (const lane of lanes) {
      if (lane.before && !was) { lane.cat.querySelector("g").innerHTML = ""; lane.rat.style.display = "none"; continue }
      lane.cat.querySelector("g").innerHTML = lane.before ? beforeMarkup(f) : catMarkup(f, f.left)
      lane.cat.style.transform = `translateX(${f.x}px)` + (f.left ? " scaleX(-1)" : "")
      lane.rat.style.display = f.rat ? "" : "none"
      if (f.rat) {
        lane.rat.querySelector("g").innerHTML = ratMarkup(f)
        lane.rat.style.transform = `translateX(${f.rat.x}px)` + (f.left ? " scaleX(-1)" : "")
      }
    }
  }

  function select(n) {
    state.current = (n + M.clips.length) % M.clips.length
    const clip = M.clips[state.current]
    stage.elapsed = 0
    $("#section").textContent = clip.section
    $("#title").textContent = clip.action
    $("#note").textContent = clip.note
    big.setAttribute("aria-label", `Kitty, ${clip.action}: ${clip.note}`)
    for (const card of cards) card.el.setAttribute("aria-pressed", String(card.clip === clip))
    history.replaceState(null, "", "#" + clip.action)
    drawStage(true)
  }

  let last = performance.now()
  function loop(now) {
    const dt = Math.max(0, Math.min(250, now - last))
    last = now
    if (state.playing) {
      stage.elapsed += dt
      for (const card of cards) card.elapsed += dt
    }
    drawStage(false)
    for (const card of cards) {
      const n = frameAt(card.clip, card.elapsed)
      if (n !== card.shown) {
        card.shown = n
        card.g.innerHTML = catMarkup(card.clip.frames[n])
        if (card.before) card.before.innerHTML = beforeMarkup(card.clip.frames[n])
      }
    }
    requestAnimationFrame(loop)
  }

  select(Math.max(0, M.clips.findIndex(clip => "#" + clip.action === location.hash)))
  requestAnimationFrame(loop)
  document.documentElement.dataset.ready = String(M.clips.length)
}

// Self-check with the real core files before writing: every frame must draw a cat.
const lib = Object.fromEntries(Object.entries(sources).map(([name, src]) => [name, vm.runInNewContext(src)]))
const checked = model(lib.Frames, lib.Pet)
for (const clip of checked.clips) {
  if (!clip.frames.length) throw new Error(`${clip.action}: no frames`)
  for (const f of clip.frames)
    if (!lib.Frames.body(f.pose, f.index)) throw new Error(`${clip.action}: no body path for ${f.pose}[${f.index}]`)
}
if (baseline) {
  const old = vm.runInNewContext(baseline.frames)
  for (const clip of checked.clips) for (const f of clip.frames)
    if ((!baseline.poses || baseline.poses.includes(f.pose)) && !baselineLayers(old, checked.lighter, f.pose, f.index, { coat: "#cccccc", detail: "#111111" }).length)
      throw new Error(`${baseline.tag}: no art for ${f.pose}[${f.index}]`)
}
const escape = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
const script = s => s.replace(/<\/script/gi, "<\\/script")

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Meowarchy animations</title>
<meta name="description" content="Every animation Kitty can show in the Omarchy bar, playing live from the real frame data.">
<meta property="og:title" content="Meowarchy animations">
<meta property="og:description" content="Every pose and animation Kitty can show, playing live at real bar timing.">
<meta property="og:type" content="website">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='5' fill='%2317181b'/%3E%3Cg transform='translate(0 3)'%3E%3Cpath fill='%23f4f2ec' d='M 6.8 6.4 L 7.4 2.6 L 10.2 5.0 Q 11.6 4.8 12.6 5.2 L 14.4 2.8 L 15.0 6.6 Q 16.6 8.2 16.0 10.6 Q 15.4 12.0 13.8 12.4 L 14.8 15.8 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.6 13.6 Q 3.6 11.4 4.8 9.8 Q 2.6 9.8 1.4 8.2 Q 0.8 7.0 2.0 6.4 Q 3.2 6.0 4.2 7.4 Q 5.0 8.2 5.8 8.2 Q 6.2 7.2 6.8 6.4 Z'/%3E%3C/g%3E%3C/svg%3E">
<style>
  :root { color-scheme: dark; --page: #0a0b0d; --panel: #141518; --panel-2: #1b1c20; --line: rgba(255,255,255,.09);
    --text: #f4f2ec; --muted: #a3a49c; --brand: #e8a34c; --brand-2: #f5c177; --accent: #e8a34c;
    --bar: ${theme.background}; }
  * { box-sizing: border-box; }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
  body { margin: 0; color: var(--text); font: 15px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif;
    background: radial-gradient(900px 520px at 82% -10%, rgba(232,163,76,.1), transparent 60%),
      radial-gradient(760px 520px at 8% -4%, rgba(124,140,255,.07), transparent 55%), var(--page); }
  header, main { max-width: 1180px; margin: 0 auto; padding: 0 24px; }
  nav.site { position: sticky; top: 0; z-index: 10; background: rgba(10,11,13,.85); backdrop-filter: blur(12px); border-bottom: 1px solid var(--line); }
  .site-in { max-width: 1180px; margin: 0 auto; padding: 0 24px; min-height: 62px; display: flex; align-items: center; gap: 6px; font-size: 14.5px; }
  .site-in a { color: var(--muted); text-decoration: none; padding: 7px 12px; border-radius: 999px; transition: color .15s, background .15s; }
  .site-in a:hover, .site-in a[aria-current] { color: var(--text); background: rgba(255,255,255,.07); }
  .site-logo { color: var(--text) !important; font-weight: 700; display: inline-flex; align-items: center; gap: 9px; margin-right: auto; padding-left: 0 !important; background: none !important; }
  .site-logo::before { content: ""; width: 32px; height: 32px; flex: none; border-radius: 10px;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cg transform='translate(0 3)'%3E%3Cpath fill='%23f4f2ec' d='M 6.8 6.4 L 7.4 2.6 L 10.2 5.0 Q 11.6 4.8 12.6 5.2 L 14.4 2.8 L 15.0 6.6 Q 16.6 8.2 16.0 10.6 Q 15.4 12.0 13.8 12.4 L 14.8 15.8 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.6 13.6 Q 3.6 11.4 4.8 9.8 Q 2.6 9.8 1.4 8.2 Q 0.8 7.0 2.0 6.4 Q 3.2 6.0 4.2 7.4 Q 5.0 8.2 5.8 8.2 Q 6.2 7.2 6.8 6.4 Z'/%3E%3C/g%3E%3C/svg%3E") center / 21px no-repeat, linear-gradient(145deg, #2b2115, #17181b); border: 1px solid rgba(232,163,76,.35); }
  @media (max-width: 640px) { .site-in a:not(.site-logo):not(:last-child) { display: none; } }
  .site-logo small { font: 600 11px ui-monospace, monospace; color: var(--brand-2); background: rgba(232,163,76,.1);
    border: 1px solid rgba(232,163,76,.3); border-radius: 999px; padding: 2px 8px; }
  .eyebrow { color: var(--brand); font-weight: 700; font-size: 12.5px; letter-spacing: .14em; text-transform: uppercase; margin: 0 0 10px; }
  :focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; border-radius: 6px; }
  ::selection { background: rgba(232,163,76,.35); }
  header { padding-top: 44px; padding-bottom: 22px; }
  h1 { font-size: clamp(30px, 4vw, 42px); font-weight: 750; margin: 0 0 8px; letter-spacing: -.02em; }
  .sub { color: var(--muted); margin: 0; max-width: 52em; }
  .layout { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 24px; align-items: start; padding-bottom: 44px; }
  #stage { position: sticky; top: 78px; height: calc(100vh - 96px); display: flex; flex-direction: column; justify-content: flex-start; padding: 26px 22px;
    background: linear-gradient(180deg, var(--panel-2), var(--panel)); border: 1px solid var(--line); border-radius: 20px;
    box-shadow: 0 30px 70px rgba(0,0,0,.4); }
  #stage > div + div { margin-top: 14px; }
  .panel-size { margin-top: 20px; }
  .panel-size > span { display: block; color: var(--muted); font-size: 12.5px; margin-bottom: 8px; }
  .actual-box { position: relative; width: 138px; height: 36px; background: var(--bar); border: 1px solid rgba(255,255,255,.08); border-radius: 8px; overflow: hidden; }
  .actual-box svg.cat, .actual-box svg.rat { position: absolute; top: 10px; left: 0; height: 16px; transform-origin: center; }
  .actual-box svg.cat { width: ${checked.CAT_W.toFixed(2)}px; }
  .actual-box svg.rat { width: ${checked.RAT_W.toFixed(2)}px; }
  .actual-box svg.actual-bowl { position: absolute; right: 3px; bottom: 4px; width: 24px; height: 18px; }
  #big, #old { display: block; width: 100%; max-width: 300px; margin-inline: auto; height: auto; background: var(--bar); border-radius: 12px; border: 1px solid rgba(255,255,255,.06); }
  .versions { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .versions figure { margin: 0; }
  .versions figcaption, .tag { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; }
  .versions figcaption { margin-bottom: 4px; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 6px; }
  .pair > span { display: flex; flex-direction: column; gap: 2px; }
  .pair svg { margin-bottom: 0 !important; }
  #section { margin: 0; color: var(--brand-2); font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; }
  #title { margin: 4px 0 6px; font: 650 22px/1.2 ui-monospace, "JetBrains Mono", monospace; letter-spacing: -.01em; }
  #note { margin: 0 0 8px; color: #d8d9d2; }
  button { font: inherit; color: var(--text); background: rgba(255,255,255,.05); border: 1px solid var(--line);
    border-radius: 10px; padding: 7px 13px; cursor: pointer; transition: border-color .15s, background .15s; }
  button:hover { border-color: rgba(232,163,76,.5); background: rgba(255,255,255,.08); }
  #grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(${baseline ? 230 : 170}px, 1fr)); gap: 12px; align-content: start; }
  .group { grid-column: 1 / -1; display: flex; align-items: center; gap: 14px; margin: 26px 0 0; font-size: 13px; font-weight: 700;
    letter-spacing: .1em; text-transform: uppercase; color: var(--brand-2); }
  .group::after { content: ""; flex: 1; height: 1px; background: var(--line); }
  .card { display: flex; flex-direction: column; align-items: stretch; gap: 2px; text-align: left; padding: 11px;
    background: linear-gradient(180deg, var(--panel-2), var(--panel)); border: 1px solid var(--line); border-radius: 14px;
    transition: transform .16s, border-color .16s, box-shadow .16s; }
  .card:hover { transform: translateY(-2px); border-color: rgba(255,255,255,.2); box-shadow: 0 14px 30px rgba(0,0,0,.35); }
  .card svg { width: 100%; height: auto; background: var(--bar); border-radius: 9px; margin-bottom: 7px; border: 1px solid rgba(255,255,255,.05); }
  .card[aria-pressed=true] { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent), 0 14px 30px rgba(0,0,0,.35); }
  .name { font: 650 14px ui-monospace, "JetBrains Mono", monospace; }
  .note { font-size: 13px; color: var(--text); opacity: 0.85; }
  footer { max-width: 1180px; margin: 0 auto; padding: 0 24px 44px; color: var(--muted); font-size: 13px; }
  .side-tip { margin-top: auto; padding-top: 18px; color: var(--muted); font-size: 13px; line-height: 1.55; }
  .side-tip b { color: var(--text); font-weight: 650; }
  @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } #stage { position: static; order: -1; height: auto; } #big, #old { max-width: 260px; } .side-tip { display: none; } }
</style>
</head>
<body>
${release ? `<nav class="site" aria-label="Site"><div class="site-in">
  <a class="site-logo" href="index.html">Meowarchy <small>${escape(meta.version)}</small></a>
  <a href="index.html">Home</a><a href="animations.html" aria-current="page">Animations</a><a href="weather.html">Weather</a><a href="https://github.com/19Naveen/Meowarchy">GitHub</a>
</div></nav>` : ""}
<header>
  <p class="eyebrow">Animation gallery</p>
  <h1>Meowarchy animations</h1>
  <p class="sub">Every pose Kitty can show, drawn from the real frame data at bar timing.
  ${release ? `Meowarchy ${escape(meta.version)}.`
    : `Generated ${escape(meta.generated)} from ${escape(meta.version)} with your Omarchy theme colours.`}${baseline
    ? ` Each pose is shown before (${escape(baseline.tag)}) and after (now), played with today's timing.` : ""}</p>
</header>
<main>
  <div class="layout">
  <div id="grid"></div>
  <aside id="stage" aria-label="Selected animation">
    <div>
      ${baseline ? `<div class="versions">
        <figure><figcaption>Before · ${escape(baseline.tag)}</figcaption>
          <svg id="old" viewBox="0 0 24 18" role="img" aria-label="Before"><g id="oldCat"></g><g id="oldRat" transform="translate(26 0) scale(0.675 1)"></g></svg></figure>
        <figure><figcaption>After · now</figcaption>
          <svg id="big" viewBox="0 0 24 18" role="img"><g id="bigCat"></g><g id="bigRat" transform="translate(26 0) scale(0.675 1)"></g></svg></figure>
      </div>` : `<svg id="big" viewBox="0 0 24 18" role="img"><g id="bigCat"></g><g id="bigRat" transform="translate(26 0) scale(0.675 1)"></g></svg>`}
    </div>
    <div>
      <p id="section"></p>
      <h2 id="title"></h2>
      <p id="note"></p>
      <div class="panel-size">
        <span>Actual size in your bar · 138 × 36</span>
        <div class="actual-box lane" aria-hidden="true">
          <svg class="cat" viewBox="0 0 24 18"><g></g></svg>
          <svg class="rat" viewBox="0 0 24 18" preserveAspectRatio="none"><g></g></svg>
          <svg class="actual-bowl" viewBox="0 0 24 18"><g transform="translate(4 3)"><ellipse cx="8" cy="4.2" rx="6.4" ry="1.65" fill="#2c3a49" stroke="#9ab3cf" stroke-width="0.65"/><path d="M 2.5 4.4 Q 8 2.0 13.5 4.4 Q 8 5.5 2.5 4.4 Z" fill="#d99247" stroke="#a86424" stroke-width="0.4"/><circle cx="5.2" cy="4.0" r="0.6" fill="#b56b26"/><circle cx="7.0" cy="3.6" r="0.55" fill="#f2c185"/><circle cx="8.2" cy="2.8" r="0.55" fill="#f2c185"/><circle cx="10.3" cy="3.7" r="0.55" fill="#b56b26"/><path d="M 1.4 4.2 Q 8 5.75 14.6 4.2 C 14.8 7.5 13.4 10.2 11.4 10.7 Q 8 11.4 4.6 10.7 C 2.6 10.2 1.2 7.5 1.4 4.2 Z" fill="#6e88a6" stroke="${theme.background}" stroke-width="0.65" stroke-linejoin="round"/><path d="M 8 9.3 C 7 8.6 6.4 7.8 7.05 7.25 C 7.45 6.92 8 7.3 8 7.65 C 8 7.3 8.55 6.92 8.95 7.25 C 9.6 7.8 9 8.6 8 9.3 Z" fill="#b0c7e0"/></g></svg>
        </div>
      </div>
    </div>
    <div class="side-tip"><b>Now playing</b> in the sidebar while you browse. The 138 × 36 panel underneath her is her true size in your bar.</div>
  </aside>
  </div>
</main>
<footer>Click any card to preview it here. The address links straight to an animation (for example <code>#coding</code>).
${release ? "" : "Regenerate with <code>node tools/animation_preview.mjs</code>."}</footer>
<script>
const Frames = ${script(sources.Frames)};
const Pet = ${script(sources.Pet)};
const Appearance = ${script(sources.Appearance)};
const M = (${model})(Frames, Pet);
${baseline ? `const BaselineFrames = ${script(baseline.frames)};
const B = { tag: ${JSON.stringify(baseline.tag)}, poses: ${JSON.stringify(baseline.poses)},
  layers: (pose, i, c) => (${baselineLayers})(BaselineFrames, M.lighter, pose, i, c) };` : "const B = null;"}
(${ui})(M, Appearance, ${JSON.stringify(theme)}, B);
</script>
</body>
</html>
`

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, html)
// Release mode also writes the homepage beside the gallery (docs/index.html, published on GitHub Pages).
if (release) writeFileSync(join(dirname(out), "index.html"), homeHtml({ model, sources, theme, version: meta.version, script, escape }))
const frames = checked.clips.reduce((sum, clip) => sum + clip.frames.length, 0)
console.log(`wrote ${out} (${checked.clips.length} clips, ${frames} frames, ${Math.round(html.length / 1024)} KiB, ` +
  (baseline ? `compared with ${baseline.tag})` : "no baseline)"))
