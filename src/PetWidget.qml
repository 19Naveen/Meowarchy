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
import "core/Weather.js" as Weather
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
  readonly property bool testDaytime: timePeriod === "night" && Store.Moments.wakeTestActive
  readonly property string playPeriod: testDaytime ? "day" : timePeriod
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
  property real lastLaserRewardAt: -1
  property bool hungryCueShown: false
  property real idleSince: 0
  property real greetingTarget: -1

  readonly property var careState: Store.CareStore.data
  onCareStateChanged: if (careState.food > 40) hungryCueShown = false
  readonly property bool eyesCovered: visible && !underFullscreen
    && (Store.Moments.privacy || Store.Moments.cameraToken !== 0)
  readonly property bool cameraPeeking: animationRunning && Store.Moments.cameraPeek
  // ~/.config/omarchy/meowarchy/settings.json wins; the older bar setting is the fallback.
  function option(name, fallback) {
    const mine = Store.UserConfig.settings
    return mine && mine[name] !== undefined ? mine[name] : setting(name, fallback)
  }
  readonly property string catColor: Appearance.normalizeHex(option("catColor", ""))
  readonly property bool bowlLeft: {
    var value = option("bowlLeft", false)
    return value === true || value === "true" || value === 1 || value === "1"
  }
  readonly property bool careBusy: action === "careTripFood" || action === "careEat"
    || action === "careLeave" || action === "careReturn"
  readonly property bool animationRunning: visible && !underFullscreen && Style.duration(120) > 0
  readonly property string seasonOption: {
    var override = Store.Moments.weatherOverride
    if (override !== "") return Weather.normalizeSeason(override) || "auto"
    var val = option("season", "auto")
    return val === false ? "off" : (Weather.normalizeSeason(String(val || "auto")) || "auto")
  }
  readonly property var weatherScene: Weather.resolveTheme(Store.WeatherStore.data, seasonOption, new Date().getMonth())
  readonly property string weatherTheme: weatherScene.theme
  property string lastWeatherTheme: "none"
  onSeasonOptionChanged: Store.WeatherStore.setAuto(root, seasonOption === "auto")

  onWeatherThemeChanged: {
    const prev = lastWeatherTheme
    lastWeatherTheme = weatherTheme
    if (!hostReady || careBusy || careGone || laserActive || Store.CareStore.away) return
    const reaction = Pet.weatherReaction(prev, weatherTheme, action, playPeriod,
      visible && !underFullscreen, Style.duration(120) > 0,
      pendingPanic || !!pendingPeriodEvent || pendingRecovery)
    if (!reaction) return
    if (reaction === "boxSit") {
      finishTurn()
      groomPause.stop()
      action = "boxSit"
      actionTick = 0
      actionLength = 150
    } else if (reaction === "sleep") {
      finishTurn()
      groomPause.stop()
      action = "sleep"
      actionTick = 0
      actionLength = 320
    } else {
      startEvent(reaction)
      actionLength = reaction === "butterfly" ? 40 : 27
    }
  }

  property int previousWorkspace: 0
  readonly property var activeToplevel: Hyprland.activeToplevel
  readonly property string focusedWindowClass: activeToplevel
    ? (activeToplevel.lastIpcObject && activeToplevel.lastIpcObject.class ? activeToplevel.lastIpcObject.class
      : activeToplevel.wayland && activeToplevel.wayland.appId ? activeToplevel.wayland.appId : "") : ""
  readonly property string focusedActivity: Pet.windowActivity(focusedWindowClass, Store.UserConfig.rules)

  property bool hostReady: false
  property string focusPending: ""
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
  property int laserWindup: 0
  property int laserAirTicks: 0
  property int laserLandTicks: 0
  property bool laserSurprised: false
  // Where her box was when the laser pulled her out of it; -1 when she is not away from it.
  property real boxHomeX: -1
  property bool boxHomeLeft: false
  readonly property bool returningToBox: action === "boxSit" && boxHomeX >= 0 && !laserActive && laserLostFrame < 0
  onLaserActiveChanged: if (laserActive && action === "boxSit" && boxHomeX < 0) {
    boxHomeX = catX
    boxHomeLeft = facingLeft
  }
  onActionChanged: {
    if (action !== "boxSit") boxHomeX = -1
    notedMoments = ({})
  }

  // Theme switches recolour the bar: she startles, shakes, then likes her new look.
  // Armed a few seconds after start so the palette loading at login doesn't count.
  readonly property string themeKey: "" + Commons.Color.foreground + Commons.Color.background + Commons.Color.accent
  property bool themeArmed: false
  onThemeKeyChanged: if (themeArmed) themeSettle.restart()
  Timer { id: themeArm; interval: 5000; onTriggered: root.themeArmed = true }
  Timer { id: themeSettle; interval: 400; onTriggered: root.startleAtTheme() }
  function startleAtTheme() {
    if (!animationRunning || careBusy || careGone || Store.CareStore.away || laserActive || eyesCovered
        || action === "sleep" || timePeriod === "night" || !Pet.canStartEvent(action)) return
    saveRestPose()
    startEvent("themeShake")
  }

  // A workspace switch from rest starts with a short dash toward the new side.
  property bool glanceScamper: false
  readonly property int scamperTicks: 6

  // Rare moments for her album, recorded once per occurrence.
  property var notedMoments: ({})
  function noteMoment(key) {
    if (notedMoments[key]) return
    notedMoments[key] = true
    Store.CareStore.recordMoment(key)
  }
  function forgetMoments(keys) { for (var k of keys) delete notedMoments[k] }
  function trackMoments() {
    if (!hostReady || careGone) return
    var p = cat.pose, f = cat.frameIndex
    // A new laser chase or a dreamless stretch of sleep can earn those moments again.
    if (p === "laserChase" || p === "laserStalk") forgetMoments(["laserCatch", "laserMystery", "laserSkid"])
    var key = Frames.momentFor(p, f)
    if (key) noteMoment(key)
    else if (p === "sleep") forgetMoments(["dreamFish", "dreamYarn"])
  }
  property string albumHover: ""
  // The Moments section of the pet card is an accordion: closed by default, remembered for the session.
  property bool albumOpen: false
  // Groups inside Moments are accordions too; reassign the object so bindings update.
  property var albumGroupsOpen: ({})
  function toggleAlbumGroup(id) {
    var next = Object.assign({}, albumGroupsOpen)
    next[id] = !next[id]
    albumGroupsOpen = next
  }
  property real laserAim: 0
  property bool laserCanCatch: true
  readonly property bool laserAllowed: laserEnabled && !detailsOpen && !eyesCovered && !cameraPeeking
    && !vertical && !careBusy && !careGone && !Store.CareStore.away && action !== "sleep"
    && Pet.canLaser(action, playPeriod, visible && !underFullscreen, Style.duration(120) > 0,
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
  readonly property string desiredMediaPose: {
    var rules = Store.UserConfig.rules
    var players = Mpris.players ? Mpris.players.values : []
    var playing = false
    var videoPlayers = []
    for (let i = 0; i < players.length; i++) {
      const player = players[i]
      if (!player || !player.isPlaying) continue
      playing = true
      const video = Pet.videoPlayer(player.desktopEntry, rules) || Pet.videoPlayer(player.dbusName, rules)
        || Pet.videoPlayer(player.identity, rules)
        || (Pet.browserVideo([player.desktopEntry, player.dbusName, player.identity],
          player.metadata ? player.metadata["xesam:url"] : "", rules) ? "browser" : "")
      if (video) videoPlayers.push(video)
    }
    return Pet.mediaPose(playing, monitor === Hyprland.focusedMonitor ? focusedWindowClass : "", videoPlayers, playPeriod, rules)
  }
  // With the bowl on the right the lane starts one moon-width in, so the night sky reads
  // moon/sun, then Kitty, then the stars, then the bowl. With the bowl on the left the lane
  // starts after the bowl and the moon/sun takes the far right edge instead.
  readonly property real laneX: vertical ? 0 : bowlLeft ? Math.min(width, bowl.width + Style.space(2)) : Style.space(13)
  readonly property real laneWidth: vertical ? width : Math.max(0, width - bowl.width - Style.space(2) - (bowlLeft ? 0 : Style.space(13)))
  readonly property real catHeight: Math.max(0, Math.min(Style.space(16), (vertical ? height - bowl.height : height) - 2, width * 0.75))
  readonly property real travel: Math.max(0, laneWidth - cat.width)
  readonly property string displayPose: eyesCovered ? (Store.Moments.privacy ? "privacy" : "cameraShy")
    : cameraPeeking ? "cameraShy"
    : laserActive ? laserPose
    : laserLostFrame >= 0 ? "laserLost"
    : returningToBox ? "walk"
    : action === "glance" && glanceScamper && actionTick < scamperTicks ? "scamper"
    : action === "sleep" && napFlinch.running ? "napTwitch"
    : action === "groom" && groomPause.running ? "groomPause"
    : action === "refillWalk" ? "walk"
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
    property string configNameApplied: ""
    property string configLaserApplied: ""
  }

  function finishTurn() {
    if (turnTicks > 2) facingLeft = !facingLeft
    turnTicks = 0
  }

  function chooseActivity(now) {
    finishTurn()
    if (Store.CareStore.away) { careGone = true; action = "sleep"; return }
    if (testDaytime) {
      startEvent("rest")
      actionLength = 250
      return
    }
    var date = Qt.formatDate(now, "yyyy-MM-dd")
    var next = Pet.nextActivity(now.getHours(), remembered.mealDate === date, Math.random(),
      idleMonitor.isIdle, actionLength > 1 ? action : "", weatherTheme)
    if (action === "sleep" && next.pose !== "eat" && timePeriod !== "night"
        && (focusPending || desiredMediaPose))
      next = { pose: "rest", ticks: 250 }
    if (next.pose === "eat") {
      if (startCare(true)) return
      next = { pose: "rest", ticks: 250 }
    }
    action = next.pose
    actionLength = next.ticks
    actionTick = 0
  }

  onTestDaytimeChanged: {
    if (!hostReady || careBusy || careGone || Store.CareStore.away) return
    if (testDaytime) {
      if (pendingPeriodEvent === "tuck") pendingPeriodEvent = ""
      if (["sleep", "tuck", "sleepPet", "sleepMeow", "yawn"].includes(action)) chooseActivity(new Date())
    } else if (timePeriod === "night") {
      startEvent("sleep")
      actionLength = 500
    }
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

  function mealDue(now) {
    if (!Store.CareStore.ready || timePeriod === "night" || careState.food <= 50) return ""
    if (timePeriod === "evening" && remembered.mealDate !== Qt.formatDate(now, "yyyy-MM-dd")) return "dinner"
    return Store.CareStore.due(now.getTime())
  }

  function refillBowl() {
    if (!Store.CareStore.refill("food")) return
    if (!animationRunning || eyesCovered || laserActive || careGone
        || !["rest", "boxSit", "walk", "movie", "music"].includes(action)) return
    startEvent("refillAlert")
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

  function syncConfigSettings() {
    if (!Store.UserConfig.loaded) return
    const rawName = Store.UserConfig.settings && Store.UserConfig.settings.name
    const cleanName = typeof rawName === "string" ? Care.cleanName(rawName) : ""
    if (cleanName && cleanName !== remembered.configNameApplied && Store.CareStore.ready) {
      if (Store.CareStore.rename(cleanName)) remembered.configNameApplied = cleanName
    } else if (!cleanName) {
      remembered.configNameApplied = ""
    }
    const rawLaser = Store.UserConfig.settings ? Store.UserConfig.settings.laserEnabled : undefined
    const laserKey = rawLaser === true || rawLaser === "true" ? "true"
      : rawLaser === false || rawLaser === "false" ? "false" : ""
    if (laserKey && laserKey !== remembered.configLaserApplied) {
      remembered.configLaserApplied = laserKey
      laserEnabled = laserKey === "true"
    } else if (!laserKey) {
      remembered.configLaserApplied = ""
    }
  }

  Connections {
    target: Store.CareStore
    function onReadyChanged() { root.syncCare(); root.syncConfigSettings() }
    function onAwayChanged() { root.syncCare() }
  }
  Connections {
    target: Store.UserConfig
    function onLoadedChanged() { root.syncConfigSettings() }
    function onSettingsChanged() { root.syncConfigSettings() }
  }

  onAnimationRunningChanged: {
    if (!animationRunning) {
      napFlinch.stop()
      groomPause.stop()
    }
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
    if (playPeriod === "night") return strings.t("care.laserNight")
    if (action === "sleep") return strings.t("care.laserSleep")
    if (eyesCovered || !Pet.canLaser(action, playPeriod, visible && !underFullscreen, true,
                      careBusy || pendingPanic || !!pendingPeriodEvent || pendingRecovery))
      return strings.t("care.laserBusy")
    return strings.t("care.laserHint")
  }

  function startEvent(name) {
    finishTurn()
    groomPause.stop()
    action = name
    actionTick = 0
    actionLength = name === "wake" || name === "returnWake" ? 30
      : name === "tuck" ? 27
      : name === "sleepPet" ? 30
      : name === "playPet" ? 25
      : name === "returnWalk" ? 35
      : name === "ratChase" ? 36
      : name === "coding" || name === "writing" || name === "gaming" || name === "reading" ? 100
      : name === "refillAlert" || name === "idleBlink" ? 8
      : name === "sniffBowl" || name === "mediaOff" || name === "hungryMeow" ? 12
      : name === "chat" ? 50
      : name === "treat" ? 40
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
    if (careGone || Store.CareStore.away || laserActive || returningToBox || !Pet.canAmbient(action,
        visible && !underFullscreen, Style.duration(120) > 0,
        pendingPanic || !!pendingPeriodEvent || pendingRecovery, lastAmbientAt, now, playPeriod)) return false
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

  function updateListening(desired, now, ticks) {
    var focused = monitor !== Hyprland.focusedMonitor ? "" : focusPending
      || (Pet.focusRepeat(focusedActivity, lastAmbientAt, now) ? focusedActivity : "")
    var pending = pendingPanic || !!pendingPeriodEvent || pendingRecovery
    if (action === "music" || action === "movie") {
      if (!desired) {
        if (action === "music" && !pending && playPeriod !== "night") startEvent("mediaOff")
        else restoreRestPose()
        return false
      }
      if (action !== desired) {
        startEvent(desired)
        return true
      }
      // Give other focused apps an occasional turn while Kitty listens.
      if (action === "music" && focused && actionTick >= 250 && Pet.canAmbient(resumeAction,
          visible && !underFullscreen, Style.duration(120) > 0, pending, lastAmbientAt, now, playPeriod)) {
        restoreRestPose()
        if (requestAmbient(focused, 0)) focusPending = ""
        return false
      } else {
        actionTick += ticks
        return true
      }
    }
    if (desired && !pending && ["rest", "boxSit", "mediaOff"].includes(action)) {
      if (action !== "mediaOff") saveRestPose()
      startEvent(desired)
      return true
    }
    if (focused && requestAmbient(focused, 0)) focusPending = ""
    return false
  }

  onWorkspaceIdChanged: {
    var direction = Pet.workspaceDirection(previousWorkspace, workspaceId)
    previousWorkspace = workspaceId
    if (hostReady && direction !== 0 && requestAmbient("glance", direction)) {
      glanceScamper = !vertical && resumeAction === "rest"
      if (glanceScamper) actionLength += scamperTicks
    }
  }
  function queueFocusedActivity() {
    focusPending = monitor === Hyprland.focusedMonitor && focusedActivity !== "movie" ? focusedActivity : ""
  }
  onFocusedActivityChanged: if (hostReady) queueFocusedActivity()
  onActiveToplevelChanged: if (hostReady) Qt.callLater(queueFocusedActivity)

  IdleMonitor {
    id: idleMonitor
    enabled: true
    timeout: 60
    respectInhibitors: true
    onIsIdleChanged: {
      if (isIdle) root.idleSince = Date.now() - timeout * 1000
      else if (root.idleSince) {
        const greeting = Pet.idleGreeting(Math.max(0, Date.now() - root.idleSince))
        root.idleSince = 0
        if (!root.careBusy && !root.careGone && !Store.CareStore.away && Pet.canWakeFromIdle(root.action, root.playPeriod,
            root.visible && !root.underFullscreen, Style.duration(120) > 0,
            !!root.pendingPeriodEvent || root.pendingRecovery || root.pendingPanic)) {
          if (greeting === "idleBlink") root.saveRestPose()
          root.startEvent(greeting)
        }
      }
    }
  }

  function petClicked() {
    if (careBusy || careGone || eyesCovered || Store.CareStore.away) return
    if (action === "groom") {
      if (animationRunning && !groomPause.running) groomPause.start()
      return
    }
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
      laserCanCatch = true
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
    if (laserAirTicks > 0) {
      catX = Math.max(0, Math.min(travel, catX + (laserAim - center) / laserAirTicks))
      if (--laserAirTicks === 0) {
        laserPose = Pet.laserOutcome(catX + halfCat, target, 0)
        laserLandTicks = laserPose === "laserCatch" ? 18 : 6
        laserSurprised = false
      }
    } else if (laserLandTicks > 0) {
      if (laserPose === "laserMiss" && laserLandTicks >= 4)
        catX = Math.max(0, Math.min(travel, catX + (facingLeft ? -1 : 1)))
      // Halfway through the catch she checks under her paw, but only if the dot moved away.
      if (laserPose === "laserCatch" && !laserSurprised && laserLandTicks <= 9 && Pet.laserGone(center, dot, facingLeft))
        laserSurprised = true
      laserLandTicks--
    } else {
      const next = Pet.laserStep(center, target, facingLeft, laserStillTicks)
      facingLeft = next.facingLeft
      if (next.pose === "laserChase") laserWindup = 0
      else laserWindup++
      if (laserCanCatch && (next.pose === "laserPounce" ||
            (next.pose === "laserStalk" && laserWindup >= 4) ||
            (next.pose === "laserSwat" && laserStillTicks >= 5))) {
        laserCanCatch = false
        laserWindup = 0
        laserAim = target
        laserAirTicks = 4
        laserPose = "laserPounce"
      } else {
        laserPose = next.pose === "laserPounce" ? "laserStalk" : next.pose
        if (next.speed > 0) {
          const dx = Math.min(next.speed, Math.abs(target - center)) * (facingLeft ? -1 : 1)
          catX = Math.max(0, Math.min(travel, catX + dx))
        }
      }
    }
    laserTick++
    if (!laserJoyGranted && laserTick >= 40) {
      laserJoyGranted = true
      const now = Date.now()
      if (!testDaytime && (lastLaserRewardAt < 0 || now - lastLaserRewardAt >= 60000)) {
        lastLaserRewardAt = now
        Store.CareStore.reward(2, false)
      }
    }
    return true
  }

  function step(ticks, now) {
    ticks = ticks || 1
    var previous = action
    if (clickCooldown > 0) clickCooldown = Math.max(0, clickCooldown - ticks)
    now = now || new Date()
    if (careGone) return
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

    if (!careBusy && !laserActive && ["rest", "boxSit", "music", "movie"].includes(action)) {
      const meal = mealDue(now)
      if (meal) startCare(meal === "dinner")
      else if (!hungryCueShown && timePeriod !== "night" && !eyesCovered
          && Store.CareStore.ready && careState.food <= 40 && ["rest", "boxSit"].includes(action)
          && monitor === Hyprland.focusedMonitor) {
        hungryCueShown = true
        startEvent("hungryMeow")
        facingLeft = !vertical && bowlLeft
      }
    }
    if (updateListening(desiredMediaPose, now.getTime(), ticks)) return
    if (action === "groom" && groomPause.running) return
    if (action === "glance" && glanceScamper && actionTick < scamperTicks && !laserActive) {
      catX = Math.max(0, Math.min(travel, catX + (facingLeft ? -1.6 : 1.6)))
      gaitTick++
    }
    if (returningToBox) {
      const homeDistance = boxHomeX - catX
      if (vertical || Math.abs(homeDistance) <= 0.9) {
        catX = boxHomeX
        facingLeft = boxHomeLeft
        boxHomeX = -1
        actionTick = 0  // hop back in: the box story starts over
        actionLength = Math.max(actionLength, 140)
      } else {
        facingLeft = homeDistance < 0
        catX += facingLeft ? -0.9 : 0.9
        gaitTick++
      }
      return
    }

    if (action === "careTripFood") {
      if (vertical || (bowlLeft ? catX <= 0.5 : catX >= travel - 0.5)) {
        catX = bowlLeft ? 0 : travel
        startEvent("careEat")
        actionLength = 84
      } else {
        catX = Math.max(0, Math.min(travel, catX + (bowlLeft ? -0.75 : 0.75)))
        gaitTick++
      }
      return
    } else if (action === "refillWalk") {
      facingLeft = !vertical && bowlLeft
      const bowlTarget = bowlLeft ? 0 : travel
      catX = Math.max(0, Math.min(travel, catX))
      if (vertical || Math.abs(bowlTarget - catX) <= 1.2) {
        catX = bowlTarget
        startEvent("sniffBowl")
      } else {
        catX += bowlLeft ? -1.2 : 1.2
        gaitTick++
      }
      return
    } else if (action === "returnWalk" && greetingTarget >= 0) {
      const greetingDistance = Math.min(greetingTarget, travel) - catX
      if (Math.abs(greetingDistance) <= 0.5) {
        greetingTarget = -1
        chooseActivity(now)
      } else {
        facingLeft = greetingDistance < 0
        catX += facingLeft ? -0.5 : 0.5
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
        (action === "butterfly" && actionTick < 16 && (actionTick % 6 === 2 || actionTick % 6 === 3)) ||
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
      if (!testDaytime) {
        if (["pet", "playPet"].indexOf(action) >= 0) Store.CareStore.reward(3, true)
        else if (["play", "yarn", "butterfly", "zoomies"].indexOf(action) >= 0) Store.CareStore.reward(1, false)
      }
      if (Store.CareStore.away) return
      if (["glance", "coding", "writing", "gaming", "reading", "chat", "mediaOff", "idleBlink", "themeShake"].includes(action)) {
        restoreRestPose()
      } else if (action === "refillAlert") {
        startEvent("refillWalk")
      } else if (action === "sniffBowl") {
        const refillMeal = mealDue(now)
        if (!refillMeal || !startCare(refillMeal === "dinner")) chooseActivity(now)
      } else if (action === "returnWake") {
        greetingTarget = !vertical && laserHover.hovered ? Math.max(0, laserPointer.x - cat.width / 2) : -1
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
    pendingPeriodEvent = testDaytime ? "" : Pet.periodEvent(remembered.lastPeriod, timePeriod, now.getHours())
    remembered.lastPeriod = timePeriod
    var dev = UPower.displayDevice
    wasCharging = !!(dev && dev.isPresent && dev.state === UPowerDeviceState.Charging)
    chooseActivity(now)
    syncCare()
    syncConfigSettings()
    Store.WeatherStore.setAuto(root, seasonOption === "auto")
    previousWorkspace = workspaceId
    lastWeatherTheme = weatherTheme
    hostReady = true
    themeArm.restart()
    queueFocusedActivity()
  }
  Component.onDestruction: {
    Store.WeatherStore.setAuto(root, false)
    Store.CareStore.release(root)
  }

  implicitWidth: vertical ? barSize : Style.space(138)
  implicitHeight: vertical ? Style.space(52) : barSize
  clip: true

  Timer {
    readonly property int stride: root.laserActive || root.returningToBox ? 1 : Pet.tickStride(root.action)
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
    onRefill: root.refillBowl()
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

      Text {
        visible: root.weatherTheme !== "none"
        width: parent.width
        textFormat: Text.PlainText
        text: {
          var label = strings.t("weather." + root.weatherTheme)
          var temp = Store.Moments.weatherOverride === "" && Store.WeatherStore.data.tempText
            ? " \u00b7 " + Store.WeatherStore.data.tempText : ""
          return label + temp
        }
        color: Qt.alpha(Commons.Color.popups.text, 0.72)
        font.family: Style.font.family
        font.pixelSize: Style.font.caption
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
              if (modelData.act === "food") root.refillBowl()
              else if (modelData.act === "pet") root.petClicked()
              else if (modelData.act === "treat") root.giveTreatNow()
              else if (modelData.act === "laser") root.laserEnabled = !root.laserEnabled
            }
          }
        }
      }

      // Moment album: rare things she has done, drawn with her real art; unseen ones stay faded.
      // An accordion: the header shows the count and toggles the tiles.
      Column {
        id: album
        width: parent.width
        spacing: Style.space(4)
        topPadding: Style.space(4)
        readonly property var moments: root.careState.moments || ({})
        readonly property var keys: Care.MOMENT_KEYS
        readonly property int found: keys.filter(function(k) { return !!moments[k] }).length
        readonly property string foundText: strings.t("care.momentsFound").replace("%1", Commons.I18n.formatNumber(found))
          .replace("%2", Commons.I18n.formatNumber(keys.length))
        Rectangle {
          id: albumHeader
          width: parent.width
          height: albumHeaderRow.implicitHeight + Style.space(8)
          radius: Style.space(5)
          color: Qt.alpha(Commons.Color.popups.text, headerHover.hovered || activeFocus ? 0.12 : 0.06)
          border.width: activeFocus ? 1 : 0
          border.color: Qt.alpha(Commons.Color.popups.text, 0.5)
          activeFocusOnTab: true
          Accessible.role: Accessible.Button
          Accessible.name: strings.t("care.moments") + ", " + album.foundText
          Accessible.description: strings.t(root.albumOpen ? "care.momentsCollapse" : "care.momentsExpand")
          Accessible.onPressAction: root.albumOpen = !root.albumOpen
          Keys.onReturnPressed: function(event) { root.albumOpen = !root.albumOpen; event.accepted = true }
          Keys.onEnterPressed: function(event) { root.albumOpen = !root.albumOpen; event.accepted = true }
          Keys.onSpacePressed: function(event) { root.albumOpen = !root.albumOpen; event.accepted = true }
          HoverHandler { id: headerHover; cursorShape: Qt.PointingHandCursor }
          TapHandler { onTapped: root.albumOpen = !root.albumOpen }
          Row {
            id: albumHeaderRow
            anchors.verticalCenter: parent.verticalCenter
            x: Style.space(6)
            width: parent.width - Style.space(12)
            spacing: Style.space(6)
            // Chevron: points right when closed, down when open.
            Text {
              id: chevron
              textFormat: Text.PlainText
              text: "▸"
              rotation: root.albumOpen ? 90 : 0
              color: Commons.Color.popups.text
              font.family: Style.font.family
              font.pixelSize: Style.font.caption
              Behavior on rotation { NumberAnimation { duration: Style.duration(120) } }
            }
            Text {
              width: parent.width / 2 - chevron.width - parent.spacing
              textFormat: Text.PlainText
              text: strings.t("care.moments")
              color: Qt.alpha(Commons.Color.popups.text, 0.85)
              font.family: Style.font.family
              font.pixelSize: Style.font.caption
            }
            Text {
              width: parent.width / 2
              horizontalAlignment: Text.AlignRight
              textFormat: Text.PlainText
              text: album.foundText
              color: Commons.Color.popups.text
              font.family: Style.font.family
              font.pixelSize: Style.font.caption
              font.bold: true
            }
          }
        }
        // One collapsible row per group, each with its own count, then its tiles.
        Column {
          visible: root.albumOpen
          width: parent.width
          spacing: Style.space(3)
          Repeater {
            model: Care.MOMENT_GROUPS
            delegate: Column {
              id: group
              required property var modelData
              readonly property string gid: modelData[0]
              readonly property var keys: modelData[1]
              readonly property bool open: !!root.albumGroupsOpen[gid]
              readonly property int found: keys.filter(function(k) { return !!album.moments[k] }).length
              width: parent.width
              spacing: Style.space(3)
              Rectangle {
                width: parent.width
                height: groupRow.implicitHeight + Style.space(6)
                radius: Style.space(4)
                color: Qt.alpha(Commons.Color.popups.text, groupHover.hovered || activeFocus ? 0.1 : 0.04)
                border.width: activeFocus ? 1 : 0
                border.color: Qt.alpha(Commons.Color.popups.text, 0.5)
                activeFocusOnTab: true
                Accessible.role: Accessible.Button
                Accessible.name: strings.t("momentGroup." + group.gid) + ", " + group.found + " / " + group.keys.length
                Accessible.onPressAction: root.toggleAlbumGroup(group.gid)
                Keys.onReturnPressed: function(event) { root.toggleAlbumGroup(group.gid); event.accepted = true }
                Keys.onEnterPressed: function(event) { root.toggleAlbumGroup(group.gid); event.accepted = true }
                Keys.onSpacePressed: function(event) { root.toggleAlbumGroup(group.gid); event.accepted = true }
                HoverHandler { id: groupHover; cursorShape: Qt.PointingHandCursor }
                TapHandler { onTapped: root.toggleAlbumGroup(group.gid) }
                Row {
                  id: groupRow
                  anchors.verticalCenter: parent.verticalCenter
                  x: Style.space(10)
                  width: parent.width - Style.space(16)
                  spacing: Style.space(6)
                  Text {
                    id: groupChevron
                    textFormat: Text.PlainText
                    text: "▸"
                    rotation: group.open ? 90 : 0
                    color: Qt.alpha(Commons.Color.popups.text, 0.8)
                    font.family: Style.font.family
                    font.pixelSize: Style.font.caption
                    Behavior on rotation { NumberAnimation { duration: Style.duration(120) } }
                  }
                  Text {
                    width: parent.width - groupChevron.width - groupCount.width - parent.spacing * 2
                    textFormat: Text.PlainText
                    text: strings.t("momentGroup." + group.gid)
                    color: Qt.alpha(Commons.Color.popups.text, 0.85)
                    font.family: Style.font.family
                    font.pixelSize: Style.font.caption
                    elide: Text.ElideRight
                  }
                  Text {
                    id: groupCount
                    textFormat: Text.PlainText
                    text: Commons.I18n.formatNumber(group.found) + " / " + Commons.I18n.formatNumber(group.keys.length)
                    color: group.found === group.keys.length ? Commons.Color.accent : Commons.Color.popups.text
                    font.family: Style.font.family
                    font.pixelSize: Style.font.caption
                    font.bold: true
                  }
                }
              }
              Grid {
                id: groupGrid
                visible: group.open
                width: parent.width
                columns: 6
                spacing: Style.space(3)
                readonly property real tile: (width - spacing * (columns - 1)) / columns
                Repeater {
                  model: group.keys
                  delegate: Rectangle {
                    required property string modelData
                    readonly property var entry: album.moments[modelData]
                    readonly property var art: Frames.momentArt(modelData)
                    width: groupGrid.tile
                    height: groupGrid.tile * 0.78
                    radius: Style.space(4)
                    color: Qt.alpha(Commons.Color.popups.text, root.albumHover === modelData ? 0.16 : 0.07)
                    border.width: root.albumHover === modelData ? 1 : 0
                    border.color: Qt.alpha(Commons.Color.popups.text, 0.4)
                    Accessible.role: Accessible.StaticText
                    Accessible.name: strings.t("moment." + modelData) + (entry ? "" : ", " + strings.t("care.momentUnseen"))
                    CatIcon {
                      anchors.centerIn: parent
                      iconSize: parent.height * 0.86
                      pose: parent.art[0]
                      frameIndex: parent.art[1]
                      opacity: parent.entry ? 1 : 0.22
                      iconColor: parent.entry ? Commons.Color.popups.text : Qt.alpha(Commons.Color.popups.text, 0.6)
                      detailColor: Commons.Color.popups.background
                    }
                    HoverHandler {
                      onHoveredChanged: {
                        if (hovered) root.albumHover = parent.modelData
                        else if (root.albumHover === parent.modelData) root.albumHover = ""
                      }
                    }
                  }
                }
              }
            }
          }
        }
        Text {
          visible: root.albumOpen
          width: parent.width
          wrapMode: Text.WordWrap
          textFormat: Text.PlainText
          readonly property var entry: root.albumHover ? (root.careState.moments || {})[root.albumHover] : null
          text: !root.albumHover ? strings.t("care.momentHint")
            : strings.t("moment." + root.albumHover) + " · " + (entry
              ? strings.t("care.momentFirst").replace("%1", Qt.formatDate(new Date(entry.first), "dd/MM/yyyy"))
                .replace("%2", Commons.I18n.formatNumber(entry.count))
              : strings.t("care.momentUnseen"))
          color: Qt.alpha(Commons.Color.popups.text, 0.75)
          font.family: Style.font.family
          font.pixelSize: Style.font.caption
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

  // Her box stays where it was while she chases the laser, until she walks back and hops in.
  Item {
    visible: root.boxHomeX >= 0 && root.displayPose !== "boxSit" && !root.careGone && !root.vertical
    x: root.laneX + Math.max(0, Math.min(root.travel, root.boxHomeX))
    y: cat.y
    width: cat.width
    height: cat.height
    Shape {
      width: Frames.VIEWBOX_WIDTH
      height: Frames.VIEWBOX_HEIGHT
      preferredRendererType: Shape.CurveRenderer
      transform: Scale { xScale: cat.width / Frames.VIEWBOX_WIDTH; yScale: cat.height / Frames.VIEWBOX_HEIGHT }
      ShapePath {
        fillColor: cat.boxColor
        strokeColor: cat.detailColor
        strokeWidth: 0.8
        joinStyle: ShapePath.RoundJoin
        PathSvg { path: Frames.boxProp() }
      }
      ShapePath {
        fillColor: "transparent"
        strokeColor: cat.detailColor
        strokeWidth: 0.6
        capStyle: ShapePath.RoundCap
        PathSvg { path: Frames.boxDetail() }
      }
    }
  }

  WeatherOverlay {
    id: weatherBack
    anchors.fill: parent
    plane: "back"
    theme: root.weatherTheme
    intensity: root.weatherScene.intensity
    windLevel: root.weatherScene.windLevel
    windDir: root.weatherScene.windDir
    running: root.animationRunning
    visible: root.animationRunning && root.weatherTheme !== "none"
    vertical: root.vertical
    bowlLeft: root.bowlLeft
    barForeground: root.bar ? root.bar.barForeground : Commons.Color.foreground
    z: 0
  }

  CatIcon {
    id: cat
    z: 2
    visible: !root.careGone
    onPoseChanged: root.trackMoments()
    onFrameIndexChanged: root.trackMoments()
    iconSize: root.catHeight
    readonly property real eatReach: (root.action === "careEat" || root.action === "sniffBowl") && !root.vertical
      ? (root.bowlLeft ? -Style.space(5) : Style.space(5)) : 0
    x: root.laneX + (root.vertical ? (root.width - width) / 2 : (root.action === "careLeave" || root.action === "careReturn"
      ? Math.max(-width - root.laneX, Math.min(root.travel, root.catX)) : Math.max(0, Math.min(root.travel, root.catX))) + eatReach)
    y: root.vertical ? Math.max(0, (root.height - bowl.height - height) / 2) : (root.height - height) / 2
    pose: root.displayPose
    frameIndex: root.eyesCovered ? 0
      : root.cameraPeeking ? 1
      : root.displayPose === "napTwitch" ? 1
      : root.laserActive
      ? (root.laserPose === "laserChase" ? root.laserTick
        : root.laserPose === "laserCatch" ? (root.laserSurprised ? 1 : 0) : Math.floor(root.laserTick / 2))
      : root.laserLostFrame >= 0 ? root.laserLostFrame * 4
      : root.displayPose === "scamper" ? root.gaitTick
      : root.displayPose === "themeShake" ? root.actionTick
      : root.returningToBox || root.action === "walk" || root.action === "returnWalk" || root.action === "careTripFood" || root.action === "refillWalk"
        || root.action === "careLeave" || root.action === "careReturn" ? Pet.walkFrame(root.gaitTick)
      : root.action === "panic" || root.action === "ratChase" || root.action === "zoomies" ? root.gaitTick
      : root.action === "rest" ? 0
      : root.action === "music" ? Math.floor(root.actionTick / 7) % 12
      : Math.floor(root.actionTick / (root.action === "sleep" ? 20 : root.action === "boxSit" ? 18 : root.action === "coding" || root.action === "writing" ? 4
        : root.action === "careEat" || root.action === "treat" ? 3 : 2))
    mirrored: root.facingLeft
    readonly property color coatColor: root.catColor !== "" ? root.catColor : (root.bar ? root.bar.barForeground : Commons.Color.foreground)
    readonly property real splash: Frames.splashAmount(pose, frameIndex)
    // After a theme switch she wears the new accent as paint, then shakes it off.
    iconColor: splash > 0 ? Qt.rgba(coatColor.r + (splashColor.r - coatColor.r) * splash,
      coatColor.g + (splashColor.g - coatColor.g) * splash, coatColor.b + (splashColor.b - coatColor.b) * splash, 1) : coatColor
    detailColor: splash > 0.5 ? Appearance.contrastInk(Appearance.hexFromRgb(splashColor.r, splashColor.g, splashColor.b))
      : root.catColor !== "" ? Appearance.contrastInk(root.catColor) : Commons.Color.background
    lookDirection: hover.hovered && !root.laserActive && Style.duration(120) > 0
      && (root.action === "walk" || root.action === "groom")
      ? (hover.point.position.x < width / 2 ? -1 : 1) * (root.facingLeft ? -1 : 1) : 0

    HoverHandler {
      id: hover
      acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad
      onHoveredChanged: if (!hovered) napFlinch.stop()
    }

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

  Timer {
    interval: 180
    running: hover.hovered && root.action === "sleep" && root.animationRunning && !root.eyesCovered
    onTriggered: napFlinch.restart()
  }
  Timer {
    id: napFlinch
    interval: 320
  }
  Timer {
    id: groomPause
    interval: 700
  }

  WeatherOverlay {
    id: weatherFront
    anchors.fill: parent
    plane: "front"
    theme: root.weatherTheme
    intensity: root.weatherScene.intensity
    windLevel: root.weatherScene.windLevel
    windDir: root.weatherScene.windDir
    running: root.animationRunning
    visible: root.animationRunning && root.weatherTheme !== "none"
    vertical: root.vertical
    bowlLeft: root.bowlLeft
    barForeground: root.bar ? root.bar.barForeground : Commons.Color.foreground
    z: 3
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
      root.laserWindup = 0
      root.laserAirTicks = 0
      root.laserLandTicks = 0
      root.laserSurprised = false
      root.laserCanCatch = true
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
    visible: root.laserActive && root.laserPose !== "laserCatch" && width > 0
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
