pragma Singleton
import QtQuick
import Quickshell
import qs.Commons as Commons

Singleton {
  id: root

  property bool privacy: false
  property int cameraToken: 0
  property int nextToken: 0
  readonly property bool cameraPeek: peek.running
  readonly property bool wakeTestActive: wakeTest.running
  property string weatherOverride: ""

  Commons.ShellIpc {
    target: "io.github.19naveen.meowarchy"
    function cameraStart(): int {
      peek.stop()
      root.cameraToken = ++root.nextToken
      watchdog.restart()
      return root.cameraToken
    }
    function cameraEnd(token: int): void {
      if (!root.cameraToken || token !== root.cameraToken) return
      watchdog.stop()
      root.cameraToken = 0
      if (!root.privacy && Commons.Style.duration(120) > 0) peek.restart()
    }
    function privacyOn(): void { root.privacy = true; peek.stop() }
    function privacyOff(): void { root.privacy = false }
    function privacyToggle(): void {
      if (root.privacy) privacyOff()
      else privacyOn()
    }
    function wakeForTest(): void { wakeTest.restart() }
    function endWakeTest(): void { wakeTest.stop() }
    function weatherTest(season: string): void { root.weatherOverride = String(season || "").trim() }
  }
  Timer {
    id: watchdog
    interval: 15000
    onTriggered: root.cameraToken = 0
  }
  Timer {
    id: peek
    interval: 300
  }
  Timer {
    id: wakeTest
    interval: 5 * 60 * 1000
  }
}
