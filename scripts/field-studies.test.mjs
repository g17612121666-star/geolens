import test from "node:test";
import assert from "node:assert/strict";
import { plotWater } from "../src/labs/soil-erosion/water.ts";
import { soilExport } from "../src/lib/soil-erosion-science.ts";
import { parseSketch, limit, canJoin } from "../src/labs/ocean-currents/sketch.ts";

test("Paired plots share rain and conserve water independently of sediment", () => {
  for (const t of [0, 10, 30, 60]) {
    const bare = plotWater(t, false),
      grass = plotWater(t, true);
    assert.equal(grass.rain, bare.rain);
    for (const w of [bare, grass]) assert.equal(w.infiltration + w.runoff, w.rain);
    assert.equal(bare.runoff, 3 * grass.runoff);
    if (t > 0) assert.ok(soilExport(t, true).exported < soilExport(t, false).exported);
  }
  assert.equal(plotWater(30, true).runoff, 600);
});
test("Gyre sketches preserve named arrows and skip corrupt, coincident or antipodal endpoints", () => {
  const start = [1, 0, 0],
    end = [0, 1, 0],
    line = { start, end, name: "Stream" };
  assert.equal(canJoin(start, end), true);
  assert.deepEqual(
    parseSketch(
      JSON.stringify([
        null,
        { ...line, end: start },
        { ...line, end: [-1, 0, 0] },
        line,
        { ...line, end: [0, 4, 0] },
      ]),
    ),
    [line],
  );
  const arrows = ["warm", "cool"].map((temperature) => ({ ...line, temperature }));
  assert.deepEqual(
    parseSketch(JSON.stringify([...arrows, { ...line, temperature: "unknown" }])),
    arrows,
  );
  assert.deepEqual(parseSketch("not JSON"), []);
  assert.equal(parseSketch(JSON.stringify(Array(100).fill(line))).length, limit);
});
