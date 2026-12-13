import QtQuick
import QtQuick.Shapes
import qs.Commons
import qs.Commons as Commons
import qs.Ui

Item {
  id: root
  property var bar: null
  property var care: null
  property bool ready: false
  property bool failed: false
  signal refill()
  signal openDetails()
  implicitWidth: Style.space(24)
  implicitHeight: Style.space(18)

  readonly property real food: care ? Math.max(0, Math.min(100, Number(care.food) || 0)) : 0
  readonly property color foreground: bar ? bar.barForeground : Commons.Color.foreground
  readonly property color dishColor: root.ready && root.food <= 40 ? Commons.Color.warning : "#6e88a6"
  readonly property string label: failed ? strings.t("care.unavailable")
    : !ready ? strings.t("care.loading")
    : strings.t("care.bowl").arg(Commons.I18n.formatNumber(Math.round(food)))

  Commons.Translations { id: strings; directory: Qt.resolvedUrl("../../i18n") }

  Shape {
    anchors.horizontalCenter: parent.horizontalCenter
    anchors.verticalCenter: parent.verticalCenter
    anchors.verticalCenterOffset: Style.space(3)
    width: 16
    height: 12
    scale: Math.min(root.width / width, root.height / height, Style.space(16) / width)
    preferredRendererType: Shape.CurveRenderer
    antialiasing: true

    // Shaded inner dish well so an empty or low bowl shows depth.
    ShapePath {
      fillColor: Qt.darker(root.dishColor, 1.85)
      strokeColor: Qt.lighter(root.dishColor, 1.32)
      strokeWidth: 0.65
      PathSvg { path: "M 1.6 4.2 A 6.4 1.65 0 1 1 14.4 4.2 A 6.4 1.65 0 1 1 1.6 4.2 Z" }
    }

    // Kibble mound rising inside the dish well according to food level.
    ShapePath {
      fillColor: root.food > 4 ? "#d99247" : "transparent"
      strokeColor: root.food > 4 ? "#a86424" : "transparent"
      strokeWidth: 0.4
      joinStyle: ShapePath.RoundJoin
      PathSvg {
        path: root.food > 4
          ? "M 2.5 4.4 Q 8.0 " + (4.5 - 2.9 * root.food / 100).toFixed(2) + " 13.5 4.4 Q 8.0 5.5 2.5 4.4 Z"
          : ""
      }
    }

    // Crunchy kibble highlights visible as the mound fills.
    ShapePath {
      fillColor: root.food > 25 ? "#b56b26" : "transparent"
      strokeWidth: 0
      PathSvg {
        path: (root.food > 25 ? "M 4.4 4.2 A 0.75 0.55 0 1 1 5.9 4.2 A 0.75 0.55 0 1 1 4.4 4.2 Z " : "")
          + (root.food > 55 ? "M 9.6 3.7 A 0.7 0.5 0 1 1 11.0 3.7 A 0.7 0.5 0 1 1 9.6 3.7 Z" : "")
      }
    }
    ShapePath {
      fillColor: root.food > 45 ? "#f2c185" : "transparent"
      strokeWidth: 0
      PathSvg {
        path: (root.food > 45 ? "M 6.3 3.7 A 0.65 0.48 0 1 1 7.6 3.7 A 0.65 0.48 0 1 1 6.3 3.7 Z " : "")
          + (root.food > 78 ? "M 7.5 2.8 A 0.65 0.45 0 1 1 8.8 2.8 A 0.65 0.45 0 1 1 7.5 2.8 Z" : "")
      }
    }

    // Curved ceramic bowl front wall.
    ShapePath {
      fillColor: root.dishColor
      strokeColor: Commons.Color.background
      strokeWidth: 0.65
      joinStyle: ShapePath.RoundJoin
      PathSvg {
        path: "M 1.4 4.2 Q 8.0 5.75 14.6 4.2 C 14.8 7.5 13.4 10.2 11.4 10.7 Q 8.0 11.4 4.6 10.7 C 2.6 10.2 1.2 7.5 1.4 4.2 Z"
      }
    }

    // Front lip highlight & subtle side ceramic shine.
    ShapePath {
      fillColor: "transparent"
      strokeColor: Qt.lighter(root.dishColor, 1.38)
      strokeWidth: 0.6
      capStyle: ShapePath.RoundCap
      PathSvg { path: "M 1.9 4.45 Q 8.0 5.85 14.1 4.45 M 2.9 6.2 Q 3.1 8.3 4.3 9.4" }
    }

    // Small front emblem so it reads unmistakably as a pet dish.
    ShapePath {
      fillColor: Qt.lighter(root.dishColor, 1.48)
      strokeWidth: 0
      PathSvg {
        path: "M 8.0 9.3 C 7.0 8.6 6.4 7.8 7.05 7.25 C 7.45 6.92 8.0 7.3 8.0 7.65 C 8.0 7.3 8.55 6.92 8.95 7.25 C 9.6 7.8 9.0 8.6 8.0 9.3 Z"
      }
    }
  }

  WidgetButton {
    anchors.fill: parent
    bar: root.bar
    labelVisible: false
    hasVisualContent: true
    tooltipText: root.label
    Accessible.role: Accessible.Button
    Accessible.name: root.label
    activeFocusOnTab: true
    Keys.onReturnPressed: if (root.ready) root.refill()
    Keys.onSpacePressed: if (root.ready) root.refill()
    onPressed: function(button) {
      if (button === Qt.RightButton) root.openDetails()
      else if (button === Qt.LeftButton && root.ready) root.refill()
    }
  }
}
