import test from "node:test";
import assert from "node:assert/strict";
import { bedAt, faultEdge, exposure } from "../src/labs/folds-faults/quarry.ts";
import {
  faultSlip,
  foldLevel,
  shortening,
  BED,
  sequenceTop,
} from "../src/labs/folds-faults/geometry.ts";
test("a traced horizon keeps its bed number until erosion removes it", () => {
  for (const sign of [-1, 1])
    for (const a of [0, 0.3, 0.8, 1])
      for (let x = -2; x <= 2; x += 0.1) {
        for (let bed = 0; bed < 5; bed++) {
          const y = ((bed + 0.5) * BED - foldLevel(x, 0, a, sign)) / shortening(a);
          assert.equal(bedAt(x, y, a, sign), bed);
        }
        for (const step of [-1, 0, 1, 2])
          assert.ok(exposure(x, 0.35, a, sign, step) <= sequenceTop(x, a, sign) + 1e-8);
      }
});
test("slip vectors stay on the actual quarry cut", () => {
  for (const kind of [2, 3, 4])
    for (const y of [-1.1, 0, 0.65]) {
      const [x, h] = faultSlip(kind, 0.6);
      assert.ok(Math.abs(faultEdge(y, kind === 4) + x - faultEdge(y + h, kind === 4)) < 1e-7);
    }
});
