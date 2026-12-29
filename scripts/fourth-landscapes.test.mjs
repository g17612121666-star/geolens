import test from "node:test";
import assert from "node:assert/strict";
import { samplePoint, sampleLand } from "../src/labs/shared/field-sample.ts";
import { landformHeight } from "../src/labs/landform-types/shapes.ts";
import { horizonAt, coreDepth } from "../src/labs/soil-profile/core.ts";
import { SOIL_PROFILES } from "../src/lib/soil-profile-science.ts";
import { iceSection, front, crust } from "../src/labs/isostasy/load.ts";
import { axisAt, crest, marker, flankDistance } from "../src/labs/seafloor-spreading/ridge.ts";
import { spreadingCrust } from "../src/lib/spreading-science.ts";
import { drift, shelter, fenceX } from "../src/labs/aeolian/shelter.ts";
test("rounded sampling grid has no inverted corners", () => {
  for (let i = 0; i <= 100; i++)
    for (let j = 0; j <= 100; j++) {
      const u = i / 100,
        v = j / 100;
      const [x, z] = samplePoint(u, v, 3, 2),
        [a, b] = samplePoint(u + 0.00001, v, 3, 2),
        [c, d] = samplePoint(u, v + 0.00001, 3, 2);
      assert.ok((a - x) * (d - z) > (b - z) * (c - x));
    }
});
test("terrain samples have a full 4 km center line and finite closed sides", () => {
  for (let kind = 0; kind < 5; kind++) {
    const h = (x, z) => landformHeight(kind, x, z);
    const land = sampleLand(
      2,
      2,
      -0.075,
      h,
      () => {},
      () => {},
      undefined,
      48,
    );
    for (let j = 0; j <= 160; j++) {
      const [x, z] = samplePoint(j / 160, 0.5, 2, 2);
      assert.equal(z, 0);
      assert.ok(Math.abs(x - (-2 + j / 40)) < 1e-10 && h(x, z) > 0);
    }
    for (const g of [land.geometry, ...land.skirts]) {
      assert.ok(g.attributes.position.array.every(Number.isFinite));
      g.dispose();
    }
  }
});
test("central depth probe matches every layer boundary and very bottom", () => {
  SOIL_PROFILES.forEach(({ horizons }, i) => {
    for (const [j, h] of horizons.entries()) {
      assert.equal(coreDepth(0, 0.88, h.bottom), h.bottom);
      assert.equal(horizonAt(i, h.bottom - 0.001), h);
      assert.equal(horizonAt(i, h.bottom), horizons[j + 1] ?? h);
    }
  });
});
test("a sand fence accumulates a drift and reduces hops only between its ends", () => {
  assert.ok(drift(1, fenceX + 0.16, 0) > drift(1, fenceX - 0.23, 0));
  assert.ok(shelter(1, fenceX + 0.1, 0) > 0.8);
  assert.equal(shelter(1, fenceX + 0.1, 1.6), 0);
  assert.equal(drift(0, fenceX + 0.1, 0), 0);
});
test("ice lowers both interfaces equally at constant 35 km thickness", () => {
  for (const gain of [1, 5])
    for (const ice of [0, 1500, 3000]) {
      const m = iceSection(0, front, ice, gain);
      assert.equal(m.ice, ice);
      assert.ok(Math.abs(m.land - m.moho - crust) < 1e-8);
      assert.ok(Math.abs((m.drop * 10000) / gain - (ice * 917) / 3300) < 1e-8);
      assert.ok(Math.abs(((m.top - m.land) * 10000) / gain - ice) < 1e-8);
      assert.equal(iceSection(3.1, front, ice, gain).drop, 0);
    }
});
test("paired gold markers show a full spreading rate split between the flanks", () => {
  for (const rate of [10, 20, 25, 60])
    for (const z of [-1, 1]) {
      assert.ok(Math.abs(flankDistance(rate, 1) - flankDistance(rate, 0) - rate / 2) < 1e-10);
      for (let i = 0; i <= 40; i++) {
        const t = i / 40,
          a = marker(-1, z, rate, t),
          b = marker(1, z, rate, t);
        assert.ok(Math.abs((a + b) / 2 - axisAt(z)) < 1e-10);
        for (const x of [a, b]) {
          const sample = spreadingCrust((x - axisAt(z)) * 20, rate, 4 + t);
          assert.ok(Math.abs(sample.formationMa - 3.8) < 1e-8);
          assert.ok(Number.isFinite(crest(x, z, rate, 12)));
        }
      }
    }
});
test("slow spreading forms a rift and the fast ridge stands above its flanks", () => {
  for (const z of [-0.9, 0.9]) {
    const x = axisAt(z);
    assert.ok(crest(x, z, 10, 12) < crest(x + 0.31, z, 10, 12));
    assert.ok(crest(x, z, 60, 12) > crest(x + 0.68, z, 60, 12));
  }
});
