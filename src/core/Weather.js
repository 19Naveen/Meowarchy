.pragma library

var SEASON_ALIASES = {
  "": "auto",
  "auto": "auto",
  "off": "off",
  "none": "off",
  "false": "off",
  "rain": "rain",
  "rainy": "rain",
  "drizzle": "rain",
  "monsoon": "rain",
  "storm": "storm",
  "stormy": "storm",
  "thunder": "storm",
  "thunderstorm": "storm",
  "wind": "windy",
  "windy": "windy",
  "breeze": "windy",
  "breezy": "windy",
  "autumn": "autumn",
  "fall": "autumn",
  "snow": "snow",
  "snowy": "snow",
  "winter": "snow",
  "frost": "snow",
  "spring": "spring",
  "blossom": "spring",
  "petals": "spring",
  "summer": "summer",
  "sunny": "summer",
  "clear": "summer",
  "fog": "fog",
  "foggy": "fog",
  "mist": "fog",
  "misty": "fog",
  "cloudy": "fog",
  "overcast": "fog",
  "night": "starry",
  "starry": "starry",
  "stars": "starry"
}

var VALID_THEMES = ["rain", "storm", "windy", "autumn", "snow", "spring", "summer", "fog", "starry"]

var ICON_MAP = {
  "\ue30d": { condition: "clear", isNight: false },
  "\ue32b": { condition: "clear", isNight: true },
  "\ue302": { condition: "partlyCloudy", isNight: false },
  "\ue32e": { condition: "partlyCloudy", isNight: true },
  "\ue33d": { condition: "cloudy", isNight: false },
  "\ue313": { condition: "fog", isNight: false },
  "\ue346": { condition: "fog", isNight: true },
  "\ue308": { condition: "lightRain", isNight: false },
  "\ue333": { condition: "lightRain", isNight: true },
  "\ue318": { condition: "rain", isNight: false },
  "\ue31d": { condition: "storm", isNight: false },
  "\ue30a": { condition: "lightSnow", isNight: false },
  "\ue327": { condition: "lightSnow", isNight: true },
  "\ue31a": { condition: "snow", isNight: false },
  "\ue3ad": { condition: "sleet", isNight: false }
}

// Normalize a user season/theme setting or alias; invalid values return "".
function normalizeSeason(value) {
  if (value === false) return "off"
  if (typeof value !== "string") return ""
  var key = value.trim().toLowerCase()
  return Object.prototype.hasOwnProperty.call(SEASON_ALIASES, key) ? SEASON_ALIASES[key] : ""
}

// Map an omarchy-weather-icon Nerd Font glyph to a normalized condition and day/night flag.
function parseWeatherIcon(glyph) {
  var key = typeof glyph === "string" ? glyph.trim() : ""
  if (!key) return { condition: "unknown", isNight: false }
  var entry = ICON_MAP[key]
  return entry ? { condition: entry.condition, isNight: entry.isNight } : { condition: "unknown", isNight: false }
}

// Parse temperature and wind from omarchy-weather-status output regardless of locale wording.
function parseWeatherStatus(text) {
  var raw = typeof text === "string" ? text.trim() : ""
  var result = { tempC: null, tempText: "", windKmh: null, windDir: -1 }
  if (!raw) return result

  var tempMatch = /([+-]?\d+(?:\.\d+)?)\s*°\s*([CF])/i.exec(raw)
  if (tempMatch) {
    var tempVal = parseFloat(tempMatch[1])
    var unit = tempMatch[2].toUpperCase()
    if (isFinite(tempVal)) {
      result.tempC = unit === "F" ? Math.round(((tempVal - 32) * 5 / 9) * 10) / 10 : Math.round(tempVal * 10) / 10
      result.tempText = (tempVal < 0 ? "-" + Math.abs(tempVal) : String(tempVal)) + "°" + unit
    }
  }

  var windMatch = /([↑↗→↘↓↙←↖])?\s*(\d+(?:\.\d+)?)\s*(km\/h|kmh|mph|m\/s)/i.exec(raw)
  if (windMatch) {
    var arrow = windMatch[1] || ""
    var speedVal = parseFloat(windMatch[2])
    var windUnit = windMatch[3].toLowerCase()
    if (isFinite(speedVal)) {
      var kmh = windUnit === "mph" ? speedVal * 1.60934 : windUnit === "m/s" ? speedVal * 3.6 : speedVal
      result.windKmh = Math.round(kmh * 10) / 10
    }
    if ("→↗↘".indexOf(arrow) >= 0) result.windDir = 1
    else if ("←↖↙".indexOf(arrow) >= 0) result.windDir = -1
  }
  return result
}

// Parse combined two-line stdout from `omarchy-weather-icon` and `omarchy-weather-status`.
function parseWeatherOutput(output) {
  var lines = typeof output === "string" ? output.split(/\r?\n/) : []
  var glyph = (lines[0] || "").trim()
  var statusLine = lines.slice(1).join(" ").trim()
  var icon = parseWeatherIcon(glyph)
  var status = parseWeatherStatus(statusLine)
  return {
    iconGlyph: glyph,
    condition: icon.condition,
    isNight: icon.isNight,
    tempC: status.tempC,
    tempText: status.tempText,
    windKmh: status.windKmh,
    windDir: status.windDir
  }
}

function seasonFromMonth(monthIndex) {
  var m = typeof monthIndex === "number" && isFinite(monthIndex) ? ((Math.floor(monthIndex) % 12) + 12) % 12 : 3
  if (m === 11 || m <= 1) return "snow"
  if (m <= 4) return "spring"
  if (m <= 7) return "summer"
  return "autumn"
}

function windStrength(windKmh) {
  if (windKmh === null || windKmh === undefined || !isFinite(windKmh)) return 0
  if (windKmh >= 30) return 1.0
  if (windKmh >= 20) return 0.75
  if (windKmh >= 12) return 0.4
  return 0.15
}

// Night sky on the bar: the moon (and the summer sun) sits at the very edge on the side away from
// the bowl — leftmost when the bowl is on the right, rightmost when it is on the left — and Kitty
// comes next to it. Her lane starts just clear of it in both layouts (PetWidget.laneX), so the
// order reads moon/sun, Kitty, stars, bowl and she never covers it at rest. The stars and night
// motes spread over eight even slots between her resting spot and the bowl. Positions are
// fractions of the widget's width and height. Kitty rests at the start of her lane: one moon-width
// in with the bowl on the right, or just right of a left bowl (bowl 24 of 138 units wide, cat
// about 22, moon inset 13 of 138).
var SKY_STAR_SLOTS = [0, 2, 4, 5, 7]
var SKY_MOTE_SLOTS = [1, 3, 6]

function skyHash(index, salt) {
  var x = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

function skyLayout(bowlLeft) {
  var from = bowlLeft ? 0.4 : 0.27
  var to = bowlLeft ? 0.87 : 0.78
  var slotU = function (slot) {
    return from + (slot + 0.5 + (skyHash(slot, 53) - 0.5) * 0.45) / 8 * (to - from)
  }
  return {
    moonU: bowlLeft ? 0.945 : 0.055,
    stars: SKY_STAR_SLOTS.map(function (slot, k) {
      return { u: slotU(slot), v: (k % 2 === 0 ? 0.1 : 0.26) + skyHash(k, 52) * 0.12 }
    }),
    motes: SKY_MOTE_SLOTS.map(function (slot, k) {
      return { u: slotU(slot), v: 0.2 + skyHash(k, 54) * 0.25 }
    })
  }
}

// Derive the active visual theme from live weather, optional user/test override, and calendar month.
function resolveTheme(weather, overrideSeason, monthIndex) {
  var override = normalizeSeason(overrideSeason)
  if (override === "off") {
    return { theme: "none", intensity: 0, windLevel: 0, windDir: -1, isNight: false }
  }
  if (VALID_THEMES.indexOf(override) >= 0) {
    return {
      theme: override,
      intensity: override === "fog" ? 0.85 : 1.0,
      windLevel: override === "windy" || override === "storm" ? 1.0 : override === "autumn" || override === "rain" ? 0.45 : 0.2,
      windDir: weather && weather.windDir ? weather.windDir : -1,
      isNight: override === "starry"
    }
  }

  if (!weather) return { theme: "none", intensity: 0, windLevel: 0, windDir: -1, isNight: false }
  var cond = weather.condition || "unknown"
  var tempC = weather.tempC !== undefined ? weather.tempC : null
  var windKmh = weather.windKmh !== undefined ? weather.windKmh : null
  var windDir = weather.windDir || -1
  var isNight = !!weather.isNight
  var windLevel = windStrength(windKmh)

  if (cond === "unknown" && windKmh === null && tempC === null) {
    return { theme: "none", intensity: 0, windLevel: 0, windDir: windDir, isNight: false }
  }
  if (cond === "storm") {
    return { theme: "storm", intensity: 1.0, windLevel: Math.max(0.7, windLevel), windDir: windDir, isNight: isNight }
  }
  if (cond === "snow" || cond === "lightSnow") {
    return { theme: "snow", intensity: cond === "snow" ? 1.0 : 0.65, windLevel: windLevel, windDir: windDir, isNight: isNight }
  }
  if (cond === "rain" || cond === "lightRain" || cond === "sleet") {
    return { theme: "rain", intensity: cond === "rain" ? 1.0 : 0.6, windLevel: windLevel, windDir: windDir, isNight: isNight }
  }
  if (windKmh !== null && windKmh >= 20) {
    return { theme: "windy", intensity: windKmh >= 30 ? 1.0 : 0.75, windLevel: windLevel, windDir: windDir, isNight: isNight }
  }
  if (cond === "fog" || cond === "cloudy") {
    return { theme: "fog", intensity: cond === "fog" ? 1.0 : 0.6, windLevel: windLevel, windDir: windDir, isNight: isNight }
  }
  if (isNight && (cond === "clear" || cond === "partlyCloudy")) {
    return { theme: "starry", intensity: cond === "clear" ? 1.0 : 0.65, windLevel: windLevel, windDir: windDir, isNight: true }
  }
  if (cond === "clear" || cond === "partlyCloudy") {
    var seasonal = "summer"
    var intensity = 1.0
    if (tempC !== null && isFinite(tempC)) {
      if (tempC <= 1) { seasonal = "snow"; intensity = 0.45 }
      else if (tempC < 12) { seasonal = "autumn"; intensity = 0.7 }
      else if (tempC < 22) { seasonal = "spring"; intensity = 0.75 }
      else { seasonal = "summer"; intensity = 1.0 }
    } else {
      seasonal = seasonFromMonth(monthIndex)
      intensity = seasonal === "snow" ? 0.45 : seasonal === "summer" ? 1.0 : 0.75
    }
    return { theme: seasonal, intensity: intensity, windLevel: windLevel, windDir: windDir, isNight: false }
  }

  return { theme: "none", intensity: 0, windLevel: 0, windDir: windDir, isNight: false }
}

if (typeof module !== "undefined") {
  module.exports = {
    VALID_THEMES: VALID_THEMES,
    normalizeSeason: normalizeSeason,
    parseWeatherIcon: parseWeatherIcon,
    parseWeatherStatus: parseWeatherStatus,
    parseWeatherOutput: parseWeatherOutput,
    seasonFromMonth: seasonFromMonth,
    windStrength: windStrength,
    resolveTheme: resolveTheme,
    skyLayout: skyLayout
  }
}
