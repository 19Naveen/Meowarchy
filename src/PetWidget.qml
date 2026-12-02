import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Services.UPower
import Quickshell.Services.Mpris
import Quickshell.Wayland
import Quickshell.Hyprland
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "components"
import "core/Pet.js" as Pet
import "core/Care.js" as Care
import "core/CatFrames.js" as Frames
import "core/Appearance.js" as Appearance
import "state" as Store

BarWidget {
  id: root
  moduleName: "io.github.19naveen.meowarchy"
  readonly property bool acceptsUnderFullscreen: true

  property string action: "sleep"
  property int actionTick: 0
  property int actionLength: 1
  property real catX: 0
  property bool facingLeft: false
  property int turnTicks: 0
  property int gaitTick: 0
  property alias panicArmed: remembered.panicArmed
  property string timePeriod: ""
  property string pendingPeriodEvent: ""
  property bool pendingRecovery: false
  property bool wasCharging: false
  property int resumeSleepTicks: 0
  property int clickCooldown: 0
  property real lastMeowAt: -1
  property real lastAmbientAt: -1
  property bool careGone: false
  property bool careInitialized: false
  property bool careDinner: false
  property bool pendingPanic: false
  property bool detailsOpen: false
  property bool nameError: false
  property bool editingName: false
  property bool laserJoyGranted: false

  readonly property var careState: Store.CareStore.data
  readonly property string catColor: Appearance.normalizeHex(setting("catColor", ""))
  readonly property bool bowlLeft: {
    var value = setting("bowlLeft", false)
    return value === true || value === "true" || value === 1 || value === "1"
  }
  readonly property bool careBusy: action === "careTripFood" || action === "careEat"
    || action === "careLeave" || action === "careReturn"
  readonly property bool animationRunning: visible && !underFullscreen && Style.duration(120) > 0

  property int previousWorkspace: 0
  readonly property var activeToplevel: Hyprland.activeToplevel
  readonly property string focusedWindowClass: activeToplevel
    ? (activeToplevel.lastIpcObject && activeToplevel.lastIpcObject.class ? activeToplevel.lastIpcObject.class
      : activeToplevel.wayland && activeToplevel.wayland.appId ? activeToplevel.wayland.appId : "") : ""
  readonly property string focusedActivity: Pet.windowActivity(focusedWindowClass)

  property bool hostReady: false
  property string focusPending: ""
  property bool sawIdle: false
  property string resumeAction: ""
  property int resumeTick: 0
  property int resumeLength: 0
  property bool resumeFacingLeft: false

  // Lane-scoped red laser pointer (never overlaps the bowls!)
  property bool laserHovered: false
  property alias laserEnabled: remembered.laserEnabled
  readonly property point laserPointer: laserHover.point.position
  property point laserAnchor: Qt.point(0, 0)
  property var laserParkedAt: null
  property int laserLostFrame: -1
  property int laserStillTicks: 0
  property int laserTick: 0
  property string laserPose: "laserStalk"
  readonly property bool laserAllowed: laserEnabled && !detailsOpen && !vertical && !careBusy && !careGone && !Store.CareStore.away
    && Pet.canLaser(action, timePeriod, visible && !underFullscreen, Style.duration(120) > 0,
      pendingPanic || !!pendingPeriodEvent || pendingRecovery)
  readonly property bool laserActive: laserHovered && laserHover.hovered && laserAllowed
  onLaserAllowedChanged: if (!laserAllowed) {
    laserHovered = false
    laserLostFrame = -1
  }

  // Scurrying rat offset ahead of the cat during crash / ratChase
  readonly property real ratX: {
    var lead = cat.width + 10
    var pos = facingLeft ? (catX - lead + 8) : (catX + lead - 8)
    var maxRat = Math.max(0, laneWidth - ratShape.width)
    return laneX + Math.max(0, Math.min(maxRat, pos))
  }

  readonly property var monitor: {
    var window = root.QsWindow.window
    return window && window.screen ? Hyprland.monitorFor(window.screen) : Hyprland.focusedMonitor
  }
  readonly property int workspaceId: monitor && monitor.activeWorkspace ? monitor.activeWorkspace.id : 0
  readonly property bool mediaPlaying: {
    var players = Mpris.players ? Mpris.players.values : []
    for (var i = 0; i < players.length; i++) if (players[i] && players[i].isPlaying) return true
    return false
  }
  readonly property real laneX: vertical || !bowlLeft ? 0 : Math.min(width, bowl.width + Style.space(2))
  readonly property real laneWidth: vertical ? width : Math.max(0, width - bowl.width - Style.space(2))
  readonly property real catHeight: Math.max(0, Math.min(Style.space(16), (vertical ? height - bowl.height : height) - 2, width * 0.75))
  readonly property real travel: Math.max(0, laneWidth - cat.width)
  readonly property string displayPose: laserActive ? laserPose
    : laserLostFrame >= 0 ? "laserLost"
    : action === "treat" ? "eat"
    : action === "careTripFood" ? "walk"
    : action === "play" ? Pet.playStage(actionTick)
    : action === "playPet" ? Pet.playPetStage(actionTick)
    : action === "returnWalk" ? "returnWalk" : action

  PersistentProperties {
    id: remembered
    reloadableId: "meowarchy-routine"
    property string mealDate: ""
    property bool panicArmed: true
    property bool scared: false
    property string lastPeriod: ""
    property bool laserEnabled: true
  }

  function finishTurn() {
    if (turnTicks > 2) facingLeft = !facingLeft
    turnTicks = 0
  }

  function chooseActivity(now) {
    finishTurn()
    if (Store.CareStore.away) { careGone = true; action = "sleep"; return }
    var date = Qt.formatDate(now, "yyyy-MM-dd")
    var next = Pet.nextActivity(now.getHours(), remembered.mealDate === date, Math.random(),
      idleMonitor.isIdle, actionLength > 1 ? action : "")
    if (action === "sleep" && next.pose !== "eat" && timePeriod !== "night"
        && (focusPending || Pet.musicMode("rest", mediaPlaying, timePeriod) === "start"))
      next = { pose: "rest", ticks: 250 }
    if (next.pose === "eat") {
      if (startCare(true)) return
      next = { pose: "rest", ticks: 250 }
    }
    action = next.pose
    actionLength = next.ticks
    actionTick = 0
  }

  function startCare(dinner) {
    if (!animationRunning || !Store.CareStore.ready || Store.CareStore.away || careState.food <= 50
        || !Store.CareStore.claim(root, "food")) return false
    laserHovered = false
    careDinner = dinner
    walkToBowl()
    return true
  }

  function walkToBowl() {
    startEvent("careTripFood")
    facingLeft = !vertical && bowlLeft
  }

  function syncCare() {
    if (!Store.CareStore.ready) return
    if (!careInitialized) {
      careInitialized = true
      careGone = Store.CareStore.away
      return
    }
    if (Store.CareStore.away && !careGone && action !== "careLeave") {
      Store.CareStore.release(root)
      laserHovered = false
      facingLeft = true
      if (animationRunning) {
        startEvent("careLeave")
        actionLength = 1200
      } else {
        careGone = true
      }
    } else if (!Store.CareStore.away && (careGone || action === "careLeave")) {
      careGone = false
      if (animationRunning) {
        catX = -cat.width - laneX
        facingLeft = false
        startEvent("careReturn")
        actionLength = 1200
      } else {
        catX = 0
        action = "sleep"
        actionTick = 0
        actionLength = 120
      }
    }
  }

  Connections {
    target: Store.CareStore
    function onReadyChanged() { root.syncCare() }
    function onAwayChanged() { root.syncCare() }
  }

  onAnimationRunningChanged: {
    if (!animationRunning && careBusy) {
      Store.CareStore.release(root)
      careGone = Store.CareStore.away
      careDinner = false
      action = "sleep"
      actionTick = 0
      actionLength = 120
      catX = Math.max(0, Math.min(travel, catX))
    }
  }
  onBowlLeftChanged: {
    if (!vertical && (action === "careTripFood" || action === "careEat")) walkToBowl()
  }

  function close() { detailsOpen = false; editingName = false }
  function toggleDetails() {
    detailsOpen = !detailsOpen
    if (detailsOpen) {
      nameError = false
      editingName = false
    }
  }

  function laserHint() {
    if (!laserEnabled) return strings.t("care.laserDisabled")
    if (careGone || Store.CareStore.away) return strings.t("care.laserAway")
    if (vertical || Style.duration(120) <= 0) return strings.t("care.laserUnavailable")
    if (timePeriod === "night") return strings.t("care.laserNight")
    if (!Pet.canLaser(action, timePeriod, visible && !underFullscreen, true,
                      careBusy || pendingPanic || !!pendingPeriodEvent || pendingRecovery))
      return strings.t("care.laserBusy")
    return strings.t("care.laserHint")
  }

  function startEvent(name) {
    finishTurn()
    action = name
    actionTick = 0
    actionLength = name === "wake" || name === "returnWake" ? 30
      : name === "tuck" ? 27
      : name === "sleepPet" ? 30
      : name === "playPet" ? 25
      : name === "returnWalk" ? 35
      : name === "ratChase" ? 36
      : name === "coding" || name === "movie" || name === "gaming" || name === "reading" ? 56
      : name === "chat" ? 28
      : name === "treat" ? 24
      : name === "glance" ? 18 : 24
  }

  function requestCrash() {
    if (careBusy || careGone || Store.CareStore.away) return false
    if (!Pet.canRatChase(action, visible && !underFullscreen, Style.duration(120) > 0)) return false
    startEvent("ratChase")
    return true
  }

  function requestAmbient(name, direction) {
    var now = Date.now()
    if (careGone || Store.CareStore.away || laserActive || !Pet.canAmbient(action,
        visible && !underFullscreen, Style.duration(120) > 0,
        pendingPanic || !!pendingPeriodEvent || pendingRecovery, lastAmbientAt, now, timePeriod)) return false
    saveRestPose()
    lastAmbientAt = now
    if (name === "glance") facingLeft = direction < 0
    startEvent(name)
    return true
  }

  function saveRestPose() {
    resumeAction = action
    resumeTick = actionTick
    resumeLength = Math.max(actionLength, actionTick + 125)
    resumeFacingLeft = facingLeft
  }

  function restoreRestPose() {
    action = resumeAction
    actionTick = resumeTick
    actionLength = resumeLength
    facingLeft = resumeFacingLeft
  }

  function updateListening(now, ticks) {
    var mode = Pet.musicMode(action, mediaPlaying, timePeriod)
    var focused = monitor === Hyprland.focusedMonitor ? focusPending : ""
    var pending = pendingPanic || !!pendingPeriodEvent || pendingRecovery
    if (mode === "keep") {
      // Give a known video app its popcorn reaction without a 30-second delay.
      if (focused && (focused === "movie" || actionTick >= 250) && Pet.canAmbient(resumeAction, visible && !underFullscreen,
          Style.duration(120) > 0, pending, lastAmbientAt, now, timePeriod)) {
        restoreRestPose()
        if (requestAmbient(focused, 0)) focusPending = ""
      } else {
        actionTick += ticks || 1
        return true
      }
    } else if (mode === "stop") {
      restoreRestPose()
    } else if (mode === "start" && !pending) {
      if (focused === "movie" && requestAmbient(focused, 0)) {
        focusPending = ""
        return false
      }
      saveRestPose()
      startEvent("music")
      return true
    }
    if (mode !== "keep" && focused && requestAmbient(focused, 0)) focusPending = ""
    return false
  }

  onWorkspaceIdChanged: {
    var direction = Pet.workspaceDirection(previousWorkspace, workspaceId)
    previousWorkspace = workspaceId
    if (hostReady && direction !== 0) requestAmbient("glance", direction)
  }
  function queueFocusedActivity() {
    focusPending = monitor === Hyprland.focusedMonitor ? focusedActivity : ""
  }
  onFocusedActivityChanged: if (hostReady) queueFocusedActivity()
  onActiveToplevelChanged: if (hostReady) Qt.callLater(queueFocusedActivity)
  onMediaPlayingChanged: if (!mediaPlaying && action === "music") restoreRestPose()

  IdleMonitor {
    id: idleMonitor
    enabled: true
    timeout: 60
    respectInhibitors: true
    onIsIdleChanged: {
      if (isIdle) root.sawIdle = true
      else if (root.sawIdle) {
        root.sawIdle = false
        if (!root.careBusy && !root.careGone && !Store.CareStore.away && Pet.canWakeFromIdle(root.action, root.timePeriod,
            root.visible && !root.underFullscreen, Style.duration(120) > 0,
            !!root.pendingPeriodEvent || root.pendingRecovery))
          root.startEvent("returnWake")
      }
    }
  }

  function petClicked() {
    if (careBusy || careGone || Store.CareStore.away) return
    // A laser can wake a daytime nap without replacing the base action.
    var petPose = action === "sleep" && (laserActive || laserLostFrame >= 0) ? "rest" : action
    laserHovered = false
    laserLostFrame = -1
    var reaction = Pet.clickReaction(petPose, animationRunning, clickCooldown)
    if (reaction) {
      if (reaction === "sleepPet") {
        Store.CareStore.disturbSleep()
        if (Store.CareStore.away) return
        resumeSleepTicks = Math.max(1, actionLength - actionTick)
      }
      clickCooldown = 34
      startEvent(reaction)
    }
  }

  function giveTreatNow() {
    if (careBusy || careGone || !Pet.canStartEvent(action)) return
    if (Store.CareStore.giveTreat() && visible && !underFullscreen && Style.duration(120) > 0)
      startEvent("treat")
  }

  function requestMeow(dnd) {
    var now = Date.now()
    if (careBusy || careGone || Store.CareStore.away || !Pet.canMeow(action, visible && !underFullscreen, Style.duration(120) > 0,
        dnd, !!pendingPeriodEvent || pendingRecovery, lastMeowAt, now)) return false
    if (action === "sleep") {
      resumeSleepTicks = Math.max(1, actionLength - actionTick)
      startEvent("sleepMeow")
    } else {
      startEvent("meow")
    }
    lastMeowAt = now
    return true
  }

  function advanceLaser(pointer) {
    if (Pet.laserMoved(laserAnchor, pointer)) {
      laserAnchor = pointer
      laserStillTicks = 0
    } else if (++laserStillTicks >= 80) {
      // Don't let a parked pointer starve meals or the normal routine.
      laserParkedAt = pointer
      laserHovered = false
      laserLostFrame = 0
      return false
    }

    finishTurn()
    var halfCat = cat.width / 2
    var center = catX + halfCat
    var dot = Pet.laserDotCenter(pointer.x, laneWidth, laserDot.width)
    var target = Math.max(halfCat, Math.min(travel + halfCat, dot))
    var next = Pet.laserStep(center, target, facingLeft, laserStillTicks)
    facingLeft = next.facingLeft
    laserPose = next.pose
    if (next.speed > 0) {
      var dx = Math.min(next.speed, Math.abs(target - center)) * (facingLeft ? -1 : 1)
      catX = Math.max(0, Math.min(travel, catX + dx))
    }
    laserTick++
    if (!laserJoyGranted && laserTick >= 40) {
      laserJoyGranted = true
      Store.CareStore.reward(2, false)
    }
    return true
  }

  function step(ticks) {
    ticks = ticks || 1
    var previous = action
    if (clickCooldown > 0) clickCooldown = Math.max(0, clickCooldown - ticks)
    var now = new Date()
    if (careGone) return
    if (Pet.musicMode(action, mediaPlaying, timePeriod) === "stop") restoreRestPose()

    var wasLaser = laserActive
    var dev = UPower.displayDevice
    var present = !!(dev && dev.isPresent)
    var percent = present ? dev.percentage * 100 : NaN
    var charging = present && dev.state === UPowerDeviceState.Charging
    var gate = Pet.batteryGate(panicArmed, present, percent,
      present && dev.state === UPowerDeviceState.Discharging, charging)
    if (Pet.recoveryEdge(remembered.scared, wasCharging, charging)) {
      pendingRecovery = true
      remembered.scared = false
    } else if (present && percent >= 25 && !charging) {
      remembered.scared = false
    }
    wasCharging = charging
    panicArmed = gate.armed
    var currentPeriod = Pet.period(now.getHours())
    if (currentPeriod !== timePeriod) {
      pendingPeriodEvent = Pet.periodEvent(timePeriod, currentPeriod, now.getHours())
      timePeriod = currentPeriod
      remembered.lastPeriod = currentPeriod
    }
    if (gate.panic) {
      remembered.scared = true
      if (careBusy) pendingPanic = true
      else startEvent("ratChase")
    } else if (!careBusy && pendingPanic) {
      pendingPanic = false
      startEvent("ratChase")
    } else if (!careBusy && Pet.canStartEvent(action) && pendingPeriodEvent) {
      startEvent(pendingPeriodEvent)
      pendingPeriodEvent = ""
    } else if (!careBusy && Pet.canStartEvent(action) && pendingRecovery) {
      startEvent("recover")
      pendingRecovery = false
    } else if (wasLaser && laserActive && advanceLaser(laserPointer)) {
      return
    }

    if (!careBusy && !laserActive && timePeriod !== "night" && Store.CareStore.ready
        && (action === "rest" || action === "boxSit" || action === "music")) {
      var dinner = timePeriod === "evening" && careState.food > 50
        && remembered.mealDate !== Qt.formatDate(now, "yyyy-MM-dd")
      if (dinner || Store.CareStore.due(now.getTime())) startCare(dinner)
    }
    if (updateListening(now.getTime(), ticks)) return

    if (action === "careTripFood") {
      if (vertical || (bowlLeft ? catX <= 0.5 : catX >= travel - 0.5)) {
        catX = bowlLeft ? 0 : travel
        startEvent("careEat")
        actionLength = 34
      } else {
        catX = Math.max(0, Math.min(travel, catX + (bowlLeft ? -0.75 : 0.75)))
        gaitTick++
      }
      return
    } else if (action === "careLeave") {
      catX = Math.max(-cat.width - laneX, catX - 1.4)
      gaitTick++
      if (vertical || catX <= -cat.width - laneX) { careGone = true; action = "sleep"; return }
    } else if (action === "careReturn") {
      catX = Math.min(0, catX + 1.0)
      gaitTick++
      if (vertical || catX >= 0) { catX = 0; chooseActivity(now); return }
    }

    if (turnTicks > 0) {
      turnTicks--
      if (turnTicks === 2) facingLeft = !facingLeft
    } else if (!vertical && (action === "walk" || action === "returnWalk" || action === "panic" || action === "ratChase" || action === "zoomies" ||
        (action === "yarn" && (actionTick % 8 === 3 || actionTick % 8 === 4)) ||
        (action === "butterfly" && (actionTick % 6 === 2 || actionTick % 6 === 3)) ||
        (action === "play" && Pet.playStage(actionTick) === "pounce") ||
        (action === "playPet" && Pet.playPetStage(actionTick) === "petPounce"))) {
      var speed = action === "walk" || action === "returnWalk" ? 0.34
        : action === "yarn" || action === "butterfly" ? 0.65
        : action === "zoomies" ? 2.8
        : action === "panic" || action === "ratChase" ? 2.1
        : action === "playPet" ? [0.8, 1.7, 2.2, 1.7, 0.8][actionTick - 15]
        : [0.8, 1.7, 2.2, 1.7, 0.8][actionTick - 10]
      catX = Math.max(0, Math.min(travel, catX + (facingLeft ? -speed : speed)))
      gaitTick++
      if ((catX <= 0 && facingLeft) || (catX >= travel && !facingLeft)) {
        if (action === "walk") turnTicks = 4
        else facingLeft = !facingLeft
      }
    }
    actionTick += action === previous ? ticks : 1
    if (actionTick >= actionLength) {
      if (action === "careEat") {
        var consumed = Store.CareStore.consume(root, "food")
        if (consumed && careDinner) remembered.mealDate = Qt.formatDate(now, "yyyy-MM-dd")
        careDinner = false
        if (consumed) {
          startEvent("groom")
          actionLength = 36
          return
        }
      }
      if (["pet", "playPet"].indexOf(action) >= 0) Store.CareStore.reward(3, true)
      else if (["play", "yarn", "butterfly", "zoomies"].indexOf(action) >= 0) Store.CareStore.reward(1, false)
      if (Store.CareStore.away) return
      if (action === "glance" || action === "coding" || action === "movie" || action === "gaming" || action === "reading" || action === "chat") {
        restoreRestPose()
      } else if (action === "returnWake") {
        startEvent("returnWalk")
      } else if (action === "yawn") {
        if (Pet.napNext(Math.random()) === "wake") startEvent("wake")
        else { action = "sleep"; actionTick = 0; actionLength = 120 }
      } else if (action === "sleep" && timePeriod === "day" && !idleMonitor.isIdle) {
        startEvent("yawn")
      } else if (action === "sleepPet" || action === "sleepMeow") {
        action = "sleep"
        actionTick = 0
        actionLength = resumeSleepTicks
      } else {
        chooseActivity(now)
      }
    }
  }

  onTravelChanged: {
    var left = action === "careLeave" || action === "careReturn" ? -cat.width - laneX : 0
    catX = action === "careEat" ? (bowlLeft ? 0 : travel) : Math.max(left, Math.min(travel, catX))
  }
  Component.onCompleted: {
    var now = new Date()
    timePeriod = Pet.period(now.getHours())
    pendingPeriodEvent = Pet.periodEvent(remembered.lastPeriod, timePeriod, now.getHours())
    remembered.lastPeriod = timePeriod
    var dev = UPower.displayDevice
    wasCharging = !!(dev && dev.isPresent && dev.state === UPowerDeviceState.Charging)
    chooseActivity(now)
    syncCare()
    previousWorkspace = workspaceId
    hostReady = true
    queueFocusedActivity()
  }
  Component.onDestruction: Store.CareStore.release(root)

  implicitWidth: vertical ? barSize : Style.space(138)
  implicitHeight: vertical ? Style.space(52) : barSize
  clip: true

  Timer {
    readonly property int stride: root.laserActive ? 1 : Pet.tickStride(root.action)
    interval: root.laserActive ? 65 : 120 * stride
    repeat: true
    running: root.animationRunning && !root.careGone
    onTriggered: root.step(stride)
  }

  Commons.Translations { id: strings; directory: Qt.resolvedUrl("../i18n") }

  // Food bowl at the end of the lane.
  Bowl {
    id: bowl
    x: root.vertical ? (root.width - width) / 2 : (root.bowlLeft ? 0 : root.width - width)
    y: root.vertical ? root.height - height : (root.height - height) / 2
    width: Math.min(implicitWidth, root.width)
    height: implicitHeight
    bar: root.bar
    care: root.careState
    ready: Store.CareStore.ready
    failed: Store.CareStore.failed
    z: 5
    onRefill: Store.CareStore.refill("food")
    onOpenDetails: root.toggleDetails()
  }

  // Keep the keyboard panel and its contents out of memory while closed.
  Loader {
    id: cardLoader
    active: false
    sourceComponent: careCard
  }

  Timer {
    id: releaseCard
    interval: Math.max(1, Style.duration(240))
    onTriggered: cardLoader.active = false
  }

  onDetailsOpenChanged: {
    if (detailsOpen) {
      releaseCard.stop()
      cardLoader.active = true
    } else if (cardLoader.active) {
      releaseCard.restart()
    }
  }

  property Component careCard: KeyboardPanel {
    id: details
    anchorItem: bowl
    owner: root
    bar: root.bar
    open: root.detailsOpen
    focusTarget: root.editingName ? nameInput : careColumn
    contentWidth: details.fittedContentWidth(Style.space(254))
    contentHeight: details.fittedContentHeight(careColumn.implicitHeight)

    Column {
      id: careColumn
      width: parent.width
      spacing: Style.space(8)
      focus: true
      Keys.onEscapePressed: function(event) { root.close(); event.accepted = true }

      // Click the name to edit it without adding a permanent text field.
      Row {
        width: parent.width
        spacing: Style.space(6)
        Item {
          width: Math.max(0, parent.width - moodPill.width - Style.space(6))
          height: Math.max(nameLabel.implicitHeight, nameInput.implicitHeight)
          anchors.verticalCenter: parent.verticalCenter

          Text {
            id: nameLabel
            visible: !root.editingName
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.verticalCenter: parent.verticalCenter
            textFormat: Text.PlainText
            text: root.careState.name
            color: Commons.Color.popups.text
            font.family: Style.font.family
            font.pixelSize: Style.font.subtitle
            font.bold: true
            elide: Text.ElideRight
            MouseArea {
              anchors.fill: parent
              cursorShape: Qt.PointingHandCursor
              onClicked: {
                if (!Store.CareStore.ready) return
                root.nameError = false
                nameInput.text = root.careState.name
                root.editingName = true
                nameInput.forceActiveFocus()
                nameInput.selectAll()
              }
            }
          }

          TextField {
            id: nameInput
            visible: root.editingName
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.verticalCenter: parent.verticalCenter
            enabled: Store.CareStore.ready
            maximumLength: 48
            placeholderText: strings.t("care.nameHint")
            onAccepted: {
              root.nameError = !Store.CareStore.rename(text)
              if (!root.nameError) {
                text = root.careState.name
                root.editingName = false
              }
            }
            Keys.onEscapePressed: function(event) {
              root.nameError = false
              root.editingName = false
              event.accepted = true
            }
          }
        }
        Rectangle {
          id: moodPill
          width: moodText.implicitWidth + Style.space(12)
          height: moodText.implicitHeight + Style.space(4)
          radius: height / 2
          color: Store.CareStore.away ? Commons.Color.urgent : Qt.rgba(0.85, 0.74, 0.55, 0.22)
          anchors.verticalCenter: parent.verticalCenter
          Text {
            id: moodText
            anchors.centerIn: parent
            textFormat: Text.PlainText
            text: strings.t("mood." + Care.mood(root.careState))
            color: Store.CareStore.away ? Commons.Color.background : Commons.Color.popups.text
            font.family: Style.font.family
            font.pixelSize: Style.font.caption
            font.bold: true
          }
        }
      }

      // Visual progress bars for food and happiness.
      Repeater {
        model: [
          { key: "food", label: strings.t("care.foodLabel"), val: root.careState.food, col: "#e09f5a" },
          { key: "happiness", label: strings.t("care.happiness"), val: Math.max(0, root.careState.happiness), col: "#ff6b81" }
        ]
        delegate: Column {
          required property var modelData
          width: careColumn.width
          spacing: Style.space(2)
          Row {
            width: parent.width
            Text {
              width: parent.width / 2
              textFormat: Text.PlainText
              text: modelData.label
              color: Qt.alpha(Commons.Color.popups.text, 0.85)
              font.family: Style.font.family
              font.pixelSize: Style.font.caption
            }
            Text {
              width: parent.width / 2
              horizontalAlignment: Text.AlignRight
              textFormat: Text.PlainText
              text: Commons.I18n.formatNumber(Math.round(modelData.val)) + "%"
              color: Commons.Color.popups.text
              font.family: Style.font.family
              font.pixelSize: Style.font.caption
              font.bold: true
            }
          }
          Rectangle {
            width: parent.width
            height: 6
            radius: 3
            color: Qt.alpha(Commons.Color.popups.text, 0.14)
            Rectangle {
              width: parent.width * Math.max(0, Math.min(1, modelData.val / 100))
              height: parent.height
              radius: 3
              color: modelData.col
            }
          }
        }
      }

      // Away / Unavailable banner (only shown when relevant)
      Text {
        visible: !Store.CareStore.ready || Store.CareStore.away
        width: parent.width
        wrapMode: Text.WordWrap
        textFormat: Text.PlainText
        text: !Store.CareStore.ready ? strings.t(Store.CareStore.failed ? "care.unavailable" : "care.loading")
          : strings.t("care.away")
        color: Commons.Color.warning
        font.family: Style.font.family
        font.pixelSize: Style.font.caption
      }

      // Quick care actions.
      Grid {
        width: parent.width
        columns: 2
        topPadding: Style.space(6)
        spacing: Style.space(4)
        Repeater {
          model: [
            { label: strings.t("care.refillFood"), act: "food" },
            { label: strings.t("care.petBtn"), act: "pet" },
            { label: strings.t("care.treatBtn"), act: "treat" },
            { act: "laser" }
          ]
          delegate: Button {
            required property var modelData
            width: (careColumn.width - Style.space(4)) / 2
            height: Style.space(26)
            text: modelData.act === "laser"
              ? strings.t(root.laserEnabled ? "care.laserOn" : "care.laserOff") : modelData.label
            tooltipText: modelData.act === "laser" ? root.laserHint() : ""
            selected: modelData.act === "laser" && root.laserEnabled
            fontSize: Style.font.caption
            foreground: Commons.Color.popups.text
            background: Qt.alpha(foreground, 0.09)
            focusable: true
            onClicked: {
              if (modelData.act === "food") Store.CareStore.refill("food")
              else if (modelData.act === "pet") root.petClicked()
              else if (modelData.act === "treat") root.giveTreatNow()
              else if (modelData.act === "laser") root.laserEnabled = !root.laserEnabled
            }
          }
        }
      }

      Text {
        visible: root.nameError
        width: parent.width
        wrapMode: Text.WordWrap
        textFormat: Text.PlainText
        text: strings.t("care.invalidName")
        color: Commons.Color.urgent
        font.family: Style.font.family
        font.pixelSize: Style.font.caption
      }
    }
  }

  // Scurrying rat sprite darting ahead during crash / low-battery ratChase
  Item {
    id: ratShape
    visible: root.action === "ratChase" && !root.vertical
    width: root.catHeight * 0.9
    height: root.catHeight
    x: root.ratX
    y: (root.height - height) / 2

    Shape {
      width: Frames.VIEWBOX_WIDTH
      height: Frames.VIEWBOX_HEIGHT
      preferredRendererType: Shape.CurveRenderer
      antialiasing: true
      transform: [
        Scale {
          origin.x: Frames.VIEWBOX_WIDTH / 2
          xScale: root.facingLeft ? -1 : 1
        },
        Scale { xScale: ratShape.width / Frames.VIEWBOX_WIDTH; yScale: ratShape.height / Frames.VIEWBOX_HEIGHT }
      ]
      ShapePath {
        fillColor: "#a5aebe"
        strokeWidth: 0
        PathSvg { path: ratShape.visible ? Frames.rat(Math.floor(root.actionTick / 2)) : "" }
      }
    }

    Behavior on x {
      NumberAnimation { duration: Style.duration(120); easing.type: Easing.Linear }
    }
  }

  CatIcon {
    id: cat
    visible: !root.careGone
    iconSize: root.catHeight
    x: root.laneX + (root.vertical ? (root.width - width) / 2 : (root.action === "careLeave" || root.action === "careReturn"
      ? Math.max(-width - root.laneX, Math.min(root.travel, root.catX)) : Math.max(0, Math.min(root.travel, root.catX))))
    y: root.vertical ? Math.max(0, (root.height - bowl.height - height) / 2) : (root.height - height) / 2
    pose: root.displayPose
    frameIndex: root.laserActive
      ? (root.laserPose === "laserChase" ? root.laserTick : Math.floor(root.laserTick / 2))
      : root.laserLostFrame >= 0 ? root.laserLostFrame * 4
      : root.action === "walk" || root.action === "returnWalk" || root.action === "careTripFood"
        || root.action === "careLeave" || root.action === "careReturn" ? Pet.walkFrame(root.gaitTick)
      : root.action === "panic" || root.action === "ratChase" || root.action === "zoomies" ? root.gaitTick
      : root.action === "rest" ? 0
      : root.action === "music" ? Math.floor(root.actionTick / 7) % 12
      : Math.floor(root.actionTick / (root.action === "sleep" ? 20 : root.action === "boxSit" ? 18 : 2))
    mirrored: root.facingLeft
    iconColor: root.catColor !== "" ? root.catColor : (root.bar ? root.bar.barForeground : Commons.Color.foreground)
    detailColor: root.catColor !== "" ? Appearance.contrastInk(root.catColor) : Commons.Color.background
    lookDirection: hover.hovered && !root.laserActive && Style.duration(120) > 0
      && (root.action === "walk" || root.action === "groom")
      ? (hover.point.position.x < width / 2 ? -1 : 1) * (root.facingLeft ? -1 : 1) : 0

    HoverHandler { id: hover; acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad }

    WidgetButton {
      anchors.fill: parent
      bar: root.bar
      labelVisible: false
      hasVisualContent: true
      onPressed: function(button) {
        if (button === Qt.RightButton) { root.toggleDetails(); return }
        if (button !== Qt.LeftButton) return
        root.petClicked()
      }
    }

    Behavior on x {
      NumberAnimation { duration: Style.duration(root.laserActive ? 65 : 120); easing.type: Easing.Linear }
    }
  }

  // Observe the pet lane without grabbing presses from the bar.
  Item {
    x: root.laneX
    width: root.laneWidth
    height: root.height
    HoverHandler {
      id: laserHover
      acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad
      onHoveredChanged: if (!hovered) {
        if (root.laserHovered && root.laserAllowed) root.laserLostFrame = 0
        root.laserHovered = false
        root.laserParkedAt = null
      }
    }
  }
  Timer {
    interval: 420
    running: root.laserAllowed && laserHover.hovered && !root.laserHovered
      && (!root.laserParkedAt || Pet.laserMoved(root.laserParkedAt, root.laserPointer))
    onTriggered: {
      root.laserParkedAt = null
      root.laserAnchor = root.laserPointer
      root.laserStillTicks = 0
      root.laserTick = 0
      root.laserJoyGranted = false
      root.laserPose = "laserStalk"
      root.laserLostFrame = -1
      root.laserHovered = true
    }
  }
  Timer {
    interval: 210
    repeat: true
    running: root.laserLostFrame >= 0
    onTriggered: root.laserLostFrame = root.laserLostFrame < 2 ? root.laserLostFrame + 1 : -1
  }

  // Glowing red laser dot dynamically replacing the cursor tip in the pet lane
  Item {
    id: laserDot
    visible: root.laserActive && width > 0
    x: root.laneX + Pet.laserDotCenter(root.laserPointer.x, root.laneWidth, width) - width / 2
    y: Math.max(0, Math.min(root.height - height, root.laserPointer.y - height / 2))
    width: Math.min(12, root.laneWidth, root.height)
    height: width
    z: 10

    Rectangle {
      anchors.centerIn: parent
      anchors.fill: parent
      radius: width / 2
      color: "#55ff1e2d"
    }
    Rectangle {
      anchors.centerIn: parent
      width: Math.min(5, parent.width)
      height: width
      radius: width / 2
      color: "#ff2a38"
      border.width: 1
      border.color: "#ff9aa2"
    }
  }
}
