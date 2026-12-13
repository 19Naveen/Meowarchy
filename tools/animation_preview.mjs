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
import { model } from "./cat_model.mjs"
import { homeHtml } from "./site_home.mjs"
import { REPO, THEMES, barHtml, baseCss, bowlSvg, footerHtml, headHtml, siteClient } from "./site_shell.mjs"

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
function ui(M, Appearance, theme, B, Site) {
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
  const jumpBox = $("#secPills")
  let section = ""
  const counts = M.clips.reduce((m, c) => (m[c.section] = (m[c.section] || 0) + 1, m), {})
  const slug = s => "sec-" + s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
  const shortSec = s => s.split(" (")[0].replace("Petting and greetings", "Greetings").replace("Work and media", "Work").replace("Food and care", "Care").replace("Screenshots and privacy", "Privacy").replace("Laser pointer", "Laser")
  const cards = M.clips.map((clip, n) => {
    if (clip.section !== section) {
      section = clip.section
      const id = slug(section)
      grid.insertAdjacentHTML("beforeend", `<h2 class="group" id="${id}">${section} <small>${counts[section]}</small></h2>`)
      if (jumpBox) jumpBox.insertAdjacentHTML("beforeend", `<a href="#${id}">${shortSec(section)}</a>`)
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

  const playBtn = $("#playBtn"), copyLinkBtn = $("#copyLinkBtn")
  function syncPlayBtn() {
    if (!playBtn) return
    playBtn.textContent = state.playing ? "Pause" : "Play"
    playBtn.setAttribute("aria-pressed", String(!state.playing))
  }
  function setPlaying(on) { state.playing = !!on; syncPlayBtn() }
  if (playBtn) playBtn.addEventListener("click", () => setPlaying(!state.playing))
  if ($("#prevBtn")) $("#prevBtn").addEventListener("click", () => select(state.current - 1))
  if ($("#nextBtn")) $("#nextBtn").addEventListener("click", () => select(state.current + 1))
  if (copyLinkBtn) copyLinkBtn.addEventListener("click", async () => {
    const url = location.href.split("#")[0] + "#" + M.clips[state.current].action
    const prev = copyLinkBtn.textContent
    try { await navigator.clipboard.writeText(url); copyLinkBtn.textContent = "Copied!" } catch { copyLinkBtn.textContent = "Copied hash" }
    setTimeout(() => { copyLinkBtn.textContent = prev }, 1500)
  })
  addEventListener("keydown", e => {
    if (e.target.closest("input, textarea, select, [contenteditable]")) return
    if (e.key === "ArrowLeft") { e.preventDefault(); select(state.current - 1) }
    else if (e.key === "ArrowRight") { e.preventDefault(); select(state.current + 1) }
    else if (e.key === " " && !e.target.closest("button, a")) { e.preventDefault(); setPlaying(!state.playing) }
  })

  // On the website the page theme paints every cat: coat in the foreground, cut-outs in the bar colour.
  if (Site) {
    Site.onTheme(t => {
      Object.assign(theme, { foreground: t.fg, background: t.well, accent: t.ac, warning: t.wa })
      state.coat = t.fg; state.custom = false
      for (const card of cards) card.shown = -1
      if (cards.length) drawStage(true)
    })
  }
  syncPlayBtn()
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
${release ? headHtml({
    title: "Meowarchy animations",
    description: "Every animation Kitty can show in the Omarchy bar, playing live from the real frame data.",
    ogDescription: "Every pose and animation Kitty can show, playing live at real bar timing."
  }) : `<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Meowarchy animations</title>`}
<style>
${baseCss}
  :root { --bar: ${release ? "var(--well)" : theme.background}; }
  body { font-size: 16px; }
  .page-head { padding: 64px 0 32px; display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 40px; }
  h1 { font-size: clamp(36px, 4.6vw, 60px); line-height: 1.02; margin: 0; }
  .sub { color: var(--mu); margin: 0; max-width: 40em; font-size: 16.5px; text-wrap: pretty; }
  .sec-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 24px; }
  .sec-pills a { font: 500 12.5px var(--sans); color: var(--mu); text-decoration: none; padding: 5px 11px; border-radius: 999px;
    background: var(--sf); box-shadow: inset 0 0 0 1px var(--line); transition: box-shadow .15s, color .15s; }
  .sec-pills a:hover { color: var(--fg); box-shadow: inset 0 0 0 1px var(--ac); }
  .layout { display: grid; grid-template-columns: minmax(0, 1fr) 348px; gap: 28px; align-items: start; }
  #stage { position: sticky; top: 64px; max-height: calc(100vh - 80px); overflow-y: auto; display: flex; flex-direction: column; gap: 14px; padding: 18px;
    background: var(--sf); border-radius: 18px; box-shadow: inset 0 0 0 1px var(--line); }
  .stage-box { position: relative; background: var(--bar); border-radius: 12px; padding: 14px 16px; display: flex; justify-content: center; align-items: flex-end; }
  .stage-box::after { content: ""; position: absolute; left: 16px; right: 16px; bottom: 14px; height: 1px; background: var(--line); opacity: .7; }
  #big, #old { display: block; width: 100%; max-width: 210px; height: auto; }
  #section { margin: 0; color: var(--mu); font-size: 13.5px; }
  #title { margin: 2px 0 4px; font: 650 22px/1.2 var(--mono); letter-spacing: -.01em; }
  #note { margin: 0; color: color-mix(in oklab, var(--fg) 88%, var(--bg)); font-size: 15px; }
  .stage-ctrl { display: flex; flex-wrap: wrap; gap: 6px; }
  .stage-ctrl button { font: 500 12px var(--mono); color: var(--fg); background: var(--well); border: 0; border-radius: 8px; padding: 6px 10px; cursor: pointer;
    box-shadow: inset 0 0 0 1px var(--line); transition: box-shadow .15s, background .15s; }
  .stage-ctrl button:hover { box-shadow: inset 0 0 0 1px var(--ac); }
  .stage-ctrl button[aria-pressed=true] { color: var(--bg); background: var(--ac); box-shadow: none; }
  .stage-ctrl .push { margin-left: auto; }
  .panel-size > span { display: block; color: var(--mu); font-size: 13px; margin-bottom: 8px; }
  .actual-box { position: relative; width: 138px; height: 36px; background: var(--bar); border-radius: 8px; overflow: hidden; box-shadow: inset 0 0 0 1px var(--line); }
  .actual-box svg.cat, .actual-box svg.rat { position: absolute; top: 10px; left: 0; height: 16px; transform-origin: center; }
  .actual-box svg.cat { width: ${checked.CAT_W.toFixed(2)}px; }
  .actual-box svg.rat { width: ${checked.RAT_W.toFixed(2)}px; }
  .actual-box svg.actual-bowl { position: absolute; right: 3px; bottom: 4px; width: 24px; height: 18px; }
  .side-tip { margin: 0; padding-top: 12px; border-top: 1px solid var(--line); color: var(--mu); font-size: 13px; line-height: 1.5; }
  .versions { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .versions figure { margin: 0; } .versions svg { background: var(--bar); border-radius: 10px; max-width: none !important; }
  .versions figcaption, .tag { color: var(--mu); font-size: 12px; }
  .versions figcaption { margin-bottom: 4px; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 6px; }
  .pair > span { display: flex; flex-direction: column; gap: 2px; }
  .pair svg { margin-bottom: 0 !important; }
  #grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(${baseline ? 230 : 168}px, 1fr)); gap: 10px; align-content: start; }
  .group { grid-column: 1 / -1; display: flex; align-items: baseline; gap: 10px; margin: 28px 0 2px; font: 400 24px/1.2 var(--serif); letter-spacing: -.01em; scroll-margin-top: 72px; }
  .group:first-child { margin-top: 0; }
  .group small { font: 500 12px var(--mono); color: var(--mu); }
  .group::after { content: ""; flex: 1; height: 1px; background: var(--line); }
  .card { display: flex; flex-direction: column; align-items: stretch; gap: 3px; text-align: left; padding: 10px 10px 14px; font: inherit; color: var(--fg); cursor: pointer;
    background: var(--sf); border: 0; border-radius: 14px; box-shadow: inset 0 0 0 1px var(--line); transition: box-shadow .2s, transform .25s cubic-bezier(.22,1,.36,1); }
  .card:hover { transform: translateY(-2px); box-shadow: inset 0 0 0 1px var(--line-2), 0 16px 32px -18px rgba(0,0,0,.6); }
  .card svg { width: 100%; height: auto; background: var(--bar); border-radius: 9px; margin-bottom: 8px; }
  .card[aria-pressed=true] { box-shadow: inset 0 0 0 2px var(--ac); }
  .name { font: 600 13.5px var(--mono); padding: 0 2px; }
  .note { font-size: 13.5px; line-height: 1.45; color: var(--mu); padding: 0 2px; }
  .dev-foot { color: var(--mu); font-size: 13px; padding: 24px 0 40px; }
  @media (max-width: 900px) { .layout { grid-template-columns: 1fr; gap: 16px; }
    #stage { order: -1; top: 50px; z-index: 15; max-height: none; flex-direction: row; align-items: center; gap: 12px; padding: 10px 12px;
      border-radius: 14px; margin: 0; box-shadow: inset 0 0 0 1px var(--line), 0 12px 24px -12px rgba(0,0,0,.5); }
    .stage-box { padding: 6px 10px; width: 104px; flex: none; } .stage-box::after { display: none; }
    #big { max-width: 84px; } .versions { flex: none; width: 200px; } #title { font-size: 17px; } #note { font-size: 13.5px; line-height: 1.4; }
    .stage-ctrl, .panel-size, .side-tip { display: none; } }
</style>
</head>
<body>
${release ? barHtml(1, [[REPO, "github"]]) : ""}
<main class="wrap">
<header class="page-head">
  <h1>Every animation</h1>
  <p class="sub"><span class="n-clips">${checked.clips.length}</span> clips Kitty can play, drawn from the real frame data at bar timing.
  ${release ? `Meowarchy ${escape(meta.version)}. Click any card to watch it in the sidebar; the address links straight to it (for example <code>#coding</code>).`
    : `Generated ${escape(meta.generated)} from ${escape(meta.version)} with your Omarchy theme colours.`}${baseline
    ? ` Each pose is shown before (${escape(baseline.tag)}) and after (now), played with today's timing.` : ""}</p>
</header>
  <nav class="sec-pills" id="secPills" aria-label="Animation categories"></nav>
  <div class="layout">
  <div id="grid"></div>
  <aside id="stage" aria-label="Selected animation">
      ${baseline ? `<div class="versions">
        <figure><figcaption>Before · ${escape(baseline.tag)}</figcaption>
          <svg id="old" viewBox="0 0 24 18" role="img" aria-label="Before"><g id="oldCat"></g><g id="oldRat" transform="translate(26 0) scale(0.675 1)"></g></svg></figure>
        <figure><figcaption>After · now</figcaption>
          <svg id="big" viewBox="0 0 24 18" role="img"><g id="bigCat"></g><g id="bigRat" transform="translate(26 0) scale(0.675 1)"></g></svg></figure>
      </div>` : `<div class="stage-box"><svg id="big" viewBox="0 0 24 18" role="img"><g id="bigCat"></g><g id="bigRat" transform="translate(26 0) scale(0.675 1)"></g></svg></div>`}
    <div>
      <p id="section"></p>
      <h2 id="title"></h2>
      <p id="note"></p>
    </div>
    <div class="stage-ctrl">
      <button id="prevBtn" type="button" aria-label="Previous animation">&lsaquo; Prev</button>
      <button id="playBtn" type="button" aria-pressed="false">Pause</button>
      <button id="nextBtn" type="button" aria-label="Next animation">Next &rsaquo;</button>
      <button id="copyLinkBtn" class="push" type="button">Copy link</button>
    </div>
    <div class="panel-size">
      <span>Actual size in your bar: 138 × 36</span>
      <div class="actual-box lane" aria-hidden="true">
        <svg class="cat" viewBox="0 0 24 18"><g></g></svg>
        <svg class="rat" viewBox="0 0 24 18" preserveAspectRatio="none"><g></g></svg>
        <svg class="actual-bowl" viewBox="0 0 24 18">${bowlSvg("var(--bar)")}</svg>
      </div>
    </div>
    <p class="side-tip">Keys: Space to pause, &larr; / &rarr; to step. The small panel shows her true size in your bar.</p>
  </aside>
  </div>
${release ? "" : `<p class="dev-foot">Regenerate with <code>node tools/animation_preview.mjs</code>.</p>`}
</main>
${release ? footerHtml(meta.version) : ""}
<script>
const Frames = ${script(sources.Frames)};
const Pet = ${script(sources.Pet)};
const Appearance = ${script(sources.Appearance)};
const M = (${model})(Frames, Pet);
${baseline ? `const BaselineFrames = ${script(baseline.frames)};
const B = { tag: ${JSON.stringify(baseline.tag)}, poses: ${JSON.stringify(baseline.poses)},
  layers: (pose, i, c) => (${baselineLayers})(BaselineFrames, M.lighter, pose, i, c) };` : "const B = null;"}
${release ? `const Site = (${siteClient})(M, ${JSON.stringify(THEMES)});` : "const Site = null;"}
(${ui})(M, Appearance, ${JSON.stringify(theme)}, B, Site);
</script>
</body>
</html>
`

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, html)
// Release mode also writes the homepage beside the gallery (docs/index.html, published on GitHub Pages).
if (release) writeFileSync(join(dirname(out), "index.html"), homeHtml({ model, sources, version: meta.version, script }))
const frames = checked.clips.reduce((sum, clip) => sum + clip.frames.length, 0)
console.log(`wrote ${out} (${checked.clips.length} clips, ${frames} frames, ${Math.round(html.length / 1024)} KiB, ` +
  (baseline ? `compared with ${baseline.tag})` : "no baseline)"))
