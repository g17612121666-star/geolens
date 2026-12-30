import test from "node:test";
import assert from "node:assert/strict";
import { relatedSpecimen, specimens } from "../src/labs/rock-cycle/collection.ts";

test("all ten routes open a solid specimen, preferring the product", () => {
  for (const [from, to, expected] of [
    [4, 0, 0],
    [0, 3, 0],
    [1, 3, 1],
    [2, 3, 2],
    [3, 1, 1],
    [0, 2, 2],
    [1, 2, 2],
    [0, 4, 0],
    [1, 4, 1],
    [2, 4, 2],
  ]) {
    assert.equal(relatedSpecimen(from, to), expected);
  }
  assert.deepEqual(
    specimens.map((s) => s.step),
    [0, 2, 3],
  );
  assert.equal(new Set(specimens.map((s) => s.id)).size, 3);
  for (const s of specimens) {
    assert.match(s.id, /^[a-f0-9]{32}$/);
    assert.ok(s.author);
    assert.ok(s.preview.startsWith("https://media.sketchfab.com/models/" + s.id + "/thumbnails/"));
    for (const text of [s.name, s.action, s.prompt])
      assert.ok(text.length === 2 && text.every(Boolean));
  }
});
