import test from "node:test";
import assert from "node:assert/strict";
import {
  bed,
  ledge,
  cliff,
  wall,
  H,
  joint,
  stateAt,
  seam,
  rootPoint,
  rootWidth,
  limestone,
  volume,
} from "../src/labs/weathering/field.ts";
import { freezingJoint, calciteDissolution } from "../src/lib/weathering-science.ts";
const near = (a, b, tol = 1e-7) => assert.ok(Math.abs(a - b) < tol, a + " ≠ " + b);
test("bed recession is continuous and small throughout the cliff", () => {
  for (let i = -500; i <= 1800; i++) {
    const v = i / 1000;
    near(ledge(v - 1e-6), ledge(v + 1e-6), 1e-4);
    assert.ok(Math.abs(ledge(v)) < 0.055);
  }
});
test("beds and joint walls match across the closed fissure", () => {
  for (let i = 0; i <= 84; i++)
    for (let j = 0; j <= 46; j++) {
      const y = (H * i) / 84,
        z = j / 46 - 0.5;
      near(bed(0, y, z), bed(-0, y, z));
      for (const side of [-1, 1]) {
        const [x, h, d] = wall(side, 0, y, z);
        near(x, joint(y, z));
        near(h, y);
        near(d, z);
      }
    }
});
test("the ice front partitions the actual liquid and ice volumes and only the widening is magnified", () => {
  for (let i = 0; i <= 100; i++) {
    const t = i / 100,
      f = freezingJoint(t),
      s = stateAt(t, true),
      e = stateAt(t, false);
    near(s.gap / 2, f.jointWidth);
    near(e.gap - 0.04, 10 * (s.gap - 0.04));
    near(e.level, s.level);
    near((s.gap * s.level) / 8, f.liquidVolume);
    near((s.gap * (H - s.level)) / 8, f.iceVolume);
  }
  const g = seam();
  const p = g.attributes.position,
    q = g.morphAttributes.position[0];
  for (let i = 0; i < p.count; i++) {
    const x = joint(p.getY(i), p.getZ(i));
    near(q.getX(i) - x, 2 * (p.getX(i) - x), 2e-6);
  }
  g.dispose();
});
test("both rocky halves have closed edges and finite coordinates", () => {
  for (const s of [-1, 1]) {
    const g = cliff(s),
      p = g.attributes.position;
    const edges = new Map();
    const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 1e5)).join(",");
    const vertices = Array.from({ length: p.count }, (_, i) => key(i));
    for (let i = 0; i < g.index.count; i += 3)
      for (let j = 0; j < 3; j++) {
        const a = vertices[g.index.getX(i + j)],
          b = vertices[g.index.getX(i + ((j + 1) % 3))];
        const id = a < b ? a + "|" + b : b + "|" + a;
        edges.set(id, (edges.get(id) || 0) + 1);
      }
    assert.ok([...edges.values()].every((k) => k === 2));
    assert.ok(p.array.every(Number.isFinite));
    g.dispose();
  }
});
test("the taproot advances and thickens in the joint and branch centers follow the joint relief", () => {
  let last = H;
  for (let i = 0; i <= 50; i++) {
    const t = i / 50;
    assert.ok(rootPoint(t, 1, 0)[1] < last);
    last = rootPoint(t, 1, 0)[1];
    for (let k = 0; k < 13; k++)
      for (let j = 0; j <= 30; j++) {
        const [x, y, z] = rootPoint(t, j / 30, k);
        near(x, joint(y, z));
        assert.ok(y >= 0 && y <= H && Math.abs(z) < 0.5);
      }
  }
  assert.ok(rootWidth(1) > rootWidth(0) * 4);
});
test("deeper solution pits retain the advertised solid mass throughout dissolution", () => {
  const { g, scale } = limestone(),
    a = g.attributes.position,
    b = g.morphAttributes.position[0],
    p = a.clone();
  let start = 0;
  for (let j = 0; j <= 20; j++) {
    const t = j / 20,
      s = calciteDissolution(t);
    let min = Infinity;
    for (let i = 0; i < p.count; i++) {
      const v = [0, 1, 2].map((k) => a.array[3 * i + k] * (1 - t) + b.array[3 * i + k] * t);
      min = Math.min(min, Math.hypot(...v) * scale(t));
      p.setXYZ(i, ...v.map((x) => x * s.radius * scale(t)));
    }
    if (j === 0) start = min;
    if (j === 20) assert.ok(min < start - 0.05);
    near(volume(p) * 2710, s.remainingMass, 0.0001);
  }
  g.dispose();
});
