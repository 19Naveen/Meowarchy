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
  property color screenColor: "#7df9aa"
  property int lookDirection: 0
  width: iconSize * Frames.VIEWBOX_WIDTH / Frames.VIEWBOX_HEIGHT
  height: iconSize

  readonly property bool isCurledSleep: root.pose === "sleep"
    || (root.pose === "sleepPet" && root.frameIndex < 2)
    || root.pose === "sleepMeow" || root.pose === "yawn"
    || (root.pose === "tuck" && root.frameIndex >= 8)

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

    // Main cat body silhouette
    ShapePath {
      fillColor: root.iconColor
      strokeWidth: 0
      PathSvg { path: Frames.body(root.pose, root.frameIndex) }
    }

    // Subtle head turn when hovered (non-laser fallback)
    ShapePath {
      fillColor: root.lookDirection ? root.iconColor : "transparent"
      strokeWidth: 0
      PathSvg { path: root.lookDirection ? Frames.hoverHead(root.lookDirection) : "" }
    }

    // Crisp 2-eye face expressions & head contours
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.detailColor
      strokeWidth: 0.95
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.lookDirection ? Frames.hoverFace(root.lookDirection) : Frames.face(root.pose, root.frameIndex) }
    }

    // Layered bordered fluffy tail wrapping across the front for Curled-Up Cat Nap
    ShapePath {
      fillColor: root.isCurledSleep ? Qt.lighter(root.iconColor, 1.14) : "transparent"
      strokeColor: root.isCurledSleep ? root.detailColor : "transparent"
      strokeWidth: 0.95
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.isCurledSleep ? Frames.sleepTail(root.frameIndex) : "" }
    }

    // Clearly bordered & highlighted bent paw during paw wash
    ShapePath {
      fillColor: root.pose === "groom" ? Qt.lighter(root.iconColor, 1.16) : "transparent"
      strokeColor: root.pose === "groom" ? root.detailColor : "transparent"
      strokeWidth: 1.05
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "groom" ? Frames.groomPaw(root.frameIndex) : "" }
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
      fillColor: root.pose === "boxSit" ? Qt.lighter(root.iconColor, 1.16) : "transparent"
      strokeColor: root.pose === "boxSit" ? root.detailColor : "transparent"
      strokeWidth: 0.85
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "boxSit" ? Frames.boxPaws(root.frameIndex) : "" }
    }

    // Alternating highlighted kneading paws ("making biscuits")
    ShapePath {
      fillColor: root.pose === "knead" ? Qt.lighter(root.iconColor, 1.16) : "transparent"
      strokeColor: root.pose === "knead" ? root.detailColor : "transparent"
      strokeWidth: 0.95
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "knead" ? Frames.kneadPaws(root.frameIndex) : "" }
    }

    // Coding / AI Agent: mini glowing laptop + alternating typing paws
    ShapePath {
      fillColor: root.pose === "coding" ? "#8c9aaf" : "transparent"
      strokeColor: root.pose === "coding" ? root.detailColor : "transparent"
      strokeWidth: 0.7
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "coding" ? Frames.laptopProp() : "" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "coding" ? root.screenColor : "transparent"
      strokeWidth: 0.8
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "coding" ? Frames.laptopScreen(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: root.pose === "coding" ? Qt.lighter(root.iconColor, 1.16) : "transparent"
      strokeColor: root.pose === "coding" ? root.detailColor : "transparent"
      strokeWidth: 0.85
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "coding" ? Frames.typingPaws(root.frameIndex) : "" }
    }

    // Movie / YouTube: fluffy popcorn + red bucket
    ShapePath {
      fillColor: root.pose === "movie" ? "#fff4c2" : "transparent"
      strokeColor: root.pose === "movie" ? root.detailColor : "transparent"
      strokeWidth: 0.6
      PathSvg { path: root.pose === "movie" ? Frames.popcornTop(root.frameIndex) : "" }
    }
    ShapePath {
      fillColor: root.pose === "movie" ? root.popcornColor : "transparent"
      strokeColor: root.pose === "movie" ? root.detailColor : "transparent"
      strokeWidth: 0.7
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "movie" ? Frames.popcornBucket() : "" }
    }

    // Music: cute headphones + golden floating music note
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "music" ? root.headphoneColor : "transparent"
      strokeWidth: 1.15
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "music" ? Frames.headphones(root.frameIndex) : "" }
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
      fillColor: root.pose === "gaming" ? "#4e566c" : "transparent"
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
      strokeWidth: 0.65
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "reading" ? Frames.bookProp() : "" }
    }

    // Fish prop during evening dinner
    ShapePath {
      fillColor: root.pose === "eat" ? root.iconColor : "transparent"
      strokeWidth: 0
      PathSvg { path: root.pose === "eat" ? Frames.fish(root.frameIndex) : "" }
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

    // Zoomies speed-dust streaks
    ShapePath {
      fillColor: "transparent"
      strokeColor: root.pose === "zoomies" ? "#a5aebe" : "transparent"
      strokeWidth: 0.9
      capStyle: ShapePath.RoundCap
      PathSvg { path: root.pose === "zoomies" ? Frames.zoomiesDust(root.frameIndex) : "" }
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
      strokeColor: root.pose === "sleep" ? root.iconColor : "transparent"
      strokeWidth: 1.35
      capStyle: ShapePath.RoundCap
      joinStyle: ShapePath.RoundJoin
      PathSvg { path: root.pose === "sleep" ? Frames.sleepZ(root.frameIndex) : "" }
    }
  }
}
