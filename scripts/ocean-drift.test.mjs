import test from "node:test";
import assert from "node:assert/strict";
import { SUBTROPICAL_GYRES } from "../src/lib/ocean-circulation-science.ts";
import { reach, circuit } from "../src/labs/ocean-currents/drift.ts";
for (const g of SUBTROPICAL_GYRES) {
  test(g.name + " has continuous drift, increasing arrival times and a closed route", () => {
    const { samples, locate, clock } = circuit(g);
    const { point, west, east, north, south } = reach(g);
    const first = samples[0],
      last = samples.at(-1);
    assert.ok(Math.hypot(first.lon - last.lon, first.lat - last.lat) < 1e-8);
    assert.equal(locate(clock), 0);
    for (const [i, p] of samples.entries()) {
      assert.ok(p.lon > west && p.lon < east && p.lat > south && p.lat < north);
      if (i === 0) continue;
      const a = samples[i - 1];
      assert.ok(p.time > a.time);
      assert.ok(Math.abs(locate((a.time + p.time) / 2) - i + 0.5) < 1e-7);
      assert.ok(point(a.lat, a.lon).distanceTo(point(p.lat, p.lon)) < 0.16);
    }
    const warm = samples.filter((p) => p.heat > 0.85),
      cold = samples.filter((p) => p.heat < -0.85);
    assert.ok(Math.max(...warm.map((p) => p.speed)) > 2 * Math.max(...cold.map((p) => p.speed)));
  });
}
