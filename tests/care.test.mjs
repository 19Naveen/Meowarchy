import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../src/core/Care.js", import.meta.url), "utf8").replace(/^\.pragma library\s*/, "")
const context = { module: { exports: {} } }
vm.runInNewContext(source, context)
const C = context.module.exports

// The core runs in a vm sandbox; compare plain copies, not cross-realm objects.
const plain = o => JSON.parse(JSON.stringify(o))

test("new cats start with the default name Kitty", () => {
  assert.equal(C.initial(0).name, "Kitty")
})

test("food is consumed only above fifty, once per completed visit", () => {
  const s = C.initial(1000)
  s.food = 50
  assert.equal(C.consume(s, "food", 2000), s)
  s.food = 50.01
  const eaten = C.consume(s, "food", 2000)
  assert.equal(eaten.food, 30.009999999999998)
  assert.equal(eaten.lastFood, 2000)
  assert.equal(C.consume(eaten, "food", 3000), eaten)
  assert.equal(C.consume(s, "water", 4000), s)
})

test("neglect decays slowly, caps offline time, and departure can be reversed", () => {
  const s = C.initial(0)
  s.food = 40; s.happiness = 10
  const paused = C.advance(s, 100 * C.HOUR, false)
  assert.equal(paused.happiness, 10)
  assert.equal(C.advance(paused, 200 * C.HOUR, true).happiness, 10)
  const elapsed = C.advance(s, 100 * C.HOUR, true)
  assert.equal(elapsed.happiness, -1)
  assert.equal(elapsed.away, true)
  assert.equal(elapsed.food, 40)
  const returned = C.refill(elapsed, "food")
  assert.equal(returned.away, false)
  assert.ok(returned.happiness >= 15)
  assert.equal(C.advance(C.initial(0), 3 * C.HOUR, true).happiness, 60)
  assert.equal(C.advance(C.initial(0), 100 * C.HOUR, true).food, 100)
  const capped = C.advance({ ...s, happiness: 60 }, 100 * C.HOUR, true)
  assert.equal(capped.happiness, 36)
  assert.equal(C.advance(elapsed, 200 * C.HOUR, true).happiness, -1)
})

test("moving the clock back does not count the same neglect twice", () => {
  const s = { ...C.initial(0), food: 40, happiness: 1 }
  const elapsed = C.advance(s, C.HOUR, true)
  const rolledBack = C.advance(elapsed, 0, true)
  const restored = C.advance(rolledBack, C.HOUR, true)
  assert.equal(restored.happiness, 0)
  assert.equal(restored.away, false)
})

test("v1, v2 and v3 care migrate to v4 preserving metadata", () => {
  const v1 = {
    version: 1, name: "Mochi", food: 80, water: 70, happiness: 60,
    away: false, motion: true, at: 5000, lastFood: 4000, lastWater: 4000
  }
  assert.equal(C.valid(v1), true)
  const v3 = C.migrate(v1, 10000)
  assert.equal(v3.version, 4)
  assert.deepEqual(plain(v3.moments), {})
  assert.equal(v3.name, "Mochi")
  assert.equal(v3.adoptedAt, 5000)
  assert.equal(v3.petCount, 0)
  assert.equal(C.daysTogether(v3, 5000 + 3 * C.DAY), 4)
  assert.equal("water" in v3, false)
  const v2 = { ...v1, version: 2, adoptedAt: 123, petCount: 7, treatsGiven: 3, lastTreatAt: 2000 }
  const migrated = C.migrate(v2, 10000)
  assert.equal(migrated.petCount, 7)
  assert.equal(migrated.treatsGiven, 3)
  assert.equal(migrated.lastTreatAt, 2000)
  assert.equal(migrated.food, 80)
  assert.equal(migrated.happiness, 60)

  const treated = C.giveTreat(v3, 12000)
  assert.equal(treated.food, 80)
  assert.equal(treated.lastFood, 4000)
  assert.equal(treated.happiness, 65)
  assert.equal(treated.treatsGiven, 1)
  // Cannot spam treats to 100 at once!
  const spammedTreat = C.giveTreat(treated, 15000)
  assert.equal(spammedTreat.happiness, 65)
  assert.equal(spammedTreat.treatsGiven, 1)

  const petted = C.reward(treated, 10, true, 20000)
  assert.equal(petted.petCount, 1)
  assert.equal(petted.happiness, 67)
  // Cannot spam pet happiness within 60s cooldown!
  const spammedPet = C.reward(petted, 10, true, 25000)
  assert.equal(spammedPet.happiness, 67)
  assert.equal(C.bondLevel(petted, 5000 + 10 * C.DAY), "bestie")
})

test("v1 invalid optional counters are cleaned before writing a v4 save", () => {
  const v1 = {
    ...C.initial(0), version: 1, water: 100, lastWater: 0,
    petCount: -1, treatsGiven: -1
  }
  assert.equal(C.valid(v1), true)
  const migrated = JSON.parse(JSON.stringify(C.migrate(v1, 0)))
  assert.equal(migrated.petCount, 0)
  assert.equal(migrated.treatsGiven, 0)
  assert.equal(C.valid(migrated), true)
})

test("mood reflects hunger, away, and happiness accurately", () => {
  const s = C.initial(0)
  assert.equal(C.mood(s), "cozy")
  assert.equal(C.mood({ ...s, food: 35 }), "hungry")
  assert.equal(C.mood({ ...s, food: 30 }), "hungry")
  assert.equal(C.mood({ ...s, away: true }), "away")
})

test("disturbing sleep lowers happiness without bonding or causing departure", () => {
  const s = C.initial(0)
  const upset = C.disturbSleep(s)
  assert.equal(upset.happiness, s.happiness - 2)
  assert.equal(upset.petCount, s.petCount)
  assert.equal(upset.lastPetAt, s.lastPetAt)
  const low = C.disturbSleep({ ...s, happiness: 1 })
  assert.equal(low.happiness, 0)
  assert.equal(C.advance(low, 0, true).away, false)
  assert.equal(C.disturbSleep(low), low)
  const away = { ...s, away: true }
  assert.equal(C.disturbSleep(away), away)
})

test("visit cadence and happiness rewards are bounded", () => {
  const s = C.initial(1000)
  assert.equal(C.due(s, 1000 + C.VISIT_INTERVAL - 1), "")
  assert.equal(C.due(s, 1000 + C.VISIT_INTERVAL), "food")
  s.food = 50
  assert.equal(C.due(s, 1000 + C.VISIT_INTERVAL), "")
  s.happiness = 99
  assert.equal(C.reward(s, 3, true, 5000).happiness, 100)
  s.away = true
  assert.equal(C.reward(s, 3, true, 5000), s)
})

test("names trim, reject controls and stay data even if markup-shaped", () => {
  const s = C.initial(0)
  assert.equal(C.cleanName("  Miso  "), "Miso")
  assert.equal(C.cleanName("bad\nname"), "")
  assert.equal(C.cleanName("a".repeat(25)), "")
  assert.equal(C.rename(s, "   "), s)
  assert.equal(C.rename(s, " <b>Miso</b> ").name, "<b>Miso</b>")
  assert.equal(C.valid(C.rename(s, " Miso ")), true)
  assert.equal(C.valid({ ...s, name: "" }), false)
})

test("the moment album records a first date and a count, and survives migration", () => {
  const s = C.initial(1000)
  assert.equal(C.valid(s), true)
  const once = C.recordMoment(s, "butterflyNose", 5000)
  const twice = C.recordMoment(once, "butterflyNose", 9000)
  assert.deepEqual(plain(twice.moments.butterflyNose), { first: 5000, count: 2 })
  assert.deepEqual(plain(s.moments), {}, "recording never mutates the old state")
  assert.equal(C.recordMoment(s, "notAMoment", 5000), s, "unknown moments are ignored")
  // A v3 save from 1.1.0 upgrades with an empty album; a v4 save keeps its album.
  const v3 = { ...C.initial(0), version: 3 }
  delete v3.moments
  assert.equal(C.valid(v3), true)
  assert.deepEqual(plain(C.migrate(v3, 0).moments), {})
  const saved = JSON.parse(JSON.stringify(twice))
  assert.deepEqual(plain(C.migrate(saved, 0).moments), { butterflyNose: { first: 5000, count: 2 } })
  // Junk in the file is dropped rather than trusted.
  const junk = { ...saved, moments: { butterflyNose: { first: -1, count: 2 }, zoomies: { first: 7, count: 0 }, hacker: { first: 7, count: 1 }, movie: { first: 7, count: 2.6 } } }
  assert.deepEqual(plain(C.migrate(junk, 0).moments), { movie: { first: 7, count: 2 } })
  assert.equal(C.valid({ ...saved, moments: [] }), false)
  assert.equal(C.MOMENT_KEYS.length, 40)
  assert.equal(new Set(C.MOMENT_KEYS).size, 40, "no moment is listed twice")
  assert.deepEqual(plain(C.MOMENT_GROUPS.map(g => g[0])), ["play", "cozy", "food", "withYou", "work", "day"])
})
