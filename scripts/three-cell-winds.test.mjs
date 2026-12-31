import test from "node:test";
import assert from "node:assert/strict";
import { belt, convergence, surface } from "../src/labs/three-cell/flow.ts";
import { circulationCell } from "../src/lib/circulation-science.ts";
test("surface winds match lower limbs across seasons and hemispheres", () => {
  for (let m = 0; m < 12; m++)
    for (const s of [-1, 1])
      for (const three of [true, false])
        for (let i = 0; i < (three ? 3 : 1); i++) {
          const b = belt(i, s, m / 12, three),
            a = surface(b, 0, 0),
            z = surface(b, 1, 0);
          assert.equal(Math.sign(z.lon - a.lon), three ? (i === 1 ? 1 : -1) : 0);
          const p = (t) => circulationCell(b.inner, b.outer, t, b.direct).latitude;
          assert.equal(Math.sign(z.lat - a.lat), Math.sign(p(0.01) - p(0)));
          assert.equal(b.inner, i ? i * s * 30 : convergence(m / 12));
        }
});
