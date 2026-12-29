import test from "node:test";
import assert from "node:assert/strict";
import { grainDepth, basinStops } from "../src/lib/river-observations.ts";
import { settlingDistance } from "../src/lib/fluvial-science.ts";
import { annualRiverRegime } from "../src/lib/river-regime-science.ts";
import {
  tracer as basinRoute,
  reaches,
  terrain,
  channels,
} from "../src/labs/drainage-basin/network.ts";
import { bend } from "../src/labs/rivers/bend.ts";

test("the two drainage tracers meet and then take the same route to the outlet", () => {
  const [head, branch, join, end] = basinStops;
  assert.deepEqual(basinRoute(head, 0), [398, 387, 0.91]);
  assert.ok(basinRoute(branch, 1)[1] > 0);
  for (const side of [0, 1]) {
    assert.deepEqual(basinRoute(join, side), [348, 174, 0.36]);
    assert.deepEqual(basinRoute(end, side).slice(0, 2), [48, 150]);
  }
});
test("grains stop at the bed and agree with transport distance", () => {
  for (let d = 10; d <= 50; d += 5) {
    const travel = settlingDistance(d * 1e-6);
    assert.equal(grainDepth(d, 0), 0);
    assert.ok(Math.abs(grainDepth(d, 1) - Math.min(2, 240 / travel)) < 1e-8);
  }
  assert.ok(grainDepth(30, 1) < 2);
  assert.equal(grainDepth(50, 1), 2);
});
test("after cutoff the tracer bypasses the old loop", () => {
  const stages = [0, 1, 2].map((stage) => bend(stage, 0.7));
  assert.ok(stages[1].stream.getPointAt(0.5).z < 0);
  assert.ok(stages[2].stream.getPointAt(0.5).z > 0);
  assert.ok(stages[2].loop.getPointAt(0.5).z < 0);
});
test("the reservoir shifts discharge without changing alpine snow or melt", () => {
  const [free, dam] = [false, true].map((enabled) => annualRiverRegime(true, enabled).series);
  const peak = (series) => series.reduce((a, b) => (a.flow > b.flow ? a : b));
  assert.ok(peak(dam).day > peak(free).day);
  assert.ok(peak(dam).flow < peak(free).flow);
  assert.ok(dam.every((v, d) => v.snow === free[d].snow && v.melt === free[d].melt));
});

test("Cawston Creek channels descend, join another reach or end at the single outlet", () => {
  const outlet = [48, 150, 0.015];
  let exits = 0;
  for (const [i, { nodes }] of reaches.entries()) {
    const end = nodes.at(-1);
    if (end.every((n, k) => n === outlet[k])) exits++;
    else
      assert.ok(
        reaches.some((r, j) => i !== j && r.nodes.some((p) => p.every((n, k) => n === end[k]))),
      );
    for (const [j, [u, v, h]] of channels[i].points.entries()) {
      if (j) assert.ok(h < channels[i].points[j - 1][2]);
      const bed = terrain(u, v);
      assert.ok(bed.inside || Math.hypot(u - outlet[0], v - outlet[1]) < 0.01);
      assert.ok(bed.height < h);
    }
  }
  assert.equal(exits, 1);
});
