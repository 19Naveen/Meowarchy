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
      `<div class="tiles">${keys.map(k => { const [p, i] = M.momentArt(k); return `<span class="tile ${SEEN.includes(k) ? "" : "dim"}"><svg viewBox="0 0 24 18">${cat(p, i, false)}</svg></span>` }).join("")}</div></div>`).join("")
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
        <h3><span aria-hidden="true">${icon}</span> ${title}</h3>
        <p>${text}</p>
      </article>`
  const copy = cmd => `<div class="cmd"><code>${escape(cmd)}</code><button type="button" data-copy="${escape(cmd)}">Copy</button></div>`
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Meowarchy · a virtual pet cat for your Omarchy bar</title>
<meta name="description" content="An animated virtual pet cat for the Omarchy bar. Kitty naps, chases your laser pointer, eats from her food bowl, and reacts to your apps, music and videos. No network, no window titles, no keystrokes.">
<style>
  :root { color-scheme: dark; --page: #0d0e10; --panel: #16171a; --panel-2: #1c1e22; --line: #2a2c31; --text: #ecece6; --muted: #9d9e97;
    --brand: #d9a066; --green: #7df9aa; --bar: ${theme.background}; --coat: ${theme.foreground}; }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } * { transition: none !important; } }
  body { margin: 0; background: var(--page); color: var(--text); font: 16px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; }
  a { color: inherit; }
  .wrap { max-width: 1120px; margin: 0 auto; padding: 0 24px; }
  :focus-visible { outline: 2px solid var(--text); outline-offset: 3px; border-radius: 4px; }

  nav.site { position: sticky; top: 0; z-index: 10; background: rgba(13,14,16,.86); backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); }
  nav.site .wrap { display: flex; align-items: center; gap: 22px; height: 58px; }
  .logo { display: flex; align-items: center; gap: 9px; font-weight: 700; text-decoration: none; font-size: 17px; }
  .logo svg { width: 30px; }
  .logo small { font: 600 11px ui-monospace, monospace; color: var(--muted); border: 1px solid var(--line); border-radius: 999px; padding: 1px 7px; }
  nav.site ul { display: flex; gap: 18px; list-style: none; margin: 0 0 0 auto; padding: 0; font-size: 14.5px; }
  nav.site ul a { text-decoration: none; color: var(--muted); } nav.site ul a:hover, nav.site ul a[aria-current] { color: var(--text); }
  @media (max-width: 760px) { nav.site ul li.opt { display: none; } }

  .hero { padding: 64px 0 40px; display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 48px; align-items: center; }
  @media (max-width: 900px) { .hero { grid-template-columns: minmax(0, 1fr); padding-top: 40px; } }
  .eyebrow { color: var(--brand); font-weight: 600; font-size: 14px; letter-spacing: .04em; text-transform: uppercase; }
  h1 { overflow-wrap: break-word; font-size: clamp(34px, 5vw, 54px); line-height: 1.06; margin: 10px 0 16px; letter-spacing: -0.02em; }
  .lede { font-size: 18.5px; color: #c9cac3; margin: 0 0 24px; max-width: 34em; }
  .cta { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 18px; }
  .btn { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 10px; font-weight: 600; text-decoration: none; font-size: 15px; border: 1px solid var(--line); background: var(--panel-2); }
  .btn.primary { background: var(--brand); color: #1a1209; border-color: var(--brand); }
  .btn:hover { filter: brightness(1.08); }
  .cmd { min-width: 0; display: flex; align-items: stretch; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; background: #0a0b0c; }
  .cmd code { flex: 1; min-width: 0; padding: 11px 14px; font: 13.5px ui-monospace, "JetBrains Mono", monospace; overflow-x: auto; white-space: nowrap; }
  .cmd button { font: inherit; font-size: 13px; color: var(--text); background: var(--panel-2); border: 0; border-left: 1px solid var(--line); padding: 0 14px; cursor: pointer; }

  /* Mock Omarchy bar */
  .desk { padding: 26px 22px !important; background: radial-gradient(120% 140% at 80% 0%, #2a2238 0%, #151620 45%, #0f1013 100%); border: 1px solid var(--line); border-radius: 16px; padding: 18px; box-shadow: 0 30px 80px rgba(0,0,0,.45); }
  .mockbar { height: 64px; background: var(--bar); border-radius: 10px; display: flex; align-items: center; gap: 14px; padding: 0 14px; font: 13px ui-monospace, monospace; color: var(--coat); }
  .ws { display: flex; gap: 6px; } .ws i { width: 9px; height: 9px; border-radius: 50%; background: #3a3d44; } .ws i.on { background: var(--coat); }
  .lane { position: relative; flex: 1; height: 100%; }
  .lane .cat { position: absolute; left: 0; top: 10px; height: 44px; width: ${(44 * 24 / 18).toFixed(1)}px; transform-origin: center; transition: transform .07s linear; }
  #laser-dot { position: absolute; left: 0; top: 38px; width: 8px; height: 8px; border-radius: 50%; background: #ff3b3b; box-shadow: 0 0 8px 2px rgba(255,59,59,.7); transition: transform .07s linear; }
  .bowl { width: 36px; flex: none; }
  .clock { opacity: .85; }
  .hero-cap { margin: 14px 2px 0; color: #c9cac3; font-size: 14.5px; min-height: 24px; }
  .coats { display: flex; gap: 8px; align-items: center; margin-top: 14px; font-size: 13px; color: var(--muted); flex-wrap: wrap; }
  .coats button { width: 24px; height: 24px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; }
  .coats button[aria-pressed=true] { border-color: var(--text); }

  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 8px 0 20px; }
  @media (max-width: 760px) { .stats { grid-template-columns: repeat(2, 1fr); } }
  .stat { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; }
  .stat b { display: block; font-size: 30px; line-height: 1.1; color: var(--brand); }
  .stat span { color: var(--muted); font-size: 14px; }

  section { padding: 44px 0; }
  h2 { font-size: clamp(26px, 3.4vw, 34px); margin: 0 0 8px; letter-spacing: -0.01em; }
  .sub { color: var(--muted); margin: 0 0 26px; max-width: 46em; }
  .features { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 980px) { .features { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 560px) { .features { grid-template-columns: 1fr; } }
  .feature { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 14px; }
  .feature .stage { background: var(--bar); border-radius: 10px; height: 96px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px; }
  .feature .stage svg { height: 76px; width: auto; }
  .feature h3 { margin: 0 0 4px; font-size: 16.5px; }
  .feature p { margin: 0; color: #c2c3bc; font-size: 14.5px; }

  .album { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 900px) { .album { grid-template-columns: 1fr; } }
  .grp { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 12px; }
  .grp-name { font-size: 13px; color: var(--muted); font-weight: 600; }
  .tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 8px; }
  .tile { background: var(--bar); border-radius: 7px; aspect-ratio: 24/18; display: flex; align-items: center; justify-content: center; }
  .tile svg { width: 86%; } .tile.dim svg { opacity: .2; }

  .when { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 26px; }
  @media (max-width: 760px) { .when { grid-template-columns: 1fr; } }
  .when div { display: flex; gap: 12px; align-items: baseline; padding: 10px 0; border-bottom: 1px solid var(--line); font-size: 15px; }
  .when b { font-weight: 600; min-width: 46%; color: #dcdcd5; } .when span { color: #b7b8b1; }

  .privacy { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
  @media (max-width: 860px) { .privacy { grid-template-columns: 1fr; } }
  .p-card { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 18px; }
  .p-card h3 { margin: 0 0 8px; font-size: 14px; letter-spacing: .06em; text-transform: uppercase; }
  .p-card ul { margin: 0; padding-left: 18px; color: #c2c3bc; font-size: 14.5px; } .p-card li { margin: 4px 0; }
  .reads h3 { color: #72b4eb; } .runs h3 { color: var(--green); } .never h3 { color: #ff7a7a; }

  .steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 900px) { .steps { grid-template-columns: 1fr; } }
  .step { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 10px; }
  .step h3 { margin: 0; font-size: 16.5px; } .step p { margin: 0; color: #c2c3bc; font-size: 14.5px; overflow-wrap: anywhere; }
  .num { width: 28px; height: 28px; border-radius: 50%; background: var(--brand); color: #1a1209; display: inline-flex; align-items: center; justify-content: center; font-weight: 700; margin-right: 8px; }
  pre.json { margin: 0; background: #0a0b0c; border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; font: 13px ui-monospace, monospace; overflow-x: auto; }

  .band { background: linear-gradient(135deg, #2b2015, #16171a 60%); border: 1px solid var(--line); border-radius: 20px; padding: 34px; display: flex; gap: 24px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
  .band h2 { margin: 0; }
  footer { border-top: 1px solid var(--line); margin-top: 40px; padding: 26px 0 50px; color: var(--muted); font-size: 14px; }
  footer .wrap { display: flex; gap: 18px; flex-wrap: wrap; justify-content: space-between; }
  footer a { color: var(--muted); }
</style>
</head>
<body>
<nav class="site" aria-label="Site">
  <div class="wrap">
    <a class="logo" href="index.html">
      <svg viewBox="0 0 24 18" aria-hidden="true"><path fill="${theme.foreground}" d="M 6.8 6.4 L 7.4 2.6 L 10.2 5.0 Q 11.6 4.8 12.6 5.2 L 14.4 2.8 L 15.0 6.6 Q 16.6 8.2 16.0 10.6 Q 15.4 12.0 13.8 12.4 L 14.8 15.8 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.6 13.6 Q 3.6 11.4 4.8 9.8 Q 2.6 9.8 1.4 8.2 Q 0.8 7.0 2.0 6.4 Q 3.2 6.0 4.2 7.4 Q 5.0 8.2 5.8 8.2 Q 6.2 7.2 6.8 6.4 Z"/></svg>
      Meowarchy <small>${escape(version)}</small>
    </a>
    <ul>
      <li class="opt"><a href="#features">Features</a></li>
      <li class="opt"><a href="#privacy">Privacy</a></li>
      <li class="opt"><a href="#install">Install</a></li>
      <li><a href="animations.html">Animations</a></li>
      <li><a href="weather.html">Weather</a></li>
      <li><a href="${repo}">GitHub</a></li>
    </ul>
  </div>
</nav>

<main>
<div class="wrap">
  <header class="hero">
    <div>
      <div class="eyebrow">For the Omarchy bar</div>
      <h1>A tiny cat who lives in your bar.</h1>
      <p class="lede">Kitty naps, chases your laser pointer, eats from her food bowl and keeps you company while you code, read, or watch. She never reads your windows or keystrokes.</p>
      ${copy(install)}
      <div class="cta">
        <a class="btn primary" href="#install">Get Kitty</a>
        <a class="btn" href="animations.html">See every animation</a>
        <a class="btn" href="${market}">♥ On Omarchy plugins</a>
      </div>
    </div>
    <div>
      <div class="desk">
        <div class="mockbar" role="img" aria-label="Kitty in an Omarchy bar, playing through her day">
          <div class="ws" aria-hidden="true"><i class="on"></i><i></i><i></i></div>
          <div class="lane" id="lane">
            <span id="laser-dot" style="display:none"></span>
            <svg class="cat" id="hero-cat" viewBox="0 0 24 18" aria-hidden="true"><g></g></svg>
            <svg id="hero-rat" style="display:none" aria-hidden="true"></svg>
          </div>
          <svg class="bowl" viewBox="0 0 26 14" aria-hidden="true"><circle cx="9" cy="5.6" r="1.6" fill="#c8925a"/><circle cx="13" cy="5" r="1.6" fill="#d9a066"/><circle cx="17" cy="5.6" r="1.6" fill="#c8925a"/><path d="M 2 6.5 H 24 Q 23 13 13 13 Q 3 13 2 6.5 Z" fill="#b8895a"/></svg>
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
  </header>

  <div class="stats">
    <div class="stat"><b id="stat-clips">50+</b><span>animations, all readable at bar size</span></div>
    <div class="stat"><b id="stat-moments">40</b><span>moments to collect in her album</span></div>
    <div class="stat"><b>0</b><span>telemetry, titles, or keystrokes read</span></div>
    <div class="stat"><b>1</b><span>command run: <code>mkdir</code> for her save folder</span></div>
  </div>

  <section id="features">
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
    <h2>Collect her moments</h2>
    <p class="sub">Her pet card keeps an album of 40 moments in six groups, each with the date she first did it. It lives only in her save file on your machine.</p>
    <div class="album" id="album-grid"></div>
  </section>

  <section id="when">
    <h2>What she does, and when</h2>
    <p class="sub">She reacts to app IDs, playback and battery. Never to what's in your windows.</p>
    <div class="when">
      <div><b>You're coding, writing, reading</b><span>laptop, clipboard, glasses and a book</span></div>
      <div><b>Music or video plays</b><span>headphones, or popcorn for a focused video</span></div>
      <div><b>You hover the bar</b><span>red laser chase, catch and skid</span></div>
      <div><b>You switch theme or workspace</b><span>paint splash, or a quick dash and glance</span></div>
      <div><b>Weather or seasons change</b><span>raindrops, wind leaves, snow naps and spring butterflies</span></div>
      <div><b>The battery runs low</b><span>chases a rat; relaxes when you plug in</span></div>
      <div><b>You come back after a break</b><span>a slow blink, or a stretch and a greeting</span></div>
      <div><b>It's meal time</b><span>walks to her bowl, eats, washes her paws</span></div>
      <div><b>It's night (22:00–06:00)</b><span>curls up and dreams</span></div>
    </div>
  </section>

  <section id="privacy">
    <h2>Private by design</h2>
    <p class="sub">A cat in your bar shouldn't watch you. Here is everything Meowarchy touches.</p>
    <div class="privacy">
      <div class="p-card reads"><h3>Reads</h3><ul>
        <li>the focused app's ID, never its title</li>
        <li>player status, and only the host of a browser video (www.youtube.com)</li>
        <li>battery, theme colours, weather from Omarchy's own <code>omarchy-weather</code> scripts (same wttr.in lookup), workspace number, idle</li>
        <li>her own save and your settings files</li></ul></div>
      <div class="p-card runs"><h3>Runs</h3><ul>
        <li><code>mkdir</code> for her save folder</li>
        <li>Omarchy's weather scripts once an hour while <code>season</code> is <code>auto</code> (plus the optional screenshot helper or config skill when you start them)</li></ul></div>
      <div class="p-card never"><h3>Never</h3><ul>
        <li>keystrokes or keyboard access</li>
        <li>window titles or notification content</li>
        <li>telemetry, analytics, or hidden background uploads</li></ul></div>
    </div>
  </section>

  <section id="install">
    <h2>Get Kitty</h2>
    <p class="sub">Needs Omarchy 4.6 or newer with the Quickshell bar. No extra packages.</p>
    <div class="steps">
      <div class="step"><h3><span class="num">1</span>Install</h3><p>Add the plugin and enable it. Pick a bar section when asked.</p>${copy(install)}</div>
      <div class="step"><h3><span class="num">2</span>Make her yours</h3><p>Ask your agent "make my cat ginger" with the included <code>meowarchy-config</code> skill, or edit <code>~/.config/omarchy/meowarchy/settings.json</code>:</p><pre class="json">{ "catColor": "#e07a5f", "bowlLeft": true }</pre></div>
      <div class="step"><h3><span class="num">3</span>Say hi</h3><p>Hover the bar for the laser, left-click to pet, right-click for her pet card. Update any time:</p>${copy("omarchy plugin update io.github.19naveen.meowarchy --yes")}</div>
    </div>
  </section>

  <div class="band">
    <h2>Like her? Leave a ♥</h2>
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
    <span><a href="animations.html">Animations</a> · <a href="weather.html">Weather</a> · <a href="${repo}/releases">Releases</a> · <a href="${repo}">Source</a> · <a href="${market}">Marketplace</a></span>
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
