import test from "node:test";
import assert from "node:assert/strict";
import { breeze, harbor, shoreline } from "../src/labs/thermal-circulation/breeze.ts";
import { passage } from "../src/labs/fronts/station.ts";
import { frontSection } from "../src/lib/front-science.ts";
import { airDisplacement } from "../src/labs/wind/advection.ts";
import { streamline } from "../src/lib/pressure-system-science.ts";
import { isotherm, phase, towers } from "../src/labs/tropical-cyclone/spiral.ts";
import { oceanTemperature } from "../src/labs/tropical-cyclone/field.ts";
test("coast reverses, equal surfaces stop and city keeps drawing air", () => {
  assert.equal(breeze(3, false, true).sign, -1);
  assert.equal(breeze(15, false, true).sign, 1);
  for (let i = 0; i < 24; i++) {
    assert.equal(breeze(i, false, false).sign, 0);
    assert.equal(breeze(i, true, false).sign, 1);
    const z = (i - 12) / 10;
    assert.ok(harbor(shoreline(z) - 0.6, z, true, false) < 0);
    assert.ok(harbor(shoreline(z) + 0.6, z, true, false) > 0);
  }
});
test("parcel deflection mirrors across hemispheres", () => {
  for (const drag of [false, true]) {
    const [x, z] = airDisplacement(7200, true, drag, false, false);
    const [u, v] = airDisplacement(7200, true, drag, true, false);
    assert.ok(x > 0 && Math.abs(x + u) < 1e-7 && Math.abs(z - v) < 1e-7);
  }
});
test("A experiences surface warmth while B sees only lifted warmth", () => {
  const a = passage(120),
    b = passage(210);
  assert.equal(frontSection((a.warm + a.cold) / 2).warmBase(120), 0);
  assert.ok(frontSection(b.cold).warmBase(210) > 0);
  assert.ok(frontSection(0.99).liftAtMeeting > frontSection(0.8).liftAtMeeting);
});
test("map streamline convergence reverses for high pressure", () => {
  for (const south of [true, false])
    for (const high of [true, false]) {
      const radius = high ? 0.53 : 3.11;
      const path = streamline([radius, 0], high, south);
      assert.equal(Math.hypot(...path.at(-1)) > radius, high);
    }
});
test("cutaway excludes hidden cloud centres and retains clear eye", () => {
  for (const spin of [-1, 1]) {
    const p = towers(0.7, spin, spin * 0.085, 0.74);
    assert.ok(p.length > 600);
    for (const [x, , z, w] of p) {
      const r = Math.hypot(x, z);
      assert.ok(r - w >= 0.3);
      assert.ok(Math.acos(z / r) >= 0.74);
    }
    assert.ok(Math.abs(phase(0.6, spin * 0.144, 80) - spin * 19.2) < 1e-9);
  }
});
test("temperature contour follows the mixed layer as intensity changes", () => {
  for (const r of [0, 0.7, 2, 5.5])
    for (const strength of [0, 0.5, 1]) {
      assert.ok(Math.abs(oceanTemperature(r, isotherm(r, strength), strength) - 26.5) < 0.001);
    }
  assert.ok(isotherm(0.7, 1) < isotherm(4, 1));
});
