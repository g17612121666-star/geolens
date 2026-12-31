import test from "node:test";
import assert from "node:assert/strict";
import { streams } from "../src/labs/energy-budget/budget.ts";
test("rendered beams conserve energy at surface, air and top of atmosphere", () => {
  for (const on of [false, true])
    for (let n = 2; n <= 18; n++) {
      const [sun, ref, abs, up, win, air, back] = streams(n / 20, on).map((r) => r.value);
      assert.ok(Math.abs(sun - ref - abs) < 1e-9);
      assert.ok(Math.abs(up - abs - back) < 1e-9);
      assert.ok(Math.abs(up - win - air - back) < 1e-9);
      assert.ok(Math.abs(sun - ref - win - air) < 1e-9);
      assert.equal(air, back);
      assert.equal(air > 0, on);
    }
});
