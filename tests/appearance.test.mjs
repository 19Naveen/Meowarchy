import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../src/core/Appearance.js", import.meta.url), "utf8").replace(/^\.pragma library\s*/, "")
const context = { module: { exports: {} } }
vm.runInNewContext(source, context)
const A = context.module.exports

test("hex colors normalize to lowercase six-digit form", () => {
  assert.equal(A.normalizeHex("#E07A5F"), "#e07a5f")
  assert.equal(A.normalizeHex("e07a5f"), "#e07a5f")
  assert.equal(A.normalizeHex("  #F4D35E  "), "#f4d35e")
  assert.equal(A.normalizeHex("#000000"), "#000000")
})

test("invalid colors are rejected instead of reaching the renderer", () => {
  for (const value of ["", " ", "#", "#fff", "fff", "red", "#12345g", "#1234567", null, undefined])
    assert.equal(A.normalizeHex(value), "")
})

test("detail ink flips so eyes stay readable on any coat", () => {
  assert.equal(A.contrastInk("#ffffff"), "#101010")
  assert.equal(A.contrastInk("#f5f5f5"), "#101010")
  assert.equal(A.contrastInk("#000000"), "#f7f7f7")
  assert.equal(A.contrastInk("#2b2b2b"), "#f7f7f7")
  assert.equal(A.contrastInk("#e07a5f"), "#101010")
  assert.equal(A.contrastInk("not a color"), "#f7f7f7")
})

test("theme colours convert to hex for the splash ink", () => {
  assert.equal(A.hexFromRgb(1, 1, 1), "#ffffff")
  assert.equal(A.hexFromRgb(0, 0, 0), "#000000")
  assert.equal(A.hexFromRgb(0.478, 0.635, 0.969), "#7aa2f7")
  assert.equal(A.hexFromRgb(2, -1, NaN), "#ff0000", "out-of-range channels are clamped")
  assert.equal(A.contrastInk(A.hexFromRgb(0.98, 0.9, 0.4)), "#101010")
})
