import test from "node:test";
import assert from "node:assert/strict";
import { season, fissure, tundraEdge, wedgeWidth } from "../src/labs/periglacial/tundra.ts";
import { chain, sourceX } from "../src/labs/hotspots/chain.ts";
import { grade, halfWidth, axis, valleyBed } from "../src/labs/shared/valley.ts";
import { catenaProfile } from "../src/lib/soil-profile-science.ts";
import { annualRiverRegime } from "../src/lib/river-regime-science.ts";
import { stormHydrograph, stormSection } from "../src/lib/hydrology-science.ts";
import { bank } from "../src/labs/shared/cut-bank.ts";

test("thaw front stays above permafrost and refreezes from the surface", () => {
  for (let i = 0; i <= 365; i++) {
    const { thaw, freeze } = season(i / 365);
    assert.ok(thaw >= freeze && freeze >= 0 && thaw <= 0.7);
  }
  assert.equal(season(0.1).thaw, 0.35);
  assert.ok(Math.abs(season(0.475).freeze - 0.35) < 1e-9);
  assert.equal(season(0.85).thaw, 0);
});
test("wedge is centered below crack, widens with development, tapers to a point", () => {
  assert.equal(fissure(1), 0);
  assert.equal(wedgeWidth(0, 0.7), 0.1);
  assert.equal(wedgeWidth(1, 0.7), 0.9);
  assert.ok(wedgeWidth(1, 3) < wedgeWidth(1, 2));
  assert.equal(wedgeWidth(1, 5), 0);
  const transect = Array.from({ length: 401 }, (_, i) => tundraEdge(i / 60 - 3, 0));
  assert.ok(Math.min(...transect) < 0.01 && Math.max(...transect) > 0.25);
});
test("oceanic vent moves away from stationary source before new land emerges", () => {
  const a = chain(0, false),
    b = chain(0.61, false),
    c = chain(1, false);
  assert.equal(a.centres[0].x, sourceX);
  assert.ok(c.centres[0].x > b.centres[0].x && b.centres[0].x > sourceX);
  assert.ok(a.bed(sourceX, -0.26) > 0 && b.bed(sourceX, -0.26) < 0 && c.bed(sourceX, -0.26) > 0);
  assert.equal(c.dying, 0);
  assert.equal(c.newborn, 1);
});
test("volcanic tracks remain finite and preserve age ordering", () => {
  for (const setting of [true, false])
    for (const t of [0, 0.3, 0.68, 1]) {
      const { centres, bed } = chain(t, setting);
      centres.forEach(({ x, z }, i) => {
        assert.ok(Number.isFinite(bed(x, z)) && (!i || x > centres[i - 1].x));
      });
    }
});
test("all three river axes descend and are below the banks", () => {
  for (const kind of ["rain", "alpine", "storm"])
    for (let j = -240; j <= 240; j++) {
      const z = j / 100,
        x = axis(z, kind);
      assert.ok(grade(z) > grade(z + 0.01));
      for (const d of [-0.5, 0.5]) assert.ok(valleyBed(x, z, kind) < valleyBed(x + d, z, kind));
    }
});
test("paving increases the visual peak width and shortens lag, aquifer rise outlasts runoff", () => {
  const a = stormHydrograph(0, 1),
    b = stormHydrograph(1, 1);
  assert.ok(halfWidth(b.peak.q / 5) > halfWidth(a.peak.q / 5) && b.lag < a.lag);
  const samples = stormSection(a);
  assert.ok(samples[239].riseCm > samples[39].riseCm && samples[239].spread < 0.0001);
});
test("reservoir reduces the visible snowmelt crest at a common scale", () => {
  const peak = (dam) => Math.max(...annualRiverRegime(true, dam).series.map((s) => s.flow));
  assert.ok(halfWidth(peak(true) / peak(false)) < halfWidth(1));
});
test("toe thickens while midslope thins, section meets surface along front edge", () => {
  const h = (x, s) => catenaProfile(x, s).thicknessM;
  assert.ok(h(-0.7, 1) < h(-0.7, 0.2) && h(2.4, 1) > h(2.4, 0.2));
  const ground = (x) => catenaProfile(x, 0.55).surface;
  const land = bank(
    3,
    3.8,
    -1.52,
    ground,
    () => {},
    () => {},
  );
  const face = land.skirts[0].attributes.position;
  for (let i = 0; i < face.count; i++)
    if (face.getY(i) > 0) assert.ok(face.getY(i) <= ground(face.getX(i)) + 1e-6);
  for (const g of [land.geometry, ...land.skirts]) g.dispose();
});
