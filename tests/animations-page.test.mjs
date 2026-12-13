import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

// docs/animations.html (every pose) and docs/index.html (the homepage) ship with the plugin and are
// published on GitHub Pages. Both are generated; this keeps them in step with the art.
test("the shipped gallery and homepage match the current art", () => {
  const tool = fileURLToPath(new URL("../tools/animation_preview.mjs", import.meta.url))
  const shipped = fileURLToPath(new URL("../docs/animations.html", import.meta.url))
  const dir = mkdtempSync(join(tmpdir(), "meowarchy-gallery-"))
  try {
    const fresh = join(dir, "animations.html")
    execFileSync(process.execPath, [tool, "--release", fresh], { stdio: "ignore" })
    assert.ok(readFileSync(shipped, "utf8") === readFileSync(fresh, "utf8"),
      "docs/animations.html is stale: run node tools/animation_preview.mjs --release")
    const home = fileURLToPath(new URL("../docs/index.html", import.meta.url))
    assert.ok(readFileSync(home, "utf8") === readFileSync(join(dir, "index.html"), "utf8"),
      "docs/index.html is stale: run node tools/animation_preview.mjs --release")
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
