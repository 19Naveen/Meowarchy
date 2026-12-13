pragma Singleton
import QtQuick
import Quickshell
import Quickshell.Io
import qs.Commons
import "../core/Care.js" as Care

Singleton {
  id: store
  readonly property string directory: (Quickshell.env("XDG_STATE_HOME") || Quickshell.env("HOME") + "/.local/state") + "/omarchy/meowarchy"
  property var data: Care.initial(Date.now())
  property bool ready: false
  property bool failed: false
  readonly property bool motionAllowed: Style.duration(120) > 0
  readonly property bool away: data.away
  property var visitOwner: null

  function load(text) {
    var now = Date.now()
    var needsSave = false
    if (text.trim() === "") {
      data = Care.advance(Care.initial(now), now, motionAllowed)
      needsSave = true
    } else {
      try {
        var parsed = JSON.parse(text)
        var migrated = Care.migrate(parsed, now)
        if (!migrated) throw new Error("invalid care state")
        data = Care.advance(migrated, now, motionAllowed)
        needsSave = parsed.version !== 4 || data.happiness !== parsed.happiness
          || data.away !== parsed.away || data.motion !== parsed.motion
      } catch (e) {
        failed = true
        console.warn("Meowarchy care state is invalid; leaving it unchanged")
        return
      }
    }
    ready = true
    if (needsSave) save()
  }
  function save() {
    if (!ready || failed) return
    stateFile.setText(JSON.stringify(data) + "\n")
  }
  function update() {
    if (!ready) return false
    var before = data
    data = Care.advance(before, Date.now(), motionAllowed)
    return data.happiness !== before.happiness || data.away !== before.away || data.motion !== before.motion
  }
  function refill(kind) {
    if (!ready || kind !== "food") return false
    var changed = update()
    var before = data
    data = Care.refill(before, kind)
    if (changed || data !== before) save()
    return !before.away && before.food <= 50 && data.food > before.food
  }
  function giveTreat() {
    if (!ready || away) return false
    var changed = update()
    var before = data
    data = Care.giveTreat(before, Date.now())
    if (data === before) { if (changed) save(); return false }
    save()
    return true
  }
  function claim(owner, kind) {
    if (!ready || away || !owner || visitOwner || kind !== "food") return false
    visitOwner = owner
    return true
  }
  function release(owner) {
    if (visitOwner !== owner) return
    visitOwner = null
  }
  function consume(owner, kind) {
    if (!ready || visitOwner !== owner || kind !== "food") return false
    var changed = update()
    var before = data
    data = Care.consume(before, kind, Date.now())
    release(owner)
    if (data === before) { if (changed) save(); return false }
    save()
    return true
  }
  function due(now) { return ready ? Care.due(data, now) : "" }
  function reward(amount, isPet) {
    if (!ready || !motionAllowed) return
    var changed = update()
    var before = data
    data = Care.reward(before, amount, !!isPet, Date.now())
    if (changed || data !== before) save()
  }
  function disturbSleep() {
    if (!ready || !motionAllowed) return
    var changed = update()
    var before = data
    data = Care.disturbSleep(before)
    if (changed || data !== before) save()
  }
  // A rare moment she just had; the album keeps its first date and a count.
  function recordMoment(key) {
    if (!ready || failed) return
    data = Care.recordMoment(data, key, Date.now())
    save()
  }
  function rename(name) {
    if (!ready) return false
    var changed = update()
    if (Care.cleanName(name) === data.name) {
      if (changed) save()
      return true
    }
    var next = Care.rename(data, name)
    if (next === data) { if (changed) save(); return false }
    data = next
    save()
    return true
  }
  onMotionAllowedChanged: if (ready) {
    var now = Date.now()
    if (!motionAllowed) data = Care.advance(data, now, true)
    data = Care.advance(data, now, motionAllowed)
    save()
  }
  FileView {
    id: stateFile
    path: prepare.done ? store.directory + "/care.json" : ""
    atomicWrites: true
    blockWrites: true
    printErrors: false
    onLoaded: store.load(text())
    onLoadFailed: function(error) {
      if (error === FileViewError.FileNotFound) store.load("")
      else { store.failed = true; console.warn("Meowarchy care state could not be read: " + error) }
    }
    onSaveFailed: function(error) { store.failed = true; store.ready = false; console.warn("Meowarchy care state could not be saved: " + error) }
  }
  Process {
    id: prepare
    property bool done: false
    command: ["mkdir", "-p", "-m", "700", "--", store.directory]
    onExited: function(code) {
      done = code === 0
      if (!done) { store.failed = true; console.warn("Meowarchy care directory is unavailable") }
    }
  }
  Timer {
    interval: 3600000
    repeat: true
    running: store.ready && store.motionAllowed && !store.away && store.data.food <= 50
    onTriggered: {
      if (store.update()) store.save()
    }
  }
  Component.onCompleted: prepare.running = true
  Component.onDestruction: if (ready && update()) save()
}
