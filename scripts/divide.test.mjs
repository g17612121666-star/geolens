import test from "node:test";
import assert from "node:assert/strict";
import { ground, center, thalweg, head, storage } from "../src/labs/water-cycle/divide.ts";
test("drawdown conserves water and matches the inundated shoreline at every slider stop", () => {
  for (let i = 0; i <= 20; i++) {
    const { used, left, level, radius } = storage(i / 20);
    assert.equal(left + used, 10000);
    assert.ok(Math.abs(radius ** 4 - left / 10000) < 1e-9);
    for (let j = 0; j < 60; j++) {
      const x = -0.53 + 0.64 * radius * Math.cos(j),
        z = -1.03 + 0.47 * radius * Math.sin(j);
      assert.ok(Math.abs(ground(x, z) - level) < 1e-8);
    }
  }
});
test("the river descends to the sea without passing through a ridge", () => {
  let h = 5;
  for (let i = 0; i <= 460; i++) {
    const x = -3.25 + 0.01 * i;
    const bed = ground(x, center(x));
    assert.ok(bed <= h + 0.00001 && bed <= thalweg(x) + 0.001);
    h = bed;
  }
  assert.ok(h < 0);
});
test("rain raises the inland water table while retaining a gradient toward the sea", () => {
  for (let i = 0; i < 295; i++) {
    const x = -1.58 + i * 0.01;
    assert.ok(head(x, 1) > head(x, 0));
    assert.ok(head(x, 0.5) > head(x + 0.01, 0.5));
  }
});
