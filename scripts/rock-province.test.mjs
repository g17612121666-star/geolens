import test from "node:test";
import assert from "node:assert/strict";
import {
  B,
  F,
  W,
  water,
  river,
  width,
  relief,
  pathFor,
  nodes,
  routes,
  isotherm,
  depthY,
} from "../src/labs/rock-cycle/province.ts";
import { CatmullRomCurve3, Vector3 } from "three";
test("the ten pathways connect their named materials within the section", () => {
  assert.equal(routes.length, 10);
  for (const [k, [a, b]] of routes.entries()) {
    const path = pathFor(k);
    assert.deepEqual(path[0], nodes[a]);
    assert.deepEqual(path.at(-1), nodes[b]);
    const curve = new CatmullRomCurve3(path.map(([x, y]) => new Vector3(x, y, F)));
    for (const { x, y } of curve.getSpacedPoints(400)) {
      assert.ok(Math.abs(x) <= W && y > B);
      assert.ok(y < relief(x, F) + (b === 3 ? 0.12 : 0.02), [k, x, y, relief(x, F)].join(" "));
    }
  }
});
test("from the highlands to the sea, the channel descends and the water clears the bed", () => {
  for (let i = 0; i <= 600; i++) {
    const x = -1.48 + (i * (2.15 + 1.48)) / 600;
    assert.ok(water(x) > water(x + 0.001));
    assert.ok(relief(x, river(x)) < water(x));
    for (const s of [-1, 1]) assert.ok(Math.abs(river(x) + s * width(x)) < F);
  }
});
test("pressure is lithostatic and isotherms rise near the volcanic heat source", () => {
  assert.equal(depthY(0), -0);
  assert.ok(Math.abs((depthY(1.5) / B) * 60 - 54.61) < 0.02);
  for (let temp = 20; temp <= 1200; temp += 20) {
    assert.ok(isotherm(-2.18, temp) > isotherm(1, temp));
    assert.ok(isotherm(1, temp) > isotherm(1, temp + 1));
  }
});
