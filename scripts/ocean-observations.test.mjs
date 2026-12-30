import test from "node:test";
import assert from "node:assert/strict";
import { cast, bed } from "../src/labs/thermohaline/circuit.ts";
import { densityParcelHeight } from "../src/labs/thermohaline/transport.ts";
import { classroomDensity, ensoSection } from "../src/lib/ocean-circulation-science.ts";
import { mooring } from "../src/labs/enso/pacific.ts";
test("the full overturning track clears the ridge and traverses all four stations", () => {
  for (let i = 0; i <= 10000; i++) {
    const { x, depth } = cast(i / 10000);
    assert.ok(Math.abs(x) < 2 && depth > 0 && depth < bed(x));
  }
  assert.ok(cast(0.25).depth < 100 && cast(0.75).depth > 3000);
  assert.ok(cast(0.49).depth < cast(0.51).depth && cast(0.99).depth > cast(0.01).depth);
});
test("the reference and sample start level and separate in the direction of buoyancy", () => {
  for (const [temp, salt, sign] of [
    [4, 35, -1],
    [10, 35, 0],
    [17, 34, 1],
  ]) {
    const d = classroomDensity(temp, salt) - classroomDensity(10, 35);
    assert.equal(densityParcelHeight(0, d), -1);
    assert.equal(Math.sign(densityParcelHeight(0.9, d) + 1), sign);
  }
});
test("the mooring follows the thermocline and equatorial temperatures at all 41 phases", () => {
  for (let i = -20; i <= 20; i++) {
    const phase = i / 20,
      p = ensoSection(phase);
    for (let j = 0; j <= 100; j++) {
      const m = mooring(phase, j / 100);
      assert.ok(Math.abs(m.depth - (p.westDepth * (1 - j / 100) + (p.eastDepth * j) / 100)) < 1e-9);
      assert.ok(Math.abs(m.neutral - mooring(0, j / 100).depth) < 1e-9);
      assert.ok(m.sst >= p.eastTemperature - 1e-8 && m.sst <= p.westTemperature + 1e-8);
    }
    assert.equal(mooring(phase, 0).sst, p.westTemperature);
    assert.equal(mooring(phase, 1).sst, p.eastTemperature);
  }
});
