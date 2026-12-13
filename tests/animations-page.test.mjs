import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

// docs/animations.html ships with the plugin so users can see every pose. It is
// generated; this keeps it in step with the art.
test("the shipped animation gallery matches the current art", () => {
  const tool = fileURLToPath(new URL("../tools/animation_preview.mjs", import.meta.url))
  const shipped = fileURLToPath(new URL("../docs/animations.html", import.meta.url))
  const dir = mkdtempSync(join(tmpdir(), "meowarchy-gallery-"))
  try {
    const fresh = join(dir, "animations.html")
    execFileSync(process.execPath, [tool, "--release", fresh], { stdio: "ignore" })
    assert.ok(readFileSync(shipped, "utf8") === readFileSync(fresh, "utf8"),
      "docs/animations.html is stale: run node tools/animation_preview.mjs --release")
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
