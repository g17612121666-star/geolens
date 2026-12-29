import test from "node:test";
import assert from "node:assert/strict";
import { transect, tracerRadius } from "../src/labs/groundwater/survey.ts";
test("Both flanks recover toward the boundary and confined storage stays saturated", () => {
  for (const sealed of [true, false])
    for (const h of [23, 31, 37])
      for (let q = 0; q <= 800; q += 40) {
        const p = transect(q, h, sealed);
        let prev = Infinity;
        for (const r of [0.2, 1, 10, 50, 100, 125, 500]) {
          assert.equal(p.level(r), p.level(-r));
          assert.ok(p.drop(r) <= prev && p.drop(r) >= 0);
          assert.ok(p.level(r) > 12);
          assert.equal(p.saturated(r), sealed ? 12 : p.level(r));
          prev = p.drop(r);
        }
        assert.equal(prev, 0);
      }
});
test("Pore tracers sweep equal annuli and accelerate inward", () => {
  let delta = 0;
  for (let i = 0; i < 100; i++) {
    const a = tracerRadius(i / 100),
      b = tracerRadius((i + 1) / 100);
    assert.ok(Math.abs(a * a - b * b - (125 ** 2 - 0.04) / 100) < 1e-9);
    assert.ok(a - b > delta);
    delta = a - b;
  }
});
