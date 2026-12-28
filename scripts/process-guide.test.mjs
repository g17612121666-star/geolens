import test from "node:test";
import assert from "node:assert/strict";
import { eruptionMode, recipes, STYLE } from "../src/lib/eruption-model.ts";
import { waveExperiment } from "../src/lib/seismic-science.ts";
import { wellHead } from "../src/lib/hydrology-science.ts";

test("four volcano presets match the diagram and the vent", () => {
  assert.deepEqual(
    recipes.map(([v, g]) => eruptionMode(v, g).style),
    Object.values(STYLE),
  );
  assert.equal(eruptionMode(0.15, 0.6).style, STYLE.fountain);
  assert.equal(eruptionMode(0.8, 0.6).style, STYLE.explosive);
});

test("arrival controls put each wave front at the station", () => {
  for (const depth of [5, 20, 40]) {
    const { pArrival, sArrival } = waveExperiment(0, depth);
    assert.ok(pArrival < sArrival && sArrival <= 30);
    for (const [time, key] of [
      [pArrival, "pSurfaceRadius"],
      [sArrival, "sSurfaceRadius"],
    ]) {
      assert.ok(Math.abs(waveExperiment(time, depth)[key] - 50) < 1e-9);
    }
  }
});

test("groundwater observation buttons give consistent drawdown with and without pumping", () => {
  const radii = [1, 10, 50, 100];
  for (const confined of [true, false]) {
    const drops = radii.map((r) => 31 - wellHead(r, 0.5, 31, confined));
    assert.ok(radii.every((r) => wellHead(r, 0, 31, confined) === 31));
    assert.ok(drops.every((d, i) => d > 0 && (!i || drops[i - 1] > d)));
    if (!confined)
      assert.deepEqual(
        drops.map((d) => d.toFixed(2)),
        ["1.30", "0.81", "0.48", "0.33"],
      );
  }
});
