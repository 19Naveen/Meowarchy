// The shared cat model for every generated page (gallery, homepage, weather). Browser-safe: each page
// embeds it with `${model}`, so keep it free of imports. It mirrors the layer table in
// src/components/CatIcon.qml and the frame timing in src/PetWidget.qml: update it when those change.

// Pure: clips with per-frame pose, index and lane position, plus the CatIcon layer table.
export function model(Frames, Pet) {
  const TICK = 120, LASER_TICK = 65, LANE = 150
  const CAT_W = 16 * Frames.VIEWBOX_WIDTH / Frames.VIEWBOX_HEIGHT, TRAVEL = LANE - CAT_W
  const RAT_W = 16 * 0.9
  const sections = [
    ["Routine", [
      ["rest", 24, "Default idle. She holds still between activities."],
      ["walk", 80, "Strolls along the bar."],
      ["boxSit", 140, "Hops in, ducks out of sight, peeks out with ears and eyes, pops up happy."],
      ["knead", 44, "Making biscuits, with a heart."],
      ["groom", 36, "Paw wash, usually after a meal."],
      ["glance", 18, "Looks toward the side you switched workspace to."],
      ["scamper", 6, "Switching workspace while she rests: a quick dash toward the new side, then the glance."],
      ["themeShake", 24, "You switched Omarchy theme: splashed in the new accent colour, she shakes the paint off, then sparkles."],
      ["yawn", 24, "End of a daytime nap: yawns, then naps again or wakes."]]],
    ["Sleep", [
      ["sleep", 160, "Night (22:00–06:00) and naps. A new frame every 2.4 s; every so often she dreams of fish or yarn."],
      ["tuck", 27, "Curling up when night starts."],
      ["wake", 30, "Morning stretch after the night."],
      ["napTwitch", 1, "Hover over her while she sleeps: one ear twitches."],
      ["sleepPet", 30, "Clicked while asleep: startled, loses 2 happiness, back to sleep."],
      ["sleepMeow", 24, "A sleepy meow."]]],
    ["Play", [
      ["play", 27, "Stalk, pounce, land."],
      ["yarn", 44, "Batting a ball of yarn."],
      ["butterfly", 40, "Swats at a butterfly; it lands on her nose (cross-eyed), then flutters away."],
      ["zoomies", 32, "A sudden sprint across the bar."]]],
    ["Petting and greetings", [
      ["pet", 24, "Left-click while she's awake."],
      ["playPet", 25, "Left-click while she plays: bow, wiggle, pounce."],
      ["meow", 24, "A quiet visual meow."],
      ["idleBlink", 8, "You're back after a minute or more away."],
      ["returnWake", 30, "You're back after five minutes or more: she stretches…"],
      ["returnWalk", 35, "…then walks over to greet you."]]],
    ["Work and media", [
      ["coding", 100, "Editor, IDE, terminal or AI coding app focused (VS Code, Vim, Cursor, Antigravity…)."],
      ["writing", 100, "Office suite, notes, writing or design app focused (LibreOffice, Obsidian, Figma…)."],
      ["reading", 100, "Browser, PDF or e-book reader focused."],
      ["gaming", 100, "Steam, Lutris, gamescope or a game focused."],
      ["chat", 50, "Discord, Slack, Telegram or mail focused."],
      ["movie", 48, "A focused video player or browser is playing video."],
      ["music", 84, "Anything else is playing. A new frame every 840 ms."],
      ["mediaOff", 12, "The last player stopped: headphones off."]]],
    ["Food and care", [
      ["careTripFood", 40, "A meal is due: she walks to the bowl."],
      ["careEat", 84, "Sniffs, eats one serving with kibble flying (about 10 s), licks her lips, then a happy heart."],
      ["treat", 40, "Treat from the right-click card: three bites until the fish is gone, a lick and a happy heart."],
      ["refillAlert", 8, "You refilled the bowl."],
      ["sniffBowl", 12, "She sniffs the refilled bowl."],
      ["hungryMeow", 12, "Bowl at 40% or less: one quiet meow toward it."],
      ["careLeave", 30, "Neglected for too long: she leaves…"],
      ["careReturn", 30, "…and comes back when you refill the bowl."]]],
    ["Battery", [
      ["ratChase", 36, "Battery falls to 20% while discharging: she chases a rat."],
      ["recover", 24, "Plugged in after the low-battery scare."]]],
    ["Laser pointer (65 ms ticks)", [
      ["laserStalk", 24, "Pointer close by: creeping."],
      ["laserChase", 24, "Pointer far away: running."],
      ["laserPounce", 12, "Pointer held still: pounce."],
      ["laserSwat", 24, "Pointer in reach: swatting."],
      ["laserCatch", 18, "Got it. If the dot then moves away or behind her, she lifts her paw to look underneath: where did it go?"],
      ["laserMiss", 12, "Missed, with a skid."],
      ["laserLost", 3, "The pointer left the lane."]]],
    ["Screenshots and privacy", [
      ["cameraShy", 20, "Screenshot helper: camera flash, both paws over her eyes, then she peeks with one eye."],
      ["privacy", 1, "Privacy toggle: sits with both paws over her eyes until you turn it off."]]]
  ]

  // PetWidget.displayPose and the CatIcon frameIndex binding.
  function frameOf(action, t) {
    if (action === "laserLost") return ["laserLost", t * 4]
    if (action === "laserChase") return [action, t]
    if (action.startsWith("laser")) return [action, Math.floor(t / 2)]
    if (action === "cameraShy") return [action, t < 10 ? 0 : 1]
    if (action === "laserCatch") return [action, t < 9 ? 0 : 1]
    if (action === "privacy") return [action, 0]
    if (action === "napTwitch") return [action, 1]
    const pose = action === "treat" ? "eat"
      : action === "careTripFood" ? "walk"
      : action === "play" ? Pet.playStage(t)
      : action === "playPet" ? Pet.playPetStage(t) : action
    const index = ["walk", "returnWalk", "careTripFood", "careLeave", "careReturn"].includes(action) ? Pet.walkFrame(t)
      : action === "ratChase" || action === "zoomies" || action === "scamper" || action === "themeShake" ? t
      : action === "rest" ? 0
      : action === "music" ? Math.floor(t / 7) % 12
      : Math.floor(t / (action === "sleep" ? 20 : action === "boxSit" ? 18 : action === "coding" || action === "writing" ? 4
        : action === "careEat" || action === "treat" ? 3 : 2))
    return [pose, index]
  }

  // PetWidget.step lane speeds, in bar pixels per tick.
  function speedAt(action, t) {
    if (action === "walk" || action === "returnWalk") return 0.34
    if (action === "zoomies") return 2.8
    if (action === "scamper") return 1.6
    if (action === "ratChase") return 2.1
    if (action === "yarn") return t % 8 === 3 || t % 8 === 4 ? 0.65 : 0
    if (action === "butterfly") return t < 16 && (t % 6 === 2 || t % 6 === 3) ? 0.65 : 0
    if (action === "play" && Pet.playStage(t) === "pounce") return [0.8, 1.7, 2.2, 1.7, 0.8][t - 10]
    if (action === "playPet" && Pet.playPetStage(t) === "petPounce") return [0.8, 1.7, 2.2, 1.7, 0.8][t - 15]
    return 0
  }

  function timeline(action, ticks) {
    const laser = action.startsWith("laser")
    const stride = laser || action === "cameraShy" ? 1 : Pet.tickStride(action)
    const ms = action === "laserLost" ? 210 : laser ? LASER_TICK : TICK * stride
    let x = action === "careReturn" ? -CAT_W : action === "careTripFood" ? 8 : TRAVEL * 0.3
    let left = action === "careLeave"
    const frames = []
    for (let t = 0; t < ticks; t += stride) {
      if (action === "careLeave") x = Math.max(-CAT_W, x - 1.4)
      else if (action === "careReturn") x = Math.min(0, x + 1)
      else if (action === "careTripFood") x = Math.min(TRAVEL, x + 0.75)
      else {
        const v = speedAt(action, t)
        x = Math.max(0, Math.min(TRAVEL, x + (left ? -v : v)))
        if (v && (x <= 0 || x >= TRAVEL)) left = !left
      }
      const [pose, index] = frameOf(action, t)
      const rat = action === "ratChase"
        ? { x: Math.max(0, Math.min(LANE - RAT_W, left ? x - CAT_W - 2 : x + CAT_W + 2)), index: Math.floor(t / 2) }
        : null
      frames.push({ pose, index, x, left, rat })
    }
    return { ms, frames }
  }

  const clips = []
  for (const [section, list] of sections)
    for (const [action, ticks, note] of list) clips.push({ section, action, note, ...timeline(action, ticks) })

  // Qt.lighter: scale HSV value, spilling the excess out of saturation.
  function lighter(hex, factor) {
    let [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
    let h = 0, s = max ? d / max : 0, v = max * factor
    if (d) h = (max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6
    if (v > 1) { s = Math.max(0, s - (v - 1)); v = 1 }
    const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), u = v * (1 - (1 - f) * s)
    ;[r, g, b] = [[v, u, p], [q, v, p], [p, v, u], [p, q, v], [u, p, v], [v, p, q]][i % 6]
    return "#" + [r, g, b].map(c => Math.round(c * 255).toString(16).padStart(2, "0")).join("")
  }

  // CatIcon.qml ShapePaths in draw order: [path, fill, stroke, strokeWidth].
  // Mirrors CatIcon's theme-switch splash: the coat blends toward the paint colour and the ink flips to stay readable.
  function mixHex(a, b, t) {
    const ch = (h, k) => parseInt(h.slice(1 + k * 2, 3 + k * 2), 16)
    return "#" + [0, 1, 2].map(k => Math.round(ch(a, k) + (ch(b, k) - ch(a, k)) * t).toString(16).padStart(2, "0")).join("")
  }
  function inkFor(hex) {
    const ch = k => parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16) / 255
    const lin = v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    const l = 0.2126 * lin(ch(0)) + 0.7152 * lin(ch(1)) + 0.0722 * lin(ch(2))
    return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#101010" : "#f7f7f7"
  }
  function layers(pose, i, c, left) {
    const splash = c.splash || "#7aa2f7", amount = Frames.splashAmount(pose, i)
    if (amount > 0) c = Object.assign({}, c, { coat: mixHex(c.coat, splash, amount), detail: amount > 0.5 ? inkFor(splash) : c.detail })
    const is = p => pose === p
    const napping = is("sleep") || is("napTwitch")
    const sleepFrame = is("napTwitch") ? 0 : i
    const curled = napping || (is("sleepPet") && i < 2) || is("sleepMeow") || is("yawn") || (is("tuck") && i >= 8)
    // Paws are coat-coloured with a thin outline (CatIcon.pawStroke), not lighter blobs.
    const paw = c.coat, pawStroke = 0.6
    return [
      [Frames.body(pose, i), c.coat, "", 0, "nonzero"],
      [Frames.face(pose, i), "", c.detail, 0.95],
      curled && [Frames.sleepTail(sleepFrame), lighter(c.coat, 1.14), c.detail, 0.95],
      [Frames.reactionPaw(pose, i), paw, c.detail, pawStroke],
      is("boxSit") && [Frames.boxProp(), "#b68656", c.detail, 0.8],
      is("boxSit") && [Frames.boxDetail(), "", c.detail, 0.6],
      is("boxSit") && [Frames.boxPaws(i), paw, c.detail, pawStroke],
      is("knead") && [Frames.kneadPaws(i), paw, c.detail, pawStroke],
      is("coding") && [Frames.laptopProp(), "#8c9aaf", c.detail, 0.6],
      is("coding") && [Frames.laptopScreen(i), "", "#7df9aa", 0.6],
      is("coding") && [Frames.typingPaws(i), paw, c.detail, pawStroke],
      is("writing") && [Frames.clipboardProp(), "#f4efe1", c.detail, 0.7],
      is("writing") && [Frames.clipboardClip(), "#8c9aaf", c.detail, 0.5],
      is("writing") && [Frames.handwriting(i), "", "#4f6a9a", 0.55],
      is("writing") && [Frames.writingArm(i), "", c.coat, 1.7],
      is("writing") && [Frames.pencilBody(i), "#f4d35e", c.detail, 0.35],
      is("writing") && [Frames.pencilTip(i), "#4a4a55"],
      is("writing") && [Frames.writingPaw(i), paw, c.detail, pawStroke],
      is("movie") && [Frames.popcornTop(i), "#fff4c2", c.detail, 0.6],
      is("movie") && [Frames.popcornKernels(i), "", "#d9a441", 0.45],
      is("movie") && [Frames.popcornBucket(), "#e05252", c.detail, 0.7],
      is("movie") && [Frames.popcornStripes(), "#f7f3ea"],
      (is("music") || (is("mediaOff") && i === 0)) && [Frames.headphones(i), "", "#72b4eb", 1.15],
      is("music") && [Frames.musicNote(i), "", "#f4d35e", 0.95],
      is("chat") && [Frames.chatBubble(i), "#eef0f8", c.detail, 0.65],
      is("chat") && [Frames.chatDots(i), "", c.detail, 1.0],
      is("gaming") && [Frames.gamepadProp(i), "#8e9ad8", c.detail, 0.7],
      is("gaming") && [Frames.gamepadButtons(i), "", "#7df9aa", 0.8],
      is("reading") && [Frames.glasses(i), "", "#607291", 0.75],
      is("reading") && [Frames.bookProp(), "#eee8d5", c.detail, 0.6],
      is("reading") && [Frames.bookLines(), "", "#8c9aaf", 0.4],
      is("eat") && [Frames.fish(i), "#e9a15b", c.detail, 0.5],
      is("eat") && [Frames.fishEye(i), "", c.detail, 0.8],
      is("yarn") && [Frames.yarnBall(i), "#e07a5f"],
      is("yarn") && [Frames.yarnThread(i), "", c.detail, 0.65],
      is("butterfly") && [Frames.butterfly(i), "#7ec8e3"],
      (is("zoomies") || is("laserMiss")) && [Frames.zoomiesDust(i), "", is("laserMiss") ? c.coat : "#a5aebe", 0.9],
      (is("pet") || is("knead")) && [Frames.heart(i), "#ff6b81"],
      is("sleepPet") && i < 8 && ["M 22.5 1.5 L 22.5 3.6 M 22.5 5.4 L 22.5 5.6", "", c.warning, 1.35],
      napping && [Frames.sleepZ(sleepFrame), "", c.coat, 1.35],
      // CatIcon badges: drawn last; "detail" means the cut-out ink colour.
      ...Frames.badge(pose, i, left).map(([d, fill, stroke, w]) =>
        [d, fill === "detail" ? c.detail : fill === "splash" ? splash : fill, stroke === "detail" ? c.detail : stroke === "splash" ? splash : stroke, w])
    ].filter(layer => layer && layer[0])
  }

  return { clips, layers, lighter, rat: Frames.rat, CAT_W, RAT_W, LANE }
}
