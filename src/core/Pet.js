.pragma library

function period(hour) {
  return hour < 6 || hour >= 22 ? "night" : hour < 18 ? "day" : "evening"
}

// Random values are supplied by the widget so the policy is testable.
function nextActivity(hour, ateToday, random, calm, previous) {
  var time = period(hour)
  var r = Math.max(0, Math.min(0.999, random))
  if (time === "night") return { pose: "sleep", ticks: 500 }
  if (time === "evening" && !ateToday) return { pose: "eat", ticks: 80 }
  var rest = { pose: "rest", ticks: 250 + Math.floor(r * 200) }
  if (previous !== "rest" && previous !== "boxSit" && previous !== "sleep") return rest
  if (time === "evening") {
    if (r < 0.4) return { pose: "sleep", ticks: 450 }
    if (r < 0.75) return rest
    if (r < 0.88) return { pose: "boxSit", ticks: 160 }
    if (r < 0.96) return { pose: "knead", ticks: 44 }
    return { pose: "walk", ticks: 65 }
  }
  if (r < 0.40) return rest
  if (r < 0.65) return { pose: "sleep", ticks: 320 }
  if (r < 0.75) return { pose: "walk", ticks: 80 }
  if (r < 0.82) return { pose: "boxSit", ticks: 140 }
  if (r < 0.87) return { pose: "yarn", ticks: 44 }
  if (r < 0.91) return { pose: "butterfly", ticks: 40 }
  if (r < 0.95) return { pose: "play", ticks: 27 }
  if (r < 0.975) return { pose: calm ? "groom" : "zoomies", ticks: calm ? 36 : 32 }
  return { pose: "knead", ticks: 44 }
}

// Use the app identifier only; window titles can contain private text.
function windowActivity(appClass) {
  var hay = (appClass || "").toLowerCase()
  if (!hay.trim()) return ""
  // Specific web/app media & AI contexts take priority over generic browser match
  if (/(youtube|netflix|prime video|twitch|vlc|mpv|celluloid|haruna|totem|showtime|plex|jellyfin|disney\+|stremio|freetube|cinema|movie|anime)/.test(hay)) {
    return "movie"
  }
  if (/(vscode|code-oss|\bcode\b|cursor|neovim|nvim|\bvim\b|\bzed\b|jetbrains|pycharm|intellij|webstorm|alacritty|kitty|ghostty|wezterm|\bfoot\b|tmux|claude|gemini|chatgpt|copilot|antigravity|opencode|aider|terminal|github)/.test(hay)) {
    return "coding"
  }
  if (/(steam|lutris|heroic|minecraft|retroarch|gamescope|\bcs2\b|valorant|dota|elden ring|hollow knight|balatro|stardew|cyberpunk|\bwine\b|proton)/.test(hay)) {
    return "gaming"
  }
  if (/(discord|slack|telegram|whatsapp|signal|thunderbird|gmail|protonmail|element|teams|messages)/.test(hay)) {
    return "chat"
  }
  if (/(firefox|chromium|chrome|brave|zen-browser|\bzen\b|vivaldi|obsidian|notion|zathura|okular|evince|calibre|\.pdf|wikipedia|reddit|hacker news)/.test(hay)) {
    return "reading"
  }
  return ""
}

function batteryGate(armed, present, percent, discharging, charging) {
  if (!present || !isFinite(percent)) return { armed: armed, panic: false }
  if (charging || percent >= 25) armed = true
  if (armed && discharging && percent <= 20) return { armed: false, panic: true }
  return { armed: armed, panic: false }
}

function playStage(tick) {
  return tick < 10 ? "stalk" : tick < 15 ? "pounce" : "land"
}

function playPetStage(tick) {
  return tick < 8 ? "petBow" : tick < 15 ? "petWiggle" : tick < 20 ? "petPounce" : "petLand"
}

function walkFrame(tick) {
  return [2, 1, 0, 1][Math.floor(tick / 5) % 4]
}

function periodEvent(previous, current, hour) {
  if (previous === "night" && current === "day" && hour >= 6 && hour < 10) return "wake"
  if (previous && previous !== "night" && current === "night") return "tuck"
  return ""
}

function clickReaction(action, motionEnabled, cooldown) {
  if (!motionEnabled || cooldown > 0) return ""
  if (action === "sleep") return "sleepPet"
  if (["play", "yarn", "butterfly", "zoomies"].indexOf(action) >= 0) return "playPet"
  if (["rest", "walk", "returnWalk", "glance", "yawn", "groom", "boxSit", "knead", "coding", "movie", "music", "gaming", "reading", "chat"].indexOf(action) >= 0) return "pet"
  return ""
}

function recoveryEdge(scarred, wasCharging, charging) {
  return !!scarred && !wasCharging && !!charging
}

function canStartEvent(action) {
  return action !== "eat" && action !== "treat" && action !== "panic" && action !== "ratChase" && action !== "recover"
    && action !== "wake" && action !== "tuck"
}

function canMeow(action, visible, motionEnabled, dnd, pendingVital, lastAt, now) {
  if (!visible || !motionEnabled || dnd !== false || pendingVital) return false
  if (["rest", "walk", "play", "yarn", "butterfly", "boxSit", "knead", "coding", "movie", "music", "gaming", "reading", "chat", "sleep", "groom"].indexOf(action) < 0) return false
  return lastAt < 0 || (now >= lastAt && now - lastAt >= 30000)
}

function canAmbient(action, visible, motionEnabled, pendingVital, lastAt, now, time) {
  if (!visible || !motionEnabled || pendingVital || time === "night") return false
  if (action !== "rest" && action !== "boxSit") return false
  return lastAt < 0 || now - lastAt >= 60000
}

function canRatChase(action, visible, motionEnabled) {
  if (!visible || !motionEnabled) return false
  return action !== "eat"
}

function canLaser(action, time, visible, motionEnabled, pendingVital) {
  return (time === "day" || time === "evening") && visible && motionEnabled && !pendingVital
    && ["rest", "sleep", "walk", "boxSit", "groom", "knead", "play", "yarn", "butterfly", "music"].includes(action)
}

function musicMode(action, playing, time) {
  var listening = playing && (time === "day" || time === "evening")
  if (action === "music") return listening ? "keep" : "stop"
  return listening && (action === "rest" || action === "boxSit") ? "start" : ""
}

// Express quiet-state intervals in 120 ms ticks; moving poses still use one.
function tickStride(action) {
  if (action === "sleep") return 20
  if (action === "rest" || action === "boxSit") return 12
  return action === "music" ? 7 : 1
}

function laserMoved(previous, current) {
  var dx = current.x - previous.x
  var dy = current.y - previous.y
  return dx * dx + dy * dy >= 9
}

function laserDotCenter(x, laneWidth, diameter) {
  var radius = Math.min(laneWidth, diameter) / 2
  return Math.max(radius, Math.min(laneWidth - radius, x))
}

function laserStep(catCenterX, laserX, currentFacingLeft, laserStillTicks) {
  var dx = laserX - catCenterX
  var dist = Math.abs(dx)
  var facingLeft = dist > 3 ? (dx < 0) : !!currentFacingLeft
  if (dist > 26) {
    return { pose: "laserChase", speed: 3.4, facingLeft: facingLeft }
  }
  if (dist > 11) {
    if (laserStillTicks >= 4) {
      return { pose: "laserPounce", speed: 2.6, facingLeft: facingLeft }
    }
    return { pose: "laserStalk", speed: 1.1, facingLeft: facingLeft }
  }
  return { pose: "laserSwat", speed: 0, facingLeft: facingLeft }
}

function workspaceDirection(previous, current) {
  return previous > 0 && current > 0 && previous !== current ? (current > previous ? 1 : -1) : 0
}

function napNext(random) { return random < 0.5 ? "sleep" : "wake" }

function canWakeFromIdle(action, time, visible, motionEnabled, pendingVital) {
  return time !== "night" && visible && motionEnabled && !pendingVital
    && ["sleep", "rest", "boxSit"].includes(action)
}

if (typeof module !== "undefined") module.exports = {
  period: period, nextActivity: nextActivity, windowActivity: windowActivity,
  batteryGate: batteryGate, playStage: playStage, playPetStage: playPetStage,
  walkFrame: walkFrame, periodEvent: periodEvent, clickReaction: clickReaction,
  recoveryEdge: recoveryEdge, canStartEvent: canStartEvent,
  canMeow: canMeow, canAmbient: canAmbient, canRatChase: canRatChase,
  canLaser: canLaser, laserMoved: laserMoved, laserDotCenter: laserDotCenter, laserStep: laserStep,
  musicMode: musicMode, tickStride: tickStride,
  workspaceDirection: workspaceDirection,
  napNext: napNext, canWakeFromIdle: canWakeFromIdle
}
