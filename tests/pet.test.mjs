import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../src/core/Pet.js", import.meta.url), "utf8").replace(/^\.pragma library\s*/, "")
const context = { module: { exports: {} } }
vm.runInNewContext(source, context)
const { period, nextActivity, windowActivity, batteryGate, playStage, walkFrame, periodEvent,
  clickReaction, recoveryEdge, canStartEvent, canMeow, canAmbient,
  canRatChase, canLaser, laserMoved, laserDotCenter, laserStep, musicMode, tickStride,
  workspaceDirection, napNext, playPetStage, canWakeFromIdle } = context.module.exports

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
  for (const action of ["rest", "walk", "boxSit", "knead", "music"])
    assert.equal(canLaser(action, "evening", true, true), true)
  for (const action of ["careEat", "careTripFood", "sleepPet", "tuck", "treat", "coding"])
    assert.equal(canLaser(action, "evening", true, true), false)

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

test("headphones follow playback rather than a short timer", () => {
  assert.equal(musicMode("rest", true, "day"), "start")
  assert.equal(musicMode("boxSit", true, "evening"), "start")
  assert.equal(musicMode("music", true, "evening"), "keep")
  assert.equal(musicMode("music", false, "evening"), "stop")
  assert.equal(musicMode("music", true, "night"), "stop")
  assert.equal(musicMode("rest", true, "night"), "")
  for (const action of ["sleep", "careEat", "coding", "pet", "zoomies"])
    assert.equal(musicMode(action, true, "day"), "")
})

test("quiet poses trigger far less frequently than active motions", () => {
  assert.equal(tickStride("sleep"), 20)
  assert.equal(tickStride("rest"), 12)
  assert.equal(tickStride("boxSit"), 12)
  assert.equal(tickStride("music"), 7)
  for (const action of ["walk", "careTripFood", "careEat", "playPet"])
    assert.equal(tickStride(action), 1)
})

test("focused app classifier ignores window titles and music-player focus", () => {
  assert.equal(windowActivity("code-oss", "PetWidget.qml - Visual Studio Code"), "coding")
  assert.equal(windowActivity("ghostty", "claude code — Meowarchy"), "coding")
  assert.equal(windowActivity("firefox", "Gemini AI Agent - Chat"), "reading")
  assert.equal(windowActivity("firefox", "Lo-fi Cat Video - YouTube"), "reading")
  assert.equal(windowActivity("firefox", "YouTube Music - Chill Mix"), "reading")
  assert.equal(windowActivity("brave-browser", "YouTube - video"), "reading")
  assert.equal(windowActivity("Brave-browser", "YouTube Music"), "reading")
  assert.equal(windowActivity("mpv", "Interstellar.mkv"), "movie")
  for (const app of ["org.videolan.VLC", "io.github.celluloid_player.Celluloid", "org.kde.haruna", "org.gnome.Showtime"])
    assert.equal(windowActivity(app), "movie")
  assert.equal(windowActivity("Spotify", "Spotify Premium"), "")
  assert.equal(windowActivity("steam", "Hollow Knight"), "gaming")
  assert.equal(windowActivity("gamescope", "Cyberpunk 2077"), "gaming")
  assert.equal(windowActivity("firefox", "Wikipedia - Cat behavior"), "reading")
  assert.equal(windowActivity("obsidian", "Daily Notes"), "reading")
  assert.equal(windowActivity("discord", "#general - Discord"), "chat")
  assert.equal(windowActivity("thunar", "Downloads"), "")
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
    "laserSwat", "laserLost", "boxSit", "butterfly", "knead", "zoomies", "coding", "movie", "gaming", "reading", "chat", "careEat", "careLeave", "careReturn"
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
  assert.ok(frames.zoomiesDust(0).startsWith("M "))
  assert.ok(frames.heart(0).startsWith("M "))
  assert.ok(frames.musicNote(0).startsWith("M "))
  assert.ok(frames.sleepTail(0).startsWith("M "))
  assert.ok(frames.laptopProp().startsWith("M "))
  assert.ok(frames.laptopScreen(0).startsWith("M "))
  assert.ok(frames.typingPaws(0).startsWith("M "))
  assert.ok(frames.popcornBucket().startsWith("M "))
  assert.ok(frames.popcornTop(0).startsWith("M "))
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
  for (const pose of ["wake", "tuck", "pet", "sleepPet", "recover", "sleepMeow", "groom"])
    assert.notEqual(frames.body(pose, 0), frames.body(pose, 9))
})
