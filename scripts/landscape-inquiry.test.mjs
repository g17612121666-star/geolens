import test from "node:test";
import assert from "node:assert/strict";
import { bend } from "../src/labs/rivers/bend.ts";
import {
  relief,
  sequenceTop,
  foldLevel,
  foldBase,
  shortening,
} from "../src/labs/folds-faults/geometry.ts";
import { shelter, drift, fenceX } from "../src/labs/aeolian/shelter.ts";

test("cutoff keeps the lake wet but routes flow past both sealed ends", () => {
  for (const q of [0.2, 0.7, 1.6]) {
    for (const stage of [0, 1, 2]) {
      const { height, stream } = bend(stage, q);
      assert.ok(height(0, -1.4) < 0);
      assert.equal(height(0, 0.97) < 0, stage === 2);
      assert.ok(height(0, -0.6) > 0);
      assert.ok(height(2.32, -0.86) > height(0, -0.6));
      assert.equal(stream.getPointAt(0.5).z > 0, stage === 2);
      if (stage === 2)
        for (let x = -2.95; x < 3; x += 0.04) assert.ok(height(x, 0.76) > 0 || Math.abs(x) > 1);
    }
  }
});
test("successive erosion only removes material, inverting relief while keeping relative ages", () => {
  for (const a of [0.1, 0.5, 0.9, 1])
    for (const sign of [-1, 1]) {
      const edge = 2 * shortening(a);
      for (let i = -26; i <= 26; i++) {
        const x = i * 0.1 * shortening(a);
        const [initial, flat, last] = [0, 1, 2].map((s) => relief(x, a, sign, s));
        assert.equal(initial, sequenceTop(x, a, sign));
        assert.ok(initial >= flat && flat >= last && last > foldBase(a));
        assert.ok(last > -0.56);
      }
      const y = (x) => relief(x, a, sign, 2);
      assert.ok(sign * (y(edge) - y(0)) > 0);
      assert.ok(sign * (foldLevel(edge, y(edge), a, sign) - foldLevel(0, y(0), a, sign)) > 0);
    }
});
test("sand bypasses fence ends, with a local drift and a broader planted shelter", () => {
  const x = fenceX + 0.2;
  assert.equal(shelter(0, x, 0), 0);
  assert.equal(shelter(1, x, 1.6), 0);
  assert.equal(shelter(1, fenceX - 0.1, 0), 0);
  assert.ok(shelter(1, x, 0) > 0);
  assert.ok(drift(1, x, 0) > drift(1, x, 1.6));
  assert.ok(shelter(2, x + 1, 0) > shelter(1, x + 1, 0));
});

import { controlShown, timeLabel } from "../src/lib/labs/trials.ts";
test("map exercises hide unrelated controls and restore them on exit", () => {
  const globe = { slug: "three-cell", controls: { time: "year" } };
  const climate = { slug: "climate-types", controls: { time: "none" } };
  assert.equal(timeLabel(globe, { transect: 0 }, 0), null);
  assert.equal(timeLabel(globe, { transect: -1 }, 0), "Year");
  assert.equal(controlShown(globe, { transect: 1 }, {}), false);
  assert.equal(controlShown(climate, { climateRound: 0 }, {}), false);
  assert.equal(controlShown(climate, {}, {}), true);
});

test("the sand drift tapers toward both ends and extends farther downwind", () => {
  const crest = fenceX + 0.15;
  assert.ok(drift(1, crest + 0.2, 0) > drift(1, crest - 0.2, 0));
  for (const side of [-1, 1]) {
    assert.ok(drift(1, crest, 1.4 * side) < drift(1, crest, 0));
    assert.equal(drift(1, crest, 1.6 * side), 0);
  }
  assert.equal(drift(0, crest, 0), 0);
  assert.equal(drift(2, crest, 0), 0);
});

test("the old channel trace follows the water after cutoff at each discharge", () => {
  for (const q of [0.2, 0.7, 1.6]) {
    const { height, loop } = bend(2, q);
    for (const p of loop.getSpacedPoints(96)) assert.ok(height(p.x, p.z) < 0);
  }
});
