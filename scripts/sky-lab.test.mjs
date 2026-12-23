import test from "node:test";
import assert from "node:assert/strict";
import { degree, newYorkHour, seasonAngle, localSky } from "../src/lib/sky-lab.ts";
import { daylight } from "../src/lib/solar.ts";

test("New York solar time wraps at midnight and repeats after one turn", () => {
  assert.ok(Math.abs(newYorkHour(0.4) - (10 + 40 / 60)) < 1e-9);
  assert.ok(Math.abs(newYorkHour(0) - newYorkHour(1)) < 1e-9);
});
test("Opposite solstices reverse which city gets more daylight", () => {
  for (const z of [-2, 2]) {
    const d = seasonAngle(0, z, 23.44);
    assert.equal(daylight(40.7, d).hours > daylight(-33.9, d).hours, z < 0);
    assert.equal(daylight(40.7, seasonAngle(0, z, 0)).hours, 12);
  }
});
test("The solar arc peaks at noon and crosses below the horizon", () => {
  const alt = (h) => localSky(0.4, 40.7, h).altitude;
  assert.ok(alt(0) < 0 && alt(12) > alt(8));
  assert.ok(Math.abs(alt(8) - alt(16)) < 1e-8);
  assert.ok(Math.abs(alt(12) - (90 - 40.7 + localSky(0.4, 40.7, 12).declination / degree)) < 1e-8);
});
