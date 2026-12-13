// The Meowarchy homepage (docs/index.html), written by `node tools/animation_preview.mjs --release`.
// Every cat on the page is drawn in the browser from the real frame data, with the same model()
// as the gallery, so the homepage can never show art the plugin doesn't have.

// Browser only: animates the hero bar, the feature cards and the coat picker.
function homeClient(M, Appearance, Care, theme) {
  const $ = s => document.querySelector(s)
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches
  const coat = { value: theme.foreground, custom: false }
  const colors = () => ({
    coat: coat.value, warning: theme.warning, splash: "#7aa2f7",
    detail: coat.custom ? Appearance.contrastInk(coat.value) : theme.background
  })
  const svg = (layers) => layers.map(([d, fill, stroke, width, rule]) =>
    `<path d="${d}" fill="${fill || "none"}" fill-rule="${rule || "evenodd"}"` +
    (stroke ? ` stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"` : "") + "/>").join("")
  const cat = (pose, i, left) => svg(M.layers(pose, i, colors(), !!left))
  const clip = action => M.clips.find(k => k.action === action)

  // ---- Hero: a day in the bar, one clip after another, with a caption.
  const STORY = [
    ["walk", "She patrols her lane."],
    ["coding", "You open your editor: she codes with you."],
    ["music", "Music starts: headphones on."],
    ["laserChase", "You hover the bar: she chases the red laser."],
    ["laserPounce", "Hold still and she pounces…"],
    ["laserCatch", "…and checks under her paw. Where did it go?"],
    ["treat", "A treat, bite by bite, then a happy heart."],
    ["themeShake", "New theme? She gets splashed in it and shakes it off."],
    ["butterfly", "A butterfly lands on her nose."],
    ["boxSit", "If it fits, she sits. And peeks."],
    ["sleep", "At night she curls up and dreams."]
  ]
  const laneEl = $("#lane"), heroCat = $("#hero-cat"), heroCap = $("#hero-cap"), dot = $("#laser-dot"), rat = $("#hero-rat")
  let scene = 0, sceneTime = 0, shown = ""
  function laneScale() { return laneEl.clientWidth / M.LANE }
  function drawHero() {
    const [action, caption] = STORY[scene]
    const c = clip(action)
    const n = Math.min(c.frames.length - 1, Math.floor(sceneTime / c.ms))
    const f = c.frames[n]
    const key = action + n + coat.value
    if (key !== shown) {
      shown = key
      heroCat.querySelector("g").innerHTML = cat(f.pose, f.index, f.left)
      const k = laneScale()
      heroCat.style.transform = `translateX(${(f.x * k).toFixed(1)}px)` + (f.left ? " scaleX(-1)" : "")
      const laser = action.startsWith("laser") && action !== "laserCatch"
      dot.style.display = laser ? "" : "none"
      if (laser) dot.style.transform = `translateX(${((f.x + (f.left ? -6 : M.CAT_W + 4)) * k).toFixed(1)}px)`
      rat.style.display = "none"
      heroCap.textContent = caption
    }
  }
  // Long clips (sleep, box) play their first few seconds, so the story keeps moving.
  const sceneLength = action => Math.min(clip(action).ms * clip(action).frames.length, action === "sleep" ? 9000 : 6000)

  // ---- Feature cards: each loops through its clips.
  const cards = [...document.querySelectorAll("[data-clips]")].map(el => ({
    el, g: el.querySelector("svg g"), actions: el.dataset.clips.split(" "), at: 0, time: 0, shown: ""
  }))
  function drawCard(card) {
    const c = clip(card.actions[card.at])
    const n = Math.floor(card.time / c.ms) % c.frames.length
    const f = c.frames[n]
    const key = card.at + ":" + n + coat.value
    if (key !== card.shown) { card.shown = key; card.g.innerHTML = cat(f.pose, f.index, false) }
  }

  // ---- Moment album: all 40 tiles, a few already "found".
  const SEEN = ["yarn", "zoomies", "butterflyNose", "boxPeek", "knead", "dreamFish", "treat", "bowlMeal", "pet", "idleBlink", "coding", "music", "movie", "themeShake", "wake", "tuck"]
  function drawAlbum() {
    $("#album-grid").innerHTML = Care.MOMENT_GROUPS.map(([g, keys]) =>
      `<div class="grp"><span class="grp-name">${{ play: "Play", cozy: "Cozy", food: "Food", withYou: "With you", work: "Work and media", day: "Her day" }[g]}</span>` +
      `<div class="tiles">${keys.map(k => { const [pp, ii] = M.momentArt(k); const name = k.replace(/([a-z0-9])([A-Z])/g, "$1 $2"); const label = name.charAt(0).toUpperCase() + name.slice(1); return `<span class="tile ${SEEN.includes(k) ? "" : "dim"}" title="${label}"><svg viewBox="0 0 24 18">${cat(pp, ii, false)}</svg><span class="tile-name">${label}</span></span>` }).join("")}</div></div>`).join("")
  }

  // ---- One loop for everything.
  let last = performance.now()
  function loop(now) {
    // The first rAF timestamp can be earlier than performance.now() at setup; never step backwards.
    const dt = Math.max(0, Math.min(250, now - last)); last = now
    if (!still) {
      sceneTime += dt
      if (sceneTime >= sceneLength(STORY[scene][0])) { scene = (scene + 1) % STORY.length; sceneTime = 0 }
      for (const card of cards) {
        card.time += dt
        const c = clip(card.actions[card.at])
        if (card.time >= Math.max(c.ms * c.frames.length, 2400)) { card.at = (card.at + 1) % card.actions.length; card.time = 0 }
      }
    }
    drawHero()
    for (const card of cards) drawCard(card)
    requestAnimationFrame(loop)
  }

  // ---- Coat picker recolours every cat on the page.
  for (const b of document.querySelectorAll("[data-coat]")) b.addEventListener("click", () => {
    coat.value = b.dataset.coat; coat.custom = b.dataset.coat !== theme.foreground
    for (const x of document.querySelectorAll("[data-coat]")) x.setAttribute("aria-pressed", String(x === b))
    shown = ""; for (const card of cards) card.shown = ""; drawAlbum()
  })

  // ---- Copy buttons.
  for (const b of document.querySelectorAll("[data-copy]")) b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied" }
    catch (e) { b.textContent = "Select and copy" }
    setTimeout(() => { b.textContent = "Copy" }, 1600)
  })

  $("#stat-clips").textContent = M.clips.length
  $("#stat-moments").textContent = Care.MOMENT_KEYS.length
  drawAlbum()
  requestAnimationFrame(loop)
  document.documentElement.dataset.ready = "home"
}

export function homeHtml({ model, sources, theme, version, script, escape }) {
  const repo = "https://github.com/19Naveen/Meowarchy"
  const market = "https://plugins.omarchy.org/plugin.html?id=io.github.19naveen.meowarchy"
  const install = "omarchy plugin add https://github.com/19Naveen/Meowarchy.git --enable"
  const card = (icon, title, text, clips) => `
      <article class="feature" data-clips="${clips}">
        <div class="stage"><svg viewBox="0 0 24 18" aria-hidden="true"><g></g></svg></div>
        <h3><span class="ficon" aria-hidden="true">${icon}</span> ${title}</h3>
        <p>${text}</p>
      </article>`
  const copy = cmd => `<div class="cmd"><code>${escape(cmd)}</code><button type="button" data-copy="${escape(cmd)}">Copy</button></div>`
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Meowarchy · a virtual pet cat for your Omarchy bar</title>
<meta name="description" content="An animated virtual pet cat for the Omarchy bar. Kitty naps, chases your laser pointer, eats from her food bowl, and reacts to your apps, music and videos. No telemetry, no window titles, no keystrokes.">
<meta property="og:title" content="Meowarchy · a virtual pet cat for your Omarchy bar">
<meta property="og:description" content="She types when you code, chases your laser, and curls up at night. Free and open source for Omarchy.">
<meta property="og:type" content="website">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='5' fill='%2317181b'/%3E%3Cg transform='translate(0 3)'%3E%3Cpath fill='%23f4f2ec' d='M 6.8 6.4 L 7.4 2.6 L 10.2 5.0 Q 11.6 4.8 12.6 5.2 L 14.4 2.8 L 15.0 6.6 Q 16.6 8.2 16.0 10.6 Q 15.4 12.0 13.8 12.4 L 14.8 15.8 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.6 13.6 Q 3.6 11.4 4.8 9.8 Q 2.6 9.8 1.4 8.2 Q 0.8 7.0 2.0 6.4 Q 3.2 6.0 4.2 7.4 Q 5.0 8.2 5.8 8.2 Q 6.2 7.2 6.8 6.4 Z'/%3E%3C/g%3E%3C/svg%3E">
<style>
  :root { color-scheme: dark; --page: #0a0b0d; --panel: #141518; --panel-2: #1b1c20; --line: rgba(255,255,255,.09);
    --text: #f4f2ec; --muted: #a3a49c; --brand: #e8a34c; --brand-2: #f5c177; --green: #7bd88f; --red: #ff8580; --blue: #7db8f0;
    --bar: ${theme.background}; --coat: ${theme.foreground}; }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } * { transition: none !important; animation: none !important; } }
  body { margin: 0; color: var(--text); font: 16px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif;
    background: radial-gradient(900px 520px at 82% -10%, rgba(232,163,76,.11), transparent 60%),
      radial-gradient(760px 520px at 8% -4%, rgba(124,140,255,.08), transparent 55%), var(--page); }
  a { color: inherit; }
  .wrap { max-width: 1120px; margin: 0 auto; padding: 0 24px; }
  :focus-visible { outline: 2px solid var(--brand); outline-offset: 3px; border-radius: 6px; }
  ::selection { background: rgba(232,163,76,.35); }

  nav.site { position: sticky; top: 0; z-index: 10; background: rgba(10,11,13,.82); backdrop-filter: blur(12px); border-bottom: 1px solid var(--line); }
  nav.site .wrap { display: flex; align-items: center; gap: 20px; min-height: 62px; padding-top: 6px; padding-bottom: 6px; }
  .logo { display: flex; align-items: center; gap: 10px; font-weight: 700; text-decoration: none; font-size: 17px; letter-spacing: -.01em; }
  .logo .mark { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; flex: none;
    background: linear-gradient(145deg, #2b2115, #17181b); border: 1px solid rgba(232,163,76,.35); box-shadow: 0 4px 14px rgba(0,0,0,.35); }
  .logo .mark svg { width: 21px; }
  .logo small { font: 600 11px ui-monospace, monospace; color: var(--brand-2); background: rgba(232,163,76,.1);
    border: 1px solid rgba(232,163,76,.3); border-radius: 999px; padding: 2px 8px; }
  nav.site ul { display: flex; align-items: center; gap: 4px; list-style: none; margin: 0 0 0 auto; padding: 0; font-size: 14.5px; }
  nav.site ul a { text-decoration: none; color: var(--muted); padding: 7px 12px; border-radius: 999px; transition: color .15s, background .15s; }
  nav.site ul a:hover { color: var(--text); background: rgba(255,255,255,.06); }
  nav.site ul a[aria-current] { color: var(--text); background: rgba(255,255,255,.09); }
  @media (max-width: 760px) { nav.site ul li.opt { display: none; } .desk-right { display: none; } }

  .hero { position: relative; padding: 92px 0 26px; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; text-align: center; }
  .hero::before { content: ""; position: absolute; inset: -30px -24px auto; height: 600px; pointer-events: none;
    background-image: linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px);
    background-size: 54px 54px;
    -webkit-mask-image: radial-gradient(72% 92% at 50% 0%, #000 25%, transparent 78%); mask-image: radial-gradient(72% 92% at 50% 0%, #000 25%, transparent 78%); }
  .hero > * { position: relative; }
  .hero-copy { display: flex; flex-direction: column; align-items: center; width: 100%; max-width: 920px; min-width: 0; }
  .demo { width: 100%; max-width: 1020px; margin-top: 56px; text-align: left; }
  .badge { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--brand-2);
    border: 1px solid rgba(232,163,76,.35); background: rgba(232,163,76,.09); border-radius: 999px; padding: 5px 13px; }
  .badge .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--green); box-shadow: 0 0 0 3px rgba(123,216,143,.18); animation: pulse 2.4s infinite; }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .45; } }
  .eyebrow { color: var(--brand); font-weight: 700; font-size: 12.5px; letter-spacing: .14em; text-transform: uppercase; margin: 0 0 10px; }
  h1 { overflow-wrap: break-word; font-size: clamp(44px, 7vw, 78px); font-weight: 750; line-height: 1.05; margin: 18px 0 18px; letter-spacing: -.025em; }
  h1 .grad { background: linear-gradient(92deg, var(--brand), #f7d08a 60%, var(--brand-2)); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .lede { font-size: 20px; color: #c9cac3; margin: 0 auto 28px; max-width: 38em; }
  .cta { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 18px; }
  .btn { display: inline-flex; align-items: center; gap: 8px; padding: 11px 18px; border-radius: 12px; font-weight: 600; text-decoration: none;
    font-size: 15px; border: 1px solid var(--line); background: rgba(255,255,255,.045); transition: transform .15s, border-color .15s, filter .15s; }
  .btn.primary { background: linear-gradient(135deg, #f0ad55, #dd9435); color: #221503; border-color: transparent; box-shadow: 0 10px 26px rgba(232,163,76,.28); }
  .btn:hover { filter: brightness(1.08); transform: translateY(-1px); border-color: rgba(255,255,255,.22); }
  .btn.primary:hover { border-color: transparent; }
  .trust { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 20px; list-style: none; margin: 20px 0 0; padding: 0; font-size: 13.5px; color: var(--muted); }
  .trust li::before { content: "✓"; color: var(--green); font-weight: 700; margin-right: 7px; }
  .cmd { width: min(720px, 100%); min-width: 0; display: flex; align-items: stretch; border: 1px solid var(--line); border-radius: 12px; overflow: hidden;
    background: #070809; box-shadow: inset 0 1px 0 rgba(255,255,255,.05), 0 12px 30px rgba(0,0,0,.3); }
  .cmd code { flex: 1; min-width: 0; padding: 12px 15px; font: 13.5px ui-monospace, "JetBrains Mono", monospace; overflow-x: auto; white-space: nowrap; }
  .step .cmd code { white-space: normal; overflow-wrap: anywhere; line-height: 1.55; }
  @media (max-width: 640px) { .hero .cmd code { white-space: normal; overflow-wrap: anywhere; line-height: 1.55; } }
  .cmd code::before { content: "$  "; color: var(--brand); }
  .cmd button { font: inherit; font-size: 13px; font-weight: 600; color: var(--text); background: var(--panel-2); border: 0; border-left: 1px solid var(--line); padding: 0 16px; cursor: pointer; transition: color .15s; }
  .cmd button:hover { color: var(--brand-2); }

  .desk { background: linear-gradient(180deg, #17181d, #101114); border: 1px solid var(--line); border-radius: 20px; overflow: hidden;
    box-shadow: 0 40px 90px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.02) inset; }
  .desk-head { display: flex; align-items: center; gap: 12px; padding: 11px 16px; border-bottom: 1px solid var(--line);
    font: 12px ui-monospace, monospace; color: var(--muted); background: rgba(255,255,255,.025); }
  .desk-head .dots { display: flex; gap: 6px; } .desk-head .dots i { width: 9px; height: 9px; border-radius: 50%; background: #34363c; }
  .desk-head .dots i:first-child { background: #e8a34c; }
  .desk-body { padding: 24px 22px 20px; background: radial-gradient(120% 160% at 82% 0%, #2a2238 0%, #151620 48%, #0f1013 100%); }
  .mockbar { height: 72px; background: var(--bar); border-radius: 12px; display: flex; align-items: center; gap: 14px; padding: 0 14px;
    font: 13px ui-monospace, monospace; color: var(--coat); box-shadow: inset 0 1px 0 rgba(255,255,255,.07), 0 14px 34px rgba(0,0,0,.4); }
  .ws { display: flex; gap: 5px; } .ws i { width: 23px; height: 23px; display: grid; place-items: center; border-radius: 8px; font-style: normal;
    font-size: 11.5px; font-weight: 600; color: var(--coat); opacity: .55; background: rgba(255,255,255,.05); }
  .ws i.on { opacity: 1; background: var(--coat); color: var(--bar); }
  .mock-ico { opacity: .65; font-size: 15px; }
  .lane { position: relative; flex: 1; height: 100%; }
  .lane .cat { position: absolute; left: 0; top: 13px; height: 44px; width: ${(44 * 24 / 18).toFixed(1)}px; transform-origin: center; transition: transform .07s linear; }
  #laser-dot { position: absolute; left: 0; top: 44px; width: 8px; height: 8px; border-radius: 50%; background: #ff3b3b; box-shadow: 0 0 8px 2px rgba(255,59,59,.7); transition: transform .07s linear; }
  .bowl { width: 42px; flex: none; }
  .clock { opacity: .85; }
  .hero-cap { margin: 16px 2px 0; padding-left: 12px; border-left: 3px solid var(--brand); color: #d8d9d2; font-size: 14.5px; min-height: 24px; }
  .coats { display: flex; gap: 9px; align-items: center; margin-top: 14px; font-size: 13px; color: var(--muted); flex-wrap: wrap; }
  .coats button { width: 26px; height: 26px; border-radius: 50%; border: 0; cursor: pointer; padding: 0; box-shadow: 0 0 0 2px rgba(10,11,13,.9), 0 0 0 3px rgba(255,255,255,.14); transition: transform .12s, box-shadow .12s; }
  .coats button:hover { transform: scale(1.12); }
  .coats button[aria-pressed=true] { box-shadow: 0 0 0 2px rgba(10,11,13,.9), 0 0 0 4px var(--brand); }

  .marquee { overflow: hidden; margin: 26px 0 6px; -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
    mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
  .mtrack { display: flex; gap: 10px; width: max-content; animation: mq 34s linear infinite; }
  .mtrack span { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 999px; white-space: nowrap;
    border: 1px solid var(--line); background: rgba(255,255,255,.035); color: #c9cac3; font-size: 13.5px; }
  @keyframes mq { to { transform: translateX(-50%); } }

  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 16px 0 8px; }
  @media (max-width: 760px) { .stats { grid-template-columns: repeat(2, 1fr); } }
  .stat { position: relative; background: linear-gradient(180deg, var(--panel-2), var(--panel)); border: 1px solid var(--line);
    border-radius: 16px; padding: 20px; overflow: hidden; }
  .stat::before { content: ""; position: absolute; inset: 0 0 auto; height: 2px; background: linear-gradient(90deg, var(--brand), transparent 75%); }
  .stat b { display: block; font-size: 32px; font-weight: 750; line-height: 1.1; letter-spacing: -.02em;
    background: linear-gradient(92deg, var(--brand-2), var(--brand)); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .stat span { color: var(--muted); font-size: 14px; }

  section { padding: 58px 0; }
  h2 { font-size: clamp(27px, 3.4vw, 36px); font-weight: 750; margin: 0 0 8px; letter-spacing: -.02em; }
  .sub { color: var(--muted); margin: 0 0 28px; max-width: 46em; }
  .features { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 980px) { .features { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 560px) { .features { grid-template-columns: 1fr; } }
  .feature { background: linear-gradient(180deg, var(--panel-2), var(--panel)); border: 1px solid var(--line); border-radius: 18px;
    padding: 14px; transition: transform .18s, border-color .18s, box-shadow .18s; }
  .feature:hover { transform: translateY(-3px); border-color: rgba(232,163,76,.38); box-shadow: 0 18px 40px rgba(0,0,0,.35); }
  .feature .stage { background: radial-gradient(130% 170% at 50% 0%, rgba(255,255,255,.08), transparent 60%), var(--bar);
    border: 1px solid rgba(255,255,255,.06); border-radius: 12px; height: 100px; display: flex; align-items: center; justify-content: center; margin-bottom: 13px; }
  .feature .stage svg { height: 78px; width: auto; }
  .feature h3 { display: flex; align-items: center; gap: 9px; margin: 0 0 5px; font-size: 16.5px; font-weight: 650; }
  .feature .ficon { display: inline-grid; place-items: center; width: 28px; height: 28px; flex: none; border-radius: 9px; font-size: 14px;
    background: rgba(232,163,76,.12); border: 1px solid rgba(232,163,76,.28); }
  .feature p { margin: 0; color: #c2c3bc; font-size: 14.5px; }

  .album { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 900px) { .album { grid-template-columns: 1fr; } }
  .grp { background: linear-gradient(180deg, var(--panel-2), var(--panel)); border: 1px solid var(--line); border-radius: 16px; padding: 14px; transition: border-color .18s; }
  .grp:hover { border-color: rgba(255,255,255,.18); }
  .grp-name { font-size: 12.5px; color: var(--brand-2); font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
  .tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 10px; }
  .tile { background: radial-gradient(130% 170% at 50% 0%, rgba(255,255,255,.06), transparent 60%), var(--bar);
    border: 1px solid rgba(255,255,255,.05); border-radius: 9px; aspect-ratio: 24/18; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 5px 4px 4px; }
  .tile svg { flex: 1; min-height: 0; width: 88%; } .tile.dim svg { opacity: .38; }
  .tile-name { font-size: 8.5px; line-height: 1.25; letter-spacing: .02em; color: var(--muted); text-align: center; max-width: 100%;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 2px; }
  .tile.dim .tile-name { opacity: .55; }

  .when { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 980px) { .when { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 620px) { .when { grid-template-columns: 1fr; } }
  .when-card { display: flex; gap: 14px; align-items: flex-start; padding: 18px; border-radius: 16px;
    background: linear-gradient(180deg, var(--panel-2), var(--panel)); border: 1px solid var(--line);
    transition: transform .18s, border-color .18s, box-shadow .18s; }
  .when-card:hover { transform: translateY(-3px); border-color: rgba(232,163,76,.38); box-shadow: 0 18px 40px rgba(0,0,0,.35); }
  .when-icon { display: inline-grid; place-items: center; width: 38px; height: 38px; flex: none; border-radius: 12px; font-size: 18px;
    background: rgba(232,163,76,.12); border: 1px solid rgba(232,163,76,.28); }
  .when-card b { display: block; font-weight: 650; font-size: 15.5px; line-height: 1.35; margin: 2px 0 4px; color: var(--text); }
  .when-card span { color: #b7b8b1; font-size: 14.5px; line-height: 1.5; }

  .privacy { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; align-items: start; }
  @media (max-width: 860px) { .privacy { grid-template-columns: 1fr; } }
  .p-card { background: linear-gradient(180deg, var(--panel-2), var(--panel)); border: 1px solid var(--line); border-radius: 18px; padding: 20px; }
  .p-card h3 { display: flex; align-items: center; gap: 9px; margin: 0 0 10px; font-size: 13.5px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
  .p-card .picon { display: inline-grid; place-items: center; width: 27px; height: 27px; border-radius: 9px; font-size: 13px; letter-spacing: 0; }
  .p-card ul { margin: 0; padding-left: 18px; color: #c2c3bc; font-size: 14.5px; } .p-card li { margin: 5px 0; }
  .reads h3 { color: var(--blue); } .runs h3 { color: var(--green); } .never h3 { color: var(--red); }
  .reads .picon { background: rgba(125,184,240,.12); border: 1px solid rgba(125,184,240,.3); }
  .runs .picon { background: rgba(123,216,143,.12); border: 1px solid rgba(123,216,143,.3); }
  .never .picon { background: rgba(255,133,128,.12); border: 1px solid rgba(255,133,128,.3); }

  .steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 900px) { .steps { grid-template-columns: 1fr; } }
  .step { background: linear-gradient(180deg, var(--panel-2), var(--panel)); border: 1px solid var(--line); border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 11px; }
  .step h3 { display: flex; align-items: center; margin: 0; font-size: 16.5px; }
  .step p { margin: 0; color: #c2c3bc; font-size: 14.5px; overflow-wrap: anywhere; }
  .step .cmd { margin-top: auto; }
  .num { width: 29px; height: 29px; flex: none; border-radius: 50%; background: linear-gradient(135deg, #f0ad55, #dd9435); color: #221503;
    display: inline-flex; align-items: center; justify-content: center; font-weight: 750; margin-right: 10px; box-shadow: 0 6px 16px rgba(232,163,76,.3); }
  pre.json { margin: 0; background: #070809; border: 1px solid var(--line); border-radius: 12px; padding: 13px 15px; font: 13px ui-monospace, monospace; overflow-x: auto; white-space: pre-wrap; overflow-wrap: anywhere; }

  .band { background: linear-gradient(135deg, #3d2712, #1d150d 52%, #121317); border: 1px solid rgba(232,163,76,.32); border-radius: 24px;
    padding: 40px; display: flex; gap: 24px; align-items: center; justify-content: space-between; flex-wrap: wrap; box-shadow: 0 30px 70px rgba(0,0,0,.4); }
  .band h2 { margin: 0 0 6px; } .band p { margin: 0; color: #d8c9ae; }
  footer { border-top: 1px solid var(--line); margin-top: 56px; padding: 34px 0 54px; color: var(--muted); font-size: 14px; }
  footer .wrap { display: flex; gap: 18px; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; }
  footer nav { display: flex; gap: 18px; flex-wrap: wrap; }
  footer a { color: var(--muted); text-decoration: none; } footer a:hover { color: var(--text); }
</style>
</head>
<body>
<nav class="site" aria-label="Site">
  <div class="wrap">
    <a class="logo" href="index.html">
      <span class="mark"><svg viewBox="0 0 24 18" aria-hidden="true"><path fill="${theme.foreground}" d="M 6.8 6.4 L 7.4 2.6 L 10.2 5.0 Q 11.6 4.8 12.6 5.2 L 14.4 2.8 L 15.0 6.6 Q 16.6 8.2 16.0 10.6 Q 15.4 12.0 13.8 12.4 L 14.8 15.8 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.6 13.6 Q 3.6 11.4 4.8 9.8 Q 2.6 9.8 1.4 8.2 Q 0.8 7.0 2.0 6.4 Q 3.2 6.0 4.2 7.4 Q 5.0 8.2 5.8 8.2 Q 6.2 7.2 6.8 6.4 Z"/></svg></span>
      Meowarchy <small>${escape(version)}</small>
    </a>
    <ul>
      <li class="opt"><a href="#features">Features</a></li>
      <li class="opt"><a href="#privacy">Privacy</a></li>
      <li class="opt"><a href="#install">Install</a></li>
      <li class="opt"><a href="animations.html">Animations</a></li>
      <li class="opt"><a href="weather.html">Weather</a></li>
      <li><a href="${repo}">GitHub</a></li>
    </ul>
  </div>
</nav>

<main>
<div class="wrap">
  <header class="hero">
    <div class="hero-copy">
      <div class="badge"><span class="dot" aria-hidden="true"></span>Free &amp; open source · MIT · for Omarchy 4.6+</div>
      <h1>A tiny cat who <span class="grad">lives in your bar.</span></h1>
      <p class="lede">Kitty naps, chases your laser pointer, eats from her food bowl and keeps you company while you code, read, or watch. She never reads your windows or keystrokes.</p>
      ${copy(install)}
      <div class="cta">
        <a class="btn primary" href="#install">Get Kitty</a>
        <a class="btn" href="animations.html">See every animation</a>
        <a class="btn" href="${market}">♥ On Omarchy plugins</a>
      </div>
      <ul class="trust">
        <li>No telemetry, ever</li><li>Offline by default</li><li>No extra packages</li>
      </ul>
    </div>
    <div class="demo">
      <div class="desk">
        <div class="desk-head"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span>Omarchy bar · live demo</span><span class="desk-right" style="margin-left:auto">watch her day ↻</span></div>
        <div class="desk-body">
        <div class="mockbar" role="img" aria-label="Kitty in an Omarchy bar, playing through her day">
          <div class="ws" aria-hidden="true"><i class="on">1</i><i>2</i><i>3</i><i>4</i><i>5</i></div>
          <div class="lane" id="lane">
            <span id="laser-dot" style="display:none"></span>
            <svg class="cat" id="hero-cat" viewBox="0 0 24 18" aria-hidden="true"><g></g></svg>
            <svg id="hero-rat" style="display:none" aria-hidden="true"></svg>
          </div>
          <span class="mock-ico" aria-hidden="true">♪</span>
          <svg class="bowl" viewBox="0 0 24 18" aria-hidden="true"><g transform="translate(4 3)"><ellipse cx="8" cy="4.2" rx="6.4" ry="1.65" fill="#2c3a49" stroke="#9ab3cf" stroke-width="0.65"/><path d="M 2.5 4.4 Q 8 2.0 13.5 4.4 Q 8 5.5 2.5 4.4 Z" fill="#d99247" stroke="#a86424" stroke-width="0.4"/><circle cx="5.2" cy="4.0" r="0.6" fill="#b56b26"/><circle cx="7.0" cy="3.6" r="0.55" fill="#f2c185"/><circle cx="8.2" cy="2.8" r="0.55" fill="#f2c185"/><circle cx="10.3" cy="3.7" r="0.55" fill="#b56b26"/><path d="M 1.4 4.2 Q 8 5.75 14.6 4.2 C 14.8 7.5 13.4 10.2 11.4 10.7 Q 8 11.4 4.6 10.7 C 2.6 10.2 1.2 7.5 1.4 4.2 Z" fill="#6e88a6" stroke="${theme.background}" stroke-width="0.65" stroke-linejoin="round"/><path d="M 1.9 4.45 Q 8 5.85 14.1 4.45 M 2.9 6.2 Q 3.1 8.3 4.3 9.4" fill="none" stroke="#9ab3cf" stroke-width="0.6" stroke-linecap="round"/><path d="M 8 9.3 C 7 8.6 6.4 7.8 7.05 7.25 C 7.45 6.92 8 7.3 8 7.65 C 8 7.3 8.55 6.92 8.95 7.25 C 9.6 7.8 9 8.6 8 9.3 Z" fill="#b0c7e0"/></g></svg>
          <span class="clock" aria-hidden="true">12:00</span>
        </div>
        <p class="hero-cap" id="hero-cap" aria-live="polite"></p>
        <div class="coats" role="group" aria-label="Try a coat colour">Try a coat:
          <button type="button" data-coat="${theme.foreground}" aria-pressed="true" style="background:${theme.foreground}" aria-label="Theme colour"></button>
          <button type="button" data-coat="#e0823d" aria-pressed="false" style="background:#e0823d" aria-label="Ginger"></button>
          <button type="button" data-coat="#2b2b2e" aria-pressed="false" style="background:#2b2b2e;border-color:#555" aria-label="Black"></button>
          <button type="button" data-coat="#f1e3c8" aria-pressed="false" style="background:#f1e3c8" aria-label="Cream"></button>
          <button type="button" data-coat="#8fa3b8" aria-pressed="false" style="background:#8fa3b8" aria-label="Blue grey"></button>
        </div>
        </div>
      </div>
    </div>
  </header>

  <div class="marquee" aria-hidden="true"><div class="mtrack"><span>💻 codes with you</span><span>🔴 laser chases</span><span>🌧️ weather moods</span><span>🐟 treats, bite by bite</span><span>😴 dreams of fish</span><span>🎨 theme splashes</span><span>🦋 butterfly moments</span><span>📸 a 40-moment album</span><span>🎧 headphones on</span><span>🐀 rat patrol</span><span>💻 codes with you</span><span>🔴 laser chases</span><span>🌧️ weather moods</span><span>🐟 treats, bite by bite</span><span>😴 dreams of fish</span><span>🎨 theme splashes</span><span>🦋 butterfly moments</span><span>📸 a 40-moment album</span><span>🎧 headphones on</span><span>🐀 rat patrol</span></div></div>

  <div class="stats">
    <div class="stat"><b id="stat-clips">50+</b><span>animations, all readable at bar size</span></div>
    <div class="stat"><b id="stat-moments">40</b><span>moments to collect in her album</span></div>
    <div class="stat"><b>0</b><span>telemetry, titles, or keystrokes read</span></div>
    <div class="stat"><b>1</b><span>command run: <code>mkdir</code> for her save folder</span></div>
  </div>

  <section id="features">
    <p class="eyebrow">Features</p>
    <h2>She notices what you're doing</h2>
    <p class="sub">Every animation below is the real art from the plugin, playing at bar speed. Each moment gets a bold little sign beside her, so you can tell what she's up to in a 16 px bar.</p>
    <div class="features">
      ${card("💻", "Works with you", "Laptop for editors and terminals, clipboard for notes and design, glasses for reading, plus chat and games.", "coding writing reading gaming chat")}
      ${card("🎬", "Movie and music", "Popcorn when a focused player is playing video; headphones for music.", "movie music")}
      ${card("🔴", "Laser play", "Hover the bar: she stalks, pounces, pins the dot, and skids when you flick it away.", "laserStalk laserPounce laserCatch laserMiss")}
      ${card("🍽️", "Food and treats", "She walks to her bowl, eats, licks her lips. Treats go bite by bite. Nothing dies, ever.", "treat careEat hungryMeow")}
      ${card("🦋", "Little stories", "A butterfly lands on her nose. She hides in her box and peeks. She bats her yarn.", "butterfly boxSit yarn")}
      ${card("🎨", "Theme splash", "Switch Omarchy theme and she gets splashed in the new colour, then shakes it off.", "themeShake")}
      ${card("😴", "Naps and dreams", "Night-time naps with dreams of fish or yarn, a yawn, and a morning stretch.", "sleep yawn wake")}
      ${card("🔋", "Your machine", "A low battery sends her after a rat; plugging in calms her down. She dashes when you switch workspace.", "ratChase recover scamper")}
    </div>
  </section>

  <section id="moments">
    <p class="eyebrow">Moment album</p>
    <h2>Collect her moments</h2>
    <p class="sub">Her pet card keeps an album of 40 moments in six groups, each with the date she first did it. It lives only in her save file on your machine.</p>
    <div class="album" id="album-grid"></div>
  </section>

  <section id="when">
    <p class="eyebrow">Behaviour</p>
    <h2>What she does, and when</h2>
    <p class="sub">She reacts to app IDs, playback and battery. Never to what's in your windows.</p>
    <div class="when">
      <article class="when-card"><span class="when-icon" aria-hidden="true">💻</span><div><b>You're coding, writing, reading</b><span>laptop, clipboard, glasses and a book</span></div></article>
      <article class="when-card"><span class="when-icon" aria-hidden="true">🎧</span><div><b>Music or video plays</b><span>headphones, or popcorn for a focused video</span></div></article>
      <article class="when-card"><span class="when-icon" aria-hidden="true">🔴</span><div><b>You hover the bar</b><span>red laser chase, catch and skid</span></div></article>
      <article class="when-card"><span class="when-icon" aria-hidden="true">🎨</span><div><b>You switch theme or workspace</b><span>paint splash, or a quick dash and glance</span></div></article>
      <article class="when-card"><span class="when-icon" aria-hidden="true">🌦️</span><div><b>Weather or seasons change</b><span>raindrops, wind leaves, snow naps and spring butterflies</span></div></article>
      <article class="when-card"><span class="when-icon" aria-hidden="true">🔋</span><div><b>The battery runs low</b><span>chases a rat; relaxes when you plug in</span></div></article>
      <article class="when-card"><span class="when-icon" aria-hidden="true">👋</span><div><b>You come back after a break</b><span>a slow blink, or a stretch and a greeting</span></div></article>
      <article class="when-card"><span class="when-icon" aria-hidden="true">🍽️</span><div><b>It's meal time</b><span>walks to her bowl, eats, washes her paws</span></div></article>
      <article class="when-card"><span class="when-icon" aria-hidden="true">😴</span><div><b>It's night (22:00–06:00)</b><span>curls up and dreams</span></div></article>
    </div>
  </section>

  <section id="privacy">
    <p class="eyebrow">Privacy</p>
    <h2>Private by design</h2>
    <p class="sub">A cat in your bar shouldn't watch you. Here is everything Meowarchy touches.</p>
    <div class="privacy">
      <div class="p-card reads"><h3><span class="picon" aria-hidden="true">◉</span>Reads</h3><ul>
        <li>the focused app's ID, never its title</li>
        <li>player status, and only the host of a browser video (www.youtube.com)</li>
        <li>battery, theme colours, weather from Omarchy's own <code>omarchy-weather</code> scripts (same wttr.in lookup), workspace number, idle</li>
        <li>her own save and your settings files</li></ul></div>
      <div class="p-card runs"><h3><span class="picon" aria-hidden="true">▶</span>Runs</h3><ul>
        <li><code>mkdir</code> for her save folder</li>
        <li>Omarchy's weather scripts once an hour while <code>season</code> is <code>auto</code> (plus the optional screenshot helper or config skill when you start them)</li></ul></div>
      <div class="p-card never"><h3><span class="picon" aria-hidden="true">✕</span>Never</h3><ul>
        <li>keystrokes or keyboard access</li>
        <li>window titles or notification content</li>
        <li>telemetry, analytics, or hidden background uploads</li></ul></div>
    </div>
  </section>

  <section id="install">
    <p class="eyebrow">Install</p>
    <h2>Get Kitty</h2>
    <p class="sub">Needs Omarchy 4.6 or newer with the Quickshell bar. No extra packages.</p>
    <div class="steps">
      <div class="step"><h3><span class="num">1</span>Install</h3><p>Add the plugin and enable it. Pick a bar section when asked.</p>${copy(install)}</div>
      <div class="step"><h3><span class="num">2</span>Make her yours</h3><p>Ask your agent "make my cat ginger" with the included <code>meowarchy-config</code> skill, or edit <code>~/.config/omarchy/meowarchy/settings.json</code>:</p><pre class="json">{ "catColor": "#e07a5f", "bowlLeft": true }</pre></div>
      <div class="step"><h3><span class="num">3</span>Say hi</h3><p>Hover the bar for the laser, left-click to pet, right-click for her pet card. Update any time:</p>${copy("omarchy plugin update io.github.19naveen.meowarchy --yes")}</div>
    </div>
  </section>

  <div class="band">
    <div><h2>Like her? Leave a ♥</h2><p>Hearts on the marketplace help other Omarchy users find Kitty.</p></div>
    <div class="cta" style="margin:0">
      <a class="btn primary" href="${market}">♥ on Omarchy plugins</a>
      <a class="btn" href="${repo}">★ Star on GitHub</a>
    </div>
  </div>
</div>
</main>

<footer>
  <div class="wrap">
    <span>Meowarchy ${escape(version)} · MIT licence · made for <a href="https://omarchy.org">Omarchy</a></span>
    <nav aria-label="Footer"><a href="animations.html">Animations</a><a href="weather.html">Weather</a><a href="${repo}/releases">Releases</a><a href="${repo}">Source</a><a href="${market}">Marketplace</a></nav>
  </div>
</footer>

<script>
const Frames = ${script(sources.Frames)};
const Pet = ${script(sources.Pet)};
const Appearance = ${script(sources.Appearance)};
const Care = ${script(sources.Care)};
const M = (${model})(Frames, Pet);
M.momentArt = Frames.momentArt;
(${homeClient})(M, Appearance, Care, ${JSON.stringify(theme)});
</script>
</body>
</html>
`
}
