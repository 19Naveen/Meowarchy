.pragma library

var HOUR = 3600000
var DAY = 24 * HOUR
var MAX_OFFLINE = 24 * HOUR
var VISIT_INTERVAL = 30 * 60000
var PET_COOLDOWN = 60000
var TREAT_COOLDOWN = 15 * 60000

// Moments collected in her album, in groups: the first date each was seen and how many times since.
var MOMENT_GROUPS = [
  ["play", ["yarn", "pounce", "zoomies", "butterflyNose", "laserCatch", "laserSkid", "laserMystery", "ratChase"]],
  ["cozy", ["boxPeek", "knead", "groom", "dreamFish", "dreamYarn", "napTwitch", "yawn"]],
  ["food", ["treat", "bowlMeal", "hungryMeow", "sniffBowl"]],
  ["withYou", ["pet", "playPet", "sleepPet", "idleBlink", "returnWake", "meow", "cameraShy", "privacy"]],
  ["work", ["coding", "writing", "reading", "gaming", "chat", "movie", "music"]],
  ["day", ["wake", "tuck", "themeShake", "scamper", "recover", "careReturn"]]
]
var MOMENT_KEYS = MOMENT_GROUPS.reduce(function(all, g) { return all.concat(g[1]) }, [])

function clamp(value, low, high) { return Math.max(low, Math.min(high, value)) }

function initial(now) {
  return {
    version: 4,
    name: "Kitty",
    adoptedAt: now,
    food: 100,
    happiness: 60,
    petCount: 0,
    treatsGiven: 0,
    lastPetAt: 0,
    lastTreatAt: 0,
    away: false,
    motion: true,
    at: now,
    lastFood: now,
    moments: {}
  }
}

// Keep only known moments with a real first date and a positive whole count.
function cleanMoments(m) {
  var out = {}
  if (!m || typeof m !== "object" || Array.isArray(m)) return out
  MOMENT_KEYS.forEach(function(key) {
    var e = m[key]
    if (e && typeof e.first === "number" && isFinite(e.first) && e.first > 0
        && typeof e.count === "number" && isFinite(e.count) && e.count >= 1)
      out[key] = { first: e.first, count: Math.floor(e.count) }
  })
  return out
}

function recordMoment(s, key, now) {
  if (MOMENT_KEYS.indexOf(key) < 0) return s
  var moments = Object.assign({}, s.moments || {})
  var prev = moments[key]
  moments[key] = { first: prev ? prev.first : now, count: (prev ? prev.count : 0) + 1 }
  return Object.assign({}, s, { moments: moments })
}

function cleanName(value) {
  if (typeof value !== "string" || /[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(value)) return ""
  var name = value.trim()
  return name && Array.from(name).length <= 24 ? name : ""
}

function valid(s) {
  if (!s || [1, 2, 3, 4].indexOf(s.version) < 0 || typeof s.away !== "boolean") return false
  if (s.version === 4 && (!s.moments || typeof s.moments !== "object" || Array.isArray(s.moments))) return false
  if (!cleanName(s.name) || cleanName(s.name) !== s.name) return false
  var nums = ["food", "happiness", "at", "lastFood"]
  if (s.version < 3) nums = nums.concat(["water", "lastWater"])
  for (var i = 0; i < nums.length; i++) {
    if (typeof s[nums[i]] !== "number" || !isFinite(s[nums[i]])) return false
  }
  if (s.version >= 2) {
    if (typeof s.adoptedAt !== "number" || !isFinite(s.adoptedAt)) return false
    if (typeof s.petCount !== "number" || !isFinite(s.petCount) || s.petCount < 0) return false
    if (typeof s.treatsGiven !== "number" || !isFinite(s.treatsGiven) || s.treatsGiven < 0) return false
  }
  return s.food >= 0 && s.food <= 100 && (s.version >= 3 || (s.water >= 0 && s.water <= 100))
    && s.happiness >= -1 && s.happiness <= 100
}

function migrate(s, now) {
  if (!valid(s)) return null
  return {
    version: 4,
    name: s.name,
    adoptedAt: typeof s.adoptedAt === "number" && isFinite(s.adoptedAt) ? s.adoptedAt : Math.min(now, s.at),
    food: s.food,
    happiness: s.happiness,
    petCount: typeof s.petCount === "number" && isFinite(s.petCount) && s.petCount >= 0 ? s.petCount : 0,
    treatsGiven: typeof s.treatsGiven === "number" && isFinite(s.treatsGiven) && s.treatsGiven >= 0 ? s.treatsGiven : 0,
    lastPetAt: typeof s.lastPetAt === "number" && isFinite(s.lastPetAt) ? s.lastPetAt : 0,
    lastTreatAt: typeof s.lastTreatAt === "number" && isFinite(s.lastTreatAt) ? s.lastTreatAt : 0,
    away: s.away,
    motion: s.motion !== false,
    at: s.at,
    lastFood: s.lastFood,
    moments: cleanMoments(s.moments)
  }
}

function advance(s, now, enabled) {
  var out = Object.assign({}, s)
  var hours = enabled && s.motion !== false && !s.away && s.food <= 50
    ? clamp(now - s.at, 0, MAX_OFFLINE) / HOUR : 0
  out.happiness = clamp(s.happiness - hours, -1, 100)
  out.away = s.away || out.happiness < 0
  out.at = Math.max(s.at, now)
  out.motion = enabled
  return out
}

function refill(s, kind) {
  if (kind !== "food" || (s.food === 100 && !s.away)) return s
  var out = Object.assign({}, s)
  out.food = 100
  if (out.away) {
    out.away = false
    out.happiness = Math.max(15, out.happiness)
  }
  return out
}

function canTreat(s, now) {
  if (!s || s.away) return false
  var last = s.lastTreatAt || 0
  return last <= 0 || (now >= last && now - last >= TREAT_COOLDOWN)
}

function giveTreat(s, now) {
  if (!canTreat(s, now)) return s
  var out = Object.assign({}, s)
  out.happiness = clamp(s.happiness + 5, -1, 100)
  out.treatsGiven = (s.treatsGiven || 0) + 1
  out.lastTreatAt = now
  return out
}

function consume(s, kind, now) {
  if (kind !== "food" || s.away || !(s.food > 50)) return s
  var out = Object.assign({}, s)
  out.food = Math.max(0, s.food - 20)
  out.lastFood = now
  return out
}

function reward(s, amount, isPet, now) {
  if (s.away) return s
  if (!isPet && clamp(s.happiness + Math.min(2, amount), -1, 100) === s.happiness) return s
  var out = Object.assign({}, s)
  var t = typeof now === "number" && isFinite(now) ? now : Date.now()
  if (isPet) {
    out.petCount = (s.petCount || 0) + 1
    var lastPet = s.lastPetAt || 0
    if (lastPet <= 0 || (t >= lastPet && t - lastPet >= PET_COOLDOWN)) {
      out.happiness = clamp(s.happiness + Math.min(2, amount), -1, 100)
      out.lastPetAt = t
    }
  } else {
    out.happiness = clamp(s.happiness + Math.min(2, amount), -1, 100)
  }
  return out
}

function disturbSleep(s) {
  if (s.away || s.happiness <= 0) return s
  return Object.assign({}, s, { happiness: Math.max(0, s.happiness - 2) })
}

function rename(s, value) {
  var name = cleanName(value)
  if (!name || name === s.name) return s
  var out = Object.assign({}, s)
  out.name = name
  return out
}

function due(s, now) {
  if (s.away) return ""
  if (s.food > 50 && now - s.lastFood >= VISIT_INTERVAL) return "food"
  return ""
}

function daysTogether(s, now) {
  if (!s || typeof s.adoptedAt !== "number" || !isFinite(s.adoptedAt)) return 1
  return Math.max(1, Math.floor(Math.max(0, now - s.adoptedAt) / DAY) + 1)
}

function mood(s) {
  if (!s) return "cozy"
  if (s.away) return "away"
  if (s.food <= 40) return "hungry"
  if (s.happiness >= 85) return "ecstatic"
  if (s.happiness >= 55) return "cozy"
  if (s.happiness >= 25) return "chill"
  return "grumpy"
}

function bondLevel(s, now) {
  var score = (s.petCount || 0) * 2 + (s.treatsGiven || 0) * 4 + daysTogether(s, now) * 3
  if (score >= 80) return "soulmate"
  if (score >= 35) return "bestie"
  if (score >= 12) return "buddy"
  return "newFriend"
}

if (typeof module !== "undefined") module.exports = {
  HOUR: HOUR, DAY: DAY, MAX_OFFLINE: MAX_OFFLINE, VISIT_INTERVAL: VISIT_INTERVAL,
  PET_COOLDOWN: PET_COOLDOWN, TREAT_COOLDOWN: TREAT_COOLDOWN,
  initial: initial, valid: valid, migrate: migrate, advance: advance, refill: refill,
  canTreat: canTreat, giveTreat: giveTreat, consume: consume, reward: reward, disturbSleep: disturbSleep, due: due,
  cleanName: cleanName, rename: rename, daysTogether: daysTogether,
  MOMENT_GROUPS: MOMENT_GROUPS, MOMENT_KEYS: MOMENT_KEYS, cleanMoments: cleanMoments, recordMoment: recordMoment,
  mood: mood, bondLevel: bondLevel
}
