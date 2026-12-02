import QtQuick
import Quickshell
import qs.Commons
import "src" as Plugin
import "src/state" as State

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

  function reachBowl(pet) {
    for (var i = 0; pet.action === "careTripFood" && i < 300; i++) pet.step()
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
      if (!store.ready) return
      stop()
      try {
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
        second.step(second.actionLength)
        check(store.data.food === 80 && !store.visitOwner, "right-side meal did not complete once")
        check(second.action === "groom", "cat did not wash up after the meal")

        check(second.startCare(false), "second meal could not start")
        reachBowl(second)
        second.settings = {bowlLeft: true}
        check(second.action === "careTripFood" && store.data.food === 80, "side flip ate at the old bowl")
        reachBowl(second)
        second.step(second.actionLength)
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
        second.step(second.actionLength)
        check(second.action === "sleep" && second.actionLength === 260, "cat did not resume the interrupted nap")
        check(store.data.happiness === before.happiness - 2 && store.data.petCount === before.petCount,
          "sleepy pet was charged twice or rewarded")

        second.action = "sleep"
        second.clickCooldown = 0
        second.laserLostFrame = 0
        second.petClicked()
        check(second.action === "pet" && second.laserLostFrame < 0,
          "petting a cat visibly searching for the laser counted as interrupting sleep")
        second.step(second.actionLength)
        check(store.data.happiness === before.happiness && store.data.petCount === before.petCount + 1,
          "awake pet did not earn its normal reward")
        console.log("MEOWARCHY_SMOKE_PASS")
      } catch (error) {
        console.error("MEOWARCHY_SMOKE_FAIL", error.message)
      }
      Qt.quit()
    }
  }
}
