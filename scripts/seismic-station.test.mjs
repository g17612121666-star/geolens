import test from "node:test";
import assert from "node:assert/strict";
import { record, sample } from "../src/labs/earthquakes/valley.ts";
import { waveExperiment } from "../src/lib/seismic-science.ts";
test("all nine station settings match wavefront intersections and fit in playback", () => {
  for (const depth of [5, 20, 40])
    for (const station of [20, 35, 50]) {
      const times = record(depth, station);
      assert.ok(times[0] < times[1] && times[1] < times[2] && times[2] < 30);
      for (const [i, t] of times.entries()) {
        const w = waveExperiment(t, depth, station);
        assert.ok(
          Math.abs([w.pSurfaceRadius, w.sSurfaceRadius, w.surfaceRadius][i] - station) < 1e-7,
        );
      }
      assert.equal(sample(times[0] - 0.02, times), 0);
      assert.ok(sample(times[0] + 0.04, times) > 0);
    }
});
