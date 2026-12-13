import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../src/core/Weather.js", import.meta.url), "utf8").replace(/^\.pragma library\s*/, "")
const context = { module: { exports: {} } }
vm.runInNewContext(source, context)
const W = context.module.exports
const plain = v => JSON.parse(JSON.stringify(v))

test("the night sky keeps the moon away from the bowl and spreads the stars evenly", () => {
  for (const bowlLeft of [false, true]) {
    const sky = plain(W.skyLayout(bowlLeft))
    // Bowl: 24 of 138 units (about 17%). Kitty rests at the start of her lane, about 16% wide.
    const bowl = bowlLeft ? [0, 0.18] : [0.82, 1]
    const catHome = bowlLeft ? [0.18, 0.35] : [0.09, 0.26]
    const moon = [sky.moonU - 0.045, sky.moonU + 0.045]
    const overlaps = (a, b) => a[0] < b[1] && b[0] < a[1]
    // The moon/sun is at the far edge on the side away from the bowl, and Kitty comes next to it:
    // with the bowl on the right she rests at the left edge in front of the moon; with the bowl on
    // the left the moon is at the right edge, clear of her resting spot. Either way it never
    // touches the bowl.
    assert.ok(bowlLeft ? sky.moonU > 0.9 : sky.moonU < 0.1, "the moon is not at the far edge away from the bowl")
    assert.ok(!overlaps(moon, bowl), "the moon sits on the bowl")
    const points = [...sky.stars, ...sky.motes].map(p => p.u).sort((a, b) => a - b)
    assert.equal(points.length, 8)
    for (const u of points) {
      const dot = [u - 0.01, u + 0.01]
      assert.ok(!overlaps(dot, bowl) && !overlaps(dot, catHome) && Math.abs(u - sky.moonU) > 0.07, `star at ${u} crowds the moon, bowl or Kitty`)
    }
    // Scattered: no two points closer than 4% of the width (about 5 px), none bunched at one end.
    for (let i = 1; i < points.length; i++) assert.ok(points[i] - points[i - 1] > 0.04, "two stars are bunched together")
    for (const p of [...sky.stars, ...sky.motes]) assert.ok(p.v > 0 && p.v < 0.5, "stars stay in the top half")
  }
})

test("season settings and aliases normalize cleanly and reject invalid values", () => {
  assert.equal(W.normalizeSeason(""), "auto")
  assert.equal(W.normalizeSeason("AUTO"), "auto")
  assert.equal(W.normalizeSeason("off"), "off")
  assert.equal(W.normalizeSeason(false), "off")
  assert.equal(W.normalizeSeason("rainy"), "rain")
  assert.equal(W.normalizeSeason("thunderstorm"), "storm")
  assert.equal(W.normalizeSeason("breeze"), "windy")
  assert.equal(W.normalizeSeason("fall"), "autumn")
  assert.equal(W.normalizeSeason("winter"), "snow")
  assert.equal(W.normalizeSeason("blossom"), "spring")
  assert.equal(W.normalizeSeason("sunny"), "summer")
  assert.equal(W.normalizeSeason("mist"), "fog")
  assert.equal(W.normalizeSeason("night"), "starry")
  for (const bad of ["tropical", 42, null, undefined, []]) {
    assert.equal(W.normalizeSeason(bad), "")
  }
})

test("omarchy-weather-icon glyphs map to weather conditions and day/night", () => {
  assert.deepEqual(plain(W.parseWeatherIcon("\ue30d")), { condition: "clear", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue32b")), { condition: "clear", isNight: true })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue302")), { condition: "partlyCloudy", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue32e")), { condition: "partlyCloudy", isNight: true })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue33d")), { condition: "cloudy", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue313")), { condition: "fog", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue346")), { condition: "fog", isNight: true })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue308")), { condition: "lightRain", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue333")), { condition: "lightRain", isNight: true })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue318")), { condition: "rain", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue31d")), { condition: "storm", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue30a")), { condition: "lightSnow", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue327")), { condition: "lightSnow", isNight: true })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue31a")), { condition: "snow", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("\ue3ad")), { condition: "sleet", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("")), { condition: "unknown", isNight: false })
  assert.deepEqual(plain(W.parseWeatherIcon("?")), { condition: "unknown", isNight: false })
})

test("omarchy-weather-status strings parse across metric, imperial, arrows, and locales", () => {
  assert.deepEqual(plain(W.parseWeatherStatus("London  ·  Temp +15°C  ·  Wind ↗25km/h")), {
    tempC: 15, tempText: "15°C", windKmh: 25, windDir: 1
  })
  assert.deepEqual(plain(W.parseWeatherStatus("New York  ·  Temp 68°F  ·  Wind ←10mph")), {
    tempC: 20, tempText: "68°F", windKmh: 16.1, windDir: -1
  })
  assert.deepEqual(plain(W.parseWeatherStatus("Oslo  ·  気温 -4°C  ·  風 ↙5m/s")), {
    tempC: -4, tempText: "-4°C", windKmh: 18, windDir: -1
  })
  assert.deepEqual(plain(W.parseWeatherStatus("Weather unavailable")), {
    tempC: null, tempText: "", windKmh: null, windDir: -1
  })
})

test("combined weather output resolves storm, rain, snow, wind, fog, night, and seasonal clear themes", () => {
  const parse = (icon, status) => W.parseWeatherOutput(`${icon}\n${status}`)

  assert.equal(W.resolveTheme(parse("\ue31d", "City · Temp +18°C · Wind ↗32km/h"), "auto", 6).theme, "storm")
  assert.equal(W.resolveTheme(parse("\ue318", "City · Temp +14°C · Wind ↗28km/h"), "auto", 6).theme, "rain")
  assert.equal(W.resolveTheme(parse("\ue308", "City · Temp +12°C · Wind 8km/h"), "auto", 3).intensity, 0.6)
  assert.equal(W.resolveTheme(parse("\ue31a", "City · Temp -2°C · Wind 10km/h"), "auto", 0).theme, "snow")
  assert.equal(W.resolveTheme(parse("\ue30d", "City · Temp +16°C · Wind ↗24km/h"), "auto", 9).theme, "windy")
  assert.equal(W.resolveTheme(parse("\ue313", "City · Temp +11°C · Wind 6km/h"), "auto", 9).theme, "fog")
  assert.equal(W.resolveTheme(parse("\ue32b", "City · Temp +14°C · Wind 4km/h"), "auto", 6).theme, "starry")

  assert.equal(W.resolveTheme(parse("\ue30d", "City · Temp +27°C · Wind 6km/h"), "auto", 6).theme, "summer")
  assert.equal(W.resolveTheme(parse("\ue30d", "City · Temp +17°C · Wind 6km/h"), "auto", 3).theme, "spring")
  assert.equal(W.resolveTheme(parse("\ue30d", "City · Temp +8°C · Wind 6km/h"), "auto", 9).theme, "autumn")
  assert.equal(W.resolveTheme(parse("\ue30d", "City · Temp 0°C · Wind 6km/h"), "auto", 0).theme, "snow")

  // Clear weather without status falls back to calendar season
  assert.equal(W.resolveTheme(parse("\ue30d", ""), "auto", 3).theme, "spring")
  assert.equal(W.resolveTheme(parse("\ue30d", ""), "auto", 6).theme, "summer")
  assert.equal(W.resolveTheme(parse("\ue30d", ""), "auto", 9).theme, "autumn")
  assert.equal(W.resolveTheme(parse("\ue30d", ""), "auto", 0).theme, "snow")

  // Unavailable weather yields none unless overridden
  assert.equal(W.resolveTheme(parse("", ""), "auto", 6).theme, "none")
  assert.equal(W.resolveTheme(parse("", ""), "windy", 6).theme, "windy")
  assert.equal(W.resolveTheme(parse("\ue318", "City · Temp +14°C · Wind 10km/h"), "off", 6).theme, "none")
})
