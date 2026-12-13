.pragma library

function period(hour) {
  return hour < 6 || hour >= 22 ? "night" : hour < 18 ? "day" : "evening"
}

// Random values are supplied by the widget so the policy is testable.
function weatherNextActivity(time, r, calm, weatherTheme) {
  function restTicks() { return 250 + Math.floor(r * 200) }
  if (time === "evening") {
    if (weatherTheme === "storm") {
      if (r < 0.45) return { pose: "boxSit", ticks: 160 }
      if (r < 0.80) return { pose: "sleep", ticks: 450 }
      if (r < 0.92) return { pose: "rest", ticks: restTicks() }
      return { pose: "knead", ticks: 44 }
    }
    if (weatherTheme === "rain") {
      if (r < 0.45) return { pose: "sleep", ticks: 450 }
      if (r < 0.72) return { pose: "rest", ticks: restTicks() }
      if (r < 0.90) return { pose: "boxSit", ticks: 160 }
      return { pose: "knead", ticks: 44 }
    }
    if (weatherTheme === "snow") {
      if (r < 0.55) return { pose: "sleep", ticks: 450 }
      if (r < 0.78) return { pose: "rest", ticks: restTicks() }
      if (r < 0.92) return { pose: "boxSit", ticks: 160 }
      return { pose: "knead", ticks: 44 }
    }
    if (weatherTheme === "windy") {
      if (r < 0.35) return { pose: "rest", ticks: restTicks() }
      if (r < 0.58) return { pose: "walk", ticks: 65 }
      if (r < 0.76) return { pose: "play", ticks: 27 }
      if (r < 0.90) return { pose: "boxSit", ticks: 160 }
      return { pose: "sleep", ticks: 450 }
    }
    return null
  }
  if (weatherTheme === "storm") {
    if (r < 0.32) return { pose: "rest", ticks: restTicks() }
    if (r < 0.65) return { pose: "boxSit", ticks: 160 }
    if (r < 0.88) return { pose: "sleep", ticks: 340 }
    if (r < 0.95) return { pose: "knead", ticks: 44 }
    return { pose: "groom", ticks: 36 }
  }
  if (weatherTheme === "rain") {
    if (r < 0.34) return { pose: "rest", ticks: restTicks() }
    if (r < 0.62) return { pose: "sleep", ticks: 340 }
    if (r < 0.78) return { pose: "boxSit", ticks: 150 }
    if (r < 0.86) return { pose: "yarn", ticks: 44 }
    if (r < 0.93) return { pose: "groom", ticks: 36 }
    return { pose: "knead", ticks: 44 }
  }
  if (weatherTheme === "snow") {
    if (r < 0.30) return { pose: "rest", ticks: restTicks() }
    if (r < 0.66) return { pose: "sleep", ticks: 360 }
    if (r < 0.82) return { pose: "boxSit", ticks: 150 }
    if (r < 0.90) return { pose: "knead", ticks: 44 }
    if (r < 0.95) return { pose: "walk", ticks: 70 }
    return { pose: calm ? "groom" : "zoomies", ticks: calm ? 36 : 32 }
  }
  if (weatherTheme === "windy") {
    if (r < 0.28) return { pose: "rest", ticks: restTicks() }
    if (r < 0.48) return { pose: "walk", ticks: 80 }
    if (r < 0.68) return { pose: "play", ticks: 27 }
    if (r < 0.80) return { pose: calm ? "walk" : "zoomies", ticks: calm ? 80 : 32 }
    if (r < 0.90) return { pose: "yarn", ticks: 44 }
    if (r < 0.96) return { pose: "boxSit", ticks: 140 }
    return { pose: "sleep", ticks: 280 }
  }
  if (weatherTheme === "autumn") {
    if (r < 0.34) return { pose: "rest", ticks: restTicks() }
    if (r < 0.54) return { pose: "walk", ticks: 80 }
    if (r < 0.68) return { pose: "play", ticks: 27 }
    if (r < 0.82) return { pose: "sleep", ticks: 300 }
    if (r < 0.92) return { pose: "boxSit", ticks: 140 }
    return { pose: "knead", ticks: 44 }
  }
  if (weatherTheme === "spring") {
    if (r < 0.32) return { pose: "rest", ticks: restTicks() }
    if (r < 0.52) return { pose: "butterfly", ticks: 40 }
    if (r < 0.68) return { pose: "walk", ticks: 80 }
    if (r < 0.80) return { pose: "play", ticks: 27 }
    if (r < 0.92) return { pose: "sleep", ticks: 280 }
    return { pose: "groom", ticks: 36 }
  }
  if (weatherTheme === "summer") {
    if (r < 0.36) return { pose: "rest", ticks: restTicks() }
    if (r < 0.66) return { pose: "sleep", ticks: 340 }
    if (r < 0.78) return { pose: "butterfly", ticks: 40 }
    if (r < 0.88) return { pose: "walk", ticks: 70 }
    if (r < 0.95) return { pose: "groom", ticks: 36 }
    return { pose: "boxSit", ticks: 140 }
  }
  if (weatherTheme === "fog") {
    if (r < 0.42) return { pose: "rest", ticks: restTicks() }
    if (r < 0.68) return { pose: "sleep", ticks: 320 }
    if (r < 0.84) return { pose: "boxSit", ticks: 150 }
    if (r < 0.93) return { pose: "groom", ticks: 36 }
    return { pose: "walk", ticks: 65 }
  }
  if (weatherTheme === "starry") {
    if (r < 0.40) return { pose: "rest", ticks: restTicks() }
    if (r < 0.72) return { pose: "sleep", ticks: 340 }
    if (r < 0.88) return { pose: "boxSit", ticks: 150 }
    return { pose: "knead", ticks: 44 }
  }
  return null
}

function nextActivity(hour, ateToday, random, calm, previous, weatherTheme) {
  var time = period(hour)
  var r = Math.max(0, Math.min(0.999, random))
  if (time === "night") return { pose: "sleep", ticks: 500 }
  if (time === "evening" && !ateToday) return { pose: "eat", ticks: 80 }
  var rest = { pose: "rest", ticks: 250 + Math.floor(r * 200) }
  if (previous !== "rest" && previous !== "boxSit" && previous !== "sleep") return rest
  if (weatherTheme && weatherTheme !== "none") {
    var themed = weatherNextActivity(time, r, calm, weatherTheme)
    if (themed) return themed
  }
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

// The app lists are data: config/apps.json ships the defaults and the user's
// ${XDG_CONFIG_HOME:-~/.config}/omarchy/meowarchy/apps.json is merged on top.
// Checked in this order; "none" makes an app do nothing.
var ACTIVITIES = ["none", "movie", "coding", "writing", "gaming", "chat", "reading"]

function plainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function entryList(list) {
  return (Array.isArray(list) ? list : []).filter(function(entry) { return typeof entry === "string" })
    .map(function(entry) { return entry.trim().toLowerCase() })
    .filter(function(entry) { return entry !== "" })
}

// Merge shipped defaults with the user's file. The user's app entries are
// checked first, so they win; browsers, players and sites add up.
function appRules(defaults, user) {
  var sources = [plainObject(user) ? user : {}, plainObject(defaults) ? defaults : {}]
  var apps = []
  sources.forEach(function(source) {
    var lists = plainObject(source.apps) ? source.apps : {}
    ACTIVITIES.forEach(function(activity) {
      var entries = entryList(lists[activity])
      if (entries.length) apps.push([activity, entries])
    })
  })
  var players = Object.create(null)
  sources.slice().reverse().forEach(function(source) {
    var map = plainObject(source.videoPlayers) ? source.videoPlayers : {}
    Object.keys(map).forEach(function(name) {
      var canonical = name.trim().toLowerCase()
      if (canonical) entryList(map[name]).concat([canonical]).forEach(function(id) { players[id] = canonical })
    })
  })
  function joined(key) { return entryList(sources[1][key]).concat(entryList(sources[0][key])) }
  return { apps: apps, browsers: joined("browsers"), videoPlayers: players,
    videoSites: joined("videoSites"), notVideoSites: joined("notVideoSites") }
}

// An entry matches the whole app ID or a whole part of it between . - _ or spaces:
// "zen" matches "app.zen_browser.zen" but not "zenity"; "steam" matches "steam_app_620".
function appMatches(id, entry) {
  for (var at = id.indexOf(entry); at >= 0; at = id.indexOf(entry, at + 1)) {
    var before = at === 0 ? "." : id.charAt(at - 1)
    var after = at + entry.length === id.length ? "." : id.charAt(at + entry.length)
    if (". -_".indexOf(before) >= 0 && ". -_".indexOf(after) >= 0) return true
  }
  return false
}

// Use the app identifier only; window titles can contain private text.
function windowActivity(appClass, rules) {
  var id = typeof appClass === "string" ? appClass.trim().toLowerCase() : ""
  if (!id || !rules) return ""
  for (var i = 0; i < rules.apps.length; i++) {
    if (rules.apps[i][1].some(function(entry) { return appMatches(id, entry) }))
      return rules.apps[i][0] === "none" ? "" : rules.apps[i][0]
  }
  return isBrowser(id, rules) ? "reading" : ""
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
  if (["rest", "walk", "returnWalk", "glance", "yawn", "groom", "boxSit", "knead", "coding", "writing", "movie", "music", "gaming", "reading", "chat"].indexOf(action) >= 0) return "pet"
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
  if (["rest", "walk", "play", "yarn", "butterfly", "boxSit", "knead", "coding", "writing", "movie", "music", "gaming", "reading", "chat", "sleep", "groom"].indexOf(action) < 0) return false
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

// Hovering the lane is an explicit request to play, so the laser also interrupts the
// focused-app poses (she returns to them afterwards); only care, events and night block it.
var LASER_ACTIONS = ["rest", "sleep", "walk", "boxSit", "groom", "knead", "play", "yarn", "butterfly", "music",
  "movie", "coding", "writing", "reading", "gaming", "chat"]
function canLaser(action, time, visible, motionEnabled, pendingVital) {
  return (time === "day" || time === "evening") && visible && motionEnabled && !pendingVital
    && LASER_ACTIONS.includes(action)
}

// App IDs, desktop entries and MPRIS service IDs reduce to one lower-case key.
function appKey(appId) {
  if (typeof appId !== "string") return ""
  return appId.trim().toLowerCase()
    .replace(/^org\.mpris\.mediaplayer2\./, "")
    .replace(/(?:\.desktop|\.instance[0-9_]+)$/, "")
}

// Known video players match by exact ID or alias from the rules' videoPlayers.
function videoPlayer(appId, rules) {
  var id = appKey(appId)
  return rules && Object.prototype.hasOwnProperty.call(rules.videoPlayers, id) ? rules.videoPlayers[id] : ""
}

// Only the host of a player's xesam:url is read; path, query and track title stay private.
// A listed site matches itself and its subdomains.
function videoSite(url, rules) {
  var host = /^https?:\/\/([^\/?#:]+)/i.exec(typeof url === "string" ? url : "")
  if (!host || !rules) return false
  var name = host[1].toLowerCase()
  function listed(sites) {
    return sites.some(function(site) { return name === site || name.slice(-site.length - 1) === "." + site })
  }
  return listed(rules.videoSites) && !listed(rules.notVideoSites)
}

function isBrowser(appId, rules) {
  var id = appKey(appId)
  return !!id && !!rules && rules.browsers.some(function(entry) { return appMatches(id, entry) })
}

// Gecko sends the page URL, so only video sites count. Chromium sends none.
// ponytail: a playing Chromium browser always counts as video, so YouTube Music there gets popcorn too.
function browserVideo(playerIds, url, rules) {
  if (!(playerIds || []).some(function(id) { return isBrowser(id, rules) })) return false
  return typeof url === "string" && url !== "" ? videoSite(url, rules) : true
}

// playingVideoPlayers holds native video players and "browser" for a browser playing video.
function mediaPose(playing, focusedAppId, playingVideoPlayers, time, rules) {
  if (!playing || (time !== "day" && time !== "evening")) return ""
  var focused = videoPlayer(focusedAppId, rules) || (isBrowser(focusedAppId, rules) ? "browser" : "")
  if (focused && (playingVideoPlayers || []).some(function(id) { return (videoPlayer(id, rules) || id) === focused }))
    return "movie"
  return "music"
}

// A still-focused app gets its pose again after three quiet minutes.
function focusRepeat(activity, lastAt, now) {
  return !!activity && activity !== "movie" && (lastAt < 0 || now - lastAt >= 180000)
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

var laserSwatReach = 11
var laserPounceRange = 26

function laserStep(catCenterX, laserX, currentFacingLeft, laserStillTicks) {
  var dx = laserX - catCenterX
  var dist = Math.abs(dx)
  var facingLeft = dist > 3 ? (dx < 0) : !!currentFacingLeft
  if (dist > laserPounceRange) {
    return { pose: "laserChase", speed: 3.4, facingLeft: facingLeft }
  }
  if (dist > laserSwatReach) {
    if (laserStillTicks >= 4) {
      return { pose: "laserPounce", speed: 2.6, facingLeft: facingLeft }
    }
    return { pose: "laserStalk", speed: 1.1, facingLeft: facingLeft }
  }
  return { pose: "laserSwat", speed: 0, facingLeft: facingLeft }
}

// After a catch she only checks under her paw if the dot really went somewhere:
// out of swatting reach, or behind her back.
function laserGone(catCenterX, laserX, facingLeft) {
  var dx = laserX - catCenterX
  return Math.abs(dx) > laserSwatReach || (facingLeft ? dx > 3 : dx < -3)
}

// Speed is the distance covered in one tick toward the target.
function laserOutcome(center, target, speed) {
  var reach = Math.min(laserPounceRange, laserSwatReach + Math.max(0, speed))
  return Math.abs(target - center) <= reach ? "laserCatch" : "laserMiss"
}

function workspaceDirection(previous, current) {
  return previous > 0 && current > 0 && previous !== current ? (current > previous ? 1 : -1) : 0
}

function napNext(random) { return random < 0.5 ? "sleep" : "wake" }

function canWakeFromIdle(action, time, visible, motionEnabled, pendingVital) {
  return time !== "night" && visible && motionEnabled && !pendingVital
    && ["sleep", "rest", "boxSit"].includes(action)
}

function idleGreeting(elapsedMs) {
  return elapsedMs >= 5 * 60 * 1000 ? "returnWake" : "idleBlink"
}

function weatherReaction(previousTheme, nextTheme, action, timePeriod, visible, motionEnabled, pendingVital) {
  if (!visible || !motionEnabled || pendingVital || timePeriod === "night") return ""
  if (!nextTheme || nextTheme === "none" || nextTheme === previousTheme) return ""
  if (action !== "rest" && action !== "walk" && action !== "boxSit") return ""
  if (nextTheme === "storm") return action === "boxSit" ? "" : "boxSit"
  if (nextTheme === "rain") return action === "walk" ? "boxSit" : ""
  if (nextTheme === "windy") return "play"
  if (nextTheme === "spring") return "butterfly"
  if (nextTheme === "snow") return action === "walk" ? "sleep" : ""
  return ""
}

if (typeof module !== "undefined") module.exports = {
  period: period, nextActivity: nextActivity, windowActivity: windowActivity,
  appRules: appRules, appMatches: appMatches,
  batteryGate: batteryGate, playStage: playStage, playPetStage: playPetStage,
  walkFrame: walkFrame, periodEvent: periodEvent, clickReaction: clickReaction,
  recoveryEdge: recoveryEdge, canStartEvent: canStartEvent,
  canMeow: canMeow, canAmbient: canAmbient, canRatChase: canRatChase,
  canLaser: canLaser, laserMoved: laserMoved, laserDotCenter: laserDotCenter, laserStep: laserStep,
  laserOutcome: laserOutcome, laserGone: laserGone, videoPlayer: videoPlayer, mediaPose: mediaPose,
  videoSite: videoSite, isBrowser: isBrowser, browserVideo: browserVideo,
  focusRepeat: focusRepeat, tickStride: tickStride,
  workspaceDirection: workspaceDirection,
  napNext: napNext, canWakeFromIdle: canWakeFromIdle, idleGreeting: idleGreeting,
  weatherReaction: weatherReaction
}
