import test from "node:test";
import assert from "node:assert/strict";
import { shadeAtWall } from "../src/labs/solar-altitude/spacing.ts";
test("Shade reaches halfway up the second wall at 45 degrees with a half-height gap", () => {
  const s = shadeAtWall(45, 20, 10);
  assert.ok(Math.abs(s.shade - 10) < 1e-8);
  assert.ok(Math.abs(s.length - 20) < 1e-8);
  assert.equal(shadeAtWall(45, 20, 21).shade, 0);
});
test("Vertical sunlight and nighttime are different cases", () => {
  assert.deepEqual(shadeAtWall(90, 20, 0), { length: 0, shade: 0 });
  assert.equal(shadeAtWall(-5, 20, 8), null);
  assert.ok(shadeAtWall(10, 20, 10).shade > shadeAtWall(30, 20, 10).shade);
});
