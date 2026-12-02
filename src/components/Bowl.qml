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
  readonly property string label: failed ? strings.t("care.unavailable")
    : !ready ? strings.t("care.loading")
    : strings.t("care.bowl").arg(Commons.I18n.formatNumber(Math.round(food)))

  Commons.Translations { id: strings; directory: Qt.resolvedUrl("../../i18n") }

  Shape {
    anchors.horizontalCenter: parent.horizontalCenter
    anchors.verticalCenter: parent.verticalCenter
    anchors.verticalCenterOffset: Style.space(4)
    width: 15
    height: 10
    scale: Math.min(root.width / width, root.height / height, Style.space(15) / width)
    preferredRendererType: Shape.CurveRenderer
    antialiasing: true

    ShapePath {
      fillColor: root.food > 4 ? "#e09f5a" : "transparent"
      strokeWidth: 0
      PathSvg { path: "M 2.2 3.5 Q 7.3 " + (3.5 - 5 * root.food / 100).toFixed(1) + " 12.4 3.5 Z" }
    }
    ShapePath {
      fillColor: root.ready && root.food <= 40
        ? Commons.Color.warning : Qt.darker(root.foreground, 1.35)
      strokeColor: Commons.Color.background
      strokeWidth: 0.7
      joinStyle: ShapePath.RoundJoin
      // Original milk-bowl silhouette, scaled into this dish's own coordinates.
      PathSvg { path: "M 1 3.2 L 13.6 3.2 L 11.8 8.6 L 2.8 8.6 Z" }
    }
    ShapePath {
      fillColor: "transparent"
      strokeColor: Qt.lighter(root.foreground, 1.15)
      strokeWidth: 0.65
      capStyle: ShapePath.RoundCap
      PathSvg { path: "M 1.8 3.7 L 12.8 3.7" }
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
