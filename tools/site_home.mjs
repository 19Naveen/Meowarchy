// The Meowarchy homepage (docs/index.html), written by `node tools/animation_preview.mjs --release`.
// Every cat on the page is drawn in the browser from the real frame data, with the same model()
// as the gallery, so the homepage can never show art the plugin doesn't have.
import { CAT_PATH, MARKET, REPO, THEMES, barHtml, baseCss, bowlSvg, cmd, footerHtml, headHtml, siteClient } from "./site_shell.mjs"

// Browser only: the hero stage (story, laser), the day rows, the album and the workspace spy.
function homeClient(M, Pet, Care, Site) {
  const $ = s => document.querySelector(s)
  const still = Site.still

  // ---- Hero stage: a story, until a pointer brings out the laser.
  const STORY = [["walk", "Patrolling her lane."], ["coding", "You open your editor. She opens hers."], ["music", "Music on, headphones on."],
    ["treat", "A treat: three bites, then a happy heart."], ["butterfly", "A butterfly lands on her nose."], ["boxSit", "If it fits, she sits. And peeks."],
    ["zoomies", "Zoomies. No reason given."], ["sleep", "22:00. Curled up, dreaming of fish."]]
  const stage = $("#stage"), cap = $("#stage-cap"), dot = $("#dot")
  const big = Site.player($("#big-cat"), STORY.map(s => s[0]), { cap: 7000 })
  function setCap(text) { if (cap.textContent !== text) cap.textContent = text }
  function place(x, left) { big.el.style.transform = `translateX(${x.toFixed(1)}px)` + (left ? " scaleX(-1)" : "") }

  // The stage is her bar lane, zoomed: k stage pixels per bar pixel (she is 16 bar px tall).
  // The right end is kept clear for the bowl, as the widget keeps its lane clear of it.
  const PAD = 12, BOWL = 124, FLOOR = 64
  function geo() {
    const k = big.el.clientHeight / 16, lane = Math.max(M.CAT_W, (stage.clientWidth - PAD - BOWL) / k)
    return { k, lane, travel: lane - M.CAT_W, floor: stage.clientHeight - FLOOR }
  }

  // The laser is PetWidget.advanceLaser, step for step, on the real Pet.js rules and 65 ms ticks.
  const L = { hovered: false, pointer: { x: 0, y: 0 }, anchor: { x: -99, y: -99 }, still: 0, canCatch: true, air: 0, aim: 0, land: 0,
    surprised: false, windup: 0, pose: "laserStalk", tick: 0, lost: -1, lostT: 0, acc: 0, catX: 0, left: false }
  const toBar = e => { const r = stage.getBoundingClientRect(), g = geo(); return { x: (e.clientX - r.left - PAD) / g.k, y: (e.clientY - r.top) / g.k } }
  const summonLaser = e => {
    L.pointer = toBar(e)
    if (L.hovered) return
    const g = geo(), f = Site.frame(big).f
    Object.assign(L, { hovered: true, lost: -1, still: 0, canCatch: true, air: 0, land: 0, surprised: false, windup: 0, tick: 0, acc: 0,
      pose: "laserStalk", catX: Math.min(g.travel, f.x / (M.LANE - M.CAT_W) * g.travel), left: !!f.left })
  }
  stage.addEventListener("pointermove", summonLaser)
  stage.addEventListener("pointerdown", summonLaser)
  stage.addEventListener("pointerleave", () => { if (L.hovered) { L.hovered = false; L.lost = 0; L.lostT = 0 } })
  function advance(g) {
    if (Pet.laserMoved(L.anchor, L.pointer)) { L.anchor = { x: L.pointer.x, y: L.pointer.y }; L.still = 0; L.canCatch = true }
    else if (++L.still >= 80) { L.hovered = false; L.lost = 0; L.lostT = 0; return }   // a parked pointer: she gives up
    const half = M.CAT_W / 2, center = L.catX + half
    const at = Pet.laserDotCenter(L.pointer.x, g.lane, 12)
    const target = Math.max(half, Math.min(g.travel + half, at))
    const clampX = x => Math.max(0, Math.min(g.travel, x))
    if (L.air > 0) {
      L.catX = clampX(L.catX + (L.aim - center) / L.air)
      if (--L.air === 0) { L.pose = Pet.laserOutcome(L.catX + half, target, 0); L.land = L.pose === "laserCatch" ? 18 : 6; L.surprised = false }
    } else if (L.land > 0) {
      if (L.pose === "laserMiss" && L.land >= 4) L.catX = clampX(L.catX + (L.left ? -1 : 1))
      if (L.pose === "laserCatch" && !L.surprised && L.land <= 9 && Pet.laserGone(center, at, L.left)) L.surprised = true
      L.land--
    } else {
      const next = Pet.laserStep(center, target, L.left, L.still)
      L.left = next.facingLeft
      L.windup = next.pose === "laserChase" ? 0 : L.windup + 1
      if (L.canCatch && (next.pose === "laserPounce" || (next.pose === "laserStalk" && L.windup >= 4) || (next.pose === "laserSwat" && L.still >= 5))) {
        Object.assign(L, { canCatch: false, windup: 0, aim: target, air: 4, pose: "laserPounce" })
      } else {
        L.pose = next.pose === "laserPounce" ? "laserStalk" : next.pose
        if (next.speed > 0) L.catX = clampX(L.catX + Math.min(next.speed, Math.abs(target - center)) * (L.left ? -1 : 1))
      }
    }
    L.tick++
  }
  const LASER_CAPS = { laserChase: "After it!", laserStalk: "Creeping up on the dot.", laserPounce: "Pounce!", laserSwat: "In reach: swat, swat.",
    laserMiss: "Missed. Skid!", laserLost: "Gone. She looks around." }
  function drawDot(g) {
    const show = L.hovered && L.pose !== "laserCatch"
    dot.hidden = !show
    if (!show) return
    // The widget's dot: a 12 px halo round a 5 px core, kept inside the bar (she is the bar height less 2 px).
    const size = 12 * g.k, cx = PAD + Pet.laserDotCenter(L.pointer.x, g.lane, 12) * g.k
    const top = g.floor - 17 * g.k, cy = Math.max(top + size / 2, Math.min(g.floor + g.k - size / 2, L.pointer.y * g.k))
    dot.style.width = dot.style.height = size.toFixed(1) + "px"
    dot.style.transform = `translate(${(cx - size / 2).toFixed(1)}px, ${(cy - size / 2).toFixed(1)}px)`
  }
  function drawStage(dt) {
    const g = geo()
    if (L.hovered || L.lost >= 0) {
      if (L.hovered) {
        if (!still) { L.acc += dt; while (L.acc >= 65 && L.hovered) { L.acc -= 65; advance(g) } }
        const index = L.pose === "laserChase" ? L.tick : L.pose === "laserCatch" ? (L.surprised ? 1 : 0) : Math.floor(L.tick / 2)
        Site.draw(big, { pose: L.pose, index }, L.pose + index, L.left)
        setCap(L.pose === "laserCatch" ? (L.surprised ? "Got it… where did it go?" : "Got it. Pinned.") : LASER_CAPS[L.pose])
      }
      if (!L.hovered && L.lost >= 0) {
        L.lostT += dt
        if (L.lostT >= 210) { L.lostT = 0; L.lost = L.lost < 2 ? L.lost + 1 : -1 }
        if (L.lost >= 0) { Site.draw(big, { pose: "laserLost", index: L.lost * 4 }, "lost" + L.lost, L.left); setCap(LASER_CAPS.laserLost) }
        else { big.t = 0 }
      }
      drawDot(g)
      if (L.hovered || L.lost >= 0) { place(PAD + L.catX * g.k, L.left); return }
    }
    dot.hidden = true
    if (!still) Site.step(big, dt)
    const { action, f, n } = Site.frame(big)
    Site.draw(big, f, action + n, f.left); place(PAD + f.x / (M.LANE - M.CAT_W) * g.travel * g.k, f.left)
    setCap(big.once ? "New theme: splashed, then shaken off." : STORY[big.at][1])
  }

  // ---- A day with Kitty, and the closing sleeper.
  const rows = [...document.querySelectorAll("[data-clips]")].map(el =>
    Site.player(el.tagName.toLowerCase() === "svg" ? el : el.querySelector("svg"), el.dataset.clips.split(" "), { cap: 6000, min: 2400 }))

  // ---- The day track: buttons step one card; they dim at either end of the day.
  const track = $("#day-track"), stepBtns = [...document.querySelectorAll("[data-day]")]
  const ends = () => { const max = track.scrollWidth - track.clientWidth - 2
    stepBtns[0].disabled = track.scrollLeft <= 2; stepBtns[1].disabled = track.scrollLeft >= max; track.classList.toggle("end", track.scrollLeft >= max) }
  // One card per press, eased; snapping pauses during the glide so it can't fight the animation.
  let glide = 0, landing = 0
  for (const b of stepBtns) b.addEventListener("click", () => {
    const card = track.querySelector(".row"), step = card.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0)
    const max = track.scrollWidth - track.clientWidth, from = track.scrollLeft
    const to = Math.max(0, Math.min(max, (Math.round(from / step) + Number(b.dataset.day)) * step))
    cancelAnimationFrame(glide); clearTimeout(landing)
    const land = () => { cancelAnimationFrame(glide); track.scrollLeft = to; track.style.scrollSnapType = ""; ends() }
    if (still) return land()
    track.style.scrollSnapType = "none"
    const t0 = performance.now()
    const run = now => { const p = Math.min(1, (now - t0) / 420)
      track.scrollLeft = from + (to - from) * (1 - Math.pow(1 - p, 3))
      if (p < 1) glide = requestAnimationFrame(run) }
    glide = requestAnimationFrame(run)
    landing = setTimeout(land, 440)   // lands on the card even when frames are throttled
  })
  track.addEventListener("scroll", ends, { passive: true }); addEventListener("resize", ends); ends()

  // ---- The album: 40 collectible moments across 6 groups; every tile opens its live clip on animations.html.
  const NAMES = { play: "Play", cozy: "Cozy", food: "Food", withYou: "With you", work: "Work and media", day: "Her day" }
  const CLIP_OF = { pounce: "play", eat: "treat", petBow: "playPet" }
  const clipFor = k => { const p = M.momentArt(k)[0]; return CLIP_OF[p] || p }
  const label = k => { const n = k.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase(); return n.charAt(0).toUpperCase() + n.slice(1) }
  let activeGroup = "play"
  const tileHtml = k => {
    const [p, i] = M.momentArt(k)
    return `<li class="m"><a href="animations.html#${clipFor(k)}" title="Watch ${label(k)} in animations gallery">` +
      `<svg viewBox="0 0 24 18" aria-hidden="true">${Site.cat(p, i, false)}</svg><span>${label(k)}</span></a></li>`
  }
  function renderTabs() {
    $("#album-tabs").innerHTML = Care.MOMENT_GROUPS.map(([g, keys]) =>
      `<button type="button" role="tab" data-grp="${g}" aria-selected="${activeGroup === g}">${NAMES[g]} <span>${keys.length}</span></button>`
    ).join("") + `<button type="button" role="tab" class="all" data-grp="all" aria-selected="${activeGroup === "all"}">All <span>${Care.MOMENT_KEYS.length}</span></button>`
    for (const b of $("#album-tabs").querySelectorAll("button")) b.addEventListener("click", () => {
      activeGroup = b.dataset.grp; album()
    })
  }
  function album() {
    renderTabs()
    const list = $("#album")
    list.classList.toggle("all-mode", activeGroup === "all")
    if (activeGroup === "all") {
      list.innerHTML = Care.MOMENT_GROUPS.map(([g, keys]) =>
        `<li class="g"><span>${NAMES[g]}</span><small>${keys.length} moments</small></li>` +
        keys.map(tileHtml).join("")).join("")
    } else {
      const grp = Care.MOMENT_GROUPS.find(([g]) => g === activeGroup) || Care.MOMENT_GROUPS[0]
      list.innerHTML = grp[1].map(tileHtml).join("")
    }
  }
  $("#n-moments").textContent = Care.MOMENT_KEYS.length
  for (const el of document.querySelectorAll(".n-clips")) el.textContent = M.clips.length

  Site.onTheme((t, changed) => { if (changed) { Site.splash(big); L.hovered = false; L.lost = -1 } rows.forEach(r => r.shown = ""); album() })

  // ---- Navigation stays on workspace 1 (home); sections live inside the page.

  let last = performance.now()
  function loop(now) {
    const dt = Math.max(0, Math.min(250, now - last)); last = now
    if (!still) rows.forEach(r => Site.step(r, dt))
    drawStage(still ? 0 : dt)
    for (const r of rows) { const { action, f, n } = Site.frame(r); Site.draw(r, f, action + n, false) }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  document.documentElement.dataset.ready = "home"
}

export function homeHtml({ model, sources, version, script }) {
  const install = "omarchy plugin add https://github.com/19Naveen/Meowarchy.git --enable"
  const update = "omarchy plugin update io.github.19naveen.meowarchy --yes"
  const row = (time, title, text, clips, how) => `
      <li class="row" data-clips="${clips}"><time>${time}</time><div class="strip" aria-hidden="true"><svg viewBox="0 0 24 18"><g></g></svg></div>
        <h3>${title}</h3><p>${text}</p><p class="how">${how}</p></li>`
  const swatch = t => `<button type="button" data-theme="${t.name}" aria-pressed="false"><i style="background:${t.bg}"></i><i style="background:${t.fg}"></i><i style="background:${t.ac}"></i><span>${t.name}</span></button>`
  const ico = {
    eye: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10Z"/><circle cx="10" cy="10" r="2.4"/></svg>`,
    run: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5l5 5-5 5M10 15h7"/></svg>`,
    no: `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M5 15 15 5"/></svg>`
  }
  return `<!DOCTYPE html>
<html lang="en">
<head>
${headHtml({
    title: "Meowarchy · a virtual pet cat for your Omarchy bar",
    description: "An animated virtual pet cat for the Omarchy bar. Kitty naps, chases your laser pointer, eats from her food bowl, and reacts to your apps, music and videos. No telemetry, no window titles, no keystrokes.",
    ogDescription: "She types when you code, chases your laser, and curls up at night. Free and open source for Omarchy."
  })}
<style>
${baseCss}
  /* Hero */
  .hero { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); gap: 52px; align-items: center; min-height: calc(100svh - 44px); padding: 44px 0 72px; }
  @media (max-width: 980px) { .hero { grid-template-columns: 1fr; min-height: 0; padding: 48px 0 24px; gap: 36px; } }
  h1 { font-size: clamp(46px, 6.2vw, 88px); line-height: .98; margin: 0 0 26px; }
  h1 .hl { color: var(--ac); }
  .lede { font-size: 19.5px; line-height: 1.55; margin: 0 0 28px; max-width: 30em; color: color-mix(in oklab, var(--fg) 88%, var(--bg)); text-wrap: pretty; }
  .hero .cmd { max-width: 640px; }
  .actions { display: flex; align-items: center; gap: 16px 24px; flex-wrap: wrap; margin-top: 20px; }
  .link { font-weight: 600; }
  .meta { margin: 24px 0 0; color: var(--mu); font-size: 14.5px; }
  .stage-wrap { min-width: 0; }
  #stage { position: relative; height: 340px; border-radius: 20px; overflow: hidden; touch-action: pan-y; user-select: none; cursor: crosshair;
    background: radial-gradient(120% 90% at 50% 110%, color-mix(in oklab, var(--ac) 16%, var(--sf)), var(--sf) 60%); box-shadow: inset 0 0 0 1px var(--line); }
  #stage::after { content: ""; position: absolute; left: 0; right: 0; bottom: 64px; height: 1px; background: var(--line-2); }
  #big-cat { position: absolute; left: 0; bottom: 64px; height: 156px; width: 208px; }
  @media (max-width: 640px) { #stage { height: 280px; } #big-cat { height: 112px; width: 149px; } }
  #stage .bowl { position: absolute; right: 18px; bottom: 50px; width: 92px; }
  /* The widget's laser dot: a translucent 12 px halo with a 5 px core, scaled with her. */
  #dot { position: absolute; left: 0; top: 0; border-radius: 50%; pointer-events: none; z-index: 1;
    background: radial-gradient(closest-side, rgba(255,30,45,.5) 40%, rgba(255,30,45,.18) 70%, rgba(255,30,45,0)); }
  #dot::after { content: ""; position: absolute; inset: 29.2%; border-radius: 50%; background: #ff2a38; box-shadow: 0 0 0 max(1px, 8.3%) #ff9aa2 inset; }
  .hint, .actual { position: absolute; top: 16px; font: 500 12.5px var(--mono); color: var(--mu); }
  .hint { left: 20px; } .hint .touch { display: none; }
  @media (pointer: coarse) { .hint .fine { display: none; } .hint .touch { display: inline; } }
  .actual { right: 20px; display: flex; align-items: center; gap: 8px; } .actual svg { height: 16px; }
  #stage-cap { position: absolute; left: 20px; right: 20px; bottom: 20px; margin: 0; font-size: 15.5px; }
  .themes { margin-top: 16px; }
  .themes p { margin: 0 0 10px; font-size: 14px; color: var(--mu); } .themes p b { color: var(--fg); font: 600 13px var(--mono); }
  .themes div { display: flex; flex-wrap: wrap; gap: 8px; }
  .themes button { display: inline-flex; align-items: center; padding: 6px 12px 6px 8px; border-radius: 999px; border: 0; cursor: pointer; font: 500 12.5px var(--mono);
    color: var(--fg); background: var(--sf); box-shadow: inset 0 0 0 1px var(--line); transition: box-shadow .18s, background .18s; }
  .themes button:hover { box-shadow: inset 0 0 0 1px var(--line-2); }
  .themes button[aria-pressed=true] { background: color-mix(in oklab, var(--ac) 12%, var(--sf)); box-shadow: inset 0 0 0 1.5px var(--ac); }
  .themes i { width: 11px; height: 11px; border-radius: 50%; margin-right: -2px; box-shadow: 0 0 0 1.5px var(--sf); }
  .themes span { margin-left: 9px; }

  /* Sections */
  section { padding: 96px 0 0; }
  .head { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px 56px; align-items: baseline; margin-bottom: 36px; }
  @media (max-width: 900px) { .head { grid-template-columns: 1fr; } }
  h2 { font-size: clamp(36px, 4.6vw, 60px); line-height: 1.04; margin: 0; }
  .head-copy { display: flex; flex-direction: column; gap: 16px; align-items: flex-start; }
  .head p { margin: 0; color: var(--mu); font-size: 17.5px; max-width: 36em; text-wrap: pretty; }
  .head p b { color: var(--ac); font: 600 .95em var(--mono); }

  /* The day runs sideways: three crisp cards at a time on desktop, no grey native scrollbars. */
  .day-nav { display: flex; gap: 8px; }
  .day-nav button { width: 40px; height: 40px; border-radius: 10px; border: 0; cursor: pointer; color: var(--fg); background: var(--sf);
    box-shadow: inset 0 0 0 1px var(--line); display: grid; place-items: center; transition: box-shadow .2s, opacity .2s, background .15s; }
  .day-nav button:hover:not(:disabled) { box-shadow: inset 0 0 0 1px var(--ac); background: color-mix(in oklab, var(--ac) 10%, var(--sf)); }
  .day-nav button:disabled { opacity: .35; cursor: default; box-shadow: inset 0 0 0 1px var(--line); }
  .day-nav svg { width: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .day { list-style: none; margin: 0; padding: 0 0 8px; display: flex; gap: 20px; overflow-x: auto; scroll-snap-type: x mandatory; overscroll-behavior-x: contain;
    scrollbar-width: none; }
  .day::-webkit-scrollbar { display: none; }
  .day:focus-visible { outline-offset: 6px; }
  .row { position: relative; flex: 0 0 calc((100% - 40px) / 3); scroll-snap-align: start; display: flex; flex-direction: column; padding-top: 34px; }
  @media (max-width: 979px) { .row { flex-basis: calc((100% - 20px) / 2); } }
  @media (max-width: 640px) { .row { flex-basis: 84%; } }
  .row::before { content: ""; position: absolute; top: 9px; left: 0; width: calc(100% + 20px); height: 1px; background: var(--line-2); }
  .row:last-child::before { width: 100%; }
  .row time { position: absolute; top: 0; left: 0; display: flex; align-items: center; gap: 10px; padding-right: 10px; background: var(--bg);
    font: 500 14px var(--mono); color: var(--ac); font-variant-numeric: tabular-nums; line-height: 19px; }
  .row time::before { content: ""; width: 10px; height: 10px; border-radius: 50%; background: var(--ac); box-shadow: 0 0 0 4px var(--bg); }
  .strip { height: 148px; border-radius: 14px; background: var(--well); display: flex; align-items: flex-end; justify-content: center; padding-bottom: 16px; box-shadow: inset 0 0 0 1px var(--line); margin-bottom: 16px; }
  .strip svg { height: 96px; }
  .row h3 { font: 400 24px/1.15 var(--serif); margin: 0 0 8px; letter-spacing: -.01em; }
  .row p { margin: 0; font-size: 15px; line-height: 1.55; color: color-mix(in oklab, var(--fg) 86%, var(--bg)); }
  .row .how { margin-top: auto; padding-top: 12px; font-size: 13.5px; color: var(--mu); }
  @media (max-width: 640px) { .strip { height: 124px; } .strip svg { height: 82px; } .row h3 { font-size: 22px; } }

  .album-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
  .album-tabs button { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; border: 0; cursor: pointer;
    font: 500 13px var(--sans); color: var(--mu); background: var(--sf); box-shadow: inset 0 0 0 1px var(--line); transition: box-shadow .15s, color .15s, background .15s; }
  .album-tabs button:hover { color: var(--fg); box-shadow: inset 0 0 0 1px var(--line-2); }
  .album-tabs button[aria-selected=true] { color: var(--bg); background: var(--ac); box-shadow: none; font-weight: 600; }
  .album-tabs button span { font: 500 11.5px var(--mono); opacity: .82; }
  .album-tabs button.all { margin-left: auto; }
  .album { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; }
  .album:not(.all-mode) { grid-template-columns: repeat(8, minmax(0, 1fr)); }
  @media (max-width: 980px) { .album:not(.all-mode) { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (max-width: 640px) { .album-tabs button.all { margin-left: 0; } }
  .album .g { grid-column: 1 / -1; display: flex; align-items: baseline; justify-content: space-between; padding: 16px 0 6px; font-weight: 650; font-size: 15px; border-bottom: 1px solid var(--line); margin-bottom: 4px; }
  .album .g:first-child { padding-top: 0; } .album .g small { font: 500 12.5px var(--mono); color: var(--mu); }
  .m { border-radius: 12px; background: var(--well); box-shadow: inset 0 0 0 1px var(--line); transition: transform .2s cubic-bezier(.22,1,.36,1), box-shadow .2s; }
  .m:hover { transform: translateY(-2px); box-shadow: inset 0 0 0 1px var(--ac), 0 12px 24px -16px rgba(0,0,0,.6); }
  .m a { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 8px 10px; text-align: center; text-decoration: none; color: inherit; height: 100%; }
  .m svg { width: 76%; aspect-ratio: 24/18; }
  .m span { font-size: 12.5px; line-height: 1.25; }
  @media (max-width: 640px) { .album, .album:not(.all-mode) { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; } .m a { padding: 8px 4px 6px; gap: 4px; } .m span { font-size: 11px; } }

  /* Compact lower half: heading and intro share a row, content is dense. */
  section.tight { padding-top: 84px; }
  .tight .head { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 6px 32px; margin-bottom: 20px; }
  .tight h2 { font-size: clamp(30px, 3.2vw, 40px); }
  .tight .head p { font-size: 15.5px; max-width: 40em; }
  .privacy { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); background: var(--sf); border-radius: 16px; box-shadow: inset 0 0 0 1px var(--line); }
  @media (max-width: 860px) { .privacy { grid-template-columns: 1fr; } }
  .p-col { padding: 16px 20px; } .p-col + .p-col { border-left: 1px solid var(--line); }
  @media (max-width: 860px) { .p-col + .p-col { border-left: 0; border-top: 1px solid var(--line); } }
  .p-col h3 { display: flex; align-items: center; gap: 8px; margin: 0 0 6px; font-size: 15px; font-weight: 650; }
  .p-col h3 svg { width: 16px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  .p-col ul { margin: 0; padding-left: 16px; font-size: 14.5px; line-height: 1.5; color: color-mix(in oklab, var(--fg) 88%, var(--bg)); }
  .p-col li { margin: 4px 0; } .p-col li::marker { color: var(--mu); }
  .p-col code { color: var(--ac); }
  .reads h3, .runs h3 { color: var(--ac); } .never h3 { color: var(--wa); }
  .steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; counter-reset: s; }
  @media (max-width: 900px) { .steps { grid-template-columns: 1fr; } }
  .steps li { display: flex; flex-direction: column; gap: 8px; padding: 16px; background: var(--sf); border-radius: 14px; box-shadow: inset 0 0 0 1px var(--line); counter-increment: s; }
  .steps h3 { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 16px; font-weight: 650; }
  .steps h3::before { content: counter(s); width: 22px; height: 22px; flex: none; border-radius: 6px; display: grid; place-items: center; font: 700 12.5px var(--mono); color: var(--bg); background: var(--ac); }
  .steps p { margin: 0; color: var(--mu); font-size: 14.5px; line-height: 1.5; }
  .steps p code { color: var(--fg); }
  .steps .cmd { margin: auto 0 0; }
  .steps .cmd code { padding: 10px 12px; font-size: 12px; line-height: 1.45; } .steps .cmd button { padding: 0 12px; font-size: 12px; }
  .band { margin-top: 56px; padding: 14px 22px; border-radius: 16px; display: flex; gap: 12px 24px; align-items: center; justify-content: space-between; flex-wrap: wrap;
    background: radial-gradient(80% 220% at 0% 0%, color-mix(in oklab, var(--ac) 18%, transparent), transparent 60%), var(--sf); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--ac) 35%, transparent); }
  .band .say { display: flex; align-items: center; gap: 14px; }
  .band svg { height: 44px; flex: none; }
  .band p { margin: 0; font-size: 15.5px; color: var(--mu); } .band p b { color: var(--fg); font-weight: 650; }
  .band .actions { margin: 0; gap: 10px; } .band .btn { padding: 9px 16px; font-size: 14.5px; }
</style>
</head>
<body>
${barHtml(0, [[REPO, "github"]])}

<main class="wrap">
<header class="hero" id="top">
  <div>
    <h1>A small cat who lives in <span class="hl">your&nbsp;bar.</span></h1>
    <p class="lede">Kitty naps, chases your laser pointer, eats from her food bowl and keeps you company while you code, read or watch. She never reads your windows or keystrokes.</p>
    ${cmd(install, { nowrap: true })}
    <div class="actions"><a class="btn" href="#install">Install Kitty</a><a class="link" href="animations.html">All <span class="n-clips">52</span> animations</a><a class="link" href="weather.html">Weather &amp; seasons</a></div>
    <p class="meta">Free and open source, MIT · Omarchy 4.6+ · <a class="nb" href="${MARKET}">On Omarchy plugins</a> · no extra packages</p>
  </div>
  <div class="stage-wrap">
    <div id="stage" role="img" aria-label="Kitty, drawn large, playing through her day. Move your pointer or tap over her to bring out a laser dot.">
      <span class="hint"><span class="fine">move pointer for laser</span><span class="touch">tap or drag for laser</span></span>
      <span class="actual">actual size <svg viewBox="0 0 24 18" aria-hidden="true"><path style="fill:var(--fg)" d="${CAT_PATH}"/></svg></span>
      <svg id="big-cat" viewBox="0 0 24 18" aria-hidden="true"><g></g></svg>
      <svg class="bowl" viewBox="0 0 24 18" aria-hidden="true">${bowlSvg("var(--sf)")}</svg>
      <span id="dot" hidden></span>
      <p id="stage-cap" aria-live="polite"></p>
    </div>
    <div class="themes"><p>Switch theme, the way Omarchy does: <b class="theme-name">tokyo-night</b></p>
      <div role="group" aria-label="Page theme">${THEMES.map(swatch).join("")}</div></div>
  </div>
</header>

<section id="day">
  <div class="head"><h2>A day with Kitty</h2><div class="head-copy"><p>She reacts to your focused app, playback, weather, battery and clock — never window titles. Every cat below is the plugin's real art at its real timing.</p>
    <div class="day-nav"><button type="button" data-day="-1" aria-label="Earlier in the day"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg></button><button type="button" data-day="1" aria-label="Later in the day"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg></button></div></div></div>
  <ol class="day" id="day-track" tabindex="0" aria-label="A day with Kitty, from 06:00 to 22:00. Scroll sideways.">${row("06:00", "Morning stretch", "Night ends: one long stretch and she is ready for the day.", "wake", "Night runs 22:00–06:00")}${
    row("09:00", "Works alongside you", "Laptop for code and terminals, clipboard for notes, glasses for reading, plus games and chat.", "coding writing reading gaming chat", "Matched on focused app ID")}${
    row("12:30", "Weather &amp; seasons", "Follows Omarchy weather: hides from storms, bats autumn leaves, chases spring butterflies, or naps in snow.", "butterfly boxSit play", `<a href="weather.html">See all 9 weather themes</a>`)}${
    row("14:00", "Laser play", "Hover the bar to summon the red dot. Hold it still to pounce; flick it away to make her skid.", "laserStalk laserChase laserPounce laserCatch laserMiss", "Try tapping the stage above")}${
    row("15:30", "Theme &amp; workspace", "Switch Omarchy theme and she shakes off the paint splash. Switch workspace and she dashes toward it.", "themeShake scamper glance", "Try the theme pills above")}${
    row("16:45", "Little stories", "A butterfly lands on her nose, she peeks from her box, or bats a yarn ball across the bar.", "butterfly boxSit yarn", "Played as one-shot stories")}${
    row("17:15", "Battery at 20%", "Low battery sends her chasing a rat across the bar; plug in and she stretches in relief.", "ratChase recover", "Read from UPower")}${
    row("18:00", "Dinner, bite by bite", "Trots to her bowl in the evening, licks her lips, and catches three-bite treats from her card.", "careEat treat hungryMeow", "Right-click the bar for her card")}${
    row("20:30", "Movie night", "Settles in with popcorn when a focused player plays video, or wears headphones for music.", "movie music mediaOff", "Only a video site's host is read")}${
    row("22:00", "Lights out", "Curls up for sleep and dreams of fish or yarn. Click her while napping and she grumbles lightly.", "tuck sleep sleepMeow", "Hover: one ear twitches")}
  </ol>
</section>

<section id="album-s">
  <div class="head"><h2>Forty moments to collect</h2><p>Her pet card keeps an album of <span id="n-moments">40</span> moments with the date she first did each, stored only in her save file on your machine. Click any moment to watch it in <a href="animations.html">Animations</a>.</p></div>
  <div class="album-tabs" id="album-tabs" role="tablist" aria-label="Moment groups"></div>
  <ol class="album" id="album"></ol>
</section>

<section id="privacy" class="tight">
  <div class="head"><h2>Private by design</h2><p>A cat in your bar shouldn't watch you. Here is everything Meowarchy touches.</p></div>
  <div class="privacy">
    <div class="p-col reads"><h3>${ico.eye}Reads</h3><ul><li>the focused app's ID, never its title</li><li>player status, and only the host of a browser video (www.youtube.com)</li><li>battery, theme colours, weather from Omarchy's own <code>omarchy-weather</code> scripts (same wttr.in lookup), workspace number, idle</li><li>her own save and your settings files</li></ul></div>
    <div class="p-col runs"><h3>${ico.run}Runs</h3><ul><li><code>mkdir</code> for her save folder</li><li>Omarchy's weather scripts every 15 minutes while <code>season</code> is <code>auto</code> (plus the optional screenshot helper or config skill when you start them)</li></ul></div>
    <div class="p-col never"><h3>${ico.no}Never</h3><ul><li>keystrokes or keyboard access</li><li>window titles or notification content</li><li>telemetry, analytics, or hidden background uploads</li></ul></div>
  </div>
</section>

<section id="install" class="tight">
  <div class="head"><h2>Get Kitty</h2><p>Needs Omarchy 4.6 or newer with the Quickshell bar. No extra packages.</p></div>
  <ol class="steps">
    <li><h3>Install</h3><p>Add the plugin and enable it. Pick a bar section when asked.</p>${cmd(install)}</li>
    <li><h3>Make her yours</h3><p>Ask your agent "make my cat ginger" with the included <code>meowarchy-config</code> skill, or edit <code>~/.config/omarchy/meowarchy/settings.json</code>:</p>${cmd('{ "catColor": "#e07a5f", "bowlLeft": true }', { bare: true })}</li>
    <li><h3>Say hi</h3><p>Hover the bar for the laser, left-click to pet, right-click for her pet card. Update any time:</p>${cmd(update)}</li>
  </ol>
</section>

<div class="band">
  <div class="say"><svg viewBox="0 0 24 18" aria-hidden="true" data-clips="sleep"><g></g></svg><p><b>Like her? Leave a heart.</b> Hearts on the marketplace help other Omarchy users find Kitty.</p></div>
  <div class="actions"><a class="btn" href="${MARKET}">Heart on Omarchy plugins</a><a class="btn ghost" href="${REPO}">Star on GitHub</a></div>
</div>
</main>
${footerHtml(version)}

<script>
const Frames = ${script(sources.Frames)};
const Pet = ${script(sources.Pet)};
const Care = ${script(sources.Care)};
const M = (${model})(Frames, Pet);
M.momentArt = Frames.momentArt;
const Site = (${siteClient})(M, ${JSON.stringify(THEMES)});
(${homeClient})(M, Pet, Care, Site);
</script>
</body>
</html>
`
}
