import test from "node:test";
import assert from "node:assert/strict";
import {
  FRONT,
  plateDepth,
  reliefKm,
  waterline,
  subductionPath,
  reading,
} from "../src/labs/wilson-cycle/transect.ts";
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
test("both water edges meet the terrain for all 97 rows in each wet stage", () => {
  for (let stage = 0; stage < 5; stage++) {
    const level = stage === 0 ? -0.15 : 0;
    for (let j = 0; j <= 96; j++) {
      const z = FRONT * ((2 * j) / 96 - 1);
      for (const side of [-1, 1]) {
        const x = waterline(stage, z, side);
        assert.ok(x * side > 0);
        assert.ok(
          Math.abs(reliefKm(stage, x, z) - level) < 0.002,
          `stage ${stage}, x ${x}, z ${z}`,
        );
      }
    }
  }
});
test("flow tracks enter the slab within the cut face at both scales", () => {
  for (const stage of [3, 4])
    for (const scale of [1, 2]) {
      const path = subductionPath(stage, scale, -1.43);
      assert.ok(path.length > 80);
      for (const [x, y, z] of path) {
        const top =
          x < GAPS[stage] ? elevationKm(stage, x) * KM * scale : plateDepth(stage, x, scale);
        assert.ok(Math.abs(top - y - 0.07) < 1e-8);
        assert.ok(y > -1.43 && z > FRONT);
      }
    }
});
