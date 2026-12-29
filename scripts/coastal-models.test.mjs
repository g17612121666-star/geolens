import test from "node:test";
import assert from "node:assert/strict";
import {
  longWaveTransect,
  tsunamiStage,
  surfaceOffset,
  shelfSetup,
} from "../src/lib/ocean-wave-science.ts";
import {
  COAST,
  HALF,
  FLOOD_ROWS,
  connectedFlood,
  floorMetres,
  floodLimit,
} from "../src/labs/storm-surge/coast.ts";

const transect = longWaveTransect();
test("uplift is continuous into propagation and both buoys sample the arriving crest", () => {
  for (const point of transect.points) {
    const before = tsunamiStage(point, 0.15, transect.totalTravel);
    const after = tsunamiStage(point, 0.15000001, transect.totalTravel);
    assert.ok(Math.abs(before - after) < 1e-7);
  }
  for (const fraction of [0.26, 0.92]) {
    const p = transect.points[Math.round(fraction * (transect.points.length - 1))];
    const t = 0.15 + (0.85 * p.travel) / (transect.totalTravel + 1200);
    assert.ok(Math.abs(tsunamiStage(p, t, transect.totalTravel) - p.amplitude) < 1e-9);
  }
});

test("troughs clear the seabed throughout the transect and physical heights stay unscaled", () => {
  for (const p of transect.points) {
    for (let i = 0; i <= 100; i++) {
      const h = tsunamiStage(p, i / 100, transect.totalTravel);
      assert.ok(surfaceOffset(h, p.depth, false) > -p.depth / 5000);
      assert.equal(surfaceOffset(h, p.depth, true), h / 100000);
    }
  }
});

test("only the storm preset crosses the dunes, and a deeper shelf prevents overtopping", () => {
  const flooded = (wind, depth, pressure) => {
    const { coastalSetup } = shelfSetup(wind, depth, pressure);
    return Array.from({ length: FLOOD_ROWS + 1 }, (_, i) =>
      floodLimit(coastalSetup, HALF * ((2 * i) / FLOOD_ROWS - 1), depth),
    ).filter((x) => x > COAST + 0.3).length;
  };
  assert.equal(flooded(0, 5, 0), 0);
  assert.ok(flooded(45, 5, 8000) > 0);
  assert.equal(flooded(45, 20, 8000), 0);
});

import { sectionSides } from "../src/labs/shared/section-sides.ts";
import { Float32BufferAttribute } from "three";
test("both grid orders join the offshore and rear faces at one corner and follow changing levels", () => {
  for (const at of [(i, j) => 2 * i + j, (i, j) => 3 * j + i]) {
    const p = new Float32BufferAttribute(new Float32Array(18), 3);
    const sides = sectionSides(2, 1);
    for (const level of [0, 1]) {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++) p.setXYZ(at(i, j), i, level + i + j, j);
      sides.update(p, at, (x, z) => -1 - x - z);
      const pos = sides.geometry.attributes.position;
      [
        [0, 1],
        [0, 0],
        [1, 0],
        [2, 0],
      ].forEach(([x, z], i) => {
        assert.equal(pos.getY(2 * i), -1 - x - z);
        assert.equal(pos.getY(2 * i + 1), level + x + z);
      });
    }
    sides.geometry.dispose();
  }
});

test("the coastal plain fills laterally through dune saddles without flooding isolated hollows", () => {
  const low = connectedFlood(4, 5);
  assert.ok(low.limits.every((p) => p.x < COAST + 0.3));
  const { wet, width, xAt, zAt, limits } = connectedFlood(5.3, 5);
  assert.ok(limits.some((p) => p.x > COAST + 0.3 && floodLimit(5.3, p.z, 5) < COAST + 0.3));
  wet.forEach((value, k) => {
    if (value) assert.ok(floorMetres(xAt(k % width), zAt(Math.floor(k / width)), 5) < 5.3);
  });
});
