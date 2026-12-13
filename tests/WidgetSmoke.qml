import QtQuick
import Quickshell
import qs.Commons
import "src" as Plugin
import "src/state" as State
import "src/core/Pet.js" as Pet

ShellRoot {
  Plugin.PetWidget {
    id: first
    width: implicitWidth
    height: implicitHeight
  }
  Plugin.PetWidget {
    id: second
    width: implicitWidth
    height: implicitHeight
  }

  function check(condition, message) {
    if (!condition) throw new Error(message)
  }

  // Every step runs at the most recent noon so the wall clock (evening dinner, night sleep, or a
  // post-midnight clock running behind today's 12:00) can't change the result.
  function noon() {
    var day = new Date()
    day.setHours(12, 0, 0, 0)
    if (day.getTime() > Date.now()) day.setDate(day.getDate() - 1)
    return day
  }

  function reachBowl(pet) {
    for (var i = 0; pet.action === "careTripFood" && i < 300; i++) pet.step(1, noon())
    check(pet.action === "careEat", "cat did not reach the bowl")
    check(pet.catX === (pet.bowlLeft ? 0 : pet.travel), "meal is in the wrong lane position")
    check(pet.facingLeft === pet.bowlLeft, "cat is facing away from the bowl")
  }

  Timer {
    interval: 25
    repeat: true
    running: true
    onTriggered: {
      var store = State.CareStore
      var mine = State.UserConfig
      // widget-smoke.sh writes the user's apps.json (silences one app, adds a game) and settings.json (a coat).
      if (!store.ready || !mine.loaded || !mine.rules.browsers.length) return
      stop()
      try {
        Style.reduceMotion = false
        check(Pet.windowActivity("alacritty", mine.rules) === "coding", "shipped app lists did not load")
        check(Pet.windowActivity("smoke-quiet", mine.rules) === "", "the user's apps.json did not override a default")
        check(Pet.windowActivity("smoke-game", mine.rules) === "gaming", "the user's apps.json did not add an app")
        check(first.catColor === "#e07a5f", "settings.json did not color the coat")
        check(store.data.name === "Mochi", "settings.json did not apply Kitty's initial name")
        store.rename("Kitty")
        check(store.data.name === "Kitty", "care card rename did not stick over unchanged settings.json name")
        first.settings = {catColor: "#000000", bowlLeft: true}
        check(first.catColor === "#e07a5f", "the bar setting beat settings.json")
        check(first.bowlLeft, "a key settings.json leaves out did not fall back to the bar setting")
        first.settings = {}
        var target = "io.github.19naveen.meowarchy"
        var start = IpcRegistry.call(target, "cameraStart", [])
        var latest = IpcRegistry.call(target, "cameraStart", [])
        check(start.ran && +latest.output > +start.output, "camera IPC did not issue a newer token")
        check(first.displayPose === "cameraShy" && second.displayPose === "cameraShy", "camera pose was not shared")
        IpcRegistry.call(target, "cameraEnd", [start.output])
        check(second.eyesCovered, "stale token stopped the new capture")
        IpcRegistry.call(target, "privacyToggle", [])
        IpcRegistry.call(target, "cameraEnd", [latest.output])
        check(second.displayPose === "privacy" && !second.cameraPeeking, "camera interrupted privacy mode")
        IpcRegistry.call(target, "privacyOff", [])
        var single = IpcRegistry.call(target, "cameraStart", [])
        IpcRegistry.call(target, "cameraEnd", [single.output])
        check(second.cameraPeeking && !second.eyesCovered, "camera did not peek after capture")
        Style.reduceMotion = true
        IpcRegistry.call(target, "privacyOn", [])
        check(second.displayPose === "privacy", "reduced motion did not allow the static privacy pose")
        IpcRegistry.call(target, "privacyOff", [])
        Style.reduceMotion = false

        check(second.acceptsUnderFullscreen, "widget does not opt in to the host's fullscreen updates")
        check(first.startCare(false), "first cat could not claim a meal")
        first.visible = false
        check(!first.careBusy && !store.visitOwner, "hidden cat held the feeding slot")
        check(!first.startCare(false), "hidden cat claimed a meal")
        check(second.startCare(false), "second cat could not take over the meal")
        second.underFullscreen = true
        check(!second.careBusy && !store.visitOwner, "fullscreen cat held the feeding slot")
        second.underFullscreen = false

        check(second.startCare(false), "visible cat could not claim a new meal")
        Style.reduceMotion = true
        check(!second.careBusy && !store.visitOwner, "reduced motion held the feeding slot")
        check(!second.startCare(false), "reduced motion allowed a meal claim")
        Style.reduceMotion = false

        check(second.startCare(false), "right-side meal could not start")
        reachBowl(second)
        second.step(second.actionLength, noon())
        check(store.data.food === 80 && !store.visitOwner, "right-side meal did not complete once")
        check(second.action === "groom", "cat did not wash up after the meal")

        check(second.startCare(false), "second meal could not start")
        reachBowl(second)
        second.settings = {bowlLeft: true}
        check(second.action === "careTripFood" && store.data.food === 80, "side flip ate at the old bowl")
        reachBowl(second)
        second.step(second.actionLength, noon())
        check(store.data.food === 60 && !store.visitOwner, "left-side meal did not complete once")
        check(second.action === "groom", "left-side meal did not end with a paw wash")

        var currentPeriod = second.timePeriod
        second.action = "rest"
        second.timePeriod = "day"
        second.pendingPeriodEvent = ""
        second.pendingPanic = false
        second.pendingRecovery = false
        check(second.laserAllowed, "laser was not available for the daytime test")
        var edge = Qt.point(0, second.height / 2)
        second.laserAnchor = edge
        second.laserHovered = true
        second.catX = 0
        for (var i = 0; i < 79; i++) check(second.advanceLaser(edge), "laser ended too early")
        check(second.laserPose === "laserSwat", "edge kept the cat stuck pouncing")
        check(!second.advanceLaser(edge), "parked laser did not time out")
        check(second.laserParkedAt.x === 0 && !second.laserHovered && second.laserLostFrame === 0,
          "parked laser did not stop and play its search pose")
        check(second.action === "rest", "search pose replaced the base routine")
        second.underFullscreen = true
        check(second.laserLostFrame < 0, "fullscreen did not clear the search pose")
        second.underFullscreen = false
        // A focused editor or terminal keeps her in a work pose; hovering must still offer the laser.
        for (var work of ["coding", "writing", "reading", "gaming", "chat", "movie"]) {
          second.startEvent(work)
          check(second.laserAllowed, "laser was blocked during the " + work + " pose")
        }
        // The harness has no real pointer, so drive the laser step directly, reset as the start timer does.
        second.laserStillTicks = 0
        second.laserParkedAt = null
        second.laserHovered = true
        second.laserAnchor = Qt.point(second.laneWidth / 2, second.height / 2)
        check(second.advanceLaser(second.laserAnchor), "laser did not run during a work pose")
        second.laserHovered = false
        check(second.action === "movie" && second.displayPose === "movie", "the work pose did not resume after the laser")
        // Pulled out of her box by the laser, she walks back to it and hops in again.
        second.startEvent("boxSit")
        second.actionLength = 140
        second.actionTick = 60
        second.boxHomeX = 2
        second.catX = 30
        check(second.returningToBox && second.displayPose === "walk", "she did not head back to her box")
        for (var b = 0; b < 60 && second.returningToBox; b++) second.step(1, noon())
        check(second.action === "boxSit" && Math.abs(second.catX - 2) < 0.01 && second.boxHomeX < 0 && second.actionTick < 5,
          "she did not hop back into her box where she left it")
        second.action = "rest"

        // A theme switch: she startles and shakes, then goes back to what she was doing.
        second.startEvent("rest")
        second.actionLength = 250
        second.startleAtTheme()
        check(second.action === "themeShake" && second.displayPose === "themeShake", "theme switch did not startle her")
        second.step(second.actionLength, noon())
        check(second.action === "rest", "she did not return to her routine after the theme startle")

        // A workspace switch from rest starts with a dash toward the new side.
        second.startEvent("rest")
        second.actionLength = 250
        second.lastAmbientAt = -1
        second.catX = 4
        check(second.requestAmbient("glance", 1), "workspace glance was refused")
        second.glanceScamper = true
        second.actionLength += second.scamperTicks
        check(second.displayPose === "scamper", "the glance did not start with a scamper")
        var startX = second.catX
        second.step(1, noon())
        check(second.catX > startX, "the scamper did not move toward the new workspace side")
        second.step(second.actionLength, noon())
        check(second.action === "rest", "she did not settle after the scamper and glance")

        // The moment album records each occurrence once and shows on the pet card.
        var beforeMoments = store.data.moments && store.data.moments.treat ? store.data.moments.treat.count : 0
        second.noteMoment("treat")
        second.noteMoment("treat")
        check(store.data.moments.treat.count === beforeMoments + 1, "one treat was counted twice")
        second.startEvent("treat")
        second.noteMoment("treat")
        check(store.data.moments.treat.count === beforeMoments + 2, "a new treat was not counted")
        second.detailsOpen = true
        check(second.detailsOpen, "the pet card with the album did not open")
        check(!second.albumOpen, "the Moments accordion should start closed")
        second.albumOpen = true
        second.toggleAlbumGroup("food")
        check(second.albumGroupsOpen.food && !second.albumGroupsOpen.play, "the Food group did not open on its own")
        second.albumHover = "treat"
        second.detailsOpen = false
        second.albumHover = ""
        check(second.albumOpen, "the Moments accordion forgot it was open")
        second.toggleAlbumGroup("food")
        check(!second.albumGroupsOpen.food, "the Food group did not close")
        second.albumOpen = false
        second.action = "rest"

        second.underFullscreen = false
        second.startEvent("careReturn")
        second.catX = -8
        second.width += 10
        check(second.catX === -8, "resize jumped a returning cat on screen")

        second.timePeriod = currentPeriod
        second.action = "sleep"
        second.actionLength = 300
        second.actionTick = 40
        var before = store.data
        second.petClicked()
        check(second.action === "sleepPet" && store.data.happiness === before.happiness - 2,
          "sleepy pet did not show distress and deduct happiness")
        second.petClicked()
        second.step(second.actionLength, noon())
        check(second.action === "sleep" && second.actionLength === 260, "cat did not resume the interrupted nap")
        check(store.data.happiness === before.happiness - 2 && store.data.petCount === before.petCount,
          "sleepy pet was charged twice or rewarded")

        second.action = "sleep"
        second.clickCooldown = 0
        second.laserLostFrame = 0
        second.petClicked()
        check(second.action === "pet" && second.laserLostFrame < 0,
          "petting a cat visibly searching for the laser counted as interrupting sleep")
        second.step(second.actionLength, noon())
        check(store.data.happiness === before.happiness && store.data.petCount === before.petCount + 1,
          "awake pet did not earn its normal reward")

        var day = noon()
        second.timePeriod = "day"
        second.focusPending = ""
        second.action = "rest"
        second.updateListening("movie", day.getTime(), 1)
        check(second.displayPose === "movie", "focused video did not show popcorn")
        for (var n = 0; n < 100; n++) second.updateListening("movie", day.getTime(), 1)
        check(second.action === "movie", "popcorn timed out during playback")
        second.updateListening("music", day.getTime(), 1)
        check(second.action === "music", "another playing source did not keep headphones on")
        second.updateListening("", day.getTime(), 1)
        check(second.action === "mediaOff", "last pause did not animate taking headphones off")
        second.step(second.actionLength, day)
        check(second.action === "rest", "last pause did not restore the routine")

        second.startEvent("groom")
        second.actionTick = 8
        var previousCare = store.data
        second.petClicked()
        second.step(1, day)
        check(second.displayPose === "groomPause" && second.actionTick === 8 && store.data === previousCare,
          "grooming did not pause without changing care")
        Style.reduceMotion = true
        Style.reduceMotion = false
        second.step(1, day)
        check(second.action === "groom" && second.actionTick === 9, "grooming did not resume from the same frame")

        second.action = "rest"
        store.data = Object.assign({}, store.data, {food: 40, lastFood: day.getTime()})
        second.step(1, day)
        check(second.action === "hungryMeow", "low food did not give a quiet cue")
        second.action = "rest"
        second.step(1, day)
        check(second.action === "rest", "hungry cue repeated without refill")
        second.refillBowl()
        check(second.action === "refillAlert" && store.data.food === 100, "low refill did not perk up Kitty")
        second.step(second.actionLength, day)
        for (var w = 0; second.action === "refillWalk" && w < 300; w++) second.step(1, day)
        check(second.action === "sniffBowl", "Kitty did not reach the refilled bowl")
        second.step(second.actionLength, day)
        check(second.action !== "careEat" && store.data.food === 100, "refill consumed a meal that wasn't due")
        second.action = "rest"
        second.refillBowl()
        check(second.action === "rest", "a full bowl started a refill greeting")

        store.data = Object.assign({}, store.data, {food: 40, lastFood: day.getTime() - 3600000})
        second.refillBowl()
        second.step(second.actionLength, day)
        for (var due = 0; second.action === "refillWalk" && due < 300; due++) second.step(1, day)
        second.step(second.actionLength, day)
        check(second.action === "careTripFood", "a due meal did not follow the refill greeting: " + second.action + " food=" + store.data.food + " len=" + second.actionLength + " owner=" + (store.visitOwner === first ? "first" : store.visitOwner === second ? "second" : String(store.visitOwner)) + " period=" + second.timePeriod + " due=" + second.mealDue(day) + " firstAction=" + first.action + " firstVisible=" + first.visible)
        second.underFullscreen = true
        second.underFullscreen = false

        second.catX = 0
        var near = Qt.point(20, second.height / 2)
        second.laserCanCatch = true
        second.laserAnchor = near
        second.laserStillTicks = 4
        second.advanceLaser(near)
        check(second.laserAirTicks > 0, "laser did not commit to a pounce")
        for (var air = 0; air < 4; air++) second.advanceLaser(near)
        check(second.laserPose === "laserCatch", "parked laser dot was not caught")
        second.laserLandTicks = 0
        second.laserCanCatch = true
        second.laserStillTicks = 4
        second.advanceLaser(near)
        var far = Qt.point(second.laneWidth - 4, near.y)
        for (var miss = 0; miss < 4; miss++) second.advanceLaser(far)
        check(second.laserPose === "laserMiss", "moving the dot mid-pounce did not produce a miss")

        var night = new Date()
        night.setHours(2, 0, 0, 0)
        second.timePeriod = "night"
        second.startEvent("sleep")
        second.pendingPeriodEvent = "tuck"
        second.focusPending = ""
        var careBeforeWake = store.data
        check(!second.laserAllowed, "normal nighttime sleep allowed laser play")
        check(IpcRegistry.call(target, "wakeForTest", []).ran, "wake-test shortcut was not registered")
        check(second.action === "rest" && second.laserAllowed && second.timePeriod === "night",
          "test wake changed the real period or left Kitty asleep")
        second.step(1, night)
        check(!second.careBusy && store.data === careBeforeWake, "test wake started a meal or changed care")
        check(State.WeatherStore.wanted, "auto weather did not arm")
        second.settings = {bowlLeft: true, season: "windy"}
        check(second.weatherTheme === "windy", "bar setting did not set season when settings.json omitted it")
        check(second.action === "play", "windy transition did not trigger playful pounce")
        check(State.WeatherStore.wanted, "weather stopped while another bar was still on auto")
        first.settings = {season: "rain"}
        check(!State.WeatherStore.wanted, "pinned seasons kept weather lookup running")
        var fetchesWhilePinned = State.WeatherStore.fetchCount
        State.WeatherStore.refresh()
        check(State.WeatherStore.fetchCount === fetchesWhilePinned, "pinned season started a weather lookup process")
        first.settings = {}
        second.action = "rest"
        second.settings = {}
        check(State.WeatherStore.wanted, "returning to auto did not re-enable weather updates")
        check(second.weatherTheme === "none", "offline weather did not default to none")
        check(IpcRegistry.call(target, "weatherTest", ["storm"]).ran, "weatherTest IPC was not registered")
        check(first.weatherTheme === "storm" && second.weatherTheme === "storm", "weatherTest IPC did not share theme")
        check(second.action === "boxSit", "storm transition did not shelter Kitty in her box")
        second.startEvent("coding")
        IpcRegistry.call(target, "weatherTest", ["spring"])
        check(second.action === "coding", "weather transition interrupted a work pose")
        second.action = "rest"
        IpcRegistry.call(target, "weatherTest", ["off"])
        check(second.weatherTheme === "none", "weatherTest off did not disable weather")
        check(!State.WeatherStore.wanted, "weatherTest off kept weather lookup running")
        var fetchesWhileOff = State.WeatherStore.fetchCount
        State.WeatherStore.refresh()
        check(State.WeatherStore.fetchCount === fetchesWhileOff, "weather off started a weather lookup process")
        IpcRegistry.call(target, "weatherTest", [""])
        check(State.WeatherStore.wanted, "clearing weather override did not restore auto weather")

        IpcRegistry.call(target, "endWakeTest", [])
        check(second.action === "sleep" && !second.laserAllowed, "test end did not restore bedtime")
        console.log("MEOWARCHY_SMOKE_PASS")
      } catch (error) {
        console.error("MEOWARCHY_SMOKE_FAIL", error.message)
      }
      Qt.quit()
    }
  }
}
