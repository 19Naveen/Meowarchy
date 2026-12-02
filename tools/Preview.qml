import QtQuick
import Quickshell
import "src/components" as Cat

ShellRoot {
  PanelWindow {
    visible: true
    color: "#14141c"
    implicitWidth: 1600
    implicitHeight: 760
    exclusiveZone: -1

    anchors {
      top: true
      left: true
    }

    Item {
      id: content
      anchors.fill: parent

      readonly property string outPath: Quickshell.env("MEOWARCHY_PREVIEW_OUT") || "/tmp/meowarchy-preview.png"
      readonly property string framesDir: Quickshell.env("MEOWARCHY_FRAMES_DIR") || ""
      readonly property int totalFrames: parseInt(Quickshell.env("MEOWARCHY_FRAMES") || "60")
      readonly property real fps: parseFloat(Quickshell.env("MEOWARCHY_FPS") || "15")
      property int frame: 0
      readonly property real t: frame / fps

      function pad4(n) {
        return ("0000" + n).slice(-4)
      }

      function grabFrame() {
        if (framesDir) {
          if (frame >= totalFrames) {
            Qt.quit()
            return
          }
          content.grabToImage(function(result) {
            var path = framesDir + "/frame_" + content.pad4(content.frame) + ".png"
            if (!result.saveToFile(path))
              console.log("Meowarchy preview: failed to save " + path)
            content.frame += 1
            nextFrame.restart()
          }, Qt.size(content.width, content.height))
          return
        }

        content.grabToImage(function(result) {
          if (result && result.saveToFile(content.outPath)) {
            console.log("Meowarchy preview saved to " + content.outPath)
          } else {
            console.log("Meowarchy preview save failed")
          }
          Qt.quit()
        }, Qt.size(content.width, content.height))
      }

      readonly property color cream: "#f4ead8"
      readonly property color cat: "#e7c79a"
      readonly property color muted: "#938da6"
      readonly property color card: "#1c1c28"
      readonly property color line: "#34344a"

      Rectangle {
        anchors.fill: parent
        gradient: Gradient {
          GradientStop { position: 0.0; color: "#191924" }
          GradientStop { position: 0.55; color: "#14141d" }
          GradientStop { position: 1.0; color: "#0f0f15" }
        }
      }

      Rectangle {
        x: -180; y: -220; width: 720; height: 720; radius: 360
        color: "#302546"; opacity: 0.46
      }
      Repeater {
        model: 42
        delegate: Rectangle {
          required property int index
          x: 70 + (index % 14) * 108
          y: 640 + Math.floor(index / 14) * 26
          width: 3; height: 3; radius: 2
          color: "#5d5872"; opacity: 0.25
        }
      }

      Rectangle {
        x: 96; y: 86; width: 202; height: 34; radius: 17
        color: "#262635"; border.color: "#3c3c55"; border.width: 1
        Text {
          anchors.centerIn: parent
          text: "OMARCHY BAR WIDGET"
          color: "#cfc9dd"
          font.family: "CaskaydiaMono Nerd Font Mono"
          font.pixelSize: 12
          font.letterSpacing: 1.5
        }
      }

      Column {
        x: 98; y: 136; width: 640; spacing: 14

        Text {
          text: "Meowarchy"
          color: content.cream
          font.family: "Adwaita Sans"
          font.pixelSize: 96
          font.weight: Font.Bold
        }

        Text {
          width: parent.width
          text: "A living, window-aware cat for the Omarchy bar."
          color: "#d4cede"
          font.family: "Adwaita Sans"
          font.pixelSize: 26
          wrapMode: Text.WordWrap
        }

        Text {
          width: parent.width
          text: "Naps, patrols, chases your laser, and reacts to the app you are using — without reading window titles."
          color: content.muted
          font.family: "Adwaita Sans"
          font.pixelSize: 21
          lineHeight: 1.35
          wrapMode: Text.WordWrap
        }

        Row {
          spacing: 12
          Repeater {
            model: ["laser play", "app reactions", "food + care", "no network"]
            delegate: Rectangle {
              required property string modelData
              width: chip.implicitWidth + 30
              height: 36
              radius: 18
              color: "#20202d"
              border.color: "#34344a"
              border.width: 1
              Text {
                id: chip
                anchors.centerIn: parent
                text: modelData
                color: "#bdb6cc"
                font.family: "Adwaita Sans"
                font.pixelSize: 18
              }
            }
          }
        }
      }

      Text {
        x: 100; y: 642
        text: "github.com/19Naveen/Meowarchy"
        color: "#b9b2c9"
        font.family: "CaskaydiaMono Nerd Font Mono"
        font.pixelSize: 18
      }
      Text {
        x: 100; y: 676
        text: "MIT  ·  QML for Quickshell  ·  one small bar pet"
        color: "#7d7690"
        font.family: "CaskaydiaMono Nerd Font Mono"
        font.pixelSize: 16
      }

      Rectangle {
        x: 760; y: 84; width: 744; height: 592; radius: 32
        color: content.card
        border.color: content.line
        border.width: 1

        Rectangle {
          x: 24; y: 24; width: 330; height: 258; radius: 22
          color: "#222230"; border.color: "#303044"; border.width: 1
          Cat.CatIcon {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 20
            iconSize: 176
            pose: "coding"
            frameIndex: Math.floor(content.t * 5)
            iconColor: content.cat
          }
          Text {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 218
            text: "FOCUS"
            color: "#8fd8b0"
            font.family: "CaskaydiaMono Nerd Font Mono"
            font.pixelSize: 19
            font.letterSpacing: 1.8
          }
        }

        Rectangle {
          x: 390; y: 24; width: 330; height: 258; radius: 22
          color: "#222230"; border.color: "#303044"; border.width: 1
          Cat.CatIcon {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 20
            iconSize: 176
            pose: "music"
            frameIndex: Math.floor(content.t * 3)
            iconColor: content.cat
          }
          Text {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 218
            text: "MUSIC"
            color: "#8fc7ef"
            font.family: "CaskaydiaMono Nerd Font Mono"
            font.pixelSize: 19
            font.letterSpacing: 1.8
          }
        }

        Rectangle {
          id: laserCell
          x: 24; y: 310; width: 330; height: 258; radius: 22
          color: "#222230"; border.color: "#303044"; border.width: 1
          Cat.CatIcon {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 20
            iconSize: 176
            pose: "laserStalk"
            frameIndex: Math.floor(content.t * 6)
            iconColor: content.cat
          }

          Item {
            x: 250 + 5 * Math.sin(content.t * Math.PI / 2)
            y: 60 + 4 * Math.sin(content.t * Math.PI)

            Rectangle {
              x: 34; y: 14; width: 26; height: 26; radius: 13
              color: "#ff5a6e"
              opacity: 0.16 + 0.05 * Math.sin(content.t * Math.PI)
            }
            Rectangle {
              x: 40; y: 20; width: 14; height: 14; radius: 7
              color: "#ff5a6e"
            }
            Repeater {
              model: [0, 1, 2]
              delegate: Rectangle {
                required property int index
                x: 12 - index * 16; y: 28 + index * 4
                width: 5 - index; height: 5 - index; radius: 3
                color: "#ff5a6e"; opacity: 0.5 - index * 0.13
              }
            }
          }

          Text {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 218
            text: "LASER"
            color: "#ff8b98"
            font.family: "CaskaydiaMono Nerd Font Mono"
            font.pixelSize: 19
            font.letterSpacing: 1.8
          }
        }

        Rectangle {
          x: 390; y: 310; width: 330; height: 258; radius: 22
          color: "#222230"; border.color: "#303044"; border.width: 1
          Cat.CatIcon {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 20
            iconSize: 176
            pose: "sleep"
            frameIndex: Math.floor(content.t)
            iconColor: content.cat
          }
          Text {
            anchors.horizontalCenter: parent.horizontalCenter
            y: 218
            text: "CATNAP"
            color: "#c5a5ef"
            font.family: "CaskaydiaMono Nerd Font Mono"
            font.pixelSize: 19
            font.letterSpacing: 1.8
          }
        }
      }
    }

    Timer {
      id: nextFrame
      interval: 30
      repeat: false
      onTriggered: content.grabFrame()
    }

    Timer {
      interval: 800
      running: true
      repeat: false
      onTriggered: content.grabFrame()
    }
  }
}
