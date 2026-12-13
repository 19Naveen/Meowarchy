pragma Singleton
import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Networking
import "../core/Weather.js" as Weather

// Reads Omarchy's weather helpers (`omarchy-weather-icon` and `omarchy-weather-status`)
// and watches ~/.local/state/omarchy/settings/weather.json for location changes.
Singleton {
  id: store

  readonly property string stateHome: Quickshell.env("XDG_STATE_HOME") || Quickshell.env("HOME") + "/.local/state"
  readonly property string locationPath: stateHome + "/omarchy/settings/weather.json"

  property var data: Weather.parseWeatherOutput("")
  property bool ready: false
  property bool deferredReady: false
  property bool locationLoaded: false
  property string lastLocationText: ""
  property var autoConsumers: []
  readonly property bool wanted: autoConsumers.length > 0
  property int fetchCount: 0
  readonly property bool online: Networking.connectivity === NetworkConnectivity.Full

  function setAuto(owner, enabled) {
    if (!owner) return
    const idx = autoConsumers.indexOf(owner)
    if (enabled && idx < 0) autoConsumers = autoConsumers.concat([owner])
    else if (!enabled && idx >= 0) autoConsumers = autoConsumers.filter(function(item) { return item !== owner })
  }

  function refresh() {
    if (!wanted || weatherProc.running) return
    fetchCount++
    weatherProc.running = true
  }

  onWantedChanged: {
    if (!wanted) weatherProc.running = false
    else if (deferredReady && !ready) refresh()
  }
  onOnlineChanged: if (wanted && online && locationLoaded && !ready) refresh()

  FileView {
    id: locationFile
    path: store.locationPath
    watchChanges: true
    printErrors: false
    onFileChanged: reload()
    onLoaded: {
      const next = text()
      const changed = store.locationLoaded && next !== store.lastLocationText
      store.lastLocationText = next
      store.locationLoaded = true
      if (changed && store.wanted) store.refresh()
    }
    onLoadFailed: {
      const changed = store.locationLoaded && store.lastLocationText !== ""
      store.lastLocationText = ""
      store.locationLoaded = true
      if (changed && store.wanted) store.refresh()
    }
  }

  Process {
    id: weatherProc
    command: [
      "sh", "-c",
      "icon=$(omarchy-weather-icon 2>/dev/null || true); status=$(omarchy-weather-status 2>/dev/null || true); printf '%s\\n%s\\n' \"$icon\" \"$status\""
    ]
    stdout: StdioCollector {
      waitForEnd: true
      onStreamFinished: {
        const parsed = Weather.parseWeatherOutput(text)
        if (parsed.condition !== "unknown" || parsed.tempC !== null || parsed.windKmh !== null) {
          store.data = parsed
          store.ready = true
        }
      }
    }
  }

  // Defer the initial fetch slightly so shell startup stays crisp and short tests don't spawn curl.
  Timer {
    interval: 1500
    running: store.wanted && !store.deferredReady
    onTriggered: {
      store.deferredReady = true
      store.refresh()
    }
  }

  Timer {
    interval: 60 * 60 * 1000
    repeat: true
    running: store.wanted
    onTriggered: store.refresh()
  }

  Component.onDestruction: weatherProc.running = false
}
