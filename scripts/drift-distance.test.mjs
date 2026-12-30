import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { measure, step, unit } from "../src/labs/continental-drift/evidence.ts";
const data = JSON.parse(
  readFileSync(new URL("../src/labs/continental-drift/fossil-sites.json", import.meta.url), "utf8"),
);
test("Reconstruction ages snap to the nearest available coastline", () => {
  for (let age = 0; age <= 250; age++) assert.ok(Math.abs(age - data.ages[step(age)]) <= 5);
});
test("Fossil transects begin and end at mapped sites and track great-circle distances", () => {
  for (const taxon of data.taxa)
    for (let i = 0; i < 26; i++) {
      const a = taxon.sites[0].positions[i];
      for (const site of taxon.sites.slice(1)) {
        const b = site.positions[i],
          { km, arc } = measure(a, b);
        assert.ok(unit(a).distanceTo(arc[0]) < 1e-10 && unit(b).distanceTo(arc.at(-1)) < 1e-10);
        const rad = Math.PI / 180;
        const h =
          Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 +
          Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
        assert.equal(km, Math.round(12742 * Math.asin(Math.sqrt(h))));
        for (const p of arc) assert.ok(Math.abs(p.length() - 1) < 1e-10);
      }
    }
});
