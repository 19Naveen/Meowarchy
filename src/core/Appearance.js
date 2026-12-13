.pragma library

// Hex is the only user-entered color format. Keep parsing strict so a typo
// never reaches the SVG renderer as transparent or black.
function normalizeHex(value) {
  var text = String(value === undefined || value === null ? "" : value).trim().toLowerCase()
  if (text.charAt(0) !== "#") text = "#" + text
  return /^#[0-9a-f]{6}$/.test(text) ? text : ""
}

function channel(value) {
  var c = value / 255
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function luminance(hex) {
  var color = normalizeHex(hex)
  if (!color) return 0
  return 0.2126 * channel(parseInt(color.substr(1, 2), 16))
    + 0.7152 * channel(parseInt(color.substr(3, 2), 16))
    + 0.0722 * channel(parseInt(color.substr(5, 2), 16))
}

// Eyes and knockout lines need to read against the chosen coat, not just the
// theme background. Pick whichever of near-black / near-white contrasts more.
function contrastInk(hex) {
  var l = luminance(hex)
  var darkRatio = (l + 0.05) / 0.05
  var lightRatio = 1.05 / (l + 0.05)
  return darkRatio >= lightRatio ? "#101010" : "#f7f7f7"
}

// A QML colour's 0–1 channels as "#rrggbb", so theme colours can use contrastInk.
function hexFromRgb(r, g, b) {
  function two(v) { return ("0" + Math.round(Math.max(0, Math.min(1, Number(v) || 0)) * 255).toString(16)).slice(-2) }
  return "#" + two(r) + two(g) + two(b)
}

if (typeof module !== "undefined") module.exports = {
  normalizeHex: normalizeHex,
  hexFromRgb: hexFromRgb,
  luminance: luminance,
  contrastInk: contrastInk
}
