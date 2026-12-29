import test from "node:test";
import assert from "node:assert/strict";
import { markerPosition, bed, axis, alpine, icePoint } from "../src/labs/glaciers/alpine.ts";
import {
  drainage,
  east,
  north,
  south,
  lower,
  heads,
} from "../src/labs/river-capture/watersheds.ts";
import { crossSection, mountainRange } from "../src/labs/rain-shadow/range.ts";
import { mountainParcel } from "../src/lib/atmosphere-science.ts";
import { slideColumn, rotate, hillside, Region } from "../src/labs/mass-movement/slide.ts";
import { slumpStability } from "../src/lib/slump-science.ts";
import { floor, arch, sink, inlet, karstSurface } from "../src/labs/karst/towers.ts";

test("visible markers travel downhill even as the ice front retreats", () => {
  for (let j = 0; j < 12; j++)
    for (let k = 0; k < 400; k++) {
      const t = k / 400,
        end = 2.45 - 3.1 * t,
        x = markerPosition(t, j),
        next = markerPosition(t + 0.0025, j);
      if (x >= end || next < -2.69) continue;
      assert.ok(next > x && bed(next) < bed(x));
      assert.ok(icePoint(x, ((j % 3) - 1) * 0.38, end).every(Number.isFinite));
    }
  for (let i = 0; i <= 200; i++) {
    const x = -2.82 + i * 0.0289;
    assert.ok(alpine(x, axis(x)) < bed(x) + 0.018);
  }
});
test("capture joins two descending routes at exactly the same location and elevation", () => {
  assert.equal(north(0), heads[2]);
  assert.equal(south(heads[2]), 0);
  assert.equal(east(0), lower(heads[2]));
  assert.ok(heads[0] > heads[1] && heads[1] > heads[2]);
  for (let s = 0; s < 3; s++)
    for (let i = 0; i <= 200; i++) {
      const z = heads[s] + ((1.65 - heads[s]) * i) / 200,
        x = -2.85 + ((s === 2 ? 2.85 : 5.69) * i) / 200;
      assert.ok(lower(z) > drainage(s, south(z), z));
      assert.ok(east(x) > drainage(s, x, north(x)));
    }
  assert.ok(drainage(0, south(0), 0) > drainage(2, south(0), 0));
});
test("air starts at the foot, crosses the measured summit and loses moisture only in the high humid run", () => {
  assert.equal(crossSection(-3), 0);
  assert.equal(crossSection(3), 0);
  assert.equal(crossSection(0), 1);
  for (let i = 0; i <= 120; i++) {
    const x = i / 20 - 3;
    assert.equal(mountainRange(x, 0), crossSection(x));
  }
  const low = mountainParcel(0, 900, 0.2, true),
    high = mountainParcel(0, 2100, 0.7, true);
  assert.equal(low.temperature, 20);
  assert.ok(high.temperature > 20 && high.relativeHumidity < 0.7);
});
test("houses in the moving zone stay on the rotated surface at every stage", () => {
  assert.ok(slumpStability(0.15).factor > 1 && slumpStability(1).factor < 1);
  for (let k = 1; k <= 30; k++) {
    const angle = k / 100;
    for (const x of [-0.52, -0.2, 0.15]) {
      const [newX, y] = rotate(x, hillside(x), angle);
      const column = slideColumn(newX, -0.5, angle);
      assert.equal(column.region, Region.Block);
      assert.ok(Math.abs(column.height - y) < 1e-8);
    }
  }
});
test("the karst stream runs downhill to the sink and the cave drains toward the spring", () => {
  assert.equal(inlet(1)[0], sink);
  for (let i = 0; i < 100; i++) {
    const [x, y, z] = inlet(i / 100);
    assert.ok(y > inlet((i + 1) / 100)[1]);
    assert.ok(karstSurface(x, z, 0.06) < y);
    const q = sink + (3.2 * i) / 100;
    assert.ok(arch(q) > floor(q) + 0.037 && floor(q) > floor(q + 0.01));
  }
  assert.ok(karstSurface(0, 0.08, 0.12) < karstSurface(0, 0.08, 0.02));
});
