import test from "node:test";
import assert from "node:assert/strict";
import {
  R,
  probe,
  surfaceDepth,
  physicalDepth,
  traceRay,
  along,
  moments,
} from "../src/labs/earth-interior/earth.ts";
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
test("the probe round-trips every km in both scales and reads hotter with depth", () => {
  for (const real of [false, true]) {
    for (let d = 0; d <= R; d++) {
      near(physicalDepth(surfaceDepth(d, real), real), d);
      assert.ok(probe(d).temp >= probe(d - 1).temp);
    }
    near(surfaceDepth(35, real), real ? 35 : 140);
    near(surfaceDepth(2891, real), 2891);
  }
  assert.deepEqual(
    [0, 34, 35, 2890, 2891, 5149, 5150, 6371].map((d) => probe(d).layer),
    [0, 0, 1, 1, 2, 2, 3, 3],
  );
});
test("P paths exit at the surface and direct S ends at the liquid boundary", () => {
  for (const oblique of [true, false]) {
    const p = traceRay(false, oblique),
      s = traceRay(true, false);
    const at = (path, t) => {
      const q = along(path, t * p.at(-1).seconds);
      return Math.hypot(q.x, q.y);
    };
    const [first, entry, stop, exit] = moments(oblique);
    assert.ok(first < entry && entry < stop && stop < exit && exit < 1);
    near(at(p, 0), R);
    near(at(p, 1), R);
    near(at(p, entry), 3480);
    near(at(p, exit), 3480);
    near(at(s, stop), 3480);
    near(at(s, 1), 3480);
    assert.equal(at(p, 0.5) < 1221, !oblique);
    for (let i = 0; i <= 1000; i++) assert.ok(at(s, i / 1000) >= 3480 - 1e-7);
  }
});
test("both P rays preserve the Snell parameter across each boundary", () => {
  for (const oblique of [true, false]) {
    const path = traceRay(false, oblique);
    const v = [6.3, 8.1, 10.2, 12.9, 9.3, 11.1];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        len = Math.hypot(a.x - b.x, a.y - b.y);
      const speed = len / (b.seconds - a.seconds);
      near(speed, v[Math.min(i - 1, path.length - i - 1)]);
      near(Math.abs(a.x * b.y - a.y * b.x) / (len * speed), oblique ? 239 : 88);
    }
  }
});
