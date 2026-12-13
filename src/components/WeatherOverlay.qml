import QtQuick
import QtQuick.Shapes
import qs.Commons as Commons
import "../core/Weather.js" as Weather

Item {
  id: root

  property string theme: "none"
  property string plane: "front"
  property real intensity: 1.0
  property real windLevel: 0.0
  property int windDir: -1
  property bool running: true
  property bool vertical: false
  property bool bowlLeft: false
  property color barForeground: Commons.Color.foreground

  readonly property bool active: theme !== "none" && width > 4 && height > 4
  readonly property var sky: Weather.skyLayout(bowlLeft)
  readonly property bool isBack: plane === "back"
  readonly property bool isFront: plane === "front"
  readonly property bool showWindStreaks: theme === "windy" || theme === "storm"
    || (theme === "rain" && windLevel >= 0.65)
  readonly property color tintColor: theme === "storm" ? "#4a6fa5"
    : theme === "rain" ? "#5b9bd5"
    : theme === "snow" ? "#9bd0ff"
    : theme === "windy" || theme === "autumn" ? "#d99b38"
    : theme === "spring" ? "#f4a6b8"
    : theme === "summer" ? "#f6c453"
    : theme === "starry" ? "#5c6bc0"
    : root.barForeground

  property real elapsed: 0
  property real flashAlpha: 0
  property real nextFlashAt: 4.5
  property var particles: []
  property var streaks: []
  property var splashes: []

  function hash(index, salt) {
    const x = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453
    return x - Math.floor(x)
  }

  function activeParticleCount() {
    if (!active || !isFront) return 0
    if (theme === "storm") return 10
    if (theme === "rain") return Math.max(5, Math.round(5 + 5 * intensity))
    if (theme === "snow") return Math.max(4, Math.round(4 + 6 * intensity))
    if (theme === "windy") return 6
    if (theme === "autumn") return 5
    if (theme === "spring") return 7
    if (theme === "summer") return 6
    if (theme === "fog") return 2
    if (theme === "starry") return 3
    return 0
  }

  function seedState() {
    const p = []
    for (let i = 0; i < 10; i++) {
      p.push({
        u: hash(i, 1),
        v: hash(i, 2),
        phase: hash(i, 3) * Math.PI * 2,
        speed: 0.75 + hash(i, 4) * 0.55,
        rot: hash(i, 5) * 360
      })
    }
    if (theme === "starry") {
      // Night motes twinkle in their own slots between the stars instead of drifting past the bowl.
      for (let m = 0; m < sky.motes.length; m++) {
        p[m].homeU = sky.motes[m].u
        p[m].homeV = sky.motes[m].v
        p[m].u = p[m].homeU
        p[m].v = p[m].homeV
      }
    }
    particles = p

    const st = []
    for (let j = 0; j < 4; j++) {
      st.push({
        u: hash(j, 11),
        v: 0.14 + hash(j, 12) * 0.64,
        phase: hash(j, 13) * Math.PI * 2,
        speed: 0.8 + hash(j, 14) * 0.45
      })
    }
    streaks = st

    const sp = []
    for (let k = 0; k < 3; k++) {
      sp.push({ u: 0.2 + k * 0.28, life: 0 })
    }
    splashes = sp
    flashAlpha = 0
    syncVisuals()
  }

  function advance(dt) {
    elapsed += dt
    const dir = windDir >= 0 ? 1 : -1
    const wScale = 138 / Math.max(24, root.width)
    const hScale = 36 / Math.max(20, root.height)

    if (isBack) {
      if (theme === "storm") {
        if (elapsed >= nextFlashAt) {
          flashAlpha = 0.24
          nextFlashAt = elapsed + 4.5 + hash(Math.floor(elapsed * 10), 21) * 4.5
        } else if (flashAlpha > 0) {
          flashAlpha = Math.max(0, flashAlpha - dt * 1.45)
        }
      } else if (flashAlpha > 0) {
        flashAlpha = 0
      }

      for (let j = 0; j < streaks.length; j++) {
        const s = streaks[j]
        const horiz = theme === "fog" ? 0.09 : (theme === "storm" ? 0.62 : 0.48)
        s.u += dir * horiz * s.speed * dt * wScale
        if (s.u > 1.25) s.u = -0.25
        else if (s.u < -0.25) s.u = 1.25
      }
      syncBackVisuals()
      return
    }

    const count = activeParticleCount()
    for (let i = 0; i < count; i++) {
      const p = particles[i]
      p.phase += dt * (theme === "windy" ? 5.2 : 2.6)
      if (theme === "rain" || theme === "storm") {
        const fall = (theme === "storm" ? 2.4 : 1.85) * p.speed * dt * hScale
        const drift = dir * (theme === "storm" ? 0.48 : 0.22 + windLevel * 0.22) * p.speed * dt * wScale
        p.v += fall
        p.u = (p.u + drift + 1) % 1
        if (p.v >= 0.96) {
          if (i < splashes.length) {
            splashes[i].u = p.u
            splashes[i].life = 1.0
          }
          p.v = -0.08
          p.u = (p.u + 0.17 + hash(i, Math.floor(elapsed * 7)) * 0.25) % 1
        }
      } else if (theme === "windy" || theme === "autumn") {
        const leafSpeed = (theme === "windy" ? 0.56 : 0.16) * p.speed * dt * wScale
        const leafDrop = (theme === "windy" ? 0.08 : 0.22) * p.speed * dt * hScale
        p.u += dir * leafSpeed
        p.v += leafDrop + Math.sin(p.phase) * (theme === "windy" ? 0.22 : 0.12) * dt
        p.rot = (p.rot + dir * (theme === "windy" ? 190 : 70) * p.speed * dt) % 360
        if (p.u > 1.08) p.u = -0.08
        else if (p.u < -0.08) p.u = 1.08
        if (p.v > 1.05) p.v = 0.05 + hash(i, 31) * 0.35
        else if (p.v < 0.02) p.v = 0.15 + hash(i, 33) * 0.65
      } else if (theme === "snow") {
        p.v += 0.34 * p.speed * dt * hScale
        p.u += (Math.sin(p.phase) * 0.09 + dir * windLevel * 0.14) * dt * wScale
        p.rot = (p.rot + 35 * dt) % 360
        if (p.v > 1.04) { p.v = -0.06; p.u = hash(i + Math.floor(elapsed), 41) }
        if (p.u > 1.05) p.u = -0.05
        else if (p.u < -0.05) p.u = 1.05
      } else if (theme === "spring") {
        p.v += 0.24 * p.speed * dt * hScale
        p.u += (dir * 0.14 + Math.cos(p.phase) * 0.06) * p.speed * dt * wScale
        p.rot = Math.sin(p.phase) * 28
        if (p.v > 1.05) p.v = -0.06
        if (p.u > 1.06) p.u = -0.06
        else if (p.u < -0.06) p.u = 1.06
      } else if (theme === "summer") {
        p.v -= 0.11 * p.speed * dt * hScale
        p.u += Math.sin(p.phase * 0.7) * 0.04 * dt * wScale
        if (p.v < -0.06) p.v = 0.98
        if (p.u > 1.04) p.u = -0.04
        else if (p.u < -0.04) p.u = 1.04
      } else if (theme === "fog") {
        p.u += dir * 0.07 * p.speed * dt * wScale
        if (p.u > 1.2) p.u = -0.2
        else if (p.u < -0.2) p.u = 1.2
      } else if (theme === "starry") {
        p.u = p.homeU + Math.sin(p.phase * 0.35) * 0.012
        p.v = p.homeV + Math.sin(p.phase * 0.8) * 0.04
      }
    }

    for (let k = 0; k < splashes.length; k++) {
      if (splashes[k].life > 0) splashes[k].life = Math.max(0, splashes[k].life - dt * 3.6)
    }
    syncFrontVisuals()
  }

  function edgeFade(u, v) {
    const fx = Math.max(0, Math.min(1, Math.min(u + 0.02, 1.02 - u) * 7))
    const fy = Math.max(0, Math.min(1, Math.min(v + 0.06, 1.06 - v) * 5))
    return fx * fy
  }

  function syncVisuals() {
    if (isBack) syncBackVisuals()
    else syncFrontVisuals()
  }

  function syncBackVisuals() {
    if (!isBack || !active) return
    for (let j = 0; j < streakRepeater.count; j++) {
      const item = streakRepeater.itemAt(j)
      const s = streaks[j]
      if (!item || !s) continue
      const show = theme === "fog" ? j < 4 : (showWindStreaks && j < 3)
      item.visible = show
      if (!show) continue
      item.x = s.u * root.width - item.width / 2
      item.y = (s.v * root.height) + Math.sin(elapsed * 2 + s.phase) * 1.5 - item.height / 2
      const fade = Math.max(0, Math.min(1, Math.min(s.u + 0.15, 1.15 - s.u) * 3.5))
      item.opacity = (theme === "fog" ? 0.14 : theme === "storm" ? 0.34 : 0.28) * fade
    }
    if (theme === "starry") {
      for (let k = 0; k < starRepeater.count; k++) {
        const star = starRepeater.itemAt(k)
        if (!star) continue
        star.opacity = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 2.2 + k * 1.35))
      }
    }
  }

  function syncFrontVisuals() {
    if (!isFront || !active) return
    const count = activeParticleCount()
    for (let i = 0; i < particleRepeater.count; i++) {
      const item = particleRepeater.itemAt(i)
      const p = particles[i]
      if (!item || !p) continue
      const show = i < count
      item.visible = show
      if (!show) continue
      item.x = p.u * root.width - item.width / 2
      item.y = p.v * root.height - item.height / 2
      item.rotation = (theme === "windy" || theme === "autumn" || theme === "spring" || theme === "snow") ? p.rot : 0
      const pulse = (theme === "summer" || theme === "starry") ? (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase))) : 1
      const base = theme === "fog" ? 0.11 : (theme === "rain" ? 0.65 : theme === "storm" ? 0.78 : 0.85)
      item.opacity = base * pulse * edgeFade(p.u, p.v)
    }

    const showSplashes = theme === "rain" || theme === "storm"
    for (let k = 0; k < splashRepeater.count; k++) {
      const spItem = splashRepeater.itemAt(k)
      const sp = splashes[k]
      if (!spItem || !sp) continue
      spItem.visible = showSplashes && sp.life > 0
      if (!spItem.visible) continue
      const progress = 1 - sp.life
      spItem.width = 2 + progress * 5
      spItem.x = sp.u * root.width - spItem.width / 2
      spItem.y = root.height - 2.5
      spItem.opacity = sp.life * 0.55
    }
  }

  Component.onCompleted: seedState()
  onThemeChanged: seedState()
  onBowlLeftChanged: seedState()
  onActiveChanged: if (active) syncVisuals()

  Timer {
    interval: 45
    repeat: true
    running: root.running && root.active
    onTriggered: root.advance(0.045)
  }

  // ---- Back layer: subtle sky tint, sun/moon/stars, lightning, wind streaks, mist wisps
  Rectangle {
    visible: root.isBack && root.active
    anchors.fill: parent
    gradient: Gradient {
      GradientStop { position: 0.0; color: Qt.alpha(root.tintColor, root.theme === "storm" ? 0.11 : 0.07) }
      GradientStop { position: 1.0; color: "transparent" }
    }
  }

  // Storm lightning flash
  Rectangle {
    visible: root.isBack && root.theme === "storm" && root.flashAlpha > 0.01
    anchors.fill: parent
    color: "#e0f2fe"
    opacity: root.flashAlpha
  }

  // Top-corner sun (summer) / crescent moon (starry) / lightning bolt (storm), in the corner away from the bowl.
  Item {
    visible: root.isBack && root.active && (root.theme === "summer" || root.theme === "starry" || (root.theme === "storm" && root.flashAlpha > 0.05))
    x: Math.max(2, Math.min(root.width - width - 2, root.sky.moonU * root.width - width / 2))
    y: 1
    width: 12
    height: 12

    // Warm sun glow + core
    Rectangle {
      visible: root.theme === "summer"
      anchors.centerIn: parent
      width: 11
      height: 11
      radius: 5.5
      color: "#f6c453"
      opacity: 0.25 + 0.08 * Math.sin(root.elapsed * 1.8)
    }
    Rectangle {
      visible: root.theme === "summer"
      anchors.centerIn: parent
      width: 6
      height: 6
      radius: 3
      color: "#fde68a"
      opacity: 0.78
    }

    // Crescent moon
    Shape {
      visible: root.theme === "starry"
      anchors.centerIn: parent
      width: 9
      height: 9
      preferredRendererType: Shape.CurveRenderer
      antialiasing: true
      ShapePath {
        fillColor: "#fde68a"
        strokeWidth: 0
        PathSvg { path: "M 5.6 1.0 A 3.6 3.6 0 1 0 8.2 6.8 A 2.9 2.9 0 1 1 5.6 1.0 Z" }
      }
      opacity: 0.75
    }

    // Brief lightning bolt
    Shape {
      visible: root.theme === "storm" && root.flashAlpha > 0.05
      anchors.centerIn: parent
      width: 10
      height: 12
      preferredRendererType: Shape.CurveRenderer
      antialiasing: true
      ShapePath {
        fillColor: "#fde68a"
        strokeWidth: 0
        PathSvg { path: "M 5.8 0.5 L 2.2 6.0 L 4.8 6.0 L 3.4 11.5 L 8.2 4.8 L 5.4 4.8 Z" }
      }
      opacity: Math.min(1, root.flashAlpha * 4)
    }
  }

  // Twinkling stars (starry night)
  Repeater {
    id: starRepeater
    model: root.isBack && root.theme === "starry" ? 5 : 0
    Rectangle {
      id: starDelegate
      required property int index
      x: root.sky.stars[starDelegate.index].u * root.width - width / 2
      y: root.sky.stars[starDelegate.index].v * root.height - height / 2
      width: starDelegate.index % 2 === 0 ? 2 : 1.5
      height: width
      radius: width / 2
      color: starDelegate.index % 2 === 0 ? "#fde68a" : root.barForeground
    }
  }

  // Drifting wind ribbons & mist wisps
  Repeater {
    id: streakRepeater
    model: root.isBack ? 4 : 0
    Item {
      id: streakDelegate
      required property int index
      visible: false
      width: root.theme === "fog" ? 24 : 28
      height: root.theme === "fog" ? 5 : 8

      Rectangle {
        visible: root.theme === "fog"
        anchors.fill: parent
        radius: height / 2
        color: root.barForeground
      }

      Shape {
        visible: root.theme !== "fog"
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        antialiasing: true
        transform: Scale {
          origin.x: width / 2
          xScale: root.windDir < 0 ? -1 : 1
        }
        ShapePath {
          fillColor: "transparent"
          strokeColor: root.theme === "storm" ? "#a5c4ff" : root.barForeground
          strokeWidth: 0.95
          capStyle: ShapePath.RoundCap
          PathSvg {
            path: streakDelegate.index % 2 === 0
              ? "M 1 5 Q 11 5 18 4 C 23 3.5 26 1.2 23 1.2 C 20.5 1.2 20.5 3.8 24 4.2"
              : "M 1 4 Q 9 1.5 17 4.2 T 27 3.2"
          }
        }
      }
    }
  }

  // ---- Front layer: raindrops, splashes, leaves, snowflakes, petals, sun motes
  Repeater {
    id: particleRepeater
    model: root.isFront ? 10 : 0
    Item {
      id: particleDelegate
      required property int index
      visible: false
      width: root.theme === "rain" || root.theme === "storm" ? 2
        : root.theme === "fog" ? 18
        : root.theme === "windy" || root.theme === "autumn" ? 7
        : 5
      height: root.theme === "rain" || root.theme === "storm" ? (root.theme === "storm" ? 7 : 5.5)
        : root.theme === "fog" ? 4
        : 5

      // Raindrop
      Rectangle {
        visible: root.theme === "rain" || root.theme === "storm"
        anchors.centerIn: parent
        width: 1.3
        height: parent.height
        radius: 0.65
        rotation: (root.theme === "storm" ? 22 : 13) * -root.windDir
        color: root.theme === "storm" ? "#9cc2ff" : "#7dcfff"
      }

      // Autumn / windy leaf
      Shape {
        visible: root.theme === "windy" || root.theme === "autumn"
        anchors.centerIn: parent
        width: 6.5
        height: 4.5
        preferredRendererType: Shape.CurveRenderer
        antialiasing: true
        ShapePath {
          fillColor: ["#e07a5f", "#e9a15b", "#d9a441", "#c95d47"][particleDelegate.index % 4]
          strokeWidth: 0
          PathSvg { path: "M 0.5 2.3 Q 3.3 0.1 6.0 2.2 Q 3.3 4.3 0.5 2.3 Z" }
        }
      }

      // Snow dot (even) + crystal (odd)
      Rectangle {
        visible: root.theme === "snow" && particleDelegate.index % 2 === 0
        anchors.centerIn: parent
        width: 2.3
        height: 2.3
        radius: 1.15
        color: "#eef7ff"
      }
      Shape {
        visible: root.theme === "snow" && particleDelegate.index % 2 === 1
        anchors.centerIn: parent
        width: 5
        height: 5
        preferredRendererType: Shape.CurveRenderer
        antialiasing: true
        ShapePath {
          fillColor: "transparent"
          strokeColor: "#e0f2fe"
          strokeWidth: 0.7
          capStyle: ShapePath.RoundCap
          PathSvg { path: "M 2.5 0.4 L 2.5 4.6 M 0.7 1.45 L 4.3 3.55 M 4.3 1.45 L 0.7 3.55" }
        }
      }

      // Spring cherry-blossom petal
      Shape {
        visible: root.theme === "spring"
        anchors.centerIn: parent
        width: 5
        height: 3.5
        preferredRendererType: Shape.CurveRenderer
        antialiasing: true
        ShapePath {
          fillColor: ["#f4a6b8", "#fbcfe8", "#f9c0d0"][particleDelegate.index % 3]
          strokeWidth: 0
          PathSvg { path: "M 0.5 1.8 Q 2.5 0.1 4.5 1.7 Q 2.5 3.4 0.5 1.8 Z" }
        }
      }

      // Summer golden sun mote / starry night mote
      Rectangle {
        visible: root.theme === "summer" || root.theme === "starry"
        anchors.centerIn: parent
        width: 2.4
        height: 2.4
        radius: 1.2
        color: particleDelegate.index % 2 === 0 ? "#fde68a" : "#f6c453"
      }

      // Foreground mist wisp
      Rectangle {
        visible: root.theme === "fog"
        anchors.fill: parent
        radius: height / 2
        color: root.barForeground
      }
    }
  }

  // Bottom-edge raindrop splashes
  Repeater {
    id: splashRepeater
    model: root.isFront ? 3 : 0
    Rectangle {
      required property int index
      visible: false
      width: 4
      height: 1.3
      radius: 0.65
      color: root.theme === "storm" ? "#a5c4ff" : "#8be0ff"
    }
  }
}
