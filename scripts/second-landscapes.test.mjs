import test from "node:test";
import assert from "node:assert/strict";
import { arcLevel, origin, transect } from "../src/labs/tsunami/arc.ts";
import { shoreBed, shoreSequence } from "../src/labs/tsunami/inlet.ts";
import { floodMap, shore } from "../src/labs/storm-surge/bay.ts";
import { shelfSetup } from "../src/lib/ocean-wave-science.ts";
import { cliff, driftHeight, lagoon, spitEnd, hooked } from "../src/labs/coasts/headland.ts";
import {
  bend,
  riverBed,
  plain,
  fork,
  overbankLevel,
} from "../src/labs/river-deposition/alluvium.ts";
import { centre, groove, hillside, slope } from "../src/labs/soil-erosion/field-bed.ts";

test("the radial front reaches both buoy stops at the calculated elevation", () => {
  for (const j of [65, 230]) {
    const p = transect.points[j],
      t = 0.15 + (0.85 * p.travel) / (transect.totalTravel + 1200);
    for (const a of [0, 0.15, -0.15]) {
      const y = arcLevel(t, true)(origin + (j / 50) * Math.cos(a), (j / 50) * Math.sin(a));
      assert.ok(Math.abs(y * 100000 - p.amplitude) < 1e-8);
    }
  }
});
test("local example exposes the beach before flooding and draining the low plain", () => {
  const wet = (x, z, t) => shoreBed(x, z) < shoreSequence(t)(x, z);
  assert.ok(
    wet(0, 0, 0.24) &&
      !wet(0.5, 0, 0.24) &&
      wet(0.8, -1.3, 0.62) &&
      !wet(0.8, -1.3, 0.91) &&
      !wet(2.41, -1.3, 0.62),
  );
});
test("water in the storm preset reaches the bay interior across a connected dune gap", () => {
  const flooded = floodMap(shelfSetup(45, 5, 8000).coastalSetup, 5),
    dry = floodMap(0, 5);
  assert.ok(!dry(0, shore(0) - 1) && flooded(0, shore(0) - 1));
});
test("cave closes at the back, arch has a through passage and the stack wears down", () => {
  function bounds(stage, part) {
    const g = cliff(stage, part),
      p = g.attributes.position;
    let low = 5,
      high = -5;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i);
      assert.ok(Number.isFinite(x + y + p.getZ(i)));
      if (Math.abs(x - 0.32) < 0.1) low = Math.min(low, y);
      high = Math.max(high, y);
    }
    g.dispose();
    return { low, high };
  }
  assert.ok(bounds(0, 2).low < 0.01 && bounds(1, 2).low > 0.68);
  assert.ok(bounds(2, 1).high > 1 && bounds(3, 1).high < 0.21);
});
test("groyne piles sediment updrift and spit advances into the lagoon", () => {
  assert.ok(driftHeight(-0.15, 0, true, true) > driftHeight(0.15, 0, true, true));
  const z = hooked(0.8, spitEnd(1));
  assert.ok(lagoon(0.8, z, spitEnd(0.2)) < 0 && lagoon(0.8, z, spitEnd(1)) > 0);
});
test("bank probes become shallower toward the point bar and flood covers both levees", () => {
  const [a, b, c] = [-0.39, 0, 0.48].map((d) => riverBed(0, 0, bend(0) + d, 0));
  assert.ok(a < b && b < c && c < 0);
  for (let i = -30; i <= 30; i++) {
    const x = i / 10;
    for (const sign of [-1, 1]) {
      const ridge = riverBed(1, x, plain(x) + 0.54 * sign, 0);
      assert.ok(ridge > riverBed(1, x, plain(x) + sign, 0) && ridge < overbankLevel);
    }
  }
});
test("distributaries stay open as the delta builds out", () => {
  for (let k = -2; k <= 2; k++)
    for (let i = -25; i < 21; i++) assert.ok(riverBed(2, i / 10, fork(i / 10, k), 1) < 0);
  assert.ok(riverBed(2, 1, 0.35, 0) < 0 && riverBed(2, 1, 0.35, 1) > 0);
});
test("slope, paired plots and rain-specific rills", () => {
  assert.ok(Math.abs((slope(-2) - slope(2)) / 4 - 0.12) < 1e-8);
  const rain = hillside([0, 0], 1, false, true),
    wind = hillside([0, 0], 1, true, true);
  for (let i = -19; i < 20; i++)
    for (const k of [-2, -1, 1, 2]) {
      const z = i / 10,
        d = groove(z, k),
        a = centre(0) + d,
        b = centre(1) + d;
      assert.ok(Math.abs(d) < 1 && wind(a, z) - rain(a, z) > 5 * (wind(b, z) - rain(b, z)));
    }
});
