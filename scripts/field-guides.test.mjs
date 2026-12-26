import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { plates } from "../src/components/diagrams/field-plates.ts";
import { fieldLabs } from "../src/components/lab/diagram-labs.ts";

test("each guide has local images, source links and distinct model settings", () => {
  const root = new URL("../public/field-guides/", import.meta.url);
  const credits = readFileSync(new URL("SOURCES.md", root), "utf8");
  assert.deepEqual(new Set(Object.keys(plates)), fieldLabs);
  const files = ["eroded.png", "meander.png", "saltation.png"];
  for (const plate of Object.values(plates)) {
    files.push(plate.file);
    assert.ok(plate.credits.length > 0);
    for (const [author, link, license, terms] of plate.credits) {
      assert.ok(author && license);
      assert.equal(new URL(link).protocol, "https:");
      assert.equal(new URL(terms).protocol, "https:");
    }
    assert.ok(plate.stops.length >= 3);
    const settings = new Set();
    for (const stop of plate.stops) {
      assert.ok(stop.x > 0 && stop.x < 100 && stop.y > 0 && stop.y < 100);
      settings.add(JSON.stringify(stop.params));
    }
    assert.equal(settings.size, plate.stops.length);
  }
  for (const file of files) {
    assert.ok(credits.includes(file));
    const data = readFileSync(new URL(file, root));
    assert.equal(data[0], file.endsWith(".png") ? 137 : 255);
  }
});
