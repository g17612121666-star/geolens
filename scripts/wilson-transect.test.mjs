import test from "node:test";
import assert from "node:assert/strict";
import { FRONT, plateDepth, reliefKm, reading } from "../src/labs/wilson-cycle/transect.ts";
import { GAPS, KM, elevationKm } from "../src/labs/wilson-cycle/section.ts";
test("each kilometre of the measured face matches the actual profile at all six stages", () => {
  for (let stage = 0; stage < 6; stage++)
    for (let km = 0; km <= 300; km++) {
      const { x, height } = reading(stage, km);
      assert.equal(height, reliefKm(stage, x, FRONT));
      assert.ok(Number.isFinite(height));
    }
});
test("the gold span excludes rift and collision and tracks spreading and closure", () => {
  assert.deepEqual(
    GAPS.map((_, i) => reading(i, 150).width),
    [0, 50, 125, 125, 65, 0],
  );
});
test("the ocean floor continues into the slab without a jump at either relief setting", () => {
  for (const stage of [3, 4])
    for (const f of [1, 2]) {
      const x = GAPS[stage];
      assert.equal(plateDepth(stage, x, f), elevationKm(stage, x) * f * KM);
      for (let i = 0; i < 120; i++)
        assert.ok(plateDepth(stage, x + i / 100, f) > plateDepth(stage, x + (i + 1) / 100, f));
    }
});
