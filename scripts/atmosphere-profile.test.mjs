import test from "node:test";
import assert from "node:assert/strict";
import { layer, plot, temp, radius, R } from "../src/labs/atmosphere-layers/profile.ts";
test("altitude probe follows the thermal profile through layer separation", () => {
  assert.deepEqual(
    [0, 12, 20, 50, 85, 120].map((h) => temp(h, 6.5)),
    [15, -63, -63, -2, -86, 80],
  );
  assert.equal(temp(12, 9), -93);
  assert.equal(((6371 * 0.028) / R).toFixed(1), "24.1");
  for (const split of [0, 0.45, 1])
    for (const lapse of [4, 6.5, 9])
      for (let h = 0; h <= 120; h++) {
        const i = layer(h),
          [x, y] = plot(h, i, lapse, split);
        assert.ok(Math.abs(Math.hypot(x, y + R) - radius(h, i, split)) < 1e-8);
        assert.ok(Math.abs(x / 0.018 - 13 - temp(h, lapse)) < 1e-8);
      }
});

import { plates } from "../src/components/diagrams/field-plates.ts";
test("guide stops send the probe to the tropopause, warming layer and mesopause", () => {
  const stops = plates["atmosphere-layers"].stops;
  const values = stops.map(({ params: { heightKm, lapse } }) => temp(heightKm, lapse));
  assert.deepEqual(values, [-63, -32.5, -86]);
});
