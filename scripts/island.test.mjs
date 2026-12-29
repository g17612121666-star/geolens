import test from "node:test";
import assert from "node:assert/strict";
import { island, channel, outlets } from "../src/labs/volcanoes/island.ts";
test("the three breached lava channels descend to the shore", () => {
  for (const v of [0, 0.15, 0.25, 0.45, 0.8, 1]) {
    const { ground, e } = island(v, false);
    for (const bearing of outlets) {
      let previous = Infinity;
      for (let i = 0; i <= 212; i++) {
        const r = e.craterRadius + i / 100,
          a = channel(r, bearing),
          h = ground(r * Math.sin(a), r * Math.cos(a));
        assert.ok(h <= previous + 0.00001, JSON.stringify({ v, bearing, r, h, previous }));
        previous = h;
      }
      assert.ok(previous < 0);
    }
  }
});
test("fissure flows follow three descending spillways", () => {
  const { ground } = island(0.25, true);
  for (const x of [-0.67, 0, 0.67]) {
    let previous = Infinity;
    for (let i = 0; i < 220; i++) {
      const d = i * 0.01,
        y = ground(x + 0.09 * Math.sin(d * 4), -d);
      assert.ok(y <= previous + 0.00001);
      previous = y;
    }
  }
});
test("island perimeter is submerged in both eruption settings", () => {
  for (const f of [true, false]) {
    const { ground } = island(0.25, f);
    for (let i = 0; i < 400; i++) assert.ok(ground(3.19 * Math.sin(i), 3.19 * Math.cos(i)) < 0);
  }
});
