import QtQuick
import QtQuick.Shapes
import qs.Commons as Commons
import "../core/CatFrames.js" as Frames

Item {
  id: root
  property real iconSize: 16
  property int frameIndex: 0
  property string pose: "walk"
  property bool mirrored: false
  property color iconColor: Commons.Color.foreground
  property color detailColor: Commons.Color.background
  property color yarnColor: "#e07a5f"
  property color boxColor: "#b68656"
  property color butterflyColor: "#7ec8e3"
  property color heartColor: "#ff6b81"
  property color noteColor: "#f4d35e"
  property color headphoneColor: "#72b4eb"
  property color popcornColor: "#e05252"
  property color fishColor: "#e9a15b"
  property color gamepadColor: "#8e9ad8"
  property color screenColor: "#7df9aa"
  property int lookDirection: 0
  readonly property real pawStroke: 0.6
  readonly property var badge: Frames.badge(root.pose, root.frameIndex, root.mirrored)
  // Paint colour for the theme-switch splash (the new theme's accent).
  property color splashColor: Commons.Color.accent
  function badgeInk(c) { return c === "detail" ? root.detailColor : c === "splash" ? root.splashColor : c === "" ? "transparent" : c }
  width: iconSize * Frames.VIEWBOX_WIDTH / Frames.VIEWBOX_HEIGHT
  height: iconSize

  readonly property bool isNapping: root.pose === "sleep" || root.pose === "napTwitch"
  readonly property int sleepFrame: root.pose === "napTwitch" ? 0 : root.frameIndex
  readonly property bool isCurledSleep: root.isNapping
    || (root.pose === "sleepPet" && root.frameIndex < 2)
    || root.pose === "sleepMeow" || root.pose === "yawn"
    || (root.pose === "tuck" && root.frameIndex >= 8)
  readonly property bool showHoverHead: root.lookDirection !== 0 && (root.pose === "walk" || root.pose === "groom")

  Shape {
    width: Frames.VIEWBOX_WIDTH
    height: Frames.VIEWBOX_HEIGHT
    preferredRendererType: Shape.CurveRenderer
    antialiasing: true
    transform: [
      Scale {
        origin.x: Frames.VIEWBOX_WIDTH / 2
        xScale: root.mirrored ? -1 : 1
      },
      Scale { xScale: root.width / Frames.VIEWBOX_WIDTH; yScale: root.height / Frames.VIEWBOX_HEIGHT }
    ]

    // Main cat body silhouette. Winding fill merges the overlapping clockwise parts of standCat().
    ShapePath {
      fillColor: root.iconColor
      fillRule: ShapePath.WindingFill
      strokeWidth: 0
      PathSvg { path: Frames.body(root.pose, root.frameIndex) }
    }

    // Subtle head turn when hovered (non-laser fallback)
    ShapePath {
      fillColor: root.iconColor
      strokeWidth: 0
      PathSvg { path: root.showHoverHead ? Frames.hoverHead(root.lookDirection) : "" }
    }

    // Crisp 2-eye face expressions & head contours
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.detailColor
      strokeWidth: 0.95
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.showHoverHead ? Frames.hoverFace(root.lookDirection) : Frames.face(root.pose, root.frameIndex) }
    }

    // Layered bordered fluffy tail wrapping across the front for Curled-Up Cat Nap
    ShapePath {
      fillColor: root.isCurledSleep ? Qt.lighter(root.iconColor, 1.14) : "transparent"
      strokeColor: root.isCurledSleep ? root.detailColor : "transparent"
      strokeWidth: 0.95
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.isCurledSleep ? Frames.sleepTail(root.sleepFrame) : "" }
    }

    // Highlight the paw when held in front of the cat.
    ShapePath {
      fillColor: root.iconColor
      strokeColor: root.detailColor
      strokeWidth: root.pawStroke
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: Frames.reactionPaw(root.pose, root.frameIndex) }
    }

    // Cardboard box + rim paws ("If I fits, I sits!")
    ShapePath {
      fillColor: root.pose === "boxSit" ? root.boxColor : "transparent"
      strokeColor: root.pose === "boxSit" ? root.detailColor : "transparent"
      strokeWidth: 0.8
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "boxSit" ? Frames.boxProp() : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "boxSit" ? root.detailColor : "transparent"
      strokeWidth: 0.6
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "boxSit" ? Frames.boxDetail() : "" }
    }
    ShapePath {
      fillColor: root.pose === "boxSit" ? root.iconColor : "transparent"
      strokeColor: root.pose === "boxSit" ? root.detailColor : "transparent"
      strokeWidth: root.pawStroke
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "boxSit" ? Frames.boxPaws(root.frameIndex) : "" }
    }

    // Alternating highlighted kneading paws ("making biscuits")
    ShapePath {
      fillColor: root.pose === "knead" ? root.iconColor : "transparent"
      strokeColor: root.pose === "knead" ? root.detailColor : "transparent"
      strokeWidth: root.pawStroke
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "knead" ? Frames.kneadPaws(root.frameIndex) : "" }
    }

    // Coding / AI Agent: mini glowing laptop + alternating typing paws
    ShapePath {
      fillColor: root.pose === "coding" ? "#8c9aaf" : "transparent"
      strokeColor: root.pose === "coding" ? root.detailColor : "transparent"
      strokeWidth: 0.6
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "coding" ? Frames.laptopProp() : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "coding" ? root.screenColor : "transparent"
      strokeWidth: 0.6
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "coding" ? Frames.laptopScreen(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: root.pose === "coding" ? root.iconColor : "transparent"
      strokeColor: root.pose === "coding" ? root.detailColor : "transparent"
      strokeWidth: root.pawStroke
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "coding" ? Frames.typingPaws(root.frameIndex) : "" }
    }

    // Writing / office / design: clipboard filling with handwriting, pencil in paw
    ShapePath {
      fillColor: root.pose === "writing" ? "#f4efe1" : "transparent"
      strokeColor: root.pose === "writing" ? root.detailColor : "transparent"
      strokeWidth: 0.7
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "writing" ? Frames.clipboardProp() : "" }
    }
    ShapePath {
      fillColor: root.pose === "writing" ? "#8c9aaf" : "transparent"
      strokeColor: root.pose === "writing" ? root.detailColor : "transparent"
      strokeWidth: 0.5
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "writing" ? Frames.clipboardClip() : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "writing" ? "#4f6a9a" : "transparent"
      strokeWidth: 0.55
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "writing" ? Frames.handwriting(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "writing" ? root.iconColor : "transparent"
      strokeWidth: 1.7
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "writing" ? Frames.writingArm(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: root.pose === "writing" ? root.noteColor : "transparent"
      strokeColor: root.pose === "writing" ? root.detailColor : "transparent"
      strokeWidth: 0.35
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "writing" ? Frames.pencilBody(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: root.pose === "writing" ? "#4a4a55" : "transparent"
      strokeWidth: 0
      PathSvg { path: root.pose === "writing" ? Frames.pencilTip(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: root.pose === "writing" ? root.iconColor : "transparent"
      strokeColor: root.pose === "writing" ? root.detailColor : "transparent"
      strokeWidth: root.pawStroke
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "writing" ? Frames.writingPaw(root.frameIndex) : "" }
    }

    // Movie / YouTube: heaped popcorn in a striped cinema tub, one kernel tossed up
    ShapePath {
      fillColor: root.pose === "movie" ? "#fff4c2" : "transparent"
      strokeColor: root.pose === "movie" ? root.detailColor : "transparent"
      strokeWidth: 0.6
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "movie" ? Frames.popcornTop(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "movie" ? "#d9a441" : "transparent"
      strokeWidth: 0.45
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "movie" ? Frames.popcornKernels(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: root.pose === "movie" ? root.popcornColor : "transparent"
      strokeColor: root.pose === "movie" ? root.detailColor : "transparent"
      strokeWidth: 0.7
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "movie" ? Frames.popcornBucket() : "" }
    }
    ShapePath {
      fillColor: root.pose === "movie" ? "#f7f3ea" : "transparent"
      strokeWidth: 0
      PathSvg { path: root.pose === "movie" ? Frames.popcornStripes() : "" }
    }


    // Music: cute headphones + golden floating music note
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.headphoneColor
      strokeWidth: 1.15
      capStyle: ShapePath.RoundCap
      PathSvg {
        path: root.pose === "music" || (root.pose === "mediaOff" && root.frameIndex === 0)
          ? Frames.headphones(root.frameIndex) : ""
      }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "music" ? root.noteColor : "transparent"
      strokeWidth: 0.95
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "music" ? Frames.musicNote(root.frameIndex) : "" }
    }

    // Chat / Social: floating speech bubble + "..." dots
    ShapePath {
      fillColor: root.pose === "chat" ? "#eef0f8" : "transparent"
      strokeColor: root.pose === "chat" ? root.detailColor : "transparent"
      strokeWidth: 0.65
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "chat" ? Frames.chatBubble(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "chat" ? root.detailColor : "transparent"
      strokeWidth: 1.0
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "chat" ? Frames.chatDots(root.frameIndex) : "" }
    }


    // Gaming: dark gamepad controller + glowing buttons
    ShapePath {
      fillColor: root.pose === "gaming" ? root.gamepadColor : "transparent"
      strokeColor: root.pose === "gaming" ? root.detailColor : "transparent"
      strokeWidth: 0.7
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "gaming" ? Frames.gamepadProp(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "gaming" ? root.screenColor : "transparent"
      strokeWidth: 0.8
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "gaming" ? Frames.gamepadButtons(root.frameIndex) : "" }
    }

    // Browsing / Surfing / Reading: cute round glasses + open book
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "reading" ? "#607291" : "transparent"
      strokeWidth: 0.75
      PathSvg { path: root.pose === "reading" ? Frames.glasses(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: root.pose === "reading" ? "#eee8d5" : "transparent"
      strokeColor: root.pose === "reading" ? root.detailColor : "transparent"
      strokeWidth: 0.6
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "reading" ? Frames.bookProp() : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "reading" ? "#8c9aaf" : "transparent"
      strokeWidth: 0.4
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "reading" ? Frames.bookLines() : "" }
    }

    // Fish prop during evening dinner and treats
    ShapePath {
      fillColor: root.pose === "eat" ? root.fishColor : "transparent"
      strokeColor: root.pose === "eat" ? root.detailColor : "transparent"
      strokeWidth: 0.5
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "eat" ? Frames.fish(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "eat" ? root.detailColor : "transparent"
      strokeWidth: 0.8
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "eat" ? Frames.fishEye(root.frameIndex) : "" }
    }

    // Woolen yarn ball + thread prop
    ShapePath {
      fillColor: root.pose === "yarn" ? root.yarnColor : "transparent"
      strokeWidth: 0
      PathSvg { path: root.pose === "yarn" ? Frames.yarnBall(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "yarn" ? root.detailColor : "transparent"
      strokeWidth: 0.65
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "yarn" ? Frames.yarnThread(root.frameIndex) : "" }
    }

    // Fluttering butterfly prop
    ShapePath {
      fillColor: root.pose === "butterfly" ? root.butterflyColor : "transparent"
      strokeWidth: 0
      PathSvg { path: root.pose === "butterfly" ? Frames.butterfly(root.frameIndex) : "" }
    }

    // Dust trails the zoomies or the skid after a missed pounce.
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "laserMiss" ? root.iconColor : "#a5aebe"
      strokeWidth: 0.9
      capStyle: ShapePath.RoundCap
      PathSvg {
        path: root.pose === "zoomies" || root.pose === "laserMiss" ? Frames.zoomiesDust(root.frameIndex) : ""
      }
    }

    // Happy pets and kneading get a heart; a disturbed nap gets an exclamation.
    ShapePath {
      fillColor: root.pose === "pet" || root.pose === "knead" ? root.heartColor : "transparent"
      strokeWidth: 0
      PathSvg { path: root.pose === "pet" || root.pose === "knead" ? Frames.heart(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: Commons.Color.warning
      strokeWidth: 1.35
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "sleepPet" && root.frameIndex < 8 ? "M 22.5 1.5 L 22.5 3.6 M 22.5 5.4 L 22.5 5.6" : "" }
    }

    // Floating Z while curled up asleep
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.isNapping ? root.iconColor : "transparent"
      strokeWidth: 1.35
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.isNapping ? Frames.sleepZ(root.sleepFrame) : "" }
    }

    // Badges: a bold icon beside her that names the moment at bar size (see Frames.badge)
    ShapePath {
      fillColor: root.badgeInk(root.badge[0][1])
      strokeColor: root.badgeInk(root.badge[0][2])
      strokeWidth: root.badge[0][3]
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.badge[0][0] }
    }
    ShapePath {
      fillColor: root.badgeInk(root.badge[1][1])
      strokeColor: root.badgeInk(root.badge[1][2])
      strokeWidth: root.badge[1][3]
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.badge[1][0] }
    }
    ShapePath {
      fillColor: root.badgeInk(root.badge[2][1])
      strokeColor: root.badgeInk(root.badge[2][2])
      strokeWidth: root.badge[2][3]
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.badge[2][0] }
    }
    ShapePath {
      fillColor: root.badgeInk(root.badge[3][1])
      strokeColor: root.badgeInk(root.badge[3][2])
      strokeWidth: root.badge[3][3]
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.badge[3][0] }
    }
  }
}
