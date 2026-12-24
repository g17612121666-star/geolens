import test from "node:test";
import assert from "node:assert/strict";
import { sampleProfile, pointOn, nearestFraction } from "../src/labs/contours/profile.ts";
import { hillHeight } from "../src/labs/contours/geometry.ts";

test("An oblique transect measures horizontal distance, signed rise and grade", () => {
  const line = [
    [0, 0],
    [3, 4],
  ];
  const height = (x, z) => 2 * x + z;
  const p = sampleProfile(line, height, 100);
  assert.equal(p.distance, 500);
  assert.equal(p.rise, 10);
  assert.equal(p.grade, 2);
  assert.equal(sampleProfile([...line].reverse(), height, 100).grade, -2);
  assert.deepEqual(pointOn(line, 0.5), [1.5, 2]);
  assert.equal(nearestFraction(line, [1.5, 2]), 0.5);
  assert.equal(nearestFraction(line, [6, 8]), 1);
  assert.equal(nearestFraction(line, [-1, -2]), 0);
});
test("The cursor and the profile use the same hill and include interior summits", () => {
  const line = [
    [-3, 0],
    [3, 0],
  ];
  const profile = sampleProfile(line, hillHeight, 100);
  assert.equal(profile.distance, 600);
  assert.ok(profile.high.h > 90 && profile.high.x < 0);
  for (const s of profile.samples) assert.equal(s.h, hillHeight(...pointOn(line, s.fraction)));
  assert.equal(sampleProfile([line[0], line[0]], hillHeight, 100).grade, null);
});
