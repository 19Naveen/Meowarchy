#!/usr/bin/env node
// Build one self-contained HTML page showing every Meowarchy weather & season theme and every behavior animated live.
//   node tools/weather_preview.mjs [out.html]            your theme colours (default weather.html, gitignored)
//   node tools/weather_preview.mjs --release [out.html]  shipped page with default colours (default docs/weather.html)
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import vm from "node:vm"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const args = process.argv.slice(2)
const release = args.includes("--release")
const out = resolve(args.find(a => !a.startsWith("--")) || join(root, release ? "docs/weather.html" : "weather.html"))

function namespace(file) {
  const src = readFileSync(join(root, "src/core", file), "utf8").replace(/^\.pragma library\s*/, "")
  const names = [...new Set([...src.matchAll(/^(?:function|var)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]))]
  return `(function () {\n${src}\nreturn { ${names.join(", ")} }\n})()`
}

const sources = {
  Frames: namespace("CatFrames.js"),
  Pet: namespace("Pet.js"),
  Appearance: namespace("Appearance.js"),
  Weather: namespace("Weather.js")
}

const lib = Object.fromEntries(Object.entries(sources).map(([k, s]) => [k, vm.runInNewContext(s)]))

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

const THEMES = [
  {
    id: "rain",
    title: "Rainy",
    trigger: "Rain / drizzle / sleet icons (   )",
    sampleIcon: "\ue318",
    sampleTemp: "14°C",
    sampleWind: "12km/h",
    note: "Slanted sky-blue raindrops, expanding bottom-edge splash ripples, and wind streaks when breezy (≥ 20 km/h).",
    behavior: "Stays cozy indoors: shelters in her box if walking, naps more, plays with yarn, kneads, and skips butterflies.",
    reactionPose: "boxSit",
    intensity: 1.0,
    windLevel: 0.45
  },
  {
    id: "storm",
    title: "Stormy",
    trigger: "Thunderstorm icon ()",
    sampleIcon: "\ue31d",
    sampleTemp: "17°C",
    sampleWind: "34km/h",
    note: "Heavy steep rain, splash ripples, fast wind ribbons, and periodic lightning flashes with a corner bolt.",
    behavior: "Hops straight into her box for shelter, curls up to sleep, kneads, or washes paws instead of roaming.",
    reactionPose: "boxSit",
    intensity: 1.0,
    windLevel: 1.0
  },
  {
    id: "windy",
    title: "Windy",
    trigger: "Wind speed ≥ 20 km/h (when dry)",
    sampleIcon: "\ue30d",
    sampleTemp: "16°C",
    sampleWind: "26km/h",
    note: "Sweeping wind-gust ribbons and 6 tumbling autumn leaves flying across the lane past Kitty.",
    behavior: "Perks up to stalk and pounce at flying leaves, patrols more, gets zoomies, and bats yarn.",
    reactionPose: "play",
    intensity: 0.85,
    windLevel: 0.9
  },
  {
    id: "snow",
    title: "Snowy / Winter",
    trigger: "Snow icons (  ) or clear ≤ 1°C / Dec–Feb",
    sampleIcon: "\ue31a",
    sampleTemp: "-2°C",
    sampleWind: "9km/h",
    note: "Cool icy tint with swaying snow dots and 6-spoke ice crystals drifting gently down.",
    behavior: "Curls up for longer cozy winter naps, kneads biscuits, sits in her box, and occasionally gets snow zoomies.",
    reactionPose: "sleep",
    intensity: 1.0,
    windLevel: 0.25
  },
  {
    id: "spring",
    title: "Spring",
    trigger: "Clear / partly cloudy day at 12°C–21.9°C (or Mar–May)",
    sampleIcon: "\ue30d",
    sampleTemp: "18°C",
    sampleWind: "8km/h",
    note: "Soft cherry-blossom tint and 7 pink petals fluttering diagonally across the lane.",
    behavior: "Chases butterflies right away, patrols the bar, plays outside, and naps in the sun.",
    reactionPose: "butterfly",
    intensity: 0.75,
    windLevel: 0.2
  },
  {
    id: "summer",
    title: "Sunny / Summer",
    trigger: "Clear / partly cloudy day at ≥ 22°C (or Jun–Aug)",
    sampleIcon: "\ue30d",
    sampleTemp: "27°C",
    sampleWind: "6km/h",
    note: "Warm sunlit glow, pulsing corner sun, and 6 golden sun motes rising gently.",
    behavior: "Sunbathes with lazy daytime naps, chases butterflies, strolls, and washes paws.",
    reactionPose: "sleep",
    intensity: 1.0,
    windLevel: 0.15
  },
  {
    id: "autumn",
    title: "Autumn",
    trigger: "Clear / partly cloudy day at 1.1°C–11.9°C (or Sep–Nov)",
    sampleIcon: "\ue302",
    sampleTemp: "9°C",
    sampleWind: "10km/h",
    note: "Warm amber tint and calm falling autumn leaves without strong gust streaks.",
    behavior: "Patrols, pounces gently at drifting leaves, and mixes in cozy naps, box sits, and kneading.",
    reactionPose: "walk",
    intensity: 0.7,
    windLevel: 0.25
  },
  {
    id: "fog",
    title: "Misty / Cloudy",
    trigger: "Fog / mist / overcast icons ( )",
    sampleIcon: "\ue313",
    sampleTemp: "11°C",
    sampleWind: "5km/h",
    note: "Soft neutral mist wisps gliding calmly behind and in front of Kitty.",
    behavior: "Keeps quiet and observant: rests, naps, tucks into her box, and washes paws.",
    reactionPose: "rest",
    intensity: 0.9,
    windLevel: 0.15
  },
  {
    id: "starry",
    title: "Starry Night",
    trigger: "Clear / partly cloudy night icons ( )",
    sampleIcon: "\ue32b",
    sampleTemp: "13°C",
    sampleWind: "4km/h",
    note: "Twilight indigo tint, crescent moon, 5 twinkling stars, and slow warm night motes.",
    behavior: "Sleeps during nighttime hours (22:00–06:00), or cycles calm rest, naps, box sits, and kneading if pinned by day.",
    reactionPose: "sleep",
    intensity: 1.0,
    windLevel: 0.15
  },
  {
    id: "none",
    title: "None (Off / Offline)",
    trigger: "Weather unavailable or season = \"off\"",
    sampleIcon: "",
    sampleTemp: "",
    sampleWind: "",
    note: "Clean bar with no weather overlay.",
    behavior: "Uses the standard daytime routine across all poses.",
    reactionPose: "walk",
    intensity: 0,
    windLevel: 0
  }
]

// Validate sample triggers and verify every pose in every weather routine has drawable frames.
const ALL_POSES = ["rest", "walk", "sleep", "boxSit", "play", "butterfly", "yarn", "knead", "groom", "zoomies"]
for (const entry of THEMES) {
  if (entry.id !== "none") {
    const resolved = entry.id === "windy"
      ? lib.Weather.resolveTheme(lib.Weather.parseWeatherOutput(`${entry.sampleIcon}\nCity · Temp +${entry.sampleTemp} · Wind ↗${entry.sampleWind}`), "auto", 9)
      : lib.Weather.resolveTheme(lib.Weather.parseWeatherOutput(`${entry.sampleIcon}\nCity · Temp +${entry.sampleTemp} · Wind ${entry.sampleWind}`), "auto", 6)
    if (resolved.theme !== entry.id) throw new Error(`Unexpected theme for ${entry.id}: ${resolved.theme}`)
  }
  for (let s = 0; s < 100; s++) {
    const p = lib.Pet.nextActivity(12, false, s / 100, false, "rest", entry.id).pose
    if (!ALL_POSES.includes(p)) throw new Error(`Unexpected pose ${p} for ${entry.id}`)
    if (!lib.Frames.body(p, 0)) throw new Error(`Missing body for ${p}`)
  }
}

function ui(Frames, Pet, Appearance, Weather, themes, defaultTheme) {
  const $ = s => document.querySelector(s)
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
  const state = {
    current: 0,
    coat: defaultTheme.foreground,
    customCoat: false,
    windDir: -1,
    pose: "auto",
    speed: 1,
    playing: !reduce
  }

  const TINT = {
    storm: "#4a6fa5", rain: "#5b9bd5", snow: "#9bd0ff",
    windy: "#d99b38", autumn: "#d99b38", spring: "#f4a6b8",
    summer: "#f6c453", starry: "#5c6bc0", fog: defaultTheme.foreground, none: "transparent"
  }

  const POSE_LABELS = {
    rest: "rest", walk: "walk", sleep: "sleep", boxSit: "boxSit", play: "play (stalk/pounce)",
    butterfly: "butterfly", yarn: "yarn", knead: "knead", groom: "groom", zoomies: "zoomies"
  }

  function routineFor(entry) {
    const seen = []
    if (entry.reactionPose) seen.push(entry.reactionPose)
    for (let s = 0; s < 100; s++) {
      const p = Pet.nextActivity(12, false, s / 100, false, "rest", entry.id).pose
      if (!seen.includes(p)) seen.push(p)
    }
    return seen
  }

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

  function hash(index, salt) {
    const x = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453
    return x - Math.floor(x)
  }

  function createSim(entry) {
    const particles = Array.from({ length: 10 }, (_, i) => ({
      u: hash(i, 1), v: hash(i, 2), phase: hash(i, 3) * Math.PI * 2,
      speed: 0.75 + hash(i, 4) * 0.55, rot: hash(i, 5) * 360
    }))
    const streaks = Array.from({ length: 4 }, (_, j) => ({
      u: hash(j, 11), v: 0.14 + hash(j, 12) * 0.64,
      phase: hash(j, 13) * Math.PI * 2, speed: 0.8 + hash(j, 14) * 0.45
    }))
    const splashes = Array.from({ length: 3 }, (_, k) => ({ u: 0.2 + k * 0.28, life: 0 }))
    if (entry.id === "starry") {
      Weather.skyLayout(false).motes.forEach((m, k) => {
        Object.assign(particles[k], { homeU: m.u, homeV: m.v, u: m.u, v: m.v })
      })
    }
    const routine = routineFor(entry)
    return {
      entry, routine, routineIdx: 0, poseTick: 0, x: 42, left: false,
      elapsed: 0, flashAlpha: 0, nextFlashAt: 2.8, particles, streaks, splashes
    }
  }

  function activeCount(entry) {
    if (entry.id === "storm") return 10
    if (entry.id === "rain") return Math.max(5, Math.round(5 + 5 * entry.intensity))
    if (entry.id === "snow") return Math.max(4, Math.round(4 + 6 * entry.intensity))
    if (entry.id === "windy") return 6
    if (entry.id === "autumn") return 5
    if (entry.id === "spring") return 7
    if (entry.id === "summer") return 6
    if (entry.id === "fog") return 2
    if (entry.id === "starry") return 3
    return 0
  }

  function poseSpeed(pose, tick) {
    if (pose === "walk") return 0.34
    if (pose === "zoomies") return 2.8
    if (pose === "yarn") return tick % 8 === 3 || tick % 8 === 4 ? 0.65 : 0
    if (pose === "butterfly") return tick < 16 && (tick % 6 === 2 || tick % 6 === 3) ? 0.65 : 0
    if (pose === "play" && Pet.playStage(tick % 27) === "pounce") return [0.8, 1.7, 2.2, 1.7, 0.8][(tick % 27) - 10]
    return 0
  }

  function currentPoseFor(sim) {
    return state.pose === "auto" ? sim.routine[sim.routineIdx % sim.routine.length] : state.pose
  }

  function stepSimCat(sim) {
    const pose = currentPoseFor(sim)
    sim.poseTick++
    const speed = poseSpeed(pose, sim.poseTick)
    if (speed > 0) {
      sim.x += sim.left ? -speed : speed
      if (sim.x <= 14) { sim.x = 14; sim.left = false }
      else if (sim.x >= 90) { sim.x = 90; sim.left = true }
    } else if (pose !== "walk" && pose !== "play" && pose !== "butterfly" && pose !== "yarn" && pose !== "zoomies") {
      sim.left = false
    }
    if (state.pose === "auto" && sim.poseTick >= 30) {
      sim.poseTick = 0
      sim.routineIdx = (sim.routineIdx + 1) % sim.routine.length
    }
  }

  function stepSim(sim, dt) {
    const t = sim.entry.id
    if (t === "none") return
    sim.elapsed += dt
    const dir = state.windDir
    const windLevel = sim.entry.windLevel

    if (t === "storm") {
      if (sim.elapsed >= sim.nextFlashAt) {
        sim.flashAlpha = 0.28
        sim.nextFlashAt = sim.elapsed + 3.8 + hash(Math.floor(sim.elapsed * 10), 21) * 3.5
      } else if (sim.flashAlpha > 0) {
        sim.flashAlpha = Math.max(0, sim.flashAlpha - dt * 1.5)
      }
    } else sim.flashAlpha = 0

    for (const s of sim.streaks) {
      const horiz = t === "fog" ? 0.09 : (t === "storm" ? 0.62 : 0.48)
      s.u += dir * horiz * s.speed * dt
      if (s.u > 1.25) s.u = -0.25
      else if (s.u < -0.25) s.u = 1.25
    }

    const count = activeCount(sim.entry)
    for (let i = 0; i < count; i++) {
      const p = sim.particles[i]
      p.phase += dt * (t === "windy" ? 5.2 : 2.6)
      if (t === "rain" || t === "storm") {
        p.v += (t === "storm" ? 2.4 : 1.85) * p.speed * dt
        p.u = (p.u + dir * (t === "storm" ? 0.48 : 0.22 + windLevel * 0.22) * p.speed * dt + 1) % 1
        if (p.v >= 0.96) {
          if (i < sim.splashes.length) { sim.splashes[i].u = p.u; sim.splashes[i].life = 1 }
          p.v = -0.08
          p.u = (p.u + 0.17 + hash(i, Math.floor(sim.elapsed * 7)) * 0.25) % 1
        }
      } else if (t === "windy" || t === "autumn") {
        p.u += dir * (t === "windy" ? 0.56 : 0.16) * p.speed * dt
        p.v += (t === "windy" ? 0.08 : 0.22) * p.speed * dt + Math.sin(p.phase) * (t === "windy" ? 0.22 : 0.12) * dt
        p.rot = (p.rot + dir * (t === "windy" ? 190 : 70) * p.speed * dt) % 360
        if (p.u > 1.08) p.u = -0.08
        else if (p.u < -0.08) p.u = 1.08
        if (p.v > 1.05) p.v = 0.05 + hash(i, 31) * 0.35
        else if (p.v < 0.02) p.v = 0.15 + hash(i, 33) * 0.65
      } else if (t === "snow") {
        p.v += 0.34 * p.speed * dt
        p.u += (Math.sin(p.phase) * 0.09 + dir * windLevel * 0.14) * dt
        p.rot = (p.rot + 35 * dt) % 360
        if (p.v > 1.04) { p.v = -0.06; p.u = hash(i + Math.floor(sim.elapsed), 41) }
        if (p.u > 1.05) p.u = -0.05
        else if (p.u < -0.05) p.u = 1.05
      } else if (t === "spring") {
        p.v += 0.24 * p.speed * dt
        p.u += (dir * 0.14 + Math.cos(p.phase) * 0.06) * p.speed * dt
        p.rot = Math.sin(p.phase) * 28
        if (p.v > 1.05) p.v = -0.06
        if (p.u > 1.06) p.u = -0.06
        else if (p.u < -0.06) p.u = 1.06
      } else if (t === "summer") {
        p.v -= 0.11 * p.speed * dt
        p.u += Math.sin(p.phase * 0.7) * 0.04 * dt
        if (p.v < -0.06) p.v = 0.98
        if (p.u > 1.04) p.u = -0.04
        else if (p.u < -0.04) p.u = 1.04
      } else if (t === "fog") {
        p.u += dir * 0.07 * p.speed * dt
        if (p.u > 1.2) p.u = -0.2
        else if (p.u < -0.2) p.u = 1.2
      } else if (t === "starry") {
        p.u = p.homeU + Math.sin(p.phase * 0.35) * 0.012
        p.v = p.homeV + Math.sin(p.phase * 0.8) * 0.04
      }
    }
    for (const sp of sim.splashes) if (sp.life > 0) sp.life = Math.max(0, sp.life - dt * 3.6)
  }

  function catColors() {
    return {
      coat: state.coat,
      detail: state.customCoat ? Appearance.contrastInk(state.coat) : defaultTheme.background
    }
  }

  function catSvg(pose, tick, x, left) {
    const c = catColors()
    const mappedPose = pose === "play" ? Pet.playStage(tick % 27) : pose
    const i = mappedPose === "walk" ? Pet.walkFrame(tick)
      : mappedPose === "zoomies" ? tick
      : mappedPose === "rest" ? 0
      : Math.floor(tick / (mappedPose === "sleep" ? 20 : mappedPose === "boxSit" ? 18 : 2))
    const is = p => mappedPose === p
    const curled = is("sleep")
    const paw = c.coat, pawStroke = 0.6
    const layers = [
      [Frames.body(mappedPose, i), c.coat, "", 0, "nonzero"],
      [Frames.face(mappedPose, i), "", c.detail, 0.95],
      curled && [Frames.sleepTail(i), lighter(c.coat, 1.14), c.detail, 0.95],
      [Frames.reactionPaw(mappedPose, i), paw, c.detail, pawStroke],
      is("boxSit") && [Frames.boxProp(), "#b68656", c.detail, 0.8],
      is("boxSit") && [Frames.boxDetail(), "", c.detail, 0.6],
      is("boxSit") && [Frames.boxPaws(i), paw, c.detail, pawStroke],
      is("knead") && [Frames.kneadPaws(i), paw, c.detail, pawStroke],
      is("yarn") && [Frames.yarnBall(i), "#e07a5f"],
      is("yarn") && [Frames.yarnThread(i), "", c.detail, 0.65],
      is("butterfly") && [Frames.butterfly(i), "#7ec8e3"],
      is("zoomies") && [Frames.zoomiesDust(i), "", "#a5aebe", 0.9],
      is("knead") && [Frames.heart(i), "#ff6b81"],
      is("sleep") && [Frames.sleepZ(i), "", c.coat, 1.35],
      ...Frames.badge(mappedPose, i, !!left).map(([d, fill, stroke, w]) =>
        [d, fill === "detail" ? c.detail : fill, stroke === "detail" ? c.detail : stroke, w])
    ].filter(x => x && x[0])

    const paths = layers.map(([d, fill, stroke, sw, rule]) =>
      `<path d="${d}" fill="${fill || "none"}" fill-rule="${rule || "evenodd"}"` +
      (stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"` : "") + "/>").join("")

    const flip = left ? ` translate(${(x + 21.33).toFixed(2)} 9) scale(-1 1)` : ` translate(${x.toFixed(2)} 9)`
    return `<g transform="${flip} scale(0.888)">${paths}</g>`
  }

  function renderScene(svgEl, sim) {
    const W = 138, H = 36, t = sim.entry.id
    const dir = state.windDir
    const fg = defaultTheme.foreground
    const edgeFade = (u, v) => Math.max(0, Math.min(1, Math.min(u + 0.02, 1.02 - u) * 7)) * Math.max(0, Math.min(1, Math.min(v + 0.06, 1.06 - v) * 5))
    let back = ""
    let front = ""

    if (t !== "none") {
      const tint = TINT[t] || fg
      const topOp = t === "storm" ? 0.14 : 0.09
      back += `<defs><linearGradient id="g-${t}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${tint}" stop-opacity="${topOp}"/><stop offset="100%" stop-color="${tint}" stop-opacity="0"/></linearGradient></defs>`
      back += `<rect width="${W}" height="${H}" fill="url(#g-${t})"/>`

      if (t === "storm" && sim.flashAlpha > 0.01) {
        back += `<rect width="${W}" height="${H}" fill="#e0f2fe" opacity="${sim.flashAlpha.toFixed(2)}"/>`
        if (sim.flashAlpha > 0.05) {
          back += `<path transform="translate(${(Weather.skyLayout(false).moonU * W - 12).toFixed(1)} 0)" d="M 11.8 1.5 L 8.2 7.0 L 10.8 7.0 L 9.4 12.5 L 14.2 5.8 L 11.4 5.8 Z" fill="#fde68a" opacity="${Math.min(1, sim.flashAlpha * 4).toFixed(2)}"/>`
        }
      }

      if (t === "summer") {
        const glow = (0.25 + 0.08 * Math.sin(sim.elapsed * 1.8)).toFixed(2)
        const sunX = (Weather.skyLayout(false).moonU * W).toFixed(1)
        back += `<circle cx="${sunX}" cy="7" r="5.5" fill="#f6c453" opacity="${glow}"/><circle cx="${sunX}" cy="7" r="3" fill="#fde68a" opacity="0.78"/>`
      } else if (t === "starry") {
        const sky = Weather.skyLayout(false), stars = sky.stars
        back += `<path transform="translate(${(sky.moonU * W - 12).toFixed(1)} 0)" d="M 11.6 2.0 A 3.6 3.6 0 1 0 14.2 7.8 A 2.9 2.9 0 1 1 11.6 2.0 Z" fill="#fde68a" opacity="0.78"/>`
        for (let k = 0; k < 5; k++) {
          const sx = (stars[k].u * W).toFixed(1)
          const sy = (stars[k].v * H).toFixed(1)
          const op = (0.35 + 0.55 * (0.5 + 0.5 * Math.sin(sim.elapsed * 2.2 + k * 1.35))).toFixed(2)
          back += `<circle cx="${sx}" cy="${sy}" r="${k % 2 === 0 ? 1 : 0.75}" fill="${k % 2 === 0 ? "#fde68a" : fg}" opacity="${op}"/>`
        }
      }

      const showWind = t === "windy" || t === "storm" || (t === "rain" && sim.entry.windLevel >= 0.65)
      if (t === "fog" || showWind) {
        const limit = t === "fog" ? 4 : 3
        for (let j = 0; j < limit; j++) {
          const s = sim.streaks[j]
          const x = s.u * W
          const y = s.v * H + Math.sin(sim.elapsed * 2 + s.phase) * 1.5
          const fade = Math.max(0, Math.min(1, Math.min(s.u + 0.15, 1.15 - s.u) * 3.5))
          const op = ((t === "fog" ? 0.15 : t === "storm" ? 0.36 : 0.3) * fade).toFixed(2)
          if (t === "fog") {
            back += `<rect x="${(x - 12).toFixed(1)}" y="${(y - 2.5).toFixed(1)}" width="24" height="5" rx="2.5" fill="${fg}" opacity="${op}"/>`
          } else {
            const path = j % 2 === 0
              ? "M 1 5 Q 11 5 18 4 C 23 3.5 26 1.2 23 1.2 C 20.5 1.2 20.5 3.8 24 4.2"
              : "M 1 4 Q 9 1.5 17 4.2 T 27 3.2"
            const flip = dir < 0 ? `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(-1 1) translate(-14 -4)` : `translate(${(x - 14).toFixed(1)} ${(y - 4).toFixed(1)})`
            back += `<path d="${path}" transform="${flip}" fill="none" stroke="${t === "storm" ? "#a5c4ff" : fg}" stroke-width="0.95" stroke-linecap="round" opacity="${op}"/>`
          }
        }
      }

      const count = activeCount(sim.entry)
      for (let i = 0; i < count; i++) {
        const p = sim.particles[i]
        const px = p.u * W, py = p.v * H
        const pulse = (t === "summer" || t === "starry") ? (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase))) : 1
        const base = t === "fog" ? 0.12 : (t === "rain" ? 0.7 : t === "storm" ? 0.82 : 0.88)
        const op = (base * pulse * edgeFade(p.u, p.v)).toFixed(2)

        if (t === "rain" || t === "storm") {
          const h = t === "storm" ? 7 : 5.5
          const ang = (t === "storm" ? 22 : 13) * -dir
          const col = t === "storm" ? "#9cc2ff" : "#7dcfff"
          front += `<rect x="${(px - 0.65).toFixed(1)}" y="${(py - h / 2).toFixed(1)}" width="1.3" height="${h}" rx="0.65" fill="${col}" opacity="${op}" transform="rotate(${ang} ${px.toFixed(1)} ${py.toFixed(1)})"/>`
        } else if (t === "windy" || t === "autumn") {
          const col = ["#e07a5f", "#e9a15b", "#d9a441", "#c95d47"][i % 4]
          front += `<path d="M 0.5 2.3 Q 3.3 0.1 6.0 2.2 Q 3.3 4.3 0.5 2.3 Z" fill="${col}" opacity="${op}" transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${p.rot.toFixed(0)}) translate(-3.2 -2.2)"/>`
        } else if (t === "snow") {
          if (i % 2 === 0) {
            front += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.15" fill="#eef7ff" opacity="${op}"/>`
          } else {
            front += `<path d="M 2.5 0.4 L 2.5 4.6 M 0.7 1.45 L 4.3 3.55 M 4.3 1.45 L 0.7 3.55" stroke="#e0f2fe" stroke-width="0.7" stroke-linecap="round" opacity="${op}" transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${p.rot.toFixed(0)}) translate(-2.5 -2.5)"/>`
          }
        } else if (t === "spring") {
          const col = ["#f4a6b8", "#fbcfe8", "#f9c0d0"][i % 3]
          front += `<path d="M 0.5 1.8 Q 2.5 0.1 4.5 1.7 Q 2.5 3.4 0.5 1.8 Z" fill="${col}" opacity="${op}" transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${p.rot.toFixed(0)}) translate(-2.5 -1.8)"/>`
        } else if (t === "summer" || t === "starry") {
          const col = i % 2 === 0 ? "#fde68a" : "#f6c453"
          front += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.2" fill="${col}" opacity="${op}"/>`
        } else if (t === "fog") {
          front += `<rect x="${(px - 9).toFixed(1)}" y="${(py - 2).toFixed(1)}" width="18" height="4" rx="2" fill="${fg}" opacity="${op}"/>`
        }
      }

      if (t === "rain" || t === "storm") {
        for (const sp of sim.splashes) {
          if (sp.life <= 0) continue
          const w = 2 + (1 - sp.life) * 5
          front += `<rect x="${(sp.u * W - w / 2).toFixed(1)}" y="${H - 2.5}" width="${w.toFixed(1)}" height="1.3" rx="0.65" fill="${t === "storm" ? "#a5c4ff" : "#8be0ff"}" opacity="${(sp.life * 0.55).toFixed(2)}"/>`
        }
      }
    }

    const bowl = `<g transform="translate(118 13)"><ellipse cx="8" cy="4.2" rx="6.4" ry="1.65" fill="#3a4a5c" stroke="#9ab3cf" stroke-width="0.65"/><path d="M 2.5 4.4 Q 8.0 1.6 13.5 4.4 Q 8.0 5.5 2.5 4.4 Z" fill="#d99247" stroke="#a86424" stroke-width="0.4"/><circle cx="5.2" cy="4.0" r="0.6" fill="#b56b26"/><circle cx="7.0" cy="3.6" r="0.55" fill="#f2c185"/><circle cx="8.2" cy="2.8" r="0.55" fill="#f2c185"/><circle cx="10.3" cy="3.7" r="0.55" fill="#b56b26"/><path d="M 1.4 4.2 Q 8.0 5.75 14.6 4.2 C 14.8 7.5 13.4 10.2 11.4 10.7 Q 8.0 11.4 4.6 10.7 C 2.6 10.2 1.2 7.5 1.4 4.2 Z" fill="#6e88a6" stroke="${defaultTheme.background}" stroke-width="0.65" stroke-linejoin="round"/><path d="M 1.9 4.45 Q 8.0 5.85 14.1 4.45 M 2.9 6.2 Q 3.1 8.3 4.3 9.4" fill="none" stroke="#9ab3cf" stroke-width="0.6" stroke-linecap="round"/><path d="M 8.0 9.3 C 7.0 8.6 6.4 7.8 7.05 7.25 C 7.45 6.92 8.0 7.3 8.0 7.65 C 8.0 7.3 8.55 6.92 8.95 7.25 C 9.6 7.8 9.0 8.6 8.0 9.3 Z" fill="#b0c7e0"/></g>`
    const pose = currentPoseFor(sim)
    const cat = catSvg(pose, sim.poseTick, sim.x, sim.left)
    svgEl.innerHTML = back + cat + front + bowl
  }

  const grid = $("#grid")
  const sims = themes.map((entry, idx) => {
    const sim = createSim(entry)
    const chips = sim.routine.map((p, rIdx) =>
      `<span class="chip${rIdx === 0 ? " react" : ""}" data-pose="${p}" data-r="${rIdx}">${p}</span>`
    ).join("")
    grid.insertAdjacentHTML("beforeend",
      `<div class="card" role="button" tabindex="0" data-i="${idx}" aria-pressed="${idx === 0}">` +
      `<div class="card-head"><span class="name">${entry.title}</span><span class="now-pose"></span></div>` +
      `<div class="bar-wrap"><svg class="bar-svg" viewBox="0 0 138 36" aria-hidden="true"></svg></div>` +
      `<div class="trigger">${entry.trigger}</div>` +
      `<div class="chips">${chips}</div>` +
      `<div class="behavior">Kitty: ${entry.behavior}</div></div>`)
    const el = grid.lastElementChild
    el.addEventListener("click", e => {
      const chip = e.target.closest(".chip")
      if (chip) {
        state.pose = "auto"
        $("#pose").value = "auto"
        sim.routineIdx = Number(chip.dataset.r)
        sim.poseTick = 0
        select(idx)
        return
      }
      select(idx)
      $("#stage").scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" })
    })
    el.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(idx) }
    })
    return { sim, el, svg: el.querySelector(".bar-svg"), nowPose: el.querySelector(".now-pose") }
  })

  function renderStageChips(item) {
    const box = $("#stageChips")
    const activePose = currentPoseFor(item.sim)
    box.innerHTML = item.sim.routine.map((p, rIdx) =>
      `<button type="button" class="chip-btn${p === activePose ? " active" : ""}" data-r="${rIdx}" data-pose="${p}">${rIdx === 0 && item.sim.entry.id !== "none" ? "★ " : ""}${POSE_LABELS[p] || p}</button>`
    ).join("")
    for (const btn of box.querySelectorAll(".chip-btn")) {
      btn.addEventListener("click", () => {
        state.pose = "auto"
        $("#pose").value = "auto"
        item.sim.routineIdx = Number(btn.dataset.r)
        item.sim.poseTick = 0
        updatePoseLabels()
      })
    }
  }

  function updatePoseLabels() {
    const activeItem = sims[state.current]
    const pose = currentPoseFor(activeItem.sim)
    $("#nowPose").textContent = `Showing behavior: ${POSE_LABELS[pose] || pose}` + (state.pose === "auto" ? " (cycling routine)" : " (pinned)")
    for (const btn of $("#stageChips").querySelectorAll(".chip-btn")) {
      btn.classList.toggle("active", btn.dataset.pose === pose)
    }
    for (const item of sims) {
      const p = currentPoseFor(item.sim)
      item.nowPose.textContent = p
      for (const chip of item.el.querySelectorAll(".chip")) {
        chip.classList.toggle("active", chip.dataset.pose === p)
      }
    }
  }

  function select(idx) {
    state.current = (idx + sims.length) % sims.length
    const item = sims[state.current]
    const entry = item.sim.entry
    $("#title").textContent = entry.title
    $("#key").textContent = `season: "${entry.id}"`
    $("#trigger").textContent = entry.trigger
    $("#note").textContent = entry.note
    $("#behavior").textContent = "Kitty: " + entry.behavior
    $("#ipcCmd").textContent = `omarchy-shell io.github.19naveen.meowarchy weatherTest ${entry.id === "none" ? "off" : entry.id}`
    sims.forEach((s, i) => s.el.setAttribute("aria-pressed", String(i === state.current)))
    renderStageChips(item)
    updatePoseLabels()
  }

  function updateMapper() {
    const icon = $("#simIcon").value
    const temp = $("#simTemp").value
    const wind = $("#simWind").value
    const month = Number($("#simMonth").value)
    const status = (temp || wind) ? `City · ${temp ? "Temp " + temp : ""} · ${wind ? "Wind " + wind : ""}` : ""
    const parsed = Weather.parseWeatherOutput(`${icon}\n${status}`)
    const resolved = Weather.resolveTheme(parsed, "auto", month)
    $("#simResult").textContent = `→ theme: "${resolved.theme}" · intensity: ${resolved.intensity} · windLevel: ${resolved.windLevel} · windDir: ${resolved.windDir > 0 ? "→" : "←"}`
    const found = themes.findIndex(t => t.id === resolved.theme)
    if (found >= 0) select(found)
  }

  $("#prev").addEventListener("click", () => select(state.current - 1))
  $("#next").addEventListener("click", () => select(state.current + 1))
  $("#play").addEventListener("click", () => {
    state.playing = !state.playing
    $("#play").textContent = state.playing ? "Pause" : "Play"
  })
  $("#windDir").addEventListener("change", e => { state.windDir = Number(e.target.value) })
  $("#pose").addEventListener("change", e => { state.pose = e.target.value; updatePoseLabels() })
  $("#speed").addEventListener("change", e => { state.speed = Number(e.target.value) })
  $("#coat").value = defaultTheme.foreground
  $("#coat").addEventListener("input", e => { state.coat = e.target.value; state.customCoat = true })
  $("#resetCoat").addEventListener("click", () => {
    state.coat = defaultTheme.foreground; state.customCoat = false; $("#coat").value = defaultTheme.foreground
  })
  $("#simApply").addEventListener("click", updateMapper)
  for (const id of ["#simIcon", "#simTemp", "#simWind", "#simMonth"]) $(id).addEventListener("change", updateMapper)

  const bigSvg = $("#bigSvg")
  const actualSvg = $("#actualSvg")
  let last = performance.now()
  let catAcc = 0

  function loop(now) {
    const rawDt = Math.min(0.1, (now - last) / 1000)
    last = now
    const dt = state.playing ? rawDt * state.speed : 0
    if (dt > 0) {
      catAcc += dt * 1000
      let stepped = false
      while (catAcc >= 120) {
        catAcc -= 120
        stepped = true
        for (const item of sims) stepSimCat(item.sim)
      }
      if (stepped) updatePoseLabels()
      for (const item of sims) stepSim(item.sim, dt)
    }
    const activeSim = sims[state.current].sim
    renderScene(bigSvg, activeSim)
    renderScene(actualSvg, activeSim)
    for (const item of sims) renderScene(item.svg, item.sim)
    requestAnimationFrame(loop)
  }

  select(0)
  $("#play").textContent = state.playing ? "Pause" : "Play"
  requestAnimationFrame(loop)
}

const escape = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
const script = s => s.replace(/<\/script/gi, "<\\/script")

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Meowarchy weather &amp; seasons</title>
<meta name="description" content="All nine weather and season themes Kitty plays on your Omarchy bar, animated live.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='88'%3E%F0%9F%90%B1%3C/text%3E%3C/svg%3E">
<style>
  :root { color-scheme: dark; --page: #0a0b0d; --panel: #141518; --panel-2: #1b1c20; --line: rgba(255,255,255,.09);
    --text: #f4f2ec; --muted: #a3a49c; --brand: #e8a34c; --brand-2: #f5c177; --accent: #e8a34c;
    --bar: ${theme.background}; }
  * { box-sizing: border-box; }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
  body { margin: 0; color: var(--text); font: 15px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif;
    background: radial-gradient(900px 520px at 82% -10%, rgba(232,163,76,.1), transparent 60%),
      radial-gradient(760px 520px at 8% -4%, rgba(124,140,255,.07), transparent 55%), var(--page); }
  header, main, footer { max-width: 1180px; margin: 0 auto; padding: 0 24px; }
  nav.site { position: sticky; top: 0; z-index: 10; background: rgba(10,11,13,.85); backdrop-filter: blur(12px); border-bottom: 1px solid var(--line); }
  .site-in { max-width: 1180px; margin: 0 auto; padding: 0 24px; min-height: 62px; display: flex; align-items: center; gap: 6px; font-size: 14.5px; }
  .site-in a { color: var(--muted); text-decoration: none; padding: 7px 12px; border-radius: 999px; transition: color .15s, background .15s; }
  .site-in a:hover, .site-in a[aria-current] { color: var(--text); background: rgba(255,255,255,.07); }
  .site-logo { color: var(--text) !important; font-weight: 700; display: inline-flex; align-items: center; gap: 9px; margin-right: auto; padding-left: 0 !important; background: none !important; }
  .site-logo::before { content: "🐱"; display: inline-grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; font-size: 16px;
    background: linear-gradient(145deg, #2b2115, #17181b); border: 1px solid rgba(232,163,76,.35); }
  @media (max-width: 640px) { .site-in a:not(.site-logo):not(:last-child) { display: none; } }
  .site-logo small { font: 600 11px ui-monospace, monospace; color: var(--brand-2); background: rgba(232,163,76,.1);
    border: 1px solid rgba(232,163,76,.3); border-radius: 999px; padding: 2px 8px; }
  .eyebrow { color: var(--brand); font-weight: 700; font-size: 12.5px; letter-spacing: .14em; text-transform: uppercase; margin: 0 0 10px; }
  :focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; border-radius: 6px; }
  ::selection { background: rgba(232,163,76,.35); }
  header { padding-top: 44px; padding-bottom: 20px; }
  h1 { font-size: clamp(30px, 4vw, 42px); font-weight: 750; margin: 0 0 8px; letter-spacing: -.02em; }
  .sub { color: var(--muted); margin: 0; max-width: 52em; }
  #stage { display: grid; grid-template-columns: minmax(320px, 460px) 1fr; gap: 24px; padding: 24px;
    background: linear-gradient(180deg, var(--panel-2), var(--panel)); border: 1px solid var(--line); border-radius: 20px;
    box-shadow: 0 30px 70px rgba(0,0,0,.4); }
  .preview-big { background: var(--bar); border-radius: 12px; overflow: hidden; border: 1px solid rgba(255,255,255,.06); }
  .preview-big svg { display: block; width: 100%; height: auto; }
  .strip { margin-top: 12px; color: var(--muted); font-size: 13px; }
  .actual-box { margin-top: 4px; width: 138px; height: 36px; background: var(--bar); border-radius: 6px; overflow: hidden; border: 1px solid rgba(255,255,255,.08); }
  .actual-box svg { display: block; width: 138px; height: 36px; }
  #title { margin: 0 0 2px; font-size: 26px; font-weight: 750; letter-spacing: -.01em; }
  #key { margin: 0 0 8px; color: var(--muted); font: 13px ui-monospace, "JetBrains Mono", monospace; }
  #trigger { margin: 0 0 6px; color: var(--brand-2); font-size: 14px; }
  #note { margin: 0 0 6px; color: #d8d9d2; }
  #behavior { margin: 0 0 8px; color: var(--text); opacity: 0.92; font-size: 14px; }
  #nowPose { margin: 0 0 8px; font: 600 13px ui-monospace, "JetBrains Mono", monospace; color: var(--brand-2); }
  code { font: 12.5px ui-monospace, "JetBrains Mono", monospace; background: rgba(255,255,255,.08); padding: 2px 6px; border-radius: 6px; }
  .controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 12px; }
  button, select, input[type=color] { font: inherit; color: var(--text); background: rgba(255,255,255,.05); border: 1px solid var(--line);
    border-radius: 10px; padding: 7px 13px; min-height: 37px; cursor: pointer; transition: border-color .15s, background .15s; }
  input[type=color] { padding: 2px; width: 42px; }
  button:hover, select:hover { border-color: rgba(232,163,76,.5); background: rgba(255,255,255,.08); }
  label { display: inline-flex; gap: 6px; align-items: center; color: var(--muted); font-size: 13px; }
  .stage-chips, .chips { display: flex; flex-wrap: wrap; gap: 5px; margin: 8px 0; }
  .chip, .chip-btn { font: 11.5px ui-monospace, "JetBrains Mono", monospace; padding: 3px 9px; border-radius: 99px;
    background: rgba(255,255,255,.05); border: 1px solid var(--line); color: var(--muted); min-height: 0; }
  .chip-btn { padding: 5px 11px; font-size: 12px; }
  .chip.active, .chip-btn.active { border-color: var(--accent); color: var(--text); background: rgba(232,163,76,.14); }
  .mapper { margin-top: 16px; padding: 16px 18px; background: rgba(255,255,255,.03); border: 1px solid var(--line); border-radius: 14px; }
  .mapper h2 { font-size: 13px; text-transform: uppercase; letter-spacing: .08em; color: var(--brand-2); margin: 0 0 8px; }
  #simResult { margin: 10px 0 0; font: 13px ui-monospace, "JetBrains Mono", monospace; color: var(--brand-2); }
  #grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 12px; padding: 22px 0 40px; }
  .card { display: flex; flex-direction: column; align-items: stretch; gap: 6px; text-align: left; padding: 13px;
    background: linear-gradient(180deg, var(--panel-2), var(--panel)); border: 1px solid var(--line); border-radius: 16px; cursor: pointer;
    transition: transform .16s, border-color .16s, box-shadow .16s; }
  .card:hover { transform: translateY(-2px); border-color: rgba(255,255,255,.2); box-shadow: 0 14px 30px rgba(0,0,0,.35); }
  .card[aria-pressed=true] { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent), 0 14px 30px rgba(0,0,0,.35); }
  .card-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .name { font-weight: 650; font-size: 15px; }
  .now-pose { font: 12px ui-monospace, "JetBrains Mono", monospace; color: var(--brand-2); }
  .bar-wrap { background: var(--bar); border-radius: 9px; overflow: hidden; border: 1px solid rgba(255,255,255,.05); }
  .bar-svg { display: block; width: 100%; height: auto; }
  .trigger { font-size: 12px; color: var(--brand-2); }
  .behavior { font-size: 12.5px; color: var(--muted); }
  footer { padding-bottom: 40px; color: var(--muted); font-size: 13px; }
  @media (max-width: 780px) { #stage { grid-template-columns: 1fr; } }
</style>
</head>
<body>
${release ? `<nav class="site" aria-label="Site"><div class="site-in">
  <a class="site-logo" href="index.html">Meowarchy <small>${escape(version)}</small></a>
  <a href="index.html">Home</a><a href="animations.html">Animations</a><a href="weather.html" aria-current="page">Weather</a><a href="https://github.com/19Naveen/Meowarchy">GitHub</a>
</div></nav>` : ""}
<header>
  <p class="eyebrow">Weather &amp; seasons</p>
  <h1>Meowarchy weather &amp; seasons</h1>
  <p class="sub">All 9 weather-driven themes and every weather-specific behavior, animated live from the real <code>Weather.js</code> and <code>Pet.js</code> rules (${escape(version)}).</p>
</header>
<main>
  <section id="stage" aria-label="Selected weather theme">
    <div>
      <div class="preview-big"><svg id="bigSvg" viewBox="0 0 138 36" role="img" aria-label="Zoomed weather preview"></svg></div>
      <div class="strip">In the bar, actual size (138 × 36)
        <div class="actual-box"><svg id="actualSvg" viewBox="0 0 138 36" aria-hidden="true"></svg></div>
      </div>
    </div>
    <div>
      <h2 id="title"></h2>
      <p id="key"></p>
      <p id="trigger"></p>
      <p id="note"></p>
      <p id="behavior"></p>
      <p id="nowPose"></p>
      <div id="stageChips" class="stage-chips" aria-label="Behaviors for this weather (★ = immediate transition reaction)"></div>
      <p>Live IPC test: <code id="ipcCmd"></code></p>
      <div class="controls">
        <button id="prev" type="button">Previous</button>
        <button id="play" type="button">Pause</button>
        <button id="next" type="button">Next</button>
        <label>Wind <select id="windDir"><option value="-1" selected>Blowing ←</option><option value="1">Blowing →</option></select></label>
        <label>Pose
          <select id="pose">
            <option value="auto" selected>auto (cycle weather routine)</option>
            <option value="rest">rest</option>
            <option value="walk">walk</option>
            <option value="sleep">sleep</option>
            <option value="boxSit">boxSit</option>
            <option value="play">play</option>
            <option value="butterfly">butterfly</option>
            <option value="yarn">yarn</option>
            <option value="knead">knead</option>
            <option value="groom">groom</option>
            <option value="zoomies">zoomies</option>
          </select>
        </label>
      </div>
      <div class="controls">
        <label>Speed <select id="speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label>
        <label>Coat <input id="coat" type="color"></label>
        <button id="resetCoat" type="button">Theme coat</button>
      </div>
    </div>
  </section>

  <section class="mapper" aria-label="Omarchy weather rule tester">
    <h2>Test Omarchy weather → season mapping</h2>
    <div class="controls">
      <label>Icon
        <select id="simIcon">
          <option value="\ue30d">Clear day ()</option>
          <option value="\ue32b">Clear night ()</option>
          <option value="\ue302">Partly cloudy ()</option>
          <option value="\ue33d">Cloudy ()</option>
          <option value="\ue313">Fog / mist ()</option>
          <option value="\ue308">Light rain ()</option>
          <option value="\ue318" selected>Rain ()</option>
          <option value="\ue31d">Thunderstorm ()</option>
          <option value="\ue31a">Snow ()</option>
          <option value="">Unavailable</option>
        </select>
      </label>
      <label>Temp
        <select id="simTemp">
          <option value="-2°C">-2°C</option>
          <option value="8°C">8°C</option>
          <option value="16°C" selected>16°C</option>
          <option value="27°C">27°C</option>
          <option value="">Unknown</option>
        </select>
      </label>
      <label>Wind
        <select id="simWind">
          <option value="6km/h">6 km/h</option>
          <option value="↗25km/h" selected>↗ 25 km/h</option>
          <option value="←34km/h">← 34 km/h</option>
          <option value="">Unknown</option>
        </select>
      </label>
      <label>Month fallback
        <select id="simMonth">
          <option value="0">Jan</option><option value="3">Apr</option><option value="6" selected>Jul</option><option value="9">Oct</option>
        </select>
      </label>
      <button id="simApply" type="button">Apply</button>
    </div>
    <p id="simResult">Pick any icon/temp/wind above to see the resolved theme.</p>
  </section>

  <div id="grid"></div>
</main>
<footer>Click any card or behavior pill to inspect it on stage (★ marks the immediate reaction when weather shifts). Regenerate with <code>node tools/weather_preview.mjs</code>.</footer>
<script>
const Frames = ${script(sources.Frames)};
const Pet = ${script(sources.Pet)};
const Appearance = ${script(sources.Appearance)};
const Weather = ${script(sources.Weather)};
(${ui})(Frames, Pet, Appearance, Weather, ${JSON.stringify(THEMES)}, ${JSON.stringify(theme)});
</script>
</body>
</html>
`

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, html)
console.log(`wrote ${out} (${THEMES.length} themes, ${Math.round(html.length / 1024)} KiB)`)
