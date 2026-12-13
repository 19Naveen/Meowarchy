.pragma library

var VIEWBOX_WIDTH = 24
var VIEWBOX_HEIGHT = 18

function pick(frames, index) {
  return frames[((Math.floor(index) % frames.length) + frames.length) % frames.length]
}

// ============================================================================
// REFERENCE ANATOMY: Fish Dinner (EAT_FRAMES)
// ============================================================================
var EAT_FRAMES = [
  "M 6.8 6.4 L 7.4 2.6 L 10.2 5.0 Q 11.6 4.8 12.6 5.2 L 14.4 2.8 L 15.0 6.6 Q 16.6 8.2 16.0 10.6 Q 15.4 12.0 13.8 12.4 L 14.8 15.8 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.6 13.6 Q 3.6 11.4 4.8 9.8 Q 2.6 9.8 1.4 8.2 Q 0.8 7.0 2.0 6.4 Q 3.2 6.0 4.2 7.4 Q 5.0 8.2 5.8 8.2 Q 6.2 7.2 6.8 6.4 Z",
  "M 7.8 7.6 L 8.6 3.8 L 11.2 6.0 Q 12.6 5.8 13.6 6.2 L 15.4 4.0 L 15.8 7.8 Q 17.4 9.4 16.8 11.6 Q 16.0 12.8 14.2 13.0 L 14.8 16.0 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.8 13.6 Q 4.0 11.4 5.4 10.0 Q 3.0 10.6 1.4 9.4 Q 0.6 8.4 1.6 7.4 Q 2.8 6.8 4.2 8.0 Q 5.2 8.8 6.2 8.8 Q 7.0 8.0 7.8 7.6 Z",
  "M 6.8 6.0 L 7.4 2.2 L 10.2 4.6 Q 11.6 4.4 12.6 4.8 L 14.4 2.4 L 15.0 6.2 Q 16.6 7.8 16.0 10.2 Q 15.4 11.6 13.8 12.2 L 14.8 15.8 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.6 13.6 Q 3.6 11.2 4.8 9.6 Q 2.8 8.0 2.2 5.6 Q 2.0 4.2 3.4 4.0 Q 4.6 4.0 4.8 5.8 Q 5.0 7.2 5.8 7.8 Q 6.2 6.8 6.8 6.0 Z",
  "M 7.6 7.2 L 8.4 3.4 L 11.0 5.6 Q 12.4 5.4 13.4 5.8 L 15.2 3.6 L 15.6 7.4 Q 17.2 9.0 16.6 11.2 Q 15.8 12.6 14.0 12.8 L 14.8 16.0 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.8 13.6 Q 4.0 11.4 5.2 9.8 Q 2.8 9.6 1.6 8.0 Q 1.0 6.8 2.2 6.2 Q 3.4 5.8 4.4 7.2 Q 5.2 8.2 6.2 8.4 Q 6.8 7.6 7.6 7.2 Z"
]

var EAT_FACE_FRAMES = [
  "M 10.4 8.2 L 10.4 8.9 M 13.4 8.2 L 13.4 8.9",
  "M 10.8 9.4 Q 11.5 8.6 12.2 9.4 M 13.8 9.4 Q 14.5 8.6 15.2 9.4",
  "M 10.0 8.0 Q 10.7 7.2 11.4 8.0 M 13.0 8.0 Q 13.7 7.2 14.4 8.0",
  "M 10.6 9.0 Q 11.3 8.2 12.0 9.0 M 13.6 9.0 Q 14.3 8.2 15.0 9.0"
]

// ============================================================================
// TREAT: she spots the fish, takes three bites (it shrinks after each one
// and is gone after the last), licks her lips, then sits content. One step per 360 ms frame.
// ============================================================================
var FISH_STAGES = [
  // whole fish, head toward her
  "M 16.6 13.8 Q 18.8 10.8 21.4 13.2 L 23.6 11.2 L 23.4 16.2 L 21.4 14.4 Q 18.8 16.6 16.6 13.8 Z",
  // head bitten off: scalloped bite edge
  "M 17.6 12.3 Q 19.4 11.3 21.4 13.2 L 23.6 11.2 L 23.4 16.2 L 21.4 14.4 Q 19.4 16.3 17.6 15.3 Q 18.4 14.8 18.0 14.2 Q 18.7 13.6 18.0 13.0 Q 18.5 12.6 17.6 12.3 Z",
  // only the back half left
  "M 19.4 12.0 Q 20.6 12.2 21.4 13.2 L 23.6 11.2 L 23.4 16.2 L 21.4 14.4 Q 20.6 15.4 19.4 15.6 Q 20.1 15.0 19.8 14.4 Q 20.4 13.8 19.8 13.2 Q 20.2 12.6 19.4 12.0 Z",
  // all gone
  ""
]
var TREAT_LOOK = "M 11.0 8.5 L 11.0 9.2 M 14.0 8.5 L 14.0 9.2"
var TREAT_HAPPY = "M 9.7 8.6 Q 10.4 7.8 11.1 8.6 M 12.7 8.6 Q 13.4 7.8 14.1 8.6"
var TREAT_CHEW = TREAT_HAPPY + " M 11.2 10.3 Q 11.6 10.8 12.0 10.3 Q 12.4 10.8 12.8 10.3"
// [body, face, fish stage]; the last step holds to the end of the treat.
var TREAT_STEPS = [
  [EAT_FRAMES[0], EAT_FACE_FRAMES[0], 0], [EAT_FRAMES[0], TREAT_LOOK, 0],
  [EAT_FRAMES[1], EAT_FACE_FRAMES[1], 0], [EAT_FRAMES[0], TREAT_CHEW, 1],
  [EAT_FRAMES[1], EAT_FACE_FRAMES[1], 1], [EAT_FRAMES[0], TREAT_CHEW, 2],
  [EAT_FRAMES[1], EAT_FACE_FRAMES[1], 2], [EAT_FRAMES[0], TREAT_CHEW, 3],
  [EAT_FRAMES[0], TREAT_HAPPY, 3], [EAT_FRAMES[0], TREAT_CHEW, 3],
  [EAT_FRAMES[0], TREAT_HAPPY, 3]
]
function treatStep(index) { return TREAT_STEPS[Math.max(0, Math.min(Math.floor(index) || 0, TREAT_STEPS.length - 1))] }

// ============================================================================
// TRUE CURLED-UP CAT NAP ("Cat Croissant")
// Round tucked cat body + distinct Fish-Dinner cat head nestled in front +
// SEPARATE bordered fluffy tail curling around the front paws under the chin!
// ============================================================================
function curledNapBody(earX, earY) {
  return "M 3.6 16.4 Q 1.6 14.8 2.4 10.8 Q 3.6 6.8 8.8 6.8 Q 11.6 6.8 13.2 8.4 L 14.0 4.6 L 16.2 7.0 Q 17.4 6.8 18.4 7.1 L "
    + earX + " " + earY + " L 20.6 8.4 Q 22.2 10.2 21.4 13.4 Q 20.4 16.6 16.6 16.8 L 5.6 16.8 Q 4.2 16.8 3.6 16.4 Z"
}

var SLEEP_FRAMES = [
  // Frame 0: Cozy curled cat croissant (exhale)
  curledNapBody(20.2, 4.8),
  // Frame 1: Gentle breathing rise (inhale)
  "M 3.6 16.4 Q 1.6 14.6 2.4 10.2 Q 3.6 6.0 8.8 6.0 Q 11.6 6.0 13.2 7.8 L 14.0 4.2 L 16.2 6.6 Q 17.4 6.4 18.4 6.7 L 20.2 4.4 L 20.6 8.0 Q 22.2 9.8 21.4 13.2 Q 20.4 16.6 16.6 16.8 L 5.6 16.8 Q 4.2 16.8 3.6 16.4 Z"
]

// Layered bordered fluffy tail wrapping from the left haunch right across the front!
var SLEEP_TAIL_FRAMES = [
  "M 3.2 13.8 Q 3.8 16.6 8.4 16.8 L 14.2 16.8 Q 16.4 16.8 16.4 15.2 Q 16.4 13.8 14.2 14.0 L 8.8 14.2 Q 6.0 14.2 5.4 12.6 Q 4.8 11.4 3.6 12.0 Q 2.8 12.6 3.2 13.8 Z",
  "M 3.2 13.6 Q 3.8 16.6 8.4 16.8 L 14.4 16.8 Q 16.6 16.8 16.6 15.0 Q 16.6 13.6 14.4 13.8 L 8.8 14.0 Q 6.0 14.0 5.4 12.4 Q 4.8 11.2 3.6 11.8 Q 2.8 12.4 3.2 13.6 Z"
]

var SLEEP_FACE_FRAMES = [
  // Subtle head-to-body curve + TWO clearly separated sleeping eyes + tiny nose dot
  "M 12.8 8.8 Q 11.6 11.0 12.6 13.2 M 14.8 10.8 Q 15.5 11.5 16.2 10.8 M 18.2 10.8 Q 18.9 11.5 19.6 10.8",
  "M 12.8 8.4 Q 11.6 10.6 12.6 12.8 M 14.8 10.4 Q 15.5 11.1 16.2 10.4 M 18.2 10.4 Q 18.9 11.1 19.6 10.4"
]

var SLEEP_Z_FRAMES = [
  "M 19.6 1.4 L 22.8 1.4 L 19.6 4.0 L 22.8 4.0",
  "M 20.2 0.8 L 23.4 0.8 L 20.2 3.4 L 23.4 3.4"
]

// ============================================================================
// STANDING CAT TEMPLATE: every walking and standing body is built from the same
// torso, head, tail and four equal-width legs, so legs never change size between
// frames. Parts overlap and are all wound clockwise; the body layer uses a
// Winding fill so they merge into one silhouette.
// ============================================================================
var LEG_RADIUS = 1.05
var FLOOR_Y = 16.8

function fix2(v) { return (Math.round(v * 100) / 100).toFixed(2) }
// A rounded limb from (x1, y1) to (x2, y2), wound clockwise on screen.
function limb(x1, y1, x2, y2, r) {
  var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1
  var ux = (x2 - x1) / len, uy = (y2 - y1) / len, nx = -uy * r, ny = ux * r
  if ((x2 - x1) * ny - (y2 - y1) * nx > 0) { nx = -nx; ny = -ny }
  function p(x, y) { return fix2(x) + " " + fix2(y) }
  var ax = x1 + nx, ay = y1 + ny, bx = x2 + nx, by = y2 + ny, cx = x2 - nx, cy = y2 - ny, dx = x1 - nx, dy = y1 - ny
  return "M " + p(ax, ay) + " L " + p(bx, by) + " Q " + p(bx + ux * r, by + uy * r) + " " + p(x2 + ux * r, y2 + uy * r)
    + " Q " + p(cx + ux * r, cy + uy * r) + " " + p(cx, cy) + " L " + p(dx, dy)
    + " Q " + p(dx - ux * r, dy - uy * r) + " " + p(x1 - ux * r, y1 - uy * r) + " Q " + p(ax - ux * r, ay - uy * r) + " " + p(ax, ay) + " Z"
}
function shifted(path, dx, dy) {
  var k = 0
  return path.replace(/-?\d+(?:\.\d+)?/g, function(v) { return fix2(parseFloat(v) + (k++ % 2 ? dy : dx)) })
}

// v1.0.0's rounded body: a soft dip along the back, a full chest and a round rump.
var STAND_TORSO = "M 5.6 8.0 Q 8.6 6.6 13.2 7.0 Q 15.6 7.2 17.4 8.6 Q 18.6 10.0 18.4 11.6 Q 17.8 12.9 16.4 13.0 Q 11.6 13.4 7.0 12.8 Q 4.4 12.4 4.2 10.4 Q 4.2 8.8 5.6 8.0 Z"
var STAND_HEAD = "M 14.2 7.4 Q 14.2 6.4 14.6 6.0 L 15.2 2.2 L 17.8 4.6 Q 19.0 4.4 20.0 4.8 L 21.6 2.4 L 22.0 6.2 Q 23.4 7.8 22.8 10.0 Q 22.0 11.6 19.6 11.6 Q 16.0 11.6 14.8 10.6 Q 14.2 9.6 14.2 7.4 Z"
// Leg roots along the belly: back-far, back-near, front-far, front-near.
var LEG_ROOTS = [6.2, 8.5, 14.6, 16.9]
var TAILS = {
  down: [[5.0, 9.8], [2.2, 10.4], [2.0, 13.6]],
  curl: [[5.0, 9.4], [1.8, 8.4], [3.0, 4.4]],
  curlBack: [[5.0, 9.4], [1.4, 9.0], [2.0, 5.0]],
  up: [[5.0, 9.0], [3.2, 7.2], [4.0, 2.8]]
}

// swings: foot offset per leg (+ is toward her face); tail: a TAILS key.
function standCat(swings, tail, headDx, headDy) {
  var parts = [STAND_TORSO, shifted(STAND_HEAD, headDx || 0, headDy || 0)]
  // A thick tail along a quadratic curve through its three points, tapering toward the tip like v1.0.0's.
  var t = TAILS[tail], prev = t[0]
  for (var k = 1; k <= 6; k++) {
    var u = k / 6, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u
    var pt = [a * t[0][0] + b * t[1][0] + c * t[2][0], a * t[0][1] + b * t[1][1] + c * t[2][1]]
    parts.push(limb(prev[0], prev[1], pt[0], pt[1], 1.15 - k * 0.03))
    prev = pt
  }
  for (var i = 0; i < 4; i++)
    parts.push(limb(LEG_ROOTS[i], 11.8, LEG_ROOTS[i] + swings[i], FLOOR_Y - LEG_RADIUS, LEG_RADIUS))
  return parts.join(" ")
}

// ============================================================================
// UNIFIED CHONKY WALK & RUN
// ============================================================================
// Diagonal gait: back-near with front-far, then the other pair. Frame 1 is the passing pose.
var WALK_SWING = [[-1.0, 1.0, 1.0, -1.0], [-0.2, 0.2, 0.2, -0.2], [1.0, -1.0, -1.0, 1.0]]
var WALK_FRAMES = [
  standCat(WALK_SWING[0], "curl"),
  standCat(WALK_SWING[1], "curl"),
  standCat(WALK_SWING[2], "curlBack")
]
var SAD_WALK_FRAMES = [
  standCat(WALK_SWING[0], "down", 0, 0.4),
  standCat(WALK_SWING[1], "down", 0, 0.4),
  standCat(WALK_SWING[2], "down", 0, 0.4)
]

var RUN_FRAMES = [
  "M 5.4 8.2 Q 3.0 7.4 1.2 7.0 Q 0.2 6.6 0.6 5.4 Q 1.2 4.4 2.6 5.0 Q 4.2 5.6 6.0 6.4 Q 9.2 5.2 13.6 5.8 L 14.6 5.2 L 15.4 1.8 L 17.8 4.0 Q 19.0 3.8 20.0 4.2 L 21.6 2.0 L 22.0 5.6 Q 23.4 7.0 22.8 9.2 Q 22.0 10.6 20.2 10.8 Q 22.0 12.4 22.8 14.0 Q 23.0 15.2 21.8 15.4 Q 20.6 15.6 19.4 13.8 L 17.8 12.2 L 17.3 14.9 Q 17.1 16.4 15.8 16.2 Q 14.8 16.0 15.0 14.8 L 15.2 12.5 Q 13.4 13.0 8.6 12.2 L 5.6 15.4 Q 4.4 16.4 3.4 15.4 Q 2.6 14.4 4.2 12.6 L 5.4 11.2 Q 4.6 9.8 5.4 8.2 Z",
  "M 5.6 7.4 Q 3.4 5.6 2.4 3.4 Q 2.0 2.0 3.4 1.8 Q 4.6 1.8 5.2 3.4 Q 5.8 5.0 6.8 5.8 Q 9.8 4.2 13.6 5.0 L 14.4 4.6 L 15.2 1.2 L 17.6 3.4 Q 18.8 3.2 19.8 3.6 L 21.4 1.4 L 21.8 5.0 Q 23.2 6.4 22.6 8.6 Q 21.8 10.0 20.0 10.2 L 21.8 13.6 Q 22.2 15.0 21.0 15.4 Q 19.8 15.6 19.4 14.2 L 18.8 12.3 L 18.8 14.6 Q 18.2 16.0 16.8 15.8 Q 15.6 15.6 16.0 14.0 L 16.4 12.0 Q 13.0 12.6 10.0 12.2 L 10.6 15.0 Q 10.4 16.4 9.0 16.2 Q 7.8 16.0 7.6 14.4 L 7.2 12.0 L 5.6 14.6 Q 4.6 15.6 3.6 14.6 Q 3.0 13.6 4.4 11.6 Q 4.6 9.4 5.6 7.4 Z",
  "M 5.2 8.4 Q 2.8 8.2 1.0 7.8 Q 0.0 7.4 0.4 6.2 Q 1.0 5.2 2.4 5.6 Q 4.0 6.2 5.8 6.8 Q 9.0 5.4 13.8 5.8 L 14.8 5.4 L 15.6 2.0 L 18.0 4.2 Q 19.2 4.0 20.2 4.4 L 21.8 2.2 L 22.2 5.8 Q 23.6 7.2 23.0 9.4 Q 22.2 10.8 20.4 11.0 L 21.8 15.0 Q 22.0 16.4 20.6 16.4 Q 19.4 16.4 18.8 14.8 L 17.6 12.4 L 17.1 15.2 Q 16.9 16.5 15.6 16.3 Q 14.6 16.1 14.8 14.9 L 15.0 12.7 Q 13.0 13.2 8.4 12.4 L 6.4 15.8 Q 5.4 16.8 4.2 16.2 Q 3.2 15.6 4.2 13.8 L 5.2 11.8 Q 4.4 10.2 5.2 8.4 Z"
]

var RUN_FACE_FRAMES = [
  "M 17.4 6.6 L 17.4 7.3 M 20.2 6.6 L 20.2 7.3",
  "M 17.2 6.0 L 17.2 6.7 M 20.0 6.0 L 20.0 6.7",
  "M 17.6 6.8 L 17.6 7.5 M 20.4 6.8 L 20.4 7.5"
]

// ============================================================================
// STALK, POUNCE, LAND
// ============================================================================
var CROUCH_FRAME =
  "M 4.4 11.4 Q 2.2 11.2 0.8 9.8 Q 0.2 8.8 1.4 8.2 Q 2.6 7.8 3.8 9.2 Q 4.8 10.0 6.0 9.8 Q 9.4 8.6 13.6 9.2 L 14.6 8.4 L 15.2 4.8 L 17.8 7.0 Q 19.0 6.8 20.0 7.2 L 21.6 5.0 L 22.0 8.6 Q 23.4 10.2 22.8 12.2 Q 22.0 13.6 20.0 13.8 L 21.6 15.6 Q 22.0 16.8 20.4 16.8 L 16.8 16.8 Q 15.8 16.8 15.4 15.4 L 14.8 14.4 Q 11.4 14.8 8.4 14.6 Q 7.4 16.8 4.8 16.8 Q 3.0 16.8 3.2 14.8 Q 3.4 13.0 4.4 11.4 Z"

var CROUCH_WIGGLE_FRAME =
  "M 4.4 10.8 Q 2.0 9.8 1.2 7.8 Q 0.8 6.6 2.0 6.4 Q 3.2 6.4 4.0 8.0 Q 4.8 9.2 6.0 9.2 Q 9.4 8.0 13.6 9.0 L 14.6 8.4 L 15.2 4.8 L 17.8 7.0 Q 19.0 6.8 20.0 7.2 L 21.6 5.0 L 22.0 8.6 Q 23.4 10.2 22.8 12.2 Q 22.0 13.6 20.0 13.8 L 21.6 15.6 Q 22.0 16.8 20.4 16.8 L 16.8 16.8 Q 15.8 16.8 15.4 15.4 L 14.8 14.4 Q 11.4 14.8 8.4 14.6 Q 7.4 16.8 4.8 16.8 Q 3.0 16.8 3.2 14.4 Q 3.4 12.4 4.4 10.8 Z"

var CROUCH_CLOSED = "M 16.1 9.6 Q 16.9 10.5 17.7 10.0 M 19.6 10.0 Q 20.4 10.5 21.2 9.6"
var CROUCH_PEEK = "M 17.3 9.2 L 17.3 10.3 M 19.6 10.0 Q 20.4 10.5 21.2 9.6"
var CROUCH_OPEN = "M 17.4 9.6 L 17.4 10.3 M 20.2 9.6 L 20.2 10.3"

// Bowls are drawn by the widget, so the feeding cat lowers its muzzle cleanly in front of its paws.
var CARE_LOWERED = "M 4.2 11.0 Q 2.0 10.2 1.0 8.5 Q 0.4 7.3 1.5 6.8 Q 2.6 6.6 3.5 7.8 Q 4.6 9.1 6.0 9.1 Q 9.8 7.5 14.0 8.9 Q 15.1 9.3 16.2 9.4 L 16.6 6.1 L 18.8 8.3 Q 19.9 8.1 20.8 8.5 L 22.1 6.4 L 22.5 9.9 Q 23.6 11.4 23.3 13.1 Q 22.6 14.3 20.8 14.2 Q 19.2 14.1 18.2 13.4 Q 18.4 15.0 18.4 16.1 Q 18.4 16.8 17.3 16.8 L 15.8 16.8 Q 14.8 16.8 14.8 15.4 L 14.8 14.5 Q 11.6 14.9 8.4 14.6 Q 7.3 16.8 4.8 16.8 Q 3.1 16.7 3.3 14.8 Q 3.4 12.8 4.2 11.0 Z"
var CARE_NIBBLE = "M 4.2 11.0 Q 2.1 9.8 1.2 8.0 Q 0.6 6.8 1.7 6.4 Q 2.8 6.2 3.6 7.5 Q 4.6 9.0 6.0 9.0 Q 9.8 7.5 14.0 9.0 Q 15.2 9.5 16.3 9.7 L 16.8 6.6 L 19.0 8.8 Q 20.1 8.6 21.0 9.0 L 22.3 6.9 L 22.7 10.4 Q 23.8 12.0 23.5 13.7 Q 22.8 14.9 21.0 14.7 Q 19.3 14.5 18.2 13.6 Q 18.4 15.1 18.4 16.1 Q 18.4 16.8 17.3 16.8 L 15.8 16.8 Q 14.8 16.8 14.8 15.4 L 14.8 14.5 Q 11.6 14.9 8.4 14.6 Q 7.3 16.8 4.8 16.8 Q 3.1 16.7 3.3 14.8 Q 3.4 12.8 4.2 11.0 Z"

var POUNCE_FRAME =
  "M 5.0 8.6 Q 2.6 8.2 1.0 7.0 Q 0.2 6.0 1.2 5.2 Q 2.4 4.6 3.8 5.8 Q 4.8 6.8 6.2 7.2 Q 9.4 5.6 13.8 6.2 L 14.8 5.6 L 15.6 2.0 L 18.0 4.2 Q 19.2 4.0 20.2 4.4 L 21.8 2.2 L 22.2 5.8 Q 23.6 7.4 23.0 9.4 Q 22.2 10.8 20.4 11.0 L 23.2 13.8 Q 23.6 14.8 22.4 15.2 Q 21.4 15.4 19.8 13.8 L 17.6 12.2 L 17.1 14.8 Q 16.9 16.0 15.7 15.8 Q 14.7 15.6 14.9 14.5 L 15.2 12.4 Q 13.2 12.6 9.4 12.0 L 6.2 15.0 Q 5.0 15.8 4.0 14.8 Q 3.2 14.0 4.8 12.2 L 5.8 11.0 Q 4.8 10.0 5.0 8.6 Z"

// ============================================================================
// PAW WASH (Groom) - CLEANLY BORDERED, HIGHLIGHTED BENT CAT PAW + 2 CLEAR EYES
// ============================================================================
var GROOM_BODY_FRAMES = [EAT_FRAMES[0], EAT_FRAMES[1], EAT_FRAMES[2], EAT_FRAMES[0]]

function groomIndex(index) { return index < 3 ? 0 : index < 6 ? 1 : index < 12 ? 2 : 3 }

function groomPaw(index) {
  var phase = groomIndex(index)
  if (phase === 1) {
    return "M 12.0 14.2 Q 13.8 14.4 15.0 13.2 Q 15.6 11.4 17.0 11.0 Q 18.6 11.0 18.4 12.6 Q 18.2 14.0 16.4 14.8 Q 14.4 15.8 12.0 15.2 Z"
  }
  if (phase === 2) {
    return "M 12.0 13.6 Q 13.6 13.0 14.6 11.4 Q 15.0 8.6 16.6 8.2 Q 18.4 8.2 18.2 10.0 Q 18.0 11.4 16.6 12.6 Q 15.0 14.6 12.2 14.6 Z"
  }
  return ""
}

function groomFace(index) {
  var phase = groomIndex(index)
  if (phase === 1) return "M 10.4 9.0 Q 11.1 8.3 11.8 9.0 M 13.4 9.0 Q 14.1 8.3 14.8 9.0"
  if (phase === 2) return "M 9.8 8.0 Q 10.5 7.3 11.2 8.0 M 12.6 8.0 Q 13.3 7.3 14.0 8.0"
  return "M 10.4 8.2 L 10.4 8.9 M 13.4 8.2 L 13.4 8.9"
}

// ============================================================================
// WOOLEN YARN BALL PLAY (yarn) - TWO CLEAR SEPARATE EYES!
// ============================================================================
var YARN_BODY_FRAMES = [
  EAT_FRAMES[0],
  "M 7.2 6.8 L 7.8 3.0 L 10.6 5.4 Q 12.0 5.2 13.0 5.6 L 14.8 3.2 L 15.4 7.0 Q 17.0 8.6 16.4 10.8 Q 15.8 12.0 14.4 12.4 L 17.6 13.8 Q 18.4 14.4 17.6 15.2 Q 16.6 15.8 14.8 14.6 L 14.4 15.8 Q 14.2 17.0 13.0 17.0 L 5.6 17.0 Q 3.4 16.8 3.6 13.6 Q 3.6 11.4 4.8 9.8 Q 2.6 8.4 2.0 6.0 Q 1.8 4.6 3.2 4.4 Q 4.4 4.4 4.6 6.2 Q 5.0 7.6 5.8 8.0 Q 6.4 7.2 7.2 6.8 Z",
  "M 7.0 5.4 L 7.6 1.6 L 10.4 4.0 Q 11.8 3.8 12.8 4.2 L 14.6 1.8 L 15.2 5.6 Q 16.8 7.2 16.2 9.4 Q 15.6 10.8 14.2 11.2 L 17.2 10.4 Q 18.2 10.4 18.0 11.6 Q 17.6 12.6 15.2 12.6 L 14.6 15.2 Q 14.4 16.4 13.2 16.4 L 5.8 16.4 Q 3.8 16.2 4.0 13.0 Q 4.0 10.8 5.2 9.2 Q 2.8 9.2 1.6 7.6 Q 1.0 6.4 2.2 5.8 Q 3.4 5.4 4.4 6.8 Q 5.2 7.6 6.0 7.6 Q 6.4 6.4 7.0 5.4 Z",
  "M 7.6 7.4 L 8.4 3.6 L 11.0 5.8 Q 12.4 5.6 13.4 6.0 L 15.2 3.8 L 15.6 7.6 Q 17.2 9.2 16.6 11.4 Q 15.8 12.6 14.4 12.8 L 17.2 15.4 Q 17.6 16.6 16.2 16.8 L 5.6 17.0 Q 3.4 16.8 3.8 13.6 Q 4.0 11.4 5.2 9.8 Q 2.8 9.4 1.6 7.8 Q 1.0 6.6 2.2 6.0 Q 3.4 5.6 4.4 7.0 Q 5.2 8.0 6.2 8.2 Q 6.8 7.6 7.6 7.4 Z"
]
var YARN_FACE_FRAMES = [
  "M 10.2 8.2 L 10.2 8.9 M 13.4 8.2 L 13.4 8.9",
  "M 10.6 8.6 L 10.6 9.3 M 13.8 8.6 L 13.8 9.3",
  "M 9.8 7.4 Q 10.5 6.6 11.2 7.4 M 13.0 7.4 Q 13.7 6.6 14.4 7.4",
  "M 10.4 9.2 Q 11.1 8.4 11.8 9.2 M 13.6 9.2 Q 14.3 8.4 15.0 9.2"
]
var YARN_BALL_FRAMES = [
  "M 18.2 14.8 Q 18.2 12.6 20.4 12.6 Q 22.6 12.6 22.6 14.8 Q 22.6 17.0 20.4 17.0 Q 18.2 17.0 18.2 14.8 Z",
  "M 19.2 14.6 Q 19.2 12.4 21.4 12.4 Q 23.6 12.4 23.6 14.6 Q 23.6 16.8 21.4 16.8 Q 19.2 16.8 19.2 14.6 Z",
  "M 18.8 13.2 Q 18.8 11.0 21.0 11.0 Q 23.2 11.0 23.2 13.2 Q 23.2 15.4 21.0 15.4 Q 18.8 15.4 18.8 13.2 Z",
  "M 18.0 14.8 Q 18.0 12.6 20.2 12.6 Q 22.4 12.6 22.4 14.8 Q 22.4 17.0 20.2 17.0 Q 18.0 17.0 18.0 14.8 Z"
]
// Wraps cross the ball diagonally (alternating as it rolls) and a loose strand trails on the floor.
function yarnWraps(cx, cy, flip) {
  function p(dx, dy) { return (cx + (flip ? -dx : dx)).toFixed(1) + " " + (cy + dy).toFixed(1) }
  return "M " + p(-1.7, -0.9) + " Q " + p(0.0, -0.2) + " " + p(0.9, 1.9)
    + " M " + p(-0.7, -2.0) + " Q " + p(1.0, -0.9) + " " + p(2.0, 0.5)
    + " M " + (cx - 1.5).toFixed(1) + " " + (cy + 1.6).toFixed(1) + " Q " + (cx - 2.6).toFixed(1) + " 16.9 " + (cx - 4.2).toFixed(1) + " 16.7"
}
var YARN_THREAD_FRAMES = [yarnWraps(20.4, 14.8, false), yarnWraps(21.4, 14.6, true), yarnWraps(21.0, 13.2, false), yarnWraps(20.2, 14.8, true)]

// ============================================================================
// IF I FITS, I SITS! (boxSit)
// ============================================================================
var BOX_CAT_FRAMES = [
  "M 7.0 7.2 L 7.6 3.0 L 10.4 5.4 Q 12.0 5.1 13.6 5.4 L 16.4 3.0 L 17.0 7.2 Q 18.2 8.8 17.8 11.0 L 6.2 11.0 Q 5.8 8.8 7.0 7.2 Z",
  "M 7.2 8.8 L 7.8 5.2 L 10.6 7.4 Q 12.0 7.2 13.4 7.4 L 16.2 5.2 L 16.8 8.8 Q 17.8 10.0 17.6 11.0 L 6.4 11.0 Q 6.2 10.0 7.2 8.8 Z",
  "M 7.0 6.6 L 7.6 2.4 L 10.4 4.8 Q 12.0 4.5 13.6 4.8 L 16.4 2.4 L 17.0 6.6 Q 18.2 8.4 17.8 11.0 L 6.2 11.0 Q 5.8 8.4 7.0 6.6 Z",
  "M 7.0 7.2 L 7.6 3.0 L 10.4 5.4 Q 12.0 5.1 13.6 5.4 L 16.4 3.0 L 17.0 7.2 Q 18.2 8.8 17.8 11.0 L 6.2 11.0 Q 5.8 8.8 7.0 7.2 Z"
]
var BOX_FACE_FRAMES = [
  "M 9.8 8.2 L 9.8 9.0 M 14.2 8.2 L 14.2 9.0",
  "M 9.8 9.4 L 9.8 10.0 M 14.2 9.4 L 14.2 10.0",
  "M 9.4 7.8 Q 10.2 7.0 11.0 7.8 M 13.0 7.8 Q 13.8 7.0 14.6 7.8",
  "M 9.4 8.6 Q 10.2 9.2 11.0 8.6 M 13.0 8.6 Q 13.8 9.2 14.6 8.6"
]
// Box with both top flaps folded open outward, hinged on the rim.
var BOX_PROP_PATH = "M 4.4 10.4 L 19.6 10.4 L 19.6 16.8 L 4.4 16.8 Z M 4.4 10.4 L 1.4 8.8 L 1.6 11.6 L 4.4 12.8 Z M 19.6 10.4 L 22.6 8.8 L 22.4 11.6 L 19.6 12.8 Z"
var BOX_DETAIL_PATH = "M 4.4 10.4 L 19.6 10.4 M 9.0 13.6 L 15.0 13.6"
// Paws hooked over the rim at the cat's sides, well below and outside the eyes.
function boxRimPaws(dy) {
  function paw(x) {
    var y = 10.0 + dy
    return "M " + x + " " + (y + 0.6).toFixed(1) + " Q " + x + " " + y.toFixed(1) + " " + (x + 1.0).toFixed(1) + " " + y.toFixed(1)
      + " L " + (x + 1.6).toFixed(1) + " " + y.toFixed(1) + " Q " + (x + 2.6).toFixed(1) + " " + y.toFixed(1) + " " + (x + 2.6).toFixed(1) + " " + (y + 0.6).toFixed(1)
      + " L " + (x + 2.6).toFixed(1) + " " + (y + 1.6).toFixed(1) + " L " + x + " " + (y + 1.6).toFixed(1) + " Z"
  }
  return paw(5.6) + " " + paw(15.8)
}
var BOX_PAWS_FRAMES = [boxRimPaws(0), "", boxRimPaws(-0.2), boxRimPaws(0)]

// ============================================================================
// BUTTERFLY CHASE (butterfly) - TWO CLEAR SEPARATE EYES!
// ============================================================================
var BUTTERFLY_CAT_FRAMES = [
  EAT_FRAMES[2],
  "M 6.6 4.8 L 7.2 1.2 L 10.0 3.4 Q 11.4 3.2 12.4 3.6 L 14.2 1.4 L 14.8 5.0 Q 16.4 6.6 15.8 8.8 Q 15.2 10.0 14.0 10.4 L 17.6 7.8 Q 18.8 7.4 18.8 8.6 Q 18.6 9.8 15.4 11.6 L 14.4 14.6 Q 14.2 15.8 13.0 15.8 L 5.8 15.8 Q 3.8 15.6 4.0 12.4 Q 4.0 10.2 5.2 8.6 Q 2.6 8.2 1.6 6.4 Q 1.0 5.2 2.2 4.6 Q 3.4 4.2 4.4 5.8 Q 5.2 6.8 6.0 6.8 Q 6.2 5.8 6.6 4.8 Z",
  EAT_FRAMES[0],
  "M 7.0 5.4 L 7.6 1.8 L 10.4 4.0 Q 11.8 3.8 12.8 4.2 L 14.6 2.0 L 15.2 5.6 Q 16.8 7.2 16.2 9.4 Q 15.6 10.6 14.2 11.0 L 17.8 9.2 Q 18.8 9.0 18.6 10.2 Q 18.2 11.2 15.4 12.4 L 14.6 15.4 Q 14.4 16.6 13.2 16.6 L 5.6 16.6 Q 3.6 16.4 3.8 13.2 Q 3.8 11.0 5.0 9.4 Q 2.6 7.8 2.0 5.4 Q 1.8 4.0 3.2 3.8 Q 4.4 3.8 4.6 5.6 Q 5.0 7.0 5.8 7.4 Q 6.4 6.4 7.0 5.4 Z"
]
var BUTTERFLY_FACE_FRAMES = [
  "M 10.2 7.4 L 10.2 8.1 M 13.6 7.4 L 13.6 8.1",
  "M 9.6 6.4 Q 10.3 5.6 11.0 6.4 M 13.0 6.4 Q 13.7 5.6 14.4 6.4",
  "M 10.2 8.0 L 10.2 8.7 M 13.6 8.0 L 13.6 8.7",
  "M 10.0 7.2 Q 10.7 6.4 11.4 7.2 M 13.4 7.2 Q 14.1 6.4 14.8 7.2"
]
var BUTTERFLY_FRAMES = [
  "M 20.4 4.8 Q 18.2 2.2 18.6 4.8 Q 18.2 6.8 20.4 5.4 Q 22.6 6.8 22.2 4.8 Q 22.6 2.2 20.4 4.8 Z",
  "M 20.8 3.6 Q 19.6 1.4 19.8 3.6 Q 19.8 5.2 20.8 4.2 Q 21.8 5.2 21.8 3.6 Q 22.0 1.4 20.8 3.6 Z",
  "M 21.2 5.4 Q 19.0 2.8 19.4 5.4 Q 19.0 7.4 21.2 6.0 Q 23.4 7.4 23.0 5.4 Q 23.4 2.8 21.2 5.4 Z",
  "M 20.2 4.0 Q 19.0 1.8 19.2 4.0 Q 19.2 5.6 20.2 4.6 Q 21.2 5.6 21.2 4.0 Q 21.4 1.8 20.2 4.0 Z"
]

// ============================================================================
// MAKING BISCUITS / KNEADING (knead) - TWO CLEAR SEPARATE HAPPY EYES!
// ============================================================================
var KNEAD_BODY_FRAMES = [
  "M 4.4 10.6 Q 2.2 9.4 1.8 6.8 Q 1.6 5.4 3.0 5.2 Q 4.2 5.2 4.4 7.0 Q 4.8 8.4 6.0 8.6 Q 9.2 7.2 13.4 8.0 L 14.4 7.4 L 15.2 3.6 L 17.6 5.8 Q 18.8 5.6 19.8 6.0 L 21.4 3.8 L 21.8 7.4 Q 23.2 9.0 22.6 11.4 Q 21.8 13.0 20.0 13.4 L 20.2 16.0 Q 20.0 16.8 18.6 16.8 L 5.6 16.8 Q 3.4 16.6 3.6 13.4 Q 3.8 11.8 4.4 10.6 Z",
  "M 4.4 10.0 Q 2.4 8.6 2.2 6.0 Q 2.2 4.6 3.6 4.6 Q 4.6 4.8 4.6 6.6 Q 4.8 8.0 6.0 8.2 Q 9.2 6.8 13.4 7.6 L 14.4 7.0 L 15.2 3.2 L 17.6 5.4 Q 18.8 5.2 19.8 5.6 L 21.4 3.4 L 21.8 7.0 Q 23.2 8.6 22.6 11.0 Q 21.8 12.6 20.0 13.0 L 20.2 16.0 Q 20.0 16.8 18.6 16.8 L 5.6 16.8 Q 3.4 16.6 3.6 13.2 Q 3.8 11.4 4.4 10.0 Z"
]
var KNEAD_FACE_FRAMES = [
  "M 16.0 8.8 Q 16.7 8.0 17.4 8.8 M 19.4 8.8 Q 20.1 8.0 20.8 8.8",
  "M 16.0 8.4 Q 16.7 7.6 17.4 8.4 M 19.4 8.4 Q 20.1 7.6 20.8 8.4"
]
var KNEAD_PAW_FRAMES = [
  "M 16.2 14.6 Q 16.4 13.2 17.8 13.2 Q 19.0 13.2 19.0 14.8 Q 19.0 16.0 17.6 16.0 Q 16.2 16.0 16.2 14.6 Z M 19.2 15.6 Q 19.4 14.4 20.8 14.4 Q 22.0 14.4 22.0 15.8 Q 22.0 16.8 20.6 16.8 Q 19.2 16.8 19.2 15.6 Z",
  "M 16.2 15.6 Q 16.4 14.4 17.8 14.4 Q 19.0 14.4 19.0 15.8 Q 19.0 16.8 17.6 16.8 Q 16.2 16.8 16.2 15.6 Z M 19.2 14.4 Q 19.4 13.0 20.8 13.0 Q 22.0 13.0 22.0 14.6 Q 22.0 15.8 20.6 15.8 Q 19.2 15.8 19.2 14.4 Z"
]

// ============================================================================
// FOCUSED-WINDOW SMART REACTIONS:
// 1. coding (VS Code / Neovim / Terminal / AI Agent): Hacker Cat typing on mini-laptop!
// 2. movie  (YouTube / Netflix / VLC / MPV): Popcorn Movie Cat!
// 3. music  (Spotify / MPRIS): Vibing Cat wearing headphones + golden note!
// 4. chat   (Discord / Slack / Mail): Chatty Cat with floating "..." bubble!
// ============================================================================
var CODING_BODY_FRAMES = [EAT_FRAMES[0], EAT_FRAMES[1]]
var CODING_FACE_FRAMES = [
  "M 10.4 8.2 L 10.4 9.0 M 13.6 8.2 L 13.6 9.0",
  "M 11.2 9.2 L 11.2 10.0 M 14.4 9.2 L 14.4 10.0"
]
// Open laptop beside her: lid frame with a see-through screen (odd-even hole) and a keyboard base.
var LAPTOP_PROP_PATH = "M 16.8 8.6 L 23.6 8.6 L 23.6 14.6 L 16.8 14.6 Z M 17.5 9.3 L 22.9 9.3 L 22.9 13.9 L 17.5 13.9 Z M 15.4 16.8 L 16.6 14.6 L 23.6 14.6 L 23.9 16.8 Z"
// Code lines grow as she types.
var LAPTOP_SCREEN_FRAMES = [
  "M 18.2 10.4 L 20.6 10.4 M 18.9 11.6 L 21.9 11.6 M 18.9 12.8 L 19.8 12.8",
  "M 18.2 10.4 L 20.6 10.4 M 18.9 11.6 L 21.9 11.6 M 18.9 12.8 L 21.2 12.8"
]
var TYPING_PAWS_FRAMES = [
  "M 14.4 14.6 Q 14.4 13.4 15.8 13.4 Q 17.0 13.4 17.0 14.8 Q 17.0 15.8 15.8 15.8 Q 14.4 15.8 14.4 14.6 Z M 16.8 15.6 Q 16.8 14.6 18.0 14.6 Q 19.0 14.6 19.0 15.8 Q 19.0 16.6 18.0 16.6 Q 16.8 16.6 16.8 15.6 Z",
  "M 14.4 15.6 Q 14.4 14.6 15.8 14.6 Q 17.0 14.6 17.0 15.8 Q 17.0 16.6 15.8 16.6 Q 14.4 16.6 14.4 15.6 Z M 16.8 14.4 Q 16.8 13.2 18.0 13.2 Q 19.0 13.2 19.0 14.6 Q 19.0 15.6 18.0 15.6 Q 16.8 15.6 16.8 14.4 Z"
]

// Movie / YouTube: Popcorn bucket + munching cat
var MOVIE_BODY_FRAMES = [EAT_FRAMES[0], EAT_FRAMES[2], EAT_FRAMES[1], EAT_FRAMES[0]]
var MOVIE_FACE_FRAMES = [
  "M 10.2 8.2 L 10.2 9.0 M 13.4 8.2 L 13.4 9.0",
  "M 10.2 7.8 L 10.2 8.6 M 13.4 7.8 L 13.4 8.6",
  "M 10.4 9.4 L 12.0 9.4 M 13.6 9.4 L 15.2 9.4",
  "M 10.2 8.2 L 10.2 9.0 M 13.4 8.2 L 13.4 9.0"
]
// Striped cinema tub with a heaped, overflowing pile; one kernel hops toward her mouth.
var POPCORN_BUCKET_PATH = "M 17.4 11.4 L 23.6 11.4 L 22.7 16.8 L 18.3 16.8 Z"
var POPCORN_STRIPES_PATH = "M 18.64 11.4 L 19.88 11.4 L 20.06 16.8 L 19.18 16.8 Z M 21.12 11.4 L 22.36 11.4 L 21.82 16.8 L 20.94 16.8 Z"
var POPCORN_PILE = "M 17.3 11.6 Q 16.7 10.4 17.9 9.9 Q 17.9 8.4 19.4 8.6 Q 20.0 7.3 21.4 8.0 Q 22.8 7.6 23.0 9.1 Q 24.0 9.7 23.7 10.8 Q 23.9 11.6 23.4 11.6 Z"
var POPCORN_PILE_LOW = "M 17.3 11.6 Q 16.8 10.6 17.9 10.2 Q 18.0 8.8 19.4 9.0 Q 20.1 7.8 21.4 8.4 Q 22.7 8.0 22.9 9.4 Q 23.9 9.9 23.7 10.9 Q 23.9 11.6 23.4 11.6 Z"
var POPCORN_KERNEL = " M 16.2 5.4 Q 16.2 4.6 17.0 4.6 Q 17.8 4.6 17.8 5.4 Q 17.8 6.2 17.0 6.2 Q 16.2 6.2 16.2 5.4 Z"
var POPCORN_TOP_FRAMES = [POPCORN_PILE, POPCORN_PILE + POPCORN_KERNEL, POPCORN_PILE_LOW, POPCORN_PILE_LOW]
var POPCORN_KERNEL_LINES = [
  "M 18.9 10.6 Q 19.4 9.9 20.1 10.4 M 20.7 9.2 Q 21.4 8.6 22.0 9.3 M 21.9 10.9 Q 22.5 10.3 23.1 10.8",
  "M 18.9 10.8 Q 19.4 10.2 20.1 10.7 M 20.7 9.6 Q 21.4 9.0 22.0 9.7 M 21.9 11.0 Q 22.5 10.5 23.1 10.9"
]

// Music: Cute headphones arc + earcups on the cat!
var HEADPHONES_FRAMES = [
  "M 6.4 7.6 Q 6.4 2.4 11.0 2.4 Q 15.6 2.4 15.6 7.6 M 6.2 7.2 L 6.2 9.4 M 15.8 7.2 L 15.8 9.4",
  "M 6.4 7.2 Q 6.4 2.0 11.0 2.0 Q 15.6 2.0 15.6 7.2 M 6.2 6.8 L 6.2 9.0 M 15.8 6.8 L 15.8 9.0",
  "M 7.4 8.6 Q 7.4 3.4 12.0 3.4 Q 16.6 3.4 16.6 8.6 M 7.2 8.2 L 7.2 10.4 M 16.8 8.2 L 16.8 10.4"
]

// Chat: Floating speech bubble "..."
var CHAT_BUBBLE_FRAMES = [
  "M 16.6 4.4 Q 16.6 1.8 19.8 1.8 Q 23.0 1.8 23.0 4.4 Q 23.0 6.8 20.2 6.8 L 18.2 8.0 L 18.6 6.6 Q 16.6 6.2 16.6 4.4 Z",
  "M 16.6 3.8 Q 16.6 1.2 19.8 1.2 Q 23.0 1.2 23.0 3.8 Q 23.0 6.2 20.2 6.2 L 18.2 7.4 L 18.6 6.0 Q 16.6 5.6 16.6 3.8 Z"
]
var CHAT_DOTS_FRAMES = [
  "M 18.4 4.4 L 18.5 4.4 M 19.8 4.4 L 19.9 4.4 M 21.2 4.4 L 21.3 4.4",
  "M 18.4 3.8 L 18.5 3.8 M 19.8 3.4 L 19.9 3.4 M 21.2 3.8 L 21.3 3.8"
]


// ============================================================================
// GAMING (Steam / Lutris / Gamescope / Minecraft / etc.): Gamer Cat with gamepad!
// ============================================================================
var GAMING_BODY_FRAMES = [EAT_FRAMES[0], EAT_FRAMES[1], EAT_FRAMES[2], EAT_FRAMES[1]]
var GAMING_FACE_FRAMES = [
  "M 10.2 8.0 L 10.2 8.9 M 13.4 8.0 L 13.4 8.9",
  "M 10.8 9.0 L 10.8 9.9 M 14.0 9.0 L 14.0 9.9",
  "M 10.2 7.6 L 10.2 8.5 M 13.4 7.6 L 13.4 8.5",
  "M 10.8 9.0 L 10.8 9.9 M 14.0 9.0 L 14.0 9.9"
]
var GAMEPAD_PROP_FRAMES = [
  "M 15.8 13.6 Q 15.8 12.2 17.6 12.2 L 20.6 12.2 Q 22.4 12.2 22.4 13.6 L 22.8 16.0 Q 22.8 16.8 21.4 16.8 L 20.4 15.4 L 17.8 15.4 L 16.8 16.8 Q 15.4 16.8 15.4 16.0 Z",
  "M 15.8 13.2 Q 15.8 11.8 17.6 11.8 L 20.6 11.8 Q 22.4 11.8 22.4 13.2 L 22.8 15.6 Q 22.8 16.4 21.4 16.4 L 20.4 15.0 L 17.8 15.0 L 16.8 16.4 Q 15.4 16.4 15.4 15.6 Z"
]
var GAMEPAD_BUTTONS_FRAMES = [
  "M 17.2 13.8 L 18.4 13.8 M 17.8 13.2 L 17.8 14.4 M 20.4 13.4 L 20.5 13.4 M 21.4 14.2 L 21.5 14.2",
  "M 17.2 13.4 L 18.4 13.4 M 17.8 12.8 L 17.8 14.0 M 20.4 13.8 L 20.5 13.8 M 21.4 13.0 L 21.5 13.0"
]

// ============================================================================
// BROWSING / SURFING / READING (Firefox / Chrome / Brave / Obsidian / PDFs)
// Curious Scholar Cat wearing tiny round glasses!
// ============================================================================
var READING_BODY_FRAMES = [EAT_FRAMES[0], EAT_FRAMES[2], EAT_FRAMES[0], EAT_FRAMES[1]]
var READING_FACE_FRAMES = [
  "M 10.2 8.4 L 10.2 9.0 M 13.6 8.4 L 13.6 9.0",
  "M 10.2 8.0 L 10.2 8.6 M 13.6 8.0 L 13.6 8.6",
  "M 10.6 8.4 L 10.6 9.0 M 14.0 8.4 L 14.0 9.0",
  "M 10.8 9.4 L 10.8 10.0 M 14.2 9.4 L 14.2 10.0"
]
var GLASSES_FRAMES = [
  "M 8.8 8.7 Q 8.8 7.3 10.2 7.3 Q 11.6 7.3 11.6 8.7 Q 11.6 10.1 10.2 10.1 Q 8.8 10.1 8.8 8.7 Z M 11.6 8.6 L 12.2 8.6 M 12.2 8.7 Q 12.2 7.3 13.6 7.3 Q 15.0 7.3 15.0 8.7 Q 15.0 10.1 13.6 10.1 Q 12.2 10.1 12.2 8.7 Z",
  "M 8.8 8.3 Q 8.8 6.9 10.2 6.9 Q 11.6 6.9 11.6 8.3 Q 11.6 9.7 10.2 9.7 Q 8.8 9.7 8.8 8.3 Z M 11.6 8.2 L 12.2 8.2 M 12.2 8.3 Q 12.2 6.9 13.6 6.9 Q 15.0 6.9 15.0 8.3 Q 15.0 9.7 13.6 9.7 Q 12.2 9.7 12.2 8.3 Z",
  "M 8.8 8.7 Q 8.8 7.3 10.2 7.3 Q 11.6 7.3 11.6 8.7 Q 11.6 10.1 10.2 10.1 Q 8.8 10.1 8.8 8.7 Z M 11.6 8.6 L 12.2 8.6 M 12.2 8.7 Q 12.2 7.3 13.6 7.3 Q 15.0 7.3 15.0 8.7 Q 15.0 10.1 13.6 10.1 Q 12.2 10.1 12.2 8.7 Z",
  "M 9.4 9.7 Q 9.4 8.3 10.8 8.3 Q 12.2 8.3 12.2 9.7 Q 12.2 11.1 10.8 11.1 Q 9.4 11.1 9.4 9.7 Z M 12.2 9.6 L 12.8 9.6 M 12.8 9.7 Q 12.8 8.3 14.2 8.3 Q 15.6 8.3 15.6 9.7 Q 15.6 11.1 14.2 11.1 Q 12.8 11.1 12.8 9.7 Z"
]
// Open book held up in front of her chest: two curved pages meeting at the spine, with text lines.
var BOOK_PROP_PATH = "M 8.2 11.6 Q 10.1 10.8 12.0 11.6 L 12.0 15.8 Q 10.1 15.0 8.2 15.8 Z M 12.0 11.6 Q 13.9 10.8 15.8 11.6 L 15.8 15.8 Q 13.9 15.0 12.0 15.8 Z"
var BOOK_LINES_PATH = "M 9.0 12.6 L 11.2 12.6 M 9.0 13.6 L 11.2 13.6 M 9.0 14.6 L 10.6 14.6 M 12.8 12.6 L 15.0 12.6 M 12.8 13.6 L 15.0 13.6 M 12.8 14.6 L 14.2 14.6"

// ============================================================================
// WRITING (LibreOffice / OnlyOffice / Obsidian / Notion / GIMP / Figma)
// Busy cat filling a clipboard with handwriting, pencil in paw. Six steps per
// page: half a line, the full line, for three lines; then a fresh page.
// ============================================================================
var WRITING_BODY_FRAMES = [EAT_FRAMES[0], EAT_FRAMES[3], EAT_FRAMES[0], EAT_FRAMES[3], EAT_FRAMES[0], EAT_FRAMES[3]]
var WRITING_FACE_FRAMES = [
  "M 10.9 8.7 L 10.9 9.4 M 13.9 8.7 L 13.9 9.4",
  "M 11.8 9.0 L 11.8 9.7 M 14.8 9.0 L 14.8 9.7",
  "M 10.9 8.7 L 10.9 9.4 M 13.9 8.7 L 13.9 9.4",
  "M 11.8 9.0 L 11.8 9.7 M 14.8 9.0 L 14.8 9.7",
  "M 10.9 8.7 L 10.9 9.4 M 13.9 8.7 L 13.9 9.4",
  EAT_FACE_FRAMES[3]
]
var CLIPBOARD_PATH = "M 17.8 8.2 L 22.4 8.2 Q 22.8 8.2 22.8 8.6 L 22.8 16.4 Q 22.8 16.8 22.4 16.8 L 17.8 16.8 Q 17.4 16.8 17.4 16.4 L 17.4 8.6 Q 17.4 8.2 17.8 8.2 Z"
var CLIPBOARD_CLIP_PATH = "M 19.3 7.4 L 20.9 7.4 Q 21.2 7.4 21.2 7.7 L 21.2 9.0 L 19.0 9.0 L 19.0 7.7 Q 19.0 7.4 19.3 7.4 Z"
var WRITING_LINE_Y = [10.4, 12.0, 13.6]
// The pencil leans down-left from its tip at 60 degrees; the paw holds its far end.
var PENCIL_DIR = [-0.5, 0.866]
var PENCIL_NORMAL = [0.866, 0.5]

function writingStep(index) { return ((Math.floor(index) % 6) + 6) % 6 }
function writingTip(index) {
  var step = writingStep(index)
  return [step % 2 ? 22.0 : 20.2, WRITING_LINE_Y[Math.floor(step / 2)]]
}
// A point `along` the pencil from its tip, offset `side` across it.
function pencilPoint(index, along, side) {
  var tip = writingTip(index)
  return (tip[0] + PENCIL_DIR[0] * along + PENCIL_NORMAL[0] * side).toFixed(2) + " "
    + (tip[1] + PENCIL_DIR[1] * along + PENCIL_NORMAL[1] * side).toFixed(2)
}
function handwriting(index) {
  var step = writingStep(index)
  var current = Math.floor(step / 2)
  var path = []
  for (var line = 0; line <= current; line++) {
    var y = WRITING_LINE_Y[line]
    var d = "M 18.2 " + y + " Q 18.7 " + (y - 0.5).toFixed(1) + " 19.2 " + y + " Q 19.7 " + (y + 0.5).toFixed(1) + " 20.2 " + y
    if (line < current || step % 2)
      d += " Q 20.7 " + (y - 0.5).toFixed(1) + " 21.2 " + y + " Q 21.6 " + (y + 0.4).toFixed(1) + " 22.0 " + y
    path.push(d)
  }
  return path.join(" ")
}
function pencilTip(index) {
  return "M " + pencilPoint(index, 0, 0) + " L " + pencilPoint(index, 0.7, 0.42) + " L " + pencilPoint(index, 0.7, -0.42) + " Z"
}
function pencilBody(index) {
  return "M " + pencilPoint(index, 0.7, 0.42) + " L " + pencilPoint(index, 3.6, 0.42)
    + " L " + pencilPoint(index, 3.6, -0.42) + " L " + pencilPoint(index, 0.7, -0.42) + " Z"
}
// Coat-coloured arm from her chest to the paw, so the paw never floats.
function writingArm(index) {
  return "M 14.4 14.0 L " + pencilPoint(index, 3.6, 0)
}
function writingPaw(index) {
  var tip = writingTip(index)
  var x = tip[0] + PENCIL_DIR[0] * 3.6
  var y = tip[1] + PENCIL_DIR[1] * 3.6
  function p(dx, dy) { return (x + dx).toFixed(2) + " " + (y + dy).toFixed(2) }
  return "M " + p(-1.1, 0) + " Q " + p(-1.1, -0.9) + " " + p(0, -0.9) + " Q " + p(1.1, -0.9) + " " + p(1.1, 0)
    + " Q " + p(1.1, 0.9) + " " + p(0, 0.9) + " Q " + p(-1.1, 0.9) + " " + p(-1.1, 0) + " Z"
}

// ============================================================================
// ZOOMIES, HEARTS, MUSIC NOTES, RAT, LASER
// ============================================================================
var ZOOMIES_DUST_FRAMES = [
  "M 0.6 15.6 Q 2.0 14.6 3.2 15.4 M 1.0 13.4 L 3.4 13.4",
  "M 0.4 14.8 Q 1.8 13.6 3.0 14.6 M 0.8 16.2 L 3.2 16.2",
  "M 0.8 15.4 Q 2.4 14.4 3.6 15.4 M 1.2 12.8 L 3.6 12.8"
]

var HEART_FRAMES = [
  "M 7.6 2.8 Q 7.6 1.4 8.7 1.4 Q 9.5 1.4 9.8 2.2 Q 10.1 1.4 10.9 1.4 Q 12.0 1.4 12.0 2.8 Q 12.0 4.0 9.8 5.2 Q 7.6 4.0 7.6 2.8 Z",
  "M 8.0 1.8 Q 8.0 0.4 9.1 0.4 Q 9.9 0.4 10.2 1.2 Q 10.5 0.4 11.3 0.4 Q 12.4 0.4 12.4 1.8 Q 12.4 3.0 10.2 4.2 Q 8.0 3.0 8.0 1.8 Z"
]

var NOTE_FRAMES = [
  "M 18.6 5.6 L 18.6 1.8 L 21.6 1.2 L 21.6 4.8 M 17.6 5.8 Q 18.6 5.2 18.6 6.2 M 20.6 5.0 Q 21.6 4.4 21.6 5.4",
  "M 19.2 4.8 L 19.2 1.0 L 22.2 0.6 L 22.2 4.0 M 18.2 5.0 Q 19.2 4.4 19.2 5.4 M 21.2 4.2 Q 22.2 3.6 22.2 4.6"
]

var RAT_FRAMES = [
  "M 2.0 15.4 Q 3.8 14.4 5.8 15.4 Q 6.4 13.4 9.0 13.4 Q 10.6 13.4 11.4 14.2 Q 11.8 12.6 12.8 13.2 Q 13.4 13.8 12.8 14.6 L 14.8 15.6 Q 15.0 16.4 13.6 16.6 L 7.0 16.6 Q 5.8 16.6 5.6 15.8 Q 3.6 15.0 2.0 16.0 Z",
  "M 1.6 14.0 Q 3.6 15.4 5.8 14.8 Q 6.4 12.8 9.0 12.8 Q 10.6 12.8 11.4 13.6 Q 11.8 12.0 12.8 12.6 Q 13.4 13.2 12.8 14.0 L 14.8 15.0 Q 15.0 15.8 13.6 16.2 L 7.2 16.2 Q 5.8 16.2 5.6 15.2 Q 3.4 16.0 1.6 14.6 Z"
]

var LASER_SWAT_FRAMES = [
  "M 6.8 6.4 L 7.4 2.6 L 10.2 5.0 Q 11.6 4.8 12.6 5.2 L 14.4 2.8 L 15.0 6.6 Q 16.6 8.2 16.0 10.4 Q 15.4 11.8 14.2 12.2 L 17.6 10.2 Q 18.8 10.0 18.6 11.2 Q 18.2 12.2 15.4 13.2 L 14.6 15.8 Q 14.4 17.0 13.2 17.0 L 5.6 17.0 Q 3.4 16.8 3.6 13.6 Q 3.6 11.4 4.8 9.8 Q 2.4 8.2 1.8 5.6 Q 1.6 4.2 3.0 4.0 Q 4.2 4.0 4.4 5.8 Q 4.8 7.4 5.8 8.0 Q 6.2 7.2 6.8 6.4 Z",
  "M 7.4 7.0 L 8.0 3.2 L 10.8 5.6 Q 12.2 5.4 13.2 5.8 L 15.0 3.4 L 15.6 7.2 Q 17.2 8.8 16.6 11.0 Q 16.0 12.2 14.6 12.6 L 18.4 14.6 Q 19.0 15.6 17.8 16.2 Q 16.6 16.6 14.8 15.0 L 14.4 15.8 Q 14.2 17.0 13.0 17.0 L 5.6 17.0 Q 3.4 16.8 3.8 13.6 Q 4.0 11.4 5.2 9.8 Q 2.6 9.6 1.4 8.0 Q 0.8 6.8 2.0 6.2 Q 3.2 5.8 4.2 7.2 Q 5.0 8.2 6.0 8.4 Q 6.6 7.6 7.4 7.0 Z"
]
var LASER_SWAT_FACE = [
  "M 10.4 8.2 L 10.4 9.0 M 13.6 8.2 L 13.6 9.0",
  "M 11.0 8.8 L 11.0 9.6 M 14.2 8.8 L 14.2 9.6"
]

// ============================================================================
// UNIFIED EVENT POSES (All with 2 clear separate eyes!)
// ============================================================================
var EVENT_BODY = {
  wake: [
    "M 3.4 16.8 Q 1.6 16.0 2.0 12.8 Q 2.4 9.6 5.4 8.8 Q 3.6 7.2 4.6 5.8 Q 5.6 4.8 6.6 6.4 Q 7.4 7.4 8.2 7.6 Q 10.8 6.8 13.6 8.0 L 14.4 4.2 L 17.0 6.6 Q 18.2 6.4 19.2 6.8 L 20.8 4.4 L 21.4 8.2 Q 22.8 9.8 22.2 12.2 Q 21.4 13.8 19.6 14.0 L 19.8 16.0 Q 19.6 16.8 18.2 16.8 L 5.6 16.8 Z",
    "M 4.4 9.6 Q 2.4 7.2 2.4 4.2 Q 2.6 2.8 4.0 3.0 Q 5.0 3.2 5.0 5.0 Q 5.2 6.6 6.4 6.6 Q 9.2 4.8 12.6 7.8 Q 14.0 9.0 15.2 9.6 L 16.0 6.2 L 18.4 8.4 Q 19.6 8.2 20.4 8.6 L 22.0 6.4 L 22.4 9.8 Q 23.6 11.2 22.8 13.0 Q 22.0 14.2 20.2 14.2 L 23.0 15.6 Q 23.4 16.8 21.8 16.8 L 17.4 16.8 Q 16.2 16.8 15.2 15.0 Q 13.0 12.2 9.4 11.6 L 7.4 15.6 Q 6.8 16.8 5.4 16.8 Q 4.2 16.8 4.4 15.2 L 4.6 11.4 Q 4.2 10.4 4.4 9.6 Z",
    standCat([0.3, -0.3, -0.3, 0.3], "curl")
  ],
  tuck: [WALK_FRAMES[1], CROUCH_FRAME, SLEEP_FRAMES[0]],
  pet: [WALK_FRAMES[1], standCat(WALK_SWING[1], "up", 0, -0.4), EAT_FRAMES[2]],
  sleepPet: [
    "M 3.6 16.4 Q 1.6 14.8 2.4 10.8 Q 3.6 6.8 8.8 6.8 Q 11.6 6.8 13.2 8.0 L 14.0 3.8 L 16.2 6.2 Q 17.4 6.0 18.4 6.4 L 20.2 4.0 L 20.6 7.8 Q 22.2 9.6 21.4 13.0 Q 20.4 16.6 16.6 16.8 L 5.6 16.8 Q 4.2 16.8 3.6 16.4 Z",
    EAT_FRAMES[0],
    EAT_FRAMES[2]
  ],
  meow: [EAT_FRAMES[0], EAT_FRAMES[2], EAT_FRAMES[0]],
  chat: [EAT_FRAMES[0], EAT_FRAMES[2], EAT_FRAMES[0]],
  sleepMeow: [
    SLEEP_FRAMES[0],
    "M 3.6 16.4 Q 1.6 14.8 2.4 10.8 Q 3.6 6.8 8.8 6.8 Q 11.6 6.8 13.2 7.8 L 14.0 3.6 L 16.2 6.0 Q 17.4 5.8 18.4 6.2 L 20.2 3.8 L 20.6 7.6 Q 22.2 9.4 21.4 13.0 Q 20.4 16.6 16.6 16.8 L 5.6 16.8 Q 4.2 16.8 3.6 16.4 Z",
    SLEEP_FRAMES[1]
  ],
  groom: [GROOM_BODY_FRAMES[0], GROOM_BODY_FRAMES[1], GROOM_BODY_FRAMES[2]],
  returnWalk: [
    standCat(WALK_SWING[0], "up"),
    standCat(WALK_SWING[1], "up"),
    standCat(WALK_SWING[2], "up")
  ],
  // Upgraded workspace-switch glance: clear head swivel forward/sideways!
  // Workspace-switch glance: head swivels toward the new side.
  glance: [WALK_FRAMES[1], standCat(WALK_SWING[1], "curl", 0.5, 0), WALK_FRAMES[1]],
  music: [EAT_FRAMES[0], EAT_FRAMES[2], EAT_FRAMES[1]],
  yawn: [
    SLEEP_FRAMES[0],
    "M 3.6 16.4 Q 1.6 14.8 2.4 10.8 Q 3.6 6.8 8.8 6.8 Q 11.6 6.8 13.2 7.8 L 14.0 3.6 L 16.2 6.0 Q 17.4 5.8 18.4 6.2 L 20.2 3.8 L 20.6 7.6 Q 22.2 9.4 21.4 13.0 Q 20.4 16.6 16.6 16.8 L 5.6 16.8 Q 4.2 16.8 3.6 16.4 Z",
    SLEEP_FRAMES[1]
  ],
  laserLost: [EAT_FRAMES[0], EAT_FRAMES[2], EAT_FRAMES[0]]
}
EVENT_BODY.returnWake = EVENT_BODY.wake
EVENT_BODY.recover = [CROUCH_FRAME, EVENT_BODY.wake[1], EVENT_BODY.wake[2]]

var EVENT_FACE = {
  wake: [
    "M 16.0 10.4 Q 16.7 11.1 17.4 10.4 M 19.0 10.4 Q 19.7 11.1 20.4 10.4",
    "M 17.8 11.0 Q 18.5 11.7 19.2 11.0 M 20.4 11.0 Q 21.1 11.7 21.8 11.0",
    "M 17.4 7.0 L 17.4 7.7 M 20.2 7.0 L 20.2 7.7"
  ],
  tuck: [
    "M 17.4 6.8 L 17.4 7.5 M 20.2 6.8 L 20.2 7.5",
    "M 17.4 9.6 L 17.4 10.3 M 20.2 9.6 L 20.2 10.3",
    SLEEP_FACE_FRAMES[0]
  ],
  pet: [
    "M 17.4 6.8 L 17.4 7.5 M 20.2 6.8 L 20.2 7.5",
    "M 16.4 7.4 Q 17.1 6.6 17.8 7.4 M 19.6 7.4 Q 20.3 6.6 21.0 7.4",
    "M 9.8 8.2 Q 10.5 7.4 11.2 8.2 M 13.0 8.2 Q 13.7 7.4 14.4 8.2"
  ],
  sleepPet: [
    "M 14.8 9.1 L 15.7 9.7 M 18.6 9.1 L 17.7 9.7 M 15.5 11.5 Q 16.7 10.2 17.9 11.5",
    "M 9.7 7.9 L 11.1 8.6 M 14.4 7.9 L 13.0 8.6 M 11.2 10.9 Q 12.0 9.7 12.8 10.9",
    "M 9.7 8.1 Q 10.4 8.7 11.1 8.1 M 13.0 8.1 Q 13.7 8.7 14.4 8.1 M 11.3 10.4 Q 12.0 9.7 12.7 10.4"
  ],
  meow: [
    "M 10.2 8.2 L 10.2 8.9 M 13.4 8.2 L 13.4 8.9",
    "M 10.0 7.8 L 10.0 8.5 M 13.2 7.8 L 13.2 8.5 M 11.6 9.8 Q 12.1 10.6 12.6 9.8",
    "M 9.8 8.4 Q 10.5 7.8 11.2 8.4 M 13.0 8.4 Q 13.7 7.8 14.4 8.4"
  ],
  chat: [
    "M 10.2 8.2 L 10.2 8.9 M 13.4 8.2 L 13.4 8.9",
    "M 10.0 7.8 L 10.0 8.5 M 13.2 7.8 L 13.2 8.5 M 11.6 9.8 Q 12.1 10.5 12.6 9.8",
    "M 10.2 8.2 L 10.2 8.9 M 13.4 8.2 L 13.4 8.9"
  ],
  sleepMeow: [
    SLEEP_FACE_FRAMES[0],
    "M 12.8 8.2 Q 11.6 10.4 12.6 12.6 M 15.0 9.6 L 15.0 10.3 M 18.4 9.6 L 18.4 10.3 M 16.6 11.4 Q 17.1 12.0 17.6 11.4",
    SLEEP_FACE_FRAMES[0]
  ],
  groom: [
    "M 10.4 8.2 L 10.4 8.9 M 13.4 8.2 L 13.4 8.9",
    "M 10.4 9.0 Q 11.1 8.3 11.8 9.0 M 13.4 9.0 Q 14.1 8.3 14.8 9.0",
    "M 9.8 8.0 Q 10.5 7.3 11.2 8.0 M 12.6 8.0 Q 13.3 7.3 14.0 8.0"
  ],
  returnWalk: [
    "M 17.4 6.8 L 17.4 7.5 M 20.2 6.8 L 20.2 7.5",
    "M 17.4 6.6 L 17.4 7.3 M 20.2 6.6 L 20.2 7.3",
    "M 17.4 6.8 L 17.4 7.5 M 20.2 6.8 L 20.2 7.5"
  ],
  glance: [
    "M 17.4 6.8 L 17.4 7.5 M 20.2 6.8 L 20.2 7.5",
    "M 18.8 6.8 L 18.8 7.5 M 21.6 6.8 L 21.6 7.5",
    "M 17.4 6.8 L 17.4 7.5 M 20.2 6.8 L 20.2 7.5"
  ],
  music: [
    "M 9.8 8.4 Q 10.5 7.6 11.2 8.4 M 13.0 8.4 Q 13.7 7.6 14.4 8.4",
    "M 9.8 7.8 Q 10.5 7.0 11.2 7.8 M 13.0 7.8 Q 13.7 7.0 14.4 7.8",
    "M 10.6 9.4 Q 11.3 8.6 12.0 9.4 M 13.8 9.4 Q 14.5 8.6 15.2 9.4"
  ],
  yawn: [
    SLEEP_FACE_FRAMES[0],
    "M 12.8 8.2 Q 11.6 10.4 12.6 12.6 M 14.8 9.6 Q 15.5 8.9 16.2 9.6 M 18.0 9.6 Q 18.7 8.9 19.4 9.6 M 16.3 11.0 Q 17.1 10.6 17.9 11.0 Q 18.0 13.0 17.1 13.0 Q 16.2 13.0 16.3 11.0 Z",
    SLEEP_FACE_FRAMES[0]
  ],
  laserLost: [
    "M 9.6 8.2 L 9.6 8.9 M 12.8 8.2 L 12.8 8.9",
    "M 10.6 7.8 L 10.6 8.5 M 13.8 7.8 L 13.8 8.5",
    "M 11.2 8.2 L 11.2 8.9 M 14.4 8.2 L 14.4 8.9"
  ]
}
EVENT_FACE.returnWake = EVENT_FACE.wake
EVENT_FACE.recover = [CROUCH_PEEK, EVENT_FACE.wake[1], EVENT_FACE.wake[2]]

var MEDIA_TILT_FRAME =
  "M 7.8 7.3 L 9.0 3.5 L 11.4 6.2 Q 12.8 6.2 13.8 6.8 L 16.0 4.9 L 16.1 8.6 Q 17.4 10.4 16.5 12.4 Q 15.8 13.7 14.2 13.6 L 14.8 16.0 Q 14.8 17.0 13.4 17.0 L 5.6 17.0 Q 3.4 16.8 3.8 13.6 Q 4.0 11.4 5.4 10.0 Q 3.0 10.6 1.4 9.4 Q 0.6 8.4 1.6 7.4 Q 2.8 6.8 4.2 8.0 Q 5.2 8.8 6.2 8.8 Q 7.0 8.0 7.8 7.3 Z"
var LASER_SKID_FRAME =
  "M 5.8 11.0 Q 3.2 10.2 2.0 7.8 Q 1.4 6.4 2.8 6.0 Q 4.0 5.6 4.7 7.0 Q 5.6 8.8 7.2 9.0 Q 10.8 8.6 14.0 9.6 L 15.4 9.0 L 15.8 5.4 L 18.3 7.7 Q 19.4 7.6 20.4 8.0 L 22.2 6.2 L 22.4 9.8 Q 23.8 11.6 23.0 13.2 Q 22.2 14.2 20.4 14.2 L 23.0 15.5 Q 24.0 16.8 22.2 16.8 L 18.6 16.8 Q 16.8 16.8 15.8 15.2 L 15.0 14.4 Q 12.2 14.7 9.6 14.0 L 8.0 16.0 Q 7.2 16.8 5.8 16.8 Q 4.4 16.8 4.8 15.5 L 6.0 13.2 Q 5.6 12.0 5.8 11.0 Z"

var SHY_MOUTH = "M 11.4 11.2 Q 11.85 11.6 12.3 11.2"
var COVER_PAW_LEFT = "M 8.9 12.4 Q 8.6 10.8 8.9 9.6 Q 8.5 8.4 9.3 7.5 Q 10.3 6.8 11.3 7.4 Q 11.9 8.2 11.6 9.4 Q 11.3 10.4 10.9 11.0 L 10.8 12.4 Q 9.85 13.2 8.9 12.4 Z"
var COVER_PAW_RIGHT = " M 14.9 12.4 Q 15.2 10.8 14.9 9.6 Q 15.3 8.4 14.5 7.5 Q 13.5 6.8 12.5 7.4 Q 11.9 8.2 12.2 9.4 Q 12.5 10.4 12.9 11.0 L 13.0 12.4 Q 13.95 13.2 14.9 12.4 Z"

// Brief reactions use direct frame indices and hold their last [body, face] pair.
var REACTION_FRAMES = {
  // Sitting up, both paws over her eyes ("see no evil"); the camera peek drops one paw.
  cameraShy: [[EAT_FRAMES[0], SHY_MOUTH], [EAT_FRAMES[0], "M 13.6 8.0 L 13.6 9.0 " + SHY_MOUTH]],
  privacy: [[EAT_FRAMES[0], SHY_MOUTH]],
  napTwitch: [[SLEEP_FRAMES[0], SLEEP_FACE_FRAMES[0]], [curledNapBody(21.6, 5.8), SLEEP_FACE_FRAMES[0]]],
  groomPause: [[GROOM_BODY_FRAMES[2], EAT_FACE_FRAMES[0]]],
  refillAlert: [[EVENT_BODY.wake[2], EVENT_FACE.wake[2]]],
  sniffBowl: [
    [CROUCH_FRAME, CROUCH_OPEN],
    [CARE_LOWERED, "M 18.5 11.1 L 18.5 11.9 M 21.5 11.7 L 21.5 12.4 M 22.2 13.9 L 23.0 14.0"]
  ],
  idleBlink: [[EAT_FRAMES[0], "M 9.5 8.6 L 11.1 8.6 M 12.7 8.6 L 14.3 8.6"]],
  mediaOff: [
    [EVENT_BODY.music[0], EVENT_FACE.music[0]],
    [MEDIA_TILT_FRAME, "M 10.7 8.5 L 10.6 9.4 M 14.0 9.3 L 13.9 10.2"]
  ],
  laserCatch: [[CROUCH_FRAME, CROUCH_OPEN], [CROUCH_FRAME, "M 17.8 10.9 L 17.8 11.6 M 20.6 10.9 L 20.6 11.6"]],
  laserMiss: [[LASER_SKID_FRAME, "M 16.7 10.2 L 18.1 10.8 M 20.0 10.8 L 21.5 10.4"]],
  // One drawing per 120 ms tick: startled (4), a fast shake left/right (8), then clean and pleased.
  themeShake: [
    [EAT_FRAMES[0], "M 10.0 7.6 L 10.0 9.1 M 13.6 7.6 L 13.6 9.1"],
    [EAT_FRAMES[0], "M 10.0 7.6 L 10.0 9.1 M 13.6 7.6 L 13.6 9.1"],
    [EAT_FRAMES[0], "M 10.0 7.6 L 10.0 9.1 M 13.6 7.6 L 13.6 9.1"],
    [EAT_FRAMES[0], "M 10.0 7.6 L 10.0 9.1 M 13.6 7.6 L 13.6 9.1"],
    [EAT_FRAMES[1], EAT_FACE_FRAMES[1]], [EAT_FRAMES[3], EAT_FACE_FRAMES[3]],
    [EAT_FRAMES[1], EAT_FACE_FRAMES[1]], [EAT_FRAMES[3], EAT_FACE_FRAMES[3]],
    [EAT_FRAMES[1], EAT_FACE_FRAMES[1]], [EAT_FRAMES[3], EAT_FACE_FRAMES[3]],
    [EAT_FRAMES[1], EAT_FACE_FRAMES[1]], [EAT_FRAMES[3], EAT_FACE_FRAMES[3]],
    [EAT_FRAMES[0], "M 9.7 8.6 Q 10.4 7.8 11.1 8.6 M 12.7 8.6 Q 13.4 7.8 14.1 8.6"]
  ],
  hungryMeow: [
    [EAT_FRAMES[0], "M 10.0 7.7 L 10.0 8.7 M 13.5 7.7 L 13.5 8.7 M 11.5 10.2 Q 12.0 9.7 12.5 10.2 Q 12.0 11.0 11.5 10.2 Z"],
    [EVENT_BODY.meow[1], EVENT_FACE.meow[1]],
    [EVENT_BODY.meow[2], EVENT_FACE.meow[2]]
  ]
}

// ============================================================================
// BADGES: like the music note, a bold colour-coded icon in the empty space
// beside her says what she is doing even at bar size. badge() returns up to
// four layers [path, fill, stroke, width]; colours are hex, "detail" or "".
// Glyphs are drawn around (0, 0) and pre-flipped when the cat is mirrored so
// letters such as "?" still read the right way round.
// ============================================================================
var BADGE_COLORS = {
  paper: "#eef0f8", note: "#f4d35e", screen: "#7df9aa", fish: "#e9a15b", heart: "#ff6b81",
  sad: "#9aa3b5", laser: "#ff5c5c", water: "#8fd3ff", gold: "#f4c542", steel: "#c3c9d6"
}
function glyph(cmds, cx, cy, s, flip) {
  return cmds.map(function(c) {
    var out = c[0]
    for (var i = 1; i < c.length; i += 2)
      out += " " + fix2(cx + (flip ? -c[i] : c[i]) * s) + " " + fix2(cy + c[i + 1] * s)
    return out
  }).join(" ")
}
var GLYPH = {
  heart: [["M", 0, 1.9], ["Q", -2.2, 0.7, -2.2, -0.5], ["Q", -2.2, -1.9, -1.1, -1.9], ["Q", -0.3, -1.9, 0, -1.1],
    ["Q", 0.3, -1.9, 1.1, -1.9], ["Q", 2.2, -1.9, 2.2, -0.5], ["Q", 2.2, 0.7, 0, 1.9], ["Z"]],
  crack: [["M", 0.1, -1.1], ["L", -0.5, -0.1], ["L", 0.4, 0.5], ["L", -0.1, 1.5]],
  code: [["M", -1.2, -1.5], ["L", -2.5, 0], ["L", -1.2, 1.5], ["M", 1.2, -1.5], ["L", 2.5, 0], ["L", 1.2, 1.5],
    ["M", 0.5, -1.9], ["L", -0.5, 1.9]],
  soundSmall: [["M", -1.4, -1.2], ["Q", -0.5, 0, -1.4, 1.2]],
  soundBig: [["M", -1.4, -1.2], ["Q", -0.5, 0, -1.4, 1.2], ["M", 0.2, -2.3], ["Q", 1.8, 0, 0.2, 2.3]],
  cloud: [["M", -2.9, 0.3], ["Q", -3.3, -1.6, -1.4, -1.9], ["Q", -0.6, -2.9, 0.8, -2.3], ["Q", 2.9, -2.4, 2.9, -0.4],
    ["Q", 3.4, 1.4, 1.6, 1.9], ["Q", 0.2, 2.6, -1.2, 1.9], ["Q", -3.0, 2.2, -2.9, 0.3], ["Z"],
    ["M", -3.4, 2.6], ["Q", -3.4, 2.0, -2.8, 2.0], ["Q", -2.2, 2.0, -2.2, 2.6], ["Q", -2.2, 3.2, -2.8, 3.2], ["Q", -3.4, 3.2, -3.4, 2.6], ["Z"]],
  fish: [["M", -1.7, 0], ["Q", -0.5, -1.2, 0.8, -0.2], ["L", 1.8, -1.0], ["L", 1.8, 1.0], ["L", 0.8, 0.2], ["Q", -0.5, 1.2, -1.7, 0], ["Z"]],
  sparkle: [["M", 0, -1.5], ["Q", 0.2, -0.2, 1.5, 0], ["Q", 0.2, 0.2, 0, 1.5], ["Q", -0.2, 0.2, -1.5, 0], ["Q", -0.2, -0.2, 0, -1.5], ["Z"]],
  bolt: [["M", 0.7, -2.6], ["L", -1.5, 0.4], ["L", -0.1, 0.4], ["L", -0.7, 2.6], ["L", 1.5, -0.4], ["L", 0.1, -0.4], ["Z"]],
  bang: [["M", 0, -2.0], ["L", 0, 0.5], ["M", 0, 2.0], ["L", 0, 2.05]],
  question: [["M", -1.1, -1.0], ["Q", -1.1, -2.2, 0, -2.2], ["Q", 1.2, -2.2, 1.2, -1.0], ["Q", 1.2, -0.2, 0, 0.4],
    ["L", 0, 0.9], ["M", 0, 2.1], ["L", 0, 2.15]],
  shackle: [["M", -1.1, -0.4], ["L", -1.1, -1.4], ["Q", -1.1, -2.6, 0, -2.6], ["Q", 1.1, -2.6, 1.1, -1.4], ["L", 1.1, -0.4]],
  lockBody: [["M", -1.8, -0.5], ["L", 1.8, -0.5], ["L", 1.8, 2.2], ["L", -1.8, 2.2], ["Z"]],
  keyhole: [["M", 0, 0.5], ["L", 0, 1.2]],
  camera: [["M", -2.5, -1.0], ["L", -1.0, -1.0], ["L", -0.6, -1.8], ["L", 0.6, -1.8], ["L", 1.0, -1.0], ["L", 2.5, -1.0],
    ["L", 2.5, 1.9], ["L", -2.5, 1.9], ["Z"]],
  lens: [["M", -0.9, 0.45], ["Q", -0.9, -0.45, 0, -0.45], ["Q", 0.9, -0.45, 0.9, 0.45], ["Q", 0.9, 1.35, 0, 1.35],
    ["Q", -0.9, 1.35, -0.9, 0.45], ["Z"]],
  flash: [["M", -3.4, -2.6], ["L", -2.7, -1.9], ["M", 0, -3.6], ["L", 0, -2.6], ["M", 3.4, -2.6], ["L", 2.7, -1.9]],
  tongue: [["M", -0.6, 0], ["L", 0.6, 0], ["Q", 0.7, 1.1, 0, 1.2], ["Q", -0.7, 1.1, -0.6, 0], ["Z"]],
  ball: [["M", -1.6, 0], ["Q", -1.6, -1.6, 0, -1.6], ["Q", 1.6, -1.6, 1.6, 0], ["Q", 1.6, 1.6, 0, 1.6], ["Q", -1.6, 1.6, -1.6, 0], ["Z"]],
  wraps: [["M", -1.2, -0.6], ["Q", 0, -0.1, 0.6, 1.3], ["M", -0.4, -1.4], ["Q", 0.7, -0.6, 1.4, 0.4]],
  kibble: [["M", -0.45, 0], ["Q", -0.45, -0.45, 0, -0.45], ["Q", 0.45, -0.45, 0.45, 0], ["Q", 0.45, 0.45, 0, 0.45], ["Q", -0.45, 0.45, -0.45, 0], ["Z"]],
  rustle: [["M", -4.4, 0.4], ["L", -3.8, 1.2], ["M", 0, -0.4], ["L", 0, 0.8], ["M", 4.4, 0.4], ["L", 3.8, 1.2]],
  shake: [["M", -8.2, -1.6], ["L", -8.9, 0.2], ["L", -8.2, 2.0], ["M", -9.8, -0.9], ["L", -10.3, 0.2], ["L", -9.8, 1.3],
    ["M", 8.2, -1.6], ["L", 8.9, 0.2], ["L", 8.2, 2.0], ["M", 9.8, -0.9], ["L", 10.3, 0.2], ["L", 9.8, 1.3]],
  scent: [["M", -0.8, 1.6], ["Q", -1.4, 0.8, -0.8, 0], ["Q", -0.2, -0.8, -0.8, -1.6], ["M", 0.8, 1.6], ["Q", 0.2, 0.8, 0.8, 0], ["Q", 1.4, -0.8, 0.8, -1.6]]
}
var BADGE_SLOTS = 4
function layer(name, cx, cy, s, flip, fill, stroke, width) {
  return [glyph(GLYPH[name], cx, cy, s, flip), fill || "", stroke || "", width || 0]
}
function badgeLayers(pose, index, flip) {
  var C = BADGE_COLORS, bob = index % 2 ? -0.35 : 0
  if (pose === "coding") return [layer("code", 20.4, 3.6 + bob, 1, false, "", C.screen, 0.95)]
  if (pose === "meow") {
    if (eventIndex(index) !== 1) return []
    return [layer(index % 2 ? "soundBig" : "soundSmall", 18.2, 8.6, 1, flip, "", C.paper, 0.85)]
  }
  if (pose === "hungryMeow") return [
    layer("cloud", 20.4, 3.0, 1, flip, C.paper, "detail", 0.45),
    layer("fish", 20.6, 2.6 + bob * 0.5, 1, flip, C.fish, "detail", 0.35)]
  if (pose === "idleBlink") return [layer("heart", 19.6, 3.4, 0.85, false, C.heart)]
  if (pose === "laserLost") return [layer("question", 19.6, 3.4 + (index >= 4 && index < 8 ? -0.4 : 0), 1, flip, "", C.laser, 1.0)]
  if (pose === "groom") {
    if (groomIndex(index) === 0 || groomIndex(index) === 3) return []
    return [layer("sparkle", 19.8, 5.6, index % 2 ? 0.95 : 0.7, false, C.water),
      layer("sparkle", 21.8, 2.8, index % 2 ? 0.6 : 0.85, false, C.water)]
  }
  if (pose === "gaming") return index % 2 ? [layer("sparkle", 20.6, 4.0, 1.1, false, C.note)] : []
  if (pose === "recover") return [layer("bolt", 10.6, 3.0, 1.15, flip, C.screen, "detail", 0.4)]
  if (pose === "refillAlert") return [layer("bang", 10.6, 2.6, 1, false, "", C.note, 1.35)]
  if (pose === "careLeave") return [layer("heart", 10.2, 3.6, 0.85, false, C.sad),
    layer("crack", 10.2, 3.6, 0.85, flip, "", "detail", 0.45)]
  if (pose === "careReturn") return [layer("heart", 10.2, 2.8 + bob * 0.5, 0.85, false, C.heart)]
  if (pose === "privacy") return [
    layer("shackle", 20.2, 3.8, 1.2, false, "", C.steel, 0.7),
    layer("lockBody", 20.2, 3.8, 1.2, false, C.gold, "detail", 0.4),
    layer("keyhole", 20.2, 3.8, 1.2, false, "", "detail", 0.55)]
  if (pose === "cameraShy") {
    var cam = [layer("camera", 20.4, 4.2, 1.15, flip, C.steel, "detail", 0.4),
      layer("lens", 20.4, 4.2, 1.15, flip, "", "detail", 0.55)]
    return index < 1 ? cam.concat([layer("flash", 20.4, 4.2, 1.15, flip, "", C.note, 0.65)]) : cam
  }
  if (pose === "themeShake") {
    var t = Math.floor(index)
    if (t < 4) return [layer("bang", 19.6, 3.0, 1, false, "", C.note, 1.35)]
    if (t < 12) return [[paintDrops(t), "splash", "detail", 0.25], layer("shake", 10.2 + (t % 2 ? 0.35 : -0.35), 11.0, 1, false, "", C.steel, 0.6)]
    return [layer("sparkle", 19.4, 4.2, 1.0, false, C.note), layer("sparkle", 21.6, 2.0, 0.65, false, C.water)]
  }
  if (pose === "careEat") {
    var meal = mealStage(index)
    if (meal === "sniff") return [layer("scent", 22.8, 8.6 + bob, 0.9, false, "", C.steel, 0.6)]
    if (meal === "down") return [
      layer("kibble", index % 2 ? 23.2 : 22.6, index % 2 ? 11.6 : 12.5, 1.15, false, "#c8925a", "detail", 0.25),
      layer("kibble", index % 2 ? 23.8 : 23.5, index % 2 ? 12.6 : 11.2, 0.95, false, "#f2c185")]
    if (meal === "lick") return [layer("tongue", 19.6, 11.7, 1, false, "#ff8fa3", "detail", 0.3)]
    if (meal === "content") return [layer("heart", 19.0, 2.4, 0.85, false, C.heart)]
    return []
  }
  if (pose === "boxSit") {
    var step = boxStep(index)
    return step === "hide" ? [layer("rustle", 12.0, 8.8, 1, false, "", C.steel, 0.6)] : []
  }
  if (pose === "sleep") {
    var dream = dreamOf(index)
    if (!dream) return []
    // Dots rise from her head to a cloud above her back.
    var bubble = glyph(GLYPH.cloud, 8.8, 2.7, 0.85, false) + " " + glyph(GLYPH.kibble, 13.3, 5.5, 0.7, false) + " " + glyph(GLYPH.kibble, 12.3, 4.5, 1.0, false)
    var out = [[bubble, C.paper, "detail", 0.4]]
    return dream === "fish" ? out.concat([layer("fish", 8.9, 2.4, 0.9, false, C.fish, "detail", 0.3)])
      : out.concat([layer("ball", 8.9, 2.5, 0.9, false, "#e07a5f"), layer("wraps", 8.9, 2.5, 0.9, false, "", "detail", 0.35)])
  }
  if (pose === "laserCatch") return index >= 1 ? [layer("question", 19.4, 3.4, 1, flip, "", C.laser, 1.0)] : []
  if (pose === "eat") {
    var step = Math.floor(index)
    if (step === 8) return [layer("tongue", 12.0, 10.3, 1, false, "#ff8fa3", "detail", 0.3)]
    return step >= 10 ? [layer("heart", 19.4, 5.2 + bob * 0.5, 0.85, false, C.heart)] : []
  }
  if (pose === "sniffBowl") return index >= 1 ? [layer("scent", 21.2, 3.4 + bob, 1, false, "", C.steel, 0.6)] : []
  return []
}
// Always exactly BADGE_SLOTS layers so CatIcon can bind fixed ShapePaths.
function badge(pose, index, mirrored) {
  var out = badgeLayers(pose, Math.max(0, Math.floor(index)), !!mirrored).slice(0, BADGE_SLOTS)
  while (out.length < BADGE_SLOTS) out.push(["", "", "", 0])
  return out
}

// Theme switch: the new theme's paint lands on her (full colour while she startles, ticks 0–3),
// then she shakes it off over eight ticks (4–11). 0 = her own coat, 1 = all paint.
function splashAmount(pose, index) {
  if (pose !== "themeShake") return 0
  var i = Math.floor(index)
  return i < 4 ? 1 : i < 12 ? (12 - i) / 9 : 0
}
// Paint drops flung outward, further each shake tick.
function paintDrops(index) {
  var d = (Math.floor(index) - 3) * 0.55
  var spots = [[3.6 - d, 9.4, 0.75], [17.6 + d, 9.0, 0.75], [6.0 - d * 0.6, 4.6 - d * 0.5, 0.6],
    [16.2 + d * 0.6, 4.0 - d * 0.5, 0.6], [4.8 - d * 0.8, 14.6 + d * 0.2, 0.55], [18.4 + d * 0.8, 14.2 + d * 0.2, 0.55]]
  return spots.map(function(p) { return glyph(GLYPH.kibble, p[0], p[1], p[2] * 2.2, false) }).join(" ")
}

// ============================================================================
// MOMENT ALBUM: which drawn pose and frame counts as which album moment, and the
// [pose, frame] each album tile is drawn with. momentFor(momentArt(key)) === key.
// ============================================================================
var MOMENT_ART = {
  yarn: ["yarn", 2], pounce: ["pounce", 0], zoomies: ["zoomies", 0], butterflyNose: ["butterfly", 10],
  laserCatch: ["laserCatch", 0], laserSkid: ["laserMiss", 0], laserMystery: ["laserCatch", 1], ratChase: ["ratChase", 0],
  boxPeek: ["boxSit", 3], knead: ["knead", 0], groom: ["groom", 6], dreamFish: ["sleep", 5], dreamYarn: ["sleep", 13],
  napTwitch: ["napTwitch", 1], yawn: ["yawn", 4],
  treat: ["eat", 10], bowlMeal: ["careEat", 24], hungryMeow: ["hungryMeow", 0], sniffBowl: ["sniffBowl", 1],
  pet: ["pet", 4], playPet: ["petBow", 0], sleepPet: ["sleepPet", 0], idleBlink: ["idleBlink", 0],
  returnWake: ["returnWake", 4], meow: ["meow", 5], cameraShy: ["cameraShy", 0], privacy: ["privacy", 0],
  coding: ["coding", 1], writing: ["writing", 3], reading: ["reading", 0], gaming: ["gaming", 1], chat: ["chat", 4],
  movie: ["movie", 1], music: ["music", 0],
  wake: ["wake", 4], tuck: ["tuck", 8], themeShake: ["themeShake", 0], scamper: ["scamper", 1], recover: ["recover", 0],
  careReturn: ["careReturn", 0]
}
function momentArt(key) { return MOMENT_ART[key] || ["rest", 0] }
// The moment a drawn pose and frame shows, or "" when it isn't album-worthy.
function momentFor(pose, frame) {
  var f = Math.floor(frame)
  if (pose === "butterfly") return f >= 8 && f < 14 ? "butterflyNose" : ""
  if (pose === "sleep") { var dream = dreamOf(f); return dream === "fish" ? "dreamFish" : dream === "yarn" ? "dreamYarn" : "" }
  if (pose === "boxSit") return boxStep(f) === "peek" ? "boxPeek" : ""
  if (pose === "laserCatch") return f >= 1 ? "laserMystery" : "laserCatch"
  if (pose === "laserMiss") return "laserSkid"
  if (pose === "eat") return f >= 10 ? "treat" : ""
  if (pose === "careEat") return mealStage(f) === "lick" ? "bowlMeal" : ""
  if (pose === "petBow" || pose === "petWiggle" || pose === "petPounce") return "playPet"
  if (pose === "yawn") return eventIndex(f) === 1 ? "yawn" : ""
  if (pose === "tuck") return f >= 8 ? "tuck" : ""
  if (pose === "wake" || pose === "returnWake") return eventIndex(f) >= 1 ? pose : ""
  var direct = ["yarn", "pounce", "zoomies", "ratChase", "knead", "groom", "napTwitch", "hungryMeow", "sniffBowl",
    "pet", "sleepPet", "idleBlink", "meow", "cameraShy", "privacy", "coding", "writing", "reading", "gaming", "chat",
    "movie", "music", "themeShake", "scamper", "recover", "careReturn"]
  return direct.indexOf(pose) >= 0 ? pose : ""
}

function reactionFrame(pose, index) {
  var frames = REACTION_FRAMES[pose]
  return frames && frames[Math.max(0, Math.min(Math.floor(index), frames.length - 1))]
}

function reactionPaw(pose, index) {
  if (pose === "groom") return groomPaw(index)
  if (pose === "groomPause") return groomPaw(8)
  if (pose === "privacy" || (pose === "cameraShy" && index < 1)) return COVER_PAW_LEFT + COVER_PAW_RIGHT
  if (pose === "cameraShy") return COVER_PAW_LEFT
  if (pose === "laserCatch") return index < 1
    ? "M 19.4 16.8 Q 19.2 14.4 21.4 14.2 Q 23.6 14.2 23.6 16.0 Q 23.6 16.8 22.6 16.8 Z"
    : "M 19.8 14.6 Q 19.8 13.4 21.2 13.4 Q 22.6 13.4 22.6 14.4 Q 22.6 15.2 21.2 15.2 Q 19.8 15.2 19.8 14.6 Z"
  return ""
}

var PET_BOW = EVENT_BODY.wake[1]
var PET_WIGGLE = CROUCH_WIGGLE_FRAME
var PET_POUNCE = POUNCE_FRAME

function hoverHead(direction) {
  return direction < 0
    ? "M 14.0 9.6 L 14.6 3.0 L 17.0 5.0 Q 18.2 4.8 19.2 5.2 L 20.6 2.8 L 21.2 6.2 Q 22.6 7.8 22.0 10.0 Q 21.2 11.4 19.2 11.6 Q 16.0 11.6 14.0 9.6 Z"
    : "M 14.8 9.6 L 15.4 3.0 L 17.8 5.0 Q 19.0 4.8 20.0 5.2 L 21.6 2.8 L 22.0 6.2 Q 23.4 7.8 22.8 10.0 Q 22.0 11.4 20.0 11.6 Q 16.8 11.6 14.8 9.6 Z"
}
function hoverFace(direction) {
  return direction < 0
    ? "M 16.6 7.0 L 16.6 7.8 M 19.4 7.0 L 19.4 7.8"
    : "M 18.4 7.0 L 18.4 7.8 M 21.2 7.0 L 21.2 7.8"
}

function eventIndex(index) { return index < 4 ? 0 : index < 8 ? 1 : 2 }

function sleepPetIndex(index) { return index < 2 ? 0 : index < 8 ? 1 : 2 }
// ============================================================================
// SHORT STORIES: each pose plays a beginning, middle and end instead of a loop.
// ============================================================================
// Bowl meal (28 frames, then the paw wash): sniff, eat with a chew-up every
// fourth frame, lick her lips, then sit content.
function mealStage(index) {
  var i = Math.floor(index)
  return i < 2 ? "sniff" : i < 24 ? (i % 6 === 0 ? "chew" : "down") : i < 26 ? "lick" : "content"
}
function careHeadDown(index) { return mealStage(index) === "down" }
function careEatBody(index) {
  return careHeadDown(index) ? (Math.floor(index) % 2 === 1 ? CARE_LOWERED : CARE_NIBBLE) : CROUCH_FRAME
}
var CROUCH_HAPPY = "M 16.6 10.2 Q 17.3 9.4 18.0 10.2 M 19.4 10.2 Q 20.1 9.4 20.8 10.2"

// Butterfly (20 frames): swat at it, it lands on her nose and she goes
// cross-eyed, then it flutters off and she watches it go.
function butterflyStage(index) { return index < 8 ? "chase" : index < 14 ? "nose" : "away" }
var BUTTERFLY_AWAY_PATH = [[13.4, 7.4, 0.55], [15.4, 5.8, 0.6], [17.4, 4.4, 0.65], [19.4, 3.2, 0.7], [21.2, 2.2, 0.75], [22.8, 1.4, 0.75]]
// Scale a path about its own anchor (ax, ay), then move that anchor to (x, y).
function scaledTo(path, ax, ay, s, x, y) {
  var k = 0
  return path.replace(/-?\d+(?:\.\d+)?/g, function(v) {
    var odd = k++ % 2
    return fix2(odd ? y + (parseFloat(v) - ay) * s : x + (parseFloat(v) - ax) * s)
  })
}

// Box (one frame per 2.2 s): hop in, settle, duck out of sight, peek with ears
// and eyes, pop up happy, blink, duck again, peek, settle.
var BOX_STEPS = ["hop", "sit", "hide", "peek", "happy", "blink", "hide", "peek", "sit"]
function boxStep(index) { return BOX_STEPS[Math.max(0, Math.min(Math.floor(index), BOX_STEPS.length - 1))] }
var BOX_HOP_BODY = shifted(BOX_CAT_FRAMES[0], 0, -2.2) + " M 6.6 8.6 L 17.4 8.6 L 17.4 11.4 L 6.6 11.4 Z"

// Nap dreams: every eighth frame (2.4 s each) she dreams for three frames,
// alternating a fish and a ball of yarn.
function dreamOf(index) {
  var i = Math.floor(index)
  return i % 8 < 5 ? "" : Math.floor(i / 8) % 2 ? "yarn" : "fish"
}

function body(pose, index) {
  var reaction = reactionFrame(pose, index)
  if (reaction) return reaction[0]
  if (pose === "rest") return EAT_FRAMES[0]
  if (pose === "careEat") return careEatBody(index)
  if (pose === "careLeave") return pick(SAD_WALK_FRAMES, index)
  if (pose === "careReturn") return pick(EVENT_BODY.returnWalk, index)
  if (pose === "groom") return GROOM_BODY_FRAMES[groomIndex(index)]
  if (pose === "returnWalk") return pick(EVENT_BODY.returnWalk, index)
  if (pose === "yarn") return pick(YARN_BODY_FRAMES, index)
  if (pose === "boxSit") {
    var box = boxStep(index)
    return box === "hop" ? BOX_HOP_BODY : box === "hide" ? shifted(BOX_CAT_FRAMES[1], 0, 5.6)
      : box === "peek" ? BOX_CAT_FRAMES[1] : box === "happy" ? BOX_CAT_FRAMES[2] : BOX_CAT_FRAMES[0]
  }
  if (pose === "butterfly") {
    var flight = butterflyStage(index)
    return flight === "chase" ? pick(BUTTERFLY_CAT_FRAMES, index) : flight === "nose" ? EAT_FRAMES[0] : EAT_FRAMES[2]
  }
  if (pose === "knead") return pick(KNEAD_BODY_FRAMES, index)
  if (pose === "coding") return pick(CODING_BODY_FRAMES, index)
  if (pose === "writing") return pick(WRITING_BODY_FRAMES, index)
  if (pose === "movie") return pick(MOVIE_BODY_FRAMES, index)
  if (pose === "gaming") return pick(GAMING_BODY_FRAMES, index)
  if (pose === "reading") return pick(READING_BODY_FRAMES, index)
  if (pose === "ratChase" || pose === "laserChase" || pose === "panic" || pose === "zoomies" || pose === "scamper") return pick(RUN_FRAMES, index)
  if (pose === "laserStalk") return index % 2 ? CROUCH_WIGGLE_FRAME : CROUCH_FRAME
  if (pose === "laserPounce") return POUNCE_FRAME
  if (pose === "laserSwat") return pick(LASER_SWAT_FRAMES, index)
  if (pose === "petBow") return PET_BOW
  if (pose === "petWiggle") return index % 2 ? CROUCH_FRAME : PET_WIGGLE
  if (pose === "petPounce") return PET_POUNCE
  if (pose === "petLand") return CROUCH_FRAME
  if (pose === "sleepPet") return EVENT_BODY.sleepPet[sleepPetIndex(index)]
  if (EVENT_BODY[pose]) return EVENT_BODY[pose][eventIndex(index)]
  if (pose === "stalk") return index % 2 ? CROUCH_WIGGLE_FRAME : CROUCH_FRAME
  if (pose === "land") return CROUCH_FRAME
  if (pose === "pounce") return POUNCE_FRAME
  if (pose === "eat") return treatStep(index)[0]
  return pick(pose === "sleep" ? SLEEP_FRAMES : WALK_FRAMES, index)
}

function face(pose, index) {
  var reaction = reactionFrame(pose, index)
  if (reaction) return reaction[1]
  if (pose === "rest") return EAT_FACE_FRAMES[index ? 2 : 0]
  if (pose === "careEat") {
    var meal = mealStage(index)
    return meal === "down"
      ? (Math.floor(index) % 2 === 1
        ? "M 18.0 10.6 Q 18.6 10.1 19.2 10.6 M 20.6 10.8 Q 21.2 10.3 21.8 10.8"
        : "M 18.2 11.2 Q 18.8 10.7 19.4 11.2 M 20.8 11.4 Q 21.4 10.9 22.0 11.4")
      : meal === "chew" || meal === "lick" || meal === "content" ? CROUCH_HAPPY : CROUCH_OPEN
  }
  if (pose === "careLeave") return "M 17.1 7.9 L 18.4 8.3 M 20.1 7.9 L 21.4 8.3"
  if (pose === "careReturn") return pick(EVENT_FACE.returnWalk, index)
  if (pose === "groom") return groomFace(index)
  if (pose === "returnWalk") return pick(EVENT_FACE.returnWalk, index)
  if (pose === "yarn") return pick(YARN_FACE_FRAMES, index)
  if (pose === "boxSit") {
    var step = boxStep(index)
    return step === "hop" ? shifted(BOX_FACE_FRAMES[0], 0, -2.2) : step === "hide" ? shifted(BOX_FACE_FRAMES[1], 0, 5.6)
      : step === "peek" ? BOX_FACE_FRAMES[1] : step === "happy" ? BOX_FACE_FRAMES[2]
      : step === "blink" ? BOX_FACE_FRAMES[3] : BOX_FACE_FRAMES[0]
  }
  if (pose === "butterfly") {
    var look = butterflyStage(index)
    // Cross-eyed at the butterfly on her nose, then eyes up and to the right as it leaves.
    return look === "chase" ? pick(BUTTERFLY_FACE_FRAMES, index)
      : look === "nose" ? "M 11.2 8.7 L 11.2 9.4 M 12.7 8.7 L 12.7 9.4"
      : "M 10.8 7.0 L 10.8 7.7 M 14.1 7.0 L 14.1 7.7"
  }
  if (pose === "knead") return pick(KNEAD_FACE_FRAMES, index)
  if (pose === "coding") return pick(CODING_FACE_FRAMES, index)
  if (pose === "writing") return pick(WRITING_FACE_FRAMES, index)
  if (pose === "movie") return pick(MOVIE_FACE_FRAMES, index)
  if (pose === "gaming") return pick(GAMING_FACE_FRAMES, index)
  if (pose === "reading") return pick(READING_FACE_FRAMES, index)
  if (pose === "ratChase" || pose === "laserChase" || pose === "panic" || pose === "zoomies" || pose === "scamper") return pick(RUN_FACE_FRAMES, index)
  if (pose === "laserStalk" || pose === "stalk" || pose === "land" || pose === "petLand") return CROUCH_OPEN
  if (pose === "laserPounce" || pose === "pounce" || pose === "petPounce") return "M 17.6 6.8 L 17.6 7.5 M 20.4 6.8 L 20.4 7.5"
  if (pose === "laserSwat") return pick(LASER_SWAT_FACE, index)
  if (pose === "petBow") return "M 17.8 11.0 Q 18.5 11.7 19.2 11.0 M 20.4 11.0 Q 21.1 11.7 21.8 11.0"
  if (pose === "petWiggle") return CROUCH_OPEN
  if (pose === "sleepPet") return EVENT_FACE.sleepPet[sleepPetIndex(index)]
  if (EVENT_FACE[pose]) return EVENT_FACE[pose][eventIndex(index)]
  if (pose === "walk") return "M 17.4 6.8 L 17.4 7.5 M 20.2 6.8 L 20.2 7.5"
  if (pose === "eat") return treatStep(index)[1]
  return pick(pose === "sleep" ? SLEEP_FACE_FRAMES : EAT_FACE_FRAMES, index)
}

function sleepTail(index) { return pick(SLEEP_TAIL_FRAMES, index) }
function fish(index) { return FISH_STAGES[treatStep(index)[2]] }
function sleepZ(index) { return pick(SLEEP_Z_FRAMES, index) }
function yarnBall(index) { return pick(YARN_BALL_FRAMES, index) }
function yarnThread(index) { return pick(YARN_THREAD_FRAMES, index) }
function rat(index) { return pick(RAT_FRAMES, index) }
function boxProp() { return BOX_PROP_PATH }
function boxDetail() { return BOX_DETAIL_PATH }
function boxPaws(index) {
  var step = boxStep(index)
  return step === "hide" || step === "peek" ? "" : step === "happy" ? boxRimPaws(-0.2) : boxRimPaws(0)
}
function butterfly(index) {
  var i = Math.floor(index), flight = butterflyStage(i)
  if (flight === "chase") return pick(BUTTERFLY_FRAMES, i)
  // Wings slowly open and close on her nose; flapping fast as it flies away.
  if (flight === "nose") return scaledTo(BUTTERFLY_FRAMES[i % 2 ? 1 : 0], 20.4, 4.8, 0.85, 11.95, 9.7)
  var at = BUTTERFLY_AWAY_PATH[Math.min(i - 14, BUTTERFLY_AWAY_PATH.length - 1)]
  return scaledTo(BUTTERFLY_FRAMES[i % 2 ? 1 : 0], 20.4, 4.8, at[2], at[0], at[1])
}
function kneadPaws(index) { return pick(KNEAD_PAW_FRAMES, index) }
function laptopProp() { return LAPTOP_PROP_PATH }
function laptopScreen(index) { return pick(LAPTOP_SCREEN_FRAMES, index) }
function typingPaws(index) { return pick(TYPING_PAWS_FRAMES, index) }
function popcornBucket() { return POPCORN_BUCKET_PATH }
function popcornTop(index) { return pick(POPCORN_TOP_FRAMES, index) }
function popcornStripes() { return POPCORN_STRIPES_PATH }
function popcornKernels(index) { return POPCORN_KERNEL_LINES[pick([0, 0, 1, 1], index)] }
function headphones(index) { return pick(HEADPHONES_FRAMES, eventIndex(index)) }
function chatBubble(index) { return pick(CHAT_BUBBLE_FRAMES, index) }
function chatDots(index) { return pick(CHAT_DOTS_FRAMES, index) }
function zoomiesDust(index) { return pick(ZOOMIES_DUST_FRAMES, index) }
function heart(index) { return pick(HEART_FRAMES, index) }
function musicNote(index) { return pick(NOTE_FRAMES, index) }

function gamepadProp(index) { return pick(GAMEPAD_PROP_FRAMES, index) }
function gamepadButtons(index) { return pick(GAMEPAD_BUTTONS_FRAMES, index) }
function glasses(index) { return pick(GLASSES_FRAMES, index) }
function bookProp() { return BOOK_PROP_PATH }
function bookLines() { return BOOK_LINES_PATH }
function fishEye(index) { return treatStep(index)[2] === 0 ? "M 18.1 13.4 L 18.15 13.4" : "" }
function clipboardProp() { return CLIPBOARD_PATH }
function clipboardClip() { return CLIPBOARD_CLIP_PATH }
