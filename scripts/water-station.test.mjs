import test from "node:test";
import assert from "node:assert/strict";
import { elevationGrid, waterFootprint } from "../src/labs/contours/water.ts";
test("A level raised across a tilted plane covers exactly half the map at mid-height", () => {
  const grid = elevationGrid((x) => x + 3, 9);
  const { area, volume, shore } = waterFootprint(grid, 3, 100);
  assert.ok(Math.abs(area - 120000) < 1e-6);
  assert.ok(Math.abs(volume - 180000) < 1e-6);
  assert.ok(shore.length > 0);
  for (let i = 0; i < shore.length; i += 3) assert.ok(Math.abs(shore[i]) < 1e-6);
});
test("Zero depth is dry and only horizontal units scale area and volume", () => {
  const grid = elevationGrid(() => 70, 4);
  assert.equal(waterFootprint(grid, 70, 100).positions.length, 0);
  const full = waterFootprint(grid, 72, 10);
  assert.equal(full.area, 2400);
  assert.equal(full.volume, 4800);
  assert.equal(full.shore.length, 0);
});
import { passage } from "../src/labs/fronts/station.ts";
import { frontSection } from "../src/lib/front-science.ts";
test("The east station misses the warm sector after occlusion", () => {
  const west = passage(120),
    east = passage(210);
  assert.ok(west.hasWarmSector);
  assert.equal(frontSection(west.warm).warmFront, 120);
  assert.equal(frontSection(west.cold).coldFront, 120);
  assert.equal(east.hasWarmSector, false);
  assert.ok(frontSection(east.cold).occluded);
  assert.equal(frontSection(east.cold).coldFront, 210);
});
