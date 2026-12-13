pragma Singleton
import QtQuick
import Quickshell
import Quickshell.Io
import "../core/Pet.js" as Pet

// The user's own Meowarchy config, in ${XDG_CONFIG_HOME:-~/.config}/omarchy/meowarchy/:
//   apps.json      which app means which activity, merged over the shipped config/apps.json
//   settings.json  how the cat looks: { "catColor": "#rrggbb" or "", "bowlLeft": true/false }
// Both reload live; a missing or broken file just means "defaults only".
Singleton {
  id: store
  readonly property string directory: (Quickshell.env("XDG_CONFIG_HOME") || Quickshell.env("HOME") + "/.config")
    + "/omarchy/meowarchy"
  readonly property var rules: Pet.appRules(defaultsFile.value, appsFile.value)
  readonly property var settings: settingsFile.value
  readonly property bool loaded: defaultsFile.done && appsFile.done && settingsFile.done

  // A JSON object file, watched for changes. Anything else reads as {} with a warning.
  component JsonFile: FileView {
    id: file
    property var value: ({})
    property bool missing: false
    property bool done: false
    watchChanges: true
    printErrors: false
    function parse(text) {
      if (!text.trim()) return {}
      try {
        const value = JSON.parse(text)
        if (value && typeof value === "object" && !Array.isArray(value)) return value
      } catch (error) {}
      console.warn("Meowarchy: " + file.path + " is not a JSON object; ignoring it")
      return {}
    }
    onFileChanged: file.reload()
    onLoaded: {
      file.missing = false
      file.value = file.parse(file.text())
      file.done = true
    }
    onLoadFailed: function(error) {
      file.missing = error === FileViewError.FileNotFound
      if (!file.missing) console.warn("Meowarchy: " + file.path + " could not be read: " + error)
      file.value = {}
      file.done = true
    }
  }

  JsonFile {
    id: defaultsFile
    path: decodeURIComponent(Qt.resolvedUrl("../../config/apps.json").toString().replace(/^file:\/\//, ""))
    onMissingChanged: if (missing) console.warn("Meowarchy: the plugin's config/apps.json is missing")
  }
  JsonFile { id: appsFile; path: store.directory + "/apps.json" }
  JsonFile { id: settingsFile; path: store.directory + "/settings.json" }

  // A file that doesn't exist yet can't be watched; look for it now and then.
  Timer {
    interval: 10000
    repeat: true
    running: appsFile.missing || settingsFile.missing
    onTriggered: {
      if (appsFile.missing) appsFile.reload()
      if (settingsFile.missing) settingsFile.reload()
    }
  }
}
