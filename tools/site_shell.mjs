// Shared shell for the generated website (docs/index.html, animations.html, weather.html):
// page themes, fonts, the Omarchy-bar nav with a real-size Kitty, the footer, and the browser client
// that switches themes and walks the bar cat. Everything is static and offline: the fonts are
// self-hosted in docs/fonts and the theme choice stays in localStorage.

export const REPO = "https://github.com/19Naveen/Meowarchy"
export const MARKET = "https://plugins.omarchy.org/plugin.html?id=io.github.19naveen.meowarchy"
export const CAT_PATH = "M 6.8 6.4 L 7.4 2.6 L 10.2 5.0 Q 11.6 4.8 12.6 5.2 L 14.4 2.8 L 15.0 6.6 Q 16.6 8.2 16.0 10.6 Q 15.4 12.0 13.8 12.4 L 14.8 15.8 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.6 13.6 Q 3.6 11.4 4.8 9.8 Q 2.6 9.8 1.4 8.2 Q 0.8 7.0 2.0 6.4 Q 3.2 6.0 4.2 7.4 Q 5.0 8.2 5.8 8.2 Q 6.2 7.2 6.8 6.4 Z"

// Omarchy-style palettes. `well` (the bar surface, and the cats' cut-out ink) is derived below.
const PALETTES = [
  { name: "tokyo-night", bg: "#1a1b26", sf: "#222436", fg: "#c0caf5", mu: "#9aa3cf", ac: "#7aa2f7", wa: "#e0af68" },
  { name: "catppuccin-latte", bg: "#eff1f5", sf: "#e3e6ee", fg: "#4c4f69", mu: "#5c5f77", ac: "#1e66f5", wa: "#a85c00", light: true },
  { name: "gruvbox", bg: "#282828", sf: "#32302f", fg: "#ebdbb2", mu: "#bdae93", ac: "#fabd2f", wa: "#fe8019" },
  { name: "rose-pine", bg: "#191724", sf: "#211f30", fg: "#e0def4", mu: "#a9a5c6", ac: "#ebbcba", wa: "#f6c177" },
  { name: "everforest", bg: "#2d353b", sf: "#343f44", fg: "#d3c6aa", mu: "#a7b0a6", ac: "#a7c080", wa: "#dbbc7f" },
  { name: "nord", bg: "#2e3440", sf: "#3b4252", fg: "#eceff4", mu: "#b4bccb", ac: "#88c0d0", wa: "#ebcb8b" }
]
const mix = (a, b, t) => "#" + [0, 1, 2].map(k => {
  const x = parseInt(a.slice(1 + 2 * k, 3 + 2 * k), 16), y = parseInt(b.slice(1 + 2 * k, 3 + 2 * k), 16)
  return Math.round(x + (y - x) * t).toString(16).padStart(2, "0")
}).join("")
export const THEMES = PALETTES.map(t => ({ ...t, well: mix(t.bg, "#000000", t.light ? 0.06 : 0.3) }))

export const escape = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;")

export const bowlSvg = stroke => `<g transform="translate(4 3)"><ellipse cx="8" cy="4.2" rx="6.4" ry="1.65" fill="#2c3a49" stroke="#9ab3cf" stroke-width="0.65"/><path d="M 2.5 4.4 Q 8 2.0 13.5 4.4 Q 8 5.5 2.5 4.4 Z" fill="#d99247" stroke="#a86424" stroke-width="0.4"/><circle cx="5.2" cy="4.0" r="0.6" fill="#b56b26"/><circle cx="7.0" cy="3.6" r="0.55" fill="#f2c185"/><circle cx="8.2" cy="2.8" r="0.55" fill="#f2c185"/><circle cx="10.3" cy="3.7" r="0.55" fill="#b56b26"/><path d="M 1.4 4.2 Q 8 5.75 14.6 4.2 C 14.8 7.5 13.4 10.2 11.4 10.7 Q 8 11.4 4.6 10.7 C 2.6 10.2 1.2 7.5 1.4 4.2 Z" fill="#6e88a6" style="stroke:${stroke}" stroke-width="0.65" stroke-linejoin="round"/><path d="M 1.9 4.45 Q 8 5.85 14.1 4.45 M 2.9 6.2 Q 3.1 8.3 4.3 9.4" fill="none" stroke="#9ab3cf" stroke-width="0.6" stroke-linecap="round"/><path d="M 8 9.3 C 7 8.6 6.4 7.8 7.05 7.25 C 7.45 6.92 8 7.3 8 7.65 C 8 7.3 8.55 6.92 8.95 7.25 C 9.6 7.8 9 8.6 8 9.3 Z" fill="#b0c7e0"/></g>`

// A command with a copy button. Keep shell commands easy to scan; `bare` omits the `$ ` prompt (for JSON).
export const cmd = (c, opts = {}) => `<div class="cmd${opts.bare ? " bare" : ""}"><code${opts.nowrap ? ' class="nowrap"' : ""}>${escape(c).replace(/\//g, "/<wbr>").replace(/(--[\w-]+)/g, '<span class="nb">$1</span>')}</code><button type="button" data-copy="${escape(c)}">Copy</button></div>`

const icon = encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect width='24' height='24' rx='5' fill='#1a1b26'/><g transform='translate(0 3)'><path fill='#c0caf5' d='${CAT_PATH}'/></g></svg>`)

// <head> contents shared by every page. The inline script picks the theme before first paint.
export function headHtml({ title, description, ogDescription }) {
  const names = JSON.stringify(THEMES.map(t => t.name))
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${escape(description)}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${escape(ogDescription)}">
<meta property="og:type" content="website">
<meta name="theme-color" content="${THEMES[0].bg}">
<link rel="icon" href="data:image/svg+xml,${icon}">
<link rel="preload" href="fonts/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/young-serif.woff2" as="font" type="font/woff2" crossorigin>
<script>(function () { var names = ${names}, t = null
  try { t = localStorage.getItem("meowarchy-theme") } catch (e) {}
  document.documentElement.dataset.theme = names.indexOf(t) >= 0 ? t
    : matchMedia("(prefers-color-scheme: light)").matches ? "catppuccin-latte" : "tokyo-night" })()</script>`
}

const themeVars = t => `--bg: ${t.bg}; --sf: ${t.sf}; --fg: ${t.fg}; --mu: ${t.mu}; --ac: ${t.ac}; --wa: ${t.wa}; --well: ${t.well}; color-scheme: ${t.light ? "light" : "dark"};`

export const baseCss = `
  @font-face { font-family: "Young Serif"; src: url(fonts/young-serif.woff2) format("woff2"); font-weight: 400; font-display: swap; }
  @font-face { font-family: "Hanken Grotesk"; src: url(fonts/hanken-grotesk.woff2) format("woff2"); font-weight: 400 800; font-display: swap; }
  @font-face { font-family: "JetBrains Mono"; src: url(fonts/jetbrains-mono.woff2) format("woff2"); font-weight: 400 700; font-display: swap; }
  :root { ${themeVars(THEMES[0])}
    --line: color-mix(in oklab, var(--fg) 13%, transparent); --line-2: color-mix(in oklab, var(--fg) 22%, transparent);
    --serif: "Young Serif", Georgia, serif; --sans: "Hanken Grotesk", system-ui, sans-serif; --mono: "JetBrains Mono", ui-monospace, monospace; }
${THEMES.map(t => `  :root[data-theme="${t.name}"] { ${themeVars(t)} }`).join("\n")}
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; scroll-padding-top: 60px; scrollbar-color: var(--line-2) var(--bg); }
  @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } *, *::before, *::after { transition: none !important; animation: none !important; } }
  ::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
  body { margin: 0; background: var(--bg); color: var(--fg); font: 17px/1.6 var(--sans); -webkit-font-smoothing: antialiased; }
  ::selection { background: var(--ac); color: var(--bg); }
  :focus-visible { outline: 2px solid var(--ac); outline-offset: 3px; border-radius: 6px; }
  a { color: inherit; text-decoration-color: color-mix(in oklab, var(--ac) 60%, transparent); text-underline-offset: 4px; text-decoration-thickness: 1.5px; }
  a:hover { text-decoration-color: var(--ac); }
  code { font-family: var(--mono); font-size: .86em; }
  h1, h2 { font-family: var(--serif); font-weight: 400; letter-spacing: -.02em; text-wrap: balance; }
  .wrap { max-width: 1200px; margin: 0 auto; padding: 0 32px; }
  @media (max-width: 640px) { .wrap { padding: 0 20px; } }
  .nb { white-space: nowrap; }

  /* Authentic Omarchy bar: emblem, workspaces (1 home, 2 animations, 3 weather), live Kitty + ceramic bowl, centered weather/clock, right status tray. */
  .bar { position: sticky; top: 0; z-index: 20; height: 40px; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; padding: 0 14px;
    background: color-mix(in oklab, var(--well) 94%, transparent); backdrop-filter: blur(12px);
    border-bottom: 1.5px solid color-mix(in oklab, var(--wa) 48%, var(--line)); font: 500 12.5px var(--mono); }
  .bar-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .bar-mark { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: 5px; color: var(--fg); text-decoration: none; flex: none; opacity: .88; transition: opacity .15s, background .15s; }
  .bar-mark:hover { opacity: 1; background: var(--line); }
  .bar-mark svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.55; stroke-linecap: round; stroke-linejoin: round; }
  .ws { display: flex; align-items: center; gap: 3px; }
  .ws a { display: inline-flex; align-items: center; justify-content: center; gap: 5px; white-space: nowrap; height: 24px; padding: 0 8px; border-radius: 5px;
    text-decoration: none; color: var(--mu); transition: background .18s, color .18s; }
  .ws a:hover { color: var(--fg); background: var(--line); }
  .ws a[aria-current] { background: color-mix(in oklab, var(--fg) 88%, var(--wa)); color: var(--bg); font-weight: 700; }
  .ws a em { font-style: normal; opacity: .7; } .ws a[aria-current] em { opacity: .9; }
  .bar .bar-lane { position: relative; width: 132px; height: 34px; flex: none; border-radius: 6px; overflow: hidden; }
  #bar-cat { position: absolute; left: 0; top: 9px; height: 21px; width: 28px; }
  .bar-bowl { position: absolute; right: 2px; bottom: 5px; width: 22px; height: 17px; pointer-events: none; }
  .bar-mid { display: flex; align-items: center; gap: 10px; justify-self: center; color: var(--fg); white-space: nowrap; }
  .bar-w { display: inline-flex; align-items: center; color: var(--mu); text-decoration: none; transition: color .15s; }
  .bar-w:hover { color: var(--ac); }
  .bar-w svg, .tray svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.65; stroke-linecap: round; stroke-linejoin: round; }
  #clock { font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
  .bar-media { display: inline-flex; align-items: center; gap: 5px; color: var(--mu); text-decoration: none; font-size: 12px; transition: color .15s; }
  .bar-media:hover { color: var(--fg); }
  .bar-media i { font-style: normal; font-size: 9px; opacity: .8; }
  .bar .right { display: flex; align-items: center; gap: 12px; justify-self: end; color: var(--mu); }
  .bar .right a { text-decoration: none; white-space: nowrap; transition: color .15s; } .bar .right a:hover { color: var(--fg); }
  .tray { display: inline-flex; align-items: center; gap: 9px; color: var(--mu); opacity: .78; }
  .tray .bars { display: inline-flex; align-items: flex-end; gap: 2px; height: 11px; }
  .tray .bars s { width: 2.5px; border-radius: 1px; background: currentColor; text-decoration: none; }
  .theme-btn { display: inline-flex; align-items: center; gap: 7px; font: inherit; font-size: 12px; color: var(--fg); background: var(--sf); border: 0;
    border-radius: 999px; box-shadow: inset 0 0 0 1px var(--line); padding: 3px 9px 3px 7px; cursor: pointer; transition: box-shadow .18s; }
  .theme-btn:hover { box-shadow: inset 0 0 0 1px var(--ac); }
  .theme-btn i { width: 9px; height: 9px; border-radius: 50%; background: var(--ac); box-shadow: 0 0 0 1.5px var(--line-2); }
  @media (max-width: 1160px) { .tray, .bar-media { display: none; } }
  @media (max-width: 880px) { .bar { grid-template-columns: 1fr auto; } .bar-mid, .bar .hide-s, .theme-btn .theme-name { display: none; } .theme-btn { padding: 5px; } }
  @media (max-width: 640px) { .bar { gap: 6px; padding: 0 8px; } .bar-left { gap: 6px; } .ws a { padding: 0 6px; gap: 4px; font-size: 11px; height: 22px; }
    .bar .bar-lane { width: auto; flex: 1; min-width: 54px; max-width: 112px; } }

  .btn { display: inline-flex; align-items: center; gap: 10px; padding: 12px 20px; border-radius: 12px; font-weight: 650; text-decoration: none; background: var(--ac); color: var(--bg);
    box-shadow: 0 8px 20px -10px rgba(0,0,0,.55); transition: transform .25s cubic-bezier(.22,1,.36,1), box-shadow .25s, filter .2s; }
  .btn:hover { transform: translateY(-2px); filter: brightness(1.06); box-shadow: 0 14px 28px -12px rgba(0,0,0,.6); }
  .btn.ghost { background: transparent; color: var(--fg); box-shadow: inset 0 0 0 1px var(--line-2); }
  .btn.ghost:hover { box-shadow: inset 0 0 0 1px var(--ac); }
  .cmd { display: flex; border-radius: 12px; overflow: hidden; background: var(--well); box-shadow: inset 0 0 0 1px var(--line); }
  .cmd code { flex: 1; min-width: 0; padding: 12px 15px; overflow-wrap: break-word; line-height: 1.55; font-size: 13.5px; }
  .cmd code.nowrap { white-space: nowrap; overflow-x: auto; scrollbar-width: none; font-size: 11px; letter-spacing: -.01em; padding: 12px 12px; }
  .cmd code.nowrap wbr { display: none; }
  @media (max-width: 640px) { .cmd code.nowrap { white-space: pre-wrap; font-size: 12.5px; padding: 12px 15px; } .cmd code.nowrap wbr { display: inline; } }
  .cmd code.nowrap::-webkit-scrollbar { display: none; }
  .cmd:not(.bare) code::before { content: "$ "; color: var(--ac); }
  .cmd button { flex: none; font: 600 12.5px var(--sans); color: var(--fg); background: transparent; border: 0; border-left: 1px solid var(--line); padding: 0 15px; cursor: pointer; transition: background .15s, color .15s; }
  .cmd button:hover { background: var(--line); }
  .cmd button.copied { color: var(--ac); }

  footer.foot { border-top: 1px solid var(--line); margin-top: 72px; padding: 28px 0 48px; color: var(--mu); font-size: 14.5px; }
  footer.foot .wrap { display: flex; flex-wrap: wrap; gap: 12px 24px; justify-content: space-between; }
  footer.foot nav { display: flex; gap: 20px; flex-wrap: wrap; } footer.foot a { text-decoration: none; } footer.foot a:hover { color: var(--fg); }
`

// Shared Omarchy navbar matching the real top bar: emblem + workspaces + Meowarchy widget left, weather/clock center, tray/theme right.
export const WORKSPACES = [["index.html", "home"], ["animations.html", "animations"], ["weather.html", "weather"]]

export function barHtml(activeIdxOrList, links) {
  const workspaces = typeof activeIdxOrList === "number"
    ? WORKSPACES.map(([href, label], i) => [href, label, i === activeIdxOrList])
    : activeIdxOrList
  const omarchyMark = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3"/><rect x="5" y="5" width="6" height="6" rx="1"/></svg>`
  const cloudIco = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 12h7a2.5 2.5 0 0 0 .4-4.96A3.6 3.6 0 0 0 5 6.4 2.8 2.8 0 0 0 4.5 12Z"/></svg>`
  const tray = `<span class="tray" aria-hidden="true">` +
    `<svg viewBox="0 0 16 16"><path d="M4 7h6v3.5a3 3 0 0 1-6 0V7ZM10 7.5h1.5a1.5 1.5 0 0 1 0 3H10"/></svg>` +
    `<svg viewBox="0 0 16 16"><path d="M2.5 10.5a6.5 6.5 0 0 1 11 0M5 12.5a3.5 3.5 0 0 1 6 0M8 14.2h.01"/></svg>` +
    `<svg viewBox="0 0 16 16"><path d="M3 6.5v3h2.8L9.5 13V3L5.8 6.5H3ZM12 5.5a3.5 3.5 0 0 1 0 5"/></svg>` +
    `<svg viewBox="0 0 16 16"><rect x="4" y="3" width="8" height="10.5" rx="1.5"/><path d="M6.5 3V2h3v1M8.5 6l-2 3h2.5l-1.5 2.5"/></svg>` +
    `<span class="bars"><s style="height:6px"></s><s style="height:9px"></s><s style="height:5px"></s><s style="height:8px"></s></span>` +
    `</span>`
  return `<nav class="bar" aria-label="Site">
  <div class="bar-left">
    <a class="bar-mark" href="index.html" aria-label="Meowarchy home">${omarchyMark}</a>
    <div class="ws">${workspaces.map(([href, label, current], i) =>
      `<a href="${href}" data-ws="${i}"${current ? ' aria-current="page"' : ""}><em>${i + 1}</em><span>${escape(label)}</span></a>`).join("")}</div>
    <div class="bar-lane" id="bar-lane" aria-hidden="true"><svg id="bar-cat" viewBox="0 0 24 18"><g></g></svg><svg class="bar-bowl" viewBox="0 0 24 18">${bowlSvg("var(--well)")}</svg></div>
  </div>
  <div class="bar-mid">
    <a class="bar-w" href="weather.html" title="Weather and seasons">${cloudIco}</a>
    <span id="clock" aria-hidden="true">Mon 14 Dec 12:48 AM</span>
    <a class="bar-media" href="animations.html#music"><i>▸</i> Kitty · Purring</a>
  </div>
  <div class="right">
    <button class="theme-btn" type="button" data-cycle aria-label="Switch to the next theme"><i></i><span class="theme-name">tokyo-night</span></button>
    ${tray}${(links || [[REPO, "github"]]).map(([href, label, current]) => {
    const cls = href.startsWith("http") ? "hide-s" : ""
    return `<a${cls ? ` class="${cls}"` : ""} href="${href}"${current ? ' aria-current="page"' : ""}>${label}</a>`
  }).join("")}
  </div>
</nav>`
}

export function footerHtml(version) {
  return `<footer class="foot"><div class="wrap"><span>Meowarchy ${escape(version)} · MIT licence · made for <a href="https://omarchy.org">Omarchy</a></span>
<nav aria-label="Footer"><a href="index.html">Home</a><a href="animations.html">Animations</a><a href="weather.html">Weather</a><a href="${REPO}/releases">Releases</a><a href="${REPO}">Source</a><a href="${MARKET}">Marketplace</a></nav></div></footer>`
}

// Browser only. Owns the page theme, the bar cat, the clock and copy buttons, and lends pages
// a tiny clip player so every Kitty on a page shares one look.
export function siteClient(M, THEMES) {
  const root = document.documentElement, $ = s => document.querySelector(s)
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches
  const listeners = []
  let T = THEMES.find(t => t.name === root.dataset.theme) || THEMES[0]
  const svg = layers => layers.map(([d, fill, stroke, width, rule]) =>
    `<path d="${d}" fill="${fill || "none"}" fill-rule="${rule || "evenodd"}"` +
    (stroke ? ` stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"` : "") + "/>").join("")
  const colors = () => ({ coat: T.fg, detail: T.well, warning: T.wa, splash: T.ac })
  const cat = (pose, i, left, c) => svg(M.layers(pose, i, c || colors(), !!left))
  const clip = a => M.clips.find(k => k.action === a)

  function apply(t, changed) {
    T = t; root.dataset.theme = t.name
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = t.bg
    for (const b of document.querySelectorAll("[data-theme]")) b.setAttribute("aria-pressed", String(b.dataset.theme === t.name))
    for (const n of document.querySelectorAll(".theme-name")) n.textContent = t.name
    for (const fn of listeners) fn(T, changed)
  }
  // The new theme spreads from the control in a circle, like paint; every Kitty gets splashed.
  function switchTo(name, from) {
    const t = THEMES.find(x => x.name === name); if (!t || t === T) return
    try { localStorage.setItem("meowarchy-theme", name) } catch (e) {}
    const go = () => apply(t, true)
    if (!document.startViewTransition || still || !from) return go()
    const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    document.startViewTransition(go).ready.then(() => root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
      { duration: 700, easing: "cubic-bezier(.22,1,.36,1)", pseudoElement: "::view-transition-new(root)" }))
  }
  for (const b of document.querySelectorAll("[data-theme]")) b.addEventListener("click", () => switchTo(b.dataset.theme, b))
  for (const b of document.querySelectorAll("[data-cycle]")) b.addEventListener("click", () =>
    switchTo(THEMES[(THEMES.indexOf(T) + 1) % THEMES.length].name, b))

  // A player runs a routine of clips on one <svg>; `once` jumps the queue (a splash, a dash).
  const player = (el, routine, opts) => Object.assign({ el, g: el.querySelector("g"), routine, at: 0, t: 0, once: null, shown: "" }, opts)
  const current = p => p.once ? p.once[0] : p.routine[p.at]
  function step(p, dt) {
    const a = current(p), k = clip(a), len = k.ms * k.frames.length
    p.t += dt
    if (p.t >= (p.once ? len : Math.max(Math.min(len, p.cap || 6500), p.min || 2600))) {
      p.t = 0
      if (p.once) { p.once.shift(); if (!p.once.length) p.once = null } else p.at = (p.at + 1) % p.routine.length
    }
  }
  function frame(p) {
    const a = current(p), k = clip(a)
    const n = p.once ? Math.min(k.frames.length - 1, Math.floor(p.t / k.ms)) : Math.floor(p.t / k.ms) % k.frames.length
    return { action: a, f: k.frames[n], n }
  }
  function draw(p, f, key, left) { key += T.name; if (key !== p.shown) { p.shown = key; p.g.innerHTML = cat(f.pose, f.index, left) } }
  const splash = p => { p.once = ["themeShake"]; p.t = 0 }

  // The bar cat walks her lane, dashes when the workspace changes, and gets splashed by a new theme.
  const lane = $("#bar-lane"), barEl = $("#bar-cat")
  const bar = barEl && player(barEl, ["walk", "rest", "groom", "walk", "yarn", "knead", "walk", "butterfly"])
  const scamper = () => { if (bar) { bar.once = ["scamper", "glance"]; bar.t = 0 } }
  // Switching workspaces (1 Home, 2 Animations, 3 Weather) dashes the bar cat toward the new workspace.
  const activeWs = document.querySelector('.ws a[aria-current="page"]')
  if (activeWs && bar) {
    const curWs = Number(activeWs.dataset.ws)
    try {
      const prev = sessionStorage.getItem("meowarchy-ws")
      if (prev !== null && Number(prev) !== curWs && !still) scamper()
      sessionStorage.setItem("meowarchy-ws", String(curWs))
    } catch {}
  }
  listeners.push((t, changed) => { if (changed && bar) splash(bar) })
  const clock = $("#clock")
  const tick = () => {
    const d = new Date()
    const day = d.toLocaleDateString("en-US", { weekday: "short" })
    const mon = d.toLocaleDateString("en-US", { month: "short" })
    const t = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    clock.textContent = `${day} ${d.getDate()} ${mon} ${t}`
  }
  if (clock) { tick(); setInterval(tick, 15000) }
  let last = performance.now()
  function loop(now) {
    const dt = Math.max(0, Math.min(250, now - last)); last = now
    if (!still) step(bar, dt)
    const { action, f, n } = frame(bar), s = Math.max(24, lane.clientWidth - 26) / M.LANE
    draw(bar, f, action + n, f.left)
    barEl.style.transform = `translateX(${(f.x * s).toFixed(1)}px)` + (f.left ? " scaleX(-1)" : "")
    requestAnimationFrame(loop)
  }
  if (bar) requestAnimationFrame(loop)

  for (const b of document.querySelectorAll("[data-copy]")) b.addEventListener("click", async () => {
    const label = b.textContent
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied"; b.classList.add("copied") }
    catch (e) { b.textContent = "Select to copy" }
    setTimeout(() => { b.textContent = label; b.classList.remove("copied") }, 1600)
  })

  function spy(selector = ".ws a") {
    const ws = [...document.querySelectorAll(selector)]
    if (!ws.length) return
    let at = 0
    const io = new IntersectionObserver(es => {
      for (const e of es) if (e.isIntersecting) {
        const i = ws.findIndex(a => a.hash === "#" + e.target.id)
        if (i < 0 || i === at) continue
        at = i
        scamper()
        ws.forEach((a, j) => a.toggleAttribute("aria-current", j === i))
      }
    }, { rootMargin: "-35% 0px -55% 0px" })
    ws.forEach(a => { const s = a.hash && document.getElementById(a.hash.slice(1)); if (s) io.observe(s) })
  }

  apply(T, false)
  return {
    get theme() { return T }, still, svg, cat, clip, colors, player, step, frame, draw, splash, scamper, spy, switchTo,
    onTheme(fn) { listeners.push(fn); fn(T, false) }
  }
}
