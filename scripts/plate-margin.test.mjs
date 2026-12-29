import test from "node:test";
import assert from "node:assert/strict";
import { margin, hinge, slab, axis, faultOffset } from "../src/labs/plate-boundaries/margin.ts";
test("the axial trough stays above the abyssal plain on both ridge segments", () => {
  for (let i = 0; i < 61; i++) {
    const z = i / 20 - 1.5;
    for (const side of [-1, 1]) assert.ok(margin(0, axis(z), z) > margin(0, 2.5 * side, z));
  }
});
test("trench joins the downgoing slab beneath the arc", () => {
  for (let i = 0; i < 31; i++) {
    const z = i / 10 - 1.5;
    assert.equal(margin(1, hinge, z), slab(hinge));
    assert.ok(margin(1, hinge, z) < margin(1, -2, z));
    assert.ok(margin(1, 1.12, z) > 0);
  }
  for (let x = hinge; x < 1.5; x += 0.02) assert.ok(slab(x) > slab(x + 0.02));
});
test("stream cuts match at mid-slip with equal and opposite transport", () => {
  for (let i = 0; i <= 10; i++) assert.equal(faultOffset(1, i / 10) + faultOffset(-1, i / 10), 0);
  assert.equal(faultOffset(1, 0.5), 0);
  assert.ok(margin(2, 0, 0) < margin(2, 0, 0.22));
});
