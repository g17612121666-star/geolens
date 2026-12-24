import test from "node:test";
import assert from "node:assert/strict";
import {
  degree,
  dayArc,
  bearing,
  solsticeAngles,
  yearFraction,
  seasonDates,
  plotFrame,
  plotPosition,
  shadowMetres,
  newYorkHour,
  seasonAngle,
  localSky,
} from "../src/lib/sky-lab.ts";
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

test("Shadow lengths scale with the rod and disappear at the horizon", () => {
  assert.equal(shadowMetres(-2, 1), null);
  assert.equal(shadowMetres(0, 2), null);
  assert.equal(shadowMetres(90, 2), 0);
  assert.ok(Math.abs(shadowMetres(45, 2) - 2) < 1e-9);
  assert.ok(shadowMetres(1, 1) > 8);
});
test("Scrubbing a plot preserves all other parameters and snaps to model increments", () => {
  const p = { latitude: 30, hour: 8, rodHeight: 1.25 };
  for (const slug of ["seasons", "rotation", "moon-phases", "solar-altitude", "sun-earth"]) {
    for (const x of [0, 0.25, 0.5, 0.75, 1]) {
      const frame = plotFrame(slug, 0.4, p, x);
      assert.equal(plotPosition(slug, frame.t, frame.params), x);
      assert.equal(frame.params.rodHeight, 1.25);
      if (slug === "solar-altitude" || slug === "sun-earth") assert.equal(frame.t, 0.4);
    }
  }
  assert.equal(plotFrame("solar-altitude", 0.4, p, 0.501).params.hour, 12);
  assert.equal(plotFrame("sun-earth", 0.4, p, 1.5).params.latitude, 90);
  assert.equal(p.hour, 8);
});

test("Season presets preserve the date and the noon altitude at 30°N", () => {
  for (const [i, date] of seasonDates.entries()) {
    const { date: actual, altitude } = localSky(yearFraction(date), 30, 12);
    assert.equal(actual.toISOString().slice(0, 10), date);
    assert.ok(Math.abs(altitude - [59.76, 83.44, 60, 36.56][i]) < 0.05);
  }
});
test("Only real daylight is drawn in Tromsø, the polar regions and near sunrise", () => {
  const [jun, dec] = solsticeAngles;
  for (const lat of [69.6, 90]) {
    assert.equal(dayArc(lat, dec).length, 0);
    assert.equal(dayArc(-lat, jun).length, 0);
    for (const path of [dayArc(lat, jun), dayArc(-lat, dec)]) {
      assert.equal(path.length, 145);
      assert.ok(path.every((p) => p[1] > 0));
      assert.ok(Math.abs(path[0][0] - path.at(-1)[0]) < 1e-8);
    }
  }
  const path = dayArc(40.7, jun);
  assert.ok(Math.abs(path[0][1]) < 1e-9 && Math.abs(path.at(-1)[1]) < 1e-9);
  assert.ok(path[72][1] > 1.5);
});
test("Bearing runs clockwise from north and is undefined at zenith and at night", () => {
  assert.equal(bearing([-1, 0, 0]), 90);
  assert.equal(bearing([0, 1, -1]), 180);
  assert.equal(bearing([1, 1, 0]), 270);
  assert.equal(bearing([0, 1, 0]), null);
  assert.equal(bearing([1, -1, 0]), null);
});
