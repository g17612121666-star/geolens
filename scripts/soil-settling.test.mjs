import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { fromPlate, toPlate, sediment, checkpoints } from "../src/labs/soil-texture/settling.ts";
test("USDA plate round-trips every integer mixture and rejects the margins", () => {
  for (let sand = 0; sand <= 100; sand++)
    for (let clay = 0; clay <= 100 - sand; clay++) {
      const sample = fromPlate(...toPlate(sand, clay));
      assert.ok(
        sample && sample.sand === sand && sample.clay === clay && sample.silt === 100 - sand - clay,
      );
    }
  for (const p of [
    [0, 1],
    [1, 1],
    [0.5, 0],
  ])
    assert.equal(fromPlate(...p), null);
});
test("settling conserves each fraction and stops in size order", () => {
  for (const [sand, clay] of [
    [0, 0],
    [0, 100],
    [100, 0],
    [40, 20],
    [85, 5],
    [20, 60],
  ]) {
    let prev = [0, 0, 0];
    for (let i = 0; i <= 100; i++) {
      const layers = sediment(sand, clay, i / 100);
      assert.equal(
        layers.reduce((s, l) => s + l.fraction, 0),
        100,
      );
      layers.forEach(({ fraction, deposit, suspended }, k) => {
        assert.ok(
          deposit >= prev[k] && suspended >= 0 && Math.abs(deposit + suspended - fraction) < 1e-8,
        );
        if (i / 100 >= checkpoints[k + 1]) assert.equal(suspended, 0);
        if (i / 100 <= checkpoints[k]) assert.equal(deposit, 0);
        prev[k] = deposit;
      });
    }
  }
});
test("NVIDIA jar has two self-contained meshes with metric bounds and attribution", () => {
  const b = readFileSync("public/models/scientific/soil-jar.glb");
  assert.ok(b.length < 180000);
  const g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  assert.match(g.asset.copyright, /NVIDIA.*CC BY 4.0/);
  assert.deepEqual(g.nodes.map((n) => n.name).sort(), ["Glass", "Lid"]);
  assert.ok(g.buffers.every((b) => !b.uri));
  const height = Math.max(...g.accessors.filter((a) => a.type === "VEC3").map((a) => a.max[1]));
  assert.ok(Math.abs(height - 0.18683) < 0.0001);
});
