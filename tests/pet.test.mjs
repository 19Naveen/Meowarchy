import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../src/core/Pet.js", import.meta.url), "utf8").replace(/^\.pragma library\s*/, "")
const context = { module: { exports: {} } }
vm.runInNewContext(source, context)
const { period, nextActivity, windowActivity, batteryGate, playStage, walkFrame, periodEvent,
  clickReaction, recoveryEdge, canStartEvent, canMeow, canAmbient,
  canRatChase, canLaser, laserMoved, laserDotCenter, laserStep, tickStride,
  workspaceDirection, napNext, playPetStage, canWakeFromIdle,
  videoPlayer, mediaPose, idleGreeting, laserOutcome, videoSite, focusRepeat,
  isBrowser, browserVideo, appRules, appMatches, laserGone, weatherReaction } = context.module.exports
// The shipped app lists, as the widget sees them with no user file.
const defaults = JSON.parse(readFileSync(new URL("../config/apps.json", import.meta.url), "utf8"))
const rules = appRules(defaults, {})

test("the routine rests after active poses and keeps dinner and nighttime sleep", () => {
  assert.equal(period(5), "night")
  assert.equal(period(6), "day")
  assert.equal(period(17), "day")
  assert.equal(period(18), "evening")
  assert.equal(period(21), "evening")
  assert.equal(period(22), "night")
  for (const r of [0, 0.5, 0.99]) assert.equal(nextActivity(2, false, r).pose, "sleep")
  for (const previous of [undefined, "play", "zoomies", "careEat", "groom"]) {
    const next = nextActivity(12, false, 0.97, false, previous)
    assert.equal(next.pose, "rest")
    assert.ok(next.ticks >= 250)
  }
  assert.equal(nextActivity(12, false, 0.3, false, "rest").pose, "rest")
  assert.equal(nextActivity(12, false, 0.6, false, "rest").pose, "sleep")
  assert.equal(nextActivity(12, false, 0.7, false, "rest").pose, "walk")
  assert.equal(nextActivity(12, false, 0.79, false, "rest").pose, "boxSit")
  assert.equal(nextActivity(12, false, 0.85, false, "rest").pose, "yarn")
  assert.equal(nextActivity(12, false, 0.90, false, "rest").pose, "butterfly")
  assert.equal(nextActivity(12, false, 0.94, false, "rest").pose, "play")
  assert.equal(nextActivity(12, false, 0.96, false, "rest").pose, "zoomies")
  assert.equal(nextActivity(12, false, 0.96, true, "rest").pose, "groom")
  assert.equal(nextActivity(12, false, 0.98, false, "rest").pose, "knead")
  assert.equal(nextActivity(18, false, 0.9).pose, "eat")
  assert.equal(nextActivity(21, true, 0.1, false, "rest").pose, "sleep")
  assert.equal(nextActivity(21, true, 0.6, false, "rest").pose, "rest")
  assert.equal(nextActivity(21, true, 0.8, false, "rest").pose, "boxSit")
  assert.equal(nextActivity(21, true, 0.93, false, "rest").pose, "knead")
  assert.equal(nextActivity(21, true, 0.98, false, "rest").pose, "walk")
})

test("battery panic is one shot, gated by discharge, and rearmed with hysteresis", () => {
  let state = batteryGate(true, false, NaN, true, false)
  assert.equal(state.panic, false)
  state = batteryGate(true, true, 20, false, false)
  assert.equal(state.panic, false)
  state = batteryGate(state.armed, true, 20, true, false)
  assert.equal(state.panic, true)
  state = batteryGate(state.armed, true, 19, true, false)
  assert.equal(state.panic, false)
  state = batteryGate(state.armed, true, 24, true, false)
  assert.equal(state.armed, false)
  state = batteryGate(state.armed, true, 25, true, false)
  assert.equal(state.armed, true)
  assert.equal(batteryGate(state.armed, true, 20, true, false).panic, true)
  assert.equal(batteryGate(false, true, 10, false, true).armed, true)
})

test("play proceeds from a crouch through a short pounce to recovery", () => {
  assert.equal(playStage(0), "stalk")
  assert.equal(playStage(9), "stalk")
  assert.equal(playStage(10), "pounce")
  assert.equal(playStage(14), "pounce")
  assert.equal(playStage(15), "land")
})

test("walking keeps each grounded step long enough to read", () => {
  assert.equal(walkFrame(0), 2)
  assert.equal(walkFrame(4), 2)
  assert.equal(walkFrame(5), 1)
  assert.equal(walkFrame(10), 0)
  assert.equal(walkFrame(15), 1)
  assert.equal(walkFrame(20), 2)
})

test("period events occur only on actual night edges, not late startup", () => {
  assert.equal(periodEvent("", "day", 6), "")
  assert.equal(periodEvent("night", "day", 6), "wake")
  assert.equal(periodEvent("night", "day", 9), "wake")
  assert.equal(periodEvent("night", "day", 10), "")
  assert.equal(periodEvent("night", "night", 5), "")
  assert.equal(periodEvent("day", "evening", 18), "")
  assert.equal(periodEvent("evening", "night", 22), "tuck")
  assert.equal(periodEvent("day", "night", 22), "tuck")
})

test("clicks respect meals, priority, sleep, new activities, repeat and reduced motion", () => {
  assert.equal(clickReaction("sleep", true), "sleepPet")
  assert.equal(clickReaction("walk", true), "pet")
  assert.equal(clickReaction("boxSit", true), "pet")
  assert.equal(clickReaction("knead", true), "pet")
  assert.equal(clickReaction("play", true), "playPet")
  assert.equal(clickReaction("yarn", true), "playPet")
  assert.equal(clickReaction("butterfly", true), "playPet")
  assert.equal(clickReaction("groom", true), "pet")
  assert.equal(clickReaction("zoomies", true), "playPet")
  for (const action of ["eat", "treat", "panic", "ratChase", "pet", "sleepPet", "wake", "tuck", "recover"])
    assert.equal(clickReaction(action, true), "")
  assert.equal(clickReaction("walk", false), "")
  assert.equal(clickReaction("walk", true, 1), "")
  assert.equal(clickReaction("walk", true, 0), "pet")
  for (const action of ["eat", "panic", "ratChase", "wake", "tuck", "recover"])
    assert.equal(canStartEvent(action), false)
  assert.equal(canStartEvent("sleep"), true)
})

test("recovery happens only on a charging edge after a scare", () => {
  assert.equal(recoveryEdge(true, false, true), true)
  assert.equal(recoveryEdge(true, true, true), false)
  assert.equal(recoveryEdge(false, false, true), false)
  assert.equal(recoveryEdge(true, false, false), false)
})

test("meow gate drops bursts, DND, hidden and protected events", () => {
  assert.equal(canMeow("sleep", true, true, false, false, -1, 1000), true)
  assert.equal(canMeow("boxSit", true, true, false, false, -1, 1000), true)
  assert.equal(canMeow("knead", true, true, false, false, -1, 1000), true)
  assert.equal(canMeow("walk", true, true, false, false, 1000, 30999), false)
  assert.equal(canMeow("walk", true, true, false, false, 1000, 31000), true)
  assert.equal(canMeow("walk", true, true, true, false, -1, 1000), false)
  assert.equal(canMeow("walk", true, true, undefined, false, -1, 1000), false)
  assert.equal(canMeow("walk", false, true, false, false, -1, 1000), false)
  assert.equal(canMeow("walk", true, false, false, false, -1, 1000), false)
  assert.equal(canMeow("walk", true, true, false, true, -1, 1000), false)
  for (const action of ["eat", "panic", "ratChase", "wake", "tuck", "recover", "pet", "sleepPet", "meow", "sleepMeow"])
    assert.equal(canMeow(action, true, true, false, false, -1, 1000), false)
})

test("ambient events share a cooldown and cannot interrupt another activity", () => {
  assert.equal(workspaceDirection(1, 2), 1)
  assert.equal(workspaceDirection(4, 2), -1)
  assert.equal(workspaceDirection(0, 2), 0)
  assert.equal(workspaceDirection(2, 2), 0)
  assert.equal(canAmbient("rest", true, true, false, -1, 1000, "day"), true)
  assert.equal(canAmbient("boxSit", true, true, false, -1, 1000, "evening"), true)
  for (const action of ["walk", "butterfly", "sleep", "eat", "coding", "music", "careEat"])
    assert.equal(canAmbient(action, true, true, false, -1, 1000, "day"), false)
  assert.equal(canAmbient("rest", true, true, false, -1, 1000, "night"), false)
  assert.equal(canAmbient("rest", true, true, true, -1, 1000, "day"), false)
  assert.equal(canAmbient("rest", true, false, false, -1, 1000, "day"), false)
  assert.equal(canAmbient("rest", true, true, false, 1000, 60999, "day"), false)
  assert.equal(canAmbient("rest", true, true, false, 1000, 61000, "day"), true)
  assert.equal(napNext(0.1), "sleep")
  assert.equal(napNext(0.9), "wake")
  assert.equal(canWakeFromIdle("sleep", "day", true, true, false), true)
  assert.equal(canWakeFromIdle("boxSit", "day", true, true, false), true)
  assert.equal(canWakeFromIdle("sleep", "night", true, true, false), false)
  assert.equal(canWakeFromIdle("eat", "day", true, true, false), false)
  assert.equal(canWakeFromIdle("sleep", "day", true, false, false), false)
  assert.equal(canWakeFromIdle("sleep", "day", true, true, true), false)
})

test("crash rat chase respects visibility, reduced motion and meals", () => {
  assert.equal(canRatChase("walk", true, true), true)
  assert.equal(canRatChase("sleep", true, true), true)
  assert.equal(canRatChase("eat", true, true), false)
  assert.equal(canRatChase("walk", false, true), false)
  assert.equal(canRatChase("walk", true, false), false)
})

test("idle greetings use total time away, including the first minute", () => {
  assert.equal(idleGreeting(60000), "idleBlink")
  assert.equal(idleGreeting(299999), "idleBlink")
  assert.equal(idleGreeting(300000), "returnWake")
  assert.equal(idleGreeting(900000), "returnWake")
})

test("dynamic laser pointer chases, stalks, pounces and swats without jitter", () => {
  assert.equal(canLaser("walk", "day", true, true), true)
  assert.equal(canLaser("boxSit", "evening", true, true), true)
  assert.equal(canLaser("eat", "day", true, true), false)
  assert.equal(canLaser("ratChase", "day", true, true), false)
  assert.equal(canLaser("walk", "day", false, true), false)
  assert.equal(canLaser("walk", "day", true, false), false)
  assert.equal(canLaser("walk", "day", true, true, true), false)
  assert.equal(canLaser("sleep", "day", true, true), true)
  assert.equal(canLaser("sleep", "evening", true, true), true)
  assert.equal(canLaser("sleep", "night", true, true), false)
  // Work and media poses repeat while their app stays focused, so they must not lock the laser out.
  for (const action of ["rest", "walk", "boxSit", "knead", "music", "movie", "coding", "writing", "reading", "gaming", "chat"])
    assert.equal(canLaser(action, "evening", true, true), true)
  for (const action of ["careEat", "careTripFood", "sleepPet", "tuck", "treat"])
    assert.equal(canLaser(action, "evening", true, true), false)
  // After a catch she only looks for the dot if it really went away.
  assert.equal(laserGone(100, 104, false), false, "still under her paw")
  assert.equal(laserGone(100, 100, true), false)
  assert.equal(laserGone(100, 130, false), true, "far in front")
  assert.equal(laserGone(100, 92, false), true, "behind her back while facing right")
  assert.equal(laserGone(100, 108, true), true, "behind her back while facing left")
  assert.equal(laserGone(100, 92, true), false, "in front while facing left")

  let step = laserStep(20, 80, true, 0)
  assert.equal(step.pose, "laserChase")
  assert.equal(step.facingLeft, false)
  assert.ok(step.speed > 2)

  step = laserStep(60, 42, false, 1)
  assert.equal(step.pose, "laserStalk")
  assert.equal(step.facingLeft, true)
  assert.ok(step.speed > 0 && step.speed < 2)

  step = laserStep(60, 42, false, 4)
  assert.equal(step.pose, "laserPounce")
  assert.equal(step.facingLeft, true)

  step = laserStep(50, 52, true, 2)
  assert.equal(step.pose, "laserSwat")
  assert.equal(step.speed, 0)
  assert.equal(step.facingLeft, true)
})

test("laser dot stays inside narrow lanes and motion re-arms in either axis", () => {
  assert.equal(laserDotCenter(0, 100, 12), 6)
  assert.equal(laserDotCenter(100, 100, 12), 94)
  assert.equal(laserDotCenter(50, 5, 12), 2.5)
  assert.equal(laserMoved({x: 4, y: 7}, {x: 6, y: 8}), false)
  assert.equal(laserMoved({x: 4, y: 7}, {x: 4, y: 10}), true)
})

test("a swat or one pounce step catches only within reach", () => {
  assert.equal(laserOutcome(20, 31, 0), "laserCatch")
  assert.equal(laserOutcome(20, 8, 0), "laserMiss")
  assert.equal(laserOutcome(20, 8, 2.6), "laserCatch")
  assert.equal(laserOutcome(20, 34, 2.6), "laserMiss")
  assert.equal(laserOutcome(20, 47, 20), "laserMiss")
})

test("video players normalize exact desktop and MPRIS IDs", () => {
  for (const [id, desktop] of [
    ["mpv", "io.mpv.Mpv"],
    ["vlc", "org.videolan.VLC"],
    ["celluloid", "io.github.celluloid_player.Celluloid"],
    ["haruna", "org.kde.haruna"],
    ["totem", "org.gnome.Totem"],
    ["showtime", "org.gnome.Showtime"],
    ["freetube", "io.freetubeapp.FreeTube"],
    ["stremio", "com.stremio.Stremio"]
  ]) {
    assert.equal(videoPlayer(id, rules), id)
    assert.equal(videoPlayer(` ${desktop}.desktop `, rules), id)
    assert.equal(videoPlayer(`org.mpris.MediaPlayer2.${id}`, rules), id)
  }
  assert.equal(videoPlayer("org.mpris.MediaPlayer2.vlc.instance1234", rules), "vlc")
  for (const id of ["Brave-browser", "chromium", "chrome-youtube", "mpv-wrapper", "constructor", "__proto__", null])
    assert.equal(videoPlayer(id, rules), "")
})

test("popcorn requires matching focused video playback while other playback stays generic", () => {
  const vlc = ["org.mpris.MediaPlayer2.vlc.instance42"]
  assert.equal(mediaPose(true, "org.videolan.VLC.desktop", vlc, "day", rules), "movie")
  assert.equal(mediaPose(true, "io.mpv.Mpv", ["vlc", "mpv"], "evening", rules), "movie")
  assert.equal(mediaPose(true, "mpv", vlc, "day", rules), "music")
  assert.equal(mediaPose(true, "vlc", [], "day", rules), "music")
  assert.equal(mediaPose(true, "Brave-browser", ["org.mpris.MediaPlayer2.chromium.instance42"], "day", rules), "music")
  assert.equal(mediaPose(true, "Brave-browser", vlc, "day", rules), "music")
  assert.equal(mediaPose(true, "vlc", vlc, "night", rules), "")
  assert.equal(mediaPose(false, "vlc", vlc, "day", rules), "")
})

test("a focused browser playing video gets popcorn: Gecko by host, Chromium by playback", () => {
  for (const url of ["https://www.youtube.com/watch?v=x", "https://youtu.be/x", "https://www.netflix.com/watch/1", "https://m.twitch.tv/x"])
    assert.equal(videoSite(url, rules), true, url)
  for (const url of ["https://music.youtube.com/watch?v=x", "https://open.spotify.com/x", "https://notyoutube.com/x",
    "https://evil.com/?u=https://youtube.com", "file:///home/x.mp4", "", undefined])
    assert.equal(videoSite(url, rules), false, String(url))
  for (const app of ["firefox", "org.mozilla.firefox", "zen", "app.zen_browser.zen", "librewolf", "floorp",
    "chromium", "google-chrome", "Brave-browser", "vivaldi-stable", "microsoft-edge", "chrome-www.youtube.com__-Default"])
    assert.equal(isBrowser(app, rules), true, app)
  for (const app of ["kitty", "zenity", "spotify", "mpv", "", null])
    assert.equal(isBrowser(app, rules), false, String(app))
  // Gecko reports the URL, so the host decides; Chromium reports none, so playback counts.
  const gecko = ["firefox", "org.mpris.MediaPlayer2.firefox.instance_1_54", "Mozilla firefox"]
  assert.equal(browserVideo(gecko, "https://www.youtube.com/watch?v=x", rules), true)
  assert.equal(browserVideo(gecko, "https://music.youtube.com/watch?v=x", rules), false)
  assert.equal(browserVideo(["chromium", "org.mpris.MediaPlayer2.chromium.instance42", "Chromium"], undefined, rules), true)
  assert.equal(browserVideo(["spotify", "org.mpris.MediaPlayer2.spotify", "Spotify"], "https://www.youtube.com/x", rules), false)
  assert.equal(browserVideo(["spotify", "org.mpris.MediaPlayer2.spotify", "Spotify"], undefined, rules), false)
  assert.equal(mediaPose(true, "firefox", ["browser"], "day", rules), "movie")
  assert.equal(mediaPose(true, "zen", ["browser"], "evening", rules), "movie")
  assert.equal(mediaPose(true, "Brave-browser", ["browser"], "day", rules), "movie")
  assert.equal(mediaPose(true, "kitty", ["browser"], "day", rules), "music")
  assert.equal(mediaPose(true, "mpv", ["browser"], "day", rules), "music")
})

test("the user's apps.json wins over the defaults and adds players, browsers and sites", () => {
  const mine = appRules(defaults, {
    apps: { reading: ["obsidian"], none: ["kitty"], gaming: ["my-emulator"] },
    browsers: ["ladybird"],
    videoPlayers: { mpv: ["mpv-wrapper"], "__proto__": ["sneaky"] },
    videoSites: ["example.tv"],
    notVideoSites: ["clips.example.tv"]
  })
  assert.equal(windowActivity("obsidian", mine), "reading")
  assert.equal(windowActivity("kitty", mine), "")
  assert.equal(windowActivity("com.example.my-emulator", mine), "gaming")
  assert.equal(windowActivity("alacritty", mine), "coding")
  assert.equal(windowActivity("ladybird", mine), "reading")
  assert.equal(videoPlayer("mpv-wrapper", mine), "mpv")
  assert.equal(videoPlayer("constructor", mine), "")
  assert.equal(Object.getPrototypeOf(mine.videoPlayers), null)
  assert.equal(videoSite("https://www.example.tv/x", mine), true)
  assert.equal(videoSite("https://clips.example.tv/x", mine), false)
  assert.equal(videoSite("https://www.youtube.com/x", mine), true)
  assert.equal(browserVideo(["zen"], "https://example.tv/x", mine), true)
})

test("broken or missing config falls back to the defaults, and nothing at all means no reactions", () => {
  for (const user of [null, undefined, [], "kitty", 5, { apps: [], browsers: "zen", videoPlayers: [], videoSites: {} },
    { apps: { coding: [null, 5, "", "  "] } }])
    assert.deepEqual(appRules(defaults, user), rules, JSON.stringify(user))
  assert.equal(windowActivity("kitty", appRules(null, null)), "")
  assert.equal(windowActivity("kitty", undefined), "")
  assert.equal(mediaPose(true, "firefox", ["browser"], "day", undefined), "music")
})

test("app entries match whole parts of an app ID only", () => {
  assert.equal(appMatches("app.zen_browser.zen", "zen"), true)
  assert.equal(appMatches("zenity", "zen"), false)
  assert.equal(appMatches("steam_app_620", "steam"), true)
  assert.equal(appMatches("vscode", "code"), false)
  assert.equal(appMatches("code-url-handler", "code"), true)
  assert.equal(appMatches("github desktop", "github desktop"), true)
  assert.equal(appMatches("chrome-docs.google.com__-default", "docs.google.com"), true)
  assert.equal(appMatches("codex", "code"), false)
})

test("a still-focused app repeats its pose after three quiet minutes", () => {
  assert.equal(focusRepeat("coding", -1, 0), true)
  assert.equal(focusRepeat("coding", 1000, 1000 + 179999), false)
  assert.equal(focusRepeat("coding", 1000, 1000 + 180000), true)
  assert.equal(focusRepeat("reading", 0, 180000), true)
  assert.equal(focusRepeat("movie", -1, 0), false)
  assert.equal(focusRepeat("", -1, 0), false)
})

test("quiet poses trigger far less frequently than active motions", () => {
  assert.equal(tickStride("sleep"), 20)
  assert.equal(tickStride("rest"), 12)
  assert.equal(tickStride("boxSit"), 12)
  assert.equal(tickStride("music"), 7)
  for (const action of ["walk", "careTripFood", "careEat", "playPet"])
    assert.equal(tickStride(action), 1)
})

test("focused app classifier uses the app ID only, from the shipped lists", () => {
  const by = (app) => windowActivity(app, rules)
  assert.equal(by("code-oss"), "coding")
  assert.equal(by("ghostty"), "coding")
  for (const app of ["firefox", "brave-browser", "Brave-browser", "zen", "app.zen_browser.zen"])
    assert.equal(by(app), "reading", app)
  for (const app of ["mpv", "org.videolan.VLC", "io.github.celluloid_player.Celluloid", "org.kde.haruna",
    "org.gnome.Showtime", "chrome-www.youtube.com__-Default"])
    assert.equal(by(app), "movie", app)
  assert.equal(by("steam"), "gaming")
  assert.equal(by("steam_app_620"), "gaming")
  assert.equal(by("gamescope"), "gaming")
  assert.equal(by("discord"), "chat")
  assert.equal(by("chrome-mail.google.com__-Default"), "chat")
  assert.equal(by("proton-mail"), "chat")
  // Editors, IDEs, AI coding apps and terminals.
  for (const app of ["Code", "code-url-handler", "com.visualstudio.code", "VSCodium", "com.vscodium.codium", "Cursor",
    "Antigravity", "Windsurf", "dev.zed.Zed", "Kiro", "Trae", "nvim", "gvim", "neovide", "Emacs", "sublime_text",
    "org.kde.kate", "jetbrains-idea", "jetbrains-pycharm", "Claude", "ChatGPT", "chrome-claude.ai__-Default",
    "kitty", "Alacritty", "com.mitchellh.ghostty", "org.wezfurlong.wezterm", "foot", "dev.warp.Warp",
    "org.kde.konsole", "org.gnome.Ptyxis", "GitHub Desktop", "DBeaver", "org.omarchy.agent", "org.omarchy.claude"])
    assert.equal(by(app), "coding", app)
  // Office suites, writing and note apps, design and video tools.
  for (const app of ["libreoffice-writer", "libreoffice-calc", "soffice", "ONLYOFFICE", "typora", "obsidian", "Notion",
    "logseq", "Joplin", "com.github.xournalpp.xournalpp", "gimp", "Pinta", "com.github.PintaProject.Pinta", "org.inkscape.Inkscape", "krita", "blender",
    "chrome-www.figma.com__-Default", "com.obsproject.Studio"])
    assert.equal(by(app), "writing", app)
  for (const app of ["Zotero", "com.github.johnfactotum.Foliate", "anki", "org.pwmt.zathura", "librewolf", "microsoft-edge"])
    assert.equal(by(app), "reading", app)
  for (const app of ["zenity", "spotify", "Spotify", "pavucontrol", "org.gnome.Nautilus", "thunar", "", "  ", null])
    assert.equal(by(app), "", String(app))
})

test("playful clicks bow, wiggle, pounce and land", () => {
  assert.equal(playPetStage(0), "petBow")
  assert.equal(playPetStage(8), "petWiggle")
  assert.equal(playPetStage(15), "petPounce")
  assert.equal(playPetStage(20), "petLand")
})

test("every pet pose has drawable unified body, face and prop frames", () => {
  const framesSource = readFileSync(new URL("../src/core/CatFrames.js", import.meta.url), "utf8").replace(/^\.pragma library\s*/, "")
  const frames = {}
  vm.runInNewContext(framesSource, frames)
  const poses = [
    "rest", "walk", "sleep", "eat", "stalk", "pounce", "land", "panic", "wake", "tuck",
    "pet", "sleepPet", "recover", "meow", "sleepMeow", "groom", "returnWake",
    "returnWalk", "glance", "music", "yawn", "petBow", "petWiggle", "petPounce",
    "petLand", "yarn", "ratChase", "laserChase", "laserStalk", "laserPounce",
    "laserSwat", "laserLost", "boxSit", "butterfly", "knead", "zoomies", "coding", "writing", "movie", "gaming", "reading", "chat",
    "careEat", "careLeave", "careReturn", "cameraShy", "privacy", "napTwitch", "groomPause", "refillAlert",
    "sniffBowl", "idleBlink", "mediaOff", "laserCatch", "laserMiss", "hungryMeow", "scamper", "themeShake"
  ]
  for (const pose of poses) {
    for (let frame = 0; frame < 8; frame++) {
      assert.ok(frames.body(pose, frame).startsWith("M "), `body failed for ${pose}@${frame}`)
      assert.ok(frames.face(pose, frame).startsWith("M "), `face failed for ${pose}@${frame}`)
    }
  }
  assert.ok(frames.fish(0).startsWith("M "))
  assert.ok(frames.sleepZ(0).startsWith("M "))
  assert.ok(frames.yarnBall(0).startsWith("M "))
  assert.ok(frames.yarnThread(0).startsWith("M "))
  assert.ok(frames.rat(0).startsWith("M "))
  assert.ok(frames.boxProp().startsWith("M "))
  assert.ok(frames.boxDetail().startsWith("M "))
  assert.ok(frames.boxPaws(0).startsWith("M "))
  assert.ok(frames.butterfly(0).startsWith("M "))
  assert.ok(frames.kneadPaws(0).startsWith("M "))
  assert.ok(frames.clipboardProp().startsWith("M "))
  assert.ok(frames.clipboardClip().startsWith("M "))
  for (let frame = 0; frame < 6; frame++) {
    for (const prop of ["handwriting", "writingArm", "pencilBody", "pencilTip", "writingPaw"])
      assert.ok(/^M [0-9]/.test(frames[prop](frame)) && !/NaN/.test(frames[prop](frame)), `${prop}@${frame}`)
  }
  // Handwriting grows across the page, then a fresh page starts.
  assert.ok(frames.handwriting(5).length > frames.handwriting(0).length)
  assert.equal(frames.handwriting(6), frames.handwriting(0))
  assert.ok(frames.zoomiesDust(0).startsWith("M "))
  assert.ok(frames.heart(0).startsWith("M "))
  assert.ok(frames.musicNote(0).startsWith("M "))
  assert.ok(frames.sleepTail(0).startsWith("M "))
  assert.ok(frames.laptopProp().startsWith("M "))
  assert.ok(frames.laptopScreen(0).startsWith("M "))
  assert.ok(frames.typingPaws(0).startsWith("M "))
  assert.ok(frames.popcornBucket().startsWith("M "))
  assert.ok(frames.popcornTop(0).startsWith("M "))
  assert.ok(frames.popcornStripes().startsWith("M "))
  assert.ok(frames.popcornKernels(0).startsWith("M "))
  assert.ok(frames.popcornTop(1).length > frames.popcornTop(0).length, "a kernel hops out on frame 1")
  assert.notEqual(frames.reactionPaw("cameraShy", 0), frames.reactionPaw("cameraShy", 1))
  assert.ok(frames.bookLines().startsWith("M "))
  // The treat is eaten: whole fish with an eye, smaller after each bite, then gone.
  assert.ok(frames.fishEye(0).startsWith("M "))
  assert.equal(frames.fishEye(3), "", "the head is bitten off")
  // Width of the fish: each bite moves its front edge back toward the tail.
  const fishWidth = i => {
    const xs = [...frames.fish(i).matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map(m => Number(m[1]))
    return xs.length ? Math.max(...xs) - Math.min(...xs) : 0
  }
  assert.ok(fishWidth(0) > fishWidth(3) && fishWidth(3) > fishWidth(5) && fishWidth(5) > 0, "each bite makes it smaller")
  assert.equal(frames.fish(13), "", "the fish is all gone")
  assert.equal(frames.badge("eat", 8, false)[0][1], "#ff8fa3", "she licks her lips")
  assert.equal(frames.badge("eat", 13, false)[0][1], "#ff6b81", "then a happy heart")
  assert.equal(frames.body("eat", 40), frames.body("eat", 10), "the last step holds")
  for (let frame = 0; frame < 4; frame++) {
    assert.ok(!/NaN/.test(frames.yarnThread(frame)), `yarnThread@${frame}`)
  }
  assert.ok(frames.headphones(0).startsWith("M "))
  assert.ok(frames.chatBubble(0).startsWith("M "))
  assert.ok(frames.chatDots(0).startsWith("M "))
  assert.ok(frames.gamepadProp(0).startsWith("M "))
  assert.ok(frames.gamepadButtons(0).startsWith("M "))
  assert.ok(frames.glasses(0).startsWith("M "))
  assert.ok(frames.bookProp().startsWith("M "))
  assert.equal(frames.groomPaw(0), "")
  assert.ok(frames.groomPaw(4).startsWith("M "))
  assert.notEqual(frames.groomPaw(4), frames.groomPaw(8))
  assert.equal(frames.groomPaw(13), "")
  assert.notEqual(frames.face("meow", 0), frames.face("meow", 4))
  assert.notEqual(frames.body("laserLost", 0), frames.body("laserLost", 4))
  assert.notEqual(frames.face("laserLost", 4), frames.face("laserLost", 8))
  assert.notEqual(frames.face("cameraShy", 0), frames.face("cameraShy", 1))
  assert.notEqual(frames.body("napTwitch", 0), frames.body("napTwitch", 1))
  assert.notEqual(frames.face("movie", 1), frames.face("movie", 2))
  assert.ok(frames.reactionPaw("privacy", 0).startsWith("M "))
  assert.ok(frames.reactionPaw("groomPause", 0).startsWith("M "))
  // Moment album: every moment's tile art is recognised as that same moment, so all 40 can be earned.
  const careSrc = readFileSync(new URL("../src/core/Care.js", import.meta.url), "utf8").replace(/^\.pragma library\s*/, "")
  const care = { module: { exports: {} } }
  vm.runInNewContext(careSrc, care)
  for (const key of care.module.exports.MOMENT_KEYS) {
    const [pose, frame] = frames.momentArt(key)
    assert.equal(frames.momentFor(pose, frame), key, `${key} tile art maps back to ${key}`)
    assert.ok(frames.body(pose, frame).startsWith("M "), `${key} tile draws a cat`)
  }
  assert.equal(frames.momentFor("rest", 0), "", "plain rest is not a moment")
  assert.equal(frames.momentFor("sleep", 0), "", "sleep without a dream is not a moment")
  assert.equal(frames.momentFor("butterfly", 2), "", "chasing is not the nose moment")
  // Theme switch: she is painted in the new accent, then shakes it off with drops flying.
  assert.deepEqual([0, 3, 4, 8, 11, 12, 23].map(i => frames.splashAmount("themeShake", i)), [1, 1, 8 / 9, 4 / 9, 1 / 9, 0, 0])
  // The shake swings left/right on every 120 ms tick, eight times.
  const shakeBodies = [4, 5, 6, 7, 8, 9, 10, 11].map(i => frames.body("themeShake", i))
  assert.ok(shakeBodies.every((b, k) => k === 0 || b !== shakeBodies[k - 1]), "each shake tick swaps sides")
  assert.equal(frames.splashAmount("rest", 0), 0)
  assert.equal(frames.badge("themeShake", 6, false)[0][1], "splash", "paint drops use the splash colour")
  assert.equal(frames.badge("themeShake", 2, false)[0][2], "#f4d35e", "the startle shows a yellow !")
  assert.ok(frames.paintDrops(5).length > 0 && !/NaN/.test(frames.paintDrops(5)))
  // Short stories: each pose plays a beginning, middle and end.
  // Bowl meal: sniff, eat with kibble flying, lick, content heart.
  assert.equal(frames.badge("careEat", 0, false)[0][2], "#c3c9d6", "sniffs first")
  assert.equal(frames.body("careEat", 5), frames.CARE_LOWERED)
  assert.equal(frames.badge("careEat", 5, false)[0][1], "#c8925a", "kibble flies while she eats")
  assert.equal(frames.badge("careEat", 24, false)[0][1], "#ff8fa3", "licks her lips")
  assert.equal(frames.badge("careEat", 27, false)[0][1], "#ff6b81", "ends content")
  // Butterfly: chase, on her nose, then away up and to the right.
  const wingX = i => Math.min(...[...frames.butterfly(i).matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map(m => Number(m[1])))
  assert.ok(wingX(10) < 13 && wingX(19) > wingX(14), "lands on her nose, then flies off")
  assert.notEqual(frames.face("butterfly", 10), frames.face("butterfly", 0), "cross-eyed")
  // Box: hop in, hide behind the box, peek.
  assert.equal(frames.boxPaws(2), "")
  assert.ok(Math.min(...[...frames.body("boxSit", 2).matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map(m => Number(m[2]))) > 10.4, "fully hidden below the rim")
  assert.ok(frames.badge("boxSit", 2, false)[0][0], "the box rustles")
  // Dreams: every eighth nap frame, fish then yarn.
  assert.equal(frames.badge("sleep", 0, false)[0][0], "")
  assert.ok(frames.badge("sleep", 5, false)[1][1] === "#e9a15b" && frames.badge("sleep", 13, false)[1][1] === "#e07a5f")
  // Laser catch: pinned, then the paw lifts to an empty floor and a "?".
  assert.notEqual(frames.reactionPaw("laserCatch", 0), frames.reactionPaw("laserCatch", 1))
  assert.ok(frames.badge("laserCatch", 1, false)[0][0] && !frames.badge("laserCatch", 0, false)[0][0])
  // Badges: always four fixed slots, valid paths, and glyphs pre-flipped for a mirrored cat.
  for (const pose of poses) {
    for (let frame = 0; frame < 12; frame++) {
      for (const mirrored of [false, true]) {
        const layers = frames.badge(pose, frame, mirrored)
        assert.equal(layers.length, 4, `${pose} badge slots`)
        for (const [d, fill, stroke, width] of layers) {
          assert.ok(d === "" || (/^M -?[0-9]/.test(d) && !/NaN|undefined/.test(d)), `${pose}@${frame} badge path`)
          assert.ok(typeof width === "number" && [fill, stroke].every(c => c === "" || c === "detail" || c === "splash" || /^#[0-9a-f]{6}$/.test(c)))
        }
      }
    }
  }
  for (const pose of ["coding", "hungryMeow", "idleBlink", "laserLost", "privacy", "cameraShy", "careLeave", "careReturn", "recover", "refillAlert"])
    assert.ok(frames.badge(pose, 0, false)[0][0], `${pose} shows a badge`)
  assert.equal(frames.badge("rest", 0, false)[0][0], "")
  assert.notEqual(frames.badge("laserLost", 0, false)[0][0], frames.badge("laserLost", 0, true)[0][0], "the ? is pre-flipped")
  // Standing bodies are composed parts under a Winding fill: each must wind clockwise
  // (positive shoelace area on screen) or it punches a hole, and every leg is the same width.
  const area = part => {
    const p = [...part.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number)
    let a = 0
    for (let k = 0; k < p.length; k += 2) a += p[k] * p[(k + 3) % p.length] - p[(k + 2) % p.length] * p[k + 1]
    return a
  }
  for (const pose of ["walk", "careLeave", "careReturn", "returnWalk", "glance", "pet", "wake", "tuck"]) {
    for (let frame = 0; frame < 12; frame++) {
      for (const part of frames.body(pose, frame).split(/(?=M )/))
        assert.ok(area(part) > 0, `${pose}@${frame} has an anticlockwise part`)
    }
  }
  const legWidths = new Set()
  for (const walk of [...frames.WALK_FRAMES, ...frames.SAD_WALK_FRAMES, ...frames.EVENT_BODY.returnWalk]) {
    const legs = walk.split(/(?=M )/).slice(-4)
    for (const leg of legs) {
      const [ax, ay, bx, by] = [...leg.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number)
      const [, , , , , , , , , , cx, cy] = [...leg.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number)
      legWidths.add(Math.round(Math.hypot(cx - bx, cy - by) * 10) / 10)
    }
  }
  assert.deepEqual([...legWidths], [2.1], "every walking leg is the same width")
  for (const pose of ["wake", "tuck", "pet", "sleepPet", "recover", "sleepMeow", "groom"])
    assert.notEqual(frames.body(pose, 0), frames.body(pose, 9))
})

test("weather shapes Kitty's daytime routine and immediate weather-change reactions", () => {
  // Storm shelters in box or sleeps; never walks or chases butterflies.
  for (let r = 0; r < 1; r += 0.1) {
    const pick = nextActivity(12, false, r, false, "rest", "storm").pose
    assert.ok(["rest", "boxSit", "sleep", "knead", "groom"].includes(pick), `storm picked ${pick}`)
  }
  // Rain skips butterflies and stays cozy.
  for (let r = 0; r < 1; r += 0.1) {
    const pick = nextActivity(12, false, r, false, "rest", "rain").pose
    assert.notEqual(pick, "butterfly")
  }
  // Windy gets playful and active; calm mode avoids zoomies.
  assert.equal(nextActivity(12, false, 0.55, false, "rest", "windy").pose, "play")
  assert.equal(nextActivity(12, false, 0.72, false, "rest", "windy").pose, "zoomies")
  assert.equal(nextActivity(12, false, 0.72, true, "rest", "windy").pose, "walk")
  // Spring brings butterflies out; night still sleeps.
  assert.equal(nextActivity(12, false, 0.40, false, "rest", "spring").pose, "butterfly")
  assert.equal(nextActivity(2, false, 0.50, false, "rest", "windy").pose, "sleep")

  // Immediate weather transitions only fire from casual awake poses when visible and animated.
  assert.equal(weatherReaction("none", "storm", "rest", "day", true, true, false), "boxSit")
  assert.equal(weatherReaction("none", "storm", "boxSit", "day", true, true, false), "")
  assert.equal(weatherReaction("none", "rain", "walk", "day", true, true, false), "boxSit")
  assert.equal(weatherReaction("none", "rain", "rest", "day", true, true, false), "")
  assert.equal(weatherReaction("none", "windy", "rest", "day", true, true, false), "play")
  assert.equal(weatherReaction("none", "spring", "walk", "day", true, true, false), "butterfly")
  assert.equal(weatherReaction("none", "snow", "walk", "day", true, true, false), "sleep")
  assert.equal(weatherReaction("windy", "windy", "rest", "day", true, true, false), "")
  assert.equal(weatherReaction("none", "storm", "coding", "day", true, true, false), "")
  assert.equal(weatherReaction("none", "storm", "sleep", "day", true, true, false), "")
  assert.equal(weatherReaction("none", "storm", "rest", "night", true, true, false), "")
  assert.equal(weatherReaction("none", "storm", "rest", "day", false, true, false), "")
  assert.equal(weatherReaction("none", "storm", "rest", "day", true, false, false), "")
  assert.equal(weatherReaction("none", "storm", "rest", "day", true, true, true), "")
})
